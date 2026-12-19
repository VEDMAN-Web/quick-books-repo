"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Sidebar from "./Sidebar";
import Info from "./Info";
import Skeleton from "./Skeleton";
import { parseCsv } from "../lib/csv";
import { cleanName } from "../lib/names";
import { clearData, getTxText } from "./dataCache";

// Spending groups shown to Andrew, built from the bookkeeping category of each payment.
const GROUPS = [
  { key: "Card purchases", label: "Card shopping", color: "#5248dd" },
  { key: "Personal / owner draw", label: "Personal", color: "#e0577a" },
  { key: "Contract labor (shipping)", label: "Shipping help (paid people)", color: "#3a86d4" },
  { key: "Meals", label: "Food & meals", color: "#f0913f" },
  { key: "Shipping & supplies", label: "Shipping & supplies", color: "#2fa58f" },
  { key: "Car & fuel", label: "Car & fuel", color: "#c45ac0" },
  { key: "Grading fees", label: "Grading", color: "#9a7cf0" },
  { key: "Software", label: "Software & apps", color: "#46b3d6" },
  { key: "Storage rent", label: "Storage", color: "#b39a3c" },
];
const OTHER = { key: "Other", label: "Other (not sorted yet)", color: "#9b9db5" };
const PICK = GROUPS.map((g) => [g.key, g.label]);
const groupOf = (cat) => GROUPS.find((g) => g.key === cat) || OTHER;
const colorOf = (label) => ([...GROUPS, OTHER].find((g) => g.label === label) || OTHER).color;
const VIEWS = [["all", "All spending"], ["biz", "Business"], ["me", "Personal"]];
const inView = (view, cat) => view === "all" || (view === "me" ? cat === "Personal / owner draw" : cat !== "Personal / owner draw");

const usd = (n) => "$" + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const usd0 = (n) => "$" + Math.round(Math.abs(n)).toLocaleString("en-US");
const short = (n) => (n >= 1000 ? "$" + (n / 1000).toFixed(n >= 10000 ? 0 : 1) + "k" : usd0(n));
const monthName = (k) => new Date(k + "-01T00:00:00").toLocaleDateString("en-US", { month: "long", year: "numeric" });
const monthShort = (k) => new Date(k + "-01T00:00:00").toLocaleDateString("en-US", { month: "short" });
const day = (d) => new Date(d + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });
const pctTxt = (p) => (p < 1 ? "<1" : Math.round(p)) + "%";

// One slice of the ring chart, as an SVG path.
function arc(cx, cy, r, w, a0, a1) {
  const big = a1 - a0 > Math.PI ? 1 : 0;
  const p = (rr, ang) => [cx + rr * Math.sin(ang), cy - rr * Math.cos(ang)];
  const [x0, y0] = p(r, a0), [x1, y1] = p(r, a1), [x2, y2] = p(r - w, a1), [x3, y3] = p(r - w, a0);
  return `M${x0} ${y0}A${r} ${r} 0 ${big} 1 ${x1} ${y1}L${x2} ${y2}A${r - w} ${r - w} 0 ${big} 0 ${x3} ${y3}Z`;
}

