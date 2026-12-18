"use client";
import { useEffect, useState } from "react";
import Sidebar from "./Sidebar";
import Info from "./Info";

const TABS = [["profile", "Profile"], ["security", "Password"]];

export default function Settings() {
  const [tab, setTab] = useState("profile");
  const [p, setP] = useState(null);
  const [zones, setZones] = useState([]);
  const [signIn, setSignIn] = useState("");
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [pw, setPw] = useState({ current: "", next: "", again: "" });

  useEffect(() => {
    fetch("/api/settings").then((r) => r.json()).then((j) => { setP(j.profile); setZones(j.timeZones || []); setSignIn(j.signInEmail || ""); })
      .catch(() => setMsg({ ok: false, text: "Could not load your settings. Please refresh the page." }));
  }, []);

  const saveProfile = async (e) => {
    e.preventDefault(); setBusy(true); setMsg(null);
    const r = await fetch("/api/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p) }).then((x) => x.json()).catch(() => null);
    setBusy(false);
    if (r && r.ok) { setP(r.profile); setMsg({ ok: true, text: "Your profile is saved." }); } else setMsg({ ok: false, text: (r && r.message) || "Could not save. Please try again." });
  };

  const changePw = async (e) => {
    e.preventDefault(); setMsg(null);
    if (pw.next !== pw.again) { setMsg({ ok: false, text: "The two new passwords don't match." }); return; }
    setBusy(true);
    const r = await fetch("/api/password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ current: pw.current, next: pw.next }) }).then((x) => x.json()).catch(() => null);
    setBusy(false);
    setMsg({ ok: !!(r && r.ok), text: (r && r.message) || "Could not change the password. Please try again." });
    if (r && r.ok) setPw({ current: "", next: "", again: "" });
  };

  const initials = (p?.name || "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "?";

  return (
    <div className="mri-page st" style={{ minHeight: "100vh", fontFamily: "'Schibsted Grotesk',Arial,sans-serif", color: "#16143a", background: "radial-gradient(900px 520px at 8% -6%,#ece8ff 0%,transparent 60%),radial-gradient(800px 520px at 100% 0%,#ffe9f1 0%,transparent 58%),#f8f7ff", display: "flex", flexWrap: "wrap", gap: 24, padding: 24, boxSizing: "border-box" }}>
      <style>{CSS}</style>
      <div className="sb"><Sidebar active="set" /></div>
      <main style={{ flex: "999 1 600px", minWidth: 0, display: "flex", flexDirection: "column", gap: 18 }}>
        <header>
          <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: ".06em", color: "#5248dd", textTransform: "uppercase" }}>Account</div>
          <h1 className="st-h1" style={{ margin: "4px 0 0", fontSize: 34, fontWeight: 700, letterSpacing: "-.02em" }}>Settings<Info k="Settings" size={18} /></h1>
          <div style={{ fontSize: 15, color: "#54567a", marginTop: 4 }}>Your details and your password.</div>
        </header>

        <div className="st-wrap">
          <nav className="glass st-card st-tabs" aria-label="Settings sections">
            {TABS.map(([k, l]) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => { setTab(k); setMsg(null); }}>{l}</button>)}
          </nav>

          <section className="glass st-card" style={{ flex: 1, minWidth: 0 }}>
            {msg && <div role="status" className="st-msg" style={{ background: msg.ok ? "rgba(19,122,75,.1)" : "rgba(225,60,90,.1)", color: msg.ok ? "#137a4b" : "#b4233c" }}>{msg.text}</div>}

            {tab === "profile" && (!p ? <div style={{ color: "#54567a" }}>Loading…</div> : (
              <form onSubmit={saveProfile}>
                <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 18 }}>
                  <div aria-hidden="true" style={{ width: 52, height: 52, borderRadius: 16, background: "linear-gradient(160deg,#e0577a,#b8335a)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 18 }}>{initials}</div>
                  <div><h2 style={{ margin: 0, fontSize: 18 }}>Your profile<Info k="Your profile" /></h2><div style={{ fontSize: 13, color: "#54567a" }}>Used on your reports and for reminders from SparkBeta Tech.</div></div>
                </div>
                <div className="st-grid">
                  <label>Full name<input className="fld" value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} required maxLength={80} autoComplete="name" /></label>
                  <label>Contact email<input className="fld" type="email" value={p.email} onChange={(e) => setP({ ...p, email: e.target.value })} placeholder="you@example.com" maxLength={120} autoComplete="email" /></label>
                  <label>Phone<input className="fld" type="tel" value={p.phone} onChange={(e) => setP({ ...p, phone: e.target.value })} placeholder="+1 (951) 555-0100" maxLength={30} autoComplete="tel" /></label>
                  <label>Time zone<select className="fld" value={p.timeZone} onChange={(e) => setP({ ...p, timeZone: e.target.value })}>{zones.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
                </div>
                <button type="submit" className="st-btn" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
              </form>
            ))}

            {tab === "security" && (
              <form onSubmit={changePw}>
                <h2 style={{ margin: "0 0 4px", fontSize: 18 }}>Change your password<Info k="Change your password" /></h2>
                <div style={{ fontSize: 13, color: "#54567a", marginBottom: 16 }}>You sign in with <b style={{ color: "#16143a" }}>{signIn || "your email"}</b>. Pick a new password with at least 10 characters.</div>
                <div className="st-grid">
                  <label style={{ gridColumn: "1 / -1" }}>Current password<input className="fld" type="password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} required autoComplete="current-password" /></label>
                  <label>New password<input className="fld" type="password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} required minLength={10} autoComplete="new-password" /></label>
                  <label>New password again<input className="fld" type="password" value={pw.again} onChange={(e) => setPw({ ...pw, again: e.target.value })} required minLength={10} autoComplete="new-password" /></label>
                </div>
                <button type="submit" className="st-btn" disabled={busy}>{busy ? "Changing…" : "Change password"}</button>
              </form>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

const CSS = `
.sb{flex:1 1 232px;max-width:248px;min-width:220px;align-self:flex-start}
.st-card{padding:20px 22px;border-radius:20px;background:rgba(255,255,255,.66);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);border:1px solid rgba(255,255,255,.9);box-shadow:0 10px 30px -20px rgba(74,64,210,.4);box-sizing:border-box}
.st-wrap{display:flex;gap:18px;align-items:flex-start}
.st-tabs{display:flex;flex-direction:column;gap:4px;padding:10px;min-width:180px}
.st-tabs button{font:inherit;font-size:14px;text-align:left;border:0;background:none;color:#54567a;font-weight:500;padding:10px 12px;border-radius:12px;cursor:pointer}
.st-tabs button[aria-pressed="true"]{background:rgba(110,100,242,.12);color:#4a40d2;font-weight:700}
.st-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 16px}
.st-grid label{display:flex;flex-direction:column;gap:6px;font-size:13px;font-weight:600;color:#3c3e63;min-width:0}
.fld{font:inherit;font-size:14px;font-weight:400;padding:11px 12px;border-radius:12px;border:1px solid rgba(22,20,58,.14);background:#fff;color:#16143a;box-sizing:border-box;width:100%;transition:border-color .2s,box-shadow .2s}
.fld:focus{outline:0;border-color:#6e64f2;box-shadow:0 0 0 4px rgba(110,100,242,.15)}
.st-btn{margin-top:18px;font:inherit;font-size:14px;font-weight:700;color:#fff;border:0;border-radius:12px;padding:11px 18px;cursor:pointer;background:linear-gradient(170deg,#6e64f2,#5248dd 55%,#4a40d2);box-shadow:0 10px 20px -12px rgba(74,64,210,.9)}
.st-btn:disabled{opacity:.6;cursor:wait}
.st-msg{padding:10px 14px;border-radius:12px;font-size:14px;font-weight:600;margin-bottom:16px}
@media (max-width:760px){.sb{max-width:none}.mri-page{padding:14px!important;gap:16px!important}.st-h1{font-size:28px!important}.st-wrap{flex-direction:column;align-items:stretch}.st-tabs{flex-direction:row;min-width:0}.st-grid{grid-template-columns:1fr}}
`;
