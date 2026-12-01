import { ImageResponse } from "next/og";
import { SERVICES } from "@/config/services";

// nodejs, not edge: the edge runtime + next/og combination fails with WASM
// ENOENT errors in dev in this project.
export const runtime = "nodejs";
export const alt = "Hire Kishore K Sharma — Module Lead · Senior Full Stack Engineer";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function HireOG() {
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
          <div style={{ fontSize: 22, color: "#8A8A8F", letterSpacing: 4, textTransform: "uppercase" }}>
            /hire
          </div>
          <div style={{ fontSize: 76, lineHeight: 1.05, marginTop: 28, maxWidth: 900 }}>
            Bring me the part that&apos;s hard.
          </div>
          <div style={{ fontSize: 28, color: "#A5A5AB", marginTop: 28, maxWidth: 860, lineHeight: 1.35 }}>
            Contract and remote full-time engineering — migrations, architecture,
            performance, end-to-end delivery.
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div style={{ display: "flex", gap: 20, flexWrap: "wrap", maxWidth: 820 }}>
            {SERVICES.slice(0, 4).map((s) => (
              <div
                key={s.slug}
                style={{
                  fontSize: 19,
                  color: "#8A8A8F",
                  border: "1px solid #2A2A2E",
                  borderRadius: 6,
                  padding: "8px 14px",
                }}
              >
                {s.title}
              </div>
            ))}
          </div>
          <div style={{ fontSize: 22, color: "#F5F2ED", display: "flex" }}>kishorek.dev</div>
        </div>
      </div>
    ),
    size,
  );
}
