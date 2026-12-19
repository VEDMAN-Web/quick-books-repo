"use client";
import { useCallback, useEffect, useLayoutEffect, useState } from "react";

// First-visit guided tour: highlights one part of the screen at a time.
const KEY = "mri_tour_v2";
// Until this time (20 Dec 2026, 00:16 India time) the tour shows on every visit and after every sign-in,
// once per browser session. After it, it shows only the first time, as before.
const ALWAYS_UNTIL = Date.parse("2026-12-19T18:46:00Z");
const SESSION_KEY = "mri_tour_session";
// The first of these that is on screen (on phones the menu sits behind the ☰ button).
const visible = (sel) => Array.from(document.querySelectorAll(sel)).find((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.right > 0; });
const viewBy = () => Array.from(document.querySelectorAll("section")).find((s) => s.textContent.trim().startsWith("View by"));
const STEPS = [
  { find: () => document.querySelector("h1 .mri-info"), title: "Welcome to your dashboard", text: "This is your business at a glance. Whenever you see an (i), tap it for a plain-English explanation." },
  { find: () => document.querySelector('[aria-label="Key numbers"]'), title: "Your key numbers", text: "Sales, profit, how much you keep from every $100, and cash in the bank. Tap any card to see it month by month." },
  { find: viewBy, title: "Pick the time period", text: "Switch between the whole year, one month or day by day, and use the arrows to move between months." },
  { find: () => visible('nav[aria-label="Main"], .mn-burger'), title: "Everything else lives here", text: "Profit & Loss, every transaction, your taxes and monthly reports. Each page has its own (i) help. On a phone, tap ☰ to open the menu." },
  { find: () => visible('.sbx a[href="/upload"], .mn-burger'), title: "Each month: drop your statements", text: "Download your Bank of America and Whatnot statements, then drag them into Upload statements. Everything updates on its own. On a phone, it's in the ☰ menu." },
];

export function startTour() { try { localStorage.removeItem(KEY); } catch {} window.dispatchEvent(new Event("mri-tour")); }

