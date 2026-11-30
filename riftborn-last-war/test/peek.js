// Shows unit positions and objective control at the end of each round.
const RB = require('./load');
const E = RB.engine;
const id = process.argv[2] || 'gearfall';
const G = E.newGame(id, { dominion: 'ai', swarm: 'ai', seed: +(process.argv[3] || 1000) });
E.startBattle(G);
let round = 1;
const show = () => {
  console.log('--- end of round', round, 'VP', G.vp.dominion, G.vp.swarm, 'RE', G.re.dominion, G.re.swarm);
  for (const o of G.objectives) { const n = E.objectiveCounts(G, o); console.log('  obj', o.name.padEnd(16), 'D', n.dominion, 'S', n.swarm); }
  for (const u of G.units) if (E.isAlive(u)) { const c = RB.path.centroid(E.alive(u)); console.log('  ', u.side.padEnd(8), u.name.padEnd(16), E.alive(u).length, c.x.toFixed(1), c.y.toFixed(1)); }
};
let guard = 0;
while (!G.result && guard++ < 2000) {
  if (G.phase === 'initiative') { show(); round = G.round; E.chooseFirst(G, G.initWinner); continue; }
  RB.ai.act(G, G.turn);
}
show();
console.log(G.result);
