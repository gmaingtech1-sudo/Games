// A fake version of every outside service the backend talks to, so the tests
// exercise the real request/response code without API keys or network access.
import http from "node:http";

export function startMockUpstream() {
  const calls = [];
  const state = { analyticsReachFails: false, veoPolls: 0 };

  const server = http.createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const rawBuf = Buffer.concat(chunks);
    const raw = rawBuf.toString("utf8");
    let body = null;
    try { body = raw ? JSON.parse(raw) : null; } catch { body = Object.fromEntries(new URLSearchParams(raw)); }
    const url = new URL(req.url, "http://x");
    calls.push({ method: req.method, path: url.pathname, query: Object.fromEntries(url.searchParams), headers: req.headers, body, bytes: rawBuf.length });
    const json = (status, obj) => { res.writeHead(status, { "content-type": "application/json" }); res.end(JSON.stringify(obj)); };
    const p = url.pathname;

    // Anthropic Messages API (streaming)
    if (p === "/v1/messages" && req.method === "POST") {
      const anthropicKey = req.headers["x-api-key"] ?? (req.headers.authorization ?? "").replace(/^Bearer /, "");
      if (anthropicKey !== "test-anthropic") return json(401, { type: "error", error: { type: "authentication_error", message: "invalid x-api-key" } });
      const lastUser = body.messages[body.messages.length - 1].content;
      const text = String(lastUser).includes("REFUSE") ? "" : `Claude says: ${String(lastUser).slice(0, 40)}`;
      const stop = String(lastUser).includes("REFUSE") ? "refusal" : "end_turn";
      res.writeHead(200, { "content-type": "text/event-stream" });
      const ev = (type, data) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`);
      ev("message_start", { message: { id: "msg_1", type: "message", role: "assistant", model: body.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 12, output_tokens: 0 } } });
      if (text) {
        ev("content_block_start", { index: 0, content_block: { type: "text", text: "" } });
        ev("content_block_delta", { index: 0, delta: { type: "text_delta", text } });
        ev("content_block_stop", { index: 0 });
      }
      ev("message_delta", { delta: { stop_reason: stop, stop_sequence: null, ...(stop === "refusal" ? { stop_details: { type: "refusal", category: null, explanation: "Declined in test" } } : {}) }, usage: { output_tokens: 7 } });
      ev("message_stop", {});
      return res.end();
    }
    if (p === "/v1/models" && req.method === "GET" && req.headers["anthropic-version"]) {
      return json(200, { data: [{ id: "claude-opus-5-5", display_name: "Claude Opus 5.5", type: "model", created_at: "2026-01-01T00:00:00Z" }], has_more: false, first_id: "a", last_id: "a" });
    }

    // OpenAI
    if (p === "/v1/responses" && req.method === "POST") {
      if (req.headers.authorization !== "Bearer test-openai") return json(401, { error: { message: "Incorrect API key provided" } });
      const last = body.input[body.input.length - 1].content;
      return json(200, {
        id: "resp_1", object: "response", status: "completed", model: body.model,
        output: [{ type: "message", id: "m1", role: "assistant", status: "completed", content: [{ type: "output_text", text: `ChatGPT says: ${String(last).slice(0, 40)}`, annotations: [] }] }],
        usage: { input_tokens: 20, output_tokens: 9, total_tokens: 29 },
      });
    }
    if (p === "/v1/models" && req.method === "GET") {
      return json(200, { object: "list", data: [{ id: "gpt-6.3-astra", object: "model" }, { id: "gpt-image-2", object: "model" }, { id: "gpt-5.5", object: "model" }] });
    }
    if (p === "/v1/images/generations") {
      return json(200, { created: 1, data: [{ b64_json: Buffer.from("PNGDATA").toString("base64") }] });
    }
    if (p === "/v1/audio/speech") {
      res.writeHead(200, { "content-type": "audio/mpeg" });
      return res.end(Buffer.from("MP3-OPENAI"));
    }

    // ElevenLabs
    if (p === "/v2/voices") {
      return json(200, { voices: [
        { voice_id: "v1", name: "George", category: "premade", labels: { gender: "male", accent: "british" }, preview_url: "https://x/p.mp3" },
        { voice_id: "v2", name: "Sarah", category: "premade", labels: { gender: "female", accent: "american" } },
        { voice_id: "v3", name: "Alice", category: "premade", labels: { gender: "female", accent: "British" } },
      ], has_more: false });
    }
    if (p.startsWith("/v1/text-to-speech/") || p === "/v1/music" || p === "/v1/sound-generation") {
      if (req.headers["xi-api-key"] !== "test-eleven") return json(401, { detail: { message: "Invalid API key" } });
      res.writeHead(200, { "content-type": "audio/mpeg" });
      return res.end(Buffer.from(`MP3:${p}`));
    }

    // Gemini Veo
    if (p.endsWith(":predictLongRunning")) {
      return json(200, { name: "models/veo-test/operations/op123" });
    }
    if (p === "/v1beta/models/veo-test/operations/op123") {
      state.veoPolls++;
      if (state.veoPolls < 2) return json(200, { name: "models/veo-test/operations/op123", done: false });
      return json(200, { name: "x", done: true, response: { generateVideoResponse: { generatedSamples: [{ video: { uri: `http://127.0.0.1:${server.address().port}/files/video.mp4` } }] } } });
    }
    if (p === "/files/video.mp4") {
      res.writeHead(200, { "content-type": "video/mp4" });
      return res.end(Buffer.from("MP4DATA"));
    }

    // Google OAuth
    if (p === "/token") {
      if (body.grant_type === "authorization_code") {
        if (body.code !== "good-code" || !body.code_verifier) return json(400, { error: "invalid_grant", error_description: "Bad code" });
        return json(200, { access_token: "at-1", refresh_token: "rt-1", expires_in: 3600, scope: body.scope ?? "https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/yt-analytics.readonly" });
      }
      if (body.grant_type === "refresh_token") return json(200, { access_token: "at-2", expires_in: 3600 });
    }
    if (p === "/revoke") return json(200, {});

    // YouTube Data API
    if (p === "/yt/channels") {
      return json(200, { items: [{ id: "UC123", snippet: { title: "Space To Scale TV", thumbnails: { high: { url: "https://x/c.jpg" } } }, statistics: { subscriberCount: "1234", viewCount: "98765", videoCount: "42", hiddenSubscriberCount: false }, contentDetails: { relatedPlaylists: { uploads: "UU123" } } }] });
    }
    if (p === "/yt/playlistItems") {
      return json(200, { items: [{ contentDetails: { videoId: "vidA" } }, { contentDetails: { videoId: "vidB" } }] });
    }
    if (p === "/yt/videos" && req.method === "GET") {
      const ids = (url.searchParams.get("id") || "").split(",");
      return json(200, { items: ids.map((id, i) => ({ id, snippet: { title: `Video ${id}`, publishedAt: `2026-1${i}-01T00:00:00Z`, categoryId: "28", tags: ["space"] }, contentDetails: { duration: "PT12M30S" }, statistics: { viewCount: String(1000 * (i + 1)), likeCount: "50", commentCount: "5" }, status: { privacyStatus: "public" } })) });
    }
    if (p === "/yt/videos" && req.method === "PUT") {
      return json(200, { id: body.id, snippet: body.snippet });
    }

    if (p === "/ytu/thumbnails/set" && req.method === "POST") {
      if (url.searchParams.get("videoId") === "unverified1") {
        return json(403, { error: { message: "The authenticated user doesn't have permissions to upload and set custom video thumbnails.", errors: [{ reason: "forbidden" }] } });
      }
      return json(200, { items: [{ default: { url: "https://i.ytimg.com/vi/x/default.jpg" }, high: { url: "https://i.ytimg.com/vi/x/hqdefault.jpg" } }] });
    }

    // YouTube Analytics API
    if (p === "/yta/reports") {
      const metrics = url.searchParams.get("metrics");
      const dims = url.searchParams.get("dimensions");
      if (metrics.includes("videoThumbnailImpressions") && state.analyticsReachFails) {
        return json(400, { error: { message: "Unknown identifier (videoThumbnailImpressions)" } });
      }
      if (dims === "day") {
        const names = ["day", ...metrics.split(",")];
        return json(200, { columnHeaders: names.map((name) => ({ name })), rows: [["2026-12-01", ...metrics.split(",").map((_, i) => i + 1)], ["2026-12-02", ...metrics.split(",").map((_, i) => i + 2)]] });
      }
      if (dims === "video") {
        const names = ["video", ...metrics.split(",")];
        return json(200, { columnHeaders: names.map((name) => ({ name })), rows: [["vidA", ...metrics.split(",").map(() => 10)]] });
      }
      if (dims === "elapsedVideoTimeRatio") {
        return json(200, { columnHeaders: [{ name: "elapsedVideoTimeRatio" }, { name: "audienceWatchRatio" }, { name: "relativeRetentionPerformance" }], rows: [[0.01, 1.0, 0.6], [0.5, 0.45, 0.55], [1.0, 0.2, 0.5]] });
      }
    }
    json(404, { error: { message: `mock has no route for ${req.method} ${p}` } });
  });

  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const base = `http://127.0.0.1:${server.address().port}`;
      resolve({ base, calls, state, close: () => new Promise((r) => server.close(r)) });
    });
  });
}
