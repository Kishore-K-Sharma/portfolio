import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import portfolioData from "@/data/portfolio.json";
import { siteConfig } from "@/config/site";
import { safeJsonLd } from "@/lib/json-ld";
import { experienceLabel } from "@/config/career";
import { listWork } from "@/lib/work";

const PAGE_URL = `${siteConfig.baseUrl}/resume`;
// Kishore's own CV, unchanged except that the phone number and one internal
// program name are removed. Never regenerate it from portfolio.json.
const RESUME_PDF = "/Kishore_K_Sharma_Resume.pdf";
const { personal, experience, education, certifications, otherCertifications, awards, languages, skills } =
  portfolioData;

// The resume page exists for one kind of search: someone who already has a
// role to fill (a recruiter, a hiring manager, or an AI assistant acting for
// one) looking for an engineer with a specific stack. So the title and
// description lead with the stack and seniority, not the brand tagline.
const TITLE = "Resume — Full Stack Engineer: Java, Node.js, Angular, React";
const DESCRIPTION = `Resume of Kishore K Sharma, Senior Full Stack Engineer: ${experienceLabel()} years in Java, Node.js, Angular, React and React Native. Can join within 30 days. PDF download.`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: `${TITLE} · Kishore K Sharma`,
    description: DESCRIPTION,
    url: PAGE_URL,
    type: "profile",
    siteName: personal.name,
  },
  twitter: {
    card: "summary_large_image",
    title: `${TITLE} · Kishore K Sharma`,
    description: DESCRIPTION,
  },
};

// Skill groups in the order a recruiter scans them. Keys match portfolio.json.
const SKILL_GROUPS: { key: keyof typeof skills; label: string }[] = [
  { key: "backend", label: "Backend" },
  { key: "frontend", label: "Frontend" },
  { key: "databases", label: "Databases" },
  { key: "cloudDevOps", label: "Cloud & DevOps" },
  { key: "testingQuality", label: "Testing & Quality" },
  { key: "architecturePractices", label: "Architecture" },
  { key: "aiDeveloperProductivity", label: "AI-Assisted Development" },
  { key: "softSkills", label: "Leadership" },
];

