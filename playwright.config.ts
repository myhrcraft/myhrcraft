import { defineConfig, devices } from "@playwright/test";

// Run against a built app seeded with SEED_DEMO=true:
//   npm run build && npm start   then   npm run test:e2e
export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    trace: "retain-on-failure",
    ...devices["Desktop Chrome"],
  },
});
