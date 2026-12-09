# NICKO

NICKO is a pocket AI assistant for your phone and your computer. Talk or type to it and it gets things done: it answers questions (it can search the web for news, weather and anything current), keeps your to-do list, sets timers and reminders, saves notes, remembers things about you, and writes texts and emails. In the Android app it can also call and text people from your contacts, set alarms in your clock app, add calendar events, start navigation, open apps, play music, and work the torch and volume.

NICKO's brain is Claude, by Anthropic. The app calls the Claude API straight from your phone using your own API key, which never leaves the device except to go to Anthropic.

It's plain HTML, CSS and JavaScript with no build step. The installable Android app is in [`../nicko-android`](../nicko-android), and the PC version is in [`../nicko-pc`](../nicko-pc).

## Getting it on your phone or computer

- **Android:** install the app from [`../nicko-android`](../nicko-android). That version has voice, phone actions and real notifications.
- **iPhone (or any phone):** host this folder on any https web server, such as GitHub Pages, and open it in Safari. Then tap **Share → Add to Home Screen**. It opens full screen with its own icon. In a browser, NICKO can't make calls, set phone alarms or open other apps, and timers only ring while it's open on screen.
- **Windows, Mac or Linux:** download [`NICKO-for-PC.zip`](../nicko-pc/dist/NICKO-for-PC.zip), unzip it and follow `READ ME FIRST.txt`. On Windows, **Install NICKO** adds it to the Start menu and desktop. It opens in its own Edge or Chrome window. If this folder is hosted on https, Chrome and Edge can also install it from the page, with **Me → Install NICKO**.

## First run: your Claude API key

1. Sign in or sign up at [platform.claude.com](https://platform.claude.com/settings/keys). This is the Claude Console, which is separate from the Claude app.
2. Create a key and copy it.
3. Paste it into NICKO and tap **Connect**. NICKO checks the key with a free lookup, without using any tokens.

API usage is billed to your Console account, separately from any Claude.ai subscription.

To change or remove the key, go to **Me → Settings**.

## Using it

- **Chat:** type, tap the mic, or tap NICKO's face to talk. Everything NICKO does shows under its reply as a card: a ticked action, a ready-to-send message, or a link. Removing something has an **Undo** button.
- **Today:** timers (with 1, 5, 10 and 25 minute shortcuts), reminders and your to-do list. The badge counts what's open.
- **Notes:** everything you've asked NICKO to note down, with search.
- **Me:** what NICKO remembers about you, and settings: **Fast** or **Smart** brain, reading replies aloud, notifications, your API key, and clearing the chat.

On a computer, press **Enter** to send and **Esc** to dismiss an alarm or stop NICKO talking or listening. The two panels sit side by side. Timers and reminders ring while NICKO's window is open, even minimised: the window title shows the alarm, and a desktop pop-up appears if notifications are on.

The face listens, thinks, talks and flashes its antenna when an alarm goes off.

## How it works

| File | What it does |
| --- | --- |
| `index.html`, `css/nicko.css` | The screen: header with the face and tabs, chat, Today, Notes, Me, first-run key setup |
| `js/app.js` | The lists, timers and alarms, the chat, NICKO's tools, and the instructions NICKO gets |
| `js/brain.js` | Talking to Claude: the streaming tool loop, the conversation history, errors and retries |
| `js/host.js` | What the device can do: the Android bridge, or the browser's own speech and notifications when there's no app |
| `js/vendor/anthropic-sdk.js` | The official Anthropic TypeScript SDK, bundled for the browser (MIT, see `anthropic-sdk.LICENSE`) |
| `sw.js`, `manifest.webmanifest`, `icons/` | Installing to a home screen and opening offline |
| `tools/build-sdk.sh` | Rebuilds the SDK bundle (`tools/build-sdk.sh 1.18.0` pins a version) |
| `tools/make-icons.py` | Draws the web, Android and Windows icons from the face (needs Pillow) |

About the Claude side:

- **Model:** `claude-opus-5-5` with adaptive thinking. **Fast** uses effort `low` for quick replies, and **Smart** uses `medium`.
- **Tools:** NICKO's own actions are client tools with `eager_input_streaming`. The app checks each tool's input against its schema before running it. Web search is the server-side `web_search_20260318` tool.
- **Refusal fallback:** requests opt in to server-side refusal fallback (`fallbacks: "default"`). If Claude Opus 5.5 declines a request, another Claude model can answer it inside the same call. When the answer comes back in the history, anything the declining model produced before the switch is left out, as the API requires.
- **Preserved thinking:** the history is append-only, thinking blocks included. The system prompt and tool list never change during a conversation. The time and your current lists go into a mid-conversation `system` message after each of your messages, and the lists are only resent when they change. As a safety net, requests set `prefix_mismatch_behavior: "drop_block"`.
- **Long chats:** once a chat gets long, NICKO starts a fresh conversation that opens with a short recap.
- **Failed turns:** a turn that fails part-way is rolled back, so the history only holds complete exchanges.
- **Cost:** prompt caching is on, which keeps repeat turns cheap.

Your key, chat, lists, notes and memories are stored only in this browser's or app's local storage.
