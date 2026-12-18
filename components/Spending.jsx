"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Sidebar from "./Sidebar";
import Info from "./Info";
import Skeleton from "./Skeleton";
import { parseCsv } from "../lib/csv";
import { clearData, getTxText } from "./dataCache";

// Spending groups shown to Andrew, built from the bookkeeping category of each payment.
const GROUPS = [
  { key: "Card purchases", label: "Card shopping", color: "#5248dd" },
  { key: "Meals", label: "Food & meals", color: "#e0823d" },
  { key: "Shipping & supplies", label: "Shipping & supplies", color: "#2f9e8f" },
  { key: "Contract labor (shipping)", label: "Shipping help (paid people)", color: "#3a86d4" },
  { key: "Car & fuel", label: "Car & fuel", color: "#c2559b" },
  { key: "Grading fees", label: "Grading", color: "#8a6be0" },
  { key: "Software", label: "Software & apps", color: "#4aa3c7" },
  { key: "Storage rent", label: "Storage", color: "#9b8a3f" },
  { key: "Personal / owner draw", label: "Personal", color: "#d14b62" },
];
const OTHER = { key: "Other", label: "Other (not sorted yet)", color: "#8b8da8" };
const PICK = GROUPS.map((g) => [g.key, g.label]);
const groupOf = (cat) => GROUPS.find((g) => g.key === cat) || OTHER;

const usd = (n) => "$" + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const usd0 = (n) => "$" + Math.round(Math.abs(n)).toLocaleString("en-US");
const monthName = (k) => new Date(k + "-01T00:00:00").toLocaleDateString("en-US", { month: "long", year: "numeric" });
const day = (d) => new Date(d + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });
const glass = { background: "rgba(255,255,255,.62)", backdropFilter: "blur(18px)", WebkitBackdropFilter: "blur(18px)", border: "1px solid rgba(255,255,255,.9)", borderRadius: 20, boxShadow: "0 10px 30px -20px rgba(74,64,210,.4)" };

