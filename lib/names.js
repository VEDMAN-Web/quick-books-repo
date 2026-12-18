// Readable names from raw bank text. Safe to use in the browser too.
export const nameCase = (s) => s.trim().replace(/\b\w+/g, (w) => /^(LLC|LA|USA|II|III)$/i.test(w) ? w.toUpperCase() : w[0].toUpperCase() + w.slice(1).toLowerCase());

// Turns raw bank text into a readable name, e.g.
// "CHECKCARD 1204 WEFIIX CELL PH TEMECULA CA CKCD 7622 XXXX808809" -> "Wefiix Cell Ph Temecula CA".
export function cleanName(description) {
  const s = String(description || "")
    .replace(/^(CHECKCARD|PURCHASE|POS|DEBIT CARD|RECURRING)\s+\d{4}\s+/i, "")
    .replace(/X{3,}\S*/g, " ")
    .replace(/\bCKCD\s+\d+\b/gi, " ")
    .replace(/\b\d{3}-\d{3}-\d{4}\b/g, " ")
    .replace(/\b\d{5,}\b/g, " ")
    .replace(/\s+/g, " ").trim();
  if (!s) return String(description || "").slice(0, 40);
  return nameCase(s).replace(/\b(Ca|Tx|Ny|Fl|Nv|Az|Wa|Or)$/, (m) => m.toUpperCase()).slice(0, 40);
}
