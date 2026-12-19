import fs from "node:fs";
import { describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import { isIndexableTag, listTags } from "@/lib/notes";
import portfolioData from "@/data/portfolio.json";
import { resumeMarkdown } from "@/lib/resume-text";

describe("sitemap", () => {
  const entries = sitemap();

  it("never reports a page as modified just now", () => {
    const anHourAgo = Date.now() - 3_600_000;
    for (const e of entries) {
      if (!e.lastModified) continue;
      const t = new Date(e.lastModified).getTime();
      expect(Number.isNaN(t), e.url).toBe(false);
      // Day-granular dates: midnight UTC, not a request timestamp.
      expect(t % 86_400_000 === 0 || t < anHourAgo, e.url).toBe(true);
    }
  });

  it("dates the resume from the data it renders", () => {
    const resume = entries.find((e) => e.url.endsWith("/resume"))!;
    expect(resume.lastModified).toEqual(new Date(portfolioData.lastUpdated));
  });
});

describe("tag pages", () => {
  it("lists only tags with enough articles to stand on their own", () => {
    const listed = sitemap().filter((e) => e.url.includes("/writing/tag/"));
    const expected = listTags().filter((t) => isIndexableTag(t.count));
    expect(listed).toHaveLength(expected.length);
    expect(listed.length).toBeGreaterThan(0);
    expect(listed.length).toBeLessThan(listTags().length);
  });
});

describe("IndexNow", () => {
  it("submits the pages recruiters should land on", () => {
    const script = fs.readFileSync("scripts/indexnow.mjs", "utf8");
    for (const p of ["/resume", "/hire", "/about", "/work"]) {
      expect(script).toContain("`${BASE_URL}" + p + "`");
    }
  });
});

describe("public career data", () => {
  const text = resumeMarkdown("https://kishorek.dev") + JSON.stringify(portfolioData);

  it("carries no phone number", () => {
    expect(text).not.toMatch(/\+91|tel:|\b\d{10}\b/);
  });

  it("states the full legal name in the plain-text resume", () => {
    expect(text).toContain("Kishore Kumar Sharma");
  });
});
