// Claude, through the official Anthropic SDK.
import Anthropic from "@anthropic-ai/sdk";

// Models that accept the server-side refusal fallback parameter.
const FALLBACK_MODELS = new Set([
  "claude-opus-5-5",
  "claude-sonnet-5-5",
  "claude-opus-5",
  "claude-fable-5-2",
  "claude-fable-5-1",
]);

export const ANTHROPIC_DEFAULT_MODELS = [
  { id: "claude-opus-5-5", name: "Claude Opus 5.5 (most capable)" },
  { id: "claude-sonnet-5-5", name: "Claude Sonnet 5.5 (faster, cheaper)" },
  { id: "claude-haiku-5-5", name: "Claude Haiku 5.5 (fastest, cheapest)" },
];

export function createAnthropic(config) {
  if (!config.anthropic.apiKey) return null;
  return new Anthropic({
    apiKey: config.anthropic.apiKey,
    ...(config.anthropic.baseURL ? { baseURL: config.anthropic.baseURL } : {}),
    timeout: 10 * 60 * 1000,
  });
}

/**
 * Sends a conversation to Claude and returns the full reply. Uses streaming
 * under the hood so long scripts don't hit HTTP timeouts.
 */
export async function claudeChat(client, { model, system, messages, maxTokens, effort }) {
  const params = {
    model,
    max_tokens: maxTokens,
    messages,
    thinking: { type: "adaptive" },
    output_config: { effort },
  };
  if (system) params.system = system;
  if (FALLBACK_MODELS.has(model)) {
    // If a safety classifier declines, let the API retry on a suitable model.
    params.betas = ["server-side-fallback-2026-07-01"];
    params.fallbacks = "default";
  }
  const stream = client.beta.messages.stream(params);
  const message = await stream.finalMessage();

  const text = message.content
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("")
    .trim();
  const refused = message.stop_reason === "refusal";
  return {
    text,
    model: message.model,
    stopReason: message.stop_reason,
    refused,
    refusalExplanation: refused ? message.stop_details?.explanation ?? null : null,
    truncated: message.stop_reason === "max_tokens",
    usage: {
      inputTokens: message.usage?.input_tokens ?? 0,
      outputTokens: message.usage?.output_tokens ?? 0,
    },
  };
}

export async function listClaudeModels(client) {
  const ids = [];
  for await (const m of client.models.list({ limit: 100 })) {
    ids.push({ id: m.id, name: m.display_name || m.id });
  }
  return ids;
}
