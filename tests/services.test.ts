import { describe, expect, it } from "vitest";
import { SERVICES, ENGAGEMENTS, FAQS, FEATURED_TESTIMONIALS } from "@/config/services";
import { listSlugs } from "@/lib/notes";
import portfolioData from "@/data/portfolio.json";

// /hire renders from this config AND builds its JSON-LD from it. A stale entry
// therefore produces both a broken link and structured data describing content
// that isn't there — which is worse than shipping no structured data at all.
describe("services config", () => {
  it("links every proof reference to a published note", () => {
    const published = new Set(listSlugs());
    for (const s of SERVICES) {
      if (!s.proof) continue;
      expect(published.has(s.proof), `${s.slug} -> ${s.proof}`).toBe(true);
    }
  });

  it("gives every service a unique slug for its #anchor and @id", () => {
    const slugs = SERVICES.map((s) => s.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("uses anchor-safe slugs", () => {
    for (const s of SERVICES) expect(s.slug).toMatch(/^[a-z0-9-]+$/);
  });

  it("gives every service deliverables and buyer-intent phrases", () => {
    for (const s of SERVICES) {
      expect(s.title, s.slug).toBeTruthy();
      expect(s.summary, s.slug).toBeTruthy();
      expect(s.deliverables.length, s.slug).toBeGreaterThan(0);
      expect(s.intent.length, s.slug).toBeGreaterThan(0);
    }
  });

  it("answers the questions a foreign client actually asks", () => {
    const text = FAQS.map((f) => `${f.q} ${f.a}`).join(" ").toLowerCase();
    // Availability outside India, timezone overlap and engagement shape are
    // the three blockers for a non-local buyer. If an edit drops one, the AI
    // assistants reading this page lose the answer.
    expect(text).toContain("outside india");
    expect(text).toMatch(/utc\+5:30/);
    expect(text).toMatch(/overlap/);
  });

  it("gives every FAQ a non-empty question and answer", () => {
    for (const f of FAQS) {
      expect(f.q.endsWith("?"), f.q).toBe(true);
      expect(f.a.length).toBeGreaterThan(40);
    }
  });

  it("describes each engagement model completely", () => {
    expect(ENGAGEMENTS.length).toBeGreaterThan(0);
    for (const e of ENGAGEMENTS) {
      expect(e.name).toBeTruthy();
      expect(e.shape).toBeTruthy();
      expect(e.fit).toBeTruthy();
    }
  });
});

// /hire looks these up by name. A rename or removal in portfolio.json would
// silently drop the testimonial from the page rather than fail the build.
describe("featured testimonials", () => {
  it("resolves every featured name to a real testimonial", () => {
    const byName = new Set(portfolioData.testimonials.map((t) => t.name));
    for (const name of FEATURED_TESTIMONIALS) {
      expect(byName.has(name), name).toBe(true);
    }
  });

  it("lists no duplicates", () => {
    expect(new Set(FEATURED_TESTIMONIALS).size).toBe(FEATURED_TESTIMONIALS.length);
  });

  it("features testimonials with substantive content", () => {
    for (const name of FEATURED_TESTIMONIALS) {
      const t = portfolioData.testimonials.find((x) => x.name === name)!;
      expect(t.content.length, name).toBeGreaterThan(200);
      expect(t.title, name).toBeTruthy();
    }
  });
});

// PAGE_SIZE is imported by both a "use client" component and server-side
// metadata. It lived in the client module once, where the server read it as
// undefined and quietly turned the page maths into NaN.
describe("pagination constant", () => {
  it("is a usable positive integer", async () => {
    const { PAGE_SIZE } = await import("@/config/pagination");
    expect(Number.isInteger(PAGE_SIZE)).toBe(true);
    expect(PAGE_SIZE).toBeGreaterThan(0);
  });

  it("lives outside any 'use client' module so the server can read it", async () => {
    const fs = await import("node:fs");
    const src = fs.readFileSync("config/pagination.ts", "utf8");
    // The directive is only a directive as the first statement in the file.
    // Matching the bare string would also hit the comment that explains why
    // this module exists, so anchor to the top of the file.
    const firstStatement = src
      .split("\n")
      .find((l) => l.trim() && !l.trim().startsWith("//") && !l.trim().startsWith("*") && !l.trim().startsWith("/*"));
    expect(firstStatement ?? "").not.toMatch(/^\s*["']use client["']/);
  });

  it("paginates the published notes into more than one page", async () => {
    const { PAGE_SIZE } = await import("@/config/pagination");
    const { listNotes } = await import("@/lib/notes");
    expect(Math.ceil(listNotes().length / PAGE_SIZE)).toBeGreaterThan(1);
  });
});
