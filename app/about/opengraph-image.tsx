import { ogCard, OG_SIZE } from "@/lib/og-card";
import portfolioData from "@/data/portfolio.json";

export const runtime = "nodejs";
export const alt = "About Kishore K Sharma, Module Lead · Senior Full Stack Engineer";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function OG() {
  return ogCard({
    path: "/about",
    title: portfolioData.personal.name,
    subtitle: `${portfolioData.personal.title}, based in Noida, India`,
    chips: portfolioData.domains.map((d) => d.name),
  });
}
