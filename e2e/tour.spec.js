import { test, expect } from "@playwright/test";
import { ready } from "./helpers";

test("first visit shows a 5-step tour that can be finished, and it doesn't come back", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  const tour = page.getByRole("dialog");
  await expect(tour).toBeVisible();
  await expect(tour).toHaveAttribute("aria-label", "Welcome to your dashboard");
  for (let i = 0; i < 4; i++) await page.getByRole("button", { name: "Next →" }).click();
  await expect(tour).toHaveAttribute("aria-label", "Each month: drop your statements");
  await page.getByRole("button", { name: "Back" }).click();
  await expect(tour).toHaveAttribute("aria-label", "Everything else lives here");
  await page.getByRole("button", { name: "Next →" }).click();
  await page.getByRole("button", { name: "Got it ✓" }).click();
  await expect(tour).toHaveCount(0);
  await page.reload();
  await ready(page);
  await page.waitForTimeout(800);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("Skip closes the tour, and Upload can start it again", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.goto("/upload");
  await page.getByRole("button", { name: /Take the tour again/ }).click();
  await expect(page).toHaveURL(/\/\?tour=1$/);
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("until 20 Dec 2026 the tour comes back after every sign-in", async ({ page }) => {
  test.skip(Date.now() >= Date.parse("2026-12-19T18:46:00Z"), "the always-show window has ended");
  await page.goto("/");
  await ready(page);
  await page.getByRole("button", { name: "Skip" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.goto("/login");
  await page.evaluate(() => fetch("/api/logout"));
  await page.goto("/login");
  await page.fill('input[name="email"]', process.env.E2E_EMAIL);
  await page.fill('input[name="password"]', process.env.E2E_PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL("/");
  await expect(page.getByRole("dialog")).toBeVisible({ timeout: 5000 });
});
