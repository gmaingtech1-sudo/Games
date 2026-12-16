# CreatorTeam AI backend

The server behind the CreatorTeam AI Android app. It keeps your API keys off the phone. The app signs in with an access code, and the backend calls OpenAI, Anthropic, ElevenLabs, Google Veo and YouTube for it.

Each service is optional. Anything you don't configure shows as **Awaiting setup** in the app.

## 1. Run it

Pick one.

### Render (online, easiest)

1. Make an account at [render.com](https://render.com). Signing up with GitHub is quickest.
2. **New → Blueprint**, connect the GitHub repository, choose the branch that has the `creatorteam-ai` folder, and set the **Blueprint path**:
   - `creatorteam-ai/backend/render-free.yaml` for the **free** plan. It sleeps after 15 minutes without use, so the first request after that takes about a minute. Restarts wipe its files: your phone stays signed in, but the YouTube connection and usage history are lost each time. Fine for the AI features.
   - `creatorteam-ai/backend/render.yaml` for the **Starter** plan (roughly $7 a month, needs a card). It stays awake and has a 1 GB disk at `/data`, so the YouTube connection is kept.
3. Render asks for the environment variables. Type your own **APP_ACCESS_CODE** (at least 12 characters; this is what you type into the app) and paste the API keys you have, such as **OPENAI_API_KEY**. Leave the rest empty; you can add them later under **Environment**. Render makes `TOKEN_ENCRYPTION_KEY` itself and tells the backend its own address, so you don't need `PUBLIC_BASE_URL`.
4. When the deploy finishes, copy the address at the top of the service page (like `https://creatorteam-ai-backend.onrender.com`) into the app.

#### Without a Blueprint (repository not connected to Render)

If the repository isn't in Render's list (for example it belongs to a different GitHub account), and it's public, create the service by hand:

1. **New → Web Service → Public Git Repository**, paste the repository's URL, and continue.
2. **Language:** Docker. **Branch:** the one with the `creatorteam-ai` folder. **Root Directory:** `creatorteam-ai/backend`. **Instance Type:** Free (or Starter, adding a 1 GB disk mounted at `/data` under **Advanced**).
3. **Environment variables:** `APP_ACCESS_CODE` (your own, at least 12 characters), `TOKEN_ENCRYPTION_KEY` (a long random string, 32 characters or more, that you never change afterwards) and your API keys, such as `OPENAI_API_KEY`.
4. **Deploy Web Service**, wait until it says **Live**, and copy its address into the app.

A service made this way doesn't update by itself when the code changes: use **Manual Deploy → Deploy latest commit**.

### Any Docker host

```sh
docker build -t creatorteam-backend creatorteam-ai/backend
docker run -d -p 8787:8787 -v creatorteam-data:/data --env-file .env creatorteam-backend
```

Put it behind HTTPS (most hosts do this for you). YouTube sign-in needs an `https://` address.

### Your own computer (free, for trying it out)

Needs Node.js 22.13 or newer.

```sh
cd creatorteam-ai/backend
cp .env.example .env     # then fill it in
npm install
npm start
```

In the app, use your computer's address on your home Wi-Fi, such as `http://192.168.1.20:8787`. The app allows plain `http://` only for local network addresses. YouTube sign-in won't work this way, because Google needs an `https://` redirect address.

## 2. Secrets

```sh
npm run access-code
```

This prints two lines. Put both into your host's environment settings:

- `APP_ACCESS_CODE` is what you type into the app, once per device.
- `TOKEN_ENCRYPTION_KEY` signs the app's sign-in tokens and encrypts the stored YouTube sign-in.

If you skip this, the backend makes both on first start, saves them in its data folder and prints the access code in its log.

## 3. Services

All settings are environment variables; see [`.env.example`](.env.example). Restart the backend after changing them. The startup log shows which services are configured.

| Variable | For | Where to get it, and what it costs |
| --- | --- | --- |
| `OPENAI_API_KEY` | ChatGPT, images, OpenAI voices | platform.openai.com → API keys. Add a payment method under Billing. Pay per use. **Not included in ChatGPT Plus or Pro.** |
| `ANTHROPIC_API_KEY` | Claude | console.anthropic.com → API keys, with credit added under Billing. Pay per use. **Not included in Claude.ai Pro or Max.** |
| `ELEVENLABS_API_KEY` | British voices, music, sound effects | elevenlabs.io → Settings → API keys. Uses your plan's quota; music may need a paid plan. |
| `GEMINI_API_KEY` | Veo video clips | aistudio.google.com/apikey. Billing must be enabled on the key's Google Cloud project. Charged per second of video. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | YouTube stats and editing | Google Cloud OAuth client (below). Free within the API quota. |
| `PUBLIC_BASE_URL` | YouTube sign-in | This backend's public `https://` address. Not needed on Render. |
| `DATA_DIR` | Database and secrets | A folder on a persistent disk (`/data` in Docker). |

`OPENAI_MODEL`, `OPENAI_IMAGE_MODEL`, `OPENAI_TTS_MODEL`, `ANTHROPIC_MODEL`, `ELEVENLABS_TTS_MODEL` and `VEO_MODEL` choose the models; the defaults are in `.env.example`. The app can also list the models your keys can use and switch between them in **Settings → Models**.

Claude requests turn on Anthropic's server-side fallback. If Claude's safety system declines a request, Anthropic can retry it on another Claude model, and the reply reports which model answered.

## 4. Connect YouTube

1. In [console.cloud.google.com](https://console.cloud.google.com), create a project.
2. **APIs & Services → Library**: enable **YouTube Data API v3** and **YouTube Analytics API**.
3. **OAuth consent screen**: choose **External**, fill in the app name and your email, and add your Google account as a test user.
4. **Credentials → Create credentials → OAuth client ID**, type **Web application**. Under *Authorised redirect URIs* add `PUBLIC_BASE_URL` followed by `/oauth/google/callback` (the startup log prints the exact address).
5. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` and restart.
6. In the app: **Channel → Connect YouTube**. Google warns that the app is unverified, because it's yours. Tap **Advanced → Go to CreatorTeam AI**.

While the consent screen is in **Testing**, Google ends the connection after 7 days. Click **Publish app** on the consent screen to keep it connected. You don't need Google's verification for your own use.

Connecting asks only for read-only access (`youtube.readonly`, `yt-analytics.readonly`). **Allow editing** in the app asks separately for `youtube.force-ssl`, which lets it update a video's title, description, tags and thumbnail. It only does that when you press Apply and confirm. Custom thumbnails also need a verified channel (youtube.com/verify).

## Security

- Provider keys exist only in the backend's environment. The app never receives them.
- The access code is exchanged for a session token signed with a key derived from `TOKEN_ENCRYPTION_KEY` and the access code. The backend stores only a hash of the token, and the app keeps it encrypted with the Android Keystore. Sessions can be listed and signed out from the app.
- Because tokens are signed, a phone stays signed in even if the host loses its files (a free instance restarting). The flip side: on a host without a disk, a device you signed out can get back in after a restart. **Changing `APP_ACCESS_CODE` signs every device out for good**, so do that if a phone is lost.
- Sign-in attempts are limited to 10 per 15 minutes per address. The API is limited to 120 requests a minute.
- The YouTube refresh token is encrypted (AES-256-GCM) with `TOKEN_ENCRYPTION_KEY`. The OAuth flow uses PKCE and a one-time state.
- Usage is logged by type, model, token count and success, never by content.

## API

Everything under `/v1` needs `Authorization: Bearer <session token>`.

| Endpoint | What it does |
| --- | --- |
| `GET /health` | Liveness check (no sign-in) |
| `POST /v1/auth/login`, `POST /v1/auth/logout` | Exchange the access code for a session; sign out |
| `GET /v1/auth/sessions`, `DELETE /v1/auth/sessions/:id` | List and revoke signed-in devices |
| `GET /v1/status`, `GET /v1/usage` | Which services are configured; request counts |
| `POST /v1/ai/chat`, `GET /v1/ai/models` | ChatGPT or Claude replies; available models |
| `POST /v1/ai/image` | OpenAI image generation |
| `GET /v1/media/voices`, `POST /v1/media/tts` | Voice list; narration audio (OpenAI or ElevenLabs) |
| `POST /v1/media/music`, `POST /v1/media/sfx` | ElevenLabs music and sound effects |
| `POST /v1/media/video/jobs`, `GET /v1/media/video/jobs/:id`, `GET …/content` | Start a Veo clip, check it, download it |
| `GET /v1/youtube/status`, `POST /v1/youtube/connect`, `POST /v1/youtube/disconnect` | YouTube connection |
| `GET /v1/youtube/channel`, `GET /v1/youtube/videos` | Channel and video statistics |
| `GET /v1/youtube/analytics/daily`, `/analytics/videos`, `/analytics/retention` | YouTube Analytics reports |
| `PATCH /v1/youtube/videos/:id`, `POST /v1/youtube/videos/:id/thumbnail` | Update a video's details or thumbnail (needs Allow editing) |
| `GET /oauth/google/callback` | Google's redirect after you approve access |

## Tests

```sh
npm test
```

The tests run the real server against mock versions of every provider, so they need no keys and make no paid requests.
