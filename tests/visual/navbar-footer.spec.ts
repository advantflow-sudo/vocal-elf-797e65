import { test, expect, Page } from "@playwright/test";

// Desktop/tablet breakpoints + small mobile widths (iPhone 12/13/14 = 390,
// iPhone Pro Max = 430). Sticky navbar must not overlap content here either.
// Mobile (iPhone SE 375, iPhone XR/11 414, iPhone 12/13/14 390, iPhone Pro
// Max 430) plus tablet/laptop/desktop widths. Sticky navbar must not
// overlap content at any of these.
const BREAKPOINTS = [375, 390, 414, 430, 820, 1024, 1280, 1536, 1920] as const;

const PAGES: Array<{ name: string; path: string }> = [
  { name: "home", path: "/" },
  { name: "services", path: "/#services" },
  { name: "gallery", path: "/gallery" },
  { name: "booking", path: "/booking" },
  { name: "contact", path: "/#contact" },
];

const THEMES = ["dark", "light"] as const;
type Theme = (typeof THEMES)[number];

/**
 * Precise DOM masks: each rotating / dynamic widget is identified by its
 * own data-testid so Playwright masks only that element (not its
 * neighbours) before diffing. Add a testid and append it here when you
 * introduce a new dynamic widget.
 */
const DYNAMIC_TESTIDS = [
  "install-banner",
  "push-prompt",
  "rotating-promo",
  "floating-actions",
  "background-music",
  "payment-test-banner",
  "new-booking-alert",
  "notification-bell",
] as const;

const EXTRA_DYNAMIC_SELECTORS = [
  "footer p",   // © {year}
  "audio",
  "video",
  "[data-dynamic='true']",
];

function masksFor(page: import("@playwright/test").Page) {
  return [
    ...DYNAMIC_TESTIDS.map((id) => page.locator(`[data-testid="${id}"]`)),
    ...EXTRA_DYNAMIC_SELECTORS.map((s) => page.locator(s)),
  ];
}

async function settle(page: Page) {
  await page.evaluate(() => (document as any).fonts?.ready);
  // Disable CSS animations + transitions for stable snapshots.
  await page.addStyleTag({
    content: `*, *::before, *::after {
      animation-duration: 0s !important;
      animation-delay: 0s !important;
      transition-duration: 0s !important;
      transition-delay: 0s !important;
      caret-color: transparent !important;
    }`,
  });
  await page.waitForTimeout(300);
}

async function setTheme(page: Page, theme: Theme) {
  await page.addInitScript((t) => {
    try {
      localStorage.setItem("theme", t);
    } catch {}
  }, theme);
}


for (const theme of THEMES) {
  for (const { name, path } of PAGES) {
    test.describe(`${theme} — ${name}`, () => {
      for (const width of BREAKPOINTS) {
        test(`navbar + footer at ${width}px`, async ({ page }) => {
          await setTheme(page, theme);
          await page.setViewportSize({ width, height: 900 });
          await page.goto(path, { waitUntil: "networkidle" });
          await settle(page);

          // --- Layout assertion: navbar never overflows the viewport.
          const nav = page.locator("nav").first();
          await expect(nav).toBeVisible();
          const navBox = await nav.boundingBox();
          expect(navBox).not.toBeNull();
          expect(navBox!.width).toBeLessThanOrEqual(width + 1);
          const navOverflow = await nav.evaluate(
            (el) => el.scrollWidth > el.clientWidth + 1
          );
          expect(navOverflow, "navbar must not horizontally overflow").toBe(false);

          // --- Layout assertion: navbar does not overlap top content.
          // Stricter on mobile (390/430) where misalignment is most visible.
          const navBottom = (navBox?.y ?? 0) + (navBox?.height ?? 0);
          const firstContent = page
            .locator("main, header:not(nav header), section, article")
            .first();
          const contentBox = await firstContent.boundingBox();
          if (contentBox) {
            expect(
              contentBox.y + 4 >= navBottom,
              `first content (${contentBox.y}px) must sit below navbar bottom (${navBottom}px) on ${width}px`
            ).toBe(true);
          }

          // --- Visual regression: navbar region.
          await page.evaluate(() => window.scrollTo(0, 0));
          await page.waitForTimeout(100);
          await expect(page).toHaveScreenshot(
            `${theme}-${name}-${width}-navbar.png`,
            {
              clip: { x: 0, y: 0, width, height: 140 },
              mask: masksFor(page),
              maxDiffPixelRatio: 0.02,
            }
          );

          // --- Visual regression: footer.
          const footer = page.locator("footer").first();
          if (await footer.count()) {
            await footer.scrollIntoViewIfNeeded();
            await page.waitForTimeout(150);
            await expect(footer).toHaveScreenshot(
              `${theme}-${name}-${width}-footer.png`,
              {
                mask: masksFor(page),
                maxDiffPixelRatio: 0.02,
              }
            );
          }
        });
      }
    });
  }
}
