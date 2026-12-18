import { ogCard, OG_SIZE } from "@/lib/og-card";

export const runtime = "nodejs";
export const alt = "Tools and setup used by Kishore K Sharma";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function OG() {
  return ogCard({
    path: "/uses",
    title: "What I use",
    subtitle: "Editor, terminal, languages and AI workflow of Kishore K Sharma",
    chips: ["VS Code", "IntelliJ IDEA", "Java", "TypeScript", "Claude Code"],
  });
}
