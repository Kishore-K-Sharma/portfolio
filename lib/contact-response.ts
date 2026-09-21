// ── Contact form failure responses ──────────────────────────────────────────
//
// Every non-validation failure returns a byte-identical message. Distinct
// messages ("too many submissions", "could not verify you are human",
// "temporarily unavailable") are a state oracle: they let an unauthenticated
// caller map the backend by reading the response — whether a rate limiter
// exists and what trips it, whether the captcha is the gate, and whether mail
// delivery is currently broken. The last one is the worst: it advertises a
// window during which inquiries are being lost.
//
// The real reason is logged server-side against a correlation id. The id is
// random, non-enumerable, and carries no meaning to the caller — it exists so
// a genuine visitor can quote it and the owner can find the matching log line.

/** Internal failure classes. Never exposed to the caller — log-side only. */
export type FailureReason =
  | "rate_limited"
  | "captcha_missing_token"
  | "captcha_rejected"
  | "captcha_misconfigured"
  | "mail_not_configured"
  | "mail_send_failed";

export type ContactFormState = {
  message?: string;
  errors?: Partial<Record<"name" | "email" | "message", string[]>>;
  success: boolean;
};

/**
 * The single user-facing failure string. Deliberately covers every branch:
 * "try again" serves the rate-limit and captcha cases, "email me directly"
 * serves the delivery cases. Do not add reason-specific variants.
 */
const GENERIC_FAILURE =
  "Something went wrong and your message wasn't sent. Please try again in a moment, or email me directly.";

/** Minimum wall-clock duration of a submit, in ms — see settleAfter(). */
export const MIN_RESPONSE_MS = 600;

function correlationId(): string {
  // Opaque and uniform: same alphabet and length for every failure, so the id
  // itself never hints at which branch produced it.
  return crypto.randomUUID().replace(/-/g, "").slice(0, 12);
}

/**
 * Build the caller-facing failure state and emit the real reason to the server
 * log. `detail` is for operator context only and must never be returned.
 */
export function failure(reason: FailureReason, detail?: unknown): ContactFormState {
  const ref = correlationId();
  console.error(
    JSON.stringify({
      event: "contact_form_failure",
      ref,
      reason,
      detail: detail === undefined ? undefined : describe(detail),
    }),
  );
  return {
    message: `${GENERIC_FAILURE} (ref: ${ref})`,
    success: false,
    errors: undefined,
  };
}

/**
 * Narrow an unknown thrown value to a small, safe log shape. Logging a raw
 * SMTP error object can drag in the server conversation and connection config;
 * only the fields needed to diagnose are kept.
 */
function describe(err: unknown): Record<string, unknown> {
  if (typeof err !== "object" || err === null) return { value: typeof err };
  const e = err as { name?: unknown; message?: unknown; code?: unknown; responseCode?: unknown };
  return {
    name: typeof e.name === "string" ? e.name : undefined,
    message: typeof e.message === "string" ? e.message : undefined,
    code: typeof e.code === "string" || typeof e.code === "number" ? e.code : undefined,
    responseCode: typeof e.responseCode === "number" ? e.responseCode : undefined,
  };
}

/**
 * Hold the response until at least `floorMs` has elapsed since `startedAt`.
 *
 * Identical text is not enough on its own: a rate-limit rejection returns in
 * ~1ms, a captcha rejection after a round trip to Cloudflare, and a delivery
 * failure after an SMTP attempt. That spread is readable with a stopwatch, so
 * the cheap branches are padded up to meet the expensive ones.
 */
export async function settleAfter(startedAt: number, floorMs = MIN_RESPONSE_MS): Promise<void> {
  const remaining = floorMs - (Date.now() - startedAt);
  if (remaining > 0) await new Promise((resolve) => setTimeout(resolve, remaining));
}

/** Exported for tests — asserts every branch produces one message. */
export const __GENERIC_FAILURE = GENERIC_FAILURE;
