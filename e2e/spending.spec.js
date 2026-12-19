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
  await expect(page.locator(".sbx .sbgrp")).toHaveText(["Money", "Taxes & reports", "Manage"]);
});

test("the ring chart and legend open a category's places and biggest payments", async ({ page }) => {
  const details = page.locator('[aria-label="Category details"]');
  await expect(details).toContainText("Card shopping");
  await expect(page.locator('[aria-label="Spending by category ring chart"] path')).not.toHaveCount(0);
  const food = page.locator(".sp-leg", { hasText: "Food & meals" });
  await food.click();
  await expect(food).toHaveAttribute("aria-pressed", "true");
  await expect(details).toContainText("Food & meals");
  await expect(details.getByText("Top places")).toBeVisible();
  await expect(details.locator(".sp-tx").first()).toContainText("Starbucks");
});

test("month bars open a month, and Business hides personal spending", async ({ page }) => {
  await page.getByRole("button", { name: /^February 2026:/ }).click();
  await expect(page.getByLabel("Period")).toHaveValue("2026-02");
  await expect(tile(page, "Total spent")).toContainText("February 2026");
  await page.getByRole("button", { name: "Business" }).click();
  await expect(page.locator(".sp-leg", { hasText: "Personal" })).toHaveCount(0);
  await page.getByRole("button", { name: "Personal" }).click();
  await expect(page.locator(".sp-leg")).toHaveCount(1);
});

test("picking a month changes the totals", async ({ page }) => {
  const all = await tile(page, "Total spent").innerText();
  await page.getByLabel("Period").selectOption("2026-01");
  await expect(tile(page, "Total spent")).toContainText("January 2026");
  expect(await tile(page, "Total spent").innerText()).not.toBe(all);
  // Unsorted payments are always listed, whatever month is picked.
  await expect(tile(page, "Not sorted yet")).toContainText("1 payment in Other");
});

test("an Other payment can be given a category, and everything updates", async ({ page, request }) => {
  await page.getByLabel("Category for Mystery Vendor 999").selectOption("Software");
  await expect(tile(page, "Not sorted yet")).toContainText("Everything has a category");
  await expect(page.getByText("Nothing to sort right now.")).toBeVisible();
  await expect(page.getByLabel("Category for Mystery Vendor 999")).toHaveCount(0);
  expect((await (await request.get("/api/books")).json()).needsReview).toBe(0);
});
