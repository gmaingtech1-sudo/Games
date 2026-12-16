import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { loadConfig } from "../src/config.js";
import { openDatabase } from "../src/db.js";
import { buildApp } from "../src/app.js";
import { startMockUpstream } from "./mock-upstream.js";

const ACCESS = "TEST-CODE-1234-ABCD";
let upstream, server, base, token, db;
const quietLog = { error: () => {} };

function makeApp(overrides = {}) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "ctai-"));
  const config = loadConfig({
    dataDir,
    accessCode: ACCESS,
    encryptionKey: "unit-test-key",
    port: 0,
    publicBaseUrl: "https://backend.example.com",
    ...overrides,
  });
  config.openai.model = "gpt-6.3-astra";
  config.gemini.videoModel = "veo-test";
  const database = openDatabase(dataDir, ":memory:");
  return { app: buildApp({ config, db: database, log: quietLog }), db: database, config };
}

async function call(method, p, { body, auth = true, raw = false } = {}) {
  const res = await fetch(`${base}${p}`, {
    method,
    headers: { ...(body ? { "content-type": "application/json" } : {}), ...(auth && token ? { authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    redirect: "manual",
  });
  if (raw) return res;
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data, headers: res.headers };
}

before(async () => {
  upstream = await startMockUpstream();
  const built = makeApp({
    openaiKey: "test-openai",
    openaiBaseUrl: `${upstream.base}/v1`,
    anthropicKey: "test-anthropic",
    anthropicBaseUrl: upstream.base,
    elevenlabsKey: "test-eleven",
    elevenlabsBaseUrl: upstream.base,
    geminiKey: "test-gemini",
    geminiBaseUrl: upstream.base,
    googleClientId: "client-id",
    googleClientSecret: "client-secret",
    googleAuthUrl: "https://accounts.example.com/auth",
    googleTokenUrl: `${upstream.base}/token`,
    googleRevokeUrl: `${upstream.base}/revoke`,
    youtubeApi: `${upstream.base}/yt`,
    analyticsApi: `${upstream.base}/yta`,
    youtubeUploadApi: `${upstream.base}/ytu`,
  });
  db = built.db;
  await new Promise((resolve) => {
    server = built.app.listen(0, "127.0.0.1", resolve);
  });
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server?.close();
  await upstream?.close();
});

test("health check needs no sign-in", async () => {
  const r = await call("GET", "/health", { auth: false });
  assert.equal(r.status, 200);
  assert.equal(r.data.ok, true);
});

test("API refuses requests without a session", async () => {
  const r = await call("GET", "/v1/status", { auth: false });
  assert.equal(r.status, 401);
  assert.equal(r.data.error.code, "unauthorized");
});

test("wrong access code is rejected", async () => {
  const r = await call("POST", "/v1/auth/login", { auth: false, body: { accessCode: "nope-nope-nope", deviceName: "Pixel" } });
  assert.equal(r.status, 401);
  assert.equal(r.data.error.code, "wrong_access_code");
});

test("sign in with the access code (case and spaces ignored)", async () => {
  const r = await call("POST", "/v1/auth/login", { auth: false, body: { accessCode: " test-code-1234-abcd ", deviceName: "Pixel 9" } });
  assert.equal(r.status, 200);
  assert.ok(r.data.token.length > 30);
  token = r.data.token;
  const stored = db.prepare("SELECT token_hash FROM sessions").all();
  assert.ok(stored.every((s) => s.token_hash !== token), "token must be stored hashed");
});

test("status reports which services are configured, never the keys", async () => {
  const r = await call("GET", "/v1/status");
  assert.equal(r.status, 200);
  assert.equal(r.data.services.openai.configured, true);
  assert.equal(r.data.services.anthropic.configured, true);
  assert.equal(r.data.services.youtube.connected, false);
  assert.ok(!JSON.stringify(r.data).includes("test-openai"));
  assert.ok(!JSON.stringify(r.data).includes("test-anthropic"));
});

test("chat with Claude", async () => {
  const r = await call("POST", "/v1/ai/chat", {
    body: { provider: "anthropic", system: "You are Claude.", messages: [{ role: "user", content: "Review this script" }], effort: "high" },
  });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.text, "Claude says: Review this script");
  assert.equal(r.data.model, "claude-opus-5-5");
  assert.equal(r.data.usage.outputTokens, 7);
  const sent = upstream.calls.filter((c) => c.path === "/v1/messages").at(-1);
  assert.deepEqual(sent.body.thinking, { type: "adaptive" });
  assert.equal(sent.body.output_config.effort, "high");
  assert.equal(sent.body.fallbacks, "default");
  assert.match(sent.headers["anthropic-beta"], /server-side-fallback-2026-07-01/);
  assert.equal(sent.body.temperature, undefined);
});

test("a Claude refusal is reported, not hidden", async () => {
  const r = await call("POST", "/v1/ai/chat", { body: { provider: "anthropic", messages: [{ role: "user", content: "REFUSE please" }] } });
  assert.equal(r.status, 200);
  assert.equal(r.data.refused, true);
  assert.equal(r.data.refusalExplanation, "Declined in test");
});

test("chat with ChatGPT merges consecutive turns", async () => {
  const r = await call("POST", "/v1/ai/chat", {
    body: { provider: "openai", messages: [{ role: "user", content: "Owner: plan" }, { role: "user", content: "Write ideas" }] },
  });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.match(r.data.text, /^ChatGPT says: Owner: plan/);
  const sent = upstream.calls.filter((c) => c.path === "/v1/responses").at(-1);
  assert.equal(sent.body.input.length, 1);
  assert.equal(sent.body.model, "gpt-6.3-astra");
});

test("chat validation errors are clear", async () => {
  let r = await call("POST", "/v1/ai/chat", { body: { provider: "bard", messages: [{ role: "user", content: "x" }] } });
  assert.equal(r.status, 400);
  r = await call("POST", "/v1/ai/chat", { body: { provider: "openai", messages: [{ role: "user", content: "x" }, { role: "assistant", content: "y" }] } });
  assert.equal(r.status, 400);
  assert.match(r.data.error.message, /last message/);
});

test("model list comes from the providers", async () => {
  const r = await call("GET", "/v1/ai/models");
  assert.equal(r.status, 200);
  assert.ok(r.data.openai.some((m) => m.id === "gpt-6.3-astra"));
  assert.ok(!r.data.openai.some((m) => m.id === "gpt-image-2"));
  assert.ok(r.data.anthropic.some((m) => m.id === "claude-opus-5-5"));
});

test("image generation returns base64 PNG", async () => {
  const r = await call("POST", "/v1/ai/image", { body: { prompt: "A nebula", size: "1536x1024" } });
  assert.equal(r.status, 200);
  assert.equal(Buffer.from(r.data.base64, "base64").toString(), "PNGDATA");
});

test("ElevenLabs voices list British voices first", async () => {
  const r = await call("GET", "/v1/media/voices?provider=elevenlabs");
  assert.equal(r.status, 200);
  assert.deepEqual(r.data.voices.slice(0, 2).map((v) => v.name).sort(), ["Alice", "George"]);
  assert.equal(r.data.voices.find((v) => v.name === "Sarah").british, false);
});

test("text-to-speech returns MP3 audio", async () => {
  const res = await call("POST", "/v1/media/tts", { raw: true, body: { provider: "elevenlabs", voice: "v1", text: "Hello from orbit." } });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("content-type"), "audio/mpeg");
  assert.equal(Buffer.from(await res.arrayBuffer()).toString(), "MP3:/v1/text-to-speech/v1");
  const openaiRes = await call("POST", "/v1/media/tts", { raw: true, body: { provider: "openai", voice: "fable", text: "Hello." } });
  assert.equal(openaiRes.status, 200);
  const sent = upstream.calls.filter((c) => c.path === "/v1/audio/speech").at(-1);
  assert.match(sent.body.instructions, /British English/);
});

