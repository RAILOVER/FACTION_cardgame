import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  testMatch: "*.spec.ts",
  timeout: 90000,
  use: {
    baseURL: process.env.FACTION_TEST_URL ?? "http://localhost:3000",
    launchOptions: process.env.FACTION_CHROME ? { executablePath: process.env.FACTION_CHROME } : {},
  },
});
