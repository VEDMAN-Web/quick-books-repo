// End-to-end tests. Run with: npm run test:e2e
// They use the made-up books in e2e/fixtures, never Andrew's real data.
import { defineConfig } from "@playwright/test";
import { cpSync, rmSync, mkdirSync } from "node:fs";
import { randomBytes, scryptSync } from "node:crypto";
import path from "node:path";

const PORT = 3600;
const DATA_DIR = path.resolve("e2e/.tmp-data");

// Set up once in the main process; test workers inherit these values.
if (!process.env.E2E_READY) {
  process.env.E2E_READY = "1";
  process.env.E2E_EMAIL = "e2e@example.test";
  process.env.E2E_PASSWORD = randomBytes(12).toString("base64url");
  process.env.E2E_DATA_DIR = DATA_DIR;
  rmSync(DATA_DIR, { recursive: true, force: true });
  mkdirSync(DATA_DIR, { recursive: true });
  cpSync("e2e/fixtures/data", DATA_DIR, { recursive: true });
}

function hash(pw) {
  const salt = randomBytes(16);
  return "scrypt:" + salt.toString("base64") + ":" + scryptSync(pw, salt, 64).toString("base64");
}

export default defineConfig({
  testDir: "e2e",
  workers: 1,
  fullyParallel: false,
  retries: 0,
  reporter: [["list"], ["html", { open: "never", outputFolder: "e2e/.report" }]],
  outputDir: "e2e/.results",
  use: { baseURL: `http://localhost:${PORT}`, reducedMotion: "reduce", trace: "retain-on-failure", screenshot: "only-on-failure" },
  projects: [
    { name: "setup", testMatch: /auth\.setup\.js/ },
    { name: "desktop", testMatch: /\.spec\.js/, testIgnore: /mobile\.spec\.js/, dependencies: ["setup"], use: { viewport: { width: 1440, height: 900 }, storageState: "e2e/.auth/state.json" } },
    { name: "phone", testMatch: /(pages|mobile)\.spec\.js/, dependencies: ["setup"], use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, storageState: "e2e/.auth/state.json" } },
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/login`,
    reuseExistingServer: false,
    timeout: 60_000,
    env: {
      DATA_DIR,
      ADMIN_EMAIL: process.env.E2E_EMAIL,
      ADMIN_PASSWORD_HASH: hash(process.env.E2E_PASSWORD),
      SESSION_SECRET: randomBytes(32).toString("hex"),
    },
  },
});
