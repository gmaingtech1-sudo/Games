# Space To Scale

A space video channel: short vertical videos that show planets, stars and black holes at their real sizes, with the real numbers on screen. This folder has the channel's website, its videos, and the studio that makes them.

Open [`index.html`](index.html) through any static web server (for example `python3 -m http.server` from this folder) to see the channel page: the trailer, the Shorts, an About section, and a player page for each video.

To put the channel on YouTube, follow [`UPLOAD.md`](UPLOAD.md): it has the channel description, avatar, banner, and a title, description and hashtags for every video.

## The videos

| Video | Length | What it shows |
| --- | --- | --- |
| [Every planet fits between Earth and the Moon](videos/lineup.mp4) | 0:41 | All seven other planets stacked in the Earth–Moon gap, sizes and distance to scale |
| [What a black hole really looks like](videos/blackhole.mp4) | 0:41 | Sagittarius A*, with light bent around it and Mercury's orbit drawn to the same scale |
| [Jupiter's storm is bigger than Earth](videos/jupiter.mp4) | 0:42 | Earth beside Jupiter, then beside the Great Red Spot |
| [Saturn would float in a bathtub](videos/saturn.mp4) | 0:42 | The rings from above, edge-on and up close, and the six-sided storm at the north pole |
| [How big is the Sun, really?](videos/sun.mp4) | 0:42 | Earth, then the camera pulls back to show it next to the Sun |
| [What if Earth had Saturn's rings?](videos/earthrings.mp4) | 0:49 | Saturn's rings shrunk to Earth's size, then AI-made views of them from the ground (made with Higgsfield) |
| [The volcano 2½ times taller than Everest](videos/olympus.mp4) | 1:10 | Olympus Mons on Mars beside Everest, flattened to its real shape and laid over Italy, with AI-made views from the ground and an AI narrator (made with Higgsfield). Starts with the channel intro and ends with the outro |
| [Pluto isn't even as wide as the USA](videos/pluto.mp4) | 1:09 | Pluto beside the Moon and Earth, dropped onto a map of the USA, its whole surface flattened out over Russia, Charon, and its 248-year orbit. Made entirely in the studio, with free narration (no AI credits) |
| [Channel trailer](videos/trailer.mp4) | 0:36 | Landscape, for the channel page |

They're 720 × 1280 (the trailer 1280 × 720), 30 fps, H.264 with AAC audio. Every frame is rendered in code, apart from the AI-made ground views in the Saturn's rings and Olympus Mons videos. There's no stock footage, and the music is original. The Olympus Mons and Pluto videos are narrated by AI voices: Olympus Mons by ElevenLabs (through Higgsfield), Pluto for free by [`studio/voice.py`](studio/voice.py).

## Files

| Path | What it is |
| --- | --- |
| `index.html` | The channel website |
| `videos/` | The finished videos, plus the channel intro (`intro.mp4`, 3 s) and outro (`outro.mp4`, 6.5 s) with sound, to cut into videos edited elsewhere |
| `thumbs/` | A thumbnail for each video |
| `img/` | Logo, avatar (800 × 800), YouTube banner (2560 × 1440) and the website's header picture |
| `UPLOAD.md` | Everything to paste into YouTube |
| `studio/` | Makes the videos. See [`studio/README.md`](studio/README.md) |
