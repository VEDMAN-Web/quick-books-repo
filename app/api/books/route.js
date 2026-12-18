import { computeBooks } from "@/lib/books";

// Only reached by signed-in users: the proxy blocks everyone else.
export async function GET() {
  const books = await computeBooks();
  return Response.json(books, { headers: { "Cache-Control": "private, no-store" } });
}
