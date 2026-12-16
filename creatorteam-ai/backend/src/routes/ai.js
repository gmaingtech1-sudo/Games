// Text generation for the AI team: ChatGPT (OpenAI) and Claude (Anthropic).
import express from "express";
import { ApiError, asyncHandler, badRequest, notConfigured, upstreamError } from "../errors.js";
import { claudeChat, listClaudeModels, ANTHROPIC_DEFAULT_MODELS } from "../providers/anthropic.js";
import { gptChat, listOpenAIModels, generateImage } from "../providers/openai.js";
import { logUsage } from "../db.js";

const MAX_MESSAGES = 200;
const MAX_CHARS = 400_000;
const EFFORTS = new Set(["low", "medium", "high", "xhigh", "max"]);

export function validateChat(body) {
  const { provider, messages, system } = body ?? {};
  if (provider !== "openai" && provider !== "anthropic") throw badRequest("provider must be 'openai' or 'anthropic'.");
  if (!Array.isArray(messages) || messages.length === 0) throw badRequest("messages must be a non-empty array.");
  if (messages.length > MAX_MESSAGES) throw badRequest(`At most ${MAX_MESSAGES} messages per request.`);
  let chars = typeof system === "string" ? system.length : 0;
  const clean = [];
  for (const m of messages) {
    if (!m || (m.role !== "user" && m.role !== "assistant") || typeof m.content !== "string") {
      throw badRequest("Each message needs a role of 'user' or 'assistant' and text content.");
    }
    if (!m.content.trim()) continue;
    chars += m.content.length;
    // Merge consecutive messages from the same side.
    const last = clean[clean.length - 1];
    if (last && last.role === m.role) last.content += `\n\n${m.content}`;
    else clean.push({ role: m.role, content: m.content });
  }
  if (chars > MAX_CHARS) throw badRequest("The conversation is too long. Start a new thread or shorten it.");
  if (!clean.length || clean[0].role !== "user") clean.unshift({ role: "user", content: "(conversation start)" });
  if (clean[clean.length - 1].role !== "user") throw badRequest("The last message must be from the user.");
  return clean;
}

export function aiRouter({ db, config, openai, anthropic }) {
  const router = express.Router();
  let modelCache = null;

  router.post(
    "/chat",
    asyncHandler(async (req, res) => {
      const messages = validateChat(req.body);
      const { provider } = req.body;
      const system = typeof req.body.system === "string" ? req.body.system.slice(0, 50_000) : undefined;
      const maxTokens = Math.min(Math.max(Number(req.body.maxTokens) || 8000, 256), 32000);
      const effort = EFFORTS.has(req.body.effort) ? req.body.effort : "high";
      let result;
      try {
        if (provider === "openai") {
          if (!openai) throw notConfigured("openai", "ChatGPT (OpenAI API key)");
          const model = typeof req.body.model === "string" && req.body.model ? req.body.model : config.openai.model;
          result = await gptChat(openai, { model, system, messages, maxTokens });
        } else {
          if (!anthropic) throw notConfigured("anthropic", "Claude (Anthropic API key)");
          const model = typeof req.body.model === "string" && req.body.model ? req.body.model : config.anthropic.model;
          result = await claudeChat(anthropic, { model, system, messages, maxTokens, effort });
        }
      } catch (e) {
        const err = upstreamError(provider === "openai" ? "OpenAI" : "Anthropic", e);
        logUsage(db, { provider, kind: "chat", model: req.body.model, ok: false, errorCode: err.code });
        throw err;
      }
      logUsage(db, {
        provider, kind: "chat", model: result.model, ok: true,
        inputTokens: result.usage.inputTokens, outputTokens: result.usage.outputTokens,
      });
      if (!result.text && !result.refused) {
        throw new ApiError(502, "empty_reply", "The AI returned an empty reply. Try again.");
      }
      res.json({ provider, ...result });
    }),
  );

  router.get(
    "/models",
    asyncHandler(async (req, res) => {
      if (modelCache && Date.now() - modelCache.at < 60 * 60_000 && !req.query.refresh) return res.json(modelCache.data);
      const data = {
        defaults: { openai: config.openai.model, anthropic: config.anthropic.model },
        openai: [],
        anthropic: [],
        errors: {},
      };
      if (openai) {
        try { data.openai = await listOpenAIModels(openai); } catch (e) { data.errors.openai = upstreamError("OpenAI", e).message; }
      }
      if (anthropic) {
        try { data.anthropic = await listClaudeModels(anthropic); } catch (e) {
          data.errors.anthropic = upstreamError("Anthropic", e).message;
          data.anthropic = ANTHROPIC_DEFAULT_MODELS;
        }
      }
      modelCache = { at: Date.now(), data };
      res.json(data);
    }),
  );

  router.post(
    "/image",
    asyncHandler(async (req, res) => {
      if (!openai) throw notConfigured("openai", "Image generation (OpenAI API key)");
      const prompt = String(req.body?.prompt ?? "").trim();
      if (!prompt) throw badRequest("Describe the image you want.");
      if (prompt.length > 8000) throw badRequest("The image description is too long.");
      const size = ["1024x1024", "1536x1024", "1024x1536", "auto"].includes(req.body?.size) ? req.body.size : "1536x1024";
      const quality = ["low", "medium", "high", "auto"].includes(req.body?.quality) ? req.body.quality : "high";
      const model = config.openai.imageModel;
      try {
        const out = await generateImage(openai, { model, prompt, size, quality });
        logUsage(db, { provider: "openai", kind: "image", model, ok: true, units: 1 });
        res.json({ ...out, model });
      } catch (e) {
        const err = upstreamError("OpenAI image generation", e);
        logUsage(db, { provider: "openai", kind: "image", model, ok: false, errorCode: err.code });
        throw err;
      }
    }),
  );

  return router;
}
