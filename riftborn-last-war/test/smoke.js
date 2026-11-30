const RB = require('./load');
const E = RB.engine;
let fails = 0;
const ok = (c, msg) => { if (!c) { fails++; console.log('FAIL', msg); } };
for (const id of RB.missions.order) {
  const t0 = Date.now();
  const G = E.newGame(id, { seed: 42 });
  const M = RB.missions.list[id];
  for (const u of G.units) {
    const z = M.zones[u.side];
    for (const m of E.alive(u)) {
      ok(m.x >= z[0] && m.x <= z[2] && m.y >= z[1] && m.y <= z[3], id + ' ' + u.name + ' outside zone ' + m.x + ',' + m.y);
    }
    ok(E.coherent(u), id + ' ' + u.name + ' not coherent');
  }
  const all = G.units.flatMap((u) => E.alive(u));
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) ok(E.modelEdge(all[i], all[j]) >= -1e-6, id + ' overlap');
  console.log(id, 'units', G.units.length, 'models', all.length, (Date.now() - t0) + 'ms');
}
console.log(fails ? fails + ' failures' : 'all ok');
