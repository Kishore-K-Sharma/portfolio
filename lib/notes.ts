import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { renderMarkdown } from "./markdown";
import {
  WRITING_CATEGORIES,
  type CategorySlug,
  normalizeCategory,
} from "@/config/categories";

export interface NoteFrontmatter {
  title: string;
  description: string;
  date: string; // ISO YYYY-MM-DD
  /** Optional ISO date the post was last meaningfully revised. Powers dateModified. */
  updated?: string;
  tags?: string[];
  /** One of the slugs from config/categories. Defaults to "engineering". */
  category?: CategorySlug;
  /** Estimated read time in minutes; computed if absent. */
  readMin?: number;
  draft?: boolean;
}

/** Frontmatter-only view — cheap to compute, no HTML rendering required. */
export interface NoteMeta {
  slug: string;
  title: string;
  description: string;
  date: string;
  updated?: string;
  tags: string[];
  category: CategorySlug;
  readMin: number;
  wordCount: number;
  draft?: boolean;
}

/** Full note — meta + raw markdown + rendered HTML. Async to load. */
export interface Note extends NoteMeta {
  content: string;
  html: string;
}

const NOTES_DIR = path.join(process.cwd(), "content", "notes");

// Slug comes from URL params on dynamic routes — restrict to filename-safe
// characters so a crafted slug (e.g. "..%2F..%2FREADME") can't escape NOTES_DIR
// via path.join, which only collapses ".." segments without bounding the result.
// Length-capped: slugs come from the URL, and an unbounded pattern lets
// arbitrarily long keys reach the filesystem lookup.
const SLUG_PATTERN = /^[a-zA-Z0-9_-]{1,120}$/;

function countWords(text: string): number {
  return text.replace(/[^\w\s]/g, " ").split(/\s+/).filter(Boolean).length;
}

function wordsPerMinute(text: string): number {
  return Math.max(1, Math.round(countWords(text) / 220));
}

type NoteSource = { fm: Partial<NoteFrontmatter>; content: string };

// ── Caches ──────────────────────────────────────────────────────────────────
// Content files ship inside the deployment and never change at runtime, so
// every read/parse is memoisable for the process lifetime. This matters
// because the root layout reads headers() for the CSP nonce, which makes every
// page render per request: without these caches, one article request re-reads
// and re-parses all 62 markdown files (relatedNotes -> listNotes -> every
// file), and the sitemap does it several times over.
//
// Disabled in development so editing content shows up without a restart.
const CACHE_ENABLED = process.env.NODE_ENV !== "development";
const sourceCache = new Map<string, NoteSource | null>();
const metaCache = new Map<string, NoteMeta | null>();
const listCache = new Map<boolean, NoteMeta[]>();

function readSourceUncached(slug: string): NoteSource | null {
  if (!SLUG_PATTERN.test(slug)) return null;
  const mdPath = path.join(NOTES_DIR, `${slug}.md`);
  const mdxPath = path.join(NOTES_DIR, `${slug}.mdx`);
  const file = fs.existsSync(mdPath) ? mdPath : fs.existsSync(mdxPath) ? mdxPath : null;
  if (!file) return null;

  const raw = fs.readFileSync(file, "utf8");
  const parsed = matter(raw);
  return { fm: parsed.data as Partial<NoteFrontmatter>, content: parsed.content };
}

function readSource(slug: string): NoteSource | null {
  if (!CACHE_ENABLED) return readSourceUncached(slug);
  if (sourceCache.has(slug)) return sourceCache.get(slug) ?? null;
  const result = readSourceUncached(slug);
  // Only cache hits. Misses are keyed by whatever slug the request carried,
  // so caching them lets anyone grow this Map without bound.
  if (result) sourceCache.set(slug, result);
  return result;
}

/**
 * Raw markdown body for a note, with frontmatter stripped. Exposed so routes
 * that serve the source text (llms.txt) reuse the same slug validation and
 * cache rather than re-reading the file themselves.
 */
export function readNoteBody(slug: string): string | null {
  return readSource(slug)?.content ?? null;
}

/** Load metadata only — synchronous, used by listings/sitemap/OG. */
export function loadNoteMeta(slug: string): NoteMeta | null {
  if (CACHE_ENABLED && metaCache.has(slug)) return metaCache.get(slug) ?? null;
  const result = loadNoteMetaUncached(slug);
  if (CACHE_ENABLED && result) metaCache.set(slug, result);
  return result;
}

function loadNoteMetaUncached(slug: string): NoteMeta | null {
  const r = readSource(slug);
  if (!r) return null;
  const { fm, content } = r;
  if (!fm.title || !fm.description || !fm.date) return null;

  return {
    slug,
    title: fm.title,
    description: fm.description,
    date: fm.date,
    updated: fm.updated,
    tags: fm.tags ?? [],
    category: normalizeCategory(fm.category),
    draft: fm.draft ?? false,
    readMin: fm.readMin ?? wordsPerMinute(content),
    wordCount: countWords(content),
  };
}

