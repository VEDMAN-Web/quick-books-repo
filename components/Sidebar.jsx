"use client";
// Left menu on computers; a top bar with a menu (burger) button on phones.
import { useEffect, useState } from "react";
import Link from "next/link";

const GROUPS = [
  { group: null, items: [["overview", "/", "Overview"]] },
  { group: "Money", items: [["pnl", "/profit-loss", "Profit & Loss"], ["tx", "/transactions", "Transactions"], ["sp", "/spending", "Spending analyzer"]] },
  { group: "Taxes & reports", items: [["tax", "/taxes", "Taxes"], ["rep", "/reports", "Reports & files"]] },
  { group: "Manage", items: [["up", "/upload", "Upload statements"], ["set", "/settings", "Settings"]] },
];

const ICONS = {
  "/": () => (<svg aria-hidden="true" width={"18"} height={"18"} viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"2"} strokeLinecap={"round"}><rect x={"3"} y={"3"} width={"7"} height={"9"} rx={"2"}></rect><rect x={"14"} y={"3"} width={"7"} height={"5"} rx={"2"}></rect><rect x={"14"} y={"12"} width={"7"} height={"9"} rx={"2"}></rect><rect x={"3"} y={"16"} width={"7"} height={"5"} rx={"2"}></rect></svg>),
  "/profit-loss": () => (<svg aria-hidden="true" width={"18"} height={"18"} viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"2"} strokeLinecap={"round"}><path d={"M4 19V5M4 19h16M8 15l4-4 3 3 5-6"}></path></svg>),
  "/transactions": () => (<svg aria-hidden="true" width={"18"} height={"18"} viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"2"} strokeLinecap={"round"}><path d={"M7 4h13M7 10h13M7 16h13M3 4h.01M3 10h.01M3 16h.01"}></path></svg>),
  "/spending": () => (<svg aria-hidden="true" width={"18"} height={"18"} viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"2"} strokeLinecap={"round"} strokeLinejoin={"round"}><path d={"M21 12A9 9 0 1 1 12 3v9z"}></path><path d={"M15 3.5A9 9 0 0 1 20.5 9H15z"}></path></svg>),
  "/taxes": () => (<svg aria-hidden="true" width={"18"} height={"18"} viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"2"} strokeLinecap={"round"}><rect x={"4"} y={"3"} width={"16"} height={"18"} rx={"2"}></rect><path d={"M8 7h8M8 11h8M8 15h5"}></path></svg>),
  "/reports": () => (<svg aria-hidden="true" width={"18"} height={"18"} viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"2"} strokeLinecap={"round"}><path d={"M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"}></path><path d={"M14 3v6h6"}></path></svg>),
  "/upload": () => (<svg aria-hidden="true" width={"18"} height={"18"} viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"2"} strokeLinecap={"round"} strokeLinejoin={"round"}><path d={"M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3"}></path></svg>),
  "/settings": () => (<svg aria-hidden="true" width={"18"} height={"18"} viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"2"} strokeLinecap={"round"}><circle cx={"12"} cy={"12"} r={"3"}></circle><path d={"M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"}></path></svg>),
  "/api/logout": () => (<svg aria-hidden="true" width={"18"} height={"18"} viewBox={"0 0 24 24"} fill={"none"} stroke={"currentColor"} strokeWidth={"2"} strokeLinecap={"round"}><path d={"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"}></path></svg>),
};

const ALL = GROUPS.flatMap((g) => g.items);

function Links({ active, onPick }) {
  return GROUPS.map((g) => (
    <div key={g.group || "top"} className="mn-grp">
      {g.group && <div className="sbgrp">{g.group}</div>}
      {g.items.map(([k, href, label]) => (
        <Link key={k} prefetch href={href} className="mn-link" aria-current={k === active ? "page" : undefined} onClick={onPick}>
          {ICONS[href]()}{label}
        </Link>
      ))}
    </div>
  ));
}

function Brand() {
  return (
    <div className="mn-brand">
      <div className="mn-logo">MR</div>
      <div style={{ display: "flex", flexDirection: "column", lineHeight: 1.15 }}>
        <span style={{ fontWeight: 700, fontSize: 15 }}>Mirandy Rose</span>
        <span style={{ fontSize: 12, color: "#54567a" }}>Insights</span>
      </div>
    </div>
  );
}

export default function Sidebar({ active = "overview" }) {
  const [open, setOpen] = useState(false);
  const here = ALL.find(([k]) => k === active);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open]);

  return (
    <>
      <style>{CSS}</style>

      {/* Computers: the full left menu. */}
      <aside className="sbx">
        <Brand />
        <nav className="sbnav" aria-label="Main"><Links active={active} /></nav>
        <a href="/api/logout" className="mn-link sbout">{ICONS["/api/logout"]()}Sign out</a>
      </aside>

      <div className="mn-spacer" aria-hidden="true" />
      {/* Phones: a top bar with the page name and a menu button. */}
      <header className="mn-top">
        <div className="mn-logo">MR</div>
        <span className="mn-here">{here ? here[2] : "Mirandy Rose"}</span>
        <button type="button" className="mn-burger" aria-label="Open menu" aria-expanded={open} aria-controls="mn-drawer" onClick={() => setOpen(true)}>
          <span /><span /><span />
        </button>
      </header>
      <div className={"mn-shade" + (open ? " on" : "")} onClick={() => setOpen(false)} aria-hidden="true" />
      <div id="mn-drawer" className={"mn-drawer" + (open ? " on" : "")} role="dialog" aria-modal="true" aria-label="Menu" aria-hidden={!open} inert={!open}>
        <div className="mn-drawer-head">
          <Brand />
          <button type="button" className="mn-close" aria-label="Close menu" onClick={() => setOpen(false)}>✕</button>
        </div>
        <nav aria-label="Site menu" className="mn-drawer-nav"><Links active={active} onPick={() => setOpen(false)} /></nav>
        <a href="/api/logout" className="mn-link mn-out">{ICONS["/api/logout"]()}Sign out</a>
      </div>
    </>
  );
}

