# CreatorTeam AI – Space To Scale TV

A native Android app for running the Space To Scale TV YouTube channel with an AI team. You direct the work. ChatGPT researches, plans and drafts. Claude reviews, improves and checks. Every suggestion waits for your approval.

**Download:** [`dist/creatorteam-ai.apk`](dist/creatorteam-ai.apk) (about 2.8 MB, Android 8.0 or newer)

**Walkthrough video:** [`docs/creatorteam-ai-tour.mp4`](docs/creatorteam-ai-tour.mp4) (1 minute, made from the app's screens with sample project data)

| | | | |
| --- | --- | --- | --- |
| ![Home](docs/screenshots/home.jpg) | ![AI team thread](docs/screenshots/thread.jpg) | ![Video studio](docs/screenshots/production.jpg) | ![Thumbnail editor](docs/screenshots/thumbnail.jpg) |
| ![Voice and media](docs/screenshots/media.jpg) | ![Performance analyser](docs/screenshots/analyser.jpg) | ![Settings](docs/screenshots/settings.jpg) | ![Welcome](docs/screenshots/onboarding.jpg) |

There are two parts:

- **The Android app** ([`android/`](android/)): Kotlin and Jetpack Compose, with everything saved on the phone in a Room database.
- **Your own backend** ([`backend/`](backend/)): a small Node.js server that you run. It holds your API keys and talks to OpenAI, Anthropic, ElevenLabs, Google Veo and YouTube for the app. **No API key is ever stored in the app.** The phone signs in to the backend with an access code instead.

The app is useful straight away without the backend. The AI features turn on as you connect each service. Until then they're labelled **Awaiting setup** and explain what's missing.

## Installing the APK

1. Open `creatorteam-ai.apk` on your phone (from your browser's downloads or the Files app).
2. Android will say it can't install apps from that source. Tap **Settings**, turn on **Allow from this source**, and go back.
3. Tap **Install**. If Play Protect says it doesn't recognise the app, tap **More details → Install anyway**. It often warns about apps that don't come from the Play Store.
4. Open **CreatorTeam AI**. The welcome tour explains the app and lets you connect your backend, or skip that for now.

**Updating:** install a newer APK over the old one and your work stays, because every build is signed with the same key. Uninstalling deletes the app's data, so use **Settings → Backup and data → Export backup** first.

**Permissions:** internet and network state only. No storage, camera, microphone, location or contacts permission. Photos come through Android's photo picker, which hands over only the picture you choose.

## What works without any setup

These work offline, with no accounts and nothing to pay:

- **Projects and tasks:** projects with status, target dates and progress; tasks assigned to you, ChatGPT or Claude, with deadlines, notes and documents; and a "what's next" list on the home screen.
- **Video studio:** production briefs with format, style (cinematic documentary, educational, space and astronomy, science, history, gaming, entertainment) and length (under 1 minute up to 20+ minutes), with targets for running time, narration words and scene count. You can write or paste each section yourself, edit the storyboard scene by scene, and work through a production checklist. Productions save as you go, so you can pick them up later.
- **Thumbnail creator:** a 1280×720 editor with space templates, text with outline, shadow and colour controls, shapes, and your own photos (drag, pinch and rotate). It has undo and redo, YouTube safe-area guides and a small-size preview. Export as PNG or JPEG to Pictures, to a file of your choice, or share it. It warns you when a file is over YouTube's 2 MB limit.
- **Phone voices:** narration read by your phone's own text-to-speech, saved as a WAV file. The app shows British English voices first if your phone has them. Android doesn't say which voices are male or female, so preview them.
- **Audio editor:** trim, change volume, fade, normalise and mix background music under narration, with automatic ducking.
- **Ambient music:** a few space ambience beds generated on the phone (free to use).
- **Performance analyser:** enter each video's views, likes, comments, subscribers gained, watch time, retention and click-through rate, or import YouTube Studio's CSV export. It compares each video with your channel and gives practical next steps.
- **Backup:** export everything to a file, restore it, or erase it.

## What needs the backend, and what each service costs

| Feature | Service | Account and cost |
| --- | --- | --- |
| ChatGPT in the AI team, scripts, ideas, titles, descriptions, tags; AI images; OpenAI voices | OpenAI API (`OPENAI_API_KEY`) | An API account at platform.openai.com with pay-as-you-go billing. **A ChatGPT Plus or Pro subscription does not include API access.** |
| Claude in the AI team: reviews, improvements, checks, scripts | Anthropic API (`ANTHROPIC_API_KEY`) | An account at console.anthropic.com with credit added. **A Claude.ai Pro or Max subscription does not include API access.** |
| Natural British English voices, voice previews, music, sound effects | ElevenLabs (`ELEVENLABS_API_KEY`) | Optional. A free plan exists with a small character quota; music may need a paid plan. |
| AI video clips (4 to 8 seconds each) | Google Veo through the Gemini API (`GEMINI_API_KEY`) | Optional. Needs billing enabled on the Google Cloud project, and is charged per second of video. |
| Channel stats, analytics, per-video performance, growth charts; applying titles, descriptions, tags and thumbnails | YouTube Data API and YouTube Analytics API (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`) | **Free** within Google's daily quota. Needs a Google Cloud project and your permission when you connect. |
| Running the backend | Render, any Docker host, or your own computer | Render's **free** plan is enough for the AI features (it sleeps when idle and forgets the YouTube connection on restart). Render Starter, roughly $7 a month, keeps YouTube connected. Your own computer on home Wi-Fi is free but can't do the YouTube sign-in. |

Things to know:

- **Video:** Veo makes short clips from a prompt, for B-roll and establishing shots. The app doesn't edit a whole documentary together. For that, the studio writes the script, scene-by-scene storyboard, narration, music and footage suggestions, and step-by-step editing instructions for your video editor. Video jobs show their real status from Google. A clip only appears in your library once it has actually been made and downloaded.
- **Claude fallback:** the backend turns on Anthropic's server-side fallback. If Claude's safety system declines a request, Anthropic can retry it on another Claude model instead of failing. Each reply shows the model that actually wrote it.
- **YouTube access is in two steps.** Connecting gives read-only access for stats. **Allow editing** asks Google for permission to change your videos. The app only changes a video after you press **Apply** and confirm. Custom thumbnails also need a verified channel (youtube.com/verify).
- **Google's 7-day limit:** while your Google Cloud consent screen is in *Testing*, Google ends the YouTube connection after 7 days. Click **Publish app** on the consent screen to stop that. You don't need Google's verification for your own use; you'll just see an "unverified app" warning when you connect.

## Setting up the backend

The full steps are in [`backend/README.md`](backend/README.md), and also in the app under **Settings → Setup guide**. In short:

1. Deploy `backend/` to Render (Blueprints `render-free.yaml` and `render.yaml` are included), to any Docker host, or run `npm install && npm start` on your computer.
2. Choose an access code (`APP_ACCESS_CODE`, at least 12 characters) and add the API keys for the services you want. On other hosts, `npm run access-code` makes the access code and encryption key for you.
3. In the app, go to **Settings → Your backend**, enter the backend's address and the access code, tap **Test address**, then **Sign in**. The **Services** card shows what's ready.
4. For YouTube, create a Google Cloud OAuth client and tap **Connect YouTube** in the app.

## How the AI team works

- **Team threads:** send a message to ChatGPT, Claude or both. With both, the answers are shown side by side to compare. You approve or reject each suggestion, and you can ask Claude to review or improve ChatGPT's work, or ChatGPT to revise it. Threads and decisions are saved.
- **Video studio:** each section (script, narration, intro and outro, titles, description, music, visuals and footage, editing) can be drafted by either AI. The other can review it, and you approve the result. A finished narration goes straight to the voice tools. Storyboards are generated scene by scene and stay editable.
- **Tasks:** tasks assigned to ChatGPT or Claude have a **Run** button, and the result is saved to the project's documents.
- **Growth tools:** title optimiser, description generator, tags and keywords, thumbnail text and an upload checklist, each with video data from YouTube when connected.

## Building it

Open `android/` in Android Studio, or build from the command line with JDK 17 or newer and the Android SDK:

```sh
cd android
./gradlew assembleRelease          # app/build/outputs/apk/release/app-release.apk
./gradlew testDebugUnitTest        # unit, Robolectric and screenshot tests
./gradlew recordRoborazziDebug     # screenshots in app/build/outputs/roborazzi/
```

To remake the walkthrough video (needs Python with numpy and Pillow, and ffmpeg):

```sh
./gradlew recordRoborazziDebug --tests '*VideoFramesTest'
python3 tools/make_tour_video.py app/build/outputs/video-frames ../docs/creatorteam-ai-tour.mp4
```

The backend needs Node.js 22.13 or newer:

```sh
cd backend
npm install
npm test
```

### About the signing key

`android/signing/release.jks` (password `creatorteam`) is committed on purpose, so anyone who builds this project can make an update that installs over your existing app. That's fine for a personal app you install yourself. Before publishing to the Google Play Store, create a new private key, keep it out of the repository, and point `android/keystore.properties` at it (`storeFile`, `storePassword`, `keyAlias`, `keyPassword`).

## Project layout

| Path | What it is |
| --- | --- |
| `android/app/src/main/java/com/spacetoscale/creatorteam/ui/` | Compose screens, navigation, theme and charts |
| `android/app/src/main/java/com/spacetoscale/creatorteam/data/` | Room database, repositories, backend client, secure token storage, backup |
| `android/app/src/main/java/com/spacetoscale/creatorteam/domain/` | Prompts, analyser, CSV import, checklists and text tools |
| `android/app/src/main/java/com/spacetoscale/creatorteam/thumbnail/` | Thumbnail document model, renderer and templates |
| `android/app/src/main/java/com/spacetoscale/creatorteam/media/` | WAV, audio editing and mixing, ambience generator, playback, saving to the phone |
| `android/app/src/test/` | Tests, including the screenshot tests |
| `backend/src/` | Express server: auth, AI, media and YouTube routes, SQLite database, provider clients |
| `backend/test/` | API tests against mock providers |
| `dist/creatorteam-ai.apk` | The signed app |
| [`PRIVACY.md`](PRIVACY.md) | Privacy policy |
| `android/FONT-LICENSE-space-grotesk.txt` | Licence for the Space Grotesk font used in the app (SIL Open Font License 1.1) |
