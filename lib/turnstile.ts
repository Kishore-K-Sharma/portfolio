// Cloudflare Turnstile server-side verification.
//
// In dev (no secret configured) the check is skipped so the form still works
// against a local server. Production deployments MUST set TURNSTILE_SECRET_KEY.
import { siteConfig } from "@/config/site";
import type { FailureReason } from "@/lib/contact-response";

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

/** Must match `data-action` on the widget in components/sections/Contact.tsx. */
export const TURNSTILE_ACTION = "contact";

function expectedHostname(): string | null {
  try {
    return new URL(siteConfig.baseUrl).hostname;
  } catch {
    return null;
  }
}

type TurnstileResponse = {
  success?: boolean;
  hostname?: string;
  action?: string;
  "error-codes"?: string[];
};

/**
 * Verify a Turnstile token.
 *
 * Returns a classified reason rather than a bare boolean so the caller can log
 * *why* verification failed while still returning one generic message to the
 * browser. The distinction between "no token", "Cloudflare rejected it" and
 * "the secret is not configured" is operator information, not caller
 * information — it tells a prober exactly which control to attack.
 */
export async function verifyTurnstile(
  token: string | null,
  ip: string,
): Promise<{ ok: true } | { ok: false; reason: FailureReason }> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    // Fail CLOSED in production. A missing or misspelled TURNSTILE_SECRET_KEY
    // on the deployment must not silently disable bot protection — the only
    // signal would be the spam itself.
    if (process.env.NODE_ENV === "production") {
      return { ok: false, reason: "captcha_misconfigured" };
    }
    return { ok: true }; // dev fallback: no secret configured locally
  }
  if (!token) return { ok: false, reason: "captcha_missing_token" };

  const body = new URLSearchParams({ secret, response: token, remoteip: ip });

  try {
    const res = await fetch(VERIFY_URL, {
      method: "POST",
      body,
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      cache: "no-store",
      // Bound the round trip. Without this, an unreachable Cloudflare stalls
      // the server action until the platform timeout.
      signal: AbortSignal.timeout(5_000),
    });
    if (!res.ok) return { ok: false, reason: "captcha_rejected" };
    const data = (await res.json()) as TurnstileResponse;
    if (data.success !== true) return { ok: false, reason: "captcha_rejected" };

    // Defense-in-depth: ensure the token was issued for this site, not replayed
    // from another property using the same secret.
    // In production the hostname must be present AND match, and the token must
    // come from the contact widget (action), so a token solved on another page
    // or property can't be replayed here. Dev stays lenient: Cloudflare's test
    // keys return a placeholder hostname and no action.
    const strict = process.env.NODE_ENV === "production";
    const expected = expectedHostname();
    // A missing or malformed BASE_URL must not silently switch the check off.
    if (strict && !expected) return { ok: false, reason: "captcha_misconfigured" };
    if (expected && (strict || data.hostname) && data.hostname !== expected) {
      return { ok: false, reason: "captcha_rejected" };
    }
    if (strict && data.action !== TURNSTILE_ACTION) {
      return { ok: false, reason: "captcha_rejected" };
    }
    return { ok: true };
  } catch {
    return { ok: false, reason: "captcha_rejected" };
  }
}
