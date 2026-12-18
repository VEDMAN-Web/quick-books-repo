import { expect } from "@playwright/test";
import { cpSync, rmSync } from "node:fs";

// Collect console errors and page crashes so a test can assert there were none.
export function watchErrors(page) {
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(String(e)));
  return errors;
}

// Mark the first-login tour as seen, so it doesn't cover the page.
export async function skipTour(page) {
  await page.addInitScript(() => { try { localStorage.setItem("mri_tour_v2", "done"); sessionStorage.setItem("mri_tour_session", "done"); } catch {} });
}

// Wait until a page has its numbers (the loading shimmer is gone).
export async function ready(page) {
  await expect(page.locator("h1").first()).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("Could not load")).toHaveCount(0);
}

// Put the made-up books back the way they started.
export function resetData() {
  const dir = process.env.E2E_DATA_DIR;
  rmSync(dir, { recursive: true, force: true });
  cpSync("e2e/fixtures/data", dir, { recursive: true });
}

export const PAGES = [
  ["Overview", "/"],
  ["Profit & Loss", "/profit-loss"],
  ["Transactions", "/transactions"],
  ["Spending analyzer", "/spending"],
  ["Taxes", "/taxes"],
  ["Reports & files", "/reports"],
  ["Upload statements", "/upload"],
  ["Settings", "/settings"],
];
