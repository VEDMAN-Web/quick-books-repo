// Turns a CSS text like "color:red;font-size:12px" into a React style object.
const cache = new Map();

export function css(text) {
  if (cache.has(text)) return cache.get(text);
  const out = {};
  let depth = 0, start = 0;
  const parts = [];
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === "(") depth++;
    else if (c === ")") depth--;
    else if (c === ";" && depth === 0) { parts.push(text.slice(start, i)); start = i + 1; }
  }
  parts.push(text.slice(start));
  for (const p of parts) {
    const k = p.indexOf(":");
    if (k < 0) continue;
    const prop = p.slice(0, k).trim();
    const val = p.slice(k + 1).trim();
    if (!prop) continue;
    const key = prop.startsWith("--") ? prop : prop.replace(/^-(webkit|moz|ms)-/, (m, v) => v[0].toUpperCase() + v.slice(1) + "-").replace(/-([a-z])/g, (m, ch) => ch.toUpperCase());
    out[key] = val;
  }
  if (cache.size < 5000) cache.set(text, out);
  return out;
}
