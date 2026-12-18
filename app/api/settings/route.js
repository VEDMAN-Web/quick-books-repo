import { getProfile, saveProfile, TIME_ZONES } from "@/lib/store";

// Only reached by signed-in users: the proxy blocks everyone else.
const headers = { "Cache-Control": "private, no-store" };

export async function GET() {
  return Response.json({ profile: getProfile(), signInEmail: process.env.ADMIN_EMAIL || "", timeZones: TIME_ZONES }, { headers });
}

export async function PUT(request) {
  try {
    const body = await request.json();
    return Response.json({ ok: true, profile: saveProfile(body || {}) }, { headers });
  } catch (e) {
    return Response.json({ ok: false, message: e.message || "Could not save." }, { status: 400, headers });
  }
}
