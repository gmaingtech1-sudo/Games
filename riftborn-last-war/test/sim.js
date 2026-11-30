// Plays whole battles AI against AI and checks the rules hold at every step.
// node test/sim.js [games per mission] [mission]
const RB = require('./load');
const E = RB.engine;
const U = RB.util;
const games = +(process.argv[2] || 4);
const only = process.argv[3];
let problems = 0;
const bad = (G, msg) => { problems++; if (problems < 30) console.log('  !! r' + G.round + ' ' + msg); };

function check(G) {
  const all = [];
  for (const u of G.units) for (const m of u.models) if (!m.dead) all.push([u, m]);
  for (const [u, m] of all) {
    if (!isFinite(m.x) || !isFinite(m.y)) bad(G, u.name + ' NaN position');
    if (m.x < m.r - 0.01 || m.y < m.r - 0.01 || m.x > 48 - m.r + 0.01 || m.y > 48 - m.r + 0.01) bad(G, u.name + ' off the table ' + m.x.toFixed(2) + ',' + m.y.toFixed(2));
    for (const t of G.terrain) if (t.impassable && U.distPointPoly(m.x, m.y, t.poly) < m.r - 0.02) bad(G, u.name + ' inside ' + t.kind);
  }
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const d = E.modelEdge(all[i][1], all[j][1]);
    if (d < -0.02) bad(G, 'overlap ' + all[i][0].name + ' / ' + all[j][0].name + ' ' + d.toFixed(2));
  }
}

const stats = {};
for (const id of RB.missions.order) {
  if (only && id !== only) continue;
  stats[id] = { dominion: 0, swarm: 0, draw: 0, ms: 0, acts: 0, maxMs: 0 };
  for (let g = 0; g < games; g++) {
    const G = E.newGame(id, { dominion: 'ai', swarm: 'ai', seed: 1000 + g * 7 });
    let ev = E.startBattle(G);
    let guard = 0;
    while (!G.result && guard++ < 2000) {
      if (G.phase === 'initiative') { ev = E.chooseFirst(G, RB.ai.chooseFirst(G, G.initWinner)); continue; }
      const t0 = Date.now();
      const side = G.turn;
      const before = G.current;
      ev = RB.ai.act(G, side);
      const dt = Date.now() - t0;
      stats[id].ms += dt; stats[id].acts++; stats[id].maxMs = Math.max(stats[id].maxMs, dt);
      if (!ev.length && G.current === before && !G.result) { bad(G, 'AI made no progress for ' + side); break; }
      check(G);
    }
    if (guard >= 2000) bad(G, 'game did not end');
    const lostC = G.log.filter((l) => /fell out of coherency/.test(l.text));
    if (lostC.length) console.log('  coherency losses:', lostC.map((l) => l.text).join(' | '));
    const w = G.result ? G.result.winner || 'draw' : 'draw';
    stats[id][w]++;
    console.log(id, '#' + g, '→', w, '|', G.result && G.result.reason, '| VP', G.vp.dominion, '-', G.vp.swarm,
      '| left D', G.units.filter((u) => u.side === 'dominion' && E.isAlive(u)).length, 'S', G.units.filter((u) => u.side === 'swarm' && E.isAlive(u)).length);
  }
}
for (const id in stats) {
  const s = stats[id];
  console.log(id.padEnd(14), 'Dominion', s.dominion, 'Riftspawn', s.swarm, 'draw', s.draw, '| avg', (s.ms / s.acts).toFixed(0) + 'ms/act, max', s.maxMs + 'ms');
}
console.log(problems ? problems + ' problems' : 'no rule problems');
