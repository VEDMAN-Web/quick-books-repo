import { checkPassword, hashPassword } from "@/lib/password";
import { getPasswordHash, setPasswordHash } from "@/lib/store";

// Only reached by signed-in users: the proxy blocks everyone else.
// At most 5 wrong current passwords per IP address every 15 minutes.
const tries = new Map();
const WINDOW = 15 * 60 * 1000;

export async function POST(request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const now = Date.now();
  const t = tries.get(ip);
  if (t && t.until > now && t.count >= 5) return Response.json({ ok: false, message: "Too many tries. Please wait 15 minutes." }, { status: 429 });
  const { current, next } = await request.json().catch(() => ({}));
  if (!checkPassword(String(current || ""), getPasswordHash())) {
    const cur = t && t.until > now ? t : { count: 0, until: now + WINDOW };
    cur.count += 1; tries.set(ip, cur);
    return Response.json({ ok: false, message: "Your current password is not right." }, { status: 400 });
  }
  tries.delete(ip);
  const pw = String(next || "");
  if (pw.length < 10) return Response.json({ ok: false, message: "The new password needs at least 10 characters." }, { status: 400 });
  if (pw === String(current)) return Response.json({ ok: false, message: "The new password must be different." }, { status: 400 });
  setPasswordHash(hashPassword(pw));
  return Response.json({ ok: true, message: "Password changed. Use the new one next time you sign in." });
}
