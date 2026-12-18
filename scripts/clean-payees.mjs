// One-off tidy-up: gives "Needs review" rows a readable payee name instead of raw bank text.
//   node scripts/clean-payees.mjs
import { readFileSync, writeFileSync, renameSync } from "node:fs";
import path from "node:path";
import { parseCsv, toCsv } from "../lib/csv.js";
import { cleanName } from "../lib/names.js";

const dataDir = process.env.DATA_DIR || path.join(process.cwd(), "data");
const file = path.join(dataDir, "transactions.csv");
const rows = parseCsv(readFileSync(file, "utf8"));
let n = 0;
for (const r of rows) {
  if (r.category === "Needs review" && r.payee === r.description.slice(0, 40)) { r.payee = cleanName(r.description); n++; }
}
if (n) {
  writeFileSync(file + ".tmp", toCsv(rows, ["id", "date", "payee", "description", "amount", "category"]), { mode: 0o600 });
  renameSync(file + ".tmp", file);
}
console.log(`Tidied ${n} payee name${n === 1 ? "" : "s"}.`);