/** Notes grouped by category, with counts. Always returns every known category. */
export function listCategoriesWithCounts(): { slug: CategorySlug; label: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const n of listNotes()) {
    counts.set(n.category, (counts.get(n.category) ?? 0) + 1);
  }
  return WRITING_CATEGORIES.map((c) => ({
    slug: c.slug,
    label: c.label,
    count: counts.get(c.slug) ?? 0,
  }));
}

export function notesByCategory(category: CategorySlug): NoteMeta[] {
  return listNotes().filter((n) => n.category === category);
}

/** Load full note including rendered HTML. Async because shiki is async. */
export async function loadNote(slug: string): Promise<Note | null> {
  const r = readSource(slug);
  if (!r) return null;
  const meta = loadNoteMeta(slug);
  if (!meta) return null;
  const html = await renderMarkdown(r.content);
  return { ...meta, content: r.content, html };
}

export function listNotes({ includeDrafts = false } = {}): NoteMeta[] {
  if (CACHE_ENABLED) {
    const hit = listCache.get(includeDrafts);
    if (hit) return hit;
  }
  const result = listNotesUncached(includeDrafts);
  if (CACHE_ENABLED) listCache.set(includeDrafts, result);
  return result;
}

function listNotesUncached(includeDrafts: boolean): NoteMeta[] {
  if (!fs.existsSync(NOTES_DIR)) return [];
  const files = fs.readdirSync(NOTES_DIR).filter((f) => f.endsWith(".md") || f.endsWith(".mdx"));
  return files
    .map((file) => loadNoteMeta(file.replace(/\.(md|mdx)$/, "")))
    .filter((n): n is NoteMeta => !!n)
    .filter((n) => includeDrafts || !n.draft)
    .sort((a, b) => b.date.localeCompare(a.date));
}

export function listSlugs(): string[] {
  return listNotes().map((n) => n.slug);
}

/** All tags across published notes, with post count, sorted by frequency desc. */
export function listTags(): { tag: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const n of listNotes()) {
    for (const t of n.tags ?? []) {
      counts.set(t, (counts.get(t) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

/**
 * A tag page with one or two articles repeats what those articles already say,
 * so search engines crawl it and decline to index it. Such pages stay usable
 * for readers but are marked noindex and left out of the sitemap.
 */
const MIN_NOTES_FOR_INDEXED_TAG = 3;

export function isIndexableTag(count: number): boolean {
  return count >= MIN_NOTES_FOR_INDEXED_TAG;
}

export function notesByTag(tag: string): NoteMeta[] {
  const t = tag.toLowerCase();
  return listNotes().filter((n) => (n.tags ?? []).some((x) => x.toLowerCase() === t));
}

/** Slugify a tag for URL use (preserve simple cases, lowercase, hyphenate). */
export function tagSlug(tag: string): string {
  return tag.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
}

// djb2 hash — small, stable, no deps. Used to pick neighbors deterministically.
function hashSlug(s: string): number {
  let h = 5381;
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  }
  return h;
}

/**
 * Pick a prev/next pair for a given note that is NOT in date order, but is
 * stable per slug — so static generation produces consistent HTML and a user
 * walking forward through "next → next → next" doesn't see the same post twice
 * in a row. Falls back gracefully when there are 0 or 1 other notes.
 */
export function relatedNotes(currentSlug: string): { prev: NoteMeta | null; next: NoteMeta | null } {
  const others = listNotes().filter((n) => n.slug !== currentSlug);
  if (others.length === 0) return { prev: null, next: null };
  if (others.length === 1) return { prev: null, next: others[0] };

  const seed = hashSlug(currentSlug);
  const nextIdx = seed % others.length;
  // Different multiplicative spread so prev rarely collides with next.
  let prevIdx = ((seed * 2654435761) >>> 0) % others.length;
  if (prevIdx === nextIdx) prevIdx = (prevIdx + 1) % others.length;

  return { prev: others[prevIdx], next: others[nextIdx] };
}

/**
 * Resolve a tag URL segment to a real tag, or null. Accepts both raw and
 * already-decoded params, and never throws on a malformed `%` escape (which
 * previously turned /writing/tag/%zz into a 500). Callers must 404 on null and
 * never render the raw segment: it is attacker-controlled text.
 */
export function resolveTagParam(raw: string): { tag: string; count: number } | null {
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    // malformed escape: fall through with the raw value
  }
  return listTags().find((t) => tagSlug(t.tag) === decoded || tagSlug(t.tag) === raw) ?? null;
}
