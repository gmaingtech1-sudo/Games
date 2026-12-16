# Space To Scale

A fun website about how big space really is, using the real numbers. It has a space game built in, plus five interactive ways to get your head round the size of everything.

It's plain HTML, CSS and JavaScript. There's no build step and nothing to install. The planets, stars, galaxies, rocket and sound effects are all drawn or synthesised in code; the only picture file is a small black-and-white map of Earth's land, used to draw the globe. After the first visit it also works offline.

## What's on it

| Section | What you do |
| --- | --- |
| **Hero** | The eight planets drawn to the same scale as the edge of the Sun. Earth is a speck. |
| **Voyage To Scale** (the game) | Fly a rocket from Earth to Proxima Centauri, the nearest star. |
| **How big is everything?** | Pick any two planets, moons or stars and see them side by side at true size, with how many of one would fit inside the other. |
| **The planets are really far apart** | The Solar System's distances on one to-scale line, and how long the trip to the Moon, Sun, Mars, Jupiter, Neptune or Proxima Centauri takes on foot, by car, plane, Apollo rocket, Parker Solar Probe and light. |
| **Even light takes its time** | Fire a beam of light from the Sun and watch it reach each planet (real time, 60× or 600× faster), then see how old the light from the Moon, Sun, nearby stars and far galaxies is. |
| **Shrink the Solar System** | Make the Sun a tennis ball, football, beach ball or house and see how big everything else is, how far away it sits and how long the walk would be. |
| **Zoom out** | Nine steps from Earth to the observable universe, each one showing where the last view fits. |
| **Quick quiz** | Eight random questions from a bank of sixteen, each with a fact. |

## The game: Voyage To Scale

| Action | Touch | Keyboard / mouse |
| --- | --- | --- |
| Steer | Drag anywhere. The rocket follows your finger's movement, so your finger never covers it | Move the mouse, or use the arrow keys / WASD |
| Pause | The pause button | Esc or P |

Press **Play** and the game fills the screen. The trip has 13 legs: Mars, the asteroid belt (in and out), Jupiter, Saturn, Uranus, Neptune, Pluto and the Kuiper belt, the heliopause, Voyager 1, the Oort cloud, one light-year and Proxima Centauri. The distances are real. To make each leg take about 20 seconds, your speed climbs from 12 times the speed of light to 4 million times, which is the whole point: space is that big.

- **Fuel** drains all the time. Grab the yellow fuel cells. If it runs out, the run is over.
- **Shields**: three bumps from rocks, space junk, ice chunks or comets and your rocket is wrecked. Pink bubbles give a shield back.
- **Rings**: each planet (and Voyager 1) has a glowing ring beside it. Be lined up with it as you pass for a slingshot: +500 points and +35 fuel.
- **Stardust** sparkles are 10 points each. Every milestone is worth more than the last. Reaching Proxima Centauri adds a big bonus for leftover fuel and shields.

When a run ends it tells you how far you got and what percentage of the way to the nearest star that is. Most runs end at a tiny fraction of a percent.

## Putting it on your phone

It has to be served over HTTPS for offline use and "Add to Home Screen". The simplest way is GitHub Pages:

1. In the repository on GitHub, open **Settings → Pages**.
2. Under **Build and deployment**, pick **Deploy from a branch**, choose the branch that has this folder and `/ (root)`, then **Save**.
3. After a minute, open `https://<your-user>.github.io/<repo>/space-to-scale/` on your phone.
4. **iPhone (Safari):** Share → **Add to Home Screen**. **Android (Chrome):** ⋮ menu → **Add to Home screen** / **Install app**.

## Running it locally

```sh
cd space-to-scale
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Opening `index.html` straight from the file system also works, but browsers won't let the page read the Earth map there, so Earth is drawn as a plain blue ball.

## How it's built

| File | What it does |
| --- | --- |
| `index.html` | The page: header, every section, the game cabinet with its HUD and cards, footer |
| `css/style.css` | All styling. One night-sky palette; works from 360 px phones to wide screens; respects notches and reduced-motion settings |
| `js/data.js` | The numbers: planet and star sizes and distances, the voyage legs, trip speeds, pocket-model sizes, zoom levels, quiz questions, and the number formatting |
| `js/draw.js` | Drawing shared by the page and the game: planets (Jupiter's bands, Saturn's rings, Pluto's heart), stars, glows, star fields and the Earth globe made from the land map |
| `js/site.js` | The page's interactive parts: hero, size comparer, distance line, trip times, light race, pocket model, zoom views and quiz |
| `js/game.js` | Voyage To Scale: the game loop, rocket, hazards, pickups, milestones, HUD, sounds (WebAudio, no files) and saved best score |
| `sw.js`, `manifest.webmanifest`, `icons/` | Installable app + offline support |
| `assets/earth-land.png` | Earth's land as a black-and-white map (copied from Cosmos 360) |

The best score and the sound setting are saved in the browser's `localStorage`.

### Tuning

- The voyage's legs, their warp speeds and how often each hazard appears: `voyage` in `js/data.js`. Each leg's length in seconds is its distance divided by `warp × the speed of light`.
- Fuel drain, pickup rates and scroll speed: `step()` and `scroll()` in `js/game.js`.
- When you change any file, bump `CACHE` in `sw.js` so installed copies pick up the update.

## Where the numbers come from

Planet sizes (mean diameters) and average distances are from NASA's planetary fact sheets, rounded. Planet distances are averages because everything moves. Star sizes (Proxima Centauri, Sirius A, Arcturus, Rigel, Betelgeuse) are published estimates, so the page calls them "about". Voyager 1 is put at about one light-day from Earth, which it reached in late 2026.
