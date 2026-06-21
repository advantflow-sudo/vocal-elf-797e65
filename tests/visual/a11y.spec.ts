import { test, expect, Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

// Accessibility audits run AFTER the same scroll-walk used by
// scroll-overlap.spec.ts, so we catch a11y regressions in whatever the
// customer actually sees while navigating the page.
const BREAKPOINTS = [390, 820, 1280, 1920] as const;

const PAGES: Array<{ name: string; path: string; landmarks: string[] }> = [
  { name: "home",          path: "/",              landmarks: ["#home", "#services", "#about", "#contact", "footer"] },
  { name: "gallery",       path: "/gallery",       landmarks: ["main", "footer"] },
  { name: "booking",       path: "/booking",       landmarks: ["main"] },
  { name: "shop",          path: "/shop",          landmarks: ["main", "footer"] },
  { name: "journal",       path: "/journal",       landmarks: ["main", "footer"] },
  { name: "masterclasses", path: "/masterclasses", landmarks: ["main", "footer"] },
];

async function scrollWalk(page: Page, selectors: string[]) {
  for (const sel of selectors) {
    const el = page.locator(sel).first();
    if (await el.count()) {
      await el.scrollIntoViewIfNeeded({ timeout: 4000 }).catch(() => {});
      await page.waitForTimeout(120);
    }
  }
  await page.evaluate(() => window.scrollTo(0, 0));
}

for (const width of BREAKPOINTS) {
  test.describe(`a11y @ ${width}px`, () => {
    for (const { name, path, landmarks } of PAGES) {
      test(`${name} has no critical/serious axe violations after scroll-walk`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(path, { waitUntil: "networkidle" });
        await page.evaluate(() => (document as any).fonts?.ready);
        await scrollWalk(page, landmarks);

        const results = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
          // Marketing pages legitimately use decorative duplicates; focus
          // on critical/serious only to avoid noise.
          .disableRules(["region", "landmark-one-main"])
          .analyze();

        const blocking = results.violations.filter(
          (v) => v.impact === "critical" || v.impact === "serious"
        );
        const summary = blocking.map(
          (v) => `${v.id} (${v.impact}) — ${v.nodes.length} node(s): ${v.help}`
        );
        expect(
          blocking,
          `[${name} @ ${width}px] axe violations:\n${summary.join("\n")}`
        ).toEqual([]);
      });
    }
  });
}
