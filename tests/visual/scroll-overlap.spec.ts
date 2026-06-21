import { test, expect, Page } from "@playwright/test";

// Same width sweep used by the visual suite — covers iPhone SE through 4K.
const BREAKPOINTS = [375, 390, 414, 430, 820, 1024, 1280, 1536, 1920] as const;

// Pages + the headings / sections that MUST stay clear of the fixed navbar
// when the user scrolls them into view. Selectors are resolved with `.first()`
// so they tolerate duplicates inside hidden mobile menus.
const TARGETS: Array<{ name: string; path: string; selectors: string[] }> = [
  {
    name: "home",
    path: "/",
    selectors: [
      "#home h1",            // hero headline
      "#services h2",        // services heading
      "#services .grid",     // services cards
      "#about h2",           // about heading
      "#contact h2",         // contact heading
      "#contact form, #contact a[href^='mailto']", // contact CTA
      "footer",
    ],
  },
  {
    name: "gallery",
    path: "/gallery",
    selectors: ["main h1", "main [role='tablist']", "main img", "footer"],
  },
  {
    name: "booking",
    path: "/booking",
    selectors: ["main h2, main h1", "main button", "main"],
  },
  {
    name: "shop",
    path: "/shop",
    selectors: ["header h1", "main h2, main h3", "footer"],
  },
  {
    name: "journal",
    path: "/journal",
    selectors: ["header h1", "main h2", "footer"],
  },
  {
    name: "masterclasses",
    path: "/masterclasses",
    selectors: ["header h1", "main h2, main h3", "footer"],
  },
];

async function disableAnimations(page: Page) {
  await page.addStyleTag({
    content: `*, *::before, *::after {
      animation-duration: 0s !important;
      transition-duration: 0s !important;
      scroll-behavior: auto !important;
    }`,
  });
}

async function getNavBottom(page: Page): Promise<number> {
  const nav = page.locator("nav").first();
  const box = await nav.boundingBox();
  if (!box) throw new Error("navbar has no bounding box");
  return box.y + box.height;
}

for (const width of BREAKPOINTS) {
  test.describe(`scroll-overlap @ ${width}px`, () => {
    for (const { name, path, selectors } of TARGETS) {
      test(`${name} — fixed navbar stays above all key content`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(path, { waitUntil: "networkidle" });
        await disableAnimations(page);
        await page.evaluate(() => (document as any).fonts?.ready);
        await page.waitForTimeout(150);

        for (const selector of selectors) {
          const target = page.locator(selector).first();
          const count = await target.count();
          if (!count) continue;

          // Scroll the element into view as the user would.
          await target.scrollIntoViewIfNeeded({ timeout: 5000 }).catch(() => {});
          await page.waitForTimeout(120);

          const navBottom = await getNavBottom(page);
          const box = await target.boundingBox();
          if (!box || box.height === 0) continue;

          // The top edge of the element must sit at-or-below the navbar's
          // bottom edge (4px tolerance for sub-pixel rounding / borders).
          // This is the exact failure mode the user reported: a heading
          // hidden under the sticky bar.
          expect(
            box.y + 4 >= navBottom,
            `[${name} @ ${width}px] "${selector}" top=${box.y.toFixed(
              1
            )}px is hidden under navbar bottom=${navBottom.toFixed(1)}px`
          ).toBe(true);
        }
      });
    }
  });
}
