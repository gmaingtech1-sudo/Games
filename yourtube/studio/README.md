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
| `music.py` | Original ambient music, synthesised from scratch (no samples) |
| `produce.py` | Adds music to the recorded clips and writes the final videos to `../videos/` |
| `space/footage/`, `frames.py` | Pictures and clips made elsewhere (the Earth-with-rings ground views were made with Higgsfield's AI). `python3 frames.py` unpacks each clip into frames under `out/frames/` before recording |
| `art.js` | Thumbnails (`../thumbs/`), the avatar, the YouTube banner and the website header picture (`../img/`) |

## Making the videos

You need Node.js, Python 3 with NumPy, ffmpeg and Playwright's Chromium.

```sh
cd yourtube/studio
npm install
# Serve the whole repository on port 8123, from the repository root:
(cd ../.. && python3 -m http.server 8123 &)

# Unpack the AI clips into frames (needed for earthrings)
python3 frames.py
# Record one video (ids: sun, jupiter, saturn, lineup, blackhole, trailer, earthrings)
VIDEO=saturn node record.js scenes/space.js out/raw/saturn.mp4
# Add music and encode it into ../videos/saturn.mp4
python3 produce.py saturn
# Thumbnails and channel art
node art.js
```

To preview a video in a browser, open `http://localhost:8123/yourtube/studio/space/?v=saturn&play`. Add `&t=12` instead of `&play` to look at one moment.

A 40-second short takes about 4 minutes to record; the black hole takes about 12, because every pixel traces a curved light ray.

## Making a new video

Add an entry to `VIDEOS` in `space/videos.js`:

- `title`, `subtitle`: the title card.
- `captions`: `[start, end, 'text']` in seconds. Words between `*stars*` turn gold. Leave about 5 seconds per caption.
- `textures`: which planets it needs (`earth`, `moon`, `mercury`, `venus`, `mars`, `jupiter`, `saturn`, `uranus`, `neptune`, `sun`).
- `setup(W)`: build the scene with `W.planet('jupiter')` or `W.sun()`, and say where the light comes from with `W.sunPos`.
- `update(t, W)`: place the camera (`W.cam(position, target)`) and objects for time `t`. `W.track([[time, value], ...], t)` eases between keyframes, and `W.label(...)` puts a name tag on something.
- `music` (in `produce.py`'s `MOODS`): `drift`, `rings`, `storm`, `home`, `voyage` or `horizon`.
- `thumb`, `thumbT`: the thumbnail's big words and the moment it shows. Optional: `thumbLabels: true` keeps the name tags, `thumbZoom` (below 1 zooms out) and `thumbShift: [x, y]` reframe the picture for the thumbnail only.

Distances are in thousands of km, so Earth's radius is 6.378. Check every number in a caption against NASA's planetary fact sheets before you publish.
