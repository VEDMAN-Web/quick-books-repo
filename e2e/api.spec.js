import { test, expect } from "@playwright/test";

test("books are worked out from the data files", async ({ request }) => {
  const r = await request.get("/api/books");
  expect(r.ok()).toBeTruthy();
  const b = await r.json();
  expect(b.months.map((m) => m.key)).toEqual(["2026-01", "2026-02", "2026-03"]);
  expect(b.txCount).toBe(46);
  expect(b.needsReview).toBe(1);
  expect(b.sales).toEqual([14200, 15800, 13900]);
  expect(b.y2025.profit).toBe(18084);
  expect(b.B.at(-1)).not.toBeNull();
});

test("transactions download as a CSV file", async ({ request }) => {
  const r = await request.get("/api/transactions?download=1");
  expect(r.ok()).toBeTruthy();
  expect(r.headers()["content-type"]).toContain("text/csv");
  expect(r.headers()["content-disposition"]).toContain("attachment");
  expect((await r.text()).split(/\r?\n/)[0]).toBe("id,date,payee,description,amount,category");
});

test("bad requests are refused without changing anything", async ({ request }) => {
  const before = (await (await request.get("/api/upload")).json()).lastChange;
  expect((await request.patch("/api/transactions", { data: { id: "1", category: "Not a category" } })).status()).toBe(400);
  expect((await request.patch("/api/transactions", { data: { id: "nope", category: "Meals" } })).status()).toBe(400);
  expect((await request.post("/api/upload", { multipart: {} })).status()).toBe(400);
  const after = (await (await request.get("/api/upload")).json()).lastChange;
  // A refused change must not leave a backup behind (Undo would then do nothing).
  expect(after).toEqual(before);
});
