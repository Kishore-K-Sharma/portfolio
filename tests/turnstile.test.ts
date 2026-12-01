import { afterEach, describe, expect, it, vi } from "vitest";

// siteConfig reads BASE_URL at import time, so import after stubbing env.
async function load() {
  vi.resetModules();
  return import("@/lib/turnstile");
}

const HOST = "kishorek.dev";

function mockSiteverify(body: Record<string, unknown>) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify(body), { status: 200 }))
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("verifyTurnstile in production", () => {
  function prod() {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "test-secret");
    vi.stubEnv("BASE_URL", `https://${HOST}`);
  }

  it("accepts a token for this host from the contact widget", async () => {
    prod();
    const { TURNSTILE_ACTION, verifyTurnstile } = await load();
    mockSiteverify({ success: true, hostname: HOST, action: TURNSTILE_ACTION });
    expect(await verifyTurnstile("tok", "1.2.3.4")).toEqual({ ok: true });
  });

  it("rejects when Cloudflare omits the hostname", async () => {
    prod();
    const { TURNSTILE_ACTION, verifyTurnstile } = await load();
    mockSiteverify({ success: true, action: TURNSTILE_ACTION });
    expect((await verifyTurnstile("tok", "1.2.3.4")).ok).toBe(false);
  });

  it("rejects a token issued for another host", async () => {
    prod();
    const { TURNSTILE_ACTION, verifyTurnstile } = await load();
    mockSiteverify({ success: true, hostname: "evil.example", action: TURNSTILE_ACTION });
    expect((await verifyTurnstile("tok", "1.2.3.4")).ok).toBe(false);
  });

  it("rejects a token solved for a different action", async () => {
    prod();
    const { verifyTurnstile } = await load();
    mockSiteverify({ success: true, hostname: HOST, action: "login" });
    expect((await verifyTurnstile("tok", "1.2.3.4")).ok).toBe(false);
  });

  it("fails closed when the secret is missing", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "");
    const { verifyTurnstile } = await load();
    expect((await verifyTurnstile("tok", "1.2.3.4")).ok).toBe(false);
  });

  it("fails closed when BASE_URL is missing or malformed", async () => {
    prod();
    vi.stubEnv("BASE_URL", "");
    const { TURNSTILE_ACTION, verifyTurnstile } = await load();
    mockSiteverify({ success: true, hostname: HOST, action: TURNSTILE_ACTION });
    expect((await verifyTurnstile("tok", "1.2.3.4")).ok).toBe(false);
  });
});

describe("verifyTurnstile in development", () => {
  it("tolerates the placeholder hostname and missing action of test keys", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "test-secret");
    const { verifyTurnstile } = await load();
    mockSiteverify({ success: true });
    expect(await verifyTurnstile("tok", "1.2.3.4")).toEqual({ ok: true });
  });
});
