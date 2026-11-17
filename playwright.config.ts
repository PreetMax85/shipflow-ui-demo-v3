import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  workers: 2,
  use: { baseURL: process.env.DEMO_URL || "http://127.0.0.1:3105", trace: "retain-on-failure" },
  webServer: process.env.DEMO_URL ? undefined : {
    command: "npm run start -- --hostname 127.0.0.1 --port 3105",
    url: "http://127.0.0.1:3105",
    reuseExistingServer: !process.env.CI,
  },
});
