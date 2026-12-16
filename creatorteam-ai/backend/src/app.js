// Builds the Express app. Kept separate from server.js so tests can create an
// app with mock upstream services.
import express from "express";
import { authRouter, requireSession, rateLimiter } from "./auth.js";
import { aiRouter } from "./routes/ai.js";
import { mediaRouter } from "./routes/media.js";
import { youtubeRouter, oauthCallbackRouter } from "./routes/youtube.js";
import { errorMiddleware, ApiError } from "./errors.js";
import { createAnthropic } from "./providers/anthropic.js";
import { createOpenAI } from "./providers/openai.js";
import { YouTube } from "./providers/youtube.js";

export function buildApp({ config, db, log = console }) {
  const app = express();
  app.disable("x-powered-by");
  if (config.trustProxy) app.set("trust proxy", 1);

  app.use((req, res, next) => {
    res.set("X-Content-Type-Options", "nosniff");
    res.set("Referrer-Policy", "no-referrer");
    res.set("X-Frame-Options", "DENY");
    res.set("Cache-Control", "no-store");
    next();
  });
  app.use(express.json({ limit: "2mb" }));

  const openai = createOpenAI(config);
  const anthropic = createAnthropic(config);
  const youtube = new YouTube(db, config);

  app.get("/", (req, res) =>
    res.type("text").send("CreatorTeam AI backend is running. Point the CreatorTeam AI app at this address."),
  );
  app.get("/health", (req, res) => res.json({ ok: true, name: "CreatorTeam AI backend", version: config.version }));
  app.use(oauthCallbackRouter({ db, youtube, config, log }));

  app.use("/v1/auth", authRouter(db, config));

  const auth = requireSession(db, config);
  const apiLimiter = rateLimiter({ windowMs: 60_000, max: 120 });
  app.use("/v1", apiLimiter, auth);

  app.get("/v1/status", (req, res) => {
    res.json({
      version: config.version,
      session: { id: req.session.id, deviceName: req.session.device_name },
      services: {
        openai: { configured: !!openai, model: config.openai.model, imageModel: config.openai.imageModel, ttsModel: config.openai.ttsModel },
        anthropic: { configured: !!anthropic, model: config.anthropic.model },
        elevenlabs: { configured: !!config.elevenlabs.apiKey, ttsModel: config.elevenlabs.ttsModel },
        veo: { configured: !!config.gemini.apiKey, model: config.gemini.videoModel },
        youtube: youtube.status(),
      },
    });
  });

  app.get("/v1/usage", (req, res) => {
    const days = Math.min(Math.max(Number(req.query.days) || 30, 1), 365);
    const since = Date.now() - days * 86400_000;
    const rows = db
      .prepare(
        `SELECT provider, kind, COUNT(*) AS requests, SUM(ok) AS succeeded, SUM(input_tokens) AS input_tokens,
                SUM(output_tokens) AS output_tokens, SUM(units) AS units
         FROM usage_log WHERE ts >= ? GROUP BY provider, kind ORDER BY requests DESC`,
      )
      .all(since);
    res.json({
      days,
      items: rows.map((r) => ({
        provider: r.provider,
        kind: r.kind,
        requests: r.requests,
        succeeded: r.succeeded ?? 0,
        inputTokens: r.input_tokens ?? 0,
        outputTokens: r.output_tokens ?? 0,
        units: r.units ?? 0,
      })),
    });
  });

  app.use("/v1/ai", aiRouter({ db, config, openai, anthropic }));
  app.use("/v1/media", mediaRouter({ db, config, openai }));
  app.use("/v1/youtube", youtubeRouter({ db, youtube }));

  app.use((req, res, next) => next(new ApiError(404, "not_found", `No such endpoint: ${req.method} ${req.path}`)));
  app.use(errorMiddleware(log));
  return app;
}
