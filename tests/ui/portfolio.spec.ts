import { expect, test, type Page } from "@playwright/test";
import axe from "axe-core";

declare global {
  interface Window {
    axe: typeof axe;
  }
}

async function audit(page: Page) {
  await page.evaluate(axe.source);
  const issues = await page.evaluate(async () => {
    const result = await window.axe.run({ exclude: ["nextjs-portal"] }, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
    });
    const semantics = await window.axe.run({ exclude: ["nextjs-portal"] }, {
      runOnly: { type: "rule", values: ["heading-order", "label-content-name-mismatch", "landmark-unique", "scrollable-region-focusable"] },
    });
    return [...result.violations, ...semantics.violations].map(({ id, nodes }) => ({
      id, count: nodes.length, example: nodes[0].html, reason: nodes[0].failureSummary,
    }));
  });
  expect.soft(issues, page.url()).toEqual([]);
}

const routes = ["/", "/work", "/writing", "/hire", "/about", "/uses", "/resume",
  "/privacy", "/terms", "/work/sales-lead-order-platform", "/writing/agent-memory-patterns",
  "/writing/tag/ai-agents"];

for (const route of routes) {
  test(`layout and metadata ${route}`, async ({ page, browserName }) => {
    const response = await page.goto(route);
    expect(response?.status()).toBe(200);
    await expect(page.locator("main h1")).toHaveCount(1);
    await expect(page.locator("link[rel=canonical]")).toHaveCount(1);
    await expect(page.locator("meta[name=description]")).toHaveAttribute("content", /.+/);
    await page.evaluate(() => document.fonts.ready);
    for (const width of [320, 390, 768, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      if (width === 320) {
        const enlarged = await page.evaluate(() => {
          document.documentElement.style.fontSize = "200%";
          const overflow = document.documentElement.scrollWidth - innerWidth;
          document.documentElement.style.removeProperty("font-size");
          return overflow;
        });
        expect.soft(enlarged, "overflow at 200% text size").toBeLessThanOrEqual(1);
      }
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect.soft(overflow, `overflow at ${width}`).toBeLessThanOrEqual(1);
      if (browserName === "chromium" && [390, 1280].includes(width)) {
        await expect(page.locator("header button[aria-label^='Switch']")).toBeVisible();
        for (const theme of ["light", "dark"]) {
          await page.locator("header button[aria-label^='Switch']").click();
          await expect(page.locator("html")).toHaveClass(new RegExp(theme));
          await audit(page);
        }
      }
    }
  });
}

test("keyboard navigation, palette and certificate dialog", async ({ page, browserName }) => {
  await page.goto("/");
  await expect(page.locator("header button[aria-label^='Switch']")).toBeVisible();
  // macOS WebKit uses Option+Tab to include links in the tab order.
  const tab = browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab";
  await page.keyboard.press(tab);
  await expect(page.getByText("Skip to content")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main$/);
  const trigger = page.getByRole("button", { name: /console/i });
  await trigger.focus();
  await page.keyboard.press("Enter");
  const input = page.getByLabel("Search commands");
  await expect(input).toBeFocused();
  if (browserName === "chromium") await audit(page);
  await input.fill("zero_matches_xyz");
  await input.press("ArrowDown");
  await input.fill("whoami");
  await input.press("Enter");
  await expect(page.locator("dialog [aria-live]")).toContainText("Kishore");
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  const certificate = page.locator('#proof button[aria-haspopup="dialog"]').first();
  await certificate.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Close certificate dialog")).toBeFocused();
  await expect(page.getByRole("dialog")).toHaveCSS("opacity", "1");
  if (browserName === "chromium") await audit(page);
  await page.keyboard.press("Escape");
  await expect(certificate).toBeFocused();
});

test("short mobile menu, testimonial controls and contact validation", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await page.goto("/");
  await expect(page.locator("header button[aria-label^='Switch']")).toBeVisible();
  await page.getByLabel("Open menu").click();
  await expect(page.getByLabel("Close menu")).toBeFocused();
  await page.locator('#mobile-nav a[href="/#contact"]').click();
  await expect(page).toHaveURL(/#contact$/);
  await page.locator("#message").fill("short");
  await page.locator("#message").press("`");
  await expect(page.locator("dialog")).not.toBeVisible();
  await page.locator("#contact button[type=submit]").click();
  await expect(page.locator("#name")).toBeFocused();
  await page.locator("#name").fill("Example");
  await page.locator("#email").fill("invalid");
  await page.locator("#contact button[type=submit]").click();
  await expect(page.locator("#email")).toBeFocused();
  await page.getByLabel("Next testimonial").click();
  await expect(page.locator('[aria-label="Select testimonial"] button').nth(1)).toHaveAttribute("aria-current", "true");
});

test("writing pagination and search", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/writing");
  await page.locator('nav[aria-label="Pagination"] a[rel=next]').click();
  await expect(page).toHaveURL(/page=2/);
  await page.getByLabel("Search notes").fill("zzzwontmatch");
  await expect(page.getByText("No matches.", { exact: false })).toBeVisible();
  await page.getByLabel("Clear search").click();
  await expect(page.getByLabel("Search notes")).toHaveValue("");
});

test("visual regression of the introduction", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium" || !process.env.UI_VISUAL, "Opt-in platform-specific screenshots");
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(page.locator("#hero")).toHaveScreenshot(`intro-${width}.png`, { animations: "disabled" });
  }
});

test("motion controls and work filters", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await page.locator('#hero a[href="#work"]').click();
  await expect(page.locator("#work")).toBeFocused();
  await page.locator("#work svg[role=img]").scrollIntoViewIfNeeded();
  await page.getByRole("button", { name: "Stop animation" }).click();
  await expect(page.getByRole("button", { name: "Restart animation" })).toBeVisible();
  const fintech = page.getByRole("button", { name: "FinTech" });
  await fintech.click();
  await expect(fintech).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#work article")).toHaveCount(1);
  await expect(page.locator("#work svg[role=img]")).toHaveCount(0);
});
