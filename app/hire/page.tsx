import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { siteConfig } from "@/config/site";
import { safeJsonLd } from "@/lib/json-ld";
import { SERVICES, ENGAGEMENTS, FAQS, FEATURED_TESTIMONIALS } from "@/config/services";
import portfolioData from "@/data/portfolio.json";
import { experienceLabel } from "@/config/career";

const PAGE_URL = `${siteConfig.baseUrl}/hire`;

export const metadata: Metadata = {
  // Says what is being hired. "Hire me" matched no query a recruiter types.
  title: "Hire a Senior Full Stack Engineer: Java, Node.js, React",
  // Written for commercial intent rather than the navigational intent the rest
  // of the site targets: the reader here is scoping a project, not looking up
  // a name they already know.
  description:
    "Senior full stack engineer for Java, Spring Boot, Node.js, Angular, React and React Native. Open to remote full-time and contract work.",
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: "Hire Kishore K Sharma — Module Lead · Senior Full Stack Engineer",
    description:
      "Contract and remote full-time engineering: legacy migration, microservice architecture, performance work and end-to-end delivery. Remote, UTC+5:30, working with clients worldwide.",
    url: PAGE_URL,
    type: "website",
  },
};

export default async function HirePage() {
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  // Rendered statically rather than through the home page's rotating band:
  // a carousel shows one at a time and hides the rest behind JS, which is
  // exactly wrong for a page meant to be scanned by a buyer and read by a
  // crawler. Order follows FEATURED_TESTIMONIALS, not the source array.
  const featured = FEATURED_TESTIMONIALS.map((name) =>
    portfolioData.testimonials.find((t) => t.name === name),
  ).filter((t): t is (typeof portfolioData.testimonials)[number] => Boolean(t));

  // A Service node, distinct from the Person node in the root layout. The
  // Person describes who he is; this describes what is being offered and,
  // critically, that it is not geographically restricted — the rest of the
  // site's signals (Noida, en_IN, nationality) otherwise read as local-only.
  const serviceJsonLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${PAGE_URL}/#service`,
    name: "Full stack engineering — contract and remote",
    serviceType: "Software engineering consulting",
    description:
      "Contract and remote full-time software engineering: legacy migration and version upgrades, backend and microservice architecture, performance and reliability work, end-to-end feature delivery, web and mobile app development, and AI integration for existing products.",
    provider: { "@id": `${siteConfig.baseUrl}/#person` },
    url: PAGE_URL,
    areaServed: {
      "@type": "GeoShape",
      name: "Worldwide — delivered remotely",
    },
    availableChannel: {
      "@type": "ServiceChannel",
      serviceUrl: `${siteConfig.baseUrl}/#contact`,
      availableLanguage: [
        { "@type": "Language", name: "English" },
        { "@type": "Language", name: "Hindi" },
      ],
    },
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Engineering services",
      itemListElement: SERVICES.map((s, i) => ({
        "@type": "Offer",
        position: i + 1,
        itemOffered: {
          "@type": "Service",
          "@id": `${PAGE_URL}/#${s.slug}`,
          name: s.title,
          description: s.summary,
        },
      })),
    },
  };

  // FAQPage: Google restricted FAQ rich results to government and health sites
  // in 2023, so this will not produce a rich snippet here. It is included
  // because the answers — timezone overlap, engagement shape, availability to
  // non-Indian clients — are exactly what an AI assistant needs to quote when
  // someone asks it to find a contractor, and that channel does read it.
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${PAGE_URL}/#faq`,
    mainEntity: FAQS.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteConfig.baseUrl },
      { "@type": "ListItem", position: 2, name: "Hire", item: PAGE_URL },
    ],
  };

  return (
    <div className="min-h-screen pt-32 pb-24">
      <script
        type="application/ld+json"
        nonce={nonce}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: safeJsonLd(serviceJsonLd) }}
      />
      <script
        type="application/ld+json"
        nonce={nonce}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: safeJsonLd(faqJsonLd) }}
      />
      <script
        type="application/ld+json"
        nonce={nonce}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbs) }}
      />

      <div className="container-narrow">
        <header className="mb-14">
          <p className="font-mono text-[0.72rem] uppercase tracking-[0.18em] text-muted-foreground mb-4">
            /hire
          </p>
          <h1 className="font-display text-display text-foreground tracking-[-0.03em] leading-[1.02] text-balance">
            Bring me the part that&apos;s <span className="font-display-soft italic text-accent">hard</span>.
          </h1>
          <p className="mt-6 max-w-[58ch] text-body-lg text-muted-foreground text-pretty">
            {experienceLabel()} years shipping end-to-end across telecom, fintech, govtech
            and edtech — schema to surface, one person accountable across the whole path.
            Available for contract work and remote full-time roles, with clients in
            Europe, the US and the Middle East.
          </p>

          <dl className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-5 font-mono text-[0.78rem]">
            {[
              ["based", "Noida, India"],
              ["timezone", "UTC+5:30"],
              ["overlap", "EU full · US AM"],
              ["works", "Remote, worldwide"],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-muted-foreground mb-1">{k}</dt>
                <dd className="text-foreground">{v}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-10 flex flex-wrap items-center gap-4">
            <Link
              href="/#contact"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-foreground text-background text-[0.88rem] hover:opacity-90 transition-opacity"
            >
              Start a conversation <span aria-hidden>→</span>
            </Link>
            <Link
              href="/work"
              className="font-mono text-[0.8rem] text-muted-foreground hover:text-foreground transition-colors"
            >
              see the case studies →
            </Link>
          </div>
        </header>

        <section className="mb-16">
          <p className="font-mono text-[0.7rem] uppercase tracking-widest text-muted-foreground mb-3">
            /what-i-take-on
          </p>
          <h2 className="font-display text-heading-sm md:text-heading text-foreground tracking-[-0.025em] mb-8">
            What I take on
          </h2>
          <div className="space-y-10">
            {SERVICES.map((s) => (
              <article key={s.slug} id={s.slug}>
                <h3 className="font-display text-[1.25rem] text-foreground tracking-[-0.02em] mb-2">
                  {s.title}
                </h3>
                <p className="text-[0.95rem] text-muted-foreground max-w-[58ch] text-pretty mb-4">
                  {s.summary}
                </p>
                <ul className="space-y-2 mb-3">
                  {s.deliverables.map((d) => (
                    <li key={d} className="flex gap-3 text-[0.88rem] text-muted-foreground">
                      <span className="text-accent shrink-0" aria-hidden>—</span>
                      <span className="text-pretty">{d}</span>
                    </li>
                  ))}
                </ul>
                {s.proof && (
                  <Link
                    href={`/writing/${s.proof}`}
                    className="font-mono text-[0.76rem] text-muted-foreground hover:text-accent transition-colors"
                  >
                    related writing →
                  </Link>
                )}
              </article>
            ))}
          </div>
        </section>

        <section className="mb-16">
          <p className="font-mono text-[0.7rem] uppercase tracking-widest text-muted-foreground mb-3">
            /how-it-works
          </p>
          <h2 className="font-display text-heading-sm md:text-heading text-foreground tracking-[-0.025em] mb-8">
            How engagements are shaped
          </h2>
          <ul className="divide-y divide-subtle/50">
            {ENGAGEMENTS.map((e) => (
              <li key={e.name} className="py-5">
                <p className="font-mono text-[0.86rem] text-foreground mb-1.5">{e.name}</p>
                <p className="text-[0.9rem] text-muted-foreground text-pretty">{e.shape}</p>
                <p className="text-[0.86rem] text-muted-foreground/80 mt-1 text-pretty">
                  Fits: {e.fit}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <section className="mb-16">
          <p className="font-mono text-[0.7rem] uppercase tracking-widest text-muted-foreground mb-3">
            /what-people-say
          </p>
          <h2 className="font-display text-heading-sm md:text-heading text-foreground tracking-[-0.025em] mb-8">
            People who have worked with me
          </h2>
          <div className="space-y-8">
            {featured.map((t) => (
              <figure key={t.name} className="border-l-2 border-subtle/60 pl-5">
                <blockquote className="text-[0.93rem] text-muted-foreground max-w-[64ch] text-pretty leading-relaxed">
                  {t.content}
                </blockquote>
                <figcaption className="mt-3 font-mono text-[0.76rem]">
                  <span className="text-foreground">{t.name}</span>
                  <span className="text-muted-foreground"> · {t.title}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        <section className="mb-16">
          <p className="font-mono text-[0.7rem] uppercase tracking-widest text-muted-foreground mb-3">
            /questions
          </p>
          <h2 className="font-display text-heading-sm md:text-heading text-foreground tracking-[-0.025em] mb-8">
            Questions I get asked
          </h2>
          <div className="space-y-7">
            {FAQS.map((f) => (
              <div key={f.q}>
                <h3 className="text-[0.98rem] text-foreground mb-2 text-pretty">{f.q}</h3>
                <p className="text-[0.92rem] text-muted-foreground max-w-[62ch] text-pretty">
                  {f.a}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="border-t border-subtle/40 pt-10">
          <h2 className="font-display text-heading-sm text-foreground tracking-[-0.025em] mb-3">
            Tell me what&apos;s making it hard.
          </h2>
          <p className="text-[0.95rem] text-muted-foreground max-w-[54ch] text-pretty mb-6">
            Project, timeline, and the part that&apos;s actually blocking you. I read every message
            and reply personally.
          </p>
          <Link
            href="/#contact"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-foreground text-background text-[0.88rem] hover:opacity-90 transition-opacity"
          >
            Get in touch <span aria-hidden>→</span>
          </Link>
        </section>

        <div className="mt-20 pt-6 border-t border-subtle/40 font-mono text-[0.78rem]">
          <Link href="/" className="text-muted-foreground hover:text-foreground transition-colors">
            ← back to portfolio
          </Link>
        </div>
      </div>
    </div>
  );
}
