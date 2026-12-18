"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { HELP } from "./help";

// Small (i) button. Hover or tap it to read a plain-English explanation.
export default function Info({ k, text, light = false, size = 16 }) {
  const msg = text || HELP[k];
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", esc); };
  }, [open]);
  if (!msg) return null;
  const show = () => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    // The page may be zoomed; fixed positions are in zoomed pixels.
    const z = parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
    const vw = window.innerWidth / z, vh = window.innerHeight / z, w = Math.min(260, vw - 24);
    const x = r.left / z, y = r.bottom / z;
    const left = Math.min(Math.max(12, x - 12), vw - w - 12);
    const below = y + 8, above = r.top / z - 8;
    setPos({ left, w, top: vh - below > 140 ? below : null, bottom: vh - below > 140 ? null : vh - above });
    setOpen(true);
  };
  return (
    <span ref={ref} className="mri-info" style={{ position: "relative", display: "inline-flex", verticalAlign: "middle", marginLeft: 6 }}
      onMouseEnter={show} onMouseLeave={() => setOpen(false)}>
      <span role="button" tabIndex={0} aria-label="What is this?" aria-expanded={open}
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); show(); }}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); open ? setOpen(false) : show(); } }}
        style={{ width: size, height: size, borderRadius: "50%", border: "none", padding: 0, cursor: "help", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: size * 0.62, fontWeight: 700, fontFamily: "Georgia,serif", fontStyle: "italic", userSelect: "none", lineHeight: 1, color: light ? "#fff" : "#5248dd", background: light ? "rgba(255,255,255,.25)" : "rgba(110,100,242,.13)", transition: "transform .2s,background .2s" }}>i</span>
      {open && pos && createPortal(
        <span role="tooltip" style={{ position: "fixed", left: pos.left, ...(pos.top != null ? { top: pos.top } : { bottom: pos.bottom }), zIndex: 120, width: pos.w, boxSizing: "border-box", fontFamily: "'Schibsted Grotesk',Arial,sans-serif", pointerEvents: "none", padding: "12px 14px", borderRadius: 14, background: "rgba(255,255,255,.86)", backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)", border: "1px solid rgba(255,255,255,.95)", boxShadow: "0 18px 40px -18px rgba(40,30,120,.45)", color: "#16143a", fontSize: 13, fontWeight: 400, lineHeight: 1.5, textAlign: "justify", hyphens: "auto", WebkitHyphens: "auto", textTransform: "none", letterSpacing: "normal", whiteSpace: "normal", fontStyle: "normal", animation: "mriPop .18s ease-out both" }}>
          {msg}
        </span>, document.body
      )}
    </span>
  );
}
