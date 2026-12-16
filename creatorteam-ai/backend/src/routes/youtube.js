// YouTube channel connection (OAuth) and data/analytics endpoints.
import express from "express";
import { ApiError, asyncHandler, badRequest, notConfigured } from "../errors.js";
import { pkcePair, randomToken } from "../crypto.js";
import { SCOPES, rowsToObjects } from "../providers/youtube.js";
import { HttpError } from "../providers/http.js";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const STATE_TTL_MS = 15 * 60_000;

function dateRange(q) {
  const end = DATE.test(q.endDate ?? "") ? q.endDate : new Date().toISOString().slice(0, 10);
  const start = DATE.test(q.startDate ?? "") ? q.startDate : new Date(Date.now() - 28 * 86400_000).toISOString().slice(0, 10);
  if (start > end) throw badRequest("startDate must be before endDate.");
  return { startDate: start, endDate: end };
}

const num = (v) => (v === undefined || v === null ? null : Number(v));

export function youtubeRouter({ db, youtube }) {
  const router = express.Router();
  const requireOauth = (req, res, next) =>
    youtube.oauthConfigured ? next() : next(notConfigured("youtube", "YouTube sign-in (Google OAuth client)"));

  router.get("/status", (req, res) => res.json(youtube.status()));

  router.post("/connect", requireOauth, (req, res) => {
    const access = req.body?.access === "write" ? "write" : "read";
    const scopes = access === "write" ? [...SCOPES.read, ...SCOPES.write] : SCOPES.read;
    const state = randomToken(24);
    const { verifier, challenge } = pkcePair();
    db.prepare("DELETE FROM oauth_states WHERE created_at < ?").run(Date.now() - STATE_TTL_MS);
    db.prepare("INSERT INTO oauth_states (state, session_id, code_verifier, scopes, created_at) VALUES (?, ?, ?, ?, ?)").run(
      state, req.session.id, verifier, scopes.join(" "), Date.now(),
    );
    res.json({ authUrl: youtube.authUrl({ state, codeChallenge: challenge, scopes }), scopes });
  });

  router.post(
    "/disconnect",
    asyncHandler(async (req, res) => {
      await youtube.disconnect();
      res.json({ ok: true });
    }),
  );

  router.get("/channel", requireOauth, asyncHandler(async (req, res) => res.json(await youtube.channel())));

  router.get(
    "/videos",
    requireOauth,
    asyncHandler(async (req, res) => {
      const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 200);
      res.json({ videos: await youtube.recentVideos(limit) });
    }),
  );

  router.patch(
    "/videos/:id",
    requireOauth,
    asyncHandler(async (req, res) => {
      if (!youtube.status().writeAccess) {
        throw new ApiError(403, "youtube_permission_needed", "Allow CreatorTeam AI to edit your video details first (Settings → YouTube → Allow editing).");
      }
      const { title, description, tags } = req.body ?? {};
      if (title !== undefined && (typeof title !== "string" || !title.trim() || title.length > 100)) {
        throw badRequest("Titles must be 1–100 characters.");
      }
      if (description !== undefined && (typeof description !== "string" || description.length > 5000)) {
        throw badRequest("Descriptions can be at most 5,000 characters.");
      }
      if (tags !== undefined && (!Array.isArray(tags) || tags.join(",").length > 500)) {
        throw badRequest("Tags can be at most 500 characters in total.");
      }
      if (/[<>]/.test(`${title ?? ""}${description ?? ""}`)) throw badRequest("YouTube does not allow < or > in titles and descriptions.");
      res.json(await youtube.updateVideo(req.params.id, { title, description, tags }));
    }),
  );

  // Upload a finished thumbnail from the app's editor to one of the channel's videos.
  router.post(
    "/videos/:id/thumbnail",
    requireOauth,
    express.raw({ type: ["image/png", "image/jpeg"], limit: "2mb" }),
    asyncHandler(async (req, res) => {
      if (!youtube.status().writeAccess) {
        throw new ApiError(403, "youtube_permission_needed", "Allow CreatorTeam AI to edit your videos first (Settings → YouTube → Allow editing).");
      }
      const type = (req.headers["content-type"] ?? "").split(";")[0].trim();
      const buf = Buffer.isBuffer(req.body) ? req.body : null;
      if (!buf?.length) throw badRequest("Send the thumbnail as a PNG or JPEG image.");
      const isPng = buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
      const isJpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
      if ((type === "image/png" && !isPng) || (type === "image/jpeg" && !isJpeg)) throw badRequest("The image data does not match its type.");
      if (!/^[A-Za-z0-9_-]{6,20}$/.test(req.params.id)) throw badRequest("That is not a YouTube video ID.");
      res.json(await youtube.setThumbnail(req.params.id, buf, type));
    }),
  );

  // Daily channel metrics for charts.
  router.get(
    "/analytics/daily",
    requireOauth,
    asyncHandler(async (req, res) => {
      const range = dateRange(req.query);
      const core = await youtube.analytics({
        ...range,
        metrics: "views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,subscribersGained,subscribersLost,likes,comments,shares",
        dimensions: "day",
        sort: "day",
      });
      const rows = rowsToObjects(core).map((r) => ({
        day: r.day,
        views: num(r.views),
        watchMinutes: num(r.estimatedMinutesWatched),
        averageViewDurationSec: num(r.averageViewDuration),
        averageViewPercentage: num(r.averageViewPercentage),
        subscribersGained: num(r.subscribersGained),
        subscribersLost: num(r.subscribersLost),
        likes: num(r.likes),
        comments: num(r.comments),
        shares: num(r.shares),
        impressions: null,
        ctr: null,
      }));
      // Thumbnail impressions and click-through rate come from a separate
      // query, which some channels can't run; report that instead of failing.
      let reachAvailable = false;
      let reachError = null;
      try {
        const reach = await youtube.analytics({
          ...range,
          metrics: "videoThumbnailImpressions,videoThumbnailImpressionsClickRate",
          dimensions: "day",
          sort: "day",
        });
        const byDay = new Map(rowsToObjects(reach).map((r) => [r.day, r]));
        for (const row of rows) {
          const r = byDay.get(row.day);
          if (r) {
            row.impressions = num(r.videoThumbnailImpressions);
            row.ctr = num(r.videoThumbnailImpressionsClickRate);
          }
        }
        reachAvailable = true;
      } catch (e) {
        if (e instanceof ApiError && e.code === "youtube_not_connected") throw e;
        reachError = e.message;
      }
      res.json({ ...range, rows, reachAvailable, reachError });
    }),
  );

  // Per-video metrics for the chosen period, best first.
  router.get(
    "/analytics/videos",
    requireOauth,
    asyncHandler(async (req, res) => {
      const range = dateRange(req.query);
      const limit = Math.min(Math.max(Number(req.query.limit) || 25, 1), 200);
      const report = await youtube.analytics({
        ...range,
        metrics: "views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,subscribersGained,likes,comments",
        dimensions: "video",
        sort: "-views",
        maxResults: String(limit),
      });
      const rows = rowsToObjects(report);
      const ids = rows.map((r) => r.video);
      let reach = new Map();
      let reachAvailable = false;
      if (ids.length) {
        try {
          const rr = await youtube.analytics({
            ...range,
            metrics: "videoThumbnailImpressions,videoThumbnailImpressionsClickRate",
            dimensions: "video",
            filters: `video==${ids.join(",")}`,
          });
          reach = new Map(rowsToObjects(rr).map((r) => [r.video, r]));
          reachAvailable = true;
        } catch (e) {
          if (e instanceof ApiError && e.code === "youtube_not_connected") throw e;
        }
      }
      const details = new Map((ids.length ? await youtube.videosByIds(ids) : []).map((v) => [v.id, v]));
      res.json({
        ...range,
        reachAvailable,
        videos: rows.map((r) => {
          const d = details.get(r.video);
          const rr = reach.get(r.video);
          return {
            id: r.video,
            title: d?.title ?? r.video,
            publishedAt: d?.publishedAt ?? null,
            durationSec: d?.durationSec ?? null,
            thumbnailUrl: d?.thumbnailUrl ?? null,
            views: num(r.views),
            watchMinutes: num(r.estimatedMinutesWatched),
            averageViewDurationSec: num(r.averageViewDuration),
            averageViewPercentage: num(r.averageViewPercentage),
            subscribersGained: num(r.subscribersGained),
            likes: num(r.likes),
            comments: num(r.comments),
            impressions: rr ? num(rr.videoThumbnailImpressions) : null,
            ctr: rr ? num(rr.videoThumbnailImpressionsClickRate) : null,
          };
        }),
      });
    }),
  );

  // Audience retention curve for one video.
  router.get(
    "/analytics/retention",
    requireOauth,
    asyncHandler(async (req, res) => {
      const videoId = String(req.query.videoId ?? "");
      if (!/^[\w-]{6,20}$/.test(videoId)) throw badRequest("Missing or invalid videoId.");
      const report = await youtube.analytics({
        startDate: "2005-02-14",
        endDate: new Date().toISOString().slice(0, 10),
        metrics: "audienceWatchRatio,relativeRetentionPerformance",
        dimensions: "elapsedVideoTimeRatio",
        filters: `video==${videoId}`,
        sort: "elapsedVideoTimeRatio",
      });
      res.json({
        videoId,
        points: rowsToObjects(report).map((r) => ({
          position: num(r.elapsedVideoTimeRatio),
          watchRatio: num(r.audienceWatchRatio),
          relativePerformance: num(r.relativeRetentionPerformance),
        })),
      });
    }),
  );

  return router;
}

