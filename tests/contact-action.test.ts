import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Integration-level check on the server action itself: every failure branch
// must reach the caller as the same text, and within the same time envelope.
// Unit tests on failure() prove the message is uniform; these prove the action
// actually routes each branch through it.

const headersMock = vi.fn();
vi.mock("next/headers", () => ({ headers: () => headersMock() }));

const isRateLimited = vi.fn();
vi.mock("@/lib/rate-limit", () => ({ isRateLimited: (ip: string) => isRateLimited(ip) }));

const verifyTurnstile = vi.fn();
vi.mock("@/lib/turnstile", () => ({
  verifyTurnstile: (t: string | null, ip: string) => verifyTurnstile(t, ip),
}));

const sendMail = vi.fn();
vi.mock("nodemailer", () => ({
  default: { createTransport: () => ({ sendMail: (o: unknown) => sendMail(o) }) },
}));

const { submitContactForm } = await import("@/app/actions");

const form = (over: Record<string, string> = {}) => {
  const fd = new FormData();
  const fields = {
    name: "Test Person",
    email: "test@example.com",
    message: "This is a long enough message to pass validation.",
    ...over,
  };
  for (const [k, v] of Object.entries(fields)) fd.append(k, v);
  return fd;
};

const initial = { success: false as const };
const stripRef = (m: string | undefined) => (m ?? "").replace(/\(ref: [0-9a-f]+\)/, "(ref: X)");

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  headersMock.mockReturnValue(new Headers({ "x-forwarded-for": "203.0.113.9" }));
  isRateLimited.mockResolvedValue(false);
  verifyTurnstile.mockResolvedValue({ ok: true });
  sendMail.mockResolvedValue({ messageId: "ok" });
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("GMAIL_USER", "owner@example.com");
  vi.stubEnv("GMAIL_APP_PASSWORD", "app-password");
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

/** Drive one failure branch and return its caller-visible result + duration. */
async function runBranch(setup: () => void) {
  setup();
  const t0 = Date.now();
  const state = await submitContactForm(initial, form());
  return { state, ms: Date.now() - t0 };
}

const BRANCHES: Record<string, () => void> = {
  rate_limited: () => isRateLimited.mockResolvedValue(true),
  captcha_missing_token: () =>
    verifyTurnstile.mockResolvedValue({ ok: false, reason: "captcha_missing_token" }),
  captcha_rejected: () =>
    verifyTurnstile.mockResolvedValue({ ok: false, reason: "captcha_rejected" }),
  captcha_misconfigured: () =>
    verifyTurnstile.mockResolvedValue({ ok: false, reason: "captcha_misconfigured" }),
  mail_not_configured: () => {
    vi.stubEnv("GMAIL_USER", "");
    vi.stubEnv("GMAIL_APP_PASSWORD", "");
  },
  mail_send_failed: () =>
    sendMail.mockRejectedValue(
      Object.assign(new Error("535 5.7.8 Username and Password not accepted"), {
        code: "EAUTH",
        responseCode: 535,
      }),
    ),
};

describe("submitContactForm failure branches are indistinguishable", () => {
  it("returns the same message text for every branch", async () => {
    const seen = new Set<string>();
    for (const setup of Object.values(BRANCHES)) {
      const { state } = await runBranch(setup);
      expect(state.success).toBe(false);
      seen.add(stripRef(state.message));
    }
    expect(seen.size).toBe(1);
  });

  it("never returns field errors on an infrastructure failure", async () => {
    for (const setup of Object.values(BRANCHES)) {
      const { state } = await runBranch(setup);
      expect(state.errors).toBeUndefined();
    }
  });

  it("never echoes the upstream SMTP error to the caller", async () => {
    const { state } = await runBranch(BRANCHES.mail_send_failed);
    expect(state.message).not.toContain("535");
    expect(state.message).not.toContain("EAUTH");
    expect(state.message).not.toContain("Username and Password");
  });

  it("holds every branch to the same timing floor", async () => {
    const timings: Record<string, number> = {};
    for (const [name, setup] of Object.entries(BRANCHES)) {
      timings[name] = (await runBranch(setup)).ms;
    }
    const values = Object.values(timings);
    // The cheap branches (rate limit rejects in ~1ms) must not return visibly
    // sooner than the expensive ones, or the text uniformity buys nothing.
    for (const ms of values) expect(ms).toBeGreaterThanOrEqual(550);
    expect(Math.max(...values) - Math.min(...values)).toBeLessThan(150);
  });

  it("never logs the submitted message body", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const secret = "CONFIDENTIAL ACQUISITION DETAILS";
    isRateLimited.mockResolvedValue(true);
    await submitContactForm(initial, form({ message: `${secret} and more text here.` }));
    const logged = spy.mock.calls.flat().map(String).join(" ");
    expect(logged).not.toContain(secret);
    expect(logged).not.toContain("test@example.com");
  });

  it("still returns specific, per-field errors for the caller's own input", async () => {
    const state = await submitContactForm(initial, form({ email: "not-an-email", message: "hi" }));
    expect(state.success).toBe(false);
    expect(state.errors?.email?.[0]).toBeTruthy();
    expect(state.errors?.message?.[0]).toBeTruthy();
  });

  it("reports success only when the mail actually went out", async () => {
    const state = await submitContactForm(initial, form());
    expect(sendMail).toHaveBeenCalledOnce();
    expect(state.success).toBe(true);
  });

  it("strips CRLF from the name before it reaches the mail headers", async () => {
    await submitContactForm(initial, form({ name: "Bob\r\nBcc: victim@example.com" }));
    const sent = sendMail.mock.calls[0][0] as { subject: string };
    expect(sent.subject).not.toMatch(/[\r\n]/);
  });
});
