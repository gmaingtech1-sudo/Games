/* Shardstorm — game data: weapons, passives, heroes, enemies, bosses, stages
   and the permanent upgrades sold in the Forge. Numbers live here so the
   balance can be tuned without touching the game logic. */
(function (SS) {
  'use strict';

  /* Weapons. Each has five levels and an evolution, unlocked once the weapon
     is at level 5 and you own its paired passive. */
  SS.WEAPONS = {
    bolt: {
      name: 'Arc Bolt',
      color: '#5ff4ff',
      pair: 'haste',
      levels: [
        { dmg: 10, cd: 1.0, n: 1, pierce: 1, text: 'Fires a homing bolt at the nearest enemy.' },
        { dmg: 13, cd: 0.9, n: 1, pierce: 1, text: '+30% damage, fires faster.' },
        { dmg: 13, cd: 0.8, n: 2, pierce: 1, text: '+1 bolt.' },
        { dmg: 17, cd: 0.75, n: 2, pierce: 2, text: 'Bolts pierce one more enemy. +30% damage.' },
        { dmg: 20, cd: 0.6, n: 3, pierce: 2, text: '+1 bolt, fires faster.' },
      ],
      evo: { name: 'Storm Lance', dmg: 24, cd: 0.24, n: 2, pierce: 99, text: 'A relentless stream of lances that pierce everything.' },
    },
    orbit: {
      name: 'Orbit Blades',
      color: '#ff5ad8',
      pair: 'reach',
      levels: [
        { dmg: 8, n: 2, rad: 62, spin: 3.2, text: 'Two blades whirl around you, cutting whatever they touch.' },
        { dmg: 10, n: 3, rad: 64, spin: 3.3, text: '+1 blade, +25% damage.' },
        { dmg: 12, n: 3, rad: 72, spin: 3.6, text: 'Wider orbit, faster spin, +20% damage.' },
        { dmg: 14, n: 4, rad: 76, spin: 3.8, text: '+1 blade.' },
        { dmg: 17, n: 5, rad: 84, spin: 4.2, text: '+1 blade, wider orbit.' },
      ],
      evo: { name: 'Halo Saw', dmg: 28, n: 8, rad: 100, spin: 5, text: 'Eight great saws that sweep in and out.' },
    },
    nova: {
      name: 'Nova Pulse',
      color: '#ffd23d',
      pair: 'vitality',
      levels: [
        { dmg: 14, cd: 3.2, rad: 110, kb: 170, text: 'Releases a ring of force that blasts enemies back.' },
        { dmg: 18, cd: 3.0, rad: 125, kb: 180, text: '+30% damage, bigger ring.' },
        { dmg: 22, cd: 2.8, rad: 140, kb: 190, text: 'Pulses more often, bigger ring.' },
        { dmg: 28, cd: 2.5, rad: 155, kb: 200, text: '+25% damage, pulses more often.' },
        { dmg: 34, cd: 2.2, rad: 175, kb: 210, text: 'Bigger ring, pulses more often.' },
      ],
      evo: { name: 'Sun Heart', dmg: 55, cd: 1.7, rad: 230, kb: 250, heal: 4, text: 'A blazing pulse that mends you each time it fires.' },
    },
    chain: {
      name: 'Chain Spark',
      color: '#9d8cff',
      pair: 'might',
      levels: [
        { dmg: 12, cd: 1.6, jumps: 2, text: 'Lightning strikes an enemy and leaps to 2 more.' },
        { dmg: 15, cd: 1.5, jumps: 3, text: '+1 leap, +25% damage.' },
        { dmg: 18, cd: 1.4, jumps: 4, text: '+1 leap, strikes more often.' },
        { dmg: 22, cd: 1.3, jumps: 5, text: '+1 leap, +20% damage.' },
        { dmg: 26, cd: 1.1, jumps: 6, text: '+1 leap, strikes more often.' },
      ],
      evo: { name: 'Thunder Crown', dmg: 36, cd: 0.8, jumps: 10, sky: 3, text: 'Endless lightning, and bolts that fall from the sky.' },
    },
    spray: {
      name: 'Shard Spray',
      color: '#a8ff3e',
      pair: 'multishot',
      levels: [
        { dmg: 7, cd: 0.9, n: 3, spread: 0.5, pierce: 1, text: 'Fires a fan of 3 crystal shards at the nearest enemy.' },
        { dmg: 8, cd: 0.85, n: 4, spread: 0.55, pierce: 1, text: '+1 shard.' },
        { dmg: 10, cd: 0.8, n: 5, spread: 0.6, pierce: 1, text: '+1 shard, +25% damage.' },
        { dmg: 11, cd: 0.7, n: 5, spread: 0.62, pierce: 2, text: 'Shards pierce one more enemy, fire faster.' },
        { dmg: 13, cd: 0.6, n: 6, spread: 0.66, pierce: 2, text: '+1 shard, fires faster.' },
      ],
      evo: { name: 'Prism Storm', dmg: 16, cd: 0.5, n: 16, spread: 0, pierce: 3, text: 'Shards burst out in every direction at once.' },
    },
    mine: {
      name: 'Void Mine',
      color: '#ff7a3d',
      pair: 'armor',
      levels: [
        { dmg: 30, cd: 2.2, n: 1, blast: 60, text: 'Drops a mine that blows up when an enemy steps on it.' },
        { dmg: 38, cd: 2.0, n: 1, blast: 66, text: '+25% damage, bigger blast.' },
        { dmg: 46, cd: 1.8, n: 2, blast: 72, text: '+1 mine.' },
        { dmg: 56, cd: 1.6, n: 2, blast: 80, text: '+20% damage, bigger blast.' },
        { dmg: 70, cd: 1.4, n: 3, blast: 90, text: '+1 mine, bigger blast.' },
      ],
      evo: { name: 'Singularity', dmg: 110, cd: 1.6, n: 2, blast: 130, pull: 170, text: 'Mines tear open black holes that swallow the swarm.' },
    },
    beam: {
      name: 'Photon Beam',
      color: '#ff4f6d',
      pair: 'magnet',
      levels: [
        { dmg: 18, cd: 2.2, n: 1, width: 10, len: 360, text: 'A laser lances through every enemy in a line.' },
        { dmg: 22, cd: 2.0, n: 1, width: 12, len: 370, text: '+20% damage, fires faster.' },
        { dmg: 28, cd: 1.8, n: 1, width: 14, len: 380, text: '+25% damage, wider beam.' },
        { dmg: 34, cd: 1.6, n: 2, width: 16, len: 390, text: '+1 beam.' },
        { dmg: 42, cd: 1.4, n: 2, width: 18, len: 400, text: '+25% damage, fires faster.' },
      ],
      evo: { name: 'Siphon Ray', dmg: 60, cd: 0.9, n: 3, width: 24, len: 480, heal: 1, text: 'Three great rays that drain life from all they burn.' },
    },
    disc: {
      name: 'Ricochet Disc',
      color: '#3dffc5',
      pair: 'swift',
      levels: [
        { dmg: 12, cd: 1.8, n: 1, range: 220, text: 'Throws a spinning disc that slices out and back.' },
        { dmg: 15, cd: 1.7, n: 1, range: 240, text: '+25% damage, flies further.' },
        { dmg: 18, cd: 1.6, n: 2, range: 240, text: '+1 disc.' },
        { dmg: 22, cd: 1.5, n: 2, range: 260, text: '+20% damage, flies further.' },
        { dmg: 26, cd: 1.3, n: 3, range: 270, text: '+1 disc, throws faster.' },
      ],
      evo: { name: 'Twin Comet', dmg: 34, cd: 1.0, n: 4, range: 320, text: 'Four blazing comets spiral out and home back.' },
    },
  };

  SS.PASSIVES = {
    might: { name: 'Might', color: '#ff4f6d', max: 5, text: '+10% damage.' },
    haste: { name: 'Haste', color: '#5ff4ff', max: 5, text: 'Weapons recharge 8% faster.' },
    reach: { name: 'Reach', color: '#ff5ad8', max: 5, text: '+12% area and size.' },
    multishot: { name: 'Multishot', color: '#a8ff3e', max: 3, text: '+1 projectile for every weapon.' },
    vitality: { name: 'Vitality', color: '#ffd23d', max: 5, text: '+20 max health, heal 0.3 per second.' },
    armor: { name: 'Plating', color: '#ff7a3d', max: 5, text: 'Take 1 less damage from every hit.' },
    swift: { name: 'Swift', color: '#3dffc5', max: 5, text: '+8% move speed, +10% projectile speed.' },
    magnet: { name: 'Magnet', color: '#9d8cff', max: 5, text: '+40% pickup range, +5% XP.' },
  };

  SS.HEROES = [
    { id: 'kai', name: 'Kai', color: '#5ff4ff', weapon: 'bolt', price: 0, shape: 'kai',
      perk: '+10% XP', mods: { xp: 0.1 } },
    { id: 'lyra', name: 'Lyra', color: '#ff5ad8', weapon: 'orbit', price: 250, shape: 'lyra',
      perk: '+15% area, −10 health', mods: { area: 0.15, hp: -10 } },
    { id: 'juno', name: 'Juno', color: '#a8ff3e', weapon: 'spray', price: 500, shape: 'juno',
      perk: '+12% move speed', mods: { speed: 0.12 } },
    { id: 'orin', name: 'Orin', color: '#ffb13d', weapon: 'nova', price: 800, shape: 'orin',
      perk: '+40 health, +1 plating, −8% speed', mods: { hp: 40, armor: 1, speed: -0.08 } },
    { id: 'vesper', name: 'Vesper', color: '#b48cff', weapon: 'chain', price: 1200, shape: 'vesper',
      perk: '+15% damage, −20 health', mods: { might: 0.15, hp: -20 } },
  ];

  /* Enemies. ai: chase (default), dash, ranged, bomb, split, weave. */
  SS.ENEMIES = {
    mite: { hp: 5, spd: 80, r: 9, dmg: 5, xp: 1, color: '#ff3df0', shape: 'tri', mass: 0.6, rotate: true },
    drone: { hp: 10, spd: 58, r: 12, dmg: 8, xp: 1, color: '#4d8bff', shape: 'diamond', mass: 1, rotate: true },
    brute: { hp: 60, spd: 40, r: 20, dmg: 14, xp: 4, color: '#ff9a2e', shape: 'hex', mass: 3 },
    dasher: { hp: 22, spd: 52, r: 12, dmg: 12, xp: 2, color: '#ffe23d', shape: 'arrow', mass: 1, ai: 'dash', rotate: true },
    spitter: { hp: 26, spd: 46, r: 13, dmg: 9, xp: 3, color: '#5dff7a', shape: 'eye', mass: 1.2, ai: 'ranged' },
    splitter: { hp: 36, spd: 44, r: 16, dmg: 10, xp: 3, color: '#a06bff', shape: 'square', mass: 1.6, ai: 'split' },
    bomber: { hp: 16, spd: 74, r: 11, dmg: 24, xp: 2, color: '#ff4040', shape: 'spike', mass: 0.8, ai: 'bomb' },
    wraith: { hp: 30, spd: 72, r: 13, dmg: 12, xp: 3, color: '#b8fbff', shape: 'ghost', mass: 0.8, ai: 'weave', rotate: true },
  };

  SS.BOSSES = {
    warden: {
      name: 'The Warden', hp: 1200, spd: 46, r: 44, dmg: 18, color: '#ff3df0', shape: 'warden',
      attacks: ['ring', 'summon', 'ring', 'charge'], ring: 18, arms: 3, cool: 2.6, minion: 'mite', xp: 150, gold: 25,
    },
    hydra: {
      name: 'Hydra Core', hp: 4200, spd: 54, r: 48, dmg: 24, color: '#ffb02e', shape: 'hydra',
      attacks: ['spiral', 'charge', 'ring', 'summon'], ring: 22, arms: 3, cool: 2.3, minion: 'dasher', xp: 300, gold: 40,
    },
    eclipse: {
      name: 'The Eclipse', hp: 18000, spd: 58, r: 56, dmg: 30, color: '#ff2d55', shape: 'eclipse',
      attacks: ['spiral', 'ring', 'charge', 'summon'], ring: 28, arms: 4, cool: 2.0, minion: 'wraith', xp: 400, gold: 80,
    },
  };

  /* Stages. roster: who can spawn and from when (seconds). events: scripted
     swarms. Bosses arrive at fixed times; beating the last one wins. */
  SS.STAGES = [
    {
      name: 'Neon Grid',
      blurb: 'Where it all begins. The swarm is waking up.',
      bg: '#07061a', grid: '#3b2bff', accent: '#ff3df0',
      hp: 1, dmg: 1, spd: 1, gold: 1, reward: 100,
      roster: [
        { type: 'mite', from: 0, w: 4 },
        { type: 'drone', from: 0, w: 5 },
        { type: 'dasher', from: 50, w: 2 },
        { type: 'spitter', from: 100, w: 1.6 },
        { type: 'brute', from: 130, w: 1.4 },
        { type: 'splitter', from: 210, w: 1.4 },
        { type: 'bomber', from: 250, w: 1.4 },
        { type: 'wraith', from: 400, w: 1.8 },
      ],
      events: [
        { t: 40, kind: 'ring', type: 'mite', n: 22 },
        { t: 95, kind: 'swarm', type: 'drone', n: 18 },
        { t: 150, kind: 'stampede', type: 'dasher', n: 12 },
        { t: 250, kind: 'ring', type: 'drone', n: 32 },
        { t: 320, kind: 'swarm', type: 'bomber', n: 14 },
        { t: 430, kind: 'ring', type: 'splitter', n: 22 },
        { t: 500, kind: 'stampede', type: 'wraith', n: 18 },
        { t: 560, kind: 'ring', type: 'brute', n: 24 },
      ],
      bosses: [
        { t: 180, id: 'warden' },
        { t: 360, id: 'hydra' },
        { t: 600, id: 'eclipse', final: true },
      ],
    },
    {
      name: 'Crystal Depths',
      blurb: 'Tougher, faster, and the wraiths come early.',
      bg: '#02100e', grid: '#00c9a2', accent: '#7d5bff',
      hp: 1.7, dmg: 1.3, spd: 1.06, gold: 1.6, reward: 200,
      roster: [
        { type: 'drone', from: 0, w: 4 },
        { type: 'mite', from: 0, w: 3 },
        { type: 'wraith', from: 30, w: 2 },
        { type: 'spitter', from: 60, w: 2 },
        { type: 'dasher', from: 90, w: 2 },
        { type: 'splitter', from: 150, w: 1.6 },
        { type: 'brute', from: 200, w: 1.5 },
        { type: 'bomber', from: 260, w: 1.8 },
      ],
      events: [
        { t: 35, kind: 'ring', type: 'drone', n: 24 },
        { t: 100, kind: 'stampede', type: 'wraith', n: 16 },
        { t: 160, kind: 'swarm', type: 'spitter', n: 12 },
        { t: 240, kind: 'ring', type: 'splitter', n: 22 },
        { t: 300, kind: 'stampede', type: 'dasher', n: 18 },
        { t: 420, kind: 'ring', type: 'bomber', n: 28 },
        { t: 500, kind: 'swarm', type: 'brute', n: 16 },
        { t: 560, kind: 'ring', type: 'wraith', n: 36 },
      ],
      bosses: [
        { t: 180, id: 'warden' },
        { t: 360, id: 'hydra' },
        { t: 600, id: 'eclipse', final: true },
      ],
    },
    {
      name: 'The Void',
      blurb: 'Nothing holds back here. Only legends walk out.',
      bg: '#0d0206', grid: '#ff2d55', accent: '#ffb02e',
      hp: 2.6, dmg: 1.6, spd: 1.12, gold: 2.4, reward: 400,
      roster: [
        { type: 'mite', from: 0, w: 3 },
        { type: 'drone', from: 0, w: 3 },
        { type: 'dasher', from: 20, w: 2 },
        { type: 'wraith', from: 40, w: 2 },
        { type: 'bomber', from: 60, w: 2 },
        { type: 'spitter', from: 90, w: 2 },
        { type: 'splitter', from: 120, w: 1.6 },
        { type: 'brute', from: 150, w: 1.6 },
      ],
      events: [
        { t: 30, kind: 'ring', type: 'mite', n: 30 },
        { t: 80, kind: 'stampede', type: 'dasher', n: 18 },
        { t: 140, kind: 'ring', type: 'bomber', n: 26 },
        { t: 220, kind: 'swarm', type: 'wraith', n: 24 },
        { t: 290, kind: 'ring', type: 'brute', n: 24 },
        { t: 400, kind: 'stampede', type: 'wraith', n: 24 },
        { t: 470, kind: 'ring', type: 'splitter', n: 30 },
        { t: 540, kind: 'swarm', type: 'bomber', n: 24 },
      ],
      bosses: [
        { t: 180, id: 'warden' },
        { t: 360, id: 'hydra' },
        { t: 480, id: 'warden' },
        { t: 600, id: 'eclipse', final: true },
      ],
    },
  ];

  /* Permanent upgrades bought with gold between runs. */
  SS.UPGRADES = [
    { id: 'power', name: 'Power', text: '+5% damage', cost: [80, 160, 280, 450, 700] },
    { id: 'vigor', name: 'Vigor', text: '+12 max health', cost: [60, 120, 220, 350, 550] },
    { id: 'recovery', name: 'Recovery', text: 'Heal 0.15 per second', cost: [150, 300, 550] },
    { id: 'swift', name: 'Swiftness', text: '+4% move speed', cost: [100, 220, 400] },
    { id: 'haste', name: 'Tempo', text: 'Weapons recharge 3% faster', cost: [150, 320, 600] },
    { id: 'magnet', name: 'Attraction', text: '+15% pickup range', cost: [60, 140, 260] },
    { id: 'growth', name: 'Growth', text: '+6% XP', cost: [100, 200, 340, 520, 780] },
    { id: 'greed', name: 'Greed', text: '+12% gold', cost: [80, 180, 320, 500, 760] },
    { id: 'reroll', name: 'Insight', text: '+1 reroll each run', cost: [200, 400, 700] },
    { id: 'revive', name: 'Second Wind', text: 'Come back once at half health', cost: [900] },
  ];
})(window.SS = window.SS || {});
