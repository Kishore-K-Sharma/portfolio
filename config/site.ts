/**
 * Site-wide configuration.
 * Set BASE_URL and GA_MEASUREMENT_ID in your .env.local (dev) or Vercel dashboard (prod).
 * Fallbacks are used so the build never fails if env vars are missing.
 */

// GA4 measurement IDs match `G-` followed by alphanumerics. Anything else is
// rejected so the env value can never be coerced into script content.
const GA_ID_PATTERN = /^G-[A-Z0-9]+$/;

const rawGaId = process.env.GA_MEASUREMENT_ID ?? "";

// Every canonical URL, og:url, JSON-LD @id and sitemap entry is built by
// string-concatenating a path onto baseUrl. A trailing slash on the env value
// therefore produces "https://host//writing" everywhere — which search engines
// treat as a URL distinct from the real one, so canonicals self-conflict and
// the submitted sitemap lists addresses that do not match the served pages.
// Normalise here rather than trusting whoever sets the variable.
function normalizeBaseUrl(raw: string): string {
  return raw.trim().replace(/\/+$/, "");
}

export const siteConfig = {
  baseUrl: normalizeBaseUrl(process.env.BASE_URL ?? "https://kishorek.dev"),
  /** Validated GA4 measurement ID, or null if unset / malformed. */
  gaMeasurementId: GA_ID_PATTERN.test(rawGaId) && !/^G-X+$/.test(rawGaId) ? rawGaId : null,
};
