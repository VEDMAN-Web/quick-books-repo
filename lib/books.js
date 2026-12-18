import { readFile } from "node:fs/promises";
import path from "node:path";
import { parseCsv } from "./csv.js";

// Every figure on the dashboard is worked out here from two files in data/:
//   transactions.csv  bank transactions, one category each
//   whatnot.csv       one row per month from the Whatnot statement
// A month shows in Profit & Loss once its Whatnot row is added.

const LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// Bank categories that count as business costs, and their key in the books.
const COST = {
  "Card purchases": "cogs",
  "Contract labor (shipping)": "lab",
  "Shipping & supplies": "sup",
  "Grading fees": "grade",
  "Software": "soft",
  "Storage rent": "stor",
  "Meals": "meal",
  "Car & fuel": "car",
};

// From the 2025 tax return (Schedule C). Yearly totals only.
const Y2025 = { sales: 163251, cogs: 133710, gross: 29541, exp: 10257, home: 1200, other: 11457, profit: 18084 };

export async function readTransactions() {
  const text = await readFile(path.join(process.env.DATA_DIR || path.join(process.cwd(), "data"), "transactions.csv"), "utf8");
  return parseCsv(text).map((t) => ({ ...t, amount: Number(t.amount) }));
}

export async function computeBooks() {
  const tx = await readTransactions();
  const wn = parseCsv(await readFile(path.join(process.env.DATA_DIR || path.join(process.cwd(), "data"), "whatnot.csv"), "utf8"))
    .sort((a, b) => a.month.localeCompare(b.month));
  const n = wn.length;
  const zero = () => Array(n).fill(0);
  const num = (v) => Number(v) || 0;
  const r2 = (v) => Math.round(v * 100) / 100;

  const b = { months: wn.map((w) => { const m = +w.month.slice(5, 7); return { key: w.month, long: LONG[m - 1], short: LONG[m - 1].slice(0, 3) }; }) };
  b.sales = wn.map((w) => num(w.sales));
  b.tips = wn.map((w) => num(w.tips));
  b.cred = wn.map((w) => num(w.other_credits));
  b.com = wn.map((w) => num(w.commission));
  b.proc = wn.map((w) => num(w.processing));
  b.boost = wn.map((w) => num(w.boost));
  b.ship = wn.map((w) => num(w.shipping));
  b.sur = wn.map((w) => num(w.surcharges));
  b.ref = wn.map((w) => r2(num(w.refunds) + num(w.other_adjustments)));
  for (const k of [...Object.values(COST), "oth", "draw"]) b[k] = zero();

  const idx = Object.fromEntries(b.months.map((m, i) => [m.key, i]));
  for (const t of tx) {
    const i = idx[t.date.slice(0, 7)];
    if (i == null) continue;
    if (COST[t.category]) b[COST[t.category]][i] -= t.amount;
    else if (t.category === "Other income") b.oth[i] += t.amount;
    else if (t.category === "Personal / owner draw") b.draw[i] -= t.amount;
  }
  for (const k of [...Object.values(COST), "oth", "draw"]) b[k] = b[k].map(r2);

  // Short names the screens use.
  b.S = b.sales.map((v, i) => v + b.tips[i] + b.cred[i]);
  b.F = b.com.map((v, i) => v + b.proc[i] + b.boost[i] + b.ship[i] + b.sur[i] + b.ref[i]);
  b.O = b.oth;
  b.C = b.cogs;
  b.E = b.lab.map((v, i) => v + b.sup[i] + b.grade[i] + b.soft[i] + b.stor[i] + b.meal[i] + b.car[i]);
  b.P = b.S.map((v, i) => v - b.F[i] - b.C[i] - b.E[i] + b.O[i]);
  b.D = b.draw;

  // Month-end bank balance: running total of every transaction (account opened at $0).
  const sorted = [...tx].sort((x, y) => x.date.localeCompare(y.date));
  const first = sorted.length ? sorted[0].date.slice(0, 7) : null;
  b.B = b.months.map((m) => {
    if (!first || m.key < first) return null;
    return r2(sorted.filter((t) => t.date.slice(0, 7) <= m.key).reduce((s, t) => s + t.amount, 0));
  });

  b.y2025 = Y2025;
  b.txCount = tx.length;
  b.contractLabor = tx.filter((t) => t.category === "Contract labor (shipping)" && t.date.startsWith("2026")).reduce((s, t) => s - t.amount, 0);
  b.needsReview = tx.filter((t) => t.category === "Needs review").length;
  b.lastTxDate = sorted.length ? sorted[sorted.length - 1].date : null;
  return b;
}
