# NICKO for Android

NICKO, the pocket AI assistant, as a regular Android app. Download the APK, install it, and NICKO gets its own icon on your home screen. There's no app store involved.

**Download:** [`dist/nicko.apk`](dist/nicko.apk) (about 310 KB, version 1.0)

## Installing it

1. Open the APK on your phone, from your browser's downloads, the Files app, or wherever you saved it.
2. Android will say it can't install apps from that source. Tap **Settings**, turn on **Allow from this source**, and go back.
3. Tap **Install**. If Play Protect says it doesn't recognize the app, tap **More details → Install anyway**. It often warns about apps that don't come from the Play Store.
4. Open **NICKO** and paste your Claude API key. The web version's [README](../nicko/README.md#first-run-your-claude-api-key) explains how to get one.

Works on Android 7.0 and newer, as long as Android System WebView is up to date. The Play Store updates it automatically.

**Updating:** install a newer APK right over the old one. Your key, lists and notes stay, because every build is signed with the same key (`signing.keystore`). Uninstalling the app deletes them.

## What it can do on your phone

| Ask | What happens |
| --- | --- |
| "Call Mum", "Text Sam that I'm on my way" | NICKO finds them in your contacts. Then it opens the dialer, or Messages with the text written. You tap call or send yourself. |
| "Email the landlord about the boiler" | Opens your email app with the email written, ready to send. |
| "Wake me up at 7 on weekdays" | Sets a real alarm in your clock app. |
| "Put dinner with Jo on Friday at 7 in my calendar" | Opens your calendar with the event filled in. Tap save. |
| "Take me to the nearest petrol station" | Starts navigation in Maps. |
| "Open WhatsApp", "Play some Taylor Swift" | Opens any installed app, or plays music in your music app. |
| "Torch on", "Volume to 30%", "Open wifi settings" | Switches the torch, sets the media volume, opens a settings panel. |
| "How much battery have I got?" | Reads the battery level. |
| "Set a 10 minute timer", "Remind me at 5 to call the vet" | Rings in NICKO, and as a phone notification if NICKO is closed. |

Plus everything the web version does: questions, web search, to-dos, notes, memories and drafts. NICKO can't read your messages, emails, photos or notifications, and it never sends anything or places a call without you tapping.

### Permissions

Android asks for each permission the first time it's needed. You can change them any time in **Settings → Apps → NICKO**.

- **Microphone:** for voice typing. The phone's own speech recognizer does the listening.
- **Contacts:** only to look up a name you asked about. Only that person's numbers and emails go to Claude, never your whole contact list.
- **Notifications:** for timers and reminders while NICKO is closed. Android 13 and up asks first.
- These need no prompt: alarms (exact alarms, so timers ring on time), setting clock alarms, internet, and vibration.

## What's in it

The app is the web version from [`../nicko`](../nicko) running in a WebView, plus a native side for what a web page can't do:

- The app's files are inside the APK and are served from a private `https://appassets.androidplatform.net/` address. Only the requests to Claude and Google Fonts use the internet.
- Voice in and out use Android's `SpeechRecognizer` and `TextToSpeech`.
- Phone actions use standard Android intents: dial, send to, set alarm, insert a calendar event, navigation, launcher, share, and play from search. The exceptions are the torch (`CameraManager`) and volume (`AudioManager`).
- The page sends its list of upcoming timers and reminders whenever it changes. Each one becomes an `AlarmManager` alarm. If NICKO is closed when it goes off, a notification appears. Alarms are set again after a restart.
- The back button closes an alarm or the key screen, or goes back to Chat, before it leaves the app.

| File | What it does |
| --- | --- |
| `src/app/nicko/assistant/MainActivity.java` | The WebView, serving the app files, links, voice, phone actions, contacts and permissions (the `AndroidHost` bridge) |
| `src/app/nicko/assistant/AlertReceiver.java` | Schedules timer and reminder alarms and posts the notification when one goes off |
| `src/app/nicko/assistant/BootReceiver.java` | Sets the alarms again after the phone restarts |
| `AndroidManifest.xml` | App name, icon, permissions, and which other apps NICKO may see (speech, voices, launchers) |
| `res/` | Launcher icons (including the adaptive and themed icons), the notification icon and the theme |
| `build.sh` | Builds `dist/nicko.apk` |
| `signing.keystore` | The key the APK is signed with |
| `../nicko/js/host.js` | The page's side of the bridge |

## Building it

The build uses the Android command-line tools directly, with no Gradle or Android Studio. On Ubuntu or Debian:

```sh
sudo apt install openjdk-21-jdk-headless aapt dalvik-exchange zipalign apksigner android-sdk-platform-23 zip
./build.sh
```

`build.sh` copies the app in from `../nicko` each time, so after changing the app just run it again. To redraw the icons, run `python3 ../nicko/tools/make-icons.py`.

The code compiles against the Android 6.0 SDK (the newest one Ubuntu packages) and targets Android 14. Newer Android features, such as notification channels and the exact-alarm check, are reached by reflection, and only on phones that have them.
