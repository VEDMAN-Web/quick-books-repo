// Usage: node scripts/hash-password.mjs "the-password"
// Prints the value to put in ADMIN_PASSWORD_HASH.
import { scryptSync, randomBytes } from "node:crypto";
const pw = process.argv[2];
if (!pw || pw.length < 10) { console.error("Give a password of at least 10 characters."); process.exit(1); }
const salt = randomBytes(16);
console.log("scrypt:" + salt.toString("base64") + ":" + scryptSync(pw, salt, 64).toString("base64"));
