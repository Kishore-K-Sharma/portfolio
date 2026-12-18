import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };

interface OgCard {
  path: string;
  title: string;
  subtitle: string;
  chips: string[];
}

/**
 * Share-preview card for the top-level pages. A page that sets its own
 * `openGraph` metadata does not inherit the root image, so without a file per
 * route its links preview with no picture on WhatsApp, LinkedIn and Slack.
 */
export function ogCard({ path, title, subtitle, chips }: OgCard) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#0A0A0B",
          color: "#F5F2ED",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 24, color: "#8A8A8F", letterSpacing: 4 }}>{path}</div>
          <div style={{ fontSize: 88, lineHeight: 1.05, marginTop: 28 }}>{title}</div>
          <div style={{ fontSize: 34, color: "#A5A5AB", marginTop: 28, lineHeight: 1.35 }}>{subtitle}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", maxWidth: 820 }}>
            {chips.map((c) => (
              <div
                key={c}
                style={{
                  fontSize: 22,
                  color: "#A5A5AB",
                  border: "1px solid #2A2A2E",
                  borderRadius: 6,
                  padding: "8px 14px",
                }}
              >
                {c}
              </div>
            ))}
          </div>
          <div style={{ fontSize: 24, display: "flex" }}>kishorek.dev</div>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
