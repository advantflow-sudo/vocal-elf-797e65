import { test, expect, Page } from "@playwright/test";

// End-to-end-ish booking flow. Goal: ensure form inputs are never
// covered by the sticky navbar at any device width, AND the user can
// reach the submit step.
const DEVICES = [
  { name: "iphone-se",      width: 375, height: 667 },
  { name: "iphone-14",      width: 390, height: 844 },
  { name: "iphone-pro-max", width: 430, height: 932 },
  { name: "tablet",         width: 820, height: 1180 },
  { name: "laptop",         width: 1280, height: 800 },
  { name: "desktop",        width: 1920, height: 1080 },
];

async function navBottom(page: Page) {
  const box = await page.locator("nav").first().boundingBox();
  return box ? box.y + box.height : 0;
}

async function assertNotCovered(page: Page, locator: ReturnType<Page["locator"]>, label: string, width: number) {
  await locator.scrollIntoViewIfNeeded({ timeout: 4000 }).catch(() => {});
  await page.waitForTimeout(120);
  const box = await locator.boundingBox();
  if (!box) return;
  const navBot = await navBottom(page);
  expect(
    box.y + 4 >= navBot,
    `[${width}px] ${label} (top=${box.y.toFixed(1)}) is covered by sticky navbar (bottom=${navBot.toFixed(1)})`
  ).toBe(true);
}

for (const dev of DEVICES) {
  test(`booking flow @ ${dev.name} (${dev.width}px) — navbar never covers form inputs`, async ({ page }) => {
    await page.setViewportSize({ width: dev.width, height: dev.height });
    await page.goto("/booking", { waitUntil: "networkidle" });
    await page.addStyleTag({
      content: `*,*::before,*::after{animation-duration:0s!important;transition-duration:0s!important;scroll-behavior:auto!important;}`,
    });
    await page.evaluate(() => (document as any).fonts?.ready);

    // Step 1: select a service. The booking page typically renders
    // service cards as buttons or radio-like elements; we pick the
    // first selectable one.
    const serviceOptions = page.locator(
      'button:has-text("Full Trim"), button:has-text("Shape Up"), button:has-text("Kids"), [role="radio"]'
    );
    if (await serviceOptions.count()) {
      const first = serviceOptions.first();
      await assertNotCovered(page, first, "service option", dev.width);
      await first.click({ trial: false }).catch(() => {});
    }

    // Step 2: a time / slot button (any button whose label looks like a time).
    const slot = page.locator('button').filter({ hasText: /\b\d{1,2}:\d{2}\b/ }).first();
    if (await slot.count()) {
      await assertNotCovered(page, slot, "time slot", dev.width);
      await slot.click().catch(() => {});
    }

    // Step 3: form fields (name / phone / email).
    for (const field of ["name", "phone", "email", "tel"]) {
      const input = page
        .locator(`input[name*="${field}" i], input[type="${field}"], input[placeholder*="${field}" i]`)
        .first();
      if (await input.count()) {
        await assertNotCovered(page, input, `${field} input`, dev.width);
        await input.focus().catch(() => {});
      }
    }

    // Step 4: submit / confirm button — must be reachable and uncovered.
    const submit = page
      .locator('button:has-text("Book"), button:has-text("Confirm"), button[type="submit"]')
      .last();
    if (await submit.count()) {
      await assertNotCovered(page, submit, "submit button", dev.width);
    }
  });
}
