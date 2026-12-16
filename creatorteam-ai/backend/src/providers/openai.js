// ChatGPT models, image generation and text-to-speech through the official OpenAI SDK.
import OpenAI from "openai";

export function createOpenAI(config) {
  if (!config.openai.apiKey) return null;
  return new OpenAI({
    apiKey: config.openai.apiKey,
    ...(config.openai.baseURL ? { baseURL: config.openai.baseURL } : {}),
    timeout: 10 * 60 * 1000,
  });
}

export async function gptChat(client, { model, system, messages, maxTokens }) {
  const response = await client.responses.create({
    model,
    ...(system ? { instructions: system } : {}),
    input: messages.map((m) => ({ role: m.role, content: m.content })),
    max_output_tokens: maxTokens,
  });
  const text = (response.output_text ?? "").trim();
  return {
    text,
    model: response.model ?? model,
    stopReason: response.status === "incomplete" ? response.incomplete_details?.reason ?? "incomplete" : "end_turn",
    refused: false,
    refusalExplanation: null,
    truncated: response.status === "incomplete",
    usage: {
      inputTokens: response.usage?.input_tokens ?? 0,
      outputTokens: response.usage?.output_tokens ?? 0,
    },
  };
}

export async function listOpenAIModels(client) {
  const ids = [];
  for await (const m of client.models.list()) {
    if (/^(gpt-|o\d|chatgpt-)/.test(m.id) && !/(audio|realtime|transcribe|tts|image|search|embedding)/.test(m.id)) {
      ids.push({ id: m.id, name: m.id });
    }
  }
  ids.sort((a, b) => b.id.localeCompare(a.id));
  return ids;
}

export async function generateImage(client, { model, prompt, size, quality }) {
  const result = await client.images.generate({ model, prompt, size, quality, n: 1 });
  const item = result.data?.[0];
  if (!item?.b64_json) throw new Error("The image service returned no image.");
  return { base64: item.b64_json, revisedPrompt: item.revised_prompt ?? null, mime: "image/png" };
}

export const OPENAI_VOICES = [
  "alloy", "ash", "ballad", "coral", "echo", "fable", "onyx", "nova", "sage", "shimmer", "verse",
];

export async function openaiSpeech(client, { model, voice, text, instructions, speed }) {
  const response = await client.audio.speech.create({
    model,
    voice,
    input: text,
    response_format: "mp3",
    ...(instructions ? { instructions } : {}),
    ...(speed ? { speed } : {}),
  });
  return Buffer.from(await response.arrayBuffer());
}
