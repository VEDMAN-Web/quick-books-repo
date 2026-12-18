import { NextResponse } from "next/server";
import { checkPassword } from "@/lib/password";
import { getPasswordHash } from "@/lib/store";
import { COOKIE, createSession } from "@/lib/session";

// At most 5 failed tries per IP address every 15 minutes.
const tries = new Map();
const WINDOW = 15 * 60 * 1000;

export async function POST(request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const now = Date.now();
  const t = tries.get(ip);
  if (t && t.until > now && t.count >= 5) {
    return NextResponse.json({ error: "Too many tries. Please wait 15 minutes and try again." }, { status: 429 });
  }
  const { email, password, remember } = await request.json().catch(() => ({}));
  const okEmail = String(email || "").trim().toLowerCase() === String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const okPass = checkPassword(password, getPasswordHash());
  if (!okEmail || !okPass) {
    const cur = t && t.until > now ? t : { count: 0, until: now + WINDOW };
    cur.count += 1;
    tries.set(ip, cur);
    return NextResponse.json({ error: "That email or password is not right." }, { status: 401 });
  }
  tries.delete(ip);
  const days = remember ? 30 : 1;
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, await createSession(String(email).trim().toLowerCase(), days), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: days * 86400,
  });
  return res;
}
