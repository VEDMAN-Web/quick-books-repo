import { test, expect } from "@playwright/test";
import { skipTour, ready, resetData } from "./helpers";

test.describe.configure({ mode: "serial" });
test.beforeEach(async ({ page }) => { await skipTour(page); await page.goto("/spending"); await ready(page); });
test.afterAll(() => resetData());

const tile = (page, name) => page.locator('[aria-label="Spending totals"] > div').filter({ hasText: name });

test("shows total spending, the biggest category and what isn't sorted", async ({ page }) => {
  await expect(page.getByRole("link", { name: "Spending analyzer" })).toBeVisible();
  await expect(tile(page, "Biggest spend")).toContainText("Card shopping");
  await expect(tile(page, "Not sorted yet")).toContainText("$42");
  await expect(tile(page, "Not sorted yet")).toContainText("1 payment in Other");
  await expect(page.getByText("Some payments can't be sorted automatically.")).toBeVisible();
});

test("a category opens to show its top places and payments", async ({ page }) => {
  const food = page.getByRole("button", { name: /Food & meals/ });
  await food.click();
  await expect(food).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByText("Top places")).toBeVisible();
  await expect(page.locator(".sp-tx").first()).toContainText("Starbucks");
  await food.click();
  await expect(page.getByText("Top places")).toHaveCount(0);
});

test("picking a month changes the totals", async ({ page }) => {
  const all = await tile(page, "Total spent").innerText();
  await page.getByLabel("Period").selectOption("2026-01");
  await expect(tile(page, "Total spent")).toContainText("January 2026");
  expect(await tile(page, "Total spent").innerText()).not.toBe(all);
  await expect(tile(page, "Not sorted yet")).toContainText("Everything has a category");
});

test("an Other payment can be given a category, and everything updates", async ({ page, request }) => {
  await page.getByLabel("Category for MYSTERY VENDOR 999").selectOption("Software");
  await expect(tile(page, "Not sorted yet")).toContainText("Everything has a category");
  await expect(page.getByLabel("Category for MYSTERY VENDOR 999")).toHaveCount(0);
  expect((await (await request.get("/api/books")).json()).needsReview).toBe(0);
});
