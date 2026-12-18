import { test, expect } from "@playwright/test";
import { skipTour } from "./helpers";

test.use({ storageState: { cookies: [], origins: [] } });

test("signed-out visitors are sent to the login page", async ({ page }) => {
  for (const p of ["/", "/transactions", "/upload", "/settings"]) {
    await page.goto(p);
    await expect(page).toHaveURL(/\/login$/);
  }
});

test("the data API refuses signed-out requests", async ({ request }) => {
  for (const p of ["/api/books", "/api/transactions", "/api/upload"]) {
    const r = await request.get(p);
    expect(r.status(), p).toBe(401);
  }
  expect((await request.post("/api/undo")).status()).toBe(401);
});

test("a wrong password shows an error and does not sign in", async ({ page }) => {
  await page.goto("/login");
  await page.fill('input[name="email"]', process.env.E2E_EMAIL);
  await page.fill('input[name="password"]', "not-the-password");
  await page.click('button[type="submit"]');
  await expect(page.getByText("That email or password is not right.")).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});

test("signing in shows a time-based greeting, and signing out ends the session", async ({ page }) => {
  await skipTour(page);
  await page.goto("/login");
  await page.fill('input[name="email"]', process.env.E2E_EMAIL.toUpperCase());
  await page.fill('input[name="password"]', process.env.E2E_PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL("/");
  const h = new Date().getHours();
  const want = h < 5 || h >= 17 ? "Good evening" : h < 12 ? "Good morning" : "Good afternoon";
  await expect(page.locator("h1").first()).toContainText(want + ", Andrew");
  await page.getByRole("link", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
});

test("the login page shows its photo before sign-in", async ({ page, request }) => {
  const r = await request.get("/login-temecula.jpg");
  expect(r.status()).toBe(200);
  expect(r.headers()["content-type"]).toContain("image/jpeg");
  await page.goto("/login");
  const img = page.locator("img.lg-img");
  await expect(img).toBeVisible();
  expect(await img.evaluate((e) => e.complete && e.naturalWidth > 0)).toBe(true);
});

test("signing out stays on the same site address", async ({ request }) => {
  const r = await request.get("/api/logout", { maxRedirects: 0 });
  expect(r.status()).toBe(303);
  expect(r.headers()["location"]).toBe("/login");
  expect(r.headers()["set-cookie"]).toContain("Max-Age=0");
});
