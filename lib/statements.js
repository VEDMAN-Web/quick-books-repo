// Reads uploaded statements and works out what they add to the books.
//   Bank of America statement: PDF, or the CSV download
//   Whatnot monthly financial statement: PDF
import { parseCsv } from "./csv.js";

const money = (s) => Number(String(s).replace(/[$,\s]/g, ""));
const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const pad = (n) => String(n).padStart(2, "0");
const usDate = (s) => { const [m, d, y] = s.split("/"); return `${y.length === 2 ? "20" + y : y}-${pad(m)}-${pad(d)}`; };
const longDate = (s) => { const m = /([A-Za-z]+) (\d{1,2}), (\d{4})/.exec(s); return m ? `${m[3]}-${pad(MONTHS.indexOf(m[1].toLowerCase()) + 1)}-${pad(m[2])}` : null; };
const r2 = (n) => Math.round(n * 100) / 100;

export function detectKind(name, text) {
  if (/Whatnot Inc/i.test(text) && /Financial Statement/i.test(text)) return "whatnot";
  if (/Bank of America/i.test(text) && /Account summary/i.test(text)) return "bofa-pdf";
  if (/\.csv$/i.test(name) && /date/i.test(text) && /description/i.test(text) && /amount/i.test(text)) return "bank-csv";
  return null;
}

// ---------- Bank of America PDF ----------
export function parseBofaPdf(text) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const all = lines.join("\n");
  const pick = (re) => { const m = re.exec(all); return m ? money(m[1]) : null; };
  const period = /for ([A-Za-z]+ \d{1,2}, \d{4}) to ([A-Za-z]+ \d{1,2}, \d{4})/.exec(all);
  if (!period) throw new Error("Could not find the statement dates.");
  const summary = {
    from: longDate(period[1]), to: longDate(period[2]),
    begin: pick(/Beginning balance on [^$\n]*\$(-?[\d,]+\.\d{2})/),
    deposits: pick(/^Deposits and other credits (-?[\d,]+\.\d{2})$/m),
    withdrawals: pick(/^Withdrawals and other debits (-?[\d,]+\.\d{2})$/m),
    checks: pick(/^Checks (-?[\d,]+\.\d{2})$/m) || 0,
    fees: pick(/^Service fees (-?[\d,]+\.\d{2})$/m) || 0,
    end: pick(/Ending balance on [^$\n]*\$(-?[\d,]+\.\d{2})/),
  };

  const rows = [];
  let section = null, cur = null;
  const flush = () => { cur = null; };
  for (const l of lines) {
    if (/^Deposits and other credits( - continued)?$/.test(l)) { section = "in"; flush(); continue; }
    if (/^Withdrawals and other debits( - continued)?$/.test(l)) { section = "out"; flush(); continue; }
    if (/^Checks( - continued)?$/.test(l)) { section = "out"; flush(); continue; }
    if (/^Service fees( - continued)?$/.test(l)) { section = "out"; flush(); continue; }
    if (/^(Total |Daily ledger balances|Subtotal for)/.test(l)) { flush(); if (!/^Subtotal/.test(l)) section = null; continue; }
    if (!section) continue;
    if (/^(continued on the next page|Date Description Amount|Date Check|Page \d+ of \d+|Your checking account|Card account #)/i.test(l) || /Account # .* to /.test(l)) continue;
    const start = /^(\d{2}\/\d{2}\/\d{2})\s+(.*)$/.exec(l);
    if (start) { cur = { date: usDate(start[1]), parts: [start[2]] }; }
    else if (cur) cur.parts.push(l);
    else continue;
    const joined = cur.parts.join(" ");
    const amt = /(-?[\d,]*\d\.\d{2})$/.exec(joined);
    if (amt) {
      const value = Math.abs(money(amt[1])) * (section === "in" ? 1 : -1);
      const description = joined.slice(0, amt.index).replace(/\s+/g, " ").trim();
      rows.push({ date: cur.date, description, amount: r2(value) });
      cur = null;
    }
  }

  const sumIn = r2(rows.filter((r) => r.amount > 0).reduce((s, r) => s + r.amount, 0));
  const sumOut = r2(rows.filter((r) => r.amount < 0).reduce((s, r) => s + r.amount, 0));
  const wantOut = r2(summary.withdrawals + summary.checks + summary.fees);
  const problems = [];
  if (summary.deposits != null && sumIn !== r2(summary.deposits)) problems.push(`money in adds up to ${sumIn}, the statement says ${summary.deposits}`);
  if (sumOut !== wantOut) problems.push(`money out adds up to ${sumOut}, the statement says ${wantOut}`);
  if (summary.begin != null && summary.end != null && r2(summary.begin + sumIn + sumOut) !== r2(summary.end)) problems.push("opening plus activity does not equal the closing balance");
  return { kind: "bank", from: summary.from, to: summary.to, rows, summary, problems };
}

// ---------- Bank CSV download ----------
export function parseBankCsv(text) {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((l) => /date/i.test(l) && /description/i.test(l) && /amount/i.test(l));
  if (start < 0) throw new Error("The CSV needs Date, Description and Amount columns.");
  const raw = parseCsv(lines.slice(start).join("\n"));
  const col = (row, name) => row[Object.keys(row).find((k) => k.toLowerCase().startsWith(name))] ?? "";
  const rows = [];
  for (const r of raw) {
    const d = col(r, "date").trim();
    const date = /^\d{1,2}\/\d{1,2}\/\d{2,4}$/.test(d) ? usDate(d) : d;
    const description = col(r, "description").replace(/\s+/g, " ").trim();
    const amount = money(col(r, "amount"));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !description || !Number.isFinite(amount) || /beginning balance|ending balance/i.test(description)) continue;
    rows.push({ date, description, amount: r2(amount) });
  }
  if (!rows.length) throw new Error("No transactions found in the CSV.");
  const dates = rows.map((r) => r.date).sort();
  return { kind: "bank", from: dates[0], to: dates[dates.length - 1], rows, summary: null, problems: [] };
}

