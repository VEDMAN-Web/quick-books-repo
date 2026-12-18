import { scryptSync, randomBytes, timingSafeEqual } from "node:crypto";

// Stored as "scrypt:<salt>:<hash>" so the real password is never kept anywhere.
export function hashPassword(password) {
  const salt = randomBytes(16);
  return "scrypt:" + salt.toString("base64") + ":" + scryptSync(password, salt, 64).toString("base64");
}

export function checkPassword(password, stored) {
  const [kind, salt, hash] = String(stored || "").split(":");
  if (kind !== "scrypt" || !salt || !hash) return false;
  const want = Buffer.from(hash, "base64");
  const got = scryptSync(String(password), Buffer.from(salt, "base64"), want.length);
  return timingSafeEqual(want, got);
}
