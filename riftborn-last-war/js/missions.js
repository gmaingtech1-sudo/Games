/* Riftborn: The Last War — battlefields and missions.
   The board is 48" x 48". y = 0 is the Riftspawn edge, y = 48 the Dominion edge
   (the screen flips when you play the Riftspawn, so your army is always at the bottom). */
(function (RB) {
  'use strict';
  const U = RB.util;

  // ------------------------------------------------------------ terrain pieces
  // difficult: each inch counts as 2 · impassable: no models through it
  // blocks: blocks line of sight · cover: +1 save to units inside or behind it
  const T = {
    ruin: (poly) => ({ kind: 'ruin', poly, difficult: true, cover: true }),
    wall: (x1, y1, x2, y2, th) => {
      const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
      const len = Math.hypot(x2 - x1, y2 - y1);
      const deg = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
      return { kind: 'wall', poly: U.rotRect(cx, cy, len, th || 0.7, deg), impassable: true, blocks: true, cover: true };
    },
    bunker: (x, y, w, h) => ({ kind: 'bunker', poly: U.rect(x, y, w, h), impassable: true, blocks: true, cover: true }),
    pylon: (cx, cy, s) => ({ kind: 'pylon', poly: U.rotRect(cx, cy, s, s, 45), impassable: true, blocks: true, cover: true }),
    barricade: (x1, y1, x2, y2) => {
      const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
      const len = Math.hypot(x2 - x1, y2 - y1);
      const deg = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
      return { kind: 'barricade', poly: U.rotRect(cx, cy, len, 0.8, deg), difficult: true, cover: true };
    },
    crater: (cx, cy, r, seed) => ({ kind: 'crater', poly: U.blob(cx, cy, r, 14, 0.18, seed || 7), difficult: true, cover: true }),
    rubble: (cx, cy, r, seed) => ({ kind: 'rubble', poly: U.blob(cx, cy, r, 12, 0.3, seed || 11), difficult: true, cover: true }),
    crystals: (cx, cy, r, seed) => ({ kind: 'crystals', poly: U.blob(cx, cy, r, 10, 0.28, seed || 5), difficult: true, cover: true }),
    chasm: (poly) => ({ kind: 'chasm', poly, impassable: true }),
    monolith: (cx, cy, w, h, deg) => ({ kind: 'monolith', poly: U.rotRect(cx, cy, w, h, deg || 0), impassable: true, blocks: true, cover: true }),
    scrapheap: (cx, cy, r, seed) => ({ kind: 'scrapheap', poly: U.blob(cx, cy, r, 13, 0.25, seed || 3), impassable: true, blocks: true, cover: true }),
    scrap: (cx, cy, r, seed) => ({ kind: 'scrap', poly: U.blob(cx, cy, r, 12, 0.3, seed || 9), difficult: true, cover: true }),
    hull: (cx, cy, w, h, deg) => ({ kind: 'hull', poly: U.rotRect(cx, cy, w, h, deg), impassable: true, blocks: true, cover: true }),
    nest: (cx, cy, r, seed) => ({ kind: 'nest', poly: U.blob(cx, cy, r, 16, 0.2, seed || 13), difficult: true }),
  };

  // A ruined building: a difficult floor plus two broken walls along its sides.
  function ruinBlock(x, y, w, h, corner) {
    const out = [T.ruin(U.rect(x, y, w, h))];
    const c = corner || 0; // which corner keeps its walls
    const xa = c === 0 || c === 3 ? x : x + w, ya = c === 0 || c === 1 ? y : y + h;
    const xb = xa === x ? x + w * 0.6 : x + w * 0.4;
    const yb = ya === y ? y + h * 0.65 : y + h * 0.35;
    const inset = 0.35;
    const wx = xa === x ? x + inset : x + w - inset;
    const wy = ya === y ? y + inset : y + h - inset;
    out.push(T.wall(xa, wy, xb, wy));
    out.push(T.wall(wx, ya, wx, yb));
    return out;
  }

  // ------------------------------------------------------------ armies
  const FULL = {
    dominion: [
      ['captain', 24, 42.5], ['legionaries', 15, 40.5], ['legionaries', 33, 40.5], ['bastion', 24, 40],
      ['breachers', 8, 43], ['lancers', 40, 44.5], ['ironstrider', 24, 45.5],
    ],
    swarm: [
      ['broodmother', 24, 4], ['swarmers', 14, 6.5], ['swarmers', 34, 6.5], ['stalkers', 6, 5],
      ['spitters', 24, 8.5], ['brutes', 42, 5],
    ],
  };

  const missions = {
    first_blood: {
      id: 'first_blood',
      name: 'First Blood',
      place: 'Outskirts of Karrath Prime',
      tag: 'Training battle',
      tips: true,
      brief: 'A small Brood has slipped past the outer forts. A Field Captain and two squads of Legionaries must hold the three relay beacons until the guns of the citadel can be turned around.',
      goal: 'Score 1 VP for each objective you control at the end of every round. Most VP after five rounds wins.',
      learn: 'Learn the basics: activating units, Move, Aim and Shoot, Charge and the Clash.',
      sky: 'karrath',
      zones: { dominion: [2, 38, 46, 47.5], swarm: [2, 0.5, 46, 10] },
      armies: {
        dominion: [['captain', 24, 43], ['legionaries', 15, 41], ['legionaries', 33, 41], ['bastion', 24, 40]],
        swarm: [['swarmers', 12, 5], ['swarmers', 24, 6, 6], ['swarmers', 36, 5]],
      },
      objectives: [
        { x: 10, y: 24, name: 'West beacon', vp: 1 },
        { x: 24, y: 26, name: 'Central beacon', vp: 1 },
        { x: 38, y: 24, name: 'East beacon', vp: 1 },
      ],
      terrain: () => [
        ...ruinBlock(4, 13, 8, 6, 0),
        ...ruinBlock(35, 28, 8, 6, 2),
        T.crater(24, 17, 2.4, 21),
        T.crater(17, 31, 1.8, 33),
        T.rubble(31, 18, 2.2, 17),
        T.barricade(18, 36, 23, 36),
        T.barricade(25, 36, 30, 36),
      ],
    },

    hold_the_line: {
      id: 'hold_the_line',
      name: 'Hold the Line',
      place: 'The Engine Gate, Karrath Prime',
      tag: 'Defend or break through',
      brief: 'Four hundred years ago the Bastion Guard held these tunnels for nine days. Now the Choir hums again beneath the citadel and every Brood on Karrath Prime is pouring towards the Engine Gate.',
      goal: 'Three gate objectives. Each round the Dominion scores 1 VP and the Riftspawn 2 VP for each one they control. Most VP after five rounds wins; a draw goes to the Dominion.',
      sky: 'karrath',
      attacker: 'swarm',
      zones: { dominion: [2, 30, 46, 47.5], swarm: [2, 0.5, 46, 9] },
      armies: {
        dominion: [
          ['captain', 24, 41], ['legionaries', 12, 35], ['legionaries', 36, 35], ['bastion', 24, 37.5],
          ['breachers', 18, 43], ['lancers', 32, 43], ['ironstrider', 24, 45],
        ],
        swarm: [
          ['broodmother', 24, 3.5], ['swarmers', 10, 5], ['swarmers', 38, 5], ['swarmers', 24, 7.5],
          ['stalkers', 4, 3.5], ['spitters', 31, 3], ['brutes', 17, 3],
        ],
      },
      vpPer: { dominion: 1, swarm: 2 },
      tieGoesTo: 'dominion',
      objectives: [
        { x: 9, y: 32, name: 'West gate', vp: 1 },
        { x: 24, y: 34, name: 'Engine Gate', vp: 1 },
        { x: 39, y: 32, name: 'East gate', vp: 1 },
      ],
      terrain: () => [
        T.bunker(3.5, 36.5, 7, 4.5),
        T.bunker(37.5, 36.5, 7, 4.5),
        T.pylon(19.5, 40, 2.6),
        T.pylon(28.5, 40, 2.6),
        T.barricade(13, 29.5, 19.5, 29.5),
        T.barricade(28.5, 29.5, 35, 29.5),
        T.barricade(2.5, 28.5, 7.5, 28.5),
        T.barricade(40.5, 28.5, 45.5, 28.5),
        ...ruinBlock(5, 15, 9, 6, 1),
        ...ruinBlock(34, 13, 9, 6, 3),
        T.crater(24, 21, 2.6, 41),
        T.crater(15, 25.5, 1.8, 3),
        T.crater(33, 24.5, 1.8, 77),
        T.rubble(23, 11, 2.6, 19),
      ],
    },

    the_nest: {
      id: 'the_nest',
      name: 'The Nest',
      place: 'The ruins of Kesh',
      tag: 'Hunt the Brood-Mother',
      brief: 'A Brood-Mother has nested in the ruins of Kesh, and every hour the swarm grows. This time there will be no burning of the city. Strike team, go in and kill her.',
      goal: 'The Dominion wins the moment the Brood-Mother dies. The Riftspawn win if she is still alive after round five. At the end of every round she spawns D3+1 new Swarmers.',
      sky: 'kesh',
      special: 'nest',
      zones: { dominion: [2, 38, 46, 47.5], swarm: [2, 0.5, 46, 16] },
      armies: {
        dominion: FULL.dominion,
        swarm: [
          ['broodmother', 24, 7], ['swarmers', 14, 11], ['swarmers', 34, 11], ['stalkers', 6, 14],
          ['spitters', 24, 12.5], ['brutes', 42, 14],
        ],
      },
      objectives: [],
      terrain: () => [
        T.nest(24, 6.5, 4.6, 51),
        ...ruinBlock(3, 17, 8, 7, 0),
        ...ruinBlock(37, 17, 8, 7, 1),
        ...ruinBlock(14, 22, 7, 6, 3),
        ...ruinBlock(27, 22, 7, 6, 2),
        ...ruinBlock(5, 29, 7, 5, 3),
        ...ruinBlock(36, 29, 7, 5, 2),
        T.rubble(24, 33, 2.2, 29),
        T.crater(12, 9, 2, 61),
        T.crater(36, 8, 2, 63),
        T.rubble(24, 17, 1.6, 71),
      ],
    },

    rift_surge: {
      id: 'rift_surge',
      name: 'Rift Surge',
      place: 'Beneath the Maw',
      tag: 'Race for the Rift',
      brief: 'Under the Maw the land is a patchwork of a hundred realities. A new Rift is tearing open in the middle of the field, and whoever holds it drinks its power. The Maw draws the Broods like a beacon: the swarm brings an extra pack of Swarmers.',
      goal: 'The Rift in the centre is worth as many VP as the round number (1 in round 1, up to 5 in round 5) and gives +1 Rift Energy. The two flank objectives are worth 1 VP each. At the end of each round, every unit within 3" of the Rift rolls a D6: on a 1 it takes 1 damage.',
      sky: 'maw',
      special: 'surge',
      zones: { dominion: [2, 38, 46, 47.5], swarm: [2, 0.5, 46, 10] },
      // The Maw draws every Brood like a beacon: the swarm brings an extra pack.
      armies: { dominion: FULL.dominion, swarm: FULL.swarm.concat([['swarmers', 24, 2]]) },
      objectives: [
        { x: 24, y: 24, name: 'The Rift', vp: 'round', rift: true },
        { x: 7, y: 24, name: 'West shard', vp: 1 },
        { x: 41, y: 24, name: 'East shard', vp: 1 },
      ],
      terrain: () => [
        T.crystals(18.5, 19.5, 1.7, 5),
        T.crystals(29.5, 28.5, 1.7, 8),
        T.crystals(29, 19, 1.2, 15),
        T.crystals(19, 29, 1.2, 25),
        T.chasm([[12, 10], [17, 9.2], [21, 11], [20.5, 13], [16, 12.2], [12.5, 13.2]]),
        T.chasm([[36, 38], [31, 38.8], [27, 37], [27.5, 35], [32, 35.8], [35.5, 34.8]]),
        T.monolith(13, 33, 2.4, 2.4, 20),
        T.monolith(35, 15, 2.4, 2.4, -20),
        ...ruinBlock(2.5, 29.5, 7, 5, 3),
        ...ruinBlock(38.5, 13.5, 7, 5, 1),
        T.rubble(24, 36, 1.8, 31),
        T.rubble(24, 12, 1.8, 37),
      ],
    },

    gearfall: {
      id: 'gearfall',
      name: 'Scrap War',
      place: 'The Gearfall Wastes',
      tag: 'Salvage battle',
      brief: 'The wreckage of a hundred realities piles up in the Gearfall Wastes. A starship has fallen out of a Rift overnight, still warm. The Nexari are not here yet. Take what you can.',
      goal: 'Five salvage objectives, worth 1 VP each at the end of every round. The fallen starship in the middle is worth 2. Most VP after five rounds wins.',
      sky: 'gearfall',
      zones: { dominion: [2, 38, 46, 47.5], swarm: [2, 0.5, 46, 10] },
      armies: FULL,
      objectives: [
        { x: 24, y: 24, name: 'Fallen starship', vp: 2 },
        { x: 7, y: 20, name: 'Gun wreck', vp: 1 },
        { x: 41, y: 28, name: 'Engine block', vp: 1 },
        { x: 16, y: 33, name: 'Vault bones', vp: 1 },
        { x: 32, y: 15, name: 'Cargo pod', vp: 1 },
      ],
      terrain: () => [
        T.hull(24, 24, 11, 3.2, -24),
        T.scrapheap(12, 13, 3.4, 43),
        T.scrapheap(36, 35, 3.4, 47),
        T.scrap(6, 31, 2.6, 53),
        T.scrap(42, 17, 2.6, 57),
        T.scrap(24, 35.5, 2, 59),
        T.scrap(24, 12.5, 2, 67),
        T.monolith(16, 22, 1.4, 4, 15),
        T.monolith(32, 26, 1.4, 4, 15),
        T.crater(38, 7, 1.8, 73),
        T.crater(10, 41, 1.8, 79),
      ],
    },
  };

  const order = ['first_blood', 'hold_the_line', 'the_nest', 'rift_surge', 'gearfall'];

  RB.missions = { list: missions, order, T };
})(typeof window !== 'undefined' ? (window.RB = window.RB || {}) : (globalThis.RB = globalThis.RB || {}));
