import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  MIN_RESPONSE_MS,
  __GENERIC_FAILURE,
  failure,
  settleAfter,
  type FailureReason,
} from "@/lib/contact-response";

const ALL_REASONS: FailureReason[] = [
  "rate_limited",
  "captcha_missing_token",
  "captcha_rejected",
  "captcha_misconfigured",
  "mail_not_configured",
  "mail_send_failed",
];

// The correlation id is the only part of the message allowed to differ between
// two failures. Strip it to compare the caller-visible text itself.
const withoutRef = (m: string | undefined) => (m ?? "").replace(/\(ref: [0-9a-f]+\)/, "(ref: X)");

describe("failure() response uniformity", () => {
  beforeEach(() => vi.spyOn(console, "error").mockImplementation(() => {}));
  afterEach(() => vi.restoreAllMocks());

  it("returns an identical message for every internal reason", () => {
    const messages = new Set(ALL_REASONS.map((r) => withoutRef(failure(r).message)));
    expect(messages.size).toBe(1);
  });

  it("returns an identical state shape for every internal reason", () => {
    for (const reason of ALL_REASONS) {
      const state = failure(reason);
      expect(state.success).toBe(false);
      expect(state.errors).toBeUndefined();
      expect(Object.keys(state).sort()).toEqual(["errors", "message", "success"]);
    }
  });

  it("never leaks the internal reason to the caller", () => {
    // Mechanism names, matched on word boundaries. "email me directly" is the
    // intended call to action and is not a mechanism disclosure.
    const MECHANISMS =
      /\b(rate[- ]?limit(ed|ing)?|throttl\w*|captcha|turnstile|cloudflare|smtp|gmail|nodemailer|redis|upstash|config\w*|misconfig\w*|unavailable)\b/i;
    for (const reason of ALL_REASONS) {
      const message = failure(reason).message ?? "";
      expect(message).not.toContain(reason);
      expect(message).not.toMatch(MECHANISMS);
    }
  });

  it("never leaks a thrown error's contents to the caller", () => {
    const err = Object.assign(new Error("535 auth failed for user@example.com"), {
      code: "EAUTH",
      responseCode: 535,
    });
    const message = failure("mail_send_failed", err).message ?? "";
    expect(message).not.toContain("535");
    expect(message).not.toContain("EAUTH");
    expect(message).not.toContain("user@example.com");
    expect(withoutRef(message)).toBe(`${__GENERIC_FAILURE} (ref: X)`);
  });

  it("logs the real reason server-side against the id shown to the caller", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const state = failure("rate_limited");
    const ref = /\(ref: ([0-9a-f]+)\)/.exec(state.message ?? "")?.[1];
    expect(ref).toBeTruthy();
    const logged = JSON.parse(spy.mock.calls.at(-1)![0] as string);
    expect(logged).toMatchObject({ event: "contact_form_failure", ref, reason: "rate_limited" });
  });

  it("logs only a narrow error shape, not the raw object", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const err = Object.assign(new Error("boom"), {
      code: "EAUTH",
      responseCode: 535,
      // Fields an SMTP client can hang off an error — must not reach the log.
      auth: { user: "me@example.com", pass: "app-password" },
      stack: "SECRET STACK",
    });
    failure("mail_send_failed", err);
    const line = spy.mock.calls.at(-1)![0] as string;
    expect(line).not.toContain("app-password");
    expect(line).not.toContain("SECRET STACK");
    expect(JSON.parse(line).detail).toEqual({
      name: "Error",
      message: "boom",
      code: "EAUTH",
      responseCode: 535,
    });
  });

  it("issues a fresh, non-sequential id per failure", () => {
    const refs = Array.from({ length: 50 }, () => failure("rate_limited").message);
    expect(new Set(refs).size).toBe(50);
  });

  it("uses one id alphabet and length regardless of reason", () => {
    for (const reason of ALL_REASONS) {
      const ref = /\(ref: ([0-9a-f]+)\)/.exec(failure(reason).message ?? "")?.[1];
      expect(ref).toMatch(/^[0-9a-f]{12}$/);
    }
  });
});

describe("settleAfter() timing floor", () => {
  it("pads a fast branch up to the floor", async () => {
    const started = Date.now();
    await settleAfter(started, 120);
    expect(Date.now() - started).toBeGreaterThanOrEqual(115);
  });

  it("does not extend a branch that already exceeded the floor", async () => {
    const started = Date.now() - 500;
    const t0 = Date.now();
    await settleAfter(started, 120);
    expect(Date.now() - t0).toBeLessThan(50);
  });

  it("collapses the spread between a fast and a slow branch", async () => {
    // A rate-limit rejection returns immediately; a captcha rejection only
    // after a network round trip. Both must land on the same floor.
    const fast = Date.now();
    await settleAfter(fast, 150);
    const fastMs = Date.now() - fast;

    const slow = Date.now();
    await new Promise((r) => setTimeout(r, 80)); // simulated round trip
    await settleAfter(slow, 150);
    const slowMs = Date.now() - slow;

    expect(Math.abs(fastMs - slowMs)).toBeLessThan(40);
  });

  it("defaults to the shared floor", () => {
    expect(MIN_RESPONSE_MS).toBeGreaterThanOrEqual(500);
  });
});
