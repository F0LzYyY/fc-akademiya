import { defineConfig, devices } from "@playwright/test";
import { existsSync } from "node:fs";

const chrome = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || (existsSync(chrome) ? chrome : undefined);
const baseURL = "http://127.0.0.1:3197";

export default defineConfig({
  testDir: "./tests",
  timeout: 60_000,
  workers: 1,
  use: { ...devices["Desktop Chrome"], baseURL, launchOptions: { executablePath: executablePath || undefined }, trace: "retain-on-failure" },
  webServer: { command: "node scripts/e2e-server.mjs", url: baseURL, timeout: 120_000 },
});
