import { test, expect, Page } from "@playwright/test";

// Per-viewport LCP + CLS budget. Sticky-navbar related layout shifts are
// the #1 cause of CLS regressions on this site, so we scroll the whole
// page while listening and fail if any single shift > 0.05 or total
// CLS > 0.1.
const BREAKPOINTS = [390, 820, 1280, 1920] as const;
const PAGES = ["/", "/gallery", "/booking", "/shop"] as const;

// Tolerances (good Core Web Vitals thresholds, slightly relaxed for CI).
const LCP_BUDGET_MS = 4000;
const CLS_BUDGET    = 0.1;
const SINGLE_SHIFT_BUDGET = 0.05;

async function startMetrics(page: Page) {
  await page.addInitScript(() => {
    (window as any).__perf = { lcp: 0, cls: 0, shifts: [] as any[] };
    new PerformanceObserver((list) => {
      for (const e of list.getEntries() as any[]) {
        (window as any).__perf.lcp = Math.max((window as any).__perf.lcp, e.startTime);
      }
    }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((list) => {
      for (const e of list.getEntries() as any[]) {
        if (!e.hadRecentInput) {
          (window as any).__perf.cls += e.value;
          (window as any).__perf.shifts.push({
            value: e.value,
            sources: (e.sources || []).map((s: any) => s.node?.nodeName || "?"),
          });
        }
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
}

for (const width of BREAKPOINTS) {
  for (const path of PAGES) {
    test(`perf @ ${width}px ${path} — LCP < ${LCP_BUDGET_MS}ms, CLS < ${CLS_BUDGET}`, async ({ page }) => {
      await startMetrics(page);
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path, { waitUntil: "networkidle" });
      await page.evaluate(() => (document as any).fonts?.ready);

      // Scroll slowly so the sticky navbar has every opportunity to
      // trigger a shift if it's mis-sized.
      const steps = 8;
      const height = await page.evaluate(() => document.body.scrollHeight);
      for (let i = 1; i <= steps; i++) {
        await page.evaluate((y) => window.scrollTo(0, y), (height * i) / steps);
        await page.waitForTimeout(180);
      }
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(300);

      const perf = await page.evaluate(() => (window as any).__perf);
      const worstShift = perf.shifts.reduce((m: number, s: any) => Math.max(m, s.value), 0);

      expect(perf.lcp, `LCP=${perf.lcp.toFixed(0)}ms`).toBeLessThan(LCP_BUDGET_MS);
      expect(perf.cls, `CLS=${perf.cls.toFixed(3)} shifts=${JSON.stringify(perf.shifts)}`)
        .toBeLessThan(CLS_BUDGET);
      expect(worstShift, `single shift ${worstShift.toFixed(3)} exceeds ${SINGLE_SHIFT_BUDGET}`)
        .toBeLessThan(SINGLE_SHIFT_BUDGET);
    });
  }
}
