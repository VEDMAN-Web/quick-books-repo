import { NextResponse } from "next/server";
import { COOKIE } from "@/lib/session";

export async function GET(request) {
  const res = NextResponse.redirect(new URL("/login", request.url));
  res.cookies.delete(COOKIE);
  return res;
}
