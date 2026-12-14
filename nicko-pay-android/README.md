# Nicko Pay for Android

The Nicko Pay board game as a regular Android app: download the APK, install it, and it gets its own icon on your home screen. No app store needed.

**Download:** [`dist/nicko-pay.apk`](dist/nicko-pay.apk) (about 125 KB)

## Installing it

1. Open the APK on your phone (from your browser's downloads, the Files app, or wherever you downloaded it).
2. Android will say it can't install apps from that source. Tap **Settings**, turn on **Allow from this source**, and go back.
3. Tap **Install**. If Play Protect warns that it doesn't recognize the app, tap **More details → Install anyway**. It often warns about apps that don't come from the Play Store.
4. Open **Nicko Pay** from your home screen.

Works on Android 7.0 and newer, as long as Android System WebView is up to date (the Play Store updates it automatically).

**Updating:** install a newer APK right over the old one. Your saved game stays, because every build is signed with the same key (`signing.keystore`). Uninstalling the app deletes the saved game.

## What's in it

It's the same game as the web version in [`../nicko-pay`](../nicko-pay), packaged into a small native app:

- The game files are inside the APK and work without the internet. The app serves them to its WebView from a private `https://appassets.androidplatform.net/` address. Only the font comes from Google Fonts, and the game falls back to the phone's font without a connection.
- Your game and settings are saved in the app's own storage, at the start of every turn.
- The screen stays on while the app is open, so it doesn't go dark while someone is thinking.
- Vibration uses the phone's tuned click and tick effects on Android 10+.
- The back button closes a pop-up or opens the pause menu during a game, goes back from the setup screen, and leaves the app from the title screen.

| File | What it does |
| --- | --- |
| `src/app/nickopay/game/MainActivity.java` | The native side: WebView setup, serving the game files, saving, vibration, back button, pause/resume |
| `AndroidManifest.xml` | App name, icon, permissions (internet for the font, vibration), portrait screen |
| `res/` | Launcher icons (including the Android 8+ adaptive icon and the Android 13+ themed icon) and the dark theme |
| `build.sh` | Builds `dist/nicko-pay.apk` |
| `signing.keystore` | The key the APK is signed with |
| `../nicko-pay/js/host.js` | The game's side of the bridge (it looks for `window.AndroidHost`) |

## Building it

The build uses the Android command-line tools directly (no Gradle or Android Studio). On Ubuntu or Debian:

```sh
sudo apt install openjdk-21-jdk-headless aapt dalvik-exchange zipalign apksigner android-sdk-platform-23 zip
./build.sh
```

`build.sh` copies the game in from `../nicko-pay` each time, so after changing the game just run it again.

The code compiles against the Android 6.0 SDK (the newest one Ubuntu packages) and targets Android 14. Features from newer Android versions, like the tuned vibration effects, are used only on phones that have them.

### About the signing key

`signing.keystore` (password `nickopay`) is committed on purpose. It lets anyone who builds this project produce an update that installs over your existing app. That's fine for a personal app you install yourself. Before publishing to the Google Play Store, create a new private key and keep it out of the repository.
