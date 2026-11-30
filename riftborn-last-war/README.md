# Riftborn: The Last War

A tabletop war game for phones, built from the *Riftborn: The Last War* World Guide, Faction Guide and Core Rules Part 1. Lead the Varkonian Dominion or the Riftspawn across five battlefields of the Last War. Play against the computer, or with a friend on the same phone.

It's plain HTML, CSS and JavaScript. There's no build step and nothing to install. The battlefield, every miniature, the dice and the sound effects are all drawn or synthesised in code, so the only image files are the app icons. After the first visit it also works offline.

This is not the [Riftborn](../riftborn/) AR game in the folder next door. That one is a different game.

## Playing

### A battle

1. **Choose a mission, an army and an opponent.** First Blood is a small training battle with tips switched on.
2. **Deploy.** Your deployment zone is shaded. Tap a unit, then tap where it should stand. Tap **Start the battle** when you're ready. With two players, the Dominion deploys first, then hands over.
3. **Initiative.** At the start of every round both sides roll a D6. The winner chooses who activates first.
4. **Activate units, one at a time, taking turns.** Tap one of your units on the table or in the row of chips, then give it two actions. When one side runs out of units, the other side activates the rest of theirs one after another.
5. **End of round.** Objectives score VP and both sides gain Rift Energy. After five rounds the side with more VP wins, unless the mission says otherwise or one army is wiped out.

### Actions

| Action | What it does |
| --- | --- |
| Move | Tap **Move**, tap where the unit's centre should go, then **Move here**. The shaded ground shows how far it can get. The app finds a legal spot for every model, keeps them within 2" of each other, and counts difficult ground double. Move is the only action you can take twice; a unit that moves twice can't Shoot or Charge. |
| Shoot | Red rings mark targets in range and sight. Each target shows how many shots you'll roll and the expected result. |
| Charge | Pick an enemy within 12". You roll a D6 + Move. If you reach base contact, the Clash begins: you strike first with +1 to hit, then they strike back. Charging ends the activation. |
| Fight | Attack an enemy you're already engaged with. Only you attack. |
| Aim | +1 to hit with the Shoot that follows. |
| Withdraw | Uses both actions. Enemies in base contact make a Parting Strike, then you move away and must end more than 1" from every enemy. |
| Hold / End activation | Stop here. |
| Order | Field Captain only. Free: a friendly unit within 6" that hasn't activated gets +1 to hit on its next Shoot this round. |
| Spawn | Brood-Mother only. D3 slain Swarmers return to a Swarmer unit within 6". |
| Evolve | Riftspawn only. Spend 2 Rift Energy to evolve a unit for the rest of the battle (Armour, claws or speed), at the risk of a mutation going wrong. |
| Overcharge | Rift-charged weapons only. Spend 1 Rift Energy for +1 Power and +1 Damage, then risk a backlash. |

Every attack is two rolls, shown in the dice tray: one to hit, one to save. Tap the tray or the table to speed things up.

### Controls

| | Touch | Mouse / keyboard |
| --- | --- | --- |
| Select a unit or a target | Tap it | Click it |
| Zoom | Pinch, or the + and − buttons | Mouse wheel, or the buttons |
| Pan when zoomed | Drag | Drag |
| Cancel a move or target pick | **Cancel** | Esc |
| Battle log, rules, restart, quit | The menu button, top left | |

The battle saves itself after every activation. **Continue battle** on the title screen picks it up again.

### Missions

| Mission | Battlefield | Goal |
| --- | --- | --- |
| First Blood | Outskirts of Karrath Prime | Training. Hold three beacons, 1 VP each per round. |
| Hold the Line | The Engine Gate, Karrath Prime | The Dominion defends three gates against a bigger swarm. Each round the Dominion scores 1 VP and the Riftspawn 2 VP per gate held. A draw goes to the Dominion. |
| The Nest | The ruins of Kesh | Kill the Brood-Mother before round five ends. She spawns D3+1 new Swarmers every round. |
| Rift Surge | Beneath the Maw | The central Rift is worth the round number in VP and extra Rift Energy, and lashes out at anyone near it. The swarm brings an extra pack of Swarmers. |
| Scrap War | The Gearfall Wastes | Five salvage objectives; the fallen starship in the middle is worth 2. |

## The rules

Core Rules Part 1 is implemented as written: five battle rounds, initiative roll-offs, alternating activations with two actions each, the seven actions, coherency, measuring edge to edge, line of sight, cover, engaged units, the Clash, Parting Strikes, the D6 rules (1 always fails, 6 always succeeds, modifiers capped at ±1) and all nine weapon traits.

Part 2 (morale, commanders, full terrain and Rift Energy) isn't written yet, so the game uses small **provisional** rules in its place. They're marked as provisional in the in-game Codex and are easy to swap out once Part 2 exists:

- **Objectives:** a side controls an objective with more models within 3" of it.
- **Rift Energy:** start with 1, gain 1 each round plus 1 per objective held (max 6). Spend it on Overcharge (both armies) and Evolve (Riftspawn).
- **Order** (Field Captain), **Spawn** (Brood-Mother) and **Camouflage** (Stalkers).
- **Coherency** is checked as a single group: a unit that ends a move split into separate groups loses everything outside its biggest group.
- Nerve is shown on every unit card but not used yet, because morale arrives with Part 2.

The Legionary, Swarmer, volt rifle and rending claws profiles are copied from Core Rules Part 1. Every other unit card is provisional until the Army steps deliver the final profiles: Field Captain, Bastion Guard, Breacher Squad, Lancer Team and the Ironstrider war machine for the Dominion; Brood-Mother, Stalkers, Spitters and Brutes for the Riftspawn. They're all in `js/data.js`.

The in-game **Codex** carries the World Guide and Faction Guide (the Strata, the Shattering, Rift Energy, the timeline, key locations, mysteries and all six factions), every unit card, and a rules reference.

## Code

| File | What's in it |
| --- | --- |
| `js/core.js` | Maths, geometry, the seeded dice, storage |
| `js/data.js` | Factions, unit cards, weapons, traits, abilities |
| `js/missions.js` | The five battlefields: terrain, deployment zones, armies, objectives |
| `js/pathing.js` | Where models can go: per-model cost fields on a half-inch grid, unit moves that keep coherency, charges, deployment |
| `js/engine.js` | The rules. Every action updates the game state and returns a list of events |
| `js/ai.js` | The computer opponent. It weighs up plans for each unit (shoot, move and shoot, charge, advance, fight, withdraw) by expected damage, danger and objectives |
| `js/render.js` | The battlefield on a canvas: terrain, miniatures, effects, pinch-zoom |
| `js/play.js` | Replays the events: models march, guns fire, dice roll |
| `js/ui.js`, `js/main.js` | Screens, unit cards, buttons, turn flow, saving |

The rules files run without a browser, so they can be tested in Node:

```sh
node test/smoke.js           # every mission deploys legally
node test/sim.js 8           # 8 AI-vs-AI battles per mission, checking the rules hold after every action
node test/sim.js 4 the_nest  # just one mission
node test/log.js rift_surge  # print the battle log of one AI-vs-AI game
```

`test/sim.js` checks that no model ever ends up off the table, inside impassable terrain or overlapping another base, and prints the win rate of each side per mission.
