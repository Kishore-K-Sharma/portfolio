import { ogCard, OG_SIZE } from "@/lib/og-card";
import portfolioData from "@/data/portfolio.json";

export const runtime = "nodejs";
export const alt = "Case studies by Kishore K Sharma";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function OG() {
  return ogCard({
    path: "/work",
    title: "Selected work",
    subtitle: "Engineering case studies by Kishore K Sharma across four industries",
    chips: portfolioData.domains.map((d) => d.name),
  });
}
