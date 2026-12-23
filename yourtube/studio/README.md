# Studio

Renders the Space To Scale videos. A browser page draws each frame with [three.js](https://threejs.org/), a recorder screenshots it 30 times per video second, and a Python script adds music and encodes the result.

## What's here

| File | What it does |
| --- | --- |
| `space/index.html`, `space/studio.js`, `space/studio.css` | The renderer: planets with day and night sides, city lights, clouds, atmospheres, Saturn's rings and their shadows, the Sun, a star field, captions, labels, title and end cards |
| `space/textures.js` | Paints every planet's surface from noise. Earth's coastlines come from [Natural Earth](https://www.naturalearthdata.com/) (public domain) via the `world-atlas` package |
| `space/blackhole.js` | A ray-traced black hole: each pixel's light ray is bent by gravity on its way past |
| `space/videos.js` | **The videos.** Each one is a title, captions with times, and a function that places the camera and objects at any moment |
| `record.js`, `vtime.js`, `scenes/space.js` | The recorder. It steps time one frame at a time, so the video is smooth however long a frame takes to draw |
| `space/olympus.js` | The Olympus Mons diagrams: its profile beside Everest, flattened to its real shape, and its footprint over Italy |
| `space/pluto.js` | The Pluto drawings: Pluto on a map of the USA, its whole surface flattened out over Russia (equal-area maps), and its orbit |
| `music.py` | Original ambient music, synthesised from scratch (no samples) |
| `produce.py` | Adds music (and narration, for videos that have it) to the recorded clips, joins `branded` videos to the channel intro and outro, and writes the final videos to `../videos/` |
| `space/footage/`, `frames.py` | Pictures, clips and narration made elsewhere (the ground views in earthrings and olympus, and the olympus narration, were made with Higgsfield's AI). `python3 frames.py` unpacks each clip into frames under `out/frames/` before recording |
| `brand/` | The channel intro (3 s) and outro (6.5 s): `render.js` draws them from `card.html`, and `sfx.py` makes their sounds |
| `voice.py` | Free narration: speaks `space/footage/<id>/voice/script.txt` with [Kokoro](https://github.com/thewh1teagle/kokoro-onnx), an open-source (Apache 2.0) voice model that runs on your own computer. Setup is at the top of the file |
| `art.js` | Thumbnails (`../thumbs/`), the avatar, the YouTube banner and the website header picture (`../img/`) |

## Making the videos

You need Node.js, Python 3 with NumPy, ffmpeg and Playwright's Chromium.

```sh
cd yourtube/studio
npm install
# Serve the whole repository on port 8123, from the repository root:
(cd ../.. && python3 -m http.server 8123 &)

# Unpack the AI clips into frames (needed for earthrings and olympus)
python3 frames.py
# The intro and outro, for branded videos (written to brand/out/)
(mkdir -p brand/out && cd brand/out && node ../render.js intro intro_v.mp4 && node ../render.js outro outro_v.mp4 && python3 ../sfx.py .)
# Free narration for a video that has a script (needs the setup at the top of voice.py)
python3 voice.py pluto
# Record one video (ids: sun, jupiter, saturn, lineup, blackhole, trailer, earthrings, olympus, pluto)
VIDEO=saturn node record.js scenes/space.js out/raw/saturn.mp4
# Add music and encode it into ../videos/saturn.mp4
python3 produce.py saturn
# Thumbnails and channel art
node art.js
```

To preview a video in a browser, open `http://localhost:8123/yourtube/studio/space/?v=saturn&play`. Add `&t=12` instead of `&play` to look at one moment.

A 40-second short takes about 4 minutes to record (ones with AI clips take longer); the black hole takes about 12, because every pixel traces a curved light ray.

## Making a new video

Add an entry to `VIDEOS` in `space/videos.js`:

- `title`, `subtitle`: the title card.
- `captions`: `[start, end, 'text']` in seconds. Words between `*stars*` turn gold. Leave about 5 seconds per caption.
- `textures`: which planets it needs (`earth`, `moon`, `mercury`, `venus`, `mars`, `jupiter`, `saturn`, `uranus`, `neptune`, `pluto`, `charon`, `sun`).
- `setup(W)`: build the scene with `W.planet('jupiter')` or `W.sun()`, and say where the light comes from with `W.sunPos`.
- `update(t, W)`: place the camera (`W.cam(position, target)`) and objects for time `t`. `W.track([[time, value], ...], t)` eases between keyframes, and `W.label(...)` puts a name tag on something.
- `music` (in `produce.py`'s `MOODS`): `drift`, `rings`, `storm`, `home`, `voyage`, `horizon`, `arch`, or `summit` and `frost` (both D minor, the key of the intro and outro chimes).
- `voice` (optional): narration, as `[start, 'footage/<id>/voice/line.mp3', length]`. Make the lines free with `voice.py` (it prints each line's length), or with any voice service. `produce.py` sets the narration to a steady loudness, mixes it in and turns the music down under each line. Give each line a matching caption.
- `branded: true` (optional): `produce.py` adds the channel intro before the video and the outro after it. Set `outro: -1` so the studio's own end card doesn't show as well.
- `thumb`, `thumbT`: the thumbnail's big words and the moment it shows. Optional: `thumbLabels: true` keeps the name tags, `thumbZoom` (below 1 zooms out) and `thumbShift: [x, y]` reframe the picture for the thumbnail only.

Distances are in thousands of km, so Earth's radius is 6.378. Check every number in a caption against NASA's planetary fact sheets before you publish.
