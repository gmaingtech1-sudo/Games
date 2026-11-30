/* Riftborn: The Last War — the computer opponent.
   For every unit it could activate, it weighs up a handful of plans (shoot from
   here, move then shoot, move then charge, charge now, advance, fight, withdraw)
   using expected damage, the danger of where it would end up, and objectives.
   It then plays the best plan one action at a time through the same rules a
   person uses. */
(function (RB) {
  'use strict';
  const U = RB.util;
  const D = RB.data;
  const E = RB.engine;
  const P = RB.path;

  const T = (u) => D.units[u.type];
  const alive = E.alive;
  const VPW = 28;          // how many points one VP is worth to the AI

  // ------------------------------------------------------------ values
  function unitPts(u) {
    const t = T(u);
    let s = 0;
    for (const m of u.models) if (!m.dead) s += t.pts * (m.w / t.W);
    return s;
  }

  // How much the AI cares about hurting (or losing) this unit.
  function worth(G, u) {
    const M = RB.missions.list[G.mission];
    let k = 1;
    if (M.special === 'nest' && u.type === 'broodmother') k = 5;
    return k;
  }

  const pSave = (save) => (save > 6 ? 0 : Math.max(0, Math.min(5, 7 - save)) / 6);

  function expDamage(G, att, v, w, dice, need, mod, cover, o) {
    o = o || {};
    const pw = w.pw + (o.charged ? 1 : 0) + (o.melee && att.evo === 'claws' ? 1 : 0);
    const dmg = w.d + (o.charged ? 1 : 0);
    const ph = E.pHit(need, mod);
    const pCrit = w.traits.includes('Rending') ? 1 / 6 : 0;
    const save = E.statAR(v) + pw - (cover ? 1 : 0);
    const unsaved = dice * ((ph - pCrit) * (1 - pSave(save)) + pCrit);
    const W = T(v).W;
    const per = (Math.min(dmg, W) / W) * T(v).pts;
    return Math.min(unsaved * per, unitPts(v)) * worth(G, v);
  }

  // ------------------------------------------------------------ positions
  function posOf(m, pos) {
    return (pos && pos[m.id]) || m;
  }

  function edgeBetween(a, posA, b, posB) {
    let best = Infinity;
    for (const m of a.models) {
      if (m.dead) continue;
      const p = posOf(m, posA);
      for (const n of b.models) {
        if (n.dead) continue;
        const q = posOf(n, posB);
        const d = Math.hypot(p.x - q.x, p.y - q.y) - m.r - n.r;
        if (d < best) best = d;
      }
    }
    return best;
  }

  function centre(u, pos) {
    let x = 0, y = 0, n = 0;
    for (const m of u.models) {
      if (m.dead) continue;
      const p = posOf(m, pos);
      x += p.x; y += p.y; n++;
    }
    return { x: x / n, y: y / n };
  }

  function translate(u, dx, dy) {
    const pos = {};
    for (const m of u.models) if (!m.dead) pos[m.id] = { x: m.x + dx, y: m.y + dy };
    return pos;
  }

  function sightClear(G, ax, ay, bx, by) {
    for (const t of G.terrain) {
      if (t.blocks && U.segHitsPoly(ax, ay, bx, by, t.poly)) return false;
    }
    return true;
  }

  function inCoverArea(G, u, pos) {
    let n = 0;
    const ms = alive(u);
    for (const m of ms) {
      const p = posOf(m, pos);
      if (G.terrain.some((t) => t.cover && !t.impassable && U.pointInPoly(p.x, p.y, t.poly))) n++;
    }
    return n * 2 > ms.length;
  }

  // ------------------------------------------------------------ quick estimates
  // Expected value of u shooting at v, with either unit possibly somewhere else.
  function quickShoot(G, u, v, o) {
    o = o || {};
    const posA = o.posA, posB = o.posB;
    let ranged = E.rangedOf(u);
    if (o.pistolsOnly) ranged = ranged.filter((w) => w.traits.includes('Pistol'));
    if (!ranged.length) return 0;
    const tms = alive(v);
    if (!tms.length) return 0;
    const cover = inCoverArea(G, v, posB);
    let total = 0;
    for (const m of alive(u)) {
      const p = posOf(m, posA);
      let near = null, nd = Infinity;
      for (const t of tms) {
        const q = posOf(t, posB);
        const d = Math.hypot(p.x - q.x, p.y - q.y) - m.r - t.r;
        if (d < nd) { nd = d; near = q; }
      }
      let best = 0;
      for (const w of ranged) {
        if (nd > w.range) continue;
        const seen = sightClear(G, p.x, p.y, near.x, near.y);
        if (!seen && !w.traits.includes('Indirect')) continue;
        let mod = 0;
        if (o.aim || u.ordered) mod += 1;
        if (nd > w.range / 2) mod -= 1;
        if (w.traits.includes('Heavy') && o.moved) mod -= 1;
        if (!seen) mod -= 1;
        if ((T(v).abilities || []).includes('camouflage') && nd > 12) mod -= 1;
        mod = U.clamp(mod, -1, 1);
        let at = w.at;
        if (w.traits.includes('Rapid') && nd <= w.range / 2) at *= 2;
        if (w.traits.includes('Blast')) at += Math.floor(tms.length / 5);
        const val = expDamage(G, u, v, w, at, T(u).A, mod, cover, { charged: o.charged && w.traits.includes('Rift-charged') });
        if (val > best) best = val;
      }
      total += best;
    }
    return Math.min(total, unitPts(v) * worth(G, v));
  }

  function estAttackers(u, v) {
    const n = alive(u).length;
    const tv = alive(v);
    if (!tv.length) return 0;
    const ru = T(u).r, rv = T(v).r;
    return Math.min(n, Math.max(1, Math.ceil(tv.length * 4 * (rv + ru) / (2 * ru))));
  }

  function quickMelee(G, u, v, charge, nAtt) {
    const w = E.bestMelee(u);
    const n = nAtt != null ? nAtt : estAttackers(u, v);
    return expDamage(G, u, v, w, n * w.at, T(u).F, charge ? 1 : 0, false, { melee: true });
  }

  // Chance that a charge needing `d` inches succeeds (with a little slack for terrain).
  function chargeChance(u, d, slack) {
    if (d > E.CHARGE_RANGE) return 0;
    const M = E.statM(u);
    let n = 0;
    for (let r = 1; r <= 6; r++) if (r + M >= d + (slack || 0.6)) n++;
    return n / 6;
  }

  // A rough value of a Clash: what we deal, minus what comes back.
  function clashValue(G, u, v, p) {
    const dealt = quickMelee(G, u, v, true);
    const left = Math.max(0, 1 - dealt / Math.max(1, unitPts(v) * worth(G, v)));
    const back = quickMelee(G, v, u, false, Math.ceil(estAttackers(v, u) * left)) * worth(G, u) / Math.max(1, worth(G, v));
    let bonus = 0;
    // Tying up a shooting unit stops it shooting.
    if (E.rangedOf(v).length && u.side === 'swarm') bonus += 0.25 * unitPts(v);
    return p * (dealt - 0.7 * back + bonus) - (1 - p) * 4;
  }

  // How much damage could come our way if the unit stood at `pos`?
  function danger(G, u, pos) {
    const threats = [];
    for (const e of G.units) {
      if (e.side === u.side || !E.isAlive(e)) continue;
      const k = e.activated ? 0.25 : 1;
      const shoot = quickShoot(G, e, u, { posB: pos });
      let charge = 0;
      if (!E.isEngaged(G, e)) {
        const d = edgeBetween(e, null, u, pos);
        const need = Math.max(0, d - E.statM(e));
        const p = chargeChance(e, need, 1);
        if (p > 0) charge = p * quickMelee(G, e, u, true);
      }
      threats.push(k * Math.max(shoot, charge));
    }
    // The enemy can't throw everything at one unit: count the worst threat fully, the rest less.
    threats.sort((a, b) => b - a);
    let total = 0;
    threats.forEach((t, i) => { total += t * [1, 0.4, 0.2, 0.1][Math.min(i, 3)]; });
    return Math.min(total, unitPts(u) * worth(G, u)) * 0.55;
  }

  // ------------------------------------------------------------ objectives
  function objectiveScore(G, u, pos) {
    const M = RB.missions.list[G.mission];
    if (!G.objectives.length) return 0;
    let score = 0;
    const roundsLeft = E.ROUNDS - G.round + 1;
    for (const o of G.objectives) {
      const n = { dominion: 0, swarm: 0 };
      for (const v of G.units) {
        for (const m of v.models) {
          if (m.dead) continue;
          const p = v === u ? posOf(m, pos) : m;
          if (Math.hypot(p.x - o.x, p.y - o.y) - m.r <= E.OBJ_RANGE) n[v.side]++;
        }
      }
      const mine = n[u.side], theirs = n[E.other(u.side)];
      const status = mine > theirs ? 1 : mine === theirs && mine > 0 ? 0.35 : mine > 0 ? 0.12 : 0;
      const vp = (o.vp === 'round' ? Math.min(5, G.round + 1) : o.vp) * ((M.vpPer && M.vpPer[u.side]) || 1);
      score += status * vp * VPW * (0.6 + 0.4 * Math.min(1, roundsLeft / 3));
    }
    return score;
  }

  // Pull units towards what matters: objectives for everyone, enemies for the swarm.
  function approachScore(G, u, pos) {
    const c = centre(u, pos);
    const M = RB.missions.list[G.mission];
    let s = 0;
    const melee = !E.rangedOf(u).length || (u.side === 'swarm' && u.type !== 'spitters');
    if (G.objectives.length) {
      // Head for the most useful objective: valuable, close, and not already safely held by friends.
      let best = 0;
      for (const o of G.objectives) {
        let mine = 0, theirs = 0;
        for (const v of G.units) {
          if (v === u) continue;
          for (const m of v.models) {
            if (m.dead || Math.hypot(m.x - o.x, m.y - o.y) - m.r > E.OBJ_RANGE) continue;
            if (v.side === u.side) mine++; else theirs++;
          }
        }
        const need = mine > theirs + 1 ? 0.15 : 1;
        const vp = (o.vp === 'round' ? Math.min(5, G.round + 1) : o.vp) * ((M.vpPer && M.vpPer[u.side]) || 1);
        const d = Math.hypot(c.x - o.x, c.y - o.y);
        best = Math.max(best, vp * need * VPW * (melee ? 0.4 : 0.6) / (1 + d / 8));
      }
      s += best;
    }
    if (melee || M.special === 'nest') {
      let best = Infinity;
      for (const v of G.units) {
        if (v.side === u.side || !E.isAlive(v)) continue;
        const d = edgeBetween(u, pos, v, null) / (0.5 + worth(G, v) * 0.5) - unitPts(v) * worth(G, v) / 40;
        if (d < best) best = d;
      }
      if (best < Infinity) s -= best * (melee ? 1.1 : 0.5);
    }
    // The Brood-Mother hangs back in the nest.
    if (M.special === 'nest' && u.type === 'broodmother') s -= Math.hypot(c.x - 24, c.y - 7) * 2;
    return s;
  }

  // What this spot sets up for the unit's next activation.
  function opportunity(G, u, pos) {
    let best = 0;
    const meleeUnit = !E.rangedOf(u).length || (u.side === 'swarm' && u.type !== 'spitters');
    for (const v of G.units) {
      if (v.side === u.side || !E.isAlive(v)) continue;
      if (meleeUnit) {
        const d = edgeBetween(u, pos, v, null);
        const p = chargeChance(u, Math.max(0, d - E.statM(u)), 1.2);
        if (p > 0) best = Math.max(best, clashValue(G, u, v, p) * 0.45);
      } else {
        best = Math.max(best, quickShoot(G, u, v, { posA: pos }) * 0.25);
      }
    }
    return best;
  }

  function dangerWeight(G, u) {
    if (u.type === 'broodmother' && RB.missions.list[G.mission].special === 'nest') return 2.5;
    return u.side === 'swarm' ? 0.45 : 0.6;
  }

  function placeScore(G, u, pos) {
    return objectiveScore(G, u, pos) + approachScore(G, u, pos) + opportunity(G, u, pos) - danger(G, u, pos) * dangerWeight(G, u);
  }

  // ------------------------------------------------------------ candidate moves
  function candidates(G, u, maxCost, mode) {
    const ov = P.reachOverlay(G, u, maxCost, mode);
    const c = centre(u);
    const out = [{ x: c.x, y: c.y, stay: true }];
    const pts = [];
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * U.TAU;
      for (const f of [1, 0.55]) pts.push({ x: c.x + Math.cos(a) * maxCost * f, y: c.y + Math.sin(a) * maxCost * f });
    }
    const towards = (x, y, gap) => {
      const d = Math.hypot(x - c.x, y - c.y);
      const k = Math.min(1, Math.max(0, (d - (gap || 0)) / Math.max(d, 0.01)), maxCost / Math.max(d, 0.01));
      pts.push({ x: c.x + (x - c.x) * k, y: c.y + (y - c.y) * k });
    };
    for (const o of G.objectives) {
      towards(o.x, o.y, 0);
      towards(o.x, o.y, 2);
    }
    for (const v of G.units) {
      if (v.side === u.side || !E.isAlive(v)) continue;
      const vc = centre(v);
      towards(vc.x, vc.y, 3);
    }
    for (const t of G.terrain) {
      if (!t.cover || t.impassable) continue;
      const tc = U.polyCentroid(t.poly);
      if (Math.hypot(tc[0] - c.x, tc[1] - c.y) <= maxCost + 2) towards(tc[0], tc[1], 0);
    }
    for (const p of pts) {
      // Only keep points the unit's anchor model could actually get to.
      const gx = Math.round((p.x - ov.ox) / P.H), gy = Math.round((p.y - ov.oy) / P.H);
      if (gx < 0 || gy < 0 || gx >= P.N || gy >= P.N) continue;
      if (ov.F.cost[gy * P.N + gx] > maxCost) continue;
      out.push({ x: p.x, y: p.y });
    }
    return out;
  }

  // ------------------------------------------------------------ planning
  function bestTargetShoot(G, u, o) {
    let best = null;
    for (const v of G.units) {
      if (v.side === u.side || !E.isAlive(v)) continue;
      // Can't shoot into a fight with our own troops.
      if (G.units.some((f) => f.side === u.side && f !== u && E.isAlive(f) && E.unitEdge(f, v) <= E.ENGAGE)) continue;
      const val = quickShoot(G, u, v, o);
      if (val > 0 && (!best || val > best.val)) best = { unit: v, val };
    }
    return best;
  }

  function bestCharge(G, u, pos) {
    let best = null;
    for (const v of G.units) {
      if (v.side === u.side || !E.isAlive(v)) continue;
      const d = edgeBetween(u, pos, v, null);
      if (d > E.CHARGE_RANGE) continue;
      const p = chargeChance(u, d);
      if (p <= 0) continue;
      const val = clashValue(G, u, v, p);
      if (!best || val > best.val) best = { unit: v, val, p };
    }
    return best;
  }

  // Score the best plan for a unit that hasn't acted yet (or has `left` actions).
  function plan(G, u) {
    const left = 2 - u.acts.length;
    const engagedWith = E.engagedWith(G, u);
    const plans = [];
    const curPlace = placeScore(G, u, null);
    const hasRanged = E.rangedOf(u).length > 0;
    const tookMove = u.acts.includes('move');
    if (engagedWith.length) {
      for (const v of E.fightTargets(G, u)) {
        if (u.acts.includes('fight')) break;
        const n = E.meleeAttackers(u, v).length;
        plans.push({ steps: [{ type: 'fight', target: v.id }], score: quickMelee(G, u, v, false, n) + curPlace * 0.2 });
      }
      if (hasRanged && !u.acts.includes('shoot') && E.rangedOf(u).some((w) => w.traits.includes('Pistol'))) {
        for (const v of engagedWith) {
          const val = quickShoot(G, u, v, { pistolsOnly: true });
          if (val > 0) plans.push({ steps: [{ type: 'shoot', target: v.id }], score: val * 0.9 + curPlace * 0.2 });
        }
      }
      if (left === 2) {
        // Withdraw when we're a shooting unit losing a fight to something slow enough to leave behind.
        let avoided = 0, parting = 0;
        const myM = E.statM(u);
        for (const v of engagedWith) {
          const incoming = quickMelee(G, v, u, false, Math.min(alive(v).length, estAttackers(v, u)));
          const back = chargeChance(v, Math.max(0, myM + 1 - E.statM(v)), 0.5);
          avoided += incoming * (1 - back);
          parting += quickMelee(G, v, u, false, Math.min(alive(v).length, 3)) / Math.max(1, E.bestMelee(v).at);
        }
        const longGuns = E.rangedOf(u).some((w) => w.range >= 18);
        const freedShots = longGuns ? (bestTargetShoot(G, u, {}) || { val: 0 }).val : 0;
        const fightVal = Math.max(0, ...E.fightTargets(G, u).map((v) => quickMelee(G, u, v, false, E.meleeAttackers(u, v).length)));
        const ws = freedShots * 0.6 + avoided * 0.7 - parting - fightVal - (u.side === 'swarm' ? 30 : 4);
        const c = centre(u);
        const away = awayPoint(G, u, c);
        plans.push({ steps: [{ type: 'withdraw', dest: away }], score: ws + curPlace * 0.2 });
      }
      plans.push({ steps: [{ type: 'hold' }], score: curPlace * 0.2 - 1 });
      return pickPlan(plans);
    }

    // Spawn: bring Swarmers back.
    if (left > 0 && (T(u).abilities || []).includes('spawn') && !u.acts.includes('spawn')) {
      const ts = E.spawnTargets(G, u);
      if (ts.length) {
        const v = ts.sort((a, b) => b.models.filter((m) => m.dead).length - a.models.filter((m) => m.dead).length)[0];
        plans.push({ steps: [{ type: 'spawn', target: v.id }], score: 2 * T(v).pts * 1.5 + 4, keepGoing: true });
      }
    }

    // Stay where we are.
    if (hasRanged && !u.acts.includes('shoot') && u.acts.filter((a) => a === 'move').length < 2) {
      const bt = bestTargetShoot(G, u, { moved: tookMove });
      if (bt) {
        if (left === 2) {
          const at = bestTargetShoot(G, u, { aim: true });
          plans.push({ steps: [{ type: 'aim' }, { type: 'shoot', target: at.unit.id }], score: at.val + curPlace });
          // Shoot, then reposition.
          plans.push({ steps: [{ type: 'shoot', target: bt.unit.id }, { type: 'move' }], score: bt.val + curPlace + 2, thenMove: true });
        } else {
          plans.push({ steps: [{ type: 'shoot', target: bt.unit.id }], score: bt.val + curPlace });
        }
      }
    }
    if (left > 0 && u.acts.filter((a) => a === 'move').length < 2) {
      const ch = bestCharge(G, u, null);
      if (ch && ch.val > 0) plans.push({ steps: [{ type: 'charge', target: ch.unit.id }], score: ch.val + curPlace * 0.3 });
    }
    plans.push({ steps: [{ type: 'hold' }], score: curPlace });

    // Moving.
    if (left > 0 && u.acts.filter((a) => a === 'move').length < 2) {
      const M = E.statM(u);
      const cands = candidates(G, u, M, 'move');
      const c = centre(u);
      for (const p of cands) {
        if (p.stay) continue;
        const pos = translate(u, p.x - c.x, p.y - c.y);
        const place = placeScore(G, u, pos);
        if (left === 2 || !tookMove) {
          if (hasRanged) {
            const bt = bestTargetShoot(G, u, { posA: pos, moved: true });
            if (bt) plans.push({ steps: [{ type: 'move', dest: p }, { type: 'shoot', target: bt.unit.id }], score: bt.val * 0.92 + place });
          }
          if (left === 2) {
            const ch = bestCharge(G, u, pos);
            if (ch && ch.val > 0) plans.push({ steps: [{ type: 'move', dest: p }, { type: 'charge', target: ch.unit.id }], score: ch.val * 0.95 + place * 0.3 });
          }
        }
        plans.push({ steps: [{ type: 'move', dest: p }], score: place - 0.5, more: left === 2 });
      }
      // A full-speed advance.
      if (left === 2) {
        const far = candidates(G, u, M * 2, 'move');
        for (const p of far) {
          if (p.stay || Math.hypot(p.x - c.x, p.y - c.y) < M * 1.1) continue;
          const pos = translate(u, p.x - c.x, p.y - c.y);
          plans.push({ steps: [{ type: 'move', dest: midway(c, p, M) }, { type: 'move', dest: p }], score: placeScore(G, u, pos) - 1 });
        }
      }
    }
    return pickPlan(plans);
  }

  function midway(c, p, M) {
    const d = Math.hypot(p.x - c.x, p.y - c.y);
    const k = Math.min(1, M / Math.max(0.01, d));
    return { x: c.x + (p.x - c.x) * k, y: c.y + (p.y - c.y) * k };
  }

  function awayPoint(G, u, c) {
    let dx = 0, dy = 0;
    for (const v of E.engagedWith(G, u)) {
      const vc = centre(v);
      dx += c.x - vc.x; dy += c.y - vc.y;
    }
    const len = Math.hypot(dx, dy) || 1;
    const M = E.statM(u);
    return { x: U.clamp(c.x + (dx / len) * M, 1, 47), y: U.clamp(c.y + (dy / len) * M, 1, 47) };
  }

  function pickPlan(plans) {
    let best = null;
    for (const p of plans) if (!best || p.score > best.score) best = p;
    return best;
  }

  // ------------------------------------------------------------ choosing and playing
  function chooseUnit(G, side) {
    let best = null, bestScore = -Infinity;
    for (const u of G.units) {
      if (u.side !== side || u.activated || !E.isAlive(u)) continue;
      const p = plan(G, u);
      if (!p) continue;
      // A plan that does something now beats waiting; threatened units act early.
      let s = p.score - placeScore(G, u, null) * 0.6;
      s += danger(G, u, null) * 0.15;
      s += Math.random() * 3;
      if (s > bestScore) { bestScore = s; best = { unit: u, plan: p }; }
    }
    return best;
  }

  // Decide and perform one action for `side`. Returns the events.
  function act(G, side) {
    let u = G.current ? E.unitById(G, G.current) : null;
    if (!u) {
      const pick = chooseUnit(G, side);
      if (!pick) return [];
      u = pick.unit;
      u._plan = pick.plan;
      // Free actions first.
      const pre = freeActions(G, u);
      if (pre.length) return pre;
    }
    let pl = u._plan;
    // Re-plan if the stored plan has run out or no longer fits.
    if (!pl || !pl.steps.length || !stepStillOk(G, u, pl.steps[0])) {
      pl = plan(G, u);
      u._plan = pl;
    }
    if (!pl || !pl.steps.length) return E.doHold(G, u);
    const step = pl.steps.shift();
    if (pl.thenMove && step.type === 'move' && !step.dest) {
      u._plan = null;
      const re = plan(G, u);
      const mv = re && re.steps.find((s) => s.type === 'move' && s.dest);
      if (!mv) return E.doHold(G, u);
      return runStep(G, u, mv);
    }
    if (step.type === 'shoot') {
      const pre = maybeOvercharge(G, u, step);
      if (pre) {
        pl.steps.unshift(step);
        return pre;
      }
    }
    const ev = runStep(G, u, step);
    if (!pl.steps.length) u._plan = null;
    return ev;
  }

  function stepStillOk(G, u, s) {
    const L = E.legal(G, u);
    if (s.type === 'move') return L.move === true;
    if (s.type === 'shoot') {
      const t = E.unitById(G, s.target);
      return L.shoot === true && t && E.isAlive(t) && E.shootTargets(G, u).some((x) => x.ok && x.unit === t);
    }
    if (s.type === 'charge') {
      const t = E.unitById(G, s.target);
      return L.charge === true && t && E.isAlive(t) && E.chargeTargets(G, u).indexOf(t) >= 0;
    }
    if (s.type === 'aim') return L.aim === true;
    if (s.type === 'fight') return L.fight === true;
    if (s.type === 'spawn') return L.spawn === true;
    return true;
  }

  function runStep(G, u, s) {
    switch (s.type) {
      case 'move': {
        const res = P.planMoveClamped(G, u, s.dest, { maxCost: E.statM(u) });
        if (!res.ok) return E.doHold(G, u);
        return E.doMove(G, u, res.pos);
      }
      case 'shoot': {
        let t = E.unitById(G, s.target);
        const ok = E.shootTargets(G, u).filter((x) => x.ok);
        if (!ok.some((x) => x.unit === t)) {
          if (!ok.length) return E.doHold(G, u);
          ok.sort((a, b) => quickShoot(G, u, b.unit) - quickShoot(G, u, a.unit));
          t = ok[0].unit;
        }
        return E.doShoot(G, u, t);
      }
      case 'charge': return E.doCharge(G, u, E.unitById(G, s.target));
      case 'fight': return E.doFight(G, u, E.unitById(G, s.target));
      case 'aim': return E.doAim(G, u);
      case 'spawn': return E.doSpawn(G, u, E.unitById(G, s.target));
      case 'withdraw': return E.doWithdraw(G, u, s.dest);
      default: return E.doHold(G, u);
    }
  }

  function freeActions(G, u) {
    const L = E.legal(G, u);
    if (L.order === true) {
      const ts = E.orderTargets(G, u);
      if (ts.length) {
        ts.sort((a, b) => (bestTargetShoot(G, b, {}) || { val: 0 }).val - (bestTargetShoot(G, a, {}) || { val: 0 }).val);
        return E.doOrder(G, u, ts[0]);
      }
    }
    if (L.evolve === true) {
      const kind = pickEvolution(G, u);
      if (kind) return E.doEvolve(G, u, kind);
    }
    return [];
  }

  function pickEvolution(G, u) {
    let near = Infinity;
    for (const v of G.units) if (v.side !== u.side && E.isAlive(v)) near = Math.min(near, E.unitEdge(u, v));
    const value = unitPts(u);
    if (value < 40) return null;
    if (u.type === 'spitters') return 'carapace';
    if (near > 20) return 'fleet';
    if (near < 16) return E.bestMelee(u).pw >= 2 ? 'carapace' : 'claws';
    return null;
  }

  function maybeOvercharge(G, u, step) {
    const L = E.legal(G, u);
    if (L.overcharge !== true) return null;
    const t = E.unitById(G, step.target);
    if (!t) return null;
    // The Dominion's Rift-cores make it a safe bet; the swarm saves Rift Energy for evolving.
    if (u.side === 'swarm' && G.re.swarm < 4) return null;
    if (unitPts(t) * worth(G, t) < 50 || quickShoot(G, u, t, { aim: u.aimed, moved: u.moved, charged: true }) < 14) return null;
    return E.doOvercharge(G, u);
  }

  function chooseFirst(G, side) {
    return side; // the AI always takes the first activation
  }

  RB.ai = { act, plan, chooseUnit, chooseFirst, quickShoot, quickMelee, danger, unitPts, chargeChance };
})(typeof window !== 'undefined' ? (window.RB = window.RB || {}) : (globalThis.RB = globalThis.RB || {}));