export default function Tour() {
  const [i, setI] = useState(-1);
  const [box, setBox] = useState(null);

  useEffect(() => {
    let seen = true;
    try {
      seen = localStorage.getItem(KEY) === "done";
      if (Date.now() < ALWAYS_UNTIL && sessionStorage.getItem(SESSION_KEY) !== "done") seen = false;
    } catch {}
    const go = () => setTimeout(() => setI(0), 900);
    if (!seen || new URLSearchParams(location.search).get("tour") === "1") go();
    const again = () => setI(0);
    window.addEventListener("mri-tour", again);
    return () => window.removeEventListener("mri-tour", again);
  }, []);

  const measure = useCallback(() => {
    if (i < 0) return;
    const el = STEPS[i].find();
    if (!el) { setBox(null); return; }
    const z = parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
    const r = el.getBoundingClientRect();
    // Positions below are inside the zoomed page, so convert screen pixels back.
    setBox({ x: r.left / z, y: r.top / z, w: r.width / z, h: r.height / z, vw: window.innerWidth / z, vh: window.innerHeight / z });
  }, [i]);

  useLayoutEffect(() => {
    if (i < 0) return;
    const el = STEPS[i].find();
    if (el) el.scrollIntoView({ block: "center", inline: "center", behavior: "smooth" });
    measure();
    const t = setInterval(measure, 120);
    window.addEventListener("resize", measure);
    return () => { clearInterval(t); window.removeEventListener("resize", measure); };
  }, [i, measure]);

  const finish = useCallback(() => { try { localStorage.setItem(KEY, "done"); sessionStorage.setItem(SESSION_KEY, "done"); } catch {} setI(-1); setBox(null); }, []);
  const next = useCallback(() => (i >= STEPS.length - 1 ? finish() : setI(i + 1)), [i, finish]);
  const back = useCallback(() => setI(Math.max(0, i - 1)), [i]);

  useEffect(() => {
    if (i < 0) return;
    const k = (e) => { if (e.key === "Escape") finish(); if (e.key === "ArrowRight" || e.key === "Enter") next(); if (e.key === "ArrowLeft") back(); };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [i, next, back, finish]);

  if (i < 0) return null;
  const s = STEPS[i], pad = 8;
  const hole = box ? { left: box.x - pad, top: box.y - pad, width: box.w + pad * 2, height: box.h + pad * 2 } : null;
  const bw = Math.min(330, (box?.vw || 400) - 24);
  let bubble = { left: 12, top: 12 };
  if (box) {
    const below = box.y + box.h + pad + 14, roomBelow = box.vh - below;
    const top = roomBelow > 190 ? below : Math.max(12, box.y - pad - 14 - 190);
    const left = Math.min(Math.max(12, box.x), box.vw - bw - 12);
    bubble = { left, top: Math.min(top, box.vh - 200) };
  }
  return (
    <div role="dialog" aria-modal="true" aria-label={s.title} style={{ position: "fixed", inset: 0, zIndex: 100, fontFamily: "'Schibsted Grotesk',Arial,sans-serif" }}>
      <div onClick={finish} style={{ position: "absolute", inset: 0, background: hole ? "transparent" : "rgba(20,16,60,.5)" }} />
      {hole && <div style={{ position: "absolute", ...hole, borderRadius: 16, boxShadow: "0 0 0 9999px rgba(20,16,60,.52), 0 0 0 3px rgba(255,255,255,.9), 0 0 30px 6px rgba(110,100,242,.55)", transition: "all .35s cubic-bezier(.2,.75,.2,1)", pointerEvents: "none" }} />}
      <div key={i} style={{ position: "absolute", ...bubble, width: bw, boxSizing: "border-box", padding: "18px 18px 14px", borderRadius: 18, background: "rgba(255,255,255,.9)", backdropFilter: "blur(18px)", WebkitBackdropFilter: "blur(18px)", border: "1px solid rgba(255,255,255,.95)", boxShadow: "0 24px 60px -24px rgba(40,30,120,.6)", color: "#16143a", animation: "mriPop .25s ease-out both", transition: "top .35s,left .35s" }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: "#5248dd", letterSpacing: ".06em", textTransform: "uppercase" }}>Step {i + 1} of {STEPS.length}</div>
        <div style={{ fontSize: 17, fontWeight: 700, margin: "6px 0 6px" }}>{s.title}</div>
        <div style={{ fontSize: 14, lineHeight: 1.5, color: "#3c3e63" }}>{s.text}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 14 }}>
          <div style={{ display: "flex", gap: 5, flex: 1 }}>{STEPS.map((_, j) => <span key={j} style={{ width: j === i ? 18 : 6, height: 6, borderRadius: 6, background: j <= i ? "#5248dd" : "rgba(82,72,221,.2)", transition: "width .3s" }} />)}</div>
          <button type="button" onClick={finish} style={{ border: "none", background: "transparent", color: "#54567a", fontSize: 13, fontWeight: 600, cursor: "pointer", padding: "8px 6px" }}>Skip</button>
          {i > 0 && <button type="button" onClick={back} style={{ border: "1px solid rgba(82,72,221,.25)", background: "#fff", color: "#5248dd", fontSize: 13, fontWeight: 600, cursor: "pointer", padding: "8px 12px", borderRadius: 10 }}>Back</button>}
          <button type="button" onClick={next} autoFocus style={{ border: "none", background: "linear-gradient(170deg,#6e64f2,#5248dd 55%,#4a40d2)", color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer", padding: "8px 14px", borderRadius: 10, boxShadow: "0 8px 18px -10px rgba(74,64,210,.9)" }}>{i === STEPS.length - 1 ? "Got it ✓" : "Next →"}</button>
        </div>
      </div>
    </div>
  );
}
