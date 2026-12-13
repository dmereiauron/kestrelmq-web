import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.BASE_URL ?? "http://localhost:3002";
const target = new URL(baseURL);
const isLocal = ["localhost", "127.0.0.1", "[::1]"].includes(target.hostname);
const port = target.port || (target.protocol === "https:" ? "443" : "80");

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [["list"], ["html", { open: "never" }]],
  outputDir: "test-results",
  use: {
    baseURL,
    headless: true,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: isLocal
    ? {
        command: `npm exec --workspace=@kestrelmq/dashboard -- next ${process.env.CI ? "start" : "dev"} --hostname ${target.hostname} --port ${port}`,
        url: new URL("/login", baseURL).href,
        reuseExistingServer: !process.env.CI || process.env.E2E_REUSE_SERVER === "true",
        timeout: 180_000,
      }
    : undefined,
});
