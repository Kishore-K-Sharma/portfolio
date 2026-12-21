import { describe, expect, it, vi } from "vitest";

// The GA measurement ID is interpolated into an inline <script>. The pattern
// guard is what stops an env value from carrying script content.
describe("GA measurement ID validation", () => {
  const GA_ID_PATTERN = /^G-[A-Z0-9]+$/;

  it("accepts a well-formed GA4 id", () => {
    expect(GA_ID_PATTERN.test("G-ABC123XYZ")).toBe(true);
  });

  it.each([
    "",
    "UA-12345-1",
    "G-ABC');alert(1);//",
    "G-abc123",
    "<script>",
  ])("rejects %j", (value) => {
    expect(GA_ID_PATTERN.test(value)).toBe(false);
  });
});

// A trailing slash on BASE_URL produced "https://kishorek.dev//writing" in
// every canonical, og:url, JSON-LD @id and sitemap entry on the live site.
describe("baseUrl normalization", () => {
  const normalize = (raw: string) => raw.trim().replace(/\/+$/, "");

  it("the shipped config exposes a baseUrl with no trailing slash", async () => {
    vi.resetModules();
    vi.stubEnv("BASE_URL", "https://kishorek.dev/");
    const { siteConfig } = await import("@/config/site");
    expect(siteConfig.baseUrl).toBe("https://kishorek.dev");
    vi.unstubAllEnvs();
  });

  it.each([
    ["https://kishorek.dev/", "https://kishorek.dev"],
    ["https://kishorek.dev//", "https://kishorek.dev"],
    ["  https://kishorek.dev/  ", "https://kishorek.dev"],
    ["https://kishorek.dev", "https://kishorek.dev"],
  ])("normalizes %j", (raw, expected) => {
    expect(normalize(raw)).toBe(expected);
  });

  it("builds a single-slash path from a trailing-slash input", () => {
    expect(`${normalize("https://kishorek.dev/")}/writing`).toBe("https://kishorek.dev/writing");
  });
});

describe("analytics loading", () => {
  it.each([
    ["G-XXXXXXXXXX", null],
    ["G-ABC123XYZ", "G-ABC123XYZ"],
  ])("handles %s in the loaded configuration", async (input, expected) => {
    vi.resetModules();
    vi.stubEnv("GA_MEASUREMENT_ID", input);
    try {
      const { siteConfig } = await import("@/config/site");
      expect(siteConfig.gaMeasurementId).toBe(expected);
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
