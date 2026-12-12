# Shardstorm

A neon arena survival game for phones. A swarm of glowing enemies closes in from every side. You only steer: your weapons fire on their own. Survive ten minutes, collect the shards enemies drop to level up, build a set of weapons and upgrades, and beat the boss waiting at the end.

It's plain HTML, CSS and JavaScript, with no build step and nothing to install. All the graphics are drawn in code and all the sound and music is synthesized live, so the whole game is a few hundred kilobytes and works offline. There's also an installable Android app in [`../shardstorm-android`](../shardstorm-android).

## Playing

- **Move:** put your finger down anywhere and drag. A joystick appears where you touched. On a computer, use WASD or the arrow keys.
- **Fight:** your weapons aim and fire by themselves.
- **Level up:** enemies drop shards. Pick them up to fill the bar at the top. Each level lets you pick one of three cards: a new weapon, a level for one you have, or a passive upgrade. Don't like the cards? Use a **reroll** if you have one.
- **Pause:** the button at the top right, the back button, or Escape. Switching away from the game pauses it too.

A run lasts ten minutes. Bosses arrive at 3:00 and 6:00, and the final boss at 10:00. Beat it and you clear the stage. Elite enemies (bigger, with a golden glow) show up every 40 seconds or so, more often after five minutes, and drop a pile of shards, gold and sometimes a heart.

Keep killing, with no more than a couple of seconds between kills, to build a **combo**. Every 100 in a row pays bonus gold.

### Weapons

You start with your hero's weapon and can carry up to six weapons and six upgrades. Each weapon has five levels.

| Weapon | What it does | Evolves with | Into |
| --- | --- | --- | --- |
| Arc Bolt | Homing bolts at the nearest enemy | Haste | **Storm Lance**: a stream of lances that pierce everything |
| Orbit Blades | Blades that circle you | Reach | **Halo Saw**: eight great saws that sweep in and out |
| Nova Pulse | A shockwave that knocks enemies back | Vitality | **Sun Heart**: a blazing pulse that heals you each time |
| Chain Spark | Lightning that jumps between enemies | Might | **Thunder Crown**: endless lightning, plus bolts from the sky |
| Shard Spray | A fan of shards toward the nearest enemy | Multishot | **Prism Storm**: shards in every direction at once |
| Void Mine | Mines that blow up when an enemy steps on them | Plating | **Singularity**: mines that open black holes |
| Photon Beam | A beam that burns a line through the swarm | Magnet | **Siphon Ray**: three rays that drain life |
| Ricochet Disc | A disc that flies out and comes back | Swift | **Twin Comet**: four comets that spiral out and home back |

**Evolving:** get a weapon to level 5 while you own its partner upgrade, and an evolution card can show up. Evolved weapons get a gold star.

### Upgrades

| Upgrade | Effect per level |
| --- | --- |
| Might | +10% damage |
| Haste | Weapons recharge 8% faster |
| Reach | +12% area and size |
| Multishot | +1 projectile for every weapon (up to 3) |
| Vitality | +20 max health, heal 0.3 per second |
| Plating | Take 1 less damage from every hit |
| Swift | +8% move speed, +10% projectile speed |
| Magnet | +40% pickup range, +5% XP |

### Pickups

| Pickup | What it does |
| --- | --- |
| Shards | XP. Cyan, green, pink and gold, from small to big. |
| Gold coins | Spent in the Forge between runs |
| Heart | Heals 30 health |
| Magnet | Pulls every shard on the map to you |
| Bomb | Wipes out every enemy on screen and hurts bosses |
| Chest | Dropped by bosses. Opens a free level-up card, usually for something you already have. |

### Heroes

Each hero starts with a different weapon and has a small perk. Kai is free; buy the rest with gold.

| Hero | Weapon | Perk | Price |
| --- | --- | --- | --- |
| Kai | Arc Bolt | +10% XP | Free |
| Lyra | Orbit Blades | +15% area, −10 health | 250 |
| Juno | Shard Spray | +12% move speed | 500 |
| Orin | Nova Pulse | +40 health, +1 plating, −8% speed | 800 |
| Vesper | Chain Spark | +15% damage, −20 health | 1200 |

### Stages

| Stage | Bosses | Notes |
| --- | --- | --- |
| Neon Grid | The Warden, Hydra Core, The Eclipse | Where everyone starts |
| Crystal Depths | The same three, tougher | Enemies hit harder and wraiths come early. Pays 1.6× gold. Unlocked by clearing Neon Grid. |
| The Void | Plus a second Warden at 8:00 | The hardest. Pays 2.4× gold. Unlocked by clearing Crystal Depths. |

### The Forge

Gold you collect in a run (plus a bonus for time survived, kills, bosses and clearing the stage) is kept when the run ends, win or lose. Spend it in the **Forge** on permanent upgrades: Power, Vigor, Recovery, Swiftness, Tempo, Attraction, Growth, Greed, Insight (rerolls) and Second Wind (come back once per run at half health).

### Settings

Music, sound effects, vibration, damage numbers and graphics quality. **Auto** graphics lowers the resolution by itself if the phone can't keep up; **Fast** always uses the lowest. **Reset all progress** clears your gold, heroes, upgrades and records.

## Files

| File | What it does |
| --- | --- |
| `index.html` | The screens: menu, heroes, stages, forge, settings, game HUD, level-up, pause and results |
| `css/style.css` | The neon look, with room for notches and rounded screen corners |
| `js/core.js` | Small helpers, object pools and the spatial grid used for collisions |
| `js/host.js` | Saving and vibration: uses the Android app's bridge if it's there, otherwise the browser |
| `js/data.js` | All the numbers: weapons, upgrades, heroes, enemies, bosses, stages and the Forge |
| `js/art.js` | Draws every sprite and icon in code at the phone's own resolution |
| `js/audio.js` | Synthesized sound effects and the music sequencer |
| `js/game.js` | The game itself: spawning, weapons, enemies, bosses, pickups, levels and drawing |
| `js/ui.js` | Menus, HUD, level-up cards, the joystick and the back button |
| `js/main.js` | Your save, the Forge, unlocks, run rewards and the main loop |
| `sw.js`, `manifest.webmanifest` | Offline play and "Add to Home Screen" when hosted on a website |
| `fonts/` | The Orbitron font, bundled so it works offline (SIL Open Font License, see `OFL.txt`) |

To play in a browser, serve this folder from any web server (for example `python3 -m http.server`) and open it on your phone or computer.
