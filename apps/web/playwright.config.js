import { fileURLToPath } from "node:url";

import { defineConfig, devices } from "@playwright/test";
import dotenv from "dotenv";

// The tests skip without ABLY_API_KEY, and locally it lives in the app's .env,
// which only Next reads by itself.
dotenv.config({
  path: fileURLToPath(new URL(".env", import.meta.url)),
  quiet: true,
});

const APP_URL = "http://localhost:3000";

export default defineConfig({
  testDir: "e2e",
  forbidOnly: Boolean(process.env.CI),
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: APP_URL,
    reducedMotion: "reduce",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: devices["Desktop Chrome"] }],
  webServer: {
    command: process.env.CI ? "pnpm start --port 3000" : "pnpm dev",
    // Better Auth's health check. A page would make a guest each time it's
    // checked.
    url: `${APP_URL}/api/auth/ok`,
    reuseExistingServer: !process.env.CI,
  },
});
