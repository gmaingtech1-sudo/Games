// Owner sign-in. The phone signs in once with the access code and gets a
// signed session token; only a hash of that token is stored here.
import express from "express";
import crypto from "node:crypto";
import { ApiError, asyncHandler, badRequest } from "./errors.js";
import { safeEqual, sessionKey, sha256, signSessionToken, verifySessionToken } from "./crypto.js";

/** Simple fixed-window rate limiter keyed by client IP. */
export function rateLimiter({ windowMs, max }) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip || "unknown";
    let entry = hits.get(key);
    if (!entry || now - entry.start > windowMs) {
      entry = { start: now, count: 0 };
      hits.set(key, entry);
    }
    entry.count++;
    if (hits.size > 10000) hits.clear();
    if (entry.count > max) {
      const retry = Math.ceil((entry.start + windowMs - now) / 1000);
      res.set("Retry-After", String(retry));
      return next(new ApiError(429, "rate_limited", `Too many attempts. Try again in ${retry} seconds.`));
    }
    next();
  };
}

export function requireSession(db, config) {
  const key = sessionKey(config.encryptionKey, config.accessCode.value);
  const byHash = db.prepare("SELECT id, device_name, last_used_at, revoked_at FROM sessions WHERE token_hash = ?");
  const byId = db.prepare("SELECT id FROM sessions WHERE id = ?");
  const restore = db.prepare(
    "INSERT INTO sessions (id, token_hash, device_name, created_at, last_used_at) VALUES (?, ?, ?, ?, ?)",
  );
  const touch = db.prepare("UPDATE sessions SET last_used_at = ? WHERE id = ?");
  const signedOut = () => new ApiError(401, "unauthorized", "This device has been signed out. Sign in again.");
  return (req, res, next) => {
    const header = req.get("authorization") || "";
    const match = header.match(/^Bearer\s+(.+)$/i);
    if (!match) return next(new ApiError(401, "unauthorized", "Sign in to the backend first."));
    const token = match[1].trim();
    const signedId = verifySessionToken(key, token);
    if (!signedId) return next(signedOut());
    const now = Date.now();
    let session = byHash.get(sha256(token));
    if (!session && !byId.get(signedId)) {
      // Signed by this server but not in the database: the host lost its files
      // (a restart without a persistent disk). Put the session back.
      restore.run(signedId, sha256(token), "Android device (restored after a server restart)", now, now);
      session = byHash.get(sha256(token));
    }
    if (!session || session.revoked_at) return next(signedOut());
    if (now - session.last_used_at > 60_000) touch.run(now, session.id);
    req.session = session;
    next();
  };
}

export function authRouter(db, config) {
  const router = express.Router();
  const loginLimiter = rateLimiter({ windowMs: 15 * 60_000, max: 10 });
  const auth = requireSession(db, config);
  const key = sessionKey(config.encryptionKey, config.accessCode.value);

  router.post(
    "/login",
    loginLimiter,
    asyncHandler(async (req, res) => {
      const { accessCode, deviceName } = req.body ?? {};
      if (typeof accessCode !== "string" || !accessCode.trim()) throw badRequest("Enter the access code.");
      const normalise = (s) => s.trim().toUpperCase().replace(/\s+/g, "");
      if (!safeEqual(normalise(accessCode), normalise(config.accessCode.value))) {
        throw new ApiError(401, "wrong_access_code", "That access code is not right.");
      }
      const id = crypto.randomUUID();
      const token = signSessionToken(key, id);
      const now = Date.now();
      const name = typeof deviceName === "string" && deviceName.trim() ? deviceName.trim().slice(0, 80) : "Android device";
      db.prepare("INSERT INTO sessions (id, token_hash, device_name, created_at, last_used_at) VALUES (?, ?, ?, ?, ?)").run(
        id, sha256(token), name, now, now,
      );
      res.json({ token, sessionId: id, deviceName: name });
    }),
  );

  router.post("/logout", auth, (req, res) => {
    db.prepare("UPDATE sessions SET revoked_at = ? WHERE id = ?").run(Date.now(), req.session.id);
    res.json({ ok: true });
  });

  router.get("/sessions", auth, (req, res) => {
    const rows = db
      .prepare("SELECT id, device_name, created_at, last_used_at FROM sessions WHERE revoked_at IS NULL ORDER BY last_used_at DESC")
      .all();
    res.json({
      sessions: rows.map((r) => ({
        id: r.id,
        deviceName: r.device_name,
        createdAt: r.created_at,
        lastUsedAt: r.last_used_at,
        current: r.id === req.session.id,
      })),
    });
  });

  router.delete("/sessions/:id", auth, (req, res) => {
    const result = db
      .prepare("UPDATE sessions SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL")
      .run(Date.now(), req.params.id);
    if (result.changes === 0) throw new ApiError(404, "not_found", "That session no longer exists.");
    res.json({ ok: true });
  });

  return router;
}
