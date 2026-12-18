// Writes uploaded statements into the books, with a backup before every change.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync, renameSync, existsSync, rmSync } from "node:fs";
import path from "node:path";
import { parseCsv, toCsv } from "./csv.js";
import { loadRules, categorize, CATEGORIES } from "./rules.js";

const DATA = () => process.env.DATA_DIR || path.join(process.cwd(), "data");
const TX_COLS = ["id", "date", "payee", "description", "amount", "category"];
const WN_COLS = ["month", "sales", "tips", "other_credits", "commission", "processing", "boost", "shipping", "surcharges", "refunds", "other_adjustments", "payouts"];
const r2 = (n) => Math.round(n * 100) / 100;

const read = (f) => parseCsv(readFileSync(path.join(DATA(), f), "utf8"));
function write(f, rows, cols) {
  const p = path.join(DATA(), f), tmp = p + ".tmp";
  writeFileSync(tmp, toCsv(rows, cols), { mode: 0o600 });
  renameSync(tmp, p);
}

export function backup(note) {
  const dir = path.join(DATA(), "backups", new Date().toISOString().replace(/[:.]/g, "-"));
  mkdirSync(dir, { recursive: true });
  for (const f of ["transactions.csv", "whatnot.csv"]) copyFileSync(path.join(DATA(), f), path.join(dir, f));
  writeFileSync(path.join(dir, "note.txt"), note);
  // Keep the 30 most recent.
  const all = readdirSync(path.join(DATA(), "backups")).sort();
  for (const old of all.slice(0, Math.max(0, all.length - 30))) rmSync(path.join(DATA(), "backups", old), { recursive: true, force: true });
}

export function undoLast() {
  const root = path.join(DATA(), "backups");
  if (!existsSync(root)) return null;
  const last = readdirSync(root).sort().pop();
  if (!last) return null;
  const dir = path.join(root, last);
  for (const f of ["transactions.csv", "whatnot.csv"]) copyFileSync(path.join(dir, f), path.join(DATA(), f));
  const note = readFileSync(path.join(dir, "note.txt"), "utf8");
  rmSync(dir, { recursive: true, force: true });
  return note;
}

export function lastChange() {
  const root = path.join(DATA(), "backups");
  if (!existsSync(root)) return null;
  const last = readdirSync(root).sort().pop();
  return last ? readFileSync(path.join(root, last, "note.txt"), "utf8") : null;
}

export function saveUpload(name, buf) {
  const dir = path.join(DATA(), "uploads");
  mkdirSync(dir, { recursive: true });
  const safe = name.replace(/[^\w.\- ]+/g, "_").slice(-80);
  writeFileSync(path.join(dir, `${new Date().toISOString().slice(0, 10)} ${safe}`), buf, { mode: 0o600 });
}

export function listUploads() {
  const dir = path.join(DATA(), "uploads");
  if (!existsSync(dir)) return [];
  return readdirSync(dir).sort().reverse().slice(0, 20);
}

// A bank statement is the final word for its dates: those dates in the books are
// replaced by the statement's rows. Categories already chosen are kept.
export function applyBank(parsed) {
  const books = read("transactions.csv");
  const rules = loadRules(DATA());
  const inside = books.filter((t) => t.date >= parsed.from && t.date <= parsed.to);
  const outside = books.filter((t) => t.date < parsed.from || t.date > parsed.to);
  const used = new Set();
  const day = (d) => Date.parse(d + "T00:00:00Z") / 86400000;
  let nextId = books.reduce((m, t) => Math.max(m, Number(t.id) || 0), 0) + 1;
  let kept = 0, added = 0;
  const rows = parsed.rows.map((r) => {
    const match = inside.find((t) => !used.has(t.id) && r2(Number(t.amount)) === r.amount && Math.abs(day(t.date) - day(r.date)) <= 3);
    if (match) {
      used.add(match.id); kept++;
      const keepCat = match.category && match.category !== "Needs review";
      const auto = categorize(rules, r.description, r.amount);
      return { id: match.id, date: r.date, description: r.description, amount: String(r.amount), payee: keepCat ? match.payee : auto.payee, category: keepCat ? match.category : auto.category };
    }
    added++;
    return { id: String(nextId++), date: r.date, description: r.description, amount: String(r.amount), ...categorize(rules, r.description, r.amount) };
  });
  const removed = inside.length - used.size;

  // Does the statement start where the books before it end?
  let gap = null;
  if (parsed.summary && parsed.summary.begin != null) {
    const before = r2(outside.filter((t) => t.date < parsed.from).reduce((s, t) => s + Number(t.amount), 0));
    if (Math.abs(before - parsed.summary.begin) > 0.01) gap = { books: before, statement: parsed.summary.begin };
  }

  const all = [...outside, ...rows].sort((a, b) => a.date.localeCompare(b.date) || Number(a.id) - Number(b.id));
  write("transactions.csv", all, TX_COLS);
  return { added, kept, removed, total: rows.length, review: rows.filter((t) => t.category === "Needs review").length, gap };
}

export function applyWhatnot(parsed) {
  const rows = read("whatnot.csv").filter((w) => w.month !== parsed.month);
  const replaced = rows.length !== read("whatnot.csv").length;
  rows.push(Object.fromEntries(WN_COLS.map((k) => [k, String(parsed.row[k] ?? 0)])));
  rows.sort((a, b) => a.month.localeCompare(b.month));
  write("whatnot.csv", rows, WN_COLS);
  return { replaced };
}

export function setCategory(id, category) {
  if (!CATEGORIES.includes(category)) throw new Error("Unknown category");
  const books = read("transactions.csv");
  const t = books.find((x) => x.id === String(id));
  if (!t) throw new Error("Transaction not found");
  backup(`Category change on ${t.description}`);
  t.category = category;
  write("transactions.csv", books, TX_COLS);
  return t;
}
