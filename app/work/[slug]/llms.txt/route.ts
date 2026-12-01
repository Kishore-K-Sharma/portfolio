import { siteConfig } from "@/config/site";
import { listWorkSlugs, loadWorkMeta, readWorkBody } from "@/lib/work";

export const dynamic = "force-static";
export const revalidate = 3600;

// Only slugs from generateStaticParams exist; anything else 404s up front.
export const dynamicParams = false;

export function generateStaticParams() {
  return listWorkSlugs().map((slug) => ({ slug }));
}

// Markdown twin of /work/[slug], mirroring /writing/[slug]/llms.txt — gives AI
// assistants the case study's canonical text, with the quantified outcomes as
// plain facts instead of styled chips they might miss.
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const meta = loadWorkMeta(slug);
  if (!meta || meta.draft) return new Response("Not found", { status: 404 });

  const body = readWorkBody(slug);
  if (body === null) return new Response("Not found", { status: 404 });

  const canonical = `${siteConfig.baseUrl}/work/${slug}`;
  const header = [
    `# ${meta.title}`,
    "",
    `> ${meta.summary}`,
    "",
    `Engineer: Kishore K Sharma (${meta.role}, ${meta.company}). Period: ${meta.startDate} – ${meta.endDate}. Domain: ${meta.domain}. Canonical URL: ${canonical}.`,
    "",
    "Outcomes:",
    ...meta.outcomes.map((o) => `- ${o.label}: ${o.value}`),
    "",
    `Stack: ${meta.stack.join(", ")}.`,
    "",
    "---",
    "",
  ].join("\n");

  const footer = `\n---\n\nFull resume: ${siteConfig.baseUrl}/resume/llms.txt. Hire: ${siteConfig.baseUrl}/hire.\n`;

  return new Response(header + body.trim() + footer, {
    headers: {
      "content-type": "text/markdown; charset=utf-8",
      "cache-control": "public, max-age=3600, s-maxage=3600",
      "x-robots-tag": "all",
    },
  });
}
