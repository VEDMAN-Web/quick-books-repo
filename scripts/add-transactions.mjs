// Monthly update: adds new bank transactions to data/transactions.csv.
//
//   node scripts/add-transactions.mjs path/to/bank-export.csv
//
// The file needs Date, Description and Amount columns (the Bank of America
// CSV download has them). Rows already in the books are skipped. Each new row
// gets its payee and category from data/rules.json; a row no rule matches is
// added as "Needs review" so someone can sort it by hand.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseCsv, toCsv } from "../lib/csv.js";

const file = process.argv[2];
if (!file) { console.error("Usage: node scripts/add-transactions.mjs <bank-export.csv>"); process.exit(1); }

const dataDir = path.join(process.cwd(), "data");
const booksPath = path.join(dataDir, "transactions.csv");
const rules = JSON.parse(readFileSync(path.join(dataDir, "rules.json"), "utf8")).map((r) => ({ ...r, re: new RegExp(r.match, "i") }));
const books = parseCsv(readFileSync(booksPath, "utf8"));

// The bank file can have summary lines above the real header.
const lines = readFileSync(file, "utf8").split(/\r?\n/);
const start = lines.findIndex((l) => /date/i.test(l) && /description/i.test(l) && /amount/i.test(l));
if (start < 0) { console.error("Could not find a header with Date, Description and Amount."); process.exit(1); }
const raw = parseCsv(lines.slice(start).join("\n"));
const col = (row, name) => row[Object.keys(row).find((k) => k.toLowerCase().startsWith(name))] ?? "";

const isoDate = (s) => {
  s = s.trim();
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
  return m ? `${m[3]}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}` : s;
};
const clean = (s) => s.replace(/\s+/g, " ").trim();
const key = (date, amount, desc) => `${date}|${Number(amount).toFixed(2)}|${clean(desc).toLowerCase()}`;

// Count what is already there, so two genuine same-day purchases both stay.
const have = new Map();
for (const t of books) { const k = key(t.date, t.amount, t.description); have.set(k, (have.get(k) || 0) + 1); }

let nextId = books.reduce((m, t) => Math.max(m, Number(t.id) || 0), 0) + 1;
const added = [];
for (const r of raw) {
  const date = isoDate(col(r, "date"));
  const description = clean(col(r, "description"));
  const amount = Number(String(col(r, "amount")).replace(/[$,]/g, ""));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !description || !Number.isFinite(amount)) continue;
  const k = key(date, amount, description);
  if (have.get(k)) { have.set(k, have.get(k) - 1); continue; }

  const money = amount >= 0 ? "in" : "out";
  let payee = description.slice(0, 40), category = "Needs review";
  for (const rule of rules) {
    if (rule.money && rule.money !== money) continue;
    const m = rule.re.exec(description);
    if (!m) continue;
    payee = rule.payee.replace(/\$(\d)/g, (_, n) => (m[n] || "").trim().replace(/\b\w+/g, (w) => /^(LLC|LA|USA|II|III)$/i.test(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1).toLowerCase()));
    category = rule.category;
    break;
  }
  added.push({ id: nextId++, date, payee, description, amount: String(Number(amount.toFixed(2))), category });
}

const all = [...books, ...added].sort((a, b) => a.date.localeCompare(b.date) || Number(a.id) - Number(b.id));
writeFileSync(booksPath, toCsv(all, ["id", "date", "payee", "description", "amount", "category"]));

const review = added.filter((t) => t.category === "Needs review");
console.log(`Added ${added.length} new transactions (${raw.length - added.length} already in the books).`);
if (review.length) {
  console.log(`${review.length} need review. Open data/transactions.csv and set their category:`);
  for (const t of review) console.log(`  ${t.date}  ${t.amount}  ${t.description.slice(0, 60)}`);
}
