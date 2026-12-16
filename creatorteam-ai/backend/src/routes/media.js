// Voiceover, music, sound effects and video generation.
import express from "express";
import { asyncHandler, badRequest, notConfigured, upstreamError, ApiError } from "../errors.js";
import { listVoices, isBritish, textToSpeech, composeMusic, soundEffect } from "../providers/elevenlabs.js";
import { OPENAI_VOICES, openaiSpeech } from "../providers/openai.js";
import { startVideo, videoStatus, downloadVideo } from "../providers/gemini.js";
import { logUsage } from "../db.js";

const MAX_TTS_CHARS = 5000;

function sendAudio(res, buffer) {
  res.set("content-type", "audio/mpeg");
  res.set("content-length", String(buffer.length));
  res.send(buffer);
}

export function mediaRouter({ db, config, openai }) {
  const router = express.Router();
  let voiceCache = null;

  router.get(
    "/voices",
    asyncHandler(async (req, res) => {
      const provider = req.query.provider;
      if (provider === "openai") {
        if (!openai) throw notConfigured("openai", "OpenAI text-to-speech");
        return res.json({
          voices: OPENAI_VOICES.map((v) => ({ id: v, name: v[0].toUpperCase() + v.slice(1), gender: null, accent: "set by instructions", british: true })),
        });
      }
      if (provider !== "elevenlabs") throw badRequest("provider must be 'elevenlabs' or 'openai'.");
      if (!config.elevenlabs.apiKey) throw notConfigured("elevenlabs", "ElevenLabs (API key)");
      if (!voiceCache || Date.now() - voiceCache.at > 30 * 60_000 || req.query.refresh) {
        try {
          voiceCache = { at: Date.now(), voices: await listVoices(config) };
        } catch (e) {
          throw upstreamError("ElevenLabs", e);
        }
      }
      const voices = voiceCache.voices.map((v) => ({ ...v, british: isBritish(v) }));
      voices.sort((a, b) => Number(b.british) - Number(a.british) || a.name.localeCompare(b.name));
      res.json({ voices });
    }),
  );

  router.post(
    "/tts",
    asyncHandler(async (req, res) => {
      const { provider, voice } = req.body ?? {};
      const text = String(req.body?.text ?? "").trim();
      if (!text) throw badRequest("There is no text to read.");
      if (text.length > MAX_TTS_CHARS) throw badRequest(`Send at most ${MAX_TTS_CHARS} characters at a time.`);
      if (typeof voice !== "string" || !voice) throw badRequest("Choose a voice.");
      let audio;
      try {
        if (provider === "elevenlabs") {
          if (!config.elevenlabs.apiKey) throw notConfigured("elevenlabs", "ElevenLabs (API key)");
          audio = await textToSpeech(config, {
            voiceId: voice,
            text,
            modelId: typeof req.body.modelId === "string" ? req.body.modelId : undefined,
            stability: num(req.body.stability, 0, 1),
            similarity: num(req.body.similarity, 0, 1),
            style: num(req.body.style, 0, 1),
            speed: num(req.body.speed, 0.7, 1.2),
          });
        } else if (provider === "openai") {
          if (!openai) throw notConfigured("openai", "OpenAI text-to-speech");
          if (!OPENAI_VOICES.includes(voice)) throw badRequest("Unknown OpenAI voice.");
          const accent = req.body.accent === "none" ? "" : "Speak in a natural British English accent (Received Pronunciation). ";
          const extra = typeof req.body.instructions === "string" ? req.body.instructions.slice(0, 1000) : "";
          audio = await openaiSpeech(openai, {
            model: config.openai.ttsModel,
            voice,
            text,
            instructions: `${accent}${extra || "Calm, engaging documentary narration with clear pacing."}`,
            speed: num(req.body.speed, 0.5, 2),
          });
        } else {
          throw badRequest("provider must be 'elevenlabs' or 'openai'.");
        }
      } catch (e) {
        const err = upstreamError(provider === "openai" ? "OpenAI text-to-speech" : "ElevenLabs", e);
        logUsage(db, { provider: provider ?? "unknown", kind: "tts", ok: false, errorCode: err.code, units: text.length });
        throw err;
      }
      logUsage(db, { provider, kind: "tts", ok: true, units: text.length });
      sendAudio(res, audio);
    }),
  );

  router.post(
    "/music",
    asyncHandler(async (req, res) => {
      if (!config.elevenlabs.apiKey) throw notConfigured("elevenlabs", "ElevenLabs music (API key)");
      const prompt = String(req.body?.prompt ?? "").trim();
      if (!prompt) throw badRequest("Describe the music you want.");
      const lengthMs = Math.round(Math.min(Math.max(Number(req.body?.lengthMs) || 30000, 10000), 300000));
      try {
        const audio = await composeMusic(config, { prompt: prompt.slice(0, 2000), lengthMs, instrumental: req.body?.instrumental !== false });
        logUsage(db, { provider: "elevenlabs", kind: "music", ok: true, units: Math.round(lengthMs / 1000) });
        sendAudio(res, audio);
      } catch (e) {
        const err = upstreamError("ElevenLabs music", e);
        logUsage(db, { provider: "elevenlabs", kind: "music", ok: false, errorCode: err.code });
        throw err;
      }
    }),
  );

  router.post(
    "/sfx",
    asyncHandler(async (req, res) => {
      if (!config.elevenlabs.apiKey) throw notConfigured("elevenlabs", "ElevenLabs sound effects (API key)");
      const text = String(req.body?.text ?? "").trim();
      if (!text) throw badRequest("Describe the sound effect.");
      const durationSeconds = req.body?.durationSeconds ? Math.min(Math.max(Number(req.body.durationSeconds), 0.5), 30) : undefined;
      try {
        const audio = await soundEffect(config, { text: text.slice(0, 1000), durationSeconds, loop: !!req.body?.loop });
        logUsage(db, { provider: "elevenlabs", kind: "sfx", ok: true, units: 1 });
        sendAudio(res, audio);
      } catch (e) {
        const err = upstreamError("ElevenLabs sound effects", e);
        logUsage(db, { provider: "elevenlabs", kind: "sfx", ok: false, errorCode: err.code });
        throw err;
      }
    }),
  );

  // Video jobs. The job id is the Gemini operation name, base64url-encoded.
  const encodeId = (name) => Buffer.from(name).toString("base64url");
  const decodeId = (id) => {
    const name = Buffer.from(String(id), "base64url").toString("utf8");
    if (!/^models\/[\w.\-]+\/operations\/[\w\-]+$/.test(name)) throw badRequest("Unknown video job.");
    return name;
  };

  router.post(
    "/video/jobs",
    asyncHandler(async (req, res) => {
      if (!config.gemini.apiKey) throw notConfigured("veo", "Google Veo video generation (Gemini API key)");
      const prompt = String(req.body?.prompt ?? "").trim();
      if (!prompt) throw badRequest("Describe the video clip.");
      const aspectRatio = req.body?.aspectRatio === "9:16" ? "9:16" : "16:9";
      const durationSeconds = [4, 6, 8].includes(Number(req.body?.durationSeconds)) ? Number(req.body.durationSeconds) : 8;
      const resolution = req.body?.resolution === "1080p" ? "1080p" : "720p";
      try {
        const name = await startVideo(config, {
          prompt: prompt.slice(0, 4000),
          negativePrompt: typeof req.body?.negativePrompt === "string" ? req.body.negativePrompt.slice(0, 1000) : undefined,
          aspectRatio, durationSeconds, resolution,
        });
        logUsage(db, { provider: "gemini", kind: "video", model: config.gemini.videoModel, ok: true, units: durationSeconds });
        res.json({ jobId: encodeId(name), status: "running", model: config.gemini.videoModel });
      } catch (e) {
        const err = upstreamError("Google Veo", e);
        logUsage(db, { provider: "gemini", kind: "video", model: config.gemini.videoModel, ok: false, errorCode: err.code });
        throw err;
      }
    }),
  );

  router.get(
    "/video/jobs/:id",
    asyncHandler(async (req, res) => {
      if (!config.gemini.apiKey) throw notConfigured("veo", "Google Veo video generation (Gemini API key)");
      try {
        const st = await videoStatus(config, decodeId(req.params.id));
        res.json({ jobId: req.params.id, status: st.status, error: st.error ?? null });
      } catch (e) {
        throw upstreamError("Google Veo", e);
      }
    }),
  );

  router.get(
    "/video/jobs/:id/content",
    asyncHandler(async (req, res) => {
      if (!config.gemini.apiKey) throw notConfigured("veo", "Google Veo video generation (Gemini API key)");
      let st;
      try {
        st = await videoStatus(config, decodeId(req.params.id));
      } catch (e) {
        throw upstreamError("Google Veo", e);
      }
      if (st.status !== "succeeded") throw new ApiError(409, "video_not_ready", st.error ?? "The video is not ready yet.");
      try {
        const { buffer } = await downloadVideo(config, st.uri);
        res.set("content-type", "video/mp4");
        res.set("content-length", String(buffer.length));
        res.send(buffer);
      } catch (e) {
        throw upstreamError("Google Veo download", e);
      }
    }),
  );

  return router;
}

function num(v, min, max) {
  if (v === undefined || v === null || v === "") return undefined;
  const n = Number(v);
  if (!Number.isFinite(n)) return undefined;
  return Math.min(Math.max(n, min), max);
}