export default function Spending() {
  const [tx, setTx] = useState(null);
  const [err, setErr] = useState(false);
  const [period, setPeriod] = useState("all");
  const [open, setOpen] = useState(null);
  const [saving, setSaving] = useState({});

  const load = useCallback(async () => {
    try { setTx(parseCsv(await getTxText()).map((t) => ({ ...t, amount: Number(t.amount) }))); }
    catch { setErr(true); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const months = useMemo(() => [...new Set((tx || []).map((t) => t.date.slice(0, 7)))].sort().reverse(), [tx]);
  const spent = useMemo(() => (tx || []).filter((t) => t.amount < 0 && t.category !== "Owner contribution" && (period === "all" || t.date.startsWith(period))), [tx, period]);
  const total = spent.reduce((s, t) => s - t.amount, 0);
  const rows = useMemo(() => {
    const by = new Map();
    for (const t of spent) {
      const g = groupOf(t.category);
      const r = by.get(g.label) || { ...g, sum: 0, items: [] };
      r.sum -= t.amount; r.items.push(t); by.set(g.label, r);
    }
    return [...by.values()].sort((a, b) => (a.key === OTHER.key) - (b.key === OTHER.key) || b.sum - a.sum).map((r) => {
      const places = new Map();
      for (const t of r.items) places.set(t.payee || t.description, (places.get(t.payee || t.description) || 0) - t.amount);
      return { ...r, places: [...places.entries()].sort((a, b) => b[1] - a[1]), items: r.items.sort((a, b) => b.date.localeCompare(a.date)) };
    });
  }, [spent]);
  const other = rows.find((r) => r.key === "Other");
  const biggest = rows.find((r) => r.key !== "Other");

  const sort = async (t, category) => {
    setSaving((s) => ({ ...s, [t.id]: true }));
    const r = await fetch("/api/transactions", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: t.id, category }) }).catch(() => null);
    if (r && r.ok) { clearData(); await load(); }
    setSaving((s) => ({ ...s, [t.id]: false }));
  };

  const periodLabel = period === "all" ? "all months" : monthName(period);

  return (
    <div className="mri-page" style={{ minHeight: "100vh", fontFamily: "'Schibsted Grotesk',Arial,sans-serif", color: "#16143a", background: "radial-gradient(900px 520px at 8% -6%,#ece8ff 0%,transparent 60%),radial-gradient(800px 520px at 100% 0%,#ffe9f1 0%,transparent 58%),radial-gradient(900px 600px at 70% 100%,#fff1e4 0%,transparent 60%),#f8f7ff", display: "flex", flexWrap: "wrap", gap: 24, padding: 24, boxSizing: "border-box" }}>
      <style>{".sb{flex:1 1 232px;max-width:248px;min-width:220px;align-self:flex-start}@media (max-width:760px){.sb{max-width:none}.mri-page{padding:14px!important;gap:16px!important}.sp-h1{font-size:28px!important}}.sp-tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}@media (max-width:760px){.sp-tiles{grid-template-columns:1fr}}.sp-row{width:100%;text-align:left;font:inherit;color:inherit;background:none;border:0;padding:14px 4px;cursor:pointer;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px 14px;align-items:center}.sp-row:focus-visible{outline:2px solid #6e64f2;border-radius:10px}.sp-sel{font:inherit;font-size:13px;padding:7px 10px;border-radius:10px;border:1px solid rgba(22,20,58,.15);background:#fff;color:#16143a;max-width:100%}.sp-tx{display:grid;grid-template-columns:62px minmax(0,1fr) auto;gap:10px;font-size:13px;padding:7px 0;border-top:1px solid rgba(22,20,58,.06)}.sp-fix{display:grid;grid-template-columns:62px minmax(0,1fr) auto minmax(150px,210px);gap:10px;align-items:center;font-size:13px;padding:9px 0;border-top:1px solid rgba(22,20,58,.07)}@media (max-width:620px){.sp-fix{grid-template-columns:52px minmax(0,1fr) auto}.sp-fix select{grid-column:1/-1}}"}</style>
      <div className="sb"><Sidebar active="sp" /></div>
      <main style={{ flex: "999 1 600px", minWidth: 0, display: "flex", flexDirection: "column", gap: 20 }}>
        <header style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: 14 }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: ".06em", color: "#5248dd", textTransform: "uppercase" }}>Mirandy Rose Enterprises LLC</div>
            <h1 className="sp-h1" style={{ margin: "4px 0 0", fontSize: 34, fontWeight: 700, letterSpacing: "-.02em" }}>Spending analyzer<Info k="Spending analyzer" size={18} /></h1>
          </div>
          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, color: "#54567a" }}>
            Period
            <select className="sp-sel" aria-label="Period" value={period} onChange={(e) => { setPeriod(e.target.value); setOpen(null); }}>
              <option value="all">All months</option>
              {months.map((m) => <option key={m} value={m}>{monthName(m)}</option>)}
            </select>
          </label>
        </header>

        {err ? <section style={{ ...glass, padding: 20 }}>Could not load your spending. Please refresh the page.</section> : !tx ? <Skeleton /> : (<>
          <section aria-label="Spending totals" className="sp-tiles">
            {[
              { k: "Total spent", v: usd0(total), sub: `${spent.length} payments, ${periodLabel}` },
              { k: "Biggest spend", v: biggest ? biggest.label : "—", sub: biggest ? `${usd0(biggest.sum)} · ${Math.round((biggest.sum / (total || 1)) * 100)}% of spending` : "" },
              { k: "Not sorted yet", v: other ? usd0(other.sum) : "$0", sub: other ? `${other.items.length} payment${other.items.length === 1 ? "" : "s"} in Other` : "Everything has a category", warn: !!other },
            ].map((c) => (
              <div key={c.k} style={{ ...glass, padding: "16px 18px" }}>
                <div style={{ fontSize: 13, color: "#54567a", fontWeight: 600 }}>{c.k}<Info k={c.k} size={15} /></div>
                <div style={{ fontSize: 26, fontWeight: 700, marginTop: 6, color: c.warn ? "#b4233c" : "#16143a", overflowWrap: "anywhere" }}>{c.v}</div>
                <div style={{ fontSize: 13, color: "#54567a", marginTop: 2 }}>{c.sub}</div>
              </div>
            ))}
          </section>

          <section style={{ ...glass, padding: "16px 18px", background: "rgba(255,247,235,.85)", border: "1px solid rgba(224,130,61,.35)", display: "flex", gap: 12, alignItems: "flex-start" }}>
            <div aria-hidden="true" style={{ flex: "none", width: 28, height: 28, borderRadius: 9, background: "rgba(224,130,61,.18)", color: "#b25a17", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800 }}>!</div>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, textAlign: "justify", hyphens: "manual", WebkitHyphens: "manual" }}>
              <b>Some payments can't be sorted automatically.</b> The bank statement doesn't always say what a payment was for, for example a Zelle to a person or a shop we haven't seen before. Those payments are kept under <b>Other</b> until you choose a category for them below. Once you do, every page of your dashboard updates.
            </p>
          </section>

          <section style={{ ...glass, padding: "18px 20px" }}>
            <h2 style={{ margin: "0 0 4px", fontSize: 18 }}>Spending by category<Info k="Spending by category" /></h2>
            <div style={{ fontSize: 13, color: "#54567a" }}>Tap a category to see where the money went.</div>
            {rows.length === 0 && <div style={{ padding: "18px 0", color: "#54567a" }}>No spending in this period.</div>}
            {rows.map((r) => {
              const pct = (r.sum / (total || 1)) * 100;
              const isOpen = open === r.label;
              return (
                <div key={r.label} style={{ borderTop: "1px solid rgba(22,20,58,.08)" }}>
                  <button type="button" className="sp-row" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : r.label)}>
                    <span style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                      <span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: 3, background: r.color, flex: "none" }} />
                      <span style={{ fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.label}</span>
                      <span style={{ fontSize: 12, color: "#54567a", flex: "none" }}>{r.items.length}</span>
                    </span>
                    <span style={{ fontWeight: 700, textAlign: "right" }}>{usd0(r.sum)} <span style={{ fontWeight: 500, color: "#54567a", fontSize: 13 }}>{pct < 1 ? "<1" : Math.round(pct)}%</span></span>
                    <span style={{ gridColumn: "1 / -1", height: 8, borderRadius: 99, background: "rgba(22,20,58,.06)", overflow: "hidden" }}>
                      <span style={{ display: "block", height: "100%", width: Math.max(pct, 0.8) + "%", background: r.color, borderRadius: 99 }} />
                    </span>
                  </button>
                  {isOpen && (
                    <div style={{ padding: "0 4px 16px" }}>
                      <div style={{ fontSize: 12, fontWeight: 700, color: "#54567a", textTransform: "uppercase", letterSpacing: ".05em", margin: "4px 0 6px" }}>Top places</div>
                      {r.places.slice(0, 5).map(([p, s]) => (
                        <div key={p} style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 14, padding: "4px 0" }}>
                          <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p}</span><span style={{ fontWeight: 600 }}>{usd0(s)}</span>
                        </div>
                      ))}
                      <div style={{ fontSize: 12, fontWeight: 700, color: "#54567a", textTransform: "uppercase", letterSpacing: ".05em", margin: "12px 0 2px" }}>Payments</div>
                      {r.items.slice(0, 12).map((t) => (
                        <div key={t.id} className="sp-tx">
                          <span style={{ color: "#54567a" }}>{day(t.date)}</span>
                          <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.payee || t.description}</span>
                          <span style={{ fontWeight: 600 }}>{usd(t.amount)}</span>
                        </div>
                      ))}
                      {r.items.length > 12 && <div style={{ fontSize: 13, color: "#54567a", paddingTop: 6 }}>…and {r.items.length - 12} more. See them all on the <a href="/transactions">Transactions</a> page.</div>}
                    </div>
                  )}
                </div>
              );
            })}
          </section>

          {other && (
            <section style={{ ...glass, padding: "18px 20px" }}>
              <h2 style={{ margin: "0 0 4px", fontSize: 18 }}>Sort your “Other” payments<Info k="Sort your Other payments" /></h2>
              <div style={{ fontSize: 13, color: "#54567a", marginBottom: 6 }}>Pick what each payment was for. It moves to that category straight away.</div>
              {other.items.map((t) => (
                <div key={t.id} className="sp-fix">
                  <span style={{ color: "#54567a" }}>{day(t.date)}</span>
                  <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{t.description}</span>
                  <span style={{ fontWeight: 600 }}>{usd(t.amount)}</span>
                  <select className="sp-sel" aria-label={"Category for " + t.description} disabled={!!saving[t.id]} defaultValue="" onChange={(e) => e.target.value && sort(t, e.target.value)}>
                    <option value="" disabled>{saving[t.id] ? "Saving…" : "Choose a category"}</option>
                    {PICK.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </div>
              ))}
            </section>
          )}
        </>)}
      </main>
    </div>
  );
}
