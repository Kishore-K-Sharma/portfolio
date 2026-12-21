import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "@playwright/test";

const baseURL = process.env.UI_BASE_URL || "http://127.0.0.1:3217";

// On macOS, isolate Firefox from the user's existing profile registry.
const firefoxHome = resolve(".next/cache/playwright-firefox");
if (process.platform === "darwin") mkdirSync(firefoxHome, { recursive: true });

export default defineConfig({
  testDir: "./tests/ui",
  workers: 2,
  timeout: 60000,
  use: { baseURL, reducedMotion: "reduce", screenshot: "only-on-failure" },
  webServer: process.env.UI_BASE_URL ? undefined : {
    command: "npm run start -- --hostname 127.0.0.1 --port 3217",
    url: baseURL,
  },
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    {
      name: "firefox",
      use: {
        browserName: "firefox",
        launchOptions: process.platform === "darwin" ? {
          env: { ...process.env, HOME: firefoxHome, CFFIXED_USER_HOME: firefoxHome },
        } : {},
      },
    },
    { name: "webkit", use: { browserName: "webkit" } },
  ],
});
