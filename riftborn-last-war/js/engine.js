/* Riftborn: The Last War — the rules.
   Core Rules Part 1 as written: five battle rounds, initiative roll-offs,
   alternating activations with two actions each, Move / Shoot / Charge / Fight /
   Aim / Hold / Withdraw, coherency, line of sight, cover, the Clash, and the nine
   weapon traits. Objectives, Rift Energy and orders are provisional stand-ins for
   Core Rules Part 2.

   Every action returns a list of events. The game state is already updated when
   the call returns; the events let the screen replay what happened, step by step. */
(function (RB) {
  'use strict';
  const U = RB.util;
  const D = RB.data;
  const P = RB.path;

  const ROUNDS = 5;
  const ENGAGE = 1;        // engaged range
  const CHARGE_RANGE = 12;
  const OBJ_RANGE = 3;     // provisional: models within 3" of an objective count towards it
  const RE_MAX = 6;
  const SIDES = ['dominion', 'swarm'];
  const other = (s) => (s === 'dominion' ? 'swarm' : 'dominion');
  const ROMAN = ['', ' I', ' II', ' III', ' IV', ' V', ' VI', ' VII', ' VIII'];

  // ------------------------------------------------------------ setup
  function newGame(missionId, opts) {
    opts = opts || {};
    const M = RB.missions.list[missionId];
    const G = {
      v: 1,
      mission: missionId,
      ctrl: { dominion: opts.dominion || 'human', swarm: opts.swarm || 'ai' },
      round: 1,
      phase: 'deploy',
      first: null,
      turn: null,
      current: null,
      units: [],
      terrain: M.terrain(),
      objectives: M.objectives.map((o) => Object.assign({ owner: null }, o)),
      vp: { dominion: 0, swarm: 0 },
      re: { dominion: 1, swarm: 1 },
      rng: { s: opts.seed != null ? opts.seed : U.newSeed() },
      log: [],
      result: null,
      nextId: 1,
      spawned: 0,
    };
    for (const side of SIDES) {
      const list = M.armies[side];
      const counts = {};
      const totals = {};
      for (const [type] of list) totals[type] = (totals[type] || 0) + 1;
      for (const [type, x, y, size] of list) {
        counts[type] = (counts[type] || 0) + 1;
        const u = makeUnit(G, type, side, totals[type] > 1 ? ROMAN[counts[type]] : '');
        if (size && size < u.models.length) {
          u.models = u.models.slice(0, size);
          u.start = size;
        }
        G.units.push(u);
        deployAt(G, u, { x, y });
      }
    }
    log(G, M.name + ' — ' + M.place + '.');
    return G;
  }

  function makeUnit(G, type, side, suffix) {
    const T = D.units[type];
    const u = {
      id: 'u' + G.nextId++,
      type,
      side,
      name: T.name + (suffix || ''),
      models: [],
      start: T.count,
      activated: false,
      acts: [],
      moved: false,
      aimed: false,
      ordered: false,
      orderUsed: false,
      overcharge: false,
      evo: null,
      lostThisRound: 0,
    };
    for (let i = 0; i < T.count; i++) {
      u.models.push({ id: 'm' + G.nextId++, x: 0, y: 0, r: T.r, w: T.W, dead: false });
    }
    return u;
  }

  function deployAt(G, u, dest) {
    const M = RB.missions.list[G.mission];
    const T = D.units[u.type];
    const offs = P.formation(u.models.length, T.r, u.side === 'dominion' ? 'line' : 'blob');
    if (u.side === 'swarm') for (const o of offs) o.y = -o.y; // face the enemy
    const res = P.planDeploy(G, u, dest, M.zones[u.side], offs);
    if (res.ok) {
      for (const m of u.models) Object.assign(m, res.pos[m.id]);
      return true;
    }
    return false;
  }

  // Before the battle: move a whole unit somewhere else in its deployment zone.
  // (The unit's own models never block its placement.)
  function redeploy(G, u, dest) {
    if (G.phase !== 'deploy') return false;
    const M = RB.missions.list[G.mission];
    const c = P.centroid(alive(u));
    const offs = alive(u).map((m) => ({ x: m.x - c.x, y: m.y - c.y }));
    const res = P.planDeploy(G, u, dest, M.zones[u.side], offs);
    if (!res.ok) return false;
    for (const m of alive(u)) Object.assign(m, res.pos[m.id]);
    return true;
  }

  // ------------------------------------------------------------ queries
  const T = (u) => D.units[u.type];
  const alive = (u) => u.models.filter((m) => !m.dead);
  const isAlive = (u) => u.models.some((m) => !m.dead);
  const unitById = (G, id) => G.units.find((u) => u.id === id);
  const modelEdge = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r;
  const statM = (u) => T(u).M + (u.evo === 'fleet' ? 2 : 0);
  const statAR = (u) => Math.max(2, T(u).AR - (u.evo === 'carapace' ? 1 : 0));

  function unitEdge(a, b) {
    let best = Infinity;
    for (const m of a.models) {
      if (m.dead) continue;
      for (const n of b.models) {
        if (n.dead) continue;
        const d = modelEdge(m, n);
        if (d < best) best = d;
      }
    }
    return best;
  }

  function enemiesOf(G, u) {
    return G.units.filter((v) => v.side !== u.side && isAlive(v));
  }

  function engagedWith(G, u) {
    return enemiesOf(G, u).filter((v) => unitEdge(u, v) <= ENGAGE + 1e-6);
  }
  const isEngaged = (G, u) => engagedWith(G, u).length > 0;

  // Groups of models linked by 2" gaps. A unit is in coherency when it forms a single group.
  function groups(u) {
    const ms = alive(u);
    const out = [];
    const seen = new Set();
    for (const m of ms) {
      if (seen.has(m)) continue;
      const g = [m];
      seen.add(m);
      for (let i = 0; i < g.length; i++) {
        for (const n of ms) {
          if (!seen.has(n) && modelEdge(g[i], n) <= 2 + 1e-6) { seen.add(n); g.push(n); }
        }
      }
      out.push(g);
    }
    return out;
  }
  const coherent = (u) => groups(u).length <= 1;

  function weaponsOf(u) {
    return T(u).weapons.map((id) => D.weapons[id]);
  }
  const rangedOf = (u) => weaponsOf(u).filter((w) => w.range > 0);
  function meleeOf(u) {
    const ws = weaponsOf(u).filter((w) => w.range === 0);
    return ws.length ? ws : [D.weapons.close_combat];
  }
  function bestMelee(u) {
    const ws = meleeOf(u);
    let best = ws[0], bv = -1;
    for (const w of ws) {
      const v = w.at * w.d * (1 + w.pw * 0.4);
      if (v > bv) { bv = v; best = w; }
    }
    return best;
  }

  // ------------------------------------------------------------ line of sight and cover
  function blockers(G) {
    return G.terrain.filter((t) => t.blocks);
  }

  // Can model a see model b? Lines from either side and the centre of a's base
  // to either side and the centre of b's base must avoid sight-blocking terrain
  // and other models' bases (models in a's own unit don't block).
  function canSee(G, a, aUnit, b, opts) {
    const blk = (opts && opts.blk) || blockers(G);
    const bodies = (opts && opts.bodies) || bodiesExcept(G, aUnit);
    const dx = b.x - a.x, dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const px = -dy / len, py = dx / len;
    const fromPts = [[a.x, a.y], [a.x + px * a.r * 0.9, a.y + py * a.r * 0.9], [a.x - px * a.r * 0.9, a.y - py * a.r * 0.9]];
    const toPts = [[b.x, b.y], [b.x + px * b.r * 0.9, b.y + py * b.r * 0.9], [b.x - px * b.r * 0.9, b.y - py * b.r * 0.9]];
    for (const f of fromPts) {
      for (const t of toPts) {
        let clear = true;
        for (const tr of blk) {
          if (U.segHitsPoly(f[0], f[1], t[0], t[1], tr.poly)) { clear = false; break; }
        }
        if (!clear) continue;
        for (const o of bodies) {
          if (o === b) continue;
          if (U.segHitsCircle(f[0], f[1], t[0], t[1], o.x, o.y, o.r * 0.95)) { clear = false; break; }
        }
        if (clear) return true;
      }
    }
    return false;
  }

  function bodiesExcept(G, u) {
    const out = [];
    for (const v of G.units) {
      if (v === u) continue;
      for (const m of v.models) if (!m.dead) out.push(m);
    }
    return out;
  }

  // A model is in cover if it stands in cover terrain, or if terrain close to it
  // sits between it and the shooter.
  function modelInCover(G, m, from) {
    for (const t of G.terrain) {
      if (!t.cover) continue;
      if (U.distPointPoly(m.x, m.y, t.poly) <= m.r * 0.5) return true;
      if (U.distPointPoly(from.x, from.y, t.poly) < 0.3) continue; // the shooter's own cover
      if (U.distPointPoly(m.x, m.y, t.poly) <= 2 + m.r && U.segHitsPoly(from.x, from.y, m.x, m.y, t.poly)) return true;
    }
    return false;
  }

  // The unit is in cover if more than half of its models are inside or behind terrain.
  function unitInCover(G, target, shooterUnit) {
    const ms = alive(target);
    const shooters = alive(shooterUnit);
    let n = 0;
    for (const m of ms) {
      let near = shooters[0], bd = Infinity;
      for (const s of shooters) {
        const d = Math.hypot(s.x - m.x, s.y - m.y);
        if (d < bd) { bd = d; near = s; }
      }
      if (modelInCover(G, m, near)) n++;
    }
    return n * 2 > ms.length;
  }

  // ------------------------------------------------------------ legality
  function canAct(G, u) {
    return G.phase === 'activation' && !G.result && u.side === G.turn && isAlive(u) &&
      !u.activated && (!G.current || G.current === u.id);
  }

  // Which actions can this unit take right now? Each entry is true or a reason string.
  function legal(G, u) {
    const out = { move: 'Not your unit', shoot: '', charge: '', fight: '', aim: '', hold: '', withdraw: '', spawn: '', order: '', evolve: '', overcharge: '' };
    if (!canAct(G, u)) {
      for (const k in out) out[k] = u.activated ? 'Already activated this round' : 'Not this unit\'s turn';
      return out;
    }
    const n = u.acts.length;
    const left = 2 - n;
    const engaged = isEngaged(G, u);
    const moves = u.acts.filter((a) => a === 'move').length;
    const no = (cond, why) => (cond ? true : why);
    out.move = left <= 0 ? 'No actions left' : engaged ? 'Engaged units can only Fight or Withdraw' : true;
    const pistolOnly = engaged;
    const shootT = left > 0 ? shootTargets(G, u).filter((t) => t.ok) : [];
    if (left <= 0) out.shoot = 'No actions left';
    else if (u.acts.includes('shoot')) out.shoot = 'Already shot this activation';
    else if (moves >= 2) out.shoot = 'Moved at full speed';
    else if (!rangedOf(u).length) out.shoot = 'No ranged weapons';
    else if (pistolOnly && !rangedOf(u).some((w) => w.traits.includes('Pistol'))) out.shoot = 'Engaged units can only Fight or Withdraw';
    else out.shoot = no(shootT.length > 0, pistolOnly ? 'No engaged enemy to fire pistols at' : 'No target in range and sight');
    if (left <= 0) out.charge = 'No actions left';
    else if (engaged) out.charge = 'Already engaged';
    else if (moves >= 2) out.charge = 'Moved at full speed';
    else out.charge = no(chargeTargets(G, u).length > 0, 'No enemy within 12"');
    if (left <= 0) out.fight = 'No actions left';
    else if (u.acts.includes('fight')) out.fight = 'Already fought this activation';
    else out.fight = no(engaged && fightTargets(G, u).length > 0, 'Not engaged');
    if (u.acts.length) out.aim = 'Aim must be the first action, before Shoot';
    else if (engaged) out.aim = 'Engaged units can only Fight or Withdraw';
    else if (!rangedOf(u).length) out.aim = 'No ranged weapons';
    else out.aim = no(shootT.length > 0, 'No target in range and sight');
    out.hold = true;
    out.withdraw = n > 0 ? 'Withdraw uses both actions' : no(engaged, 'Not engaged');
    const abil = T(u).abilities || [];
    if (abil.includes('spawn')) {
      if (left <= 0) out.spawn = 'No actions left';
      else if (engaged) out.spawn = 'Engaged units can only Fight or Withdraw';
      else if (u.acts.includes('spawn')) out.spawn = 'Already spawned this activation';
      else out.spawn = no(spawnTargets(G, u).length > 0, 'No Swarmers within 6" have lost models');
    } else out.spawn = null;
    if (abil.includes('order')) {
      if (u.orderUsed) out.order = 'Order already given';
      else out.order = no(orderTargets(G, u).length > 0, 'No unactivated friendly unit within 6"');
    } else out.order = null;
    if (u.side === 'swarm') {
      if (u.evo) out.evolve = 'Already evolved';
      else if (G.re.swarm < 2) out.evolve = 'Needs 2 Rift Energy';
      else out.evolve = true;
    } else out.evolve = null;
    if (rangedOf(u).some((w) => w.traits.includes('Rift-charged'))) {
      if (u.overcharge) out.overcharge = 'Already overcharged';
      else if (G.re[u.side] < 1) out.overcharge = 'Needs 1 Rift Energy';
      else if (out.shoot !== true) out.overcharge = 'Cannot shoot now';
      else out.overcharge = true;
    } else out.overcharge = null;
    return out;
  }

  // ------------------------------------------------------------ activation flow
  function begin(G, u) {
    if (!G.current) {
      G.current = u.id;
      u.acts = [];
      u.moved = false;
      u.aimed = false;
      u.orderUsed = false;
      u.overcharge = false;
    }
  }

  function afterAction(G, u, ev, ends) {
    if (ends || u.acts.length >= 2 || !isAlive(u)) ev.push(...endActivation(G));
    return ev;
  }

  // ---- Move
  function doMove(G, u, pos) {
    begin(G, u);
    const ev = [];
    const paths = [];
    for (const m of alive(u)) {
      const p = pos[m.id];
      if (!p) continue;
      paths.push({ id: m.id, fx: m.x, fy: m.y, tx: p.x, ty: p.y });
      m.x = p.x; m.y = p.y;
    }
    u.acts.push('move');
    u.moved = true;
    ev.push({ t: 'move', unit: u.id, paths, kind: 'move' });
    ev.push(logEv(G, u.name + (u.acts.length === 2 && u.acts[0] === 'move' ? ' advance at full speed.' : ' move.')));
    ev.push(...checkCoherency(G, u));
    return afterAction(G, u, ev);
  }

  // A unit that ends a move out of coherency removes models until it is back in:
  // everything outside its biggest group goes.
  function checkCoherency(G, u) {
    const ev = [];
    const gs = groups(u);
    if (gs.length <= 1) return ev;
    gs.sort((a, b) => b.length - a.length);
    let n = 0;
    for (const g of gs.slice(1)) {
      for (const m of g) {
        m.dead = true;
        n++;
        ev.push({ t: 'damage', unit: u.id, model: m.id, amount: 0, killed: true, why: 'coherency' });
      }
    }
    ev.push(logEv(G, u.name + ' lost ' + n + (n === 1 ? ' model that' : ' models that') + ' fell out of coherency.'));
    return ev;
  }

  // ---- Aim / Hold / Order / Evolve / Overcharge
  function doAim(G, u) {
    begin(G, u);
    u.acts.push('aim');
    u.aimed = true;
    const ev = [{ t: 'flash', unit: u.id, text: 'Aim', kind: 'aim' }, logEv(G, u.name + ' take careful aim.')];
    return afterAction(G, u, ev);
  }

  function doHold(G, u) {
    begin(G, u);
    const ev = [];
    if (!u.acts.length) ev.push({ t: 'flash', unit: u.id, text: 'Hold', kind: 'hold' }, logEv(G, u.name + ' hold position.'));
    u.acts.push('hold');
    return afterAction(G, u, ev, true);
  }

  function orderTargets(G, u) {
    return G.units.filter((v) => v !== u && v.side === u.side && isAlive(v) && !v.activated && !v.ordered &&
      unitEdge(u, v) <= 6 && rangedOf(v).length);
  }

  function doOrder(G, u, target) {
    begin(G, u);
    u.orderUsed = true;
    target.ordered = true;
    return [{ t: 'flash', unit: target.id, text: 'Ordered', kind: 'order' }, logEv(G, u.name + ' orders ' + target.name + ': steady aim.')];
  }

  function doEvolve(G, u, kind) {
    begin(G, u);
    const ev = [];
    G.re.swarm -= 2;
    u.evo = kind;
    ev.push({ t: 'flash', unit: u.id, text: D.evolutions[kind].name, kind: 'evolve' });
    ev.push(logEv(G, u.name + ' feed on Rift Energy and evolve: ' + D.evolutions[kind].name + '.'));
    const roll = U.d6(G.rng);
    ev.push({ t: 'roll', title: 'Mutation check', sub: 'A 1 means the change goes wrong', dice: [{ v: roll, ok: roll !== 1 }], side: u.side });
    if (roll === 1) {
      const dmg = U.d3(G.rng);
      ev.push(logEv(G, 'Unstable mutation! ' + u.name + ' suffer ' + dmg + ' damage.'));
      ev.push(...applyMortal(G, u, dmg));
      if (!isAlive(u)) return afterAction(G, u, ev);
    }
    return ev;
  }

  function doOvercharge(G, u) {
    begin(G, u);
    G.re[u.side] -= 1;
    u.overcharge = true;
    return [{ t: 'flash', unit: u.id, text: 'Overcharged', kind: 'rift' }, logEv(G, u.name + ' overcharge their Rift-charged weapons.')];
  }

  // ---- Shooting
  // Every enemy unit with what this unit could do to it.
  function shootTargets(G, u) {
    const out = [];
    const engaged = engagedWith(G, u);
    const pistolsOnly = engaged.length > 0;
    const blk = blockers(G);
    const bodies = bodiesExcept(G, u);
    const ranged = rangedOf(u).filter((w) => !pistolsOnly || w.traits.includes('Pistol'));
    for (const v of enemiesOf(G, u)) {
      if (pistolsOnly && engaged.indexOf(v) < 0) continue;
      // A unit cannot shoot at an enemy unit engaged with a friendly unit (other than itself).
      if (!pistolsOnly && G.units.some((f) => f.side === u.side && f !== u && isAlive(f) && unitEdge(f, v) <= ENGAGE)) {
        out.push({ unit: v, ok: false, why: 'Engaged with your troops' });
        continue;
      }
      const firing = firingPlan(G, u, v, ranged, blk, bodies);
      if (!firing.length) {
        const near = unitEdge(u, v);
        const maxR = Math.max(0, ...ranged.map((w) => w.range));
        out.push({ unit: v, ok: false, why: near > maxR ? 'Out of range' : 'No line of sight' });
        continue;
      }
      out.push({ unit: v, ok: true, firing });
    }
    return out;
  }

  // Which models fire which weapon at the target, and with what modifiers.
  function firingPlan(G, u, v, ranged, blk, bodies) {
    const plan = [];
    const tms = alive(v);
    for (const m of alive(u)) {
      let pick = null;
      for (const w of ranged) {
        // Distance to the closest target model, and whether any target model is visible in range.
        let near = Infinity, seen = false, nearSeen = Infinity;
        for (const t of tms) {
          const d = modelEdge(m, t);
          if (d < near) near = d;
          if (d <= w.range && d < nearSeen && canSee(G, m, u, t, { blk, bodies })) {
            seen = true;
            nearSeen = d;
          }
        }
        const indirect = w.traits.includes('Indirect');
        if (!seen && !(indirect && near <= w.range)) continue;
        const dist = seen ? nearSeen : near;
        const shot = shotFor(G, u, m, v, w, dist, !seen);
        const value = shot.attacks * pHit(shot.need) * w.d * (1 + w.pw * 0.3);
        if (!pick || value > pick.value) pick = Object.assign(shot, { model: m.id, value });
      }
      if (pick) plan.push(pick);
    }
    return plan;
  }

  function shotFor(G, u, m, v, w, dist, blind) {
    const mods = [];
    let mod = 0;
    if (u.aimed) { mod += 1; mods.push('+1 Aim'); }
    else if (u.ordered) { mod += 1; mods.push('+1 Ordered'); }
    if (dist > w.range / 2) { mod -= 1; mods.push('−1 long range'); }
    if (w.traits.includes('Heavy') && u.moved) { mod -= 1; mods.push('−1 Heavy after moving'); }
    if (blind) { mod -= 1; mods.push('−1 Indirect'); }
    if ((T(v).abilities || []).includes('camouflage') && dist > 12) { mod -= 1; mods.push('−1 Camouflage'); }
    mod = U.clamp(mod, -1, 1);
    let attacks = w.at;
    if (w.traits.includes('Rapid') && dist <= w.range / 2) attacks *= 2;
    if (w.traits.includes('Blast')) attacks += Math.floor(alive(v).length / 5);
    return { weapon: w.id, attacks, need: T(u).A, mod, mods, dist };
  }

  const pHit = (need, mod) => {
    mod = mod || 0;
    let n = 0;
    for (let r = 1; r <= 6; r++) if (r !== 1 && (r === 6 || r + mod >= need)) n++;
    return n / 6;
  };

  function doShoot(G, u, target) {
    begin(G, u);
    const ev = [];
    const t = shootTargets(G, u).find((x) => x.unit === target && x.ok);
    if (!t) return ev;
    u.acts.push('shoot');
    const cover = unitInCover(G, target, u);
    // Group the dice by weapon and modifier, like rolling handfuls on the table.
    const groups = {};
    for (const s of t.firing) {
      const key = s.weapon + '|' + s.mod;
      if (!groups[key]) groups[key] = { weapon: D.weapons[s.weapon], mod: s.mod, mods: s.mods, need: s.need, dice: 0, models: [] };
      groups[key].dice += s.attacks;
      groups[key].models.push(s.model);
    }
    const over = u.overcharge;
    ev.push({ t: 'shoot', unit: u.id, target: target.id, shots: t.firing.map((s) => ({ id: s.model, weapon: s.weapon })) });
    ev.push(logEv(G, u.name + ' shoot at ' + target.name + (cover ? ' (in cover)' : '') + '.'));
    for (const key in groups) {
      const g = groups[key];
      const charged = over && g.weapon.traits.includes('Rift-charged');
      ev.push(...attack(G, u, target, g, { cover, charged, ranged: true }));
      if (!isAlive(target)) break;
    }
    u.aimed = false;
    u.ordered = false;
    if (over) {
      u.overcharge = false;
      ev.push(...backlash(G, u));
    }
    return afterAction(G, u, ev);
  }

  // Rift Energy has a price. Varkonian Rift-cores make it smaller.
  function backlash(G, u) {
    const ev = [];
    const roll = U.d6(G.rng);
    ev.push({ t: 'roll', title: 'Backlash', sub: 'A 1 means the Rift bites back', dice: [{ v: roll, ok: roll !== 1 }], side: u.side });
    if (roll === 1) {
      const dmg = u.side === 'dominion' ? 1 : U.d3(G.rng);
      ev.push(logEv(G, 'Backlash! ' + u.name + ' suffer ' + dmg + ' damage' + (u.side === 'dominion' ? ' (the Rift-core holds most of it).' : '.')));
      ev.push(...applyMortal(G, u, dmg));
    }
    return ev;
  }

  // Roll to hit, roll saves, apply damage.
  function attack(G, att, target, g, o) {
    const ev = [];
    const w = g.weapon;
    const pw = w.pw + (o.charged ? 1 : 0) + (!o.ranged && att.evo === 'claws' ? 1 : 0);
    const dmg = w.d + (o.charged ? 1 : 0);
    const rending = w.traits.includes('Rending');
    const dice = [];
    let hits = 0, crits = 0;
    for (let i = 0; i < g.dice; i++) {
      const r = U.d6(G.rng);
      const ok = r !== 1 && (r === 6 || r + g.mod >= g.need);
      const crit = ok && rending && r === 6;
      if (crit) crits++;
      else if (ok) hits++;
      dice.push({ v: r, ok, crit });
    }
    const mods = (g.mods && g.mods.length ? ' (' + g.mods.join(', ') + ')' : '');
    const needTxt = Math.min(6, Math.max(2, g.need - g.mod)) + '+';
    ev.push({
      t: 'roll', title: w.name + (o.charged ? ' · Overcharged' : ''), side: att.side,
      sub: g.dice + ' to hit, need ' + needTxt + mods + (rending ? ' · 6s rend' : ''),
      dice, result: (hits + crits) + ' hit' + (hits + crits === 1 ? '' : 's') + (crits ? ' (' + crits + ' rending)' : ''),
    });
    const save = statAR(target) + pw - (o.cover ? 1 : 0);
    const failed = [];
    if (hits > 0) {
      const sd = [];
      for (let i = 0; i < hits; i++) {
        const r = save > 6 ? 0 : U.d6(G.rng);
        const ok = save <= 6 && r !== 1 && r >= save;
        sd.push({ v: r, ok: ok, save: true });
        if (!ok) failed.push(dmg);
      }
      if (save > 6) {
        ev.push({ t: 'roll', title: target.name + ' save', side: target.side, sub: 'Armour ' + statAR(target) + '+ with Power ' + pw + ': no save possible', dice: [], result: hits + ' unsaved' });
      } else {
        ev.push({
          t: 'roll', title: target.name + ' save', side: target.side,
          sub: 'Need ' + save + '+ (Armour ' + statAR(target) + '+' + (pw ? ', Power ' + pw : '') + (o.cover ? ', +1 cover' : '') + ')',
          dice: sd, result: failed.length + ' failed',
        });
      }
    }
    for (let i = 0; i < crits; i++) failed.push(dmg);
    if (failed.length) {
      ev.push(...allocate(G, target, failed, w.traits.includes('Precise'), att));
    } else {
      ev.push(logEv(G, 'No damage to ' + target.name + '.'));
    }
    return ev;
  }

  // The defender keeps assigning damage to the same model until it is removed.
  // Excess damage on a model is lost. Precise lets the attacker pick.
  function allocate(G, target, list, precise, att) {
    const ev = [];
    const c = P.centroid(alive(att).length ? alive(att) : att.models);
    let current = null;
    let killed = 0;
    for (const amount of list) {
      if (!isAlive(target)) break;
      if (!current || current.dead) {
        const ms = alive(target);
        const hurt = ms.find((m) => m.w < T(target).W);
        if (hurt) current = hurt;
        else if (precise) current = ms.slice().sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0];
        else current = ms.slice().sort((a, b) => Math.hypot(b.x - c.x, b.y - c.y) - Math.hypot(a.x - c.x, a.y - c.y))[0];
      }
      const m = current;
      const dealt = Math.min(amount, m.w);
      m.w -= dealt;
      const dead = m.w <= 0;
      if (dead) { m.dead = true; killed++; target.lostThisRound++; }
      ev.push({ t: 'damage', unit: target.id, model: m.id, amount: dealt, killed: dead, w: m.w });
    }
    const left = alive(target).length;
    let txt = target.name + ': ';
    txt += killed ? killed + (killed === 1 ? ' model' : ' models') + ' slain' : 'wounded';
    txt += left ? ', ' + left + ' left.' : '. Unit destroyed!';
    ev.push(logEv(G, txt));
    if (!left) ev.push({ t: 'destroyed', unit: target.id });
    return ev;
  }

  function applyMortal(G, u, dmg) {
    const list = [];
    for (let i = 0; i < dmg; i++) list.push(1);
    return allocate(G, u, list, false, u);
  }

  // ---- Charges and melee
  function chargeTargets(G, u) {
    return enemiesOf(G, u).filter((v) => unitEdge(u, v) <= CHARGE_RANGE);
  }

  function doCharge(G, u, target) {
    begin(G, u);
    const ev = [];
    u.acts.push('charge');
    const die = U.d6(G.rng);
    const move = statM(u);
    const total = die + move;
    const plan = P.planCharge(G, u, target, total);
    ev.push({
      t: 'roll', title: 'Charge!', side: u.side, sub: u.name + ' → ' + target.name + ': D6 + Move ' + move + '"',
      dice: [{ v: die, ok: plan.ok }], result: total + '" — ' + (plan.ok ? 'contact!' : 'too short'),
    });
    if (!plan.ok) {
      ev.push(logEv(G, u.name + ' charge ' + target.name + ' but fall short (' + total + '").'));
      return afterAction(G, u, ev, true);
    }
    const paths = [];
    for (const m of alive(u)) {
      const p = plan.pos[m.id];
      paths.push({ id: m.id, fx: m.x, fy: m.y, tx: p.x, ty: p.y });
      m.x = p.x; m.y = p.y;
    }
    ev.push({ t: 'move', unit: u.id, paths, kind: 'charge' });
    ev.push(logEv(G, u.name + ' charge into ' + target.name + ' (' + total + '")!'));
    ev.push(...checkCoherency(G, u));
    // The Clash: the charger strikes first with +1 to hit, then the defender strikes back.
    ev.push({ t: 'banner', text: 'The Clash', small: u.name + ' strike first' });
    ev.push(...melee(G, u, target, { charge: true }));
    if (isAlive(target) && isAlive(u)) {
      ev.push(...melee(G, target, u, { strikeBack: true }));
    }
    return afterAction(G, u, ev, true);
  }

  function fightTargets(G, u) {
    return engagedWith(G, u).filter((v) => meleeAttackers(u, v).length > 0);
  }

  function doFight(G, u, target) {
    begin(G, u);
    u.acts.push('fight');
    const ev = [logEv(G, u.name + ' fight ' + target.name + '.')];
    ev.push(...melee(G, u, target, {}));
    return afterAction(G, u, ev);
  }

  // Models within 1" (2" with Reach) of the target unit, or within 1" of a friend
  // from their unit who is in base contact with it, may attack.
  function meleeAttackers(u, v, strictClash) {
    const tms = alive(v);
    const ms = alive(u);
    const reachOf = (m) => (meleeOf(u).some((w) => w.traits.includes('Reach')) ? 2 : 1);
    const contact = ms.filter((m) => tms.some((t) => modelEdge(m, t) <= P.CONTACT + 0.05));
    return ms.filter((m) => {
      const rr = reachOf(m);
      if (tms.some((t) => modelEdge(m, t) <= rr + 1e-6)) return true;
      if (strictClash) return false;
      return contact.some((c) => c !== m && modelEdge(m, c) <= 1 + 1e-6);
    });
  }

  function melee(G, u, v, o) {
    const ev = [];
    const attackers = meleeAttackers(u, v, o.strikeBack);
    if (!attackers.length) {
      ev.push(logEv(G, u.name + ' cannot reach ' + v.name + '.'));
      return ev;
    }
    const w = bestMelee(u);
    const mod = o.charge ? 1 : 0;
    const g = {
      weapon: w, need: T(u).F, mod, mods: o.charge ? ['+1 charge'] : [],
      dice: attackers.length * w.at, models: attackers.map((m) => m.id),
    };
    ev.push({ t: 'melee', unit: u.id, target: v.id, models: g.models, strikeBack: !!o.strikeBack });
    if (o.strikeBack) ev.push(logEv(G, u.name + ' strike back.'));
    ev.push(...attack(G, u, v, g, { cover: false, ranged: false }));
    return ev;
  }

  // ---- Withdraw
  function doWithdraw(G, u, dest) {
    begin(G, u);
    const ev = [];
    u.acts.push('withdraw', 'withdraw');
    ev.push({ t: 'banner', text: 'Withdraw', small: 'Parting Strikes first' });
    for (const v of engagedWith(G, u)) {
      const inContact = alive(v).filter((m) => alive(u).some((n) => modelEdge(m, n) <= P.CONTACT + 0.05));
      if (!inContact.length) continue;
      const w = bestMelee(v);
      ev.push({ t: 'melee', unit: v.id, target: u.id, models: inContact.map((m) => m.id), strikeBack: true });
      ev.push(logEv(G, v.name + ' make a Parting Strike.'));
      ev.push(...attack(G, v, u, { weapon: w, need: T(v).F, mod: 0, mods: [], dice: inContact.length, models: inContact.map((m) => m.id) }, { cover: false, ranged: false }));
      if (!isAlive(u)) return afterAction(G, u, ev, true);
    }
    const plan = P.planMoveClamped(G, u, dest, { mode: 'withdraw', maxCost: statM(u) });
    if (plan.ok) {
      const paths = [];
      for (const m of alive(u)) {
        const p = plan.pos[m.id];
        paths.push({ id: m.id, fx: m.x, fy: m.y, tx: p.x, ty: p.y });
        m.x = p.x; m.y = p.y;
      }
      ev.push({ t: 'move', unit: u.id, paths, kind: 'withdraw' });
      ev.push(logEv(G, u.name + ' withdraw.'));
      ev.push(...checkCoherency(G, u));
    } else {
      ev.push(logEv(G, u.name + ' find no way out and stay in combat.'));
    }
    return afterAction(G, u, ev, true);
  }

  // Can the unit withdraw at all (is there anywhere to go)?
  function withdrawPlan(G, u, dest) {
    return P.planMoveClamped(G, u, dest, { mode: 'withdraw', maxCost: statM(u) });
  }

  // ---- Spawn (Brood-Mother)
  function spawnTargets(G, u) {
    const bm = alive(u)[0];
    if (!bm) return [];
    return G.units.filter((v) => v.side === u.side && v.type === 'swarmers' && isAlive(v) &&
      v.models.some((m) => m.dead) && alive(v).some((m) => modelEdge(m, bm) <= 6));
  }

  function doSpawn(G, u, target) {
    begin(G, u);
    u.acts.push('spawn');
    const ev = [];
    const r = U.d6(G.rng);
    const n = Math.ceil(r / 2);
    ev.push({ t: 'roll', title: 'Spawn', side: u.side, sub: 'D3 slain Swarmers return to ' + target.name, dice: [{ v: r, ok: true }], result: 'D3 = ' + n });
    const dead = target.models.filter((m) => m.dead).slice(0, n);
    for (const m of dead) { m.dead = false; m.w = T(target).W; m.x = -10; m.y = -10; }
    const bm = alive(u)[0];
    const placed = P.placeNew(G, target, dead, bm, 6);
    for (const m of dead) if (placed.indexOf(m) < 0) m.dead = true;
    if (placed.length) {
      ev.push({ t: 'spawn', unit: target.id, models: placed.map((m) => ({ id: m.id, x: m.x, y: m.y })), from: { x: bm.x, y: bm.y } });
      ev.push(logEv(G, u.name + ' spawns ' + placed.length + ' Swarmer' + (placed.length > 1 ? 's' : '') + ' into ' + target.name + '.'));
    } else {
      ev.push(logEv(G, 'There is no room for new Swarmers.'));
    }
    return afterAction(G, u, ev);
  }

  // ------------------------------------------------------------ turn order
  function sideHasMoves(G, side) {
    return G.units.some((u) => u.side === side && isAlive(u) && !u.activated);
  }

  function endActivation(G) {
    const ev = [];
    const u = unitById(G, G.current);
    if (u) {
      u.activated = true;
      u.aimed = false;
      u.overcharge = false;
      ev.push({ t: 'activated', unit: u.id });
    }
    G.current = null;
    if (checkWipe(G, ev)) return ev;
    const next = other(G.turn);
    if (sideHasMoves(G, next)) G.turn = next;
    else if (!sideHasMoves(G, G.turn)) ev.push(...endPhase(G));
    if (G.phase === 'activation' && !G.result) ev.push({ t: 'turn', side: G.turn });
    return ev;
  }

  function checkWipe(G, ev) {
    for (const s of SIDES) {
      if (!G.units.some((u) => u.side === s && isAlive(u))) {
        finish(G, other(s), D.factions[s].name + ' have been wiped out.', ev);
        return true;
      }
    }
    const M = RB.missions.list[G.mission];
    if (M.special === 'nest') {
      const bm = G.units.find((u) => u.type === 'broodmother');
      if (bm && !isAlive(bm)) {
        finish(G, 'dominion', 'The Brood-Mother is dead. The nest is broken.', ev);
        return true;
      }
    }
    return false;
  }

  function finish(G, winner, reason, ev) {
    G.phase = 'over';
    G.result = { winner, reason };
    ev.push({ t: 'over', winner, reason });
    log(G, reason);
  }

  // ---- Objectives (provisional until Core Rules Part 2)
  function objectiveCounts(G, o) {
    const n = { dominion: 0, swarm: 0 };
    for (const u of G.units) {
      for (const m of u.models) {
        if (!m.dead && Math.hypot(m.x - o.x, m.y - o.y) - m.r <= OBJ_RANGE) n[u.side]++;
      }
    }
    return n;
  }
  function controller(G, o) {
    const n = objectiveCounts(G, o);
    return n.dominion > n.swarm ? 'dominion' : n.swarm > n.dominion ? 'swarm' : null;
  }
  const objVP = (G, o) => (o.vp === 'round' ? G.round : o.vp);

  function endPhase(G) {
    const ev = [];
    const M = RB.missions.list[G.mission];
    G.phase = 'end';
    ev.push({ t: 'banner', text: 'End of round ' + G.round, small: 'Objectives and Rift Energy' });
    const gain = { dominion: 0, swarm: 0 };
    const scored = { dominion: 0, swarm: 0 };
    const points = [];
    for (const o of G.objectives) {
      const c = controller(G, o);
      o.owner = c;
      points.push(0);
      if (!c) continue;
      const vp = objVP(G, o) * ((M.vpPer && M.vpPer[c]) || 1);
      points[points.length - 1] = vp;
      scored[c] += vp;
      gain[c] += o.rift ? 2 : 1;
    }
    for (const s of SIDES) {
      G.vp[s] += scored[s];
      const before = G.re[s];
      G.re[s] = Math.min(RE_MAX, G.re[s] + gain[s] + 1);
      gain[s] = G.re[s] - before;
    }
    if (G.objectives.length) {
      ev.push({ t: 'score', scored, points, vp: Object.assign({}, G.vp), owners: G.objectives.map((o) => o.owner) });
      ev.push(logEv(G, 'Round ' + G.round + ': Dominion +' + scored.dominion + ' VP, Riftspawn +' + scored.swarm + ' VP.'));
    }
    ev.push({ t: 'energy', gain, re: Object.assign({}, G.re) });
    if (M.special === 'surge') ev.push(...riftPulse(G));
    if (M.special === 'nest') ev.push(...nestSpawn(G));
    if (checkWipe(G, ev)) return ev;
    if (G.round >= ROUNDS) {
      if (M.special === 'nest') {
        finish(G, 'swarm', 'The Brood-Mother survived. The swarm grows beyond control.', ev);
      } else if (G.vp.dominion === G.vp.swarm) {
        if (M.tieGoesTo) finish(G, M.tieGoesTo, 'A draw on VP — the line holds.', ev);
        else finish(G, null, 'A draw: ' + G.vp.dominion + ' VP each.', ev);
      } else {
        const w = G.vp.dominion > G.vp.swarm ? 'dominion' : 'swarm';
        finish(G, w, D.factions[w].name + ' win ' + G.vp[w] + ' to ' + G.vp[other(w)] + '.', ev);
      }
      return ev;
    }
    G.round++;
    for (const u of G.units) {
      u.activated = false;
      u.ordered = false;
      u.lostThisRound = 0;
      u.acts = [];
      u.moved = false;
    }
    ev.push(...initiative(G));
    return ev;
  }

  function riftPulse(G) {
    const ev = [];
    const rift = G.objectives.find((o) => o.rift);
    for (const u of G.units) {
      if (!isAlive(u)) continue;
      if (!alive(u).some((m) => Math.hypot(m.x - rift.x, m.y - rift.y) - m.r <= OBJ_RANGE)) continue;
      const r = U.d6(G.rng);
      ev.push({ t: 'roll', title: 'Rift pulse', side: u.side, sub: u.name + ': a 1 means 1 damage', dice: [{ v: r, ok: r !== 1 }] });
      if (r === 1) {
        ev.push(logEv(G, 'The Rift lashes out at ' + u.name + '!'));
        ev.push(...applyMortal(G, u, 1));
      }
    }
    return ev;
  }

  function nestSpawn(G) {
    const ev = [];
    const bm = G.units.find((u) => u.type === 'broodmother' && isAlive(u));
    if (!bm) return ev;
    const b = alive(bm)[0];
    const r = U.d6(G.rng);
    const n = Math.ceil(r / 2) + 1;
    ev.push({ t: 'banner', text: 'The swarm grows', small: 'The Brood-Mother spawns new Swarmers' });
    ev.push({ t: 'roll', title: 'The swarm grows', side: 'swarm', sub: 'D3 + 1 new Swarmers', dice: [{ v: r, ok: true }], result: n + ' spawned' });
    G.spawned++;
    const u = makeUnit(G, 'swarmers', 'swarm', '');
    u.name = 'Spawnlings ' + ['I', 'II', 'III', 'IV', 'V', 'VI'][G.spawned - 1];
    u.models = u.models.slice(0, n);
    u.start = n;
    for (const m of u.models) { m.x = -10; m.y = -10; }
    G.units.push(u);
    const placed = P.placeNew(G, u, u.models.slice(), b, 6);
    for (const m of u.models) if (placed.indexOf(m) < 0) m.dead = true;
    if (placed.length) {
      ev.push({ t: 'spawn', unit: u.id, models: placed.map((m) => ({ id: m.id, x: m.x, y: m.y })), from: { x: b.x, y: b.y }, newUnit: true });
      ev.push(logEv(G, 'The Brood-Mother spawns ' + placed.length + ' new Swarmers.'));
    } else {
      G.units.pop();
    }
    return ev;
  }

  // ---- Initiative: both roll off, the winner chooses who activates first.
  function initiative(G) {
    const ev = [];
    let a, b;
    const rolls = [];
    do {
      a = U.d6(G.rng);
      b = U.d6(G.rng);
      rolls.push([a, b]);
    } while (a === b);
    const winner = a > b ? 'dominion' : 'swarm';
    G.phase = 'initiative';
    G.initWinner = winner;
    ev.push({ t: 'initiative', rolls, winner, round: G.round });
    log(G, 'Round ' + G.round + ': ' + D.factions[winner].short + ' win the initiative roll-off.');
    return ev;
  }

  function chooseFirst(G, side) {
    G.first = side;
    G.turn = side;
    G.phase = 'activation';
    if (!sideHasMoves(G, side)) G.turn = other(side);
    log(G, D.factions[side].short + ' activate first.');
    return [{ t: 'banner', text: 'Round ' + G.round, small: D.factions[side].short + ' activate first' }, { t: 'turn', side: G.turn }];
  }

  function startBattle(G) {
    G.round = 1;
    return initiative(G);
  }

  // ------------------------------------------------------------ log & save
  function log(G, text) {
    if (!text) return;
    G.log.push({ r: G.round, text });
    if (G.log.length > 200) G.log.splice(0, G.log.length - 200);
  }
  function logEv(G, text) {
    log(G, text);
    return { t: 'log', text };
  }

  function serialize(G) {
    return JSON.parse(JSON.stringify(G, (k, v) => (k.charAt(0) === '_' ? undefined : v)));
  }

  RB.engine = {
    ROUNDS, ENGAGE, CHARGE_RANGE, OBJ_RANGE, RE_MAX, SIDES, other,
    newGame, redeploy, makeUnit,
    alive, isAlive, unitById, unitEdge, modelEdge, engagedWith, isEngaged, coherent, groups, statM, statAR,
    weaponsOf, rangedOf, meleeOf, bestMelee, canSee, unitInCover, pHit,
    legal, canAct, begin, doMove, doAim, doHold, doOrder, doEvolve, doOvercharge,
    shootTargets, doShoot, chargeTargets, doCharge, fightTargets, doFight, meleeAttackers,
    doWithdraw, withdrawPlan, spawnTargets, doSpawn, orderTargets,
    endActivation, sideHasMoves, controller, objectiveCounts, objVP,
    startBattle, chooseFirst, initiative, serialize, log,
  };
})(typeof window !== 'undefined' ? (window.RB = window.RB || {}) : (globalThis.RB = globalThis.RB || {}));
