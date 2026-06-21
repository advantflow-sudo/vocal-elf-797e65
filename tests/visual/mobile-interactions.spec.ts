import { test, expect, Page } from "@playwright/test";

// Mobile widths only — the burger menu only exists below xl (1280).
const MOBILE = [375, 390, 414, 430] as const;

async function openMenu(page: Page) {
  const btn = page.getByRole("button", { name: /open menu/i });
  await expect(btn).toBeVisible();
  await btn.tap();
}

for (const width of MOBILE) {
  test.describe(`mobile interactions @ ${width}px`, () => {
    test("burger menu opens, links are tappable, then closes", async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto("/", { waitUntil: "networkidle" });

      await openMenu(page);

      // Every primary nav link must be visible and within the viewport.
      for (const label of ["Home", "Services", "Gallery", "Shop", "Journal", "Contact"]) {
        const link = page.getByRole("link", { name: new RegExp(`^${label}$`, "i") }).first();
        await expect(link).toBeVisible();
        const box = await link.boundingBox();
        expect(box, `${label} link has no box`).not.toBeNull();
        expect(box!.x).toBeGreaterThanOrEqual(0);
        expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1);
        // Tap target ≥ 44px tall (WCAG).
        expect(box!.height).toBeGreaterThanOrEqual(44);
      }

      // Close menu.
      await page.getByRole("button", { name: /close menu/i }).tap();
      await expect(page.getByRole("button", { name: /open menu/i })).toBeVisible();
    });

    test("Book Now CTA is reachable from menu and navigates", async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto("/", { waitUntil: "networkidle" });

      await openMenu(page);
      const cta = page.getByRole("link", { name: /book now/i }).first();
      await expect(cta).toBeVisible();
      await cta.tap();
      await page.waitForURL(/\/booking/);
      expect(page.url()).toContain("/booking");
    });

    test("sticky navbar does not block interactions mid-scroll", async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto("/", { waitUntil: "networkidle" });

      // Scroll to a content section, then verify a clickable element
      // below the navbar is actually the topmost element (not the nav).
      await page.evaluate(() => window.scrollTo(0, 600));
      await page.waitForTimeout(200);

      const nav = page.locator("nav").first();
      const navBox = (await nav.boundingBox())!;

      // Probe at (centerX, navBottom + 20) — anything there must NOT be
      // inside the <nav>.
      const probeY = navBox.y + navBox.height + 20;
      const probeX = width / 2;
      const tag = await page.evaluate(
        ({ x, y }) => {
          const el = document.elementFromPoint(x, y);
          return el ? (el.closest("nav") ? "NAV" : el.tagName) : "NONE";
        },
        { x: probeX, y: probeY }
      );
      expect(tag, "navbar must not intercept clicks below its bottom edge").not.toBe("NAV");
    });
  });
}
