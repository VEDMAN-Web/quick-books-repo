import { undoLast } from "@/lib/ledger";

// Only reached by signed-in users: the proxy blocks everyone else.
export async function POST() {
  const note = undoLast();
  return Response.json({ ok: !!note, message: note ? `Undone: ${note}.` : "There is nothing to undo." }, { headers: { "Cache-Control": "private, no-store" } });
}