test("music and sound effects", async () => {
  let res = await call("POST", "/v1/media/music", { raw: true, body: { prompt: "ambient space", lengthMs: 20000 } });
  assert.equal(res.status, 200);
  res = await call("POST", "/v1/media/sfx", { raw: true, body: { text: "rocket launch", durationSeconds: 4 } });
  assert.equal(res.status, 200);
  const sent = upstream.calls.filter((c) => c.path === "/v1/music").at(-1);
  assert.equal(sent.body.music_length_ms, 20000);
  assert.equal(sent.body.force_instrumental, true);
});

test("video job: start, poll, download", async () => {
  const start = await call("POST", "/v1/media/video/jobs", { body: { prompt: "Saturn rings flyby", durationSeconds: 8 } });
  assert.equal(start.status, 200, JSON.stringify(start.data));
  const id = start.data.jobId;
  let st = await call("GET", `/v1/media/video/jobs/${id}`);
  assert.equal(st.data.status, "running");
  st = await call("GET", `/v1/media/video/jobs/${id}`);
  assert.equal(st.data.status, "succeeded");
  const dl = await call("GET", `/v1/media/video/jobs/${id}/content`, { raw: true });
  assert.equal(dl.status, 200);
  assert.equal(Buffer.from(await dl.arrayBuffer()).toString(), "MP4DATA");
  const bad = await call("GET", `/v1/media/video/jobs/${Buffer.from("../../etc").toString("base64url")}`);
  assert.equal(bad.status, 400);
});

