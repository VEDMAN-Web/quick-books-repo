import { test, expect } from "@playwright/test";
import { skipTour, ready, PAGES } from "./helpers";

test.beforeEach(async ({ page }) => { await skipTour(page); });

test("the menu moves between pages without a full reload", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await page.evaluate(() => { window.__sameDoc = true; });
  for (const [name, path] of PAGES.slice(1)) {
    await page.getByRole("link", { name, exact: true }).click();
    await expect(page).toHaveURL(path);
    await ready(page);
  }
  expect(await page.evaluate(() => window.__sameDoc)).toBe(true);
});

test("an Overview card opens its details and closes again", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await page.locator("button.card").first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Close", exact: true }).last().click();
  await expect(dialog).toHaveCount(0);
  // Esc closes it too.
  await page.locator("button.card").first().click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
});

test("(i) help opens on hover and on click, and Esc closes it", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  const btn = page.getByRole("button", { name: "What is this?" }).first();
  await btn.hover();
  await expect(page.getByRole("tooltip")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  await btn.click();
  await expect(page.getByRole("tooltip")).toBeVisible();
  await expect(page.getByRole("tooltip")).toHaveCSS("text-align", "justify");
  const text = await page.getByRole("tooltip").innerText();
  expect(text.length).toBeGreaterThan(20);
  await page.mouse.click(5, 5);
  await expect(page.getByRole("tooltip")).toHaveCount(0);
});

test("every page has several (i) help buttons", async ({ page }) => {
  for (const [name, path] of PAGES) {
    await page.goto(path);
    await ready(page);
    expect(await page.getByRole("button", { name: "What is this?" }).count(), name).toBeGreaterThanOrEqual(2);
  }
});

test("the profit line is tucked behind the (i) on Overview", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await expect(page.getByText(/Profit & loss through/)).toHaveCount(0);
  await page.locator("h1").getByRole("button", { name: "What is this?" }).click();
  await expect(page.getByRole("tooltip")).toContainText(/Profit & loss through/);
});

test("Transactions search filters the list and a row opens its details", async ({ page }) => {
  await page.goto("/transactions");
  await ready(page);
  const rows = page.locator("tbody tr");
  const all = await rows.count();
  expect(all).toBeGreaterThan(10);
  await page.getByPlaceholder("Search payee or description").fill("starbucks");
  await expect.poll(() => rows.count()).toBeLessThan(all);
  const n = await rows.count();
  expect(n).toBeGreaterThan(0);
  for (let i = 0; i < n; i++) await expect(rows.nth(i)).toContainText(/starbucks/i);
  await rows.first().click();
  await expect(page.locator('[aria-label="Transaction details"]')).toBeVisible();
  await page.getByRole("button", { name: "Close details" }).click();
  await expect(page.locator('[aria-label="Transaction details"]')).toHaveCount(0);
});

test("Needs review rows are flagged", async ({ page }) => {
  await page.goto("/transactions");
  await ready(page);
  await page.getByPlaceholder("Search payee or description").fill("mystery");
  await expect(page.locator("tbody tr").first()).toContainText("Needs review");
});

test("each card gets its own soft shadow on hover, the row around it doesn't, and nothing jumps", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  const card = page.locator("button.card").first();
  const row = page.locator('[aria-label="Key numbers"]');
  await card.hover();
  await page.waitForTimeout(400);
  expect(await card.evaluate((e) => getComputedStyle(e).transform)).toBe("none");
  expect(await card.evaluate((e) => getComputedStyle(e).boxShadow)).toContain("-26px");
  expect(await row.evaluate((e) => getComputedStyle(e).boxShadow)).not.toContain("-26px");
});
