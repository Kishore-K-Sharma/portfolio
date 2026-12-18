import { ogCard, OG_SIZE } from "@/lib/og-card";
import portfolioData from "@/data/portfolio.json";
import { experienceLabel } from "@/config/career";

export const runtime = "nodejs";
export const alt = "Resume: Kishore K Sharma, Module Lead · Senior Full Stack Engineer";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function OG() {
  return ogCard({
    path: "/resume",
    title: portfolioData.personal.name,
    subtitle: `${portfolioData.personal.title} · ${experienceLabel()} years`,
    chips: portfolioData.personal.coreStack,
  });
}
