// Gives a bank transaction its payee and category from data/rules.json.
import { readFileSync } from "node:fs";
import path from "node:path";

export function loadRules(dataDir = process.env.DATA_DIR || path.join(process.cwd(), "data")) {
  return JSON.parse(readFileSync(path.join(dataDir, "rules.json"), "utf8")).map((r) => ({ ...r, re: new RegExp(r.match, "i") }));
}

const nameCase = (s) => s.trim().replace(/\b\w+/g, (w) => /^(LLC|LA|USA|II|III)$/i.test(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1).toLowerCase());

export function categorize(rules, description, amount) {
  const money = amount >= 0 ? "in" : "out";
  for (const rule of rules) {
    if (rule.money && rule.money !== money) continue;
    const m = rule.re.exec(description);
    if (!m) continue;
    return { payee: rule.payee.replace(/\$(\d)/g, (_, n) => nameCase(m[n] || "")), category: rule.category };
  }
  return { payee: description.slice(0, 40), category: "Needs review" };
}

export const CATEGORIES = [
  "Whatnot payout", "Card purchases", "Contract labor (shipping)", "Shipping & supplies", "Grading fees",
  "Software", "Storage rent", "Meals", "Car & fuel", "Other income", "Personal / owner draw", "Owner contribution", "Needs review",
];
