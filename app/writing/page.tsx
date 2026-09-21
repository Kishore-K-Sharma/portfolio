import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { Suspense } from "react";
import { listCategoriesWithCounts, listNotes, listTags, tagSlug } from "@/lib/notes";
import { safeJsonLd } from "@/lib/json-ld";
import { siteConfig } from "@/config/site";
import portfolioData from "@/data/portfolio.json";
import { NotesBrowser, type NoteSummary } from "@/components/notes/NotesBrowser";
import { PAGE_SIZE } from "@/config/pagination";

/** How many recent posts the Blog JSON-LD enumerates. See the note below. */
const BLOG_POSTS_IN_JSONLD = 12;

type SearchParams = Promise<{ page?: string; q?: string; category?: string }>;

/** Page number from the query string, clamped to a sane positive integer. */
function pageFrom(raw: string | undefined): number {
  const n = parseInt(raw ?? "1", 10);
  return Number.isFinite(n) && n > 1 ? n : 1;
}

// Per-page metadata rather than a single static object. With one static
// canonical, every ?page=N pointed back at page 1, which tells Google the
// paginated pages are duplicates and not worth indexing — so the posts only
// reachable from page 2 onward lost their listing signal entirely.
export async function generateMetadata(props: { searchParams: SearchParams }): Promise<Metadata> {
  const { page: rawPage } = await props.searchParams;
  // Clamp to the real last page. A ?page=99 renders the last page's posts, so
  // canonicalising it to itself would point at a URL whose content lives
  // elsewhere — the page it actually shows is the one to consolidate on.
  const lastPage = Math.max(1, Math.ceil(listNotes().length / PAGE_SIZE));
  const page = Math.min(pageFrom(rawPage), lastPage);
  const canonical = page > 1 ? `${siteConfig.baseUrl}/writing?page=${page}` : `${siteConfig.baseUrl}/writing`;
  const suffix = page > 1 ? ` — page ${page}` : "";

  return {
    ...baseMetadata,
    title: `Writing${suffix}`,
    alternates: { canonical },
    openGraph: { ...baseMetadata.openGraph, url: canonical },
  };
}

const baseMetadata: Metadata = {
  title: "Writing",
  description:
    "Long-form notes on architecture, distributed systems, microservices, and the engineering discipline behind production software.",
  keywords: [
    "software engineering blog",
    "backend architecture",
    "distributed systems",
    "microservices",
    "system design",
    "production engineering",
    "Kishore K Sharma",
  ],
  authors: [{ name: "Kishore K Sharma", url: siteConfig.baseUrl }],
  alternates: { canonical: `${siteConfig.baseUrl}/writing` },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
      "max-video-preview": -1,
    },
  },
  openGraph: {
    title: "Writing — Kishore K Sharma",
    description: "Notes on architecture, distributed systems, and shipping discipline.",
    type: "website",
    url: `${siteConfig.baseUrl}/writing`,
    siteName: "Kishore K Sharma",
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: "Writing — Kishore K Sharma",
    description: "Notes on architecture, distributed systems, and shipping discipline.",
  },
};

