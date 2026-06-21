# Visual regression baselines

This folder holds Playwright-generated PNG snapshots used as the visual
baseline for the navbar and footer across all supported breakpoints and
both light + dark themes.

## When you see a diff in CI

1. Pull the `playwright-report/` artifact from the failed PR job.
2. Inspect the per-test `*-actual.png`, `*-expected.png`, and `*-diff.png`.
3. If the change is **intentional** (design update), run the
   `Update Playwright snapshots` workflow from the Actions tab; it will
   regenerate every baseline on your branch and commit them.
4. If the change is **unintentional**, fix the regression in code — the
   diff is the bug.

## Masked elements

The following selectors are masked from every screenshot to avoid
flaky failures from time-sensitive or rotating content:

- `footer p` — the © {year} line
- `[data-testid="install-banner"]`
- `[data-testid="push-prompt"]`
- `[data-testid="rotating-promo"]`
- `[data-testid="floating-actions"]`
- `[data-testid="background-music"]`
- `[data-testid="payment-test-banner"]`
- `audio`, `video`

Add a `data-testid` to any new dynamic element and extend
`DYNAMIC_MASKS` in `tests/visual/navbar-footer.spec.ts`.