/** Public OAuth callback page (opened in the phone's browser by Google). */
export function oauthCallbackRouter({ db, youtube, config, log }) {
  const router = express.Router();
  router.get(
    "/oauth/google/callback",
    asyncHandler(async (req, res) => {
      const back = (status, message) => {
        const url = `${config.appRedirectScheme}?status=${status}${message ? `&message=${encodeURIComponent(message)}` : ""}`;
        res.status(status === "ok" ? 200 : 400).type("html").send(callbackPage(status === "ok", message, url));
      };
      const { code, state, error } = req.query;
      if (error) return back("error", error === "access_denied" ? "You cancelled the YouTube permission request." : String(error));
      if (typeof state !== "string" || typeof code !== "string") return back("error", "The sign-in link was incomplete.");
      const row = db.prepare("SELECT * FROM oauth_states WHERE state = ?").get(state);
      db.prepare("DELETE FROM oauth_states WHERE state = ?").run(state);
      if (!row || Date.now() - row.created_at > STATE_TTL_MS) return back("error", "This sign-in link has expired. Start again from the app.");
      try {
        await youtube.exchangeCode(code, row.code_verifier);
      } catch (e) {
        log.error?.("YouTube OAuth exchange failed:", e instanceof HttpError ? e.message : e);
        return back("error", e instanceof ApiError ? e.message : "Google did not accept the sign-in. Try again.");
      }
      back("ok");
    }),
  );
  return router;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function callbackPage(ok, message, appUrl) {
  const title = ok ? "YouTube connected" : "YouTube was not connected";
  const body = ok ? "Your channel is connected to CreatorTeam AI. You can go back to the app." : escapeHtml(message ?? "Something went wrong.");
  return `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#050816;color:#e6ecff;font-family:system-ui,sans-serif}
main{max-width:420px;padding:32px;text-align:center}h1{font-size:1.5rem;color:${ok ? "#22d3ee" : "#f87171"}}a{display:inline-block;margin-top:20px;padding:14px 24px;border-radius:999px;background:linear-gradient(90deg,#3d7bff,#8b5cf6);color:#fff;text-decoration:none;font-weight:600}</style></head>
<body><main><h1>${title}</h1><p>${body}</p><a href="${escapeHtml(appUrl)}">Return to CreatorTeam AI</a></main>
<script>setTimeout(function(){location.href=${JSON.stringify(appUrl)}},600)</script></body></html>`;
}
