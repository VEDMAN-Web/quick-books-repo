import { COOKIE } from "@/lib/session";

// Signs out and goes back to the login page. The redirect is relative, so it always
// stays on the address the person is using (behind nginx the server only sees localhost).
export async function GET() {
  const res = new Response(null, { status: 303, headers: { Location: "/login" } });
  res.headers.append("Set-Cookie", `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax${process.env.NODE_ENV === "production" ? "; Secure" : ""}`);
  return res;
}
