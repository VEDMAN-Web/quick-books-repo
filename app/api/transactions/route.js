import { readFile } from "node:fs/promises";
import path from "node:path";

// Only reached by signed-in users: the proxy blocks everyone else.
export async function GET(request) {
  const csv = await readFile(path.join(process.cwd(), "data", "transactions.csv"), "utf8");
  const download = new URL(request.url).searchParams.get("download");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Cache-Control": "private, no-store",
      ...(download ? { "Content-Disposition": 'attachment; filename="Mirandy_Rose_Transactions_2026.csv"' } : {}),
    },
  });
}
