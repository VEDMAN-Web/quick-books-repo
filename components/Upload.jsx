"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Sidebar from "./Sidebar";
import Info from "./Info";
import { parseCsv } from "../lib/csv";
import { cleanName } from "../lib/names";
import { clearData, getTxText } from "./dataCache";

const CATS = ["Card purchases", "Whatnot payout", "Contract labor (shipping)", "Shipping & supplies", "Grading fees", "Software", "Storage rent", "Meals", "Car & fuel", "Other income", "Personal / owner draw", "Owner contribution"];
const usd = (n) => (n < 0 ? "-$" : "$") + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const glass = { background: "rgba(255,255,255,.62)", backdropFilter: "blur(18px)", WebkitBackdropFilter: "blur(18px)", border: "1px solid rgba(255,255,255,.9)", borderRadius: 20, boxShadow: "0 10px 30px -20px rgba(74,64,210,.4)" };

export default function Upload() {
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState([]);
  const [review, setReview] = useState([]);
  const [uploads, setUploads] = useState([]);
  const [last, setLast] = useState(null);
  const [note, setNote] = useState("");
  const input = useRef(null);

  const load = useCallback(async () => {
    try {
      const [txt, info] = await Promise.all([getTxText(), fetch("/api/upload").then((r) => r.json())]);
      setReview(parseCsv(txt).filter((t) => t.category === "Needs review").map((t) => ({ ...t, amount: Number(t.amount) })));
      setUploads(info.uploads || []); setLast(info.lastChange);
    } catch { /* the page still works without the lists */ }
  }, []);
  useEffect(() => { load(); }, [load]);

  const send = async (files) => {
    const list = Array.from(files || []).filter((f) => /\.(pdf|csv)$/i.test(f.name));
    if (!list.length) { setResults([{ ok: false, name: "", message: "Please drop PDF or CSV statements." }]); return; }
    setBusy(true); setResults([]); setNote("");
    const fd = new FormData(); list.forEach((f) => fd.append("files", f));
    try {
      const r = await fetch("/api/upload", { method: "POST", body: fd });
      const j = await r.json();
      setResults(j.results || []);
    } catch { setResults([{ ok: false, name: "", message: "The upload didn't go through. Please try again." }]); }
    clearData(); await load(); setBusy(false);
  };

  const undo = async () => {
    setBusy(true);
    const j = await fetch("/api/undo", { method: "POST" }).then((r) => r.json()).catch(() => ({ message: "Undo failed." }));
    setNote(j.message); setResults([]); clearData(); await load(); setBusy(false);
  };

  const setCat = async (id, category) => {
    setReview((rv) => rv.map((t) => (t.id === id ? { ...t, saving: true } : t)));
    const r = await fetch("/api/transactions", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, category }) }).then((x) => x.json()).catch(() => ({ ok: false }));
    if (r.ok) { clearData(); setReview((rv) => rv.map((t) => (t.id === id ? { ...t, done: category, saving: false } : t))); setTimeout(load, 900); }
    else setReview((rv) => rv.map((t) => (t.id === id ? { ...t, saving: false } : t)));
  };

  return (
    <div className="mri-page" style={{ minHeight: "100vh", fontFamily: "'Schibsted Grotesk',Arial,sans-serif", color: "#16143a", background: "radial-gradient(900px 520px at 8% -6%,#ece8ff 0%,transparent 60%),radial-gradient(800px 520px at 100% 0%,#ffe9f1 0%,transparent 58%),radial-gradient(900px 600px at 70% 100%,#fff1e4 0%,transparent 60%),#f8f7ff", display: "flex", flexWrap: "wrap", gap: 24, padding: 24, boxSizing: "border-box" }}>
      <style>{".sb{flex:1 1 232px;max-width:248px;min-width:220px;align-self:flex-start;animation:up .6s cubic-bezier(.2,.75,.2,1) both}@keyframes up{from{opacity:0;transform:translateY(14px)}}.up-rise{animation:up .6s cubic-bezier(.2,.75,.2,1) both}@keyframes spin{to{transform:rotate(360deg)}}@media (max-width:760px){.sb{max-width:none}}.dz:focus-visible{outline:3px solid rgba(82,72,221,.5)}"}</style>
      <div className="sb"><Sidebar active="up" /></div>
      <main style={{ flex: "999 1 600px", minWidth: 0, display: "flex", flexDirection: "column", gap: 20 }}>
        <header className="up-rise">
          <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: ".06em", color: "#5248dd", textTransform: "uppercase" }}>Mirandy Rose Enterprises LLC</div>
          <h1 style={{ margin: "4px 0 0", fontSize: 34, fontWeight: 700, letterSpacing: "-.02em" }}>Upload statements<Info k="Upload statements" size={18} /></h1>
        </header>

        <section className="up-rise" style={{ ...glass, padding: 20, animationDelay: ".05s" }}>
          <div role="button" tabIndex={0} className="dz" aria-label="Drop statements here or press to choose files"
            onClick={() => !busy && input.current?.click()} onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && !busy) { e.preventDefault(); input.current?.click(); } }}
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); if (!busy) send(e.dataTransfer.files); }}
            style={{ cursor: busy ? "wait" : "pointer", borderRadius: 16, border: `2px dashed ${drag ? "#5248dd" : "rgba(82,72,221,.35)"}`, background: drag ? "rgba(110,100,242,.12)" : "rgba(255,255,255,.5)", padding: "42px 20px", textAlign: "center", transition: "all .25s", transform: drag ? "scale(1.01)" : "none" }}>
            <div style={{ width: 58, height: 58, margin: "0 auto 14px", borderRadius: 18, display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(160deg,#6e64f2,#4a40d2)", color: "#fff", boxShadow: "0 14px 30px -14px rgba(74,64,210,.9)", animation: busy ? "spin 1.2s linear infinite" : "none" }}>
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={busy ? "M12 3a9 9 0 109 9" : "M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3"} /></svg>
            </div>
            <div style={{ fontSize: 18, fontWeight: 700 }}>{busy ? "Reading your statements…" : "Drop your statements here"}</div>
            <div style={{ fontSize: 14, color: "#54567a", marginTop: 6 }}>{busy ? "This takes a few seconds." : "or click to choose files · Bank of America (PDF or CSV) and Whatnot (PDF)"}</div>
            <input ref={input} type="file" accept=".pdf,.csv" multiple hidden onChange={(e) => { send(e.target.files); e.target.value = ""; }} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 12, marginTop: 16 }}>
            {[["1", "Download", "Your monthly statement PDFs from Bank of America and Whatnot."], ["2", "Drop them here", "One or many at once. We check every total against the statement."], ["3", "Done", "Every page updates. Anything we can't sort shows up below."]].map(([n, t, d]) => (
              <div key={n} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                <span style={{ flex: "none", width: 24, height: 24, borderRadius: 8, background: "rgba(110,100,242,.14)", color: "#4a40d2", fontWeight: 700, fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center" }}>{n}</span>
                <span style={{ fontSize: 13, color: "#54567a", lineHeight: 1.45 }}><b style={{ color: "#16143a" }}>{t}.</b> {d}</span>
              </div>
            ))}
          </div>
        </section>

        {(results.length > 0 || note) && (
          <section aria-live="polite" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {note && <div className="up-rise" style={{ ...glass, padding: "14px 16px", fontSize: 14 }}>{note}</div>}
            {results.map((r, j) => (
              <div key={j} className="up-rise" style={{ ...glass, padding: "14px 16px", display: "flex", gap: 12, alignItems: "flex-start", animationDelay: j * 0.06 + "s", borderColor: r.ok ? "rgba(31,170,107,.35)" : "rgba(225,60,90,.35)" }}>
                <span style={{ flex: "none", width: 28, height: 28, borderRadius: 9, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 800, background: r.ok ? "#1faa6b" : "#e13c5a" }}>{r.ok ? "✓" : "!"}</span>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{r.ok ? r.title : r.name || "Upload"}</div>
                  <div style={{ fontSize: 14, color: "#3c3e63", lineHeight: 1.5, marginTop: 2 }}>{r.message}</div>
                </div>
              </div>
            ))}
          </section>
        )}

        {review.length > 0 && (
          <section className="up-rise" style={{ ...glass, padding: 20, animationDelay: ".1s" }}>
            <h2 style={{ margin: 0, fontSize: 18 }}>Needs a category<Info k="Needs a category" /> <span style={{ fontSize: 13, fontWeight: 600, color: "#b4233c", background: "rgba(225,60,90,.1)", borderRadius: 99, padding: "3px 9px", marginLeft: 6 }}>{review.filter((t) => !t.done).length}</span></h2>
            <div style={{ display: "flex", flexDirection: "column", marginTop: 10 }}>
              {review.map((t) => (
                <div key={t.id} className="up-row" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, padding: "12px 4px", borderBottom: "1px solid rgba(22,20,58,.06)", opacity: t.done ? 0.55 : 1, transition: "opacity .3s" }}>
                  <span style={{ width: 92, flex: "none", fontSize: 13, color: "#54567a" }}>{new Date(t.date + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
                  <span style={{ flex: "1 1 220px", minWidth: 0, fontSize: 14, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={t.description}>{cleanName(t.description)}</span>
                  <span style={{ width: 96, textAlign: "right", fontWeight: 700, color: t.amount > 0 ? "#137a4b" : "#16143a" }}>{usd(t.amount)}</span>
                  {t.done ? <span style={{ fontSize: 13, fontWeight: 600, color: "#137a4b" }}>✓ {t.done}</span> : (
                    <select aria-label={"Category for " + cleanName(t.description)} disabled={t.saving} defaultValue="" onChange={(e) => e.target.value && setCat(t.id, e.target.value)}
                      style={{ fontFamily: "inherit", fontSize: 14, padding: "8px 10px", borderRadius: 10, border: "1px solid rgba(82,72,221,.3)", background: "#fff", color: "#16143a" }}>
                      <option value="" disabled>Choose a category…</option>
                      {CATS.map((c) => <option key={c} value={c}>{c === "Personal / owner draw" ? "Personal (not a business cost)" : c}</option>)}
                    </select>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="up-rise" style={{ ...glass, padding: 20, animationDelay: ".15s" }}>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
            <h2 style={{ margin: 0, fontSize: 18 }}>Recent uploads<Info k="Recent uploads" /></h2>
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" onClick={() => { location.href = "/?tour=1"; }} style={{ fontFamily: "inherit", fontSize: 13, fontWeight: 600, padding: "8px 12px", borderRadius: 10, border: "1px solid rgba(82,72,221,.25)", background: "#fff", color: "#5248dd", cursor: "pointer" }}>Take the tour again</button>
              {last && <button type="button" disabled={busy} onClick={undo} title={"Undo: " + last} style={{ fontFamily: "inherit", fontSize: 13, fontWeight: 600, padding: "8px 12px", borderRadius: 10, border: "none", background: "rgba(225,60,90,.1)", color: "#b4233c", cursor: "pointer" }}>Undo last change</button>}
            </div>
          </div>
          {last && <div style={{ fontSize: 13, color: "#54567a", marginTop: 6 }}>Last change: {last}</div>}
          <div style={{ display: "flex", flexDirection: "column", marginTop: 10 }}>
            {uploads.length ? uploads.map((u) => (
              <div key={u} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 4px", borderBottom: "1px solid rgba(22,20,58,.06)", fontSize: 14 }}>
                <span style={{ flex: "none", fontSize: 11, fontWeight: 700, color: /\.pdf$/i.test(u) ? "#b4233c" : "#4a40d2", background: /\.pdf$/i.test(u) ? "rgba(225,60,90,.1)" : "rgba(110,100,242,.12)", borderRadius: 8, padding: "4px 7px" }}>{/\.pdf$/i.test(u) ? "PDF" : "CSV"}</span>
                <span style={{ color: "#54567a", width: 92, flex: "none", fontSize: 13 }}>{u.slice(0, 10)}</span>
                <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{u.slice(11)}</span>
              </div>
            )) : <div style={{ fontSize: 14, color: "#54567a", padding: "8px 4px" }}>No statements uploaded here yet. Your earlier statements were added by SparkBeta.</div>}
          </div>
        </section>
      </main>
    </div>
  );
}
