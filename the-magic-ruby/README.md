# The Magic Ruby — the film

A 17-minute animated film of *The Magic Ruby* (The Magic Series, Book One), based on the book by Luke Nixon.
The whole story is told in 3D: the fall of the old kingdom in the prologue, all twenty chapters and the epilogue.
It has a narrator and a voice for every character, music, sound effects and subtitles.

**[Watch the video](dist/the-magic-ruby.mp4)** (MP4, 1280×720, 17 minutes)

## Watch it in your browser

The film is also a web page that draws every frame live, so you can pause it and skip between chapters.
Serve this folder with any static web server and open it in a browser, for example:

```sh
cd the-magic-ruby
python3 -m http.server 8000
# then open http://localhost:8000
```

Keys: <kbd>Space</kbd> play or pause, <kbd>←</kbd> <kbd>→</kbd> skip 10 seconds, <kbd>C</kbd> subtitles on or off, <kbd>F</kbd> full screen.
The menu at the bottom jumps to any chapter, and `?t=300` in the address starts the film 300 seconds in.

## How it is made

Everything is built from code. There are no 3D models, image files or recordings.

| Part | How |
| --- | --- |
| Picture | [three.js](https://threejs.org) (WebGL). Characters, creatures and places are modelled from simple shapes with textures drawn on canvas. The film look comes from bloom, ACES tone mapping and a colour grade with vignette and film grain, in a 2.35:1 frame. |
| Story | `screenplay.json` holds every line of narration and dialogue for the 25 scenes, plus the cues the action is timed to. |
| Voices | The [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) text-to-speech model, run offline, with its own voice, pitch and reverb for each character. |
| Music and sound | Synthesised with numpy: a score that follows the mood of each scene, plus thunder, magic, footsteps, doors and the ruby's hum. |
| Video | Headless Chromium renders every frame, and ffmpeg encodes them. Each frame depends only on its time, so the film renders in parallel. |

### Files

- `index.html`, `css/`: the player page
- `js/film.js`: the renderer, post-processing, subtitles and title cards
- `js/scenes1.js`, `js/scenes2.js`, `js/scenes3.js`: the scenes (title and prologue to chapter 6, chapters 7–13, chapter 14 to the credits)
- `js/actors.js`: the characters (Leo, Oliver, Emma, Professor Alaric, Pip, Lord Malvek and the rest)
- `js/sets.js`: the places (Ashbourne, the hidden chamber, Eldoria, the wizard's tower, the Enchanted Forest, the Forgotten Kingdom and more)
- `js/fx.js`: the effects (the ruby, beams, shields, portals, particles, chains, fire, lightning)
- `js/timeline.js`: scene, line and cue times. It is generated, so don't edit it by hand.
- `audio/film.m4a`: the soundtrack
- `tools/build_audio.py`: builds the soundtrack and `js/timeline.js` from the screenplay
- `tools/render.cjs`: renders the MP4
- `tools/cast.html`: a test page that shows the whole cast side by side

## Rebuilding

**Soundtrack.** You need Python 3 with `numpy`, `scipy`, `soundfile` and `kokoro-onnx`, ffmpeg, and the Kokoro model files `kokoro-v1.0.onnx` and `voices-v1.0.bin` from the [kokoro-onnx releases](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0):

```sh
python3 tools/build_audio.py --models path/to/kokoro --cache /tmp/ruby-tts --wav /tmp/film.wav
```

**Video.** You need Node.js, [Playwright](https://playwright.dev) with Chromium, and ffmpeg:

```sh
node tools/render.cjs --workers 4
```

The renderer starts several browsers in parallel and joins what they render. It then encodes the film in two passes to fit `--size` (90 MB by default).
Without a GPU it uses SwiftShader, which renders about 13 frames a second on four CPU cores, so the whole film takes about 35 minutes.
Add `--gpu` to use the graphics card instead. Use `--from` and `--to` (in seconds) to render just part of the film.

## Credits

- Story: *The Magic Ruby* by Luke Nixon
- [three.js](https://github.com/mrdoob/three.js) (MIT licence), in `vendor/`
- Voices: [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0 licence)
- Fonts: [Cinzel](https://fonts.google.com/specimen/Cinzel) and [EB Garamond](https://fonts.google.com/specimen/EB+Garamond) (SIL Open Font License, see `fonts/OFL.txt`)