// ---------- Whatnot PDF ----------
export function parseWhatnot(text) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const pm = /Period: ([A-Za-z]+) (\d{4})/.exec(text);
  if (!pm) throw new Error("Could not find the statement month.");
  const month = `${pm[2]}-${pad(MONTHS.indexOf(pm[1].toLowerCase()) + 1)}`;
  const a = lines.indexOf("Transactions Summary");
  if (a < 0) throw new Error("Could not find the summary.");
  const item = (l) => { const m = /^(.*?) (-?\$[\d,]+\.\d{2})$/.exec(l); return m ? [m[1], money(m[2])] : null; };
  const out = { month, sales: 0, tips: 0, other_credits: 0, commission: 0, processing: 0, boost: 0, shipping: 0, surcharges: 0, refunds: 0, other_adjustments: 0, payouts: 0 };
  let part = null, earnings = null, feesTotal = null;
  for (const l of lines.slice(a + 1)) {
    const it = item(l);
    if (!it) continue;
    const [label, v] = it;
    if (/^Earnings$/i.test(label)) { part = "earn"; earnings = v; continue; }
    if (/^Fees & costs$/i.test(label)) { part = "fees"; feesTotal = v; continue; }
    if (/^Payouts$/i.test(label)) { out.payouts = Math.abs(v); part = null; continue; }
    if (/^(Opening balance|Closing balance|Total income|Total earnings)$/i.test(label)) { if (/Closing/i.test(label)) break; continue; }
    if (part === "earn") {
      if (/^Sales$/i.test(label)) out.sales += v; else if (/^Tips$/i.test(label)) out.tips += v; else out.other_credits += v;
    } else if (part === "fees") {
      if (/^(Taxes on )?commission fees$/i.test(label)) out.commission += v;
      else if (/^(Taxes on )?payment processing fees$/i.test(label)) out.processing += v;
      else if (/^Show boost/i.test(label)) out.boost += v;
      else if (/^Seller Paid Shipping/i.test(label)) out.shipping += v;
      else if (/^Shipping surcharges/i.test(label)) out.surcharges += v;
      else if (/refund/i.test(label)) out.refunds += v;
      else out.other_adjustments += v;
    }
  }
  // Fees are kept as positive costs. Some statements print them with a minus sign: flip the whole fee block then.
  const FEES = ["commission", "processing", "boost", "shipping", "surcharges", "refunds", "other_adjustments"];
  if (feesTotal != null && feesTotal < 0) { feesTotal = -feesTotal; for (const k of FEES) out[k] = -out[k]; }
  for (const k of Object.keys(out)) if (k !== "month") out[k] = r2(out[k]);
  const problems = [];
  const earnSum = r2(out.sales + out.tips + out.other_credits);
  const feeSum = r2(out.commission + out.processing + out.boost + out.shipping + out.surcharges + out.refunds + out.other_adjustments);
  if (earnings != null && earnSum !== r2(earnings)) problems.push(`earnings add up to ${earnSum}, the statement says ${earnings}`);
  if (feesTotal != null && feeSum !== r2(feesTotal)) problems.push(`fees add up to ${feeSum}, the statement says ${feesTotal}`);
  if (!out.sales) problems.push("no sales found");
  return { kind: "whatnot", month, row: out, problems };
}
