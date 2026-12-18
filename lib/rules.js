// Gives a bank transaction its payee and category from data/rules.json.
import { readFileSync } from "node:fs";
import path from "node:path";
import { nameCase, cleanName } from "./names.js";

export function loadRules(dataDir = process.env.DATA_DIR || path.join(process.cwd(), "data")) {
  return JSON.parse(readFileSync(path.join(dataDir, "rules.json"), "utf8")).map((r) => ({ ...r, re: new RegExp(r.match, "i") }));
}

export function categorize(rules, description, amount) {
  const money = amount >= 0 ? "in" : "out";
  for (const rule of rules) {
    if (rule.money && rule.money !== money) continue;
    const m = rule.re.exec(description);
    if (!m) continue;
    return { payee: rule.payee.replace(/\$(\d)/g, (_, n) => nameCase(m[n] || "")), category: rule.category };
  }
  return { payee: cleanName(description), category: "Needs review" };
}

export const CATEGORIES = [
  "Whatnot payout", "Card purchases", "Contract labor (shipping)", "Shipping & supplies", "Grading fees",
  "Software", "Storage rent", "Meals", "Car & fuel", "Other income", "Personal / owner draw", "Owner contribution", "Needs review",
];
