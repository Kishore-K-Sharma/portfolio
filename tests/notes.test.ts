import { describe, expect, it } from "vitest";
import { listNotes, listSlugs, loadNoteMeta, readNoteBody, relatedNotes, tagSlug } from "@/lib/notes";
import { loadWorkMeta, listWork } from "@/lib/work";

// Slugs arrive from URL params on dynamic routes. path.join collapses ".."
// without bounding the result, so the SLUG_PATTERN guard is the only thing
// keeping a crafted slug inside the content directory.
const TRAVERSAL_SLUGS = [
  "../README",
  "../../package",
  "..%2F..%2FREADME",
  "/etc/passwd",
  "foo/bar",
  "foo.bar",
  "",
  ".",
  "..",
];

describe("slug validation", () => {
  it.each(TRAVERSAL_SLUGS)("rejects note slug %j", (slug) => {
    expect(loadNoteMeta(slug)).toBeNull();
    expect(readNoteBody(slug)).toBeNull();
  });

  it.each(TRAVERSAL_SLUGS)("rejects work slug %j", (slug) => {
    expect(loadWorkMeta(slug)).toBeNull();
  });

  it("accepts a real slug", () => {
    const slug = listSlugs()[0];
    expect(slug).toBeTruthy();
    expect(loadNoteMeta(slug)).not.toBeNull();
  });
});

describe("listNotes", () => {
  it("returns published notes sorted newest first", () => {
    const notes = listNotes();
    expect(notes.length).toBeGreaterThan(0);
    const dates = notes.map((n) => n.date);
    expect([...dates].sort((a, b) => b.localeCompare(a))).toEqual(dates);
  });

  it("excludes drafts by default and includes them on request", () => {
    expect(listNotes().every((n) => !n.draft)).toBe(true);
    expect(listNotes({ includeDrafts: true }).length).toBeGreaterThanOrEqual(listNotes().length);
  });

  it("returns a stable cached reference rather than re-reading every file", () => {
    expect(listNotes()).toBe(listNotes());
    expect(listWork()).toBe(listWork());
  });

  it("gives every note the fields the page and JSON-LD depend on", () => {
    for (const n of listNotes()) {
      expect(n.title, n.slug).toBeTruthy();
      expect(n.description, n.slug).toBeTruthy();
      expect(n.date, n.slug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(n.readMin, n.slug).toBeGreaterThan(0);
    }
  });
});

describe("relatedNotes", () => {
  it("is deterministic for a given slug so static output stays stable", () => {
    const slug = listSlugs()[0];
    expect(relatedNotes(slug)).toEqual(relatedNotes(slug));
  });

  it("never links a note to itself and never repeats prev as next", () => {
    for (const slug of listSlugs()) {
      const { prev, next } = relatedNotes(slug);
      expect(prev?.slug).not.toBe(slug);
      expect(next?.slug).not.toBe(slug);
      expect(prev?.slug).not.toBe(next?.slug);
    }
  });
});

describe("tagSlug", () => {
  it("produces URL-safe slugs", () => {
    expect(tagSlug("AI Engineering")).toBe("ai-engineering");
    expect(tagSlug("C++")).toBe("c");
    expect(tagSlug("Node.js")).toBe("nodejs");
  });
});

describe("resolveTagParam (tag URLs are attacker-controlled)", () => {
  it("resolves a real tag", async () => {
    const { listTags, tagSlug, resolveTagParam } = await import("@/lib/notes");
    const first = listTags()[0];
    expect(resolveTagParam(tagSlug(first.tag))?.tag).toBe(first.tag);
  });

  it("returns null for unknown text instead of echoing it", async () => {
    const { resolveTagParam } = await import("@/lib/notes");
    expect(resolveTagParam("Click here to claim your prize")).toBeNull();
  });

  it("does not throw on a malformed percent escape", async () => {
    const { resolveTagParam } = await import("@/lib/notes");
    expect(() => resolveTagParam("%zz")).not.toThrow();
    expect(resolveTagParam("%zz")).toBeNull();
  });
});

describe("slug lookups", () => {
  it("rejects over-long slugs", async () => {
    const { loadNoteMeta } = await import("@/lib/notes");
    expect(loadNoteMeta("a".repeat(500))).toBeNull();
  });
});