export default async function ResumePage() {
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  // Case studies keyed by company, so each role links to its deep page.
  const workByCompany = new Map(
    listWork().map((w) => [w.company.toLowerCase().split(" ")[0], w.slug])
  );
  const slugFor = (company: string) =>
    workByCompany.get(company.toLowerCase().split(" ")[0]);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "@id": PAGE_URL,
    url: PAGE_URL,
    name: `${TITLE} · Kishore K Sharma`,
    description: DESCRIPTION,
    inLanguage: "en",
    isPartOf: { "@id": `${siteConfig.baseUrl}/#website` },
    dateModified: portfolioData.lastUpdated,
    mainEntity: { "@id": `${siteConfig.baseUrl}/#person` },
    associatedMedia: {
      "@type": "MediaObject",
      name: "Kishore K Sharma — Resume (PDF)",
      contentUrl: `${siteConfig.baseUrl}${RESUME_PDF}`,
      encodingFormat: "application/pdf",
    },
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: siteConfig.baseUrl },
        { "@type": "ListItem", position: 2, name: "Resume", item: PAGE_URL },
      ],
    },
  };

  return (
    <div className="min-h-screen pt-32 pb-24">
      <script
        type="application/ld+json"
        nonce={nonce}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />

      <div className="container-narrow">
        <header className="mb-14">
          <p className="font-mono text-[0.72rem] uppercase tracking-[0.18em] text-muted-foreground mb-4">
            /resume
          </p>
          <h1 className="font-display text-display-sm md:text-display text-foreground tracking-[-0.03em] leading-[1.02] text-balance">
            {personal.name}
          </h1>
          <p className="mt-4 text-body-lg text-foreground">
            {personal.title} · {experienceLabel()} years
          </p>
          <p className="mt-2 text-[0.9rem] text-muted-foreground">
            Full name: Kishore Kumar Sharma · Updated{" "}
            <time dateTime={portfolioData.lastUpdated}>{portfolioData.lastUpdated}</time>
          </p>
          <p className="mt-2 font-mono text-[0.85rem] text-muted-foreground">
            {personal.location} ·{" "}
            <a href={`mailto:${personal.email}`} className="hover:text-foreground transition-colors">
              {personal.email}
            </a>{" "}
            ·{" "}
            <a
              href={personal.linkedin}
              target="_blank"
              rel="noopener noreferrer me"
              className="hover:text-foreground transition-colors"
            >
              LinkedIn
            </a>{" "}
            ·{" "}
            <a
              href={personal.social.github}
              target="_blank"
              rel="noopener noreferrer me"
              className="hover:text-foreground transition-colors"
            >
              GitHub
            </a>
          </p>
          <p className="mt-3 font-mono text-[0.78rem] text-accent">Open to: {personal.openTo} · {personal.noticePeriod}</p>
          <a
            href={RESUME_PDF}
            download
            className="mt-6 inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-foreground text-background text-[0.85rem] hover:opacity-90 transition-opacity"
          >
            Download PDF resume <span aria-hidden>↓</span>
          </a>
        </header>

        <section className="mb-14" aria-labelledby="summary">
          <h2 id="summary" className="font-mono text-[0.7rem] uppercase tracking-[0.18em] text-muted-foreground mb-4">
            /summary
          </h2>
          <p className="max-w-[65ch] text-[0.98rem] text-foreground/90 leading-relaxed text-pretty">
            {personal.professionalSummary}
          </p>
        </section>

        <section className="mb-14" aria-labelledby="skills">
          <h2 id="skills" className="font-mono text-[0.7rem] uppercase tracking-[0.18em] text-muted-foreground mb-5">
            /technical-skills
          </h2>
          <dl className="space-y-3 text-[0.92rem]">
            {SKILL_GROUPS.filter((g) => skills[g.key]?.length).map((g) => (
              <div key={g.key} className="grid grid-cols-1 sm:grid-cols-[11rem_1fr] gap-x-4 gap-y-1">
                <dt className="font-mono text-[0.75rem] text-muted-foreground pt-0.5">{g.label}</dt>
                <dd className="text-foreground/85 leading-relaxed text-pretty">
                  {(skills[g.key] as string[]).join(", ")}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="mb-14" aria-labelledby="experience">
          <h2 id="experience" className="font-mono text-[0.7rem] uppercase tracking-[0.18em] text-muted-foreground mb-6">
            /experience
          </h2>
          <ol className="space-y-10">
            {experience.map((job) => {
              const slug = slugFor(job.company);
              return (
                <li key={`${job.company}-${job.startDate}`} className="border-l-2 border-subtle/60 pl-6">
                  <div className="flex flex-wrap items-baseline justify-between gap-3 mb-1">
                    <h3 className="font-display text-heading-sm text-foreground tracking-[-0.02em]">
                      {job.role} <span className="text-muted-foreground">·</span> {job.company}
                    </h3>
                    <span className="font-mono text-[0.72rem] text-muted-foreground">
                      {job.startDate} — {job.endDate}
                    </span>
                  </div>
                  <ul className="mt-3 space-y-2 text-[0.92rem] text-foreground/85 leading-relaxed">
                    {job.description.map((d, i) => (
                      <li key={i} className="text-pretty">
                        — {d}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 font-mono text-[0.72rem] text-muted-foreground leading-relaxed">
                    Tech: {job.technologies.join(", ")}
                  </p>
                  {slug && (
                    <Link
                      href={`/work/${slug}`}
                      className="mt-3 inline-block font-mono text-[0.75rem] text-accent hover:underline"
                    >
                      read case study →
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        </section>

        <section className="mb-14" aria-labelledby="education">
          <h2 id="education" className="font-mono text-[0.7rem] uppercase tracking-[0.18em] text-muted-foreground mb-5">
            /education
          </h2>
          <ul className="space-y-3 text-[0.92rem]">
            {education.map((ed) => (
              <li key={ed.degree} className="flex flex-wrap items-baseline justify-between gap-3">
                <span className="text-foreground/90">
                  {ed.degree} <span className="text-muted-foreground">· {ed.institution}</span>
                </span>
                <span className="font-mono text-[0.72rem] text-muted-foreground">
                  {ed.startDate} — {ed.endDate}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="mb-14" aria-labelledby="certifications">
          <h2 id="certifications" className="font-mono text-[0.7rem] uppercase tracking-[0.18em] text-muted-foreground mb-5">
            /certifications
          </h2>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 text-[0.88rem] text-foreground/85">
            {certifications.map((c) => (
              <li key={c.credentialId}>
                <a
                  href={c.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-accent transition-colors text-pretty"
                >
                  {c.title}
                </a>
                <span className="text-muted-foreground/70"> · {c.issuer}, {c.year}</span>
              </li>
            ))}
            {otherCertifications.map((title) => (
              <li key={title}>{title}</li>
            ))}
          </ul>
        </section>

        <section className="mb-14 grid grid-cols-1 sm:grid-cols-2 gap-10">
          <div>
            <h2 className="font-mono text-[0.7rem] uppercase tracking-[0.18em] text-muted-foreground mb-4">
              /awards
            </h2>
            <ul className="space-y-1.5 text-[0.9rem] text-foreground/85">
              {awards.map((a) => (
                <li key={a.title}>{a.title}</li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="font-mono text-[0.7rem] uppercase tracking-[0.18em] text-muted-foreground mb-4">
              /languages
            </h2>
            <ul className="space-y-1.5 text-[0.9rem] text-foreground/85">
              {languages.map((l) => (
                <li key={l.language}>
                  {l.language} <span className="text-muted-foreground">· {l.proficiency}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <footer className="mt-12 pt-8 border-t border-subtle/60 flex flex-wrap items-center gap-3">
          <Link
            href="/hire"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-foreground text-background text-[0.85rem] hover:opacity-90 transition-opacity"
          >
            hire me <span aria-hidden>→</span>
          </Link>
          <Link
            href="/work"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-subtle text-foreground text-[0.85rem] hover:border-foreground/40 transition-colors"
          >
            case studies →
          </Link>
          <a
            href={`${siteConfig.baseUrl}/resume/llms.txt`}
            className="font-mono text-[0.72rem] text-muted-foreground hover:text-foreground transition-colors"
          >
            plain-text version
          </a>
        </footer>
      </div>
    </div>
  );
}
