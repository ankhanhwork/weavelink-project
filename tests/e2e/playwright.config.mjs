// Test plan §3 "03_e2e": browser journeys with Playwright against the local apps only.
// Start `npm run dev:storefront` and `npm run dev:staff` first, then `npm run test:e2e`.
// Local apps still use the shared class Supabase through .env, so journeys must state what they write.
import { defineConfig, devices } from "@playwright/test";

process.loadEnvFile(new URL("../../.env", import.meta.url));
for (const origin of [process.env.STOREFRONT_ORIGIN, process.env.STAFF_ORIGIN]) {
  if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin ?? "")) throw new Error("E2E runs only against local STOREFRONT_ORIGIN and STAFF_ORIGIN.");
}

export default defineConfig({
  testDir: ".",
  testMatch: "**/*.e2e.mjs",
  outputDir: "../../.local/e2e/results",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  reporter: [["list"], ["html", { outputFolder: "../../.local/e2e/report", open: "never" }]],
  use: { ...devices["Desktop Chrome"], channel: process.env.PLAYWRIGHT_CHANNEL, trace: "retain-on-failure", screenshot: "only-on-failure", locale: "en-US", timezoneId: "Asia/Ho_Chi_Minh" },
});
