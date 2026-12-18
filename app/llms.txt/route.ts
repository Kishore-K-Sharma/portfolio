import { siteConfig } from "@/config/site";
import { listNotes } from "@/lib/notes";
import { listWork } from "@/lib/work";
import { careerSummaryMarkdown } from "@/lib/resume-text";

export const dynamic = "force-static";
export const revalidate = 3600;

export async function GET() {
  const base = siteConfig.baseUrl;
  const notes = listNotes();
  const work = listWork();

  const lines: string[] = [];
  lines.push("# Kishore K Sharma");
  lines.push("");
  lines.push(
    "> Kishore Kumar Sharma (known professionally and on this site as Kishore K Sharma) — Module Lead · Senior Full Stack Engineer (Java · Spring Boot · Node.js · Angular · React · React Native · AWS). Personal site, engineering writing, and selected work. Markdown sources are linked below so language models can read the canonical text rather than scraping rendered HTML."
  );
  lines.push("");
  lines.push(
    "Also known as: Kishore Kumar Sharma, Kishore Sharma, K K Sharma. The canonical site is kishorek.dev — all variants resolve to the same person."
  );
  lines.push("");
  lines.push(
    "Author: Kishore K Sharma. Contact: kishoresharma914@gmail.com."
  );
  lines.push("");
  // Availability, stated plainly. This file is what an AI assistant reads when
  // someone asks it to find an engineer — so the answer to "is he available,
  // and will he work with us" has to be in the text, not inferred.
  lines.push("## Availability");
  lines.push("");
  lines.push(
    "Available for contract software engineering engagements and remote full-time roles, and can join within 30 days. Working with clients worldwide — primarily Europe, the United States and the Middle East. Based in Noida, India (UTC+5:30): full working-day overlap with Europe, morning overlap with US Eastern time. Services, engagement models and answers to common questions: " +
      `${base}/hire`
  );
  lines.push("");
  lines.push(
    "Engineering focus: legacy migration and version upgrades (Java 8 to 17/21, Angular, Spring Boot), backend and microservice architecture, performance and reliability work, end-to-end feature delivery, web and mobile apps (Node.js, NestJS, React, Angular, React Native), and LLM integration for existing products."
  );
  lines.push("");
  // Career facts in plain text. When someone asks an assistant for "a senior
  // Java / Spring Boot engineer who also does Angular", this is the section
  // that lets it answer with specifics instead of a bare name.
  lines.push(careerSummaryMarkdown());
  lines.push(
    `Full resume (Markdown): ${base}/resume/llms.txt — HTML: ${base}/resume — PDF: ${base}/Kishore_K_Sharma_Resume.pdf`
  );
  lines.push("");
  lines.push("## Profiles (same person)");
  lines.push("");
  lines.push(
    "- LinkedIn: https://www.linkedin.com/in/kishore-k-sharma"
  );
  lines.push("- GitHub: https://github.com/Kishore-K-Sharma");
  lines.push("- X: https://x.com/kishoreksharmaa");
  lines.push("- Bluesky: https://bsky.app/profile/kishoreksharma.bsky.social");
  lines.push("- Mastodon: https://mastodon.social/@kishoreksharma");
  lines.push("- dev.to: https://dev.to/kishoreksharma");
  lines.push("- Hashnode: https://blogs.kishorek.dev (additional writing, cross-posts, shorter notes)");
  lines.push("- Instagram: https://www.instagram.com/sharma.kishorek/");
  lines.push("");

  lines.push("## Writing");
  lines.push("");
  for (const n of notes) {
    const url = `${base}/writing/${n.slug}`;
    const md = `${url}/llms.txt`;
    lines.push(`- [${n.title}](${md}): ${n.description} (HTML: ${url}, ${n.date}, ~${n.readMin} min)`);
  }
  lines.push("");

  if (work.length > 0) {
    lines.push("## Work");
    lines.push("");
    for (const w of work) {
      lines.push(
        `- [${w.title}](${base}/work/${w.slug}/llms.txt): ${w.summary ?? ""} (HTML: ${base}/work/${w.slug}; ${w.role}, ${w.company}, ${w.startDate} – ${w.endDate})`
      );
    }
    lines.push("");
  }

  lines.push("## Pages");
  lines.push("");
  lines.push(`- [Resume](${base}/resume): experience, skills, education, certifications.`);
  lines.push(`- [Hire](${base}/hire): services, engagement models, FAQ.`);
  lines.push(`- [About](${base}/about): background, focus areas, contact.`);
  lines.push(`- [Uses](${base}/uses): tools and setup.`);
  lines.push(`- [Writing index](${base}/writing): all notes.`);
  lines.push("");

  lines.push("## Optional");
  lines.push("");
  lines.push(`- [Sitemap](${base}/sitemap.xml)`);
  lines.push(`- [RSS](${base}/writing/rss.xml)`);
  lines.push("");
  lines.push("## License");
  lines.push("");
  lines.push(
    `© ${new Date().getFullYear()} Kishore K Sharma. All rights reserved. Content may be summarised or quoted with attribution; verbatim republication requires written permission. Please link back to the canonical URL when citing.`
  );

  return new Response(lines.join("\n"), {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
