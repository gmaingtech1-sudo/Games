/* Shardstorm — shared helpers: math, random numbers, object pools and the
   spatial grid used for collisions. Everything hangs off window.SS. */
(function (SS) {
  'use strict';

  const TAU = Math.PI * 2;

  const U = {
    TAU,
    clamp: (v, a, b) => (v < a ? a : v > b ? b : v),
    lerp: (a, b, t) => a + (b - a) * t,
    rand: (a, b) => a + Math.random() * (b - a),
    randInt: (a, b) => a + Math.floor(Math.random() * (b - a + 1)),
    pick: (arr) => arr[Math.floor(Math.random() * arr.length)],
    chance: (p) => Math.random() < p,
    dist2(ax, ay, bx, by) {
      const dx = ax - bx, dy = ay - by;
      return dx * dx + dy * dy;
    },
    // Shortest signed difference between two angles, in -PI..PI.
    angleDiff(a, b) {
      let d = (b - a) % TAU;
      if (d > Math.PI) d -= TAU;
      if (d < -Math.PI) d += TAU;
      return d;
    },
    fmtTime(s) {
      s = Math.max(0, Math.floor(s));
      const m = Math.floor(s / 60), r = s % 60;
      return m + ':' + (r < 10 ? '0' : '') + r;
    },
    fmtNum(n) {
      n = Math.floor(n);
      if (n < 10000) return String(n);
      if (n < 1e6) return (n / 1000).toFixed(n < 1e5 ? 1 : 0) + 'k';
      return (n / 1e6).toFixed(1) + 'M';
    },
    easeOutCubic: (t) => 1 - Math.pow(1 - t, 3),
    easeOutBack(t) {
      const c1 = 1.70158, c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    },
    // Weighted pick: items carry a .w weight.
    weighted(items) {
      let total = 0;
      for (let i = 0; i < items.length; i++) total += items[i].w;
      let r = Math.random() * total;
      for (let i = 0; i < items.length; i++) {
        r -= items[i].w;
        if (r <= 0) return items[i];
      }
      return items[items.length - 1];
    },
    // Deterministic 0..1 noise for a grid cell, so scenery stays put.
    hash2(x, y) {
      let h = (x * 374761393 + y * 668265263) | 0;
      h = (h ^ (h >>> 13)) * 1274126177;
      h = h ^ (h >>> 16);
      return ((h >>> 0) % 100000) / 100000;
    },
    hexToRgb(hex) {
      const n = parseInt(hex.slice(1), 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    },
    rgba(hex, a) {
      const c = U.hexToRgb(hex);
      return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
    },
  };

  /* A free-list pool. Live objects sit in .items; sweep() recycles the ones
     marked dead (order is not kept, which is fine for a swarm). */
  class Pool {
    constructor(make) {
      this.make = make;
      this.items = [];
      this.free = [];
    }
    get() {
      const o = this.free.length ? this.free.pop() : this.make();
      o.dead = false;
      this.items.push(o);
      return o;
    }
    sweep() {
      const a = this.items;
      for (let i = a.length - 1; i >= 0; i--) {
        if (a[i].dead) {
          this.free.push(a[i]);
          a[i] = a[a.length - 1];
          a.pop();
        }
      }
    }
    clear() {
      for (let i = 0; i < this.items.length; i++) this.free.push(this.items[i]);
      this.items.length = 0;
    }
  }

  /* Uniform spatial hash. Rebuilt every frame from the live enemies; near()
     fills a caller-owned array so lookups never allocate. */
  class Grid {
    constructor(size) {
      this.size = size;
      this.cells = new Map();
      this.used = [];
    }
    key(cx, cy) {
      return (cx + 32768) * 65536 + (cy + 32768);
    }
    clear() {
      for (let i = 0; i < this.used.length; i++) this.used[i].length = 0;
      this.used.length = 0;
      // The map keeps an array for every cell ever visited; drop it now and
      // then so a long walk doesn't keep growing it.
      if (this.cells.size > 6000) this.cells.clear();
    }
    add(e) {
      const k = this.key(Math.floor(e.x / this.size), Math.floor(e.y / this.size));
      let c = this.cells.get(k);
      if (!c) {
        c = [];
        this.cells.set(k, c);
      }
      if (c.length === 0) this.used.push(c);
      c.push(e);
    }
    near(x, y, r, out) {
      out.length = 0;
      const s = this.size;
      const x0 = Math.floor((x - r) / s), x1 = Math.floor((x + r) / s);
      const y0 = Math.floor((y - r) / s), y1 = Math.floor((y + r) / s);
      for (let cx = x0; cx <= x1; cx++) {
        for (let cy = y0; cy <= y1; cy++) {
          const c = this.cells.get(this.key(cx, cy));
          if (!c) continue;
          for (let i = 0; i < c.length; i++) out.push(c[i]);
        }
      }
      return out;
    }
  }

  SS.U = U;
  SS.Pool = Pool;
  SS.Grid = Grid;
})(window.SS = window.SS || {});
