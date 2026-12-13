# Browser smoke tests

Run from the repository root:

```sh
npm ci
npx playwright install --with-deps chromium
npm run test:e2e
```

The default target is the dashboard at `http://localhost:3002`. Locally Playwright
starts `next dev` or reuses an existing server. Tests cover real auth-page
navigation and the application 404 without requiring credentials or a backend.

In CI, run `npm run build` first; Playwright starts `next start`. A stack managed
by the control plane can set `E2E_REUSE_SERVER=true` explicitly. `BASE_URL` selects
a different dashboard origin (including its port); remote origins do not start
a local server. `BASE_URL` must refer to a dashboard for this smoke suite.

For marketing changes, add tests targeting `process.env.MARKETING_URL` (the
control plane starts apps/web on port 3001). Features using APIs must add real
local-stack tests alongside these smoke tests; demo data is not verification.

HTML reports are in `playwright-report/`; screenshots and retry traces are in
`test-results/`. CI retries once, forbids `test.only`, and uses one Chromium
worker. Use `npx playwright show-report` to inspect a run.
