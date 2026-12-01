import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { listNotes, listTags, tagSlug } from "@/lib/notes";
import { listWork } from "@/lib/work";

export default function sitemap(): MetadataRoute.Sitemap {
  const notes = listNotes();
  const work = listWork();
  const tags = listTags();
  const now = new Date();

  return [
    { url: siteConfig.baseUrl, lastModified: now, changeFrequency: "monthly", priority: 1 },
    { url: `${siteConfig.baseUrl}/work`, lastModified: now, changeFrequency: "monthly", priority: 0.95 },
    { url: `${siteConfig.baseUrl}/writing`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    // High priority: this is the page commercial-intent search should land on.
    { url: `${siteConfig.baseUrl}/hire`, lastModified: now, changeFrequency: "monthly", priority: 0.9 },
    // Recruiter-intent landing page: stack + seniority in the title.
    { url: `${siteConfig.baseUrl}/resume`, lastModified: now, changeFrequency: "monthly", priority: 0.9 },
    { url: `${siteConfig.baseUrl}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${siteConfig.baseUrl}/uses`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${siteConfig.baseUrl}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${siteConfig.baseUrl}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    ...work.map((w) => ({
      url: `${siteConfig.baseUrl}/work/${w.slug}`,
      // Last real edit, not the engagement start — a case study revised this
      // month should not tell crawlers it has been stale since 2023.
      lastModified: w.updated
        ? new Date(w.updated)
        : w.endDate === "Present"
          ? now
          : new Date(`${w.endDate}-01`),
      changeFrequency: "yearly" as const,
      priority: 0.85,
      // OG cover image — surfaces in Google Image Search and improves rich-card
      // rendering. The dynamic /opengraph-image route returns a 1200x630 PNG.
      images: [`${siteConfig.baseUrl}/work/${w.slug}/opengraph-image`],
    })),
    ...notes.map((n) => ({
      url: `${siteConfig.baseUrl}/writing/${n.slug}`,
      lastModified: new Date(n.date),
      changeFrequency: "yearly" as const,
      priority: 0.8,
      images: [`${siteConfig.baseUrl}/writing/${n.slug}/opengraph-image`],
    })),
    ...tags.map(({ tag }) => ({
      url: `${siteConfig.baseUrl}/writing/tag/${tagSlug(tag)}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
