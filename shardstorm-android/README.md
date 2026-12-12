# Shardstorm for Android

The Shardstorm neon arena game as a regular Android app: download the APK, install it, and it gets its own icon on your home screen. No app store, no ads, no internet needed.

**Download:** [`dist/shardstorm.apk`](dist/shardstorm.apk) (about 440 KB, version 1.0)

## Installing it

1. Open the APK on your phone (from your browser's downloads, the Files app, or wherever you downloaded it).
2. Android will say it can't install apps from that source. Tap **Settings**, turn on **Allow from this source**, and go back.
3. Tap **Install**. If Play Protect warns that it doesn't recognize the app, tap **More details → Install anyway**. It often warns about apps that don't come from the Play Store.
4. Open **Shardstorm** from your home screen.

Works on Android 7.0 and newer, as long as Android System WebView is up to date (the Play Store updates it automatically).

**Updating:** install a newer APK right over the old one. Your gold, heroes and upgrades stay, because every build is signed with the same key (`signing.keystore`). Uninstalling the app deletes your progress.

## What's in it

It's the same game as the web version in [`../shardstorm`](../shardstorm), packaged into a small native app:

- The game files, including the font, are inside the APK. The app serves them to its WebView from a private `https://appassets.androidplatform.net/` address, so it works fully offline. The app doesn't ask for internet access at all.
- It runs fullscreen and edge to edge, and keeps the HUD clear of notches, camera holes and the gesture bar.
- The screen stays on while you play.
- Your progress is saved in the app's own storage, and saved again whenever you switch away.
- Vibration uses the phone's tuned click and tick effects on Android 10+ (you can turn it off in Settings).
- The back button closes the Forge, hero or stage picker, pauses a run, and resumes it from the pause screen before it leaves the app.
- Switching to another app or locking the phone pauses the game and the music.

| File | What it does |
| --- | --- |
| `src/app/shardstorm/game/MainActivity.java` | The whole native side: WebView setup, serving the game files, saving, vibration, fullscreen and screen insets, keeping the screen on, back button, pause/resume |
| `AndroidManifest.xml` | App name, icon, the one permission (vibration), portrait screen |
| `res/` | Launcher icons (including the Android 8+ adaptive icon and the Android 13+ themed icon) and the dark theme |
| `build.sh` | Builds `dist/shardstorm.apk` |
| `signing.keystore` | The key the APK is signed with |
| `../shardstorm/js/host.js` | The game's side of the bridge (it looks for `window.AndroidHost`) |

## Building it

The build uses the Android command-line tools directly (no Gradle or Android Studio). On Ubuntu or Debian:

```sh
sudo apt install openjdk-21-jdk-headless aapt dalvik-exchange zipalign apksigner android-sdk-platform-23 zip
./build.sh
```

`build.sh` copies the game in from `../shardstorm` each time, so after changing the game just run it again.

The code compiles against the Android 6.0 SDK (the newest one Ubuntu packages) and targets Android 14. Features from newer Android versions, like the tuned vibration effects and camera-cutout handling, are used only on phones that have them.

### About the signing key

`signing.keystore` (password `shardstorm`) is committed on purpose, so anyone who builds this project can produce an update that installs over an existing copy of the app. That's fine for an app you install by hand. If you ever publish it on Google Play, make a new private key for that and keep it out of the repository.
