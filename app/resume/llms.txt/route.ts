import { siteConfig } from "@/config/site";
import { resumeMarkdown } from "@/lib/resume-text";

export const dynamic = "force-static";
export const revalidate = 3600;

export async function GET() {
  const canonical = `${siteConfig.baseUrl}/resume`;
  const body =
    resumeMarkdown(siteConfig.baseUrl) +
    `\n---\n\nCanonical URL: ${canonical}. Case studies: ${siteConfig.baseUrl}/work.\n`;

  return new Response(body, {
    headers: {
      "content-type": "text/markdown; charset=utf-8",
      "cache-control": "public, max-age=3600, s-maxage=3600",
      "x-robots-tag": "all",
    },
  });
}