test("YouTube is reported as not connected before OAuth", async () => {
  const r = await call("GET", "/v1/youtube/channel");
  assert.equal(r.status, 409);
  assert.equal(r.data.error.code, "youtube_not_connected");
});

test("YouTube OAuth connect flow with PKCE", async () => {
  const r = await call("POST", "/v1/youtube/connect", { body: { access: "read" } });
  assert.equal(r.status, 200);
  const auth = new URL(r.data.authUrl);
  assert.equal(auth.searchParams.get("redirect_uri"), "https://backend.example.com/oauth/google/callback");
  assert.equal(auth.searchParams.get("access_type"), "offline");
  assert.equal(auth.searchParams.get("code_challenge_method"), "S256");
  const state = auth.searchParams.get("state");

  const bad = await call("GET", `/oauth/google/callback?state=wrong&code=good-code`, { auth: false });
  assert.equal(bad.status, 400);

  const cb = await call("GET", `/oauth/google/callback?state=${state}&code=good-code`, { auth: false });
  assert.equal(cb.status, 200, cb.data);
  assert.match(cb.data, /creatorteam:\/\/oauth\/youtube\?status=ok/);
  const reuse = await call("GET", `/oauth/google/callback?state=${state}&code=good-code`, { auth: false });
  assert.equal(reuse.status, 400, "a state can only be used once");

  const row = db.prepare("SELECT * FROM google_tokens").get();
  assert.ok(!row.encrypted_refresh_token.includes("rt-1"), "refresh token must be encrypted at rest");
  assert.equal(row.channel_title, "Space To Scale TV");

  const status = await call("GET", "/v1/youtube/status");
  assert.equal(status.data.connected, true);
  assert.equal(status.data.writeAccess, false);
});

test("YouTube channel, videos and analytics", async () => {
  const ch = await call("GET", "/v1/youtube/channel");
  assert.equal(ch.status, 200);
  assert.equal(ch.data.subscriberCount, 1234);
  const vids = await call("GET", "/v1/youtube/videos?limit=10");
  assert.equal(vids.data.videos.length, 2);
  assert.equal(vids.data.videos[0].durationSec, 750);
  const daily = await call("GET", "/v1/youtube/analytics/daily?startDate=2026-12-01&endDate=2026-12-02");
  assert.equal(daily.status, 200, JSON.stringify(daily.data));
  assert.equal(daily.data.rows.length, 2);
  assert.equal(daily.data.reachAvailable, true);
  assert.equal(daily.data.rows[0].views, 1);
  assert.equal(daily.data.rows[0].impressions, 1);
  const videos = await call("GET", "/v1/youtube/analytics/videos");
  assert.equal(videos.data.videos[0].title, "Video vidA");
  const ret = await call("GET", "/v1/youtube/analytics/retention?videoId=vidA123");
  assert.equal(ret.data.points.length, 3);
});

