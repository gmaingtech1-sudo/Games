/* Riftborn: The Last War — factions, unit cards, weapons and traits.
   Stats follow Core Rules Part 1. The two example profiles (Varkonian Legionary,
   Riftspawn Swarmer, volt rifle, rending claws) are copied exactly; every other
   profile is provisional until the Army steps deliver the final cards. */
(function (RB) {
  'use strict';

  const factions = {
    dominion: {
      id: 'dominion',
      name: 'Varkonian Dominion',
      short: 'Dominion',
      tagline: 'Armoured soldiers and war machines',
      color: '#7DB3F0',
      deep: '#1B3358',
      trim: '#E8C26A',
      quote: ['Order is the only wall that never falls.', 'First Article of the Iron Oath'],
      plays: 'Tough and reliable. Strong at range and holding ground, but slower than most enemies. Hold a strong position, build a firing line, and destroy the enemy before they arrive.',
    },
    swarm: {
      id: 'swarm',
      name: 'Riftspawn',
      short: 'Riftspawn',
      tagline: 'Alien creatures and evolving monsters',
      color: '#A6E35E',
      deep: '#2B3D12',
      trim: '#D58BFF',
      quote: ['You cannot negotiate with a storm. You cannot reason with the swarm.', 'Veilkeeper teaching'],
      plays: 'Fast and numerous. Deadly in melee, weak at range, and individually fragile. Close the distance fast, surround the enemy and overwhelm them before their firepower takes over.',
    },
  };

  // range 0 means Melee.
  const weapons = {
    volt_rifle:      { name: 'Volt rifle', range: 24, at: 1, pw: 1, d: 1, traits: ['Rapid'] },
    volt_pistol:     { name: 'Volt pistol', range: 12, at: 1, pw: 1, d: 1, traits: ['Pistol'] },
    power_sabre:     { name: 'Power sabre', range: 0, at: 3, pw: 1, d: 1, traits: ['Precise'] },
    shield_maul:     { name: 'Shield maul', range: 0, at: 2, pw: 1, d: 1, traits: [] },
    flame_projector: { name: 'Flame projector', range: 8, at: 2, pw: 1, d: 1, traits: ['Blast'] },
    breaching_axe:   { name: 'Breaching axe', range: 0, at: 2, pw: 1, d: 1, traits: [] },
    rift_lance:      { name: 'Rift-core lance', range: 36, at: 2, pw: 2, d: 2, traits: ['Heavy', 'Rift-charged'] },
    battle_cannon:   { name: 'Rift-core cannon', range: 36, at: 2, pw: 2, d: 2, traits: ['Heavy', 'Blast', 'Rift-charged'] },
    iron_stomp:      { name: 'Iron stomp', range: 0, at: 3, pw: 1, d: 2, traits: [] },
    rending_claws:   { name: 'Rending claws', range: 0, at: 2, pw: 0, d: 1, traits: ['Rending'] },
    scything_talons: { name: 'Scything talons', range: 0, at: 3, pw: 1, d: 1, traits: ['Rending'] },
    corrosive_bile:  { name: 'Corrosive bile', range: 18, at: 2, pw: 1, d: 1, traits: ['Indirect', 'Rift-charged'] },
    crushing_claws:  { name: 'Crushing claws', range: 0, at: 3, pw: 2, d: 2, traits: [] },
    great_talons:    { name: 'Great talons', range: 0, at: 4, pw: 2, d: 2, traits: ['Reach'] },
    spore_gout:      { name: 'Spore gout', range: 12, at: 2, pw: 0, d: 1, traits: ['Blast'] },
    close_combat:    { name: 'Close combat', range: 0, at: 1, pw: 0, d: 1, traits: [] },
  };
  for (const id in weapons) weapons[id].id = id;

  const traits = {
    Rapid: "The weapon's Attacks are doubled when the target is within half range.",
    Heavy: '−1 to hit if the firing unit took a Move action this activation.',
    Pistol: 'Can be fired while engaged, but only at a unit the firer is engaged with.',
    Blast: '+1 Attack for every 5 models in the target unit.',
    Rending: 'Unmodified hit rolls of 6 cause damage automatically, with no save allowed.',
    Precise: 'The attacker chooses which model in the target unit takes the damage.',
    Reach: 'Melee weapon. The model can attack enemies within 2" instead of 1".',
    Indirect: 'Can target units that are not in line of sight, with −1 to hit.',
    'Rift-charged': 'Can be Overcharged with Rift Energy (provisional rule, see Rift Energy).',
  };

  // r = base radius in inches (a 25mm base is about 1" across).
  // pts = a rough value used by the AI to weigh up targets.
  const units = {
    captain: {
      faction: 'dominion', name: 'Field Captain', role: 'Commander', count: 1, r: 0.55,
      M: 5, A: 3, F: 3, AR: 3, W: 3, N: 8, weapons: ['volt_pistol', 'power_sabre'], pts: 60,
      abilities: ['order'],
      blurb: 'Field Captains lead from the front. Their orders keep the battle line together.',
    },
    legionaries: {
      faction: 'dominion', name: 'Legionaries', role: 'Battle line', count: 5, r: 0.5,
      M: 5, A: 4, F: 4, AR: 3, W: 1, N: 7, weapons: ['volt_rifle'], pts: 15,
      blurb: 'The core of every Legion: armoured infantry in disciplined lines, armed with volt rifles.',
    },
    bastion: {
      faction: 'dominion', name: 'Bastion Guard', role: 'Defensive line', count: 3, r: 0.62,
      M: 4, A: 4, F: 4, AR: 2, W: 2, N: 8, weapons: ['volt_pistol', 'shield_maul'], pts: 32,
      blurb: 'Shield-bearers who hold key ground against any assault. They still carry nine marks on their shields for the Siege of the Engine Gate.',
    },
    breachers: {
      faction: 'dominion', name: 'Breacher Squad', role: 'Assault', count: 4, r: 0.5,
      M: 5, A: 4, F: 4, AR: 3, W: 1, N: 7, weapons: ['flame_projector', 'breaching_axe'], pts: 20,
      blurb: 'Short-range weapons and flame projectors to clear enemies from cover. Built to stop the swarm.',
    },
    lancers: {
      faction: 'dominion', name: 'Lancer Team', role: 'Specialists', count: 2, r: 0.62,
      M: 4, A: 4, F: 5, AR: 3, W: 2, N: 7, weapons: ['rift_lance'], pts: 40,
      blurb: 'Specialists crewing a Rift-core lance. The Rift Energy inside is caged in armour, never let loose.',
    },
    ironstrider: {
      faction: 'dominion', name: 'Ironstrider', role: 'War machine', count: 1, r: 1.25,
      M: 6, A: 4, F: 4, AR: 2, W: 9, N: 9, weapons: ['battle_cannon', 'iron_stomp'], pts: 150,
      blurb: 'A walking war machine with a name, a history and a crew who serve it for life. Losing one is mourned like losing a commander.',
    },
    broodmother: {
      faction: 'swarm', name: 'Brood-Mother', role: 'Heart of the Brood', count: 1, r: 1.5,
      M: 6, A: 5, F: 3, AR: 4, W: 10, N: 8, weapons: ['spore_gout', 'great_talons'], pts: 150,
      abilities: ['spawn'],
      blurb: 'A huge creature at the heart of the Brood. She spawns new creatures and drives the swarm forward.',
    },
    swarmers: {
      faction: 'swarm', name: 'Swarmers', role: 'Swarm', count: 10, r: 0.5,
      M: 8, A: 6, F: 4, AR: 6, W: 1, N: 5, weapons: ['rending_claws'], pts: 7,
      blurb: 'The smallest and most common Riftspawn: fast, clawed hunters that attack in huge numbers.',
    },
    stalkers: {
      faction: 'swarm', name: 'Stalkers', role: 'Ambushers', count: 3, r: 0.62,
      M: 7, A: 5, F: 3, AR: 5, W: 2, N: 6, weapons: ['scything_talons'], pts: 30,
      abilities: ['camouflage'],
      blurb: 'Camouflaged ambush predators that strike from hiding and vanish again.',
    },
    spitters: {
      faction: 'swarm', name: 'Spitters', role: 'Living artillery', count: 4, r: 0.5,
      M: 6, A: 4, F: 5, AR: 5, W: 1, N: 5, weapons: ['corrosive_bile'], pts: 15,
      blurb: 'They launch corrosive bile from range, the closest thing the swarm has to artillery.',
    },
    brutes: {
      faction: 'swarm', name: 'Brutes', role: 'Line breakers', count: 2, r: 0.8,
      M: 6, A: 6, F: 3, AR: 3, W: 4, N: 7, weapons: ['crushing_claws'], pts: 55,
      blurb: 'Hulking, armoured beasts that smash through battle lines. Evolved to break Varkonian armour.',
    },
  };
  for (const id in units) units[id].id = id;

  const abilities = {
    order: {
      name: 'Order (provisional)',
      text: 'Once per activation, free: pick another friendly unit within 6" that has not activated this round. It gets +1 to hit on its next Shoot action this round.',
    },
    spawn: {
      name: 'Spawn',
      text: 'Action: return up to D3 slain Swarmers to a friendly Swarmer unit within 6" of the Brood-Mother.',
    },
    camouflage: {
      name: 'Camouflage',
      text: 'Ranged attacks against this unit from more than 12" away suffer −1 to hit.',
    },
  };

  // Riftspawn evolutions (provisional Rift Energy rule).
  const evolutions = {
    carapace: { name: 'Hardened Carapace', text: 'Armour improves by 1 (6+ becomes 5+).' },
    claws: { name: 'Razor Claws', text: 'Melee weapons get +1 Power.' },
    fleet: { name: 'Fleet Limbs', text: '+2" Move.' },
  };

  const actions = {
    move: 'Move each model up to its Move stat. Can be taken twice, but a unit that moves twice cannot Shoot or Charge.',
    shoot: 'Attack an enemy unit with ranged weapons.',
    charge: 'Charge an enemy within 12": roll a D6 + Move. If you reach base contact, strike first with +1 to hit, then they strike back. Ends the activation.',
    fight: 'Attack an enemy unit you are already engaged with. Only you attack.',
    aim: '+1 to hit with this unit\'s next Shoot action this activation.',
    hold: 'Take no further action. Ends the activation.',
    withdraw: 'Uses both actions. Enemies in base contact make a Parting Strike, then the unit moves up to its Move and must end more than 1" from every enemy.',
    spawn: abilities.spawn.text,
    order: abilities.order.text,
  };

  RB.data = { factions, weapons, traits, units, abilities, evolutions, actions };
})(typeof window !== 'undefined' ? (window.RB = window.RB || {}) : (globalThis.RB = globalThis.RB || {}));
