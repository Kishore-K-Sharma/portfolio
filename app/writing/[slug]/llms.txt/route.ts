import { siteConfig } from "@/config/site";
import { listSlugs, loadNoteMeta, readNoteBody } from "@/lib/notes";

export const dynamic = "force-static";
export const revalidate = 3600;

// Only slugs from generateStaticParams exist; anything else 404s up front.
export const dynamicParams = false;

export function generateStaticParams() {
  return listSlugs().map((slug) => ({ slug }));
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const meta = loadNoteMeta(slug);
  // Drafts: 404 rather than serving the raw markdown.
  if (!meta || meta.draft) {
    return new Response("Not found", { status: 404 });
  }

  // Same slug validation + parse cache as the page route — no second reader.
  const content = readNoteBody(slug);
  if (content === null) return new Response("Not found", { status: 404 });

  const canonical = `${siteConfig.baseUrl}/writing/${slug}`;

  const year = meta.date.slice(0, 4);
  const header = [
    `# ${meta.title}`,
    "",
    `> ${meta.description}`,
    "",
    `Author: Kishore K Sharma. Published: ${meta.date}. Canonical URL: ${canonical}. Tags: ${meta.tags.join(", ") || "—"}.`,
    `License: © ${year} Kishore K Sharma. All rights reserved. Reproduction requires attribution and a link to ${canonical}.`,
    "",
    "---",
    "",
  ].join("\n");

  const footer = [
    "",
    "---",
    "",
    `Originally published at ${canonical}.`,
    `© ${year} Kishore K Sharma. All rights reserved.`,
    "",
  ].join("\n");

  return new Response(header + content.trim() + footer, {
    headers: {
      "content-type": "text/markdown; charset=utf-8",
      "cache-control": "public, max-age=3600, s-maxage=3600",
      "x-robots-tag": "all",
    },
  });
}