test("missing thumbnail CTR metrics degrade gracefully", async () => {
  upstream.state.analyticsReachFails = true;
  const daily = await call("GET", "/v1/youtube/analytics/daily");
  upstream.state.analyticsReachFails = false;
  assert.equal(daily.status, 200);
  assert.equal(daily.data.reachAvailable, false);
  assert.equal(daily.data.rows[0].ctr, null);
  assert.ok(daily.data.reachError);
});

test("editing a video needs the extra YouTube permission", async () => {
  const r = await call("PATCH", "/v1/youtube/videos/vidA", { body: { title: "New title" } });
  assert.equal(r.status, 403);
  assert.equal(r.data.error.code, "youtube_permission_needed");
});

test("thumbnails upload to YouTube once editing is allowed", async () => {
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64, 1)]);
  const send = (id, bytes, type = "image/png") => fetch(`${base}/v1/youtube/videos/${id}/thumbnail`, {
    method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": type }, body: bytes,
  }).then(async (r) => ({ status: r.status, data: await r.json() }));

  const denied = await send("vidA123", png);
  assert.equal(denied.status, 403);
  assert.equal(denied.data.error.code, "youtube_permission_needed");

  const original = db.prepare("SELECT scopes FROM google_tokens WHERE id = 1").get().scopes;
  db.prepare("UPDATE google_tokens SET scopes = ? WHERE id = 1").run(`${original} https://www.googleapis.com/auth/youtube.force-ssl`);
  try {
    const ok = await send("vidA123", png);
    assert.equal(ok.status, 200);
    assert.equal(ok.data.thumbnailUrl, "https://i.ytimg.com/vi/x/hqdefault.jpg");
    const up = upstream.calls.findLast((c) => c.path === "/ytu/thumbnails/set");
    assert.equal(up.query.videoId, "vidA123");
    assert.equal(up.query.uploadType, "media");
    assert.equal(up.headers["content-type"], "image/png");
    assert.equal(up.bytes, png.length);

    const mismatch = await send("vidA123", png, "image/jpeg");
    assert.equal(mismatch.status, 400);
    const tooBig = await send("vidA123", Buffer.concat([png, Buffer.alloc(2 * 1024 * 1024)]));
    assert.equal(tooBig.status, 413);
    const unverified = await send("unverified1", png);
    assert.equal(unverified.status, 403);
    assert.equal(unverified.data.error.code, "youtube_thumbnail_not_allowed");
  } finally {
    db.prepare("UPDATE google_tokens SET scopes = ? WHERE id = 1").run(original);
  }
});

test("usage summary counts requests", async () => {
  const r = await call("GET", "/v1/usage?days=7");
  assert.equal(r.status, 200);
  const chat = r.data.items.find((i) => i.provider === "anthropic" && i.kind === "chat");
  assert.ok(chat.requests >= 2);
});

test("disconnect YouTube revokes the token", async () => {
  const r = await call("POST", "/v1/youtube/disconnect");
  assert.equal(r.status, 200);
  assert.ok(upstream.calls.some((c) => c.path === "/revoke" && c.body.token === "rt-1"));
  const status = await call("GET", "/v1/youtube/status");
  assert.equal(status.data.connected, false);
});

test("sessions can be listed and revoked", async () => {
  const other = await call("POST", "/v1/auth/login", { auth: false, body: { accessCode: ACCESS, deviceName: "Tablet" } });
  const list = await call("GET", "/v1/auth/sessions");
  assert.equal(list.data.sessions.length, 2);
  const tablet = list.data.sessions.find((s) => s.deviceName === "Tablet");
  assert.equal((await call("DELETE", `/v1/auth/sessions/${tablet.id}`)).status, 200);
  const res = await fetch(`${base}/v1/status`, { headers: { authorization: `Bearer ${other.data.token}` } });
  assert.equal(res.status, 401);
});

async function listen(app) {
  const srv = await new Promise((resolve) => { const s = app.listen(0, "127.0.0.1", () => resolve(s)); });
  return { srv, url: `http://127.0.0.1:${srv.address().port}` };
}

