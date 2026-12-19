import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import portfolioData from "@/data/portfolio.json";
import { isIndexableTag, listNotes, listTags, notesByTag, tagSlug } from "@/lib/notes";
import { listWork } from "@/lib/work";

export default function sitemap(): MetadataRoute.Sitemap {
  const notes = listNotes();
  const work = listWork();
  const tags = listTags().filter(({ count }) => isIndexableTag(count));

  // Real edit dates only. Google uses lastmod when it is consistently accurate
  // and ignores it when every URL claims to have changed on every fetch, so
  // pages with no tracked date leave it out.
  const newest = (dates: string[]) => new Date([...dates].sort().at(-1)!);
  const profile = new Date(portfolioData.lastUpdated);
  const noteDate = (n: { date: string; updated?: string }) => n.updated ?? n.date;
  const latestNote = newest(notes.map(noteDate));
  const latestHome = newest([portfolioData.lastUpdated, ...notes.map(noteDate)]);

  return [
    { url: siteConfig.baseUrl, lastModified: latestHome, changeFrequency: "monthly", priority: 1 },
    { url: `${siteConfig.baseUrl}/work`, lastModified: profile, changeFrequency: "monthly", priority: 0.95 },
    { url: `${siteConfig.baseUrl}/writing`, lastModified: latestNote, changeFrequency: "weekly", priority: 0.9 },
    // High priority: this is the page commercial-intent search should land on.
    { url: `${siteConfig.baseUrl}/hire`, lastModified: profile, changeFrequency: "monthly", priority: 0.9 },
    // Recruiter-intent landing page: stack + seniority in the title.
    { url: `${siteConfig.baseUrl}/resume`, lastModified: profile, changeFrequency: "monthly", priority: 0.9 },
    { url: `${siteConfig.baseUrl}/about`, lastModified: profile, changeFrequency: "monthly", priority: 0.8 },
    { url: `${siteConfig.baseUrl}/uses`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${siteConfig.baseUrl}/privacy`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${siteConfig.baseUrl}/terms`, changeFrequency: "yearly", priority: 0.3 },
    ...work.map((w) => ({
      url: `${siteConfig.baseUrl}/work/${w.slug}`,
      // Last real edit, not the engagement start — a case study revised this
      // month should not tell crawlers it has been stale since 2023.
      lastModified: w.updated
        ? new Date(w.updated)
        : w.endDate === "Present"
          ? profile
          : new Date(`${w.endDate}-01`),
      changeFrequency: "yearly" as const,
      priority: 0.85,
      // OG cover image — surfaces in Google Image Search and improves rich-card
      // rendering. The dynamic /opengraph-image route returns a 1200x630 PNG.
      images: [`${siteConfig.baseUrl}/work/${w.slug}/opengraph-image`],
    })),
    ...notes.map((n) => ({
      url: `${siteConfig.baseUrl}/writing/${n.slug}`,
      lastModified: new Date(noteDate(n)),
      changeFrequency: "yearly" as const,
      priority: 0.8,
      images: [`${siteConfig.baseUrl}/writing/${n.slug}/opengraph-image`],
    })),
    ...tags.map(({ tag }) => ({
      url: `${siteConfig.baseUrl}/writing/tag/${tagSlug(tag)}`,
      lastModified: newest(notesByTag(tag).map(noteDate)),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
