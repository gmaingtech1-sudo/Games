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

/**
 * Session tokens are "ct1.<session id>.<signature>". The signature uses a key
 * derived from the encryption key and the access code, so a token still works
 * if the host loses its database (for example a free instance that restarts),
 * and changing the access code signs every device out.
 */
export function sessionKey(encryptionKey, accessCode) {
  const code = String(accessCode).trim().toUpperCase().replace(/\s+/g, "");
  return crypto.createHmac("sha256", String(encryptionKey)).update(`session-signing\0${code}`).digest();
}

export function signSessionToken(key, sessionId) {
  const sig = crypto.createHmac("sha256", key).update(`ct1.${sessionId}`).digest("base64url");
  return `ct1.${sessionId}.${sig}`;
}

/** Returns the session id if the token was signed with this key, otherwise null. */
export function verifySessionToken(key, token) {
  const parts = String(token).split(".");
  if (parts.length !== 3 || parts[0] !== "ct1" || !/^[A-Za-z0-9-]{8,64}$/.test(parts[1])) return null;
  const expected = Buffer.from(signSessionToken(key, parts[1]));
  const given = Buffer.from(String(token));
  return expected.length === given.length && crypto.timingSafeEqual(expected, given) ? parts[1] : null;
}

export function pkcePair() {
  const verifier = randomToken(48);
  const challenge = crypto.createHash("sha256").update(verifier).digest("base64url");
  return { verifier, challenge };
}
