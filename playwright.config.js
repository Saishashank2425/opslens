import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4188";

export default defineConfig({
  testDir: "./e2e",
  use: {
    baseURL,
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: {
    command: "node e2e/server.js",
    url: baseURL + "/api/health",
    env: {
      NODE_ENV: "test",
      PUBLIC_DEMO_MODE: "true",
      MONGODB_TEST_URI: "mongodb://127.0.0.1:27017/opslens_test",
      GEMINI_API_KEY: "",
      DNS_SERVERS: "",
    },
  },
});
