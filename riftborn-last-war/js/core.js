/* Riftborn: The Last War — shared helpers: maths, geometry, seeded dice and storage.
   Everything in this file runs without a browser, so the rules can be tested in Node. */
(function (RB) {
  'use strict';

  const TAU = Math.PI * 2;
  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const lerp = (a, b, k) => a + (b - a) * k;
  const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  const easeInOut = (k) => {
    k = clamp(k, 0, 1);
    return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  };
  const easeOut = (k) => 1 - Math.pow(1 - clamp(k, 0, 1), 3);

  // ---------------------------------------------------------------- dice
  // A small seeded generator (mulberry32). Its whole state is one integer kept
  // in the saved game, so a battle reloads with the same dice still to come.
  function rand(rng) {
    rng.s = (rng.s + 0x6D2B79F5) | 0;
    let t = rng.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const d6 = (rng) => 1 + Math.floor(rand(rng) * 6);
  // A D3 is a D6 halved and rounded up.
  const d3 = (rng) => Math.ceil(d6(rng) / 2);
  const newSeed = () => (Math.floor(Math.random() * 0x7fffffff) ^ Date.now()) | 0;

  // ---------------------------------------------------------------- geometry
  function pointInPoly(x, y, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }

  function distPointSeg(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay;
    const len2 = dx * dx + dy * dy;
    let k = len2 ? ((px - ax) * dx + (py - ay) * dy) / len2 : 0;
    k = clamp(k, 0, 1);
    return Math.hypot(px - (ax + dx * k), py - (ay + dy * k));
  }

  // Distance from a point to a polygon's area: 0 when inside.
  function distPointPoly(x, y, poly) {
    if (pointInPoly(x, y, poly)) return 0;
    let best = Infinity;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const d = distPointSeg(x, y, poly[j][0], poly[j][1], poly[i][0], poly[i][1]);
      if (d < best) best = d;
    }
    return best;
  }

  function segsCross(ax, ay, bx, by, cx, cy, dx, dy) {
    const d1 = (dx - cx) * (ay - cy) - (dy - cy) * (ax - cx);
    const d2 = (dx - cx) * (by - cy) - (dy - cy) * (bx - cx);
    const d3v = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    const d4 = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax);
    return ((d1 > 0) !== (d2 > 0)) && ((d3v > 0) !== (d4 > 0));
  }

  // Does segment AB pass through (or into) the polygon?
  function segHitsPoly(ax, ay, bx, by, poly) {
    if (pointInPoly(ax, ay, poly) || pointInPoly(bx, by, poly)) return true;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      if (segsCross(ax, ay, bx, by, poly[j][0], poly[j][1], poly[i][0], poly[i][1])) return true;
    }
    return false;
  }

  // Does segment AB pass through the circle (cx, cy, r)?
  const segHitsCircle = (ax, ay, bx, by, cx, cy, r) => distPointSeg(cx, cy, ax, ay, bx, by) < r;

  function polyCentroid(poly) {
    let x = 0, y = 0;
    for (const p of poly) { x += p[0]; y += p[1]; }
    return [x / poly.length, y / poly.length];
  }

  function polyBounds(poly) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of poly) {
      if (p[0] < x0) x0 = p[0];
      if (p[1] < y0) y0 = p[1];
      if (p[0] > x1) x1 = p[0];
      if (p[1] > y1) y1 = p[1];
    }
    return { x0, y0, x1, y1 };
  }

  // Shape builders, all in inches.
  const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  function rotRect(cx, cy, w, h, deg) {
    const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
    return [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]
      .map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c]);
  }
  function blob(cx, cy, r, n, wobble, seed) {
    const pts = [];
    let s = seed || 1;
    for (let i = 0; i < n; i++) {
      s = (s * 16807) % 2147483647;
      const k = 1 - wobble + ((s % 1000) / 1000) * wobble * 2;
      const a = (i / n) * TAU;
      pts.push([cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k]);
    }
    return pts;
  }

  // ---------------------------------------------------------------- storage
  RB.store = {
    read(key) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : null;
      } catch (e) {
        return null;
      }
    },
    write(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage may be blocked */ }
    },
    remove(key) {
      try { localStorage.removeItem(key); } catch (e) { /* ignore */ }
    },
  };

  RB.util = {
    TAU, clamp, lerp, dist, easeInOut, easeOut,
    rand, d6, d3, newSeed,
    pointInPoly, distPointSeg, distPointPoly, segHitsPoly, segHitsCircle, polyCentroid, polyBounds,
    rect, rotRect, blob,
  };
})(typeof window !== 'undefined' ? (window.RB = window.RB || {}) : (globalThis.RB = globalThis.RB || {}));