export default function Spending() {
  const [tx, setTx] = useState(null);
  const [err, setErr] = useState(false);
  const [period, setPeriod] = useState("all");
  const [view, setView] = useState("all");
  const [sel, setSel] = useState(null);
  const [hover, setHover] = useState(null);
  const [saving, setSaving] = useState({});

  const load = useCallback(async () => {
    try { setTx(parseCsv(await getTxText()).map((t) => ({ ...t, amount: Number(t.amount) }))); }
    catch { setErr(true); }
  }, []);
  useEffect(() => { load(); }, [load]);

  // Every payment out (money Andrew put in himself is not spending).
  const outs = useMemo(() => (tx || []).filter((t) => t.amount < 0 && t.category !== "Owner contribution" && inView(view, t.category)), [tx, view]);
  const months = useMemo(() => [...new Set(outs.map((t) => t.date.slice(0, 7)))].sort(), [outs]);
  const spent = useMemo(() => outs.filter((t) => period === "all" || t.date.startsWith(period)), [outs, period]);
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
      return { ...r, pct: (r.sum / (total || 1)) * 100, places: [...places.entries()].sort((a, b) => b[1] - a[1]), items: [...r.items].sort((a, b) => a.amount - b.amount) };
    });
  }, [spent, total]);

  // Month-by-month totals, split by category, for the bar chart.
  const byMonth = useMemo(() => months.map((m) => {
    const parts = new Map();
    for (const t of outs) if (t.date.startsWith(m)) { const g = groupOf(t.category); parts.set(g.label, (parts.get(g.label) || 0) - t.amount); }
    return { m, total: [...parts.values()].reduce((x, y) => x + y, 0), parts };
  }), [months, outs]);
  const maxMonth = Math.max(1, ...byMonth.map((x) => x.total));
  const order = [...GROUPS, OTHER].map((g) => g.label);

  const current = rows.find((r) => r.label === sel) || rows.find((r) => r.key !== OTHER.key) || rows[0];
  const focus = hover || (sel && current ? current.label : null);
  const center = rows.find((r) => r.label === focus);
  const other = (tx || []).filter((t) => t.amount < 0 && t.category !== "Owner contribution" && groupOf(t.category) === OTHER);
  const otherSum = other.reduce((s, t) => s - t.amount, 0);
  const avg = months.length ? outs.reduce((s, t) => s - t.amount, 0) / months.length : 0;

  const sort = async (t, category) => {
    setSaving((s) => ({ ...s, [t.id]: true }));
    const r = await fetch("/api/transactions", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: t.id, category }) }).catch(() => null);
    if (r && r.ok) { clearData(); await load(); }
    setSaving((s) => ({ ...s, [t.id]: false }));
  };

  // Ring chart slices.
  let ang = 0;
  const slices = rows.map((r) => { const a0 = ang; ang += (r.sum / (total || 1)) * Math.PI * 2; return { ...r, a0, a1: Math.max(a0 + 0.0001, ang - 0.012) }; });

  return (
    <div className="mri-page sp" style={{ minHeight: "100vh", fontFamily: "'Schibsted Grotesk',Arial,sans-serif", color: "#16143a", background: "radial-gradient(900px 520px at 8% -6%,#ece8ff 0%,transparent 60%),radial-gradient(800px 520px at 100% 0%,#ffe9f1 0%,transparent 58%),radial-gradient(900px 600px at 70% 100%,#fff1e4 0%,transparent 60%),#f8f7ff", display: "flex", flexWrap: "wrap", gap: 24, padding: 24, boxSizing: "border-box" }}>
      <style>{CSS}</style>
      <div className="sb"><Sidebar active="sp" /></div>
      <main style={{ flex: "999 1 600px", minWidth: 0, display: "flex", flexDirection: "column", gap: 18 }}>
        <header style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: 14 }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: ".06em", color: "#5248dd", textTransform: "uppercase" }}>Mirandy Rose Enterprises LLC</div>
            <h1 className="sp-h1" style={{ margin: "4px 0 0", fontSize: 34, fontWeight: 700, letterSpacing: "-.02em" }}>Spending analyzer<Info k="Spending analyzer" size={18} /></h1>
            <div style={{ fontSize: 15, color: "#54567a", marginTop: 4 }}>Where the money goes, by category, place and month.</div>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
            <div className="sp-seg" role="group" aria-label="Show">
              {VIEWS.map(([k, l]) => <button key={k} type="button" aria-pressed={view === k} onClick={() => { setView(k); setSel(null); }}>{l}</button>)}
            </div>
            <select className="sp-sel" aria-label="Period" value={period} onChange={(e) => setPeriod(e.target.value)}>
              <option value="all">All months</option>
              {[...months].reverse().map((m) => <option key={m} value={m}>{monthName(m)}</option>)}
            </select>
          </div>
        </header>

        {err ? <section className="glass sp-card">Could not load your spending. Please refresh the page.</section> : !tx ? <Skeleton /> : (<>
          <section aria-label="Spending totals" className="sp-tiles">
            {[
              { k: "Total spent", v: usd0(total), sub: `${spent.length.toLocaleString("en-US")} payments · ${period === "all" ? "all months" : monthName(period)}` },
              { k: "Average per month", v: usd0(avg), sub: months.length ? `over ${months.length} month${months.length === 1 ? "" : "s"} (${monthShort(months[0])}–${monthShort(months[months.length - 1])})` : "" },
              { k: "Biggest spend", v: rows[0] && rows[0].key !== OTHER.key ? rows[0].label : "—", sub: rows[0] ? `${usd0(rows[0].sum)} · ${pctTxt(rows[0].pct)} of spending` : "" },
              { k: "Not sorted yet", v: usd0(otherSum), sub: other.length ? `${other.length} payment${other.length === 1 ? "" : "s"} in Other` : "Everything has a category", warn: other.length > 0, href: other.length ? "#sort" : null },
            ].map((c) => (
              <div key={c.k} className="glass sp-card" style={{ padding: "16px 18px" }}>
                <div style={{ fontSize: 13, color: "#54567a", fontWeight: 600 }}>{c.k}<Info k={c.k} size={15} /></div>
                <div className="sp-v" style={{ fontSize: 24, fontWeight: 700, marginTop: 6, color: c.warn ? "#b4233c" : "#16143a", overflowWrap: "anywhere", lineHeight: 1.15 }}>{c.v}</div>
                <div style={{ fontSize: 13, color: "#54567a", marginTop: 4 }}>{c.sub}{c.href && <> · <a href={c.href}>sort them</a></>}</div>
              </div>
            ))}
          </section>

          {spent.length === 0 ? <section className="glass sp-card">No spending in this period.</section> : (
            <div className="sp-two">
              <section className="glass sp-card" aria-label="Where the money went">
                <h2 className="sp-h2">Where the money went<Info k="Where the money went" /></h2>
                <div className="sp-sub">Tap a category to look inside it.</div>
                <div className="sp-ring">
                  <svg viewBox="0 0 220 220" role="img" aria-label="Spending by category ring chart" style={{ width: "100%", maxWidth: 220, flex: "none" }}>
                    {slices.map((s) => (
                      <path key={s.label} d={arc(110, 110, 104, 26, s.a0, s.a1)} fill={s.color} opacity={focus && focus !== s.label ? 0.22 : 1}
                        style={{ cursor: "pointer", transition: "opacity .2s" }} onMouseEnter={() => setHover(s.label)} onMouseLeave={() => setHover(null)} onClick={() => setSel(s.label)}>
                        <title>{`${s.label}: ${usd0(s.sum)} (${pctTxt(s.pct)})`}</title>
                      </path>
                    ))}
                    <text x="110" y="100" textAnchor="middle" fontSize="12" fill="#54567a">{center ? center.label.replace(" (not sorted yet)", "") : "Total spent"}</text>
                    <text x="110" y="126" textAnchor="middle" fontSize="24" fontWeight="700" fill="#16143a">{short(center ? center.sum : total)}</text>
                    <text x="110" y="146" textAnchor="middle" fontSize="12" fill="#54567a">{center ? pctTxt(center.pct) + " of spending" : `${spent.length.toLocaleString("en-US")} payments`}</text>
                  </svg>
                  <div className="sp-legend">
                    {rows.map((r) => (
                      <button key={r.label} type="button" className="sp-leg" aria-pressed={!!current && current.label === r.label}
                        onMouseEnter={() => setHover(r.label)} onMouseLeave={() => setHover(null)} onClick={() => setSel(r.label)}>
                        <span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: 3, background: r.color, flex: "none" }} />
                        <span className="sp-ell" style={{ flex: 1 }}>{r.label}</span>
                        <span style={{ color: "#54567a", fontSize: 12, flex: "none" }}>{pctTxt(r.pct)}</span>
                        <span style={{ fontWeight: 700, minWidth: 70, textAlign: "right", flex: "none" }}>{usd0(r.sum)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </section>

              <section className="glass sp-card" aria-label="Month by month" style={{ display: "flex", flexDirection: "column" }}>
                <h2 className="sp-h2">Month by month<Info k="Month by month" /></h2>
                <div className="sp-sub">{current ? <>Showing <b style={{ color: current.color }}>{current.label}</b> in colour. </> : null}Tap a month to open it.</div>
                <div className="sp-bars">
                  {byMonth.map(({ m, total: mt, parts }) => {
                    const on = period === m;
                    const part = current ? parts.get(current.label) || 0 : 0;
                    return (
                      <button key={m} type="button" className="sp-col" aria-pressed={on} aria-label={`${monthName(m)}: ${usd0(mt)} spent`}
                        title={`${monthName(m)} · ${usd0(mt)} spent${current ? ` · ${current.label} ${usd0(part)}` : ""}`} onClick={() => setPeriod(on ? "all" : m)}>
                        <span className="sp-val">{short(current ? part : mt)}</span>
                        <span className="sp-stack" style={{ height: `${Math.max(2, (mt / maxMonth) * 100)}%`, outline: on ? "2px solid #5248dd" : "none" }}>
                          {order.filter((l) => parts.get(l)).map((l) => (
                            <span key={l} style={{ height: `${(parts.get(l) / mt) * 100}%`, background: colorOf(l), opacity: current && current.label !== l ? 0.18 : 1 }} />
                          ))}
                        </span>
                        <span className="sp-mo" style={{ fontWeight: on ? 700 : 500, color: on ? "#16143a" : "#54567a" }}>{monthShort(m)}</span>
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {current && spent.length > 0 && (
            <section className="glass sp-card" aria-label="Category details">
              <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
                <h2 className="sp-h2" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span aria-hidden="true" style={{ width: 12, height: 12, borderRadius: 4, background: current.color }} />{current.label}<Info k="Category details" />
                </h2>
                <div style={{ fontSize: 14, color: "#54567a" }}><b style={{ color: "#16143a" }}>{usd0(current.sum)}</b> · {current.items.length} payments · {pctTxt(current.pct)} of spending</div>
              </div>
              <div className="sp-two" style={{ marginTop: 12 }}>
                <div>
                  <div className="sp-k">Top places</div>
                  {current.places.slice(0, 7).map(([p, s]) => (
                    <div key={p} style={{ padding: "6px 0" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 14 }}><span className="sp-ell">{p}</span><b>{usd0(s)}</b></div>
                      <div style={{ height: 6, borderRadius: 99, background: "rgba(22,20,58,.06)", marginTop: 5 }}><div style={{ height: "100%", width: Math.max(1.5, (s / current.places[0][1]) * 100) + "%", background: current.color, borderRadius: 99 }} /></div>
                    </div>
                  ))}
                  {current.places.length > 7 && <div style={{ fontSize: 13, color: "#54567a", marginTop: 6 }}>+ {current.places.length - 7} more places</div>}
                </div>
                <div>
                  <div className="sp-k">Biggest payments</div>
                  {current.items.slice(0, 6).map((t) => (
                    <div key={t.id} className="sp-tx">
                      <span style={{ color: "#54567a" }}>{day(t.date)}</span>
                      <span className="sp-ell">{t.payee || t.description}</span>
                      <span style={{ fontWeight: 600 }}>{usd(t.amount)}</span>
                    </div>
                  ))}
                  <Link href="/transactions" style={{ display: "inline-block", marginTop: 10, fontSize: 14, fontWeight: 600 }}>See every payment in Transactions →</Link>
                </div>
              </div>
            </section>
          )}

          <section id="sort" className="glass sp-card" aria-label="Payments not sorted yet" style={{ scrollMarginTop: 20 }}>
            <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
              <div aria-hidden="true" style={{ flex: "none", width: 30, height: 30, borderRadius: 10, background: "rgba(240,145,63,.18)", color: "#b25a17", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800 }}>!</div>
              <div style={{ minWidth: 0 }}>
                <h2 className="sp-h2">Sort your “Other” payments<Info k="Sort your Other payments" /></h2>
                <p className="sp-note" style={{ margin: "4px 0 0", fontSize: 14, lineHeight: 1.55, color: "#3c3e63" }}>
                  <b style={{ color: "#16143a" }}>Some payments can't be sorted automatically.</b> The bank statement doesn't always say what a payment was for, for example a Zelle to a person or a shop we haven't seen before. Those payments are kept under <b style={{ color: "#16143a" }}>Other</b> until you choose a category for them. Once you do, every page of your dashboard updates.
                </p>
              </div>
            </div>
            {other.length === 0 ? <div style={{ marginTop: 12, fontSize: 14, color: "#137a4b", fontWeight: 600 }}>✓ Nothing to sort right now.</div> : other.map((t) => (
              <div key={t.id} className="sp-fix">
                <span style={{ color: "#54567a" }}>{day(t.date)}</span>
                <span style={{ minWidth: 0, overflowWrap: "anywhere", fontWeight: 600 }} title={t.description}>{cleanName(t.description)}</span>
                <span style={{ fontWeight: 600 }}>{usd(t.amount)}</span>
                <select className="sp-sel" aria-label={"Category for " + cleanName(t.description)} disabled={!!saving[t.id]} defaultValue="" onChange={(e) => e.target.value && sort(t, e.target.value)}>
                  <option value="" disabled>{saving[t.id] ? "Saving…" : "Choose a category"}</option>
                  {PICK.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </div>
            ))}
          </section>
        </>)}
      </main>
    </div>
  );
}

const CSS = `
.sb{flex:1 1 232px;max-width:248px;min-width:220px;align-self:flex-start}
.sp a{color:#5248dd}.sp a:hover{color:#3b32b8}
.sp-card{padding:18px 20px;border-radius:20px;background:rgba(255,255,255,.66);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);border:1px solid rgba(255,255,255,.9);box-shadow:0 10px 30px -20px rgba(74,64,210,.4);min-width:0;box-sizing:border-box}
.sp-h2{margin:0;font-size:18px;font-weight:700}
.sp-sub{font-size:13px;color:#54567a;margin-top:2px}
.sp-k{font-size:12px;font-weight:700;color:#54567a;text-transform:uppercase;letter-spacing:.05em;margin-bottom:4px}
.sp-ell{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.sp-tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}
.sp-two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:18px}
.sp-ring{display:flex;align-items:center;gap:18px;margin-top:12px}
.sp-legend{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.sp-leg{display:flex;align-items:center;gap:10px;width:100%;font:inherit;font-size:14px;color:#16143a;background:none;border:0;border-radius:10px;padding:7px 8px;cursor:pointer;text-align:left}
.sp-leg:hover,.sp-leg[aria-pressed="true"]{background:rgba(110,100,242,.09)}
.sp-bars{display:flex;align-items:stretch;gap:6px;flex:1;min-height:240px;margin-top:14px}
.sp-col{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:6px;background:none;border:0;padding:0;font:inherit;cursor:pointer;border-radius:10px}
.sp-col:hover .sp-stack{filter:brightness(1.07)}
.sp-stack{display:flex;flex-direction:column-reverse;width:min(34px,80%);border-radius:8px;overflow:hidden;outline-offset:2px}
.sp-stack span{display:block;width:100%;flex:none;transition:opacity .2s}
.sp-val{font-size:11px;font-weight:700;color:#16143a;white-space:nowrap}
.sp-mo{font-size:12px}
.sp-note{text-align:justify}
.sp-seg{display:inline-flex;background:rgba(22,20,58,.06);border-radius:12px;padding:3px}
.sp-seg button{font:inherit;font-size:13px;font-weight:600;border:0;background:none;color:#54567a;padding:7px 12px;border-radius:9px;cursor:pointer}
.sp-seg button[aria-pressed="true"]{background:linear-gradient(170deg,#6e64f2,#5248dd 55%,#4a40d2);color:#fff;box-shadow:0 6px 14px -8px rgba(74,64,210,.8)}
.sp-sel{font:inherit;font-size:14px;padding:8px 10px;border-radius:10px;border:1px solid rgba(22,20,58,.15);background:#fff;color:#16143a;max-width:100%}
.sp-tx{display:grid;grid-template-columns:56px minmax(0,1fr) auto;gap:10px;font-size:14px;padding:8px 0;border-bottom:1px solid rgba(22,20,58,.06)}
.sp-fix{display:grid;grid-template-columns:62px minmax(0,1fr) auto minmax(160px,220px);gap:10px;align-items:center;font-size:14px;padding:10px 0;border-top:1px solid rgba(22,20,58,.07);margin-top:8px}
@media (max-width:1100px){.sp-tiles{grid-template-columns:repeat(2,minmax(0,1fr))}.sp-two{grid-template-columns:1fr}}
@media (max-width:760px){.sb{max-width:none}.mri-page{padding:14px!important;gap:16px!important}.sp-h1{font-size:28px!important}.sp-ring{flex-direction:column}.sp-bars{min-height:200px;gap:3px}.sp-val{font-size:9px}}
@media (max-width:620px){.sp-note{text-align:left}.sp-fix{grid-template-columns:52px minmax(0,1fr) auto}.sp-fix select{grid-column:1/-1}}
@media (max-width:760px){.sp-tiles{gap:10px}.sp-tiles .sp-card{padding:13px 14px!important}.sp-v{font-size:19px!important}}
`;
