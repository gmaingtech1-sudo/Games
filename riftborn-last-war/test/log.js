// Prints the battle log of one AI vs AI game: node test/log.js mission seed
const RB = require('./load');
const E = RB.engine;
const id = process.argv[2] || 'rift_surge';
const G = E.newGame(id, { dominion: 'ai', swarm: 'ai', seed: +(process.argv[3] || 1000) });
E.startBattle(G);
let guard = 0;
const acts = [];
while (!G.result && guard++ < 2000) {
  if (G.phase === 'initiative') { E.chooseFirst(G, G.initWinner); continue; }
  const side = G.turn;
  const cur = G.current;
  const ev = RB.ai.act(G, side);
  const u = E.unitById(G, cur || G.current) ;
}
for (const l of G.log) console.log('R' + l.r, l.text);
