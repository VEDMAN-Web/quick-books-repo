import { NextResponse } from "next/server";
import { COOKIE, readSession } from "@/lib/session";

const OPEN = new Set(["/login", "/api/login", "/api/logout", "/login-temecula.jpg"]);

export async function proxy(request) {
  const { pathname } = request.nextUrl;
  const session = await readSession(request.cookies.get(COOKIE)?.value);
  if (OPEN.has(pathname)) {
    return session && pathname === "/login" ? NextResponse.redirect(new URL("/", request.url)) : NextResponse.next();
  }
  if (session) return NextResponse.next();
  if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
