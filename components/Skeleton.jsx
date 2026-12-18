"use client";
// Soft placeholder shown for the moment the numbers are loading.
export default function Skeleton() {
  const box = (h, extra = {}) => ({ height: h, borderRadius: 18, background: "linear-gradient(100deg,rgba(255,255,255,.55) 40%,rgba(255,255,255,.95) 50%,rgba(255,255,255,.55) 60%)", backgroundSize: "200% 100%", animation: "mriShimmer 1.2s linear infinite", border: "1px solid rgba(255,255,255,.9)", ...extra });
  return (
    <div style={{ minHeight: "100vh", display: "flex", gap: 24, padding: 24, boxSizing: "border-box", background: "radial-gradient(900px 520px at 8% -6%,#ece8ff 0%,transparent 60%),radial-gradient(800px 520px at 100% 0%,#ffe9f1 0%,transparent 58%),#f8f7ff" }}>
      <style>{"@keyframes mriShimmer{to{background-position:-200% 0}}@media (max-width:760px){.mri-sk-side{display:none}}@media (prefers-reduced-motion:reduce){*{animation:none!important}}"}</style>
      <div className="mri-sk-side" style={box("calc(100vh / var(--z,1) - 48px)", { flex: "0 0 232px" })} />
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={box(70, { width: "50%" })} />
        <div style={box(60)} />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 16 }}>{[0, 1, 2, 3].map((i) => <div key={i} style={box(130)} />)}</div>
        <div style={box(320)} />
      </div>
    </div>
  );
}
