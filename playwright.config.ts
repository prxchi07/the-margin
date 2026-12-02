import { defineConfig, devices } from "@playwright/test";

/*
  End-to-end tests: Playwright drives a real browser through the app.
  They run against the Firebase EMULATORS (never real data):
    1. npx firebase emulators:start --only auth,firestore --project demo-studyhub
    2. build with the emulator settings (see CLAUDE.md), then: npm run test:e2e
  The webServer below starts `next start` on port 3001 if it isn't running yet.
*/
export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3001",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: "npx next start -p 3001",
    url: "http://localhost:3001",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
