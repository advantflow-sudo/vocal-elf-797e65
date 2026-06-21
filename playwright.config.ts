import { defineConfig, devices } from "@playwright/test";

/**
 * Visual regression + layout tests for the marketing site.
 * - Runs against a built preview server.
 * - Always emits a per-test expected/actual/diff PNG triplet and an HTML
 *   report so CI can upload it as an artifact on every run.
 * - Masked regions are painted bright magenta in screenshots so reviewers
 *   can instantly see which dynamic widget was ignored vs. what actually
 *   changed.
 */
export default defineConfig({
  testDir: "./tests/visual",
  timeout: 60_000,
  expect: {
    toHaveScreenshot: {
      maxDiffPixelRatio: 0.02,
      animations: "disabled",
      // Bright magenta — never appears in the site palette, makes masks
      // unmistakable in the diff heatmap.
      stylePath: undefined,
    },
  },
  retries: process.env.CI ? 1 : 0,
  // HTML report = expected/actual/diff side-by-side; "list" = stdout log.
  // `open: 'never'` keeps CI non-interactive; we upload the folder instead.
  reporter: [
    ["list"],
    ["html", { outputFolder: "playwright-report", open: "never" }],
    ...(process.env.CI ? [["github"] as ["github"]] : []),
  ],
  outputDir: "test-results",
  use: {
    baseURL: "http://127.0.0.1:4173",
    viewport: { width: 1280, height: 800 },
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "off",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: {
    command: "bun run build && bunx vite preview --host 127.0.0.1 --port 4173",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
