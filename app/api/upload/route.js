import { extractText, getDocumentProxy } from "unpdf";
import { detectKind, parseBofaPdf, parseBankCsv, parseWhatnot } from "@/lib/statements";
import { applyBank, applyWhatnot, backup, saveUpload, listUploads, lastChange } from "@/lib/ledger";

// Only reached by signed-in users: the proxy blocks everyone else.
const MAX = 10 * 1024 * 1024;
const nice = (d) => new Date(d + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
const MONTH = (m) => new Date(m + "-01T00:00:00").toLocaleDateString("en-US", { month: "long", year: "numeric" });

export async function GET() {
  return Response.json({ uploads: listUploads(), lastChange: lastChange() }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request) {
  const form = await request.formData();
  const files = form.getAll("files").filter((f) => f && typeof f.arrayBuffer === "function");
  if (!files.length) return Response.json({ results: [{ ok: false, name: "", message: "No file was received." }] }, { status: 400 });

  const results = [];
  for (const f of files) {
    const name = f.name || "statement";
    try {
      if (f.size > MAX) throw new Error("This file is over 10 MB.");
      const buf = Buffer.from(await f.arrayBuffer());
      const isPdf = buf.subarray(0, 5).toString() === "%PDF-";
      const text = isPdf ? (await extractText(await getDocumentProxy(new Uint8Array(buf)), { mergePages: true })).text : buf.toString("utf8");
      const kind = detectKind(name, text);
      if (!kind) throw new Error("This doesn't look like a Bank of America or Whatnot statement.");

      if (kind === "whatnot") {
        const p = parseWhatnot(text);
        if (p.problems.length) throw new Error("The totals on this statement don't add up (" + p.problems.join("; ") + "). Nothing was changed.");
        backup(`Whatnot statement for ${MONTH(p.month)}`);
        const r = applyWhatnot(p);
        saveUpload(name, buf);
        results.push({ ok: true, name, kind: "Whatnot", title: `Whatnot · ${MONTH(p.month)}`, message: `${r.replaced ? "Updated" : "Added"} sales of $${Math.round(p.row.sales + p.row.tips + p.row.other_credits).toLocaleString("en-US")} and fees for ${MONTH(p.month)}.`, review: 0 });
      } else {
        const p = kind === "bofa-pdf" ? parseBofaPdf(text) : parseBankCsv(text);
        if (p.problems.length) throw new Error("The transactions don't match the statement totals (" + p.problems.join("; ") + "). Nothing was changed.");
        backup(`Bank statement ${nice(p.from)} – ${nice(p.to)}`);
        const r = applyBank(p);
        saveUpload(name, buf);
        const bits = [`${r.total} transactions from ${nice(p.from)} to ${nice(p.to)}`];
        if (r.added) bits.push(`${r.added} new`);
        if (r.kept) bits.push(`${r.kept} were already in the books`);
        let message = bits.join(", ") + ".";
        if (r.review) message += ` ${r.review} need a category.`;
        if (r.gap) message += ` Note: this statement starts at $${r.gap.statement.toLocaleString("en-US")}, but the books before it end at $${r.gap.books.toLocaleString("en-US")}, so an earlier statement may be missing.`;
        results.push({ ok: true, name, kind: "Bank", title: `Bank of America · ${nice(p.from)} – ${nice(p.to)}`, message, review: r.review });
      }
    } catch (e) {
      results.push({ ok: false, name, message: e.message || "This file could not be read." });
    }
  }
  return Response.json({ results }, { headers: { "Cache-Control": "private, no-store" } });
}
