# The Magic Ruby

*The Magic Ruby*, Book One of The Magic Series by Luke Nixon, as a story game for phones.

Leo Smith is a boy from Ashbourne who keeps dreaming about a red light and a castle. Then he and his best friend Oliver find an abandoned manor, a hidden chamber, and a ruby that chooses him. You play through the whole book, from the Prologue through all twenty chapters to the Epilogue. The dialogue comes straight from the book, and at the key moments you do what Leo does: hold the ruby still, catch what falls, calm your breathing, aim its light, and explore each place by tapping.

It's plain HTML, CSS and JavaScript. There's no build step and nothing to install. Every scene, character and creature is drawn in code, and the sound effects and music are synthesised, so the only image files are the app icons. After the first visit it also works offline.

## Playing

Tap to move the story on. While text is typing, a tap shows the whole line; the next tap moves to the next line.

| You see | What to do |
| --- | --- |
| Glimmers with labels | Tap one to look at it or talk about it. In bigger places, tap the ground to walk. A blue glimmer moves the story on. |
| A ring around something | Press and hold on it, keeping your finger still, until the ring fills. |
| The ruby's ring with a gold band | Hold on the target to gather the light, then let go while the ring is in the gold. Too early and it fizzles; too late and it bursts. |
| A breathing circle | Hold to breathe in until the light reaches the dotted ring, then let go to breathe out. |
| Something that flickers into view | Tap it before it disappears. |
| A golden shield | Hold to raise it just before the darkness strikes, and let go between attacks so it recovers. |
| An arrow | Swipe that way, quickly. |
| Dusty writing | Rub it with your finger until the words show. |
| Crawlers with glowing eyes | Hold to creep forward, and let go the moment their eyes start to shimmer. |
| Voices calling from the trees | Hold to walk and steer with your finger to stay on the path when a voice pulls you. |
| Words floating up | Tap your friends' words and leave Malvek's alone. |

The ruby answers to how Leo feels. When he's frightened, the **Calm** meter drops, the light shakes, and the gold band gets narrower. Waiting a moment calms it down.

If a challenge goes wrong, you can try again as often as you like. After two tries you can also skip it and carry on reading.

The **Journal** collects the people and creatures you meet, the important words from the book, the six symbols, and eight **Wonders of Eldoria** to find by looking closely in the valley. **Chapters** lets you replay any chapter you've reached. The game saves after every scene. **Settings** has sound, music, vibration and text speed.

## Putting it on your phone

The game has to be served over HTTPS for offline play and "Add to Home Screen" to work. The simplest way is GitHub Pages:

1. In the repository on GitHub, open **Settings → Pages**.
2. Under **Build and deployment**, pick **Deploy from a branch**, choose the branch that has this folder and `/ (root)`, then **Save**.
3. After a minute, open `https://<your-user>.github.io/<repo>/the-magic-ruby/` on your phone.
4. Add it to your home screen:
   - **iPhone (Safari):** Share button → **Add to Home Screen**.
   - **Android (Chrome):** ⋮ menu → **Add to Home screen** / **Install app**.

Launched from the home screen, it runs full screen like an app and keeps working without a connection.

## Running it locally

```sh
cd the-magic-ruby
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Opening `index.html` straight from the file system also works, but without offline support.

Useful addresses while working on it:

- `?ch=4&sc=0` starts at a chapter (0 is the Prologue) and scene.
- `?auto=3` plays itself at three times speed, which is handy for checking a chapter runs to the end.
- `?win` makes every challenge succeed straight away.
- `?nosw` skips the service worker, so edits show up on reload.

## How it's built

| File | What it does |
| --- | --- |
| `index.html` | Layout: the stage, dialogue box, choices, cards, title, chapters, journal, settings and pause screens |
| `css/style.css` | All styling: the storybook look, dialogue, cards and screens. Respects safe areas (notches) |
| `js/core.js` | Maths, easing, colour and drawing helpers, and storage |
| `js/audio.js` | Sound effects and the mood music, synthesised with WebAudio (no audio files) |
| `js/art.js` | Draws every character (by spec and pose), the creatures, the ruby, the six symbols and small objects |
| `js/places.js` | Draws every location in the book, from Leo's bedroom to the Forgotten Kingdom, and their animations |
| `js/engine.js` | The stage: actors, walking, the camera, dialogue and narration, choices, cards, exploring, effects, and running the challenges |
| `js/games.js` | The challenges: hold, beam, breathe, shield, dodge, spot, search, reveal and the rest |
| `js/story1.js` – `js/story3.js` | The book itself, chapter by chapter: who stands where, what they say, and which challenge comes when |
| `js/main.js` | The title screen, chapters, journal, settings, pause, saving, and the chapter runner |
| `sw.js`, `manifest.webmanifest`, `icons/` | Installable app + offline support |

Progress is saved in the browser's `localStorage`, so each phone or browser has its own copy.

### Tuning

- Every challenge takes its settings where the story calls it, for example `E.play('beam', { band, speed, misses })`. The defaults are at the top of each game in `js/games.js`.
- How fast text types: the text speed in **Settings**, or `SPEEDS` in `js/engine.js`.
- When you change any file, bump `CACHE` in `sw.js` so installed copies pick up the update.
