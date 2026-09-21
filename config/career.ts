// ── Experience, derived rather than written down ────────────────────────────
// The site previously hard-coded "6.5+" in nine places. By the time anyone
// noticed, it understated the real figure by seven months — and every one of
// those places would have had to be found and edited by hand to fix it.
// Compute it from the one date that is actually a fact.

/** First day of professional experience. */
export const CAREER_START_ISO = "2019-08-23";

/** Whole years elapsed since the career start, never negative. */
export function experienceYears(now: Date = new Date()): number {
  const start = new Date(`${CAREER_START_ISO}T00:00:00Z`);
  let years = now.getUTCFullYear() - start.getUTCFullYear();
  const monthDelta = now.getUTCMonth() - start.getUTCMonth();
  // Not yet reached this year's anniversary — the year hasn't completed.
  if (monthDelta < 0 || (monthDelta === 0 && now.getUTCDate() < start.getUTCDate())) {
    years -= 1;
  }
  return Math.max(0, years);
}

/** Display form used across the site, e.g. "7+". */
export function experienceLabel(now: Date = new Date()): string {
  return `${experienceYears(now)}+`;
}

/**
 * Word form for prose, e.g. "Seven". Prose can't interpolate cleanly in the
 * JSON content, so the written copy is checked against this by a test rather
 * than generated — the build tells you when a sentence has gone stale.
 */
const WORDS = [
  "Zero", "One", "Two", "Three", "Four", "Five", "Six",
  "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve",
];

export function experienceWord(now: Date = new Date()): string {
  const y = experienceYears(now);
  return WORDS[y] ?? String(y);
}
