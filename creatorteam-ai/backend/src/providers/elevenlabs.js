// ElevenLabs: narration voices, music and sound effects (needs an ElevenLabs account).
import { httpBinary, httpJson } from "./http.js";

function headers(config) {
  return { "xi-api-key": config.elevenlabs.apiKey };
}

export async function listVoices(config) {
  const voices = [];
  let pageToken = null;
  for (let page = 0; page < 5; page++) {
    const qs = new URLSearchParams({ page_size: "100" });
    if (pageToken) qs.set("next_page_token", pageToken);
    const data = await httpJson(`${config.elevenlabs.baseURL}/v2/voices?${qs}`, { headers: headers(config) });
    for (const v of data.voices ?? []) {
      const labels = v.labels ?? {};
      voices.push({
        id: v.voice_id,
        name: v.name,
        gender: labels.gender ?? null,
        accent: labels.accent ?? null,
        age: labels.age ?? null,
        description: labels.description ?? v.description ?? null,
        useCase: labels.use_case ?? null,
        category: v.category ?? null,
        previewUrl: v.preview_url ?? null,
      });
    }
    if (!data.has_more || !data.next_page_token) break;
    pageToken = data.next_page_token;
  }
  return voices;
}

export function isBritish(voice) {
  return /brit|english|uk|london|scottish|irish|welsh|rp\b/i.test(`${voice.accent ?? ""} ${voice.description ?? ""}`);
}

export async function textToSpeech(config, { voiceId, text, modelId, stability, similarity, style, speed }) {
  const voice_settings = {};
  if (stability !== undefined) voice_settings.stability = stability;
  if (similarity !== undefined) voice_settings.similarity_boost = similarity;
  if (style !== undefined) voice_settings.style = style;
  if (speed !== undefined) voice_settings.speed = speed;
  const { buffer } = await httpBinary(
    `${config.elevenlabs.baseURL}/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
    {
      method: "POST",
      headers: headers(config),
      body: {
        text,
        model_id: modelId || config.elevenlabs.ttsModel,
        language_code: undefined,
        ...(Object.keys(voice_settings).length ? { voice_settings } : {}),
      },
    },
  );
  return buffer;
}

export async function composeMusic(config, { prompt, lengthMs, instrumental }) {
  const { buffer } = await httpBinary(`${config.elevenlabs.baseURL}/v1/music?output_format=mp3_44100_128`, {
    method: "POST",
    headers: headers(config),
    body: { prompt, music_length_ms: lengthMs, model_id: "music_v1", force_instrumental: !!instrumental },
    timeoutMs: 600_000,
  });
  return buffer;
}

export async function soundEffect(config, { text, durationSeconds, loop }) {
  const { buffer } = await httpBinary(`${config.elevenlabs.baseURL}/v1/sound-generation?output_format=mp3_44100_128`, {
    method: "POST",
    headers: headers(config),
    body: { text, ...(durationSeconds ? { duration_seconds: durationSeconds } : {}), loop: !!loop },
  });
  return buffer;
}
