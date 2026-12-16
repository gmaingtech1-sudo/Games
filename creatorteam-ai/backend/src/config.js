// Reads all configuration from environment variables. API keys are only ever
// read here, on the server; the Android app never sees them.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

// Empty values, and a lone "-" (for dashboards that won't accept an empty box), count as not set.
function env(name, fallback = undefined) {
  const v = process.env[name]?.trim();
  return v === undefined || v === "" || v === "-" ? fallback : v;
}

function trimSlash(url) {
  return url ? url.replace(/\/+$/, "") : url;
}

/**
 * Loads a secret from the environment or, if it is not set, from (or into) a
 * file in the data directory, so a fresh install works without extra setup and
 * keeps the same value across restarts.
 */
function persistentSecret(dataDir, envName, fileName, generate) {
  const fromEnv = env(envName);
  if (fromEnv) return { value: fromEnv, source: "env" };
  const file = path.join(dataDir, fileName);
  if (fs.existsSync(file)) {
    return { value: fs.readFileSync(file, "utf8").trim(), source: "file", file };
  }
  const value = generate();
  fs.writeFileSync(file, value + "\n", { mode: 0o600 });
  return { value, source: "generated", file };
}

export function generateAccessCode() {
  // 24 characters from an unambiguous alphabet, shown in groups of 4.
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(24);
  let code = "";
  for (let i = 0; i < 24; i++) {
    code += alphabet[bytes[i] % alphabet.length];
    if (i % 4 === 3 && i < 23) code += "-";
  }
  return code;
}

export function loadConfig(overrides = {}) {
  const dataDir = path.resolve(overrides.dataDir ?? env("DATA_DIR", "./data"));
  fs.mkdirSync(dataDir, { recursive: true });

  const accessCode = overrides.accessCode
    ? { value: overrides.accessCode, source: "override" }
    : persistentSecret(dataDir, "APP_ACCESS_CODE", "access-code.txt", generateAccessCode);
  if (accessCode.value.length < 12) {
    throw new Error("APP_ACCESS_CODE must be at least 12 characters long.");
  }
  const encryptionKey = overrides.encryptionKey
    ? { value: overrides.encryptionKey, source: "override" }
    : persistentSecret(dataDir, "TOKEN_ENCRYPTION_KEY", "encryption.key", () =>
        crypto.randomBytes(32).toString("base64"),
      );

  const port = Number(overrides.port ?? env("PORT", "8787"));
  // Render sets RENDER_EXTERNAL_URL, so PUBLIC_BASE_URL is only needed on other hosts.
  const publicBaseUrl = trimSlash(
    overrides.publicBaseUrl ?? env("PUBLIC_BASE_URL", env("RENDER_EXTERNAL_URL", `http://localhost:${port}`)),
  );

  const cfg = {
    version: "1.0.0",
    port,
    dataDir,
    publicBaseUrl,
    accessCode,
    encryptionKey: encryptionKey.value,
    trustProxy: (overrides.trustProxy ?? env("TRUST_PROXY", "1")) !== "0",
    appRedirectScheme: overrides.appRedirectScheme ?? env("APP_REDIRECT_URI", "creatorteam://oauth/youtube"),

    openai: {
      apiKey: overrides.openaiKey ?? env("OPENAI_API_KEY"),
      baseURL: overrides.openaiBaseUrl ?? env("OPENAI_BASE_URL"),
      model: env("OPENAI_MODEL", "gpt-6.3-astra"),
      imageModel: env("OPENAI_IMAGE_MODEL", "gpt-image-2"),
      ttsModel: env("OPENAI_TTS_MODEL", "gpt-4o-mini-tts"),
    },
    anthropic: {
      apiKey: overrides.anthropicKey ?? env("ANTHROPIC_API_KEY"),
      baseURL: overrides.anthropicBaseUrl ?? env("ANTHROPIC_BASE_URL"),
      model: env("ANTHROPIC_MODEL", "claude-opus-5-5"),
    },
    elevenlabs: {
      apiKey: overrides.elevenlabsKey ?? env("ELEVENLABS_API_KEY"),
      baseURL: trimSlash(overrides.elevenlabsBaseUrl ?? env("ELEVENLABS_BASE_URL", "https://api.elevenlabs.io")),
      ttsModel: env("ELEVENLABS_TTS_MODEL", "eleven_multilingual_v2"),
    },
    gemini: {
      apiKey: overrides.geminiKey ?? env("GEMINI_API_KEY"),
      baseURL: trimSlash(overrides.geminiBaseUrl ?? env("GEMINI_BASE_URL", "https://generativelanguage.googleapis.com")),
      videoModel: env("VEO_MODEL", "veo-3.1-generate-preview"),
    },
    google: {
      clientId: overrides.googleClientId ?? env("GOOGLE_CLIENT_ID"),
      clientSecret: overrides.googleClientSecret ?? env("GOOGLE_CLIENT_SECRET"),
      authUrl: overrides.googleAuthUrl ?? env("GOOGLE_AUTH_URL", "https://accounts.google.com/o/oauth2/v2/auth"),
      tokenUrl: overrides.googleTokenUrl ?? env("GOOGLE_TOKEN_URL", "https://oauth2.googleapis.com/token"),
      revokeUrl: overrides.googleRevokeUrl ?? env("GOOGLE_REVOKE_URL", "https://oauth2.googleapis.com/revoke"),
      youtubeApi: trimSlash(overrides.youtubeApi ?? env("YOUTUBE_API_BASE", "https://www.googleapis.com/youtube/v3")),
      analyticsApi: trimSlash(overrides.analyticsApi ?? env("YOUTUBE_ANALYTICS_API_BASE", "https://youtubeanalytics.googleapis.com/v2")),
      uploadApi: trimSlash(overrides.youtubeUploadApi ?? env("YOUTUBE_UPLOAD_API_BASE", "https://www.googleapis.com/upload/youtube/v3")),
    },
  };
  cfg.google.redirectUri = `${cfg.publicBaseUrl}/oauth/google/callback`;
  return cfg;
}
