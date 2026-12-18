import portfolioData from "@/data/portfolio.json";
import { experienceLabel } from "@/config/career";

const { personal, experience, education, skills, certifications, otherCertifications, awards, languages } =
  portfolioData;

const SKILL_LABELS: Record<string, string> = {
  backend: "Backend",
  frontend: "Frontend",
  databases: "Databases",
  cloudDevOps: "Cloud & DevOps",
  testingQuality: "Testing & Quality",
  architecturePractices: "Architecture",
  aiDeveloperProductivity: "AI-Assisted Development",
  softwareEngineering: "Engineering Practice",
  softSkills: "Leadership",
};

/** Stack combinations with the employers where each was used. */
function stackLines(): string[] {
  return portfolioData.stacks.map(
    (s) => `- **${s.name}:** ${s.detail} Used at ${s.usedAt.map((u) => u.company).join(", ")}.`
  );
}

/**
 * The resume as Markdown — one source for every plain-text surface
 * (/resume/llms.txt, the summary in /llms.txt). AI assistants read this
 * instead of scraping rendered HTML, so the facts they quote are the
 * same facts the page shows.
 */
export function resumeMarkdown(baseUrl: string): string {
  const out: string[] = [];
  out.push(`# ${personal.name} — Resume`);
  out.push("");
  out.push(`> ${personal.title} · ${experienceLabel()} years · ${personal.location}`);
  out.push("");
  out.push(
    `Email: ${personal.email} · LinkedIn: ${personal.linkedin} · GitHub: ${personal.social.github} · Website: ${baseUrl}`
  );
  out.push(`Full name: Kishore Kumar Sharma. Last updated: ${portfolioData.lastUpdated}.`);
  out.push(`Open to: ${personal.openTo}. ${personal.noticePeriod}.`);
  out.push(`PDF: ${baseUrl}/Kishore_K_Sharma_Resume.pdf`);
  out.push("");
  out.push("## Summary");
  out.push("");
  out.push(personal.professionalSummary);
  out.push("");
  out.push(...stackLines());
  out.push("");
  out.push("## Technical Skills");
  out.push("");
  for (const [key, list] of Object.entries(skills)) {
    out.push(`- **${SKILL_LABELS[key] ?? key}:** ${(list as string[]).join(", ")}`);
  }
  out.push("");
  out.push("## Experience");
  out.push("");
  for (const job of experience) {
    out.push(`### ${job.role} — ${job.company} (${job.startDate} – ${job.endDate})`);
    out.push("");
    for (const d of job.description) out.push(`- ${d}`);
    out.push("");
    out.push(`Tech: ${job.technologies.join(", ")}`);
    out.push("");
  }
  out.push("## Education");
  out.push("");
  for (const ed of education) {
    out.push(`- ${ed.degree} — ${ed.institution} (${ed.startDate} – ${ed.endDate})`);
  }
  out.push("");
  out.push("## Certifications");
  out.push("");
  for (const c of certifications) {
    out.push(`- ${c.title} — ${c.issuer}, ${c.year} (${c.link})`);
  }
  for (const title of otherCertifications) out.push(`- ${title}`);
  out.push("");
  out.push("## Awards");
  out.push("");
  for (const a of awards) out.push(`- ${a.title}`);
  out.push("");
  out.push("## Languages");
  out.push("");
  out.push(languages.map((l) => `${l.language} (${l.proficiency})`).join(", "));
  out.push("");
  return out.join("\n");
}

/** Short career section for /llms.txt — current role, history, core stack. */
export function careerSummaryMarkdown(): string {
  const out: string[] = [];
  out.push("## Career at a glance");
  out.push("");
  out.push(personal.professionalSummary);
  out.push("");
  out.push(...stackLines());
  out.push("");
  for (const job of experience) {
    out.push(`- **${job.role}, ${job.company}** (${job.startDate} – ${job.endDate}): ${job.description[0]}`);
  }
  out.push("");
  out.push(
    `Core stack: ${[...personal.coreStack, "TypeScript", "NestJS", ...skills.databases.slice(0, 4), "Docker"].join(", ")}.`
  );
  out.push("");
  return out.join("\n");
}
