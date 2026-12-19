import { test, expect } from "@playwright/test";
import { watchErrors, skipTour, ready, PAGES } from "./helpers";

test.beforeEach(async ({ page }) => { await skipTour(page); });

for (const [name, path] of PAGES) {
  test(`${name} page loads cleanly`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(path);
    await ready(page);
    // Computers show the left menu; phones show a top bar with a menu button.
    const phone = (page.viewportSize()?.width || 1440) <= 760;
    await expect(phone ? page.getByRole("button", { name: "Open menu" }) : page.locator('nav[aria-label="Main"]')).toBeVisible();
    // Every page title has an (i) help button.
    await expect(page.locator("h1 .mri-info").first()).toBeVisible();
    // Nothing sticks out sideways (important on phones).
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    await page.waitForTimeout(300);
    expect(errors, errors.join("\n")).toEqual([]);
  });
}