const CSS = `
body{margin:0}
.j,p,[style*="line-height:1.5"]{text-align:justify;text-justify:inter-word;hyphens:auto;-webkit-hyphens:auto;text-wrap:pretty}
.sbx{font-family:'Schibsted Grotesk',Arial,sans-serif;color:#16143a;width:100%;box-sizing:border-box;background:rgba(255,255,255,.62);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border:1px solid rgba(255,255,255,.85);box-shadow:0 10px 30px -18px rgba(74,64,210,.35);border-radius:20px;padding:20px 14px;display:flex;flex-direction:column;gap:22px}
.sb{position:sticky;top:24px;align-self:flex-start}
.sbx{height:calc(100vh / var(--z,1) - 48px);overflow-y:auto}
.sbnav{display:flex;flex-direction:column;gap:4px}
.sbgrp{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#8a8cab;padding:14px 12px 4px}
.mn-grp{display:flex;flex-direction:column;gap:4px}
.mn-brand{display:flex;align-items:center;gap:10px;padding:0 6px}
.mn-logo{width:38px;height:38px;flex:none;border-radius:12px;background:linear-gradient(160deg,#6e64f2,#4a40d2);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:15px;box-shadow:inset 0 1px 0 rgba(255,255,255,.4)}
.mn-link{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:12px;text-decoration:none;font-size:14px;font-weight:500;color:#54567a;transition:background .2s,color .2s}
.mn-link:hover{background:rgba(110,100,242,.08);color:#16143a}
.mn-link[aria-current="page"]{font-weight:600;color:#fff;background:linear-gradient(170deg,#6e64f2,#5248dd 55%,#4a40d2);box-shadow:inset 0 1px 0 rgba(255,255,255,.45),0 8px 18px -10px rgba(74,64,210,.7)}
.sbout{margin-top:auto}
.mn-top,.mn-spacer,.mn-shade,.mn-drawer{display:none}
.mn-top,.mn-drawer{-webkit-tap-highlight-color:transparent}
@media (max-width:760px){
  .sbx{display:none}
  .sb{position:relative;z-index:40}
  .mn-spacer{display:block;height:50px}
  .mn-top{display:flex;align-items:center;gap:10px;position:fixed;top:0;left:0;right:0;z-index:50;height:60px;padding:0 14px;box-sizing:border-box;font-family:'Schibsted Grotesk',Arial,sans-serif;color:#16143a;background:rgba(248,247,255,.82);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border-bottom:1px solid rgba(22,20,58,.07)}
  .mn-top .mn-logo{width:34px;height:34px;border-radius:11px;font-size:13px}
  .mn-here{flex:1;min-width:0;font-weight:700;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .mn-burger{width:44px;height:44px;flex:none;border:1px solid rgba(22,20,58,.1);border-radius:12px;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;cursor:pointer;padding:0}
  .mn-burger span{display:block;width:18px;height:2px;border-radius:2px;background:#16143a}
  .mn-shade{display:block;position:fixed;inset:0;z-index:60;background:rgba(22,20,58,.38);opacity:0;pointer-events:none;transition:opacity .2s}
  .mn-shade.on{opacity:1;pointer-events:auto}
  .mn-drawer{display:flex;flex-direction:column;gap:14px;position:fixed;top:0;bottom:0;right:0;z-index:70;width:min(300px,84vw);box-sizing:border-box;padding:16px 14px;overflow-y:auto;font-family:'Schibsted Grotesk',Arial,sans-serif;color:#16143a;background:#fbfaff;box-shadow:-20px 0 40px -20px rgba(22,20,58,.4);transform:translateX(105%);transition:transform .22s ease-out}
  .mn-drawer.on{transform:none}
  .mn-drawer-head{display:flex;align-items:center;justify-content:space-between;gap:10px}
  .mn-close{width:40px;height:40px;border:0;border-radius:12px;background:rgba(22,20,58,.06);font-size:16px;color:#16143a;cursor:pointer}
  .mn-drawer-nav{display:flex;flex-direction:column;gap:4px}
  .mn-drawer .mn-link{font-size:15px;padding:12px}
  .mn-out{margin-top:auto}
}
@media print{.mn-top,.mn-spacer,.mn-shade,.mn-drawer{display:none!important}}
@media (prefers-reduced-motion:reduce){.mn-drawer,.mn-shade{transition:none}}
`;
