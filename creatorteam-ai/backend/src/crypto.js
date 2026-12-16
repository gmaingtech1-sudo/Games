import crypto from "node:crypto";

export function sha256(text) {
  return crypto.createHash("sha256").update(text).digest("hex");
}

export function randomToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString("base64url");
}

/** Constant-time comparison of two strings (compares their hashes). */
export function safeEqual(a, b) {
  const ha = crypto.createHash("sha256").update(String(a)).digest();
  const hb = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function keyFrom(secret) {
  // Accept a base64 32-byte key, otherwise derive one from the passphrase.
  try {
    const raw = Buffer.from(secret, "base64");
    if (raw.length === 32) return raw;
  } catch { /* fall through */ }
  return crypto.createHash("sha256").update(secret).digest();
}

/** AES-256-GCM encryption for OAuth tokens stored in the database. */
export function encrypt(secret, plaintext) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", keyFrom(secret), iv);
  const data = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1.${iv.toString("base64url")}.${tag.toString("base64url")}.${data.toString("base64url")}`;
}

export function decrypt(secret, payload) {
  const [v, iv, tag, data] = String(payload).split(".");
  if (v !== "v1") throw new Error("Unknown encrypted payload version");
  const decipher = crypto.createDecipheriv("aes-256-gcm", keyFrom(secret), Buffer.from(iv, "base64url"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(data, "base64url")), decipher.final()]).toString("utf8");
}

export function pkcePair() {
  const verifier = randomToken(48);
  const challenge = crypto.createHash("sha256").update(verifier).digest("base64url");
  return { verifier, challenge };
}
