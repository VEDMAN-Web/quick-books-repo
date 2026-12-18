import { getTaxPaid, setTaxPaid } from "@/lib/store";

// Only reached by signed-in users: the proxy blocks everyone else.
const headers = { "Cache-Control": "private, no-store" };

export async function GET() {
  return Response.json({ paid: getTaxPaid() }, { headers });
}

export async function PUT(request) {
  try {
    const { paid } = await request.json();
    return Response.json({ ok: true, paid: setTaxPaid(paid) }, { headers });
  } catch (e) {
    return Response.json({ ok: false, message: e.message || "Could not save." }, { status: 400, headers });
  }
}
