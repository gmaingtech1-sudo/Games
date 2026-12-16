// Owner sign-in. The phone signs in once with the access code and gets a
// random session token; only a hash of that token is stored here.
import express from "express";
import crypto from "node:crypto";
import { ApiError, asyncHandler, badRequest } from "./errors.js";
import { randomToken, safeEqual, sha256 } from "./crypto.js";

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

export function requireSession(db) {
  const find = db.prepare("SELECT id, device_name, last_used_at FROM sessions WHERE token_hash = ?");
  const touch = db.prepare("UPDATE sessions SET last_used_at = ? WHERE id = ?");
  return (req, res, next) => {
    const header = req.get("authorization") || "";
    const match = header.match(/^Bearer\s+(.+)$/i);
    if (!match) return next(new ApiError(401, "unauthorized", "Sign in to the backend first."));
    const session = find.get(sha256(match[1].trim()));
    if (!session) return next(new ApiError(401, "unauthorized", "This device has been signed out. Sign in again."));
    const now = Date.now();
    if (now - session.last_used_at > 60_000) touch.run(now, session.id);
    req.session = session;
    next();
  };
}

export function authRouter(db, config) {
  const router = express.Router();
  const loginLimiter = rateLimiter({ windowMs: 15 * 60_000, max: 10 });
  const auth = requireSession(db);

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
      const token = randomToken(32);
      const id = crypto.randomUUID();
      const now = Date.now();
      const name = typeof deviceName === "string" && deviceName.trim() ? deviceName.trim().slice(0, 80) : "Android device";
      db.prepare("INSERT INTO sessions (id, token_hash, device_name, created_at, last_used_at) VALUES (?, ?, ?, ?, ?)").run(
        id, sha256(token), name, now, now,
      );
      res.json({ token, sessionId: id, deviceName: name });
    }),
  );

  router.post("/logout", auth, (req, res) => {
    db.prepare("DELETE FROM sessions WHERE id = ?").run(req.session.id);
    res.json({ ok: true });
  });

  router.get("/sessions", auth, (req, res) => {
    const rows = db.prepare("SELECT id, device_name, created_at, last_used_at FROM sessions ORDER BY last_used_at DESC").all();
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
    const result = db.prepare("DELETE FROM sessions WHERE id = ?").run(req.params.id);
    if (result.changes === 0) throw new ApiError(404, "not_found", "That session no longer exists.");
    res.json({ ok: true });
  });

  return router;
}
