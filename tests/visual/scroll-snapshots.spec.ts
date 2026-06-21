import { test, expect, Page } from "@playwright/test";

// Snapshots at each key scroll anchor. Complements scroll-overlap.spec.ts
// (which only asserts positions) by catching unintended hero / heading
// style changes via pixel diff.
const BREAKPOINTS = [390, 820, 1280, 1920] as const;

const SCENES: Array<{ name: string; path: string; anchors: string[] }> = [
  { name: "home",    path: "/",        anchors: ["#home", "#services", "#about", "#contact"] },
  { name: "gallery", path: "/gallery", anchors: ["main h1", "main img"] },
  { name: "booking", path: "/booking", anchors: ["main"] },
];

async function freeze(page: Page) {
  await page.addStyleTag({
    content: `*, *::before, *::after {
      animation-duration: 0s !important;
      transition-duration: 0s !important;
      scroll-behavior: auto !important;
      caret-color: transparent !important;
    }`,
  });
  await page.evaluate(() => (document as any).fonts?.ready);
}

const MASK_IDS = [
  "install-banner", "push-prompt", "rotating-promo",
  "floating-actions", "background-music", "payment-test-banner",
  "new-booking-alert", "notification-bell",
];
const masks = (page: Page) =>
  MASK_IDS.map((id) => page.locator(`[data-testid="${id}"]`));

for (const width of BREAKPOINTS) {
  for (const { name, path, anchors } of SCENES) {
    test(`${name} scroll snapshots @ ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path, { waitUntil: "networkidle" });
      await freeze(page);

      for (let i = 0; i < anchors.length; i++) {
        const sel = anchors[i];
        const el = page.locator(sel).first();
        if (!(await el.count())) continue;
        await el.scrollIntoViewIfNeeded({ timeout: 4000 }).catch(() => {});
        await page.waitForTimeout(200);

        await expect(page).toHaveScreenshot(
          `${name}-${width}-scene-${i}-${sel.replace(/[^a-z0-9]+/gi, "_")}.png`,
          {
            fullPage: false,
            mask: masks(page),
            maxDiffPixelRatio: 0.03,
          }
        );
      }
    });
  }
}