test("sign-ins survive a server that lost its database, but not a new access code", async () => {
  const first = await listen(makeApp({}).app);
  const login = await (await fetch(`${first.url}/v1/auth/login`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ accessCode: ACCESS, deviceName: "Galaxy" }),
  })).json();
  first.srv.close();
  assert.match(login.token, /^ct1\./);

  // Same secrets, empty database: like a free host that restarted.
  const restarted = await listen(makeApp({}).app);
  const auth = { authorization: `Bearer ${login.token}` };
  assert.equal((await fetch(`${restarted.url}/v1/status`, { headers: auth })).status, 200);
  const sessions = await (await fetch(`${restarted.url}/v1/auth/sessions`, { headers: auth })).json();
  assert.equal(sessions.sessions.length, 1);
  assert.equal(sessions.sessions[0].current, true);
  // Signing out still works, and the token stays refused afterwards.
  assert.equal((await fetch(`${restarted.url}/v1/auth/logout`, { method: "POST", headers: auth })).status, 200);
  assert.equal((await fetch(`${restarted.url}/v1/status`, { headers: auth })).status, 401);
  restarted.srv.close();

  // A changed access code signs every device out.
  const newCode = await listen(makeApp({ accessCode: "ANOTHER-CODE-9876" }).app);
  assert.equal((await fetch(`${newCode.url}/v1/status`, { headers: auth })).status, 401);
  newCode.srv.close();

  // A token with a forged signature is refused.
  const other = await listen(makeApp({}).app);
  const forged = login.token.slice(0, -4) + (login.token.endsWith("AAAA") ? "BBBB" : "AAAA");
  assert.equal((await fetch(`${other.url}/v1/status`, { headers: { authorization: `Bearer ${forged}` } })).status, 401);
  other.srv.close();
});

test("a lone dash in a setting counts as not set", () => {
  const saved = { ...process.env };
  try {
    process.env.ANTHROPIC_API_KEY = " - ";
    process.env.OPENAI_API_KEY = "sk-real";
    const cfg = loadConfig({ dataDir: fs.mkdtempSync(path.join(os.tmpdir(), "ctai-")), accessCode: ACCESS, encryptionKey: "k" });
    assert.equal(cfg.anthropic.apiKey, undefined);
    assert.equal(cfg.openai.apiKey, "sk-real");
  } finally {
    process.env = saved;
  }
});

test("Render's address is used when PUBLIC_BASE_URL is not set", () => {
  const saved = { ...process.env };
  try {
    delete process.env.PUBLIC_BASE_URL;
    process.env.RENDER_EXTERNAL_URL = "https://my-backend.onrender.com/";
    const cfg = loadConfig({ dataDir: fs.mkdtempSync(path.join(os.tmpdir(), "ctai-")), accessCode: ACCESS, encryptionKey: "k" });
    assert.equal(cfg.publicBaseUrl, "https://my-backend.onrender.com");
    assert.equal(cfg.google.redirectUri, "https://my-backend.onrender.com/oauth/google/callback");
  } finally {
    process.env = saved;
  }
});

test("services without keys say they need configuring", async () => {
  const bare = makeApp({});
  const srv = await new Promise((resolve) => { const s = bare.app.listen(0, "127.0.0.1", () => resolve(s)); });
  const b = `http://127.0.0.1:${srv.address().port}`;
  const login = await (await fetch(`${b}/v1/auth/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ accessCode: ACCESS }) })).json();
  const res = await fetch(`${b}/v1/ai/chat`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${login.token}` },
    body: JSON.stringify({ provider: "anthropic", messages: [{ role: "user", content: "hi" }] }),
  });
  const data = await res.json();
  assert.equal(res.status, 503);
  assert.equal(data.error.code, "service_not_configured");
  assert.equal(data.error.service, "anthropic");
  const yt = await fetch(`${b}/v1/youtube/connect`, { method: "POST", headers: { authorization: `Bearer ${login.token}` } });
  assert.equal((await yt.json()).error.service, "youtube");
  srv.close();
});
