import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { skipTour, ready, resetData } from "./helpers";

const F = (n) => "e2e/fixtures/" + n;
test.describe.configure({ mode: "serial" });
test.beforeEach(async ({ page }) => { await skipTour(page); await page.goto("/upload"); await ready(page); });
test.afterAll(() => resetData());

const fileInput = (page) => page.locator('input[type="file"]');
const books = async (request) => (await request.get("/api/books")).json();

test("a file that isn't a statement is refused (drag and drop)", async ({ page, request }) => {
  const before = await books(request);
  const dt = await page.evaluateHandle((text) => {
    const d = new DataTransfer();
    d.items.add(new File([text], "not-a-statement.csv", { type: "text/csv" }));
    return d;
  }, readFileSync(F("not-a-statement.csv"), "utf8"));
  const zone = page.getByLabel("Drop statements here or press to choose files");
  await zone.dispatchEvent("dragover", { dataTransfer: dt });
  await zone.dispatchEvent("drop", { dataTransfer: dt });
  await expect(page.getByText("This doesn't look like a Bank of America or Whatnot statement.")).toBeVisible();
  expect((await books(request)).txCount).toBe(before.txCount);
});

test("a statement whose totals don't add up changes nothing", async ({ page, request }) => {
  await fileInput(page).setInputFiles(F("whatnot-bad-totals.pdf"));
  await expect(page.getByText(/don't add up.*Nothing was changed/)).toBeVisible();
  expect((await books(request)).months).toHaveLength(3);
});

test("Whatnot PDF and bank CSV update the books at once", async ({ page, request }) => {
  await fileInput(page).setInputFiles([F("whatnot-april-2026.pdf"), F("bank-april-2026.csv")]);
  await expect(page.getByText("Whatnot · April 2026")).toBeVisible();
  await expect(page.getByText("Added sales of $12,600 and fees for April 2026.")).toBeVisible();
  await expect(page.getByText(/4 transactions from Apr 3, 2026 to Apr 7, 2026, 4 new\. 1 need a category\./)).toBeVisible();
  const b = await books(request);
  expect(b.months.map((m) => m.key)).toContain("2026-04");
  expect(b.txCount).toBe(50);
  expect(b.needsReview).toBe(2);
  // Overview picks up the new month straight away.
  await page.goto("/");
  await ready(page);
  await expect(page.locator("body")).toContainText("April");
});

test("uploading the same bank statement again adds no duplicates", async ({ page, request }) => {
  await fileInput(page).setInputFiles(F("bank-april-2026.csv"));
  await expect(page.getByText(/4 were already in the books/)).toBeVisible();
  expect((await books(request)).txCount).toBe(50);
});

test("a row that needs a category can be sorted from the Upload page", async ({ page, request }) => {
  const pick = page.getByLabel("Category for Brand New Vendor 42");
  await expect(pick).toBeVisible();
  await pick.selectOption("Software");
  await expect(pick).toHaveCount(0);
  expect((await books(request)).needsReview).toBe(1);
});

test("Undo puts back the last change", async ({ page, request }) => {
  await page.getByRole("button", { name: "Undo last change" }).click();
  await expect.poll(async () => (await books(request)).needsReview).toBe(2);
  await expect(page.getByLabel("Category for Brand New Vendor 42")).toBeVisible();
});

test("recent uploads are listed", async ({ page }) => {
  await expect(page.locator("body")).toContainText("whatnot-april-2026.pdf");
  await expect(page.locator("body")).toContainText("bank-april-2026.csv");
});
