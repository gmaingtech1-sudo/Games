// Google Veo video generation through the Gemini API (needs a Gemini API key
// with Veo access; billed per second of video).
import { httpBinary, httpJson } from "./http.js";

function headers(config) {
  return { "x-goog-api-key": config.gemini.apiKey };
}

export async function startVideo(config, { prompt, negativePrompt, aspectRatio, durationSeconds, resolution }) {
  const parameters = { aspectRatio, durationSeconds, resolution };
  if (negativePrompt) parameters.negativePrompt = negativePrompt;
  const op = await httpJson(
    `${config.gemini.baseURL}/v1beta/models/${encodeURIComponent(config.gemini.videoModel)}:predictLongRunning`,
    { method: "POST", headers: headers(config), body: { instances: [{ prompt }], parameters } },
  );
  if (!op?.name) throw new Error("Veo did not return an operation id.");
  return op.name;
}

export async function videoStatus(config, operationName) {
  const op = await httpJson(`${config.gemini.baseURL}/v1beta/${operationName}`, { headers: headers(config) });
  if (!op.done) return { status: "running" };
  if (op.error) return { status: "failed", error: op.error.message || "Video generation failed." };
  const samples = op.response?.generateVideoResponse?.generatedSamples ?? [];
  const uri = samples[0]?.video?.uri;
  if (!uri) {
    const filtered = op.response?.generateVideoResponse?.raiMediaFilteredReasons;
    return {
      status: "failed",
      error: filtered?.length ? `Veo blocked this video: ${filtered.join("; ")}` : "Veo finished without returning a video.",
    };
  }
  return { status: "succeeded", uri };
}

export async function downloadVideo(config, uri) {
  return httpBinary(uri, { headers: headers(config), timeoutMs: 600_000 });
}