export default async function NotesIndex() {
  const notes = listNotes();
  const tags = listTags();
  const categories = listCategoriesWithCounts();
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  // Slim down for the client — drop raw markdown and rendered html.
  const summaries: NoteSummary[] = notes.map((n) => ({
    slug: n.slug,
    title: n.title,
    description: n.description,
    date: n.date,
    tags: n.tags ?? [],
    category: n.category,
    readMin: n.readMin,
  }));

  const author = {
    "@type": "Person" as const,
    "@id": `${siteConfig.baseUrl}/#person`,
    name: "Kishore K Sharma",
    url: siteConfig.baseUrl,
    sameAs: Object.values(portfolioData.personal.social),
  };

  const blogJsonLd = {
    "@context": "https://schema.org",
    "@type": "Blog",
    "@id": `${siteConfig.baseUrl}/writing`,
    name: "Writing — Kishore K Sharma",
    description:
      "Long-form notes on architecture, distributed systems, and the discipline behind production software.",
    url: `${siteConfig.baseUrl}/writing`,
    inLanguage: "en",
    author,
    publisher: author,
    // Capped, not exhaustive. Listing all 62 posts here cost 41KB of JSON-LD
    // (14% of the page) and told Google nothing it doesn't already get from
    // the sitemap plus each post's own BlogPosting node on its own page.
    blogPost: notes.slice(0, BLOG_POSTS_IN_JSONLD).map((n) => ({
      "@type": "BlogPosting",
      headline: n.title,
      description: n.description,
      url: `${siteConfig.baseUrl}/writing/${n.slug}`,
      datePublished: n.date,
      dateModified: n.date,
      // Reference the Person node declared above by @id rather than inlining
      // it again. Inlining repeated the full object — including the eight
      // sameAs URLs — once per post, which is identical in meaning to a node
      // reference but ships the same block dozens of times on every request.
      author: { "@id": author["@id"] },
      keywords: (n.tags ?? []).join(", "),
    })),
  };

  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteConfig.baseUrl },
      { "@type": "ListItem", position: 2, name: "Writing", item: `${siteConfig.baseUrl}/writing` },
    ],
  };

  return (
    <div className="min-h-screen pt-32 pb-24">
      <script
        type="application/ld+json"
        nonce={nonce}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: safeJsonLd(blogJsonLd) }}
      />
      <script
        type="application/ld+json"
        nonce={nonce}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbs) }}
      />
      <div className="container-narrow">
        <header className="mb-16 md:mb-20">
          <p className="font-mono text-[0.72rem] uppercase tracking-[0.18em] text-muted-foreground mb-4">
            /writing
          </p>
          <h1 className="font-display text-display text-foreground tracking-[-0.03em] leading-[1.02] text-balance">
            Writing on building <span className="font-display-soft italic text-accent">things that hold</span>.
          </h1>
          <p className="mt-6 max-w-[58ch] text-body-lg text-muted-foreground text-pretty">
            Long-form thinking on architecture, distributed systems, and the discipline behind
            production software. What I share when I sit down to write rather than ship.
          </p>
        </header>

        {summaries.length === 0 ? (
          <p className="font-mono text-[0.85rem] text-muted-foreground">
            No posts yet — first one is being drafted.
          </p>
        ) : (
          <Suspense fallback={null}>
            <NotesBrowser notes={summaries} categories={categories} />
          </Suspense>
        )}

        {tags.length > 0 && (
          <section className="mt-20 pt-8 border-t border-subtle/40">
            <p className="font-mono text-[0.7rem] uppercase tracking-widest text-muted-foreground mb-4">
              /tags
            </p>
            <ul className="flex flex-wrap gap-x-1.5 gap-y-1.5">
              {tags.map(({ tag, count }) => (
                <li key={tag}>
                  <Link
                    href={`/writing/tag/${tagSlug(tag)}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-subtle/60 font-mono text-[0.74rem] text-muted-foreground hover:text-foreground hover:border-foreground/40 transition-colors"
                  >
                    #{tag}
                    <span className="text-muted-foreground/60 num">{count}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="mt-12 pt-6 border-t border-subtle/40 flex items-center justify-between gap-4 flex-wrap">
          <Link
            href="/"
            className="font-mono text-[0.78rem] text-muted-foreground hover:text-foreground transition-colors"
          >
            ← back to portfolio
          </Link>
          <a
            href="https://blogs.kishorek.dev"
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono text-[0.78rem] text-muted-foreground hover:text-foreground transition-colors"
          >
            also on Hashnode ↗
          </a>
          <span className="font-mono text-[0.7rem] text-muted-foreground">
            {notes.length} {notes.length === 1 ? "piece" : "pieces"}
          </span>
        </div>
      </div>
    </div>
  );
}
