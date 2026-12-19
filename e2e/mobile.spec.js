import { test, expect } from "@playwright/test";
import { skipTour, ready } from "./helpers";

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
test.beforeEach(async ({ page }) => { await skipTour(page); });

test("phones get a top bar with a menu button that opens and closes the menu", async ({ page }) => {
  await page.goto("/");
  await ready(page);
  await expect(page.locator('nav[aria-label="Main"]')).toBeHidden();
  const burger = page.getByRole("button", { name: "Open menu" });
  await expect(burger).toBeVisible();
  await expect(page.locator(".mn-here:visible")).toHaveText("Overview");
  await burger.click();
  const menu = page.getByRole("dialog", { name: "Menu" });
  await expect(menu).toBeVisible();
  // The menu button is on the left, and the menu slides in from the left.
  expect(Math.round((await burger.boundingBox()).x)).toBeLessThan(40);
  expect(Math.round((await menu.boundingBox()).x)).toBe(0);
  // The menu sits on top of the page, not under it.
  const onTop = await page.evaluate(() => { const r = document.querySelector(".mn-drawer a[href='/taxes']").getBoundingClientRect(); const el = document.elementFromPoint(r.left + 20, r.top + r.height / 2); return !!el.closest(".mn-drawer"); });
  expect(onTop).toBe(true);
  await page.getByRole("button", { name: "Close menu" }).click();
  await expect(menu).toBeHidden();
  await burger.click();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await burger.click();
  await menu.getByRole("link", { name: "Taxes" }).click();
  await expect(page).toHaveURL("/taxes");
  await expect(page.locator(".mn-here:visible")).toHaveText("Taxes");
  await expect(page.getByRole("dialog", { name: "Menu" })).toBeHidden();
});

test("the phone tour points at the menu button", async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.removeItem("mri_tour_v2"); sessionStorage.removeItem("mri_tour_session"); } catch {} });
  await page.goto("/");
  await ready(page);
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Next →" }).click();
  await expect(page.getByRole("dialog", { name: "Everything else lives here" })).toContainText("tap ☰");
});
