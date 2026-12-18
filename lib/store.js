// Small JSON files in the data folder: Andrew's profile and his password.
import { readFileSync, writeFileSync, renameSync, existsSync } from "node:fs";
import path from "node:path";

const DATA = () => process.env.DATA_DIR || path.join(process.cwd(), "data");
const readJson = (f, fallback) => {
  const p = path.join(DATA(), f);
  try { return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : fallback; } catch { return fallback; }
};
const writeJson = (f, obj) => {
  const p = path.join(DATA(), f);
  writeFileSync(p + ".tmp", JSON.stringify(obj, null, 2), { mode: 0o600 });
  renameSync(p + ".tmp", p);
};

export const TIME_ZONES = [
  ["America/Los_Angeles", "Pacific Time (Temecula, CA)"],
  ["America/Denver", "Mountain Time"],
  ["America/Chicago", "Central Time"],
  ["America/New_York", "Eastern Time"],
];
const DEFAULTS = { name: "Andrew Shelton", email: "", phone: "", timeZone: "America/Los_Angeles" };

export function getProfile() {
  return { ...DEFAULTS, ...readJson("settings.json", {}) };
}

export function saveProfile(input) {
  const clip = (v, n) => String(v ?? "").trim().slice(0, n);
  const p = { name: clip(input.name, 80), email: clip(input.email, 120), phone: clip(input.phone, 30), timeZone: clip(input.timeZone, 60) };
  if (!p.name) throw new Error("Please enter a name.");
  if (p.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email)) throw new Error("That email address doesn't look right.");
  if (p.phone && !/^[+\d][\d\s().-]{6,}$/.test(p.phone)) throw new Error("That phone number doesn't look right.");
  if (!TIME_ZONES.some(([k]) => k === p.timeZone)) p.timeZone = DEFAULTS.timeZone;
  writeJson("settings.json", p);
  return p;
}

// The password set on the Settings page wins over the one set on the server.
export function getPasswordHash() {
  return readJson("auth.json", {}).passwordHash || process.env.ADMIN_PASSWORD_HASH;
}

export function setPasswordHash(hash) {
  writeJson("auth.json", { passwordHash: hash, changedAt: new Date().toISOString() });
}

// Which of the four 2026 estimated tax payments Andrew has marked as paid.
export function getTaxPaid() {
  const p = readJson("taxes.json", {}).paid;
  return Array.isArray(p) && p.length === 4 ? p.map(Boolean) : [false, false, false, false];
}

export function setTaxPaid(paid) {
  if (!Array.isArray(paid) || paid.length !== 4) throw new Error("Expected four payments.");
  const p = paid.map(Boolean);
  writeJson("taxes.json", { paid: p, changedAt: new Date().toISOString() });
  return p;
}
