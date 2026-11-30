/* Riftborn: The Last War — where models can go.
   Movement is planned on a half-inch grid. Each model gets its own cost field
   (difficult ground counts double, impassable terrain and other models' bases
   block, and normal moves may not come within 1" of an enemy). A unit's move is
   then placed one model at a time so that the unit always ends in coherency. */
(function (RB) {
  'use strict';
  const U = RB.util;

  const H = 0.5;             // grid step in inches
  const N = 97;              // nodes per side (0..48)
  const SIZE = 48;
  const ENEMY_GAP = 1.05;    // a normal move must stay this far from enemies (engaged is ≤ 1")
  const COHERENCY = 1.9;     // placement keeps a little inside the 2" rule
  const CONTACT = 0.02;      // base contact tolerance
  const NB = [];
  for (const [dx, dy] of [[1, 0], [1, 1], [2, 1], [1, 2]]) {
    for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const ox = dx * sx, oy = dy * sy;
      if (!NB.some((n) => n[0] === ox && n[1] === oy)) NB.push([ox, oy]);
      if (!NB.some((n) => n[0] === oy && n[1] === ox)) NB.push([oy, ox]);
    }
  }
  for (const n of NB) n.push(Math.hypot(n[0], n[1]) * H);

  // ------------------------------------------------------------ static terrain grid
  const statics = new WeakMap();
  function terrainInfo(G) {
    let s = statics.get(G.terrain);
    if (s) return s;
    const imp = G.terrain.filter((t) => t.impassable).map((t) => t.poly);
    const dif = G.terrain.filter((t) => t.difficult).map((t) => t.poly);
    const impDist = new Float32Array(N * N);
    const diff = new Uint8Array(N * N);
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const x = i * H, y = j * H;
        let d = Infinity;
        for (const p of imp) {
          const v = U.distPointPoly(x, y, p);
          if (v < d) d = v;
        }
        impDist[j * N + i] = d;
        for (const p of dif) {
          if (U.pointInPoly(x, y, p)) { diff[j * N + i] = 1; break; }
        }
      }
    }
    s = { imp, dif, impDist, diff };
    statics.set(G.terrain, s);
    return s;
  }

  const factorAt = (S, x, y) => {
    for (const p of S.dif) if (U.pointInPoly(x, y, p)) return 2;
    return 1;
  };

  // ------------------------------------------------------------ blocking context
  // mode: 'move' (stay out of 1" of enemies), 'free' (charge/withdraw: only bases block),
  // 'deploy' (no movement, only bases and terrain).
  function makeCtx(G, unit, r, mode, cx, cy, reach) {
    const S = terrainInfo(G);
    const others = [];
    const enemies = [];
    const lim = reach + r + 4;
    for (const u of G.units) {
      if (u === unit) continue;
      const enemy = u.side !== unit.side;
      for (const m of u.models) {
        if (m.dead) continue;
        if (Math.abs(m.x - cx) > lim + m.r || Math.abs(m.y - cy) > lim + m.r) {
          if (enemy) enemies.push(m);
          continue;
        }
        others.push({ x: m.x, y: m.y, r: m.r, enemy });
        if (enemy) enemies.push(m);
      }
    }
    return { S, r, mode, others, enemies };
  }

  function blockedAt(ctx, x, y) {
    const r = ctx.r;
    if (x < r || y < r || x > SIZE - r || y > SIZE - r) return true;
    for (const p of ctx.S.imp) if (U.distPointPoly(x, y, p) < r - 1e-6) return true;
    for (const o of ctx.others) {
      const d = Math.hypot(o.x - x, o.y - y) - o.r - r;
      if (d < -1e-6) return true;
      if (ctx.mode === 'move' && o.enemy && d < ENEMY_GAP) return true;
    }
    return false;
  }

  function nodeBlocked(ctx, memo, idx) {
    const v = memo[idx];
    if (v) return v === 2;
    const i = idx % N, j = (idx / N) | 0;
    const x = i * H, y = j * H, r = ctx.r;
    let b = x < r || y < r || x > SIZE - r || y > SIZE - r || ctx.S.impDist[idx] < r - 1e-6;
    if (!b) {
      for (const o of ctx.others) {
        const d = Math.hypot(o.x - x, o.y - y) - o.r - r;
        if (d < -1e-6 || (ctx.mode === 'move' && o.enemy && d < ENEMY_GAP)) { b = true; break; }
      }
    }
    memo[idx] = b ? 2 : 1;
    return b;
  }

  // Exact cost of a straight move, or Infinity if something is in the way.
  function lineCost(ctx, x0, y0, x1, y1) {
    const len = Math.hypot(x1 - x0, y1 - y0);
    if (len < 1e-6) return blockedAt(ctx, x1, y1) ? Infinity : 0;
    const n = Math.max(1, Math.ceil(len / 0.25));
    let cost = 0;
    let px = x0, py = y0;
    for (let k = 1; k <= n; k++) {
      const x = x0 + ((x1 - x0) * k) / n, y = y0 + ((y1 - y0) * k) / n;
      if (blockedAt(ctx, x, y)) return Infinity;
      cost += Math.hypot(x - px, y - py) * factorAt(ctx.S, (x + px) / 2, (y + py) / 2);
      px = x; py = y;
    }
    return cost;
  }

  // ------------------------------------------------------------ binary heap
  function Heap() {
    this.k = [];
    this.v = [];
  }
  Heap.prototype.push = function (key, val) {
    const k = this.k, v = this.v;
    let i = k.length;
    k.push(key); v.push(val);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (v[p] <= v[i]) break;
      [k[p], k[i]] = [k[i], k[p]];
      [v[p], v[i]] = [v[i], v[p]];
      i = p;
    }
  };
  Heap.prototype.pop = function () {
    const k = this.k, v = this.v;
    const topK = k[0], topV = v[0];
    const lk = k.pop(), lv = v.pop();
    if (k.length) {
      k[0] = lk; v[0] = lv;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < k.length && v[l] < v[m]) m = l;
        if (r < k.length && v[r] < v[m]) m = r;
        if (m === i) break;
        [k[m], k[i]] = [k[i], k[m]];
        [v[m], v[i]] = [v[i], v[m]];
        i = m;
      }
    }
    this.lastV = topV;
    return topK;
  };

  // ------------------------------------------------------------ cost field
  // Dijkstra from the model's position. Returns the cost to every grid node it can
  // reach within maxCost, plus a list of those nodes.
  function field(G, unit, m, maxCost, mode) {
    const ctx = makeCtx(G, unit, m.r, mode, m.x, m.y, maxCost);
    const memo = new Uint8Array(N * N);
    const cost = new Float64Array(N * N).fill(Infinity);
    const S = ctx.S;
    const heap = new Heap();
    const ci = Math.round(m.x / H), cj = Math.round(m.y / H);
    for (let j = cj - 2; j <= cj + 2; j++) {
      for (let i = ci - 2; i <= ci + 2; i++) {
        if (i < 0 || j < 0 || i >= N || j >= N) continue;
        const idx = j * N + i;
        if (nodeBlocked(ctx, memo, idx)) continue;
        const c = lineCost(ctx, m.x, m.y, i * H, j * H);
        if (c <= maxCost && c < cost[idx]) {
          cost[idx] = c;
          heap.push(idx, c);
        }
      }
    }
    const reach = [];
    while (heap.k.length) {
      const idx = heap.pop();
      const c = heap.lastV;
      if (c > cost[idx]) continue;
      reach.push(idx);
      const i = idx % N, j = (idx / N) | 0;
      const fa = S.diff[idx] ? 2 : 1;
      for (const [dx, dy, len] of NB) {
        const ni = i + dx, nj = j + dy;
        if (ni < 0 || nj < 0 || ni >= N || nj >= N) continue;
        const nidx = nj * N + ni;
        if (nodeBlocked(ctx, memo, nidx)) continue;
        if (Math.abs(dx) === 2 || Math.abs(dy) === 2) {
          const ax = Math.trunc(dx / 2), ay = Math.trunc(dy / 2);
          if (nodeBlocked(ctx, memo, (j + ay) * N + (i + ax))) continue;
          if (nodeBlocked(ctx, memo, (j + dy - ay) * N + (i + dx - ax))) continue;
        }
        const fb = S.diff[nidx] ? 2 : 1;
        const nc = c + len * (fa + fb) * 0.5;
        if (nc <= maxCost + 1e-6 && nc < cost[nidx]) {
          cost[nidx] = nc;
          heap.push(nidx, nc);
        }
      }
    }
    return { cost, reach, ctx, m, maxCost };
  }

  // Cost for the model to reach an exact point.
  function reachCost(F, x, y) {
    const ctx = F.ctx;
    if (blockedAt(ctx, x, y)) return Infinity;
    let best = Infinity;
    const ci = Math.floor(x / H), cj = Math.floor(y / H);
    for (let j = cj - 1; j <= cj + 2; j++) {
      for (let i = ci - 1; i <= ci + 2; i++) {
        if (i < 0 || j < 0 || i >= N || j >= N) continue;
        const c = F.cost[j * N + i];
        if (c === Infinity) continue;
        const nx = i * H, ny = j * H;
        const d = Math.hypot(nx - x, ny - y);
        const est = c + d * factorAt(ctx.S, (x + nx) / 2, (y + ny) / 2);
        if (est < best && est <= F.maxCost + 1e-6 && lineCost(ctx, nx, ny, x, y) < Infinity) best = est;
      }
    }
    const straight = Math.hypot(x - F.m.x, y - F.m.y);
    if (best > F.maxCost && straight <= F.maxCost) {
      const c = lineCost(ctx, F.m.x, F.m.y, x, y);
      if (c < best) best = c;
    }
    return best;
  }

  // ------------------------------------------------------------ helpers
  function alive(unit) {
    return unit.models.filter((m) => !m.dead);
  }
  function centroid(models) {
    let x = 0, y = 0;
    for (const m of models) { x += m.x; y += m.y; }
    return { x: x / models.length, y: y / models.length };
  }
  const edge = (a, ax, ay, b) => Math.hypot(ax - b.x, ay - b.y) - a.r - b.r;

  function okWithPlaced(m, x, y, placed, needCoherent) {
    let coherent = !needCoherent || placed.length === 0;
    for (const p of placed) {
      const d = Math.hypot(p.x - x, p.y - y) - p.r - m.r;
      if (d < 0.02) return false;
      if (d <= COHERENCY) coherent = true;
    }
    return coherent;
  }

  function awayFromEnemies(ctx, m, x, y) {
    for (const e of ctx.enemies) if (Math.hypot(e.x - x, e.y - y) - e.r - m.r <= ENEMY_GAP) return false;
    return true;
  }

  // ------------------------------------------------------------ unit moves
  // mode: 'move' or 'withdraw'. dest is where the unit's centre should go.
  function planMove(G, unit, dest, opts) {
    opts = opts || {};
    const models = alive(unit);
    if (!models.length) return { ok: false, reason: 'No models' };
    const mode = opts.mode || 'move';
    const maxCost = opts.maxCost;
    const fields = opts.fields || fieldsFor(G, unit, maxCost, mode === 'withdraw' ? 'free' : 'move');
    const c = centroid(models);
    const dx = dest.x - c.x, dy = dest.y - c.y;
    const want = models.map((m) => ({ m, x: m.x + dx, y: m.y + dy }));
    want.sort((a, b) => Math.hypot(a.x - dest.x, a.y - dest.y) - Math.hypot(b.x - dest.x, b.y - dest.y));
    const placed = [];
    const pos = {};
    for (const w of want) {
      const F = fields[w.m.id];
      let best = null, bestD = Infinity;
      // The exact spot first: it keeps the unit's formation when nothing is in the way.
      if (reachCost(F, w.x, w.y) <= maxCost && okWithPlaced(w.m, w.x, w.y, placed, true) &&
          (mode !== 'withdraw' || awayFromEnemies(F.ctx, w.m, w.x, w.y))) {
        best = { x: w.x, y: w.y };
        bestD = 0;
      }
      if (!best) {
        for (const idx of F.reach) {
          const x = (idx % N) * H, y = ((idx / N) | 0) * H;
          const d = Math.hypot(x - w.x, y - w.y);
          if (d >= bestD) continue;
          if (!okWithPlaced(w.m, x, y, placed, true)) continue;
          if (mode === 'withdraw' && !awayFromEnemies(F.ctx, w.m, x, y)) continue;
          best = { x, y };
          bestD = d;
        }
      }
      if (!best) {
        return { ok: false, reason: placed.length ? 'The unit would lose coherency' : 'Out of reach' };
      }
      pos[w.m.id] = best;
      placed.push({ x: best.x, y: best.y, r: w.m.r });
    }
    return { ok: true, pos, fields };
  }

  function fieldsFor(G, unit, maxCost, mode) {
    const f = {};
    for (const m of alive(unit)) f[m.id] = field(G, unit, m, maxCost, mode);
    return f;
  }

  // Try the point, then fall back along the line until a legal move is found.
  function planMoveClamped(G, unit, dest, opts) {
    opts = Object.assign({}, opts);
    const first = planMove(G, unit, dest, opts);
    if (first.ok) return Object.assign(first, { dest, clamped: false });
    opts.fields = first.fields;
    const c = centroid(alive(unit));
    const steps = [0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2, 0.1];
    for (const k of steps) {
      const p = { x: U.lerp(c.x, dest.x, k), y: U.lerp(c.y, dest.y, k) };
      const res = planMove(G, unit, p, opts);
      if (res.ok) return Object.assign(res, { dest: p, clamped: true });
    }
    return Object.assign(first, { dest });
  }

  // How far the unit's centre could get: a cheap overlay for the move picker.
  function reachOverlay(G, unit, maxCost, mode) {
    const models = alive(unit);
    const c = centroid(models);
    let anchor = models[0], bd = Infinity;
    for (const m of models) {
      const d = Math.hypot(m.x - c.x, m.y - c.y);
      if (d < bd) { bd = d; anchor = m; }
    }
    const F = field(G, unit, anchor, maxCost, mode === 'withdraw' ? 'free' : 'move');
    const ox = c.x - anchor.x, oy = c.y - anchor.y;
    return { F, ox, oy, H, N };
  }

  // ------------------------------------------------------------ charges
  // Can the unit reach base contact with `target` using `dist` inches? If so, where does every model end up?
  function planCharge(G, unit, target, dist) {
    const models = alive(unit);
    const tModels = alive(target);
    const fields = fieldsFor(G, unit, dist, 'free');
    const order = models.slice().sort((a, b) => nearestEdge(a, tModels) - nearestEdge(b, tModels));
    const placed = [];
    const pos = {};

    // Contact points around the target, nearest first.
    function contactSpot(m, needCoherent) {
      const F = fields[m.id];
      const pts = [];
      for (const t of tModels) {
        const rr = t.r + m.r + 0.01;
        for (let k = 0; k < 24; k++) {
          const a = (k / 24) * U.TAU;
          const x = t.x + Math.cos(a) * rr, y = t.y + Math.sin(a) * rr;
          pts.push({ x, y, d: Math.hypot(x - m.x, y - m.y) });
        }
      }
      pts.sort((a, b) => a.d - b.d);
      for (const p of pts) {
        if (p.d > dist + m.r + 0.5) break;
        if (!okWithPlaced(m, p.x, p.y, placed, needCoherent)) continue;
        if (reachCost(F, p.x, p.y) > dist) continue;
        return { x: p.x, y: p.y };
      }
      return null;
    }

    // The leader is the first model (nearest first) that can reach base contact.
    let leader = null, spot = null;
    for (const m of order) {
      spot = contactSpot(m, false);
      if (spot) { leader = m; break; }
    }
    if (!leader) return { ok: false, pos: {}, contact: 0 };
    pos[leader.id] = spot;
    placed.push({ x: spot.x, y: spot.y, r: leader.r });
    let contact = 1;

    for (const m of order) {
      if (m === leader) continue;
      const F = fields[m.id];
      let best = contactSpot(m, true);
      if (best) {
        contact++;
      } else {
        // Get as close to the enemy as possible while staying in coherency.
        let bestE = Infinity;
        if (okWithPlaced(m, m.x, m.y, placed, true)) { best = { x: m.x, y: m.y }; bestE = nearestEdge(m, tModels); }
        for (const idx of F.reach) {
          const x = (idx % N) * H, y = ((idx / N) | 0) * H;
          const e = nearestEdgeAt(m.r, x, y, tModels);
          if (e >= bestE) continue;
          if (!okWithPlaced(m, x, y, placed, true)) continue;
          best = { x, y };
          bestE = e;
        }
      }
      if (!best) {
        // Nowhere coherent: at least don't stand on a friend (the coherency rule will deal with it).
        if (okWithPlaced(m, m.x, m.y, placed, false)) best = { x: m.x, y: m.y };
        else {
          let bd = Infinity;
          for (const idx of F.reach) {
            const x = (idx % N) * H, y = ((idx / N) | 0) * H;
            const d = Math.hypot(x - m.x, y - m.y);
            if (d < bd && okWithPlaced(m, x, y, placed, false)) { bd = d; best = { x, y }; }
          }
        }
      }
      if (!best) best = { x: m.x, y: m.y, stuck: true };
      pos[m.id] = { x: best.x, y: best.y };
      placed.push({ x: best.x, y: best.y, r: m.r, m });
    }
    bridge(order, pos, fields, leader, tModels);
    return { ok: true, pos, contact };
  }

  // Pull stragglers back into the leader's group if they can reach it.
  function bridge(models, pos, fields, leader, tModels) {
    const linked = (a, b) => Math.hypot(pos[a.id].x - pos[b.id].x, pos[a.id].y - pos[b.id].y) - a.r - b.r <= 2;
    for (let pass = 0; pass < 3; pass++) {
      const group = new Set([leader]);
      const list = [leader];
      for (let i = 0; i < list.length; i++) {
        for (const m of models) if (!group.has(m) && linked(list[i], m)) { group.add(m); list.push(m); }
      }
      const out = models.filter((m) => !group.has(m));
      if (!out.length) return;
      let moved = false;
      for (const m of out) {
        const F = fields[m.id];
        const others = models.filter((o) => o !== m).map((o) => ({ x: pos[o.id].x, y: pos[o.id].y, r: o.r }));
        const near = list.map((o) => ({ x: pos[o.id].x, y: pos[o.id].y, r: o.r }));
        let best = null, bestE = Infinity;
        for (const idx of F.reach) {
          const x = (idx % N) * H, y = ((idx / N) | 0) * H;
          if (!okWithPlaced(m, x, y, near, true)) continue;
          if (!okWithPlaced(m, x, y, others, false)) continue;
          const e = nearestEdgeAt(m.r, x, y, tModels);
          if (e < bestE) { bestE = e; best = { x, y }; }
        }
        if (best) {
          pos[m.id] = best;
          list.push(m);
          moved = true;
        }
      }
      if (!moved) return;
    }
  }

  function nearestEdge(m, others) {
    return nearestEdgeAt(m.r, m.x, m.y, others);
  }
  function nearestEdgeAt(r, x, y, others) {
    let best = Infinity;
    for (const o of others) {
      const d = Math.hypot(o.x - x, o.y - y) - o.r - r;
      if (d < best) best = d;
    }
    return best;
  }

  // ------------------------------------------------------------ deployment and spawning
  // Formation offsets around (0,0) for n models of radius r.
  function formation(n, r, style) {
    const out = [];
    if (style === 'line') {
      const gap = 2 * r + 0.7;
      const perRow = Math.min(n, 5);
      for (let i = 0; i < n; i++) {
        const row = Math.floor(i / perRow), col = i % perRow;
        const inRow = Math.min(perRow, n - row * perRow);
        out.push({ x: (col - (inRow - 1) / 2) * gap, y: row * gap });
      }
      return out;
    }
    // A hex-packed blob, spiralling out from the middle.
    const gap = 2 * r + 0.55;
    const pts = [{ x: 0, y: 0 }];
    for (let ring = 1; pts.length < n + 6; ring++) {
      for (let k = 0; k < ring * 6; k++) {
        const side = Math.floor(k / ring), step = k % ring;
        const a0 = (side / 6) * U.TAU, a1 = ((side + 1) / 6) * U.TAU;
        const x0 = Math.cos(a0) * ring, y0 = Math.sin(a0) * ring;
        const x1 = Math.cos(a1) * ring, y1 = Math.sin(a1) * ring;
        pts.push({ x: (x0 + ((x1 - x0) * step) / ring) * gap, y: (y0 + ((y1 - y0) * step) / ring) * gap });
      }
    }
    pts.sort((a, b) => Math.hypot(a.x, a.y * 1.6) - Math.hypot(b.x, b.y * 1.6));
    return pts.slice(0, n);
  }

  // Place a unit (that may not have positions yet) around a point inside a zone.
  // Used for deployment and for redeploying before the battle.
  function planDeploy(G, unit, dest, zone, offsets) {
    const models = alive(unit);
    const ctxs = {};
    const want = models.map((m, i) => ({ m, x: dest.x + offsets[i].x, y: dest.y + offsets[i].y }));
    const placed = [];
    const pos = {};
    for (const w of want) {
      const ctx = ctxs[w.m.r] || (ctxs[w.m.r] = makeCtx(G, unit, w.m.r, 'deploy', dest.x, dest.y, 60));
      let best = null, bestD = Infinity;
      const inZone = (x, y) => x >= zone[0] && x <= zone[2] && y >= zone[1] && y <= zone[3];
      if (inZone(w.x, w.y) && !blockedAt(ctx, w.x, w.y) && okWithPlaced(w.m, w.x, w.y, placed, true)) {
        best = { x: w.x, y: w.y };
      } else {
        const i0 = Math.max(0, Math.floor((w.x - 8) / H)), i1 = Math.min(N - 1, Math.ceil((w.x + 8) / H));
        const j0 = Math.max(0, Math.floor((w.y - 8) / H)), j1 = Math.min(N - 1, Math.ceil((w.y + 8) / H));
        for (let j = j0; j <= j1; j++) {
          for (let i = i0; i <= i1; i++) {
            const x = i * H, y = j * H;
            const d = Math.hypot(x - w.x, y - w.y);
            if (d >= bestD || !inZone(x, y)) continue;
            if (!okWithPlaced(w.m, x, y, placed, true)) continue;
            if (blockedAt(ctx, x, y)) continue;
            best = { x, y };
            bestD = d;
          }
        }
      }
      if (!best) return { ok: false, reason: 'No room there' };
      pos[w.m.id] = best;
      placed.push({ x: best.x, y: best.y, r: w.m.r });
    }
    return { ok: true, pos };
  }

  // Put new models (already pushed into unit.models with dead=false, x/y unset)
  // within `range` of a point, in coherency with the unit's other models.
  function placeNew(G, unit, newModels, near, range) {
    const fixed = alive(unit).filter((m) => newModels.indexOf(m) < 0);
    const placed = fixed.map((m) => ({ x: m.x, y: m.y, r: m.r }));
    const out = [];
    for (const m of newModels) {
      const ctx = makeCtx(G, unit, m.r, 'move', near.x, near.y, range + 4);
      // makeCtx skips the unit itself, so add the models already standing.
      for (const p of placed) ctx.others.push({ x: p.x, y: p.y, r: p.r, enemy: false });
      let best = null, bestD = Infinity;
      const i0 = Math.max(0, Math.floor((near.x - range - 2) / H)), i1 = Math.min(N - 1, Math.ceil((near.x + range + 2) / H));
      const j0 = Math.max(0, Math.floor((near.y - range - 2) / H)), j1 = Math.min(N - 1, Math.ceil((near.y + range + 2) / H));
      for (let j = j0; j <= j1; j++) {
        for (let i = i0; i <= i1; i++) {
          const x = i * H, y = j * H;
          const dn = Math.hypot(x - near.x, y - near.y) - (near.r || 0) - m.r;
          if (dn > range) continue;
          // Prefer spots close to the rest of the unit, then close to the spawner.
          let dc = placed.length ? Infinity : 0;
          for (const p of placed) dc = Math.min(dc, Math.hypot(p.x - x, p.y - y) - p.r - m.r);
          if (placed.length && dc > COHERENCY) continue;
          const score = Math.max(0, dc) * 2 + Math.max(0, dn) * 0.3;
          if (score >= bestD) continue;
          if (blockedAt(ctx, x, y)) continue;
          best = { x, y };
          bestD = score;
        }
      }
      if (!best) break;
      m.x = best.x; m.y = best.y;
      placed.push({ x: best.x, y: best.y, r: m.r });
      out.push(m);
    }
    return out;
  }

  RB.path = {
    H, N, ENEMY_GAP, COHERENCY, CONTACT,
    terrainInfo, field, fieldsFor, reachCost, planMove, planMoveClamped, reachOverlay,
    planCharge, planDeploy, placeNew, formation, centroid, alive, lineCost, makeCtx, blockedAt, edge,
  };
})(typeof window !== 'undefined' ? (window.RB = window.RB || {}) : (globalThis.RB = globalThis.RB || {}));
