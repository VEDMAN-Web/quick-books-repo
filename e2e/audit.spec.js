import { test, expect } from "@playwright/test";
import { skipTour, ready, resetData } from "./helpers";

test.beforeEach(async ({ page }) => { await skipTour(page); });
test.afterAll(() => resetData());

test("Taken out vs earned is worked out from the books, and matches its pop-up", async ({ page, request }) => {
  const b = await (await request.get("/api/books")).json();
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const pct = Math.round((sum(b.D) / sum(b.P)) * 100) + "%";
  await page.goto("/");
  await ready(page);
  const card = page.locator("button.card", { hasText: "Taken out vs earned" });
  await expect(card).toContainText(pct);
  await card.click();
  await expect(page.getByRole("dialog")).toContainText(pct);
});

test("Download PDF opens the print dialog on Profit & Loss and Reports", async ({ page }) => {
  await page.addInitScript(() => { window.__printed = 0; window.print = () => { window.__printed++; }; });
  for (const p of ["/profit-loss", "/reports"]) {
    await page.goto(p);
    await ready(page);
    await page.getByRole("link", { name: "Download PDF" }).first().click();
    expect(await page.evaluate(() => window.__printed)).toBe(1);
    await expect(page).toHaveURL(p);
  }
});

test("tax payments marked as paid stay paid after a reload", async ({ page }) => {
  await page.goto("/taxes");
  await ready(page);
  const first = page.locator("button", { hasText: "1st payment" });
  await first.click();
  await expect(first).toContainText("Paid");
  await page.waitForTimeout(400);
  await page.reload();
  await ready(page);
  await expect(page.locator("button", { hasText: "1st payment" })).toContainText("Paid");
});

test("the S-corp review link goes somewhere real", async ({ page }) => {
  await page.goto("/taxes");
  await ready(page);
  await expect(page.getByRole("link", { name: /Ask for a review/ })).toHaveAttribute("href", /^https:\/\/wa\.me\//);
});

test("no page has a dead # link", async ({ page }) => {
  for (const p of ["/", "/profit-loss", "/transactions", "/spending", "/taxes", "/reports", "/upload", "/settings"]) {
    await page.goto(p);
    await ready(page);
    const dead = await page.locator('a[href="#"]:not([data-noprint])').count();
    expect(dead, p).toBe(0);
  }
});
