import { test, expect } from "@playwright/test";
import { skipTour, ready, resetData } from "./helpers";

test.describe.configure({ mode: "serial" });
test.beforeEach(async ({ page }) => { await skipTour(page); await page.goto("/settings"); await ready(page); });
test.afterAll(() => resetData());

test("profile changes are checked and really saved", async ({ page }) => {
  await page.getByLabel("Contact email").fill("not-an-email");
  await page.getByLabel("Contact email").evaluate((e) => e.setAttribute("type", "text"));
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("status")).toContainText("doesn't look right");
  await page.getByLabel("Contact email").fill("andrew@example.test");
  await page.getByLabel("Phone").fill("+1 951 555 0100");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("status")).toContainText("Your profile is saved.");
  await page.reload();
  await ready(page);
  await expect(page.getByLabel("Contact email")).toHaveValue("andrew@example.test");
  await expect(page.getByLabel("Phone")).toHaveValue("+1 951 555 0100");
});

test("there are no pretend settings left", async ({ page }) => {
  await expect(page.getByText(/Two-step|Notifications|WhatsApp/)).toHaveCount(0);
});

test("the password can be changed, and the new one signs in", async ({ page, request }) => {
  await page.getByRole("button", { name: "Password" }).click();
  await page.getByLabel("Current password").fill("wrong-password-1");
  await page.getByLabel("New password", { exact: true }).fill("brand-new-pass-1");
  await page.getByLabel("New password again").fill("brand-new-pass-1");
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByRole("status")).toContainText("current password is not right");

  await page.getByLabel("Current password").fill(process.env.E2E_PASSWORD);
  await page.getByLabel("New password again").fill("something-else-1");
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByRole("status")).toContainText("don't match");

  await page.getByLabel("New password again").fill("brand-new-pass-1");
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByRole("status")).toContainText("Password changed.");

  const r1 = await request.post("/api/login", { data: { email: process.env.E2E_EMAIL, password: process.env.E2E_PASSWORD } });
  expect(r1.status()).toBe(401);
  const r2 = await request.post("/api/login", { data: { email: process.env.E2E_EMAIL, password: "brand-new-pass-1" } });
  expect(r2.status()).toBe(200);
});
