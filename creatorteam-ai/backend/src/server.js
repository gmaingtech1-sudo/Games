import { loadConfig } from "./config.js";
import { openDatabase } from "./db.js";
import { buildApp } from "./app.js";

const config = loadConfig();
const db = openDatabase(config.dataDir);
const app = buildApp({ config, db });

app.listen(config.port, () => {
  const yes = (v) => (v ? "configured" : "not configured");
  console.log(`CreatorTeam AI backend ${config.version} listening on port ${config.port}`);
  console.log(`Public address: ${config.publicBaseUrl}`);
  console.log(`  ChatGPT (OpenAI):      ${yes(config.openai.apiKey)}  model ${config.openai.model}`);
  console.log(`  Claude (Anthropic):    ${yes(config.anthropic.apiKey)}  model ${config.anthropic.model}`);
  console.log(`  ElevenLabs voices:     ${yes(config.elevenlabs.apiKey)}`);
  console.log(`  Google Veo video:      ${yes(config.gemini.apiKey)}  model ${config.gemini.videoModel}`);
  console.log(`  YouTube sign-in:       ${yes(config.google.clientId && config.google.clientSecret)}`);
  console.log(`  OAuth redirect URI:    ${config.google.redirectUri}`);
  if (config.accessCode.source === "generated") {
    console.log("");
    console.log("A new app access code was generated. Enter it in the app (Settings → Backend):");
    console.log(`    ${config.accessCode.value}`);
    console.log(`It is saved in ${config.accessCode.file}. Set APP_ACCESS_CODE to choose your own.`);
    if (process.env.RENDER) {
      console.log("Warning: on Render, set APP_ACCESS_CODE under Environment. Without a disk this code changes every time the server restarts.");
    }
  } else if (config.accessCode.source === "file") {
    console.log(`App access code: stored in ${config.accessCode.file}`);
  }
});

for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, () => {
    db.close();
    process.exit(0);
  });
}
