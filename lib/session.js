// Signed sign-in cookie. Uses Web Crypto so it works in the proxy and in route handlers.
export const COOKIE = "mri_session";
const enc = new TextEncoder();

const b64url = (bytes) => Buffer.from(bytes).toString("base64url");

async function hmacKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET must be set (32+ characters)");
  return crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function createSession(email, days) {
  const body = b64url(enc.encode(JSON.stringify({ e: email, x: Date.now() + days * 86400000 })));
  const sig = await crypto.subtle.sign("HMAC", await hmacKey(), enc.encode(body));
  return body + "." + b64url(new Uint8Array(sig));
}

export async function readSession(token) {
  if (!token || !token.includes(".")) return null;
  const [body, sig] = token.split(".");
  try {
    const ok = await crypto.subtle.verify("HMAC", await hmacKey(), Buffer.from(sig, "base64url"), enc.encode(body));
    if (!ok) return null;
    const data = JSON.parse(Buffer.from(body, "base64url").toString());
    return data.x > Date.now() ? data : null;
  } catch {
    return null;
  }
}
