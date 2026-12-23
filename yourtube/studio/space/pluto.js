/* Drawings for the Pluto video: Pluto dropped onto a map of the USA, its whole
   surface flattened out beside Russia, and its 248-year orbit.

   Numbers: Pluto is 2,377 km across (NASA), so its surface is about
   17.7 million km² (4πr²); Russia is 17.1 million km². Point Arena,
   California, to Cape Cod, Massachusetts is 4,494 km on a great circle.
   The orbit uses Pluto's orbital elements (a 39.48 AU, e 0.249, i 17.2°,
   Ω 110.3°, ω 113.8°, perihelion September 1989, period 247.94 years).
   Maps come from Natural Earth via the world-atlas package, drawn in a
   Lambert equal-area projection, so the areas compare fairly. */
import { pill } from './olympus.js';

const DEG = Math.PI / 180;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const lerp = (a, b, f) => a + (b - a) * f;
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeOut = (u) => 1 - Math.pow(1 - u, 3);
const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

const PLUTO_R = 1188.5;                 // km
const SURFACE = 4 * Math.PI * PLUTO_R * PLUTO_R;   // about 17.7 million km²
const WEST = [-123.71, 38.95], EAST = [-69.95, 41.67];   // Point Arena, Cape Cod: 4,494 km

/* ---------- maps ---------- */

// Lambert azimuthal equal-area projection about (lon0, lat0), in km with y down.
function laea(lon0, lat0) {
  const R = 6371, s0 = Math.sin(lat0 * DEG), c0 = Math.cos(lat0 * DEG);
  return ([lon, lat]) => {
    const l = (lon - lon0) * DEG, p = lat * DEG;
    const cp = Math.cos(p), sp = Math.sin(p), cl = Math.cos(l);
    const k = Math.sqrt(2 / (1 + s0 * sp + c0 * cp * cl));
    return [R * k * cp * Math.sin(l), -R * k * (c0 * sp - s0 * cp * cl)];
  };
}

function shapes(countries, proj, near, pick) {
  const out = [];
  for (const f of countries) {
    const g = f.geometry;
    if (!g) continue;
    const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
    const rings = [], hi = [];
    for (const poly of polys) for (const ring of poly) {
      if (!ring.some(near)) continue;
      const r = ring.map(proj);
      rings.push(r);
      if (pick(f.id, ring)) hi.push(r);
    }
    if (rings.length) out.push({ id: f.id, rings, hi });
  }
  return out;
}

export function makeMaps(topo, feature) {
  const countries = feature(topo, topo.objects.countries).features;
  const usProj = laea(-96.5, 39);
  // The lower 48 states only: no Alaska or Hawaii.
  const lower48 = (id, ring) => id === '840' && ring.every(([lon, lat]) => lon > -130 && lon < -60 && lat > 23 && lat < 50);
  const us = {
    proj: usProj,
    shapes: shapes(countries, usProj, ([lon, lat]) => lon > -140 && lon < -45 && lat > 5 && lat < 62, lower48),
  };
  const ruProj = laea(98, 64);
  const ru = {
    proj: ruProj,
    shapes: shapes(countries, ruProj, ([lon, lat]) => (lon > 0 || lon < -160) && lat > 30, (id) => id === '643'),
  };
  // Russia's middle (its bounding box) and width, to frame it.
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const sh of ru.shapes) for (const r of sh.hi) for (const [x, y] of r) {
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  ru.box = { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
  return { us, ru };
}

function path(rings, X, Y) {
  const p = new Path2D();
  for (const ring of rings) {
    ring.forEach(([x, y], i) => (i ? p.lineTo(X(x), Y(y)) : p.moveTo(X(x), Y(y))));
    p.closePath();
  }
  return p;
}

function drawCountries(ctx, map, X, Y, hiAlpha) {
  for (const sh of map.shapes) {
    const p = path(sh.rings, X, Y);
    ctx.fillStyle = '#121a33';
    ctx.fill(p);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 0.6;
    ctx.stroke(p);
  }
  for (const sh of map.shapes) {
    if (!sh.hi.length) continue;
    const p = path(sh.hi, X, Y);
    ctx.fillStyle = `rgba(68,118,190,${0.35 + 0.35 * hiAlpha})`;
    ctx.fill(p);
    ctx.strokeStyle = `rgba(255,255,255,${0.35 + 0.6 * hiAlpha})`;
    ctx.lineWidth = 1.1;
    ctx.stroke(p);
  }
}

/* ---------- Pluto as a picture ---------- */

// Reads the equirectangular texture once.
function sampler(texCanvas) {
  const w = texCanvas.width, h = texCanvas.height;
  const d = texCanvas.getContext('2d').getImageData(0, 0, w, h).data;
  return (lon, lat) => {
    const px = Math.min(w - 1, Math.max(0, Math.floor(((((lon + 180) % 360) + 360) % 360) / 360 * w)));
    const py = Math.min(h - 1, Math.max(0, Math.floor((90 - lat) / 180 * h)));
    const i = (py * w + px) * 4;
    return [d[i], d[i + 1], d[i + 2]];
  };
}

// For a point at angular distance c from the middle (lon0, lat0), in direction (x, y) (y up).
function inverse(x, y, c, lon0, lat0) {
  const rho = Math.hypot(x, y);
  if (rho < 1e-9) return [lon0, lat0];
  const s0 = Math.sin(lat0 * DEG), c0 = Math.cos(lat0 * DEG), sc = Math.sin(c), cc = Math.cos(c);
  const lat = Math.asin(Math.max(-1, Math.min(1, cc * s0 + (y * sc * c0) / rho))) / DEG;
  const lon = lon0 + Math.atan2(x * sc, rho * cc * c0 - y * sc * s0) / DEG;
  return [lon, lat];
}

function canvasOf(size, fn) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(size, size);
  for (let py = 0; py < size; py++) for (let px = 0; px < size; px++) {
    const x = (px + 0.5) / size * 2 - 1, y = 1 - (py + 0.5) / size * 2;
    const r = Math.hypot(x, y);
    if (r > 1) continue;
    const c = fn(x, y, r);
    const i = (py * size + px) * 4;
    const edge = clamp01((1 - r) * size * 0.5);   // antialiased rim
    img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255 * edge;
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}

// Pluto as a lit globe, heart towards us.
export function globeImage(texCanvas, size = 420, lon0 = 180, lat0 = 12) {
  const at = sampler(texCanvas);
  const L = [-0.5, 0.42, 0.76], n = Math.hypot(...L);
  return canvasOf(size, (x, y, r) => {
    const z = Math.sqrt(Math.max(0, 1 - r * r));
    const [lon, lat] = inverse(x, y, Math.asin(Math.min(1, r)), lon0, lat0);
    const c = at(lon, lat);
    const lit = Math.max(0, (x * L[0] + y * L[1] + z * L[2]) / n);
    const k = 0.05 + 0.95 * Math.pow(lit, 0.85);
    return [c[0] * k, c[1] * k, c[2] * k];
  });
}

// Pluto's whole surface flattened into a disc with the same area: the equal-area
// projection of a whole sphere is a disc twice its radius.
export function flatImage(texCanvas, size = 420, lon0 = 180, lat0 = 12) {
  const at = sampler(texCanvas);
  return canvasOf(size, (x, y, r) => {
    const [lon, lat] = inverse(x, y, 2 * Math.asin(Math.min(1, r)), lon0, lat0);
    const c = at(lon, lat);
    const k = 0.98 - 0.12 * r * r;
    return [c[0] * k, c[1] * k, c[2] * k];
  });
}

function drawImageAt(ctx, img, cx, cy, r, alpha) {
  if (alpha <= 0.002 || r <= 0.5) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, cx - r, cy - r, r * 2, r * 2);
  ctx.restore();
}

function haze(ctx, cx, cy, r, alpha) {
  if (alpha <= 0.002) return;
  ctx.save();
  ctx.globalAlpha = alpha * 0.55;
  ctx.strokeStyle = 'rgba(150,190,255,0.8)';
  ctx.lineWidth = Math.max(1, r * 0.025);
  ctx.beginPath(); ctx.arc(cx, cy, r * 1.01, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

/* ---------- 1. Pluto on the USA ---------- */

// k: start (map in), drop (Pluto lands), width (coast-to-coast line), twice (a second Pluto)
export function drawUSA(ctx, w, h, t, k, maps, globe, alpha, { thumb = false } = {}) {
  if (alpha <= 0.002 || !maps) return;
  const m = maps.us;
  const s = 0.0695 * (1 + 0.03 * smooth(k.start, k.start + 11, t));   // px per km, slow push in
  const ox = w / 2, oy = h * 0.6;
  const X = (x) => ox + x * s, Y = (y) => oy + y * s;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#060b1c';
  ctx.fillRect(0, 0, w, h);
  const usA = smooth(k.start + 0.2, k.start + 0.8, t);
  drawCountries(ctx, m, X, Y, usA);

  const a = m.proj(WEST), b = m.proj(EAST);
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const dir = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  const r = PLUTO_R * s;

  // Pluto drops in from above the screen, then (for "twice as wide") slides west
  // so a second Pluto fits beside it.
  const d = smooth(k.drop, k.drop + 0.9, t);
  const tw = easeInOut(smooth(k.twice, k.twice + 1.1, t));
  const fall = 1 - easeOut(d);
  const cx = X(mid[0] - dir[0] * PLUTO_R * tw), cy = Y(mid[1] - dir[1] * PLUTO_R * tw) - fall * h * 0.7;
  if (d > 0) {
    ctx.save();
    ctx.globalAlpha = alpha * 0.45 * d;   // its shadow on the map
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.ellipse(cx + r * 0.08, cy + fall * h * 0.7 + r * 0.1, r * (1 - 0.3 * fall), r * (1 - 0.3 * fall), 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    drawImageAt(ctx, globe, cx, cy, r, alpha * clamp01(d * 3));
    haze(ctx, cx, cy, r, alpha * clamp01(d * 3));
  }
  if (tw > 0) {
    const bx = X(mid[0] + dir[0] * PLUTO_R * tw), by = Y(mid[1] + dir[1] * PLUTO_R * tw);
    drawImageAt(ctx, globe, bx, by, r, alpha * 0.55 * tw);
    ctx.save();
    ctx.globalAlpha = alpha * tw;
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(255,200,97,0.9)';
    ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.arc(bx, by, r, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  // The coast-to-coast line, drawn from west to east, over Pluto.
  const wA = smooth(k.width, k.width + 1.2, t);
  if (wA > 0 && !thumb) {
    const ex = lerp(a[0], b[0], easeInOut(wA)), ey = lerp(a[1], b[1], easeInOut(wA));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#FFC861';
    ctx.fillStyle = '#FFC861';
    ctx.lineWidth = 2;
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 4;
    ctx.beginPath(); ctx.moveTo(X(a[0]), Y(a[1])); ctx.lineTo(X(ex), Y(ey)); ctx.stroke();
    for (const [px, py] of [[a[0], a[1]], ...(wA > 0.98 ? [[b[0], b[1]]] : [])]) {
      ctx.beginPath(); ctx.arc(X(px), Y(py), 3.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  if (!thumb) {
    // Legends at the top, clear of the phone's buttons at the bottom.
    pill(ctx, 'The lower 48 states · about 4,500 km coast to coast', w / 2, h * 0.3, { alpha: alpha * smooth(k.width + 0.6, k.width + 1.2, t), size: 11.5 });
    pill(ctx, 'Pluto · 2,377 km across', w / 2, h * 0.3 + 28, { gold: true, alpha: alpha * smooth(k.drop + 0.6, k.drop + 1.2, t) });
  }
  ctx.restore();
}

/* ---------- 2. Pluto's whole surface and Russia ---------- */

// k: start (map in), globe (Pluto appears), flat (its surface is flattened out)
export function drawRussia(ctx, w, h, t, k, maps, globe, flat, alpha) {
  if (alpha <= 0.002 || !maps) return;
  const m = maps.ru, box = m.box;
  const s = (w * 0.9) / box.w * (1 + 0.03 * smooth(k.start, k.start + 6, t));
  const ox = w / 2, oy = h * 0.6;
  const X = (x) => ox + (x - box.cx) * s, Y = (y) => oy + (y - box.cy) * s;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#060b1c';
  ctx.fillRect(0, 0, w, h);
  const ruA = smooth(k.start + 0.2, k.start + 0.8, t);
  drawCountries(ctx, m, X, Y, ruA);

  const cx = X(box.cx), cy = Y(box.cy);
  const g = smooth(k.globe, k.globe + 0.6, t);
  const f = easeInOut(smooth(k.flat, k.flat + 1.8, t));
  const r = PLUTO_R * s * lerp(1, 2, f);   // the flattened disc is twice as wide
  drawImageAt(ctx, globe, cx, cy, r, alpha * g * (1 - f));
  haze(ctx, cx, cy, r, alpha * g * (1 - f));
  if (f > 0) {
    drawImageAt(ctx, flat, cx, cy, r, alpha * 0.8 * f);
    ctx.save();
    ctx.globalAlpha = alpha * f;
    ctx.strokeStyle = '#FFC861';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  pill(ctx, 'Russia · 17.1 million km²', w / 2, h * 0.3, { alpha: alpha * ruA });
  pill(ctx, 'All of Pluto’s surface · 17.7 million km²', w / 2, h * 0.3 + 28, { gold: true, alpha: alpha * smooth(k.flat + 1.2, k.flat + 1.8, t) });
  ctx.restore();
}

/* ---------- 3. The orbit ---------- */

const ORBIT = { a: 39.482, e: 0.2488, i: 17.16, node: 110.30, peri: 113.83, tp: 1989.68, P: 247.94 };

// Pluto's position (AU, ecliptic, seen from the north) in a given year.
export function plutoAt(year) {
  const { a, e, P, tp } = ORBIT;
  const M = 2 * Math.PI * (year - tp) / P;
  let E = M;
  for (let n = 0; n < 12; n++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2));
  const r = a * (1 - e * Math.cos(E));
  const O = ORBIT.node * DEG, w = ORBIT.peri * DEG, inc = ORBIT.i * DEG, u = w + nu;
  return [r * (Math.cos(O) * Math.cos(u) - Math.sin(O) * Math.sin(u) * Math.cos(inc)),
    r * (Math.sin(O) * Math.cos(u) + Math.cos(O) * Math.sin(u) * Math.cos(inc)), r];
}

// k: start, light (sunlight sets off), lap (one 248-year lap), since (1930 to today)
export function drawOrbit(ctx, w, h, t, k, alpha, now = 2026) {
  if (alpha <= 0.002) return;
  // Turn the picture so the long axis lies across the screen, perihelion to the right.
  const rot = -(ORBIT.node + ORBIT.peri) * DEG;
  const s = (w * 0.94) / (2 * ORBIT.a) * (1 + 0.04 * smooth(k.start, k.start + 14, t));
  const ox = w / 2 + ORBIT.a * ORBIT.e * s, oy = h * 0.62;   // the Sun is off-centre, towards perihelion
  const P = ([x, y]) => [ox + (x * Math.cos(rot) - y * Math.sin(rot)) * s, oy - (x * Math.sin(rot) + y * Math.cos(rot)) * s];
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(3,6,16,0.55)';
  ctx.fillRect(0, 0, w, h);
  const inA = smooth(k.start, k.start + 0.8, t);

  // Neptune's orbit, nearly a circle.
  ctx.save();
  ctx.globalAlpha = alpha * inA * 0.7;
  ctx.setLineDash([3, 5]);
  ctx.strokeStyle = 'rgba(111,155,255,0.75)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(ox, oy, 30.07 * s, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();

  // Pluto's orbit.
  const pts = [];
  for (let n = 0; n <= 360; n++) pts.push(P(plutoAt(ORBIT.tp + ORBIT.P * n / 360)));
  ctx.save();
  ctx.globalAlpha = alpha * inA;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); pts.forEach(([x, y], n) => (n ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
  ctx.restore();

  // The Sun.
  ctx.save();
  ctx.globalAlpha = alpha * inA;
  const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, 26);
  g.addColorStop(0, 'rgba(255,246,220,1)');
  g.addColorStop(0.18, 'rgba(255,214,140,0.95)');
  g.addColorStop(0.5, 'rgba(255,170,70,0.25)');
  g.addColorStop(1, 'rgba(255,150,50,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(ox, oy, 26, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Sunlight sets off and reaches Pluto.
  const pNow = plutoAt(now);
  const lt = smooth(k.light, k.light + 2.4, t);
  if (lt > 0 && lt < 1) {
    ctx.save();
    ctx.globalAlpha = alpha * (1 - smooth(0.85, 1, lt)) * 0.9;
    ctx.strokeStyle = 'rgba(255,214,140,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ox, oy, pNow[2] * s * lt, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  // The path from 1930 to today, in gold, and the rest of the lap, dashed.
  const sa = smooth(k.since, k.since + 2.2, t);
  const found = 1930.13;
  if (sa > 0) {
    const arc = [];
    const y1 = lerp(found, now, sa);
    for (let y = found; y <= y1; y += 0.5) arc.push(P(plutoAt(y)));
    arc.push(P(plutoAt(y1)));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = '#FFC861';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); arc.forEach(([x, y], n) => (n ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
    ctx.restore();
  }

  // Pluto: at today's place, or running one lap.
  const lap = easeInOut(smooth(k.lap, k.lap + 3.0, t));
  const year = now + ORBIT.P * lap;
  const [px, py] = P(plutoAt(year));
  const pA = smooth(k.start + 0.3, k.start + 1.0, t);
  if (lap > 0 && lap < 1) {
    ctx.save();
    ctx.globalAlpha = alpha * 0.8;
    ctx.strokeStyle = 'rgba(255,214,160,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let n = 0; n <= 40; n++) { const [x, y] = P(plutoAt(year - n * 0.6)); n ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  ctx.globalAlpha = alpha * pA;
  ctx.fillStyle = '#E9D3B4';
  ctx.shadowColor = 'rgba(255,220,170,0.9)';
  ctx.shadowBlur = 8;
  ctx.beginPath(); ctx.arc(px, py, 4.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Labels.
  // Labels point in towards the Sun, so they stay on screen.
  const side = (x) => (x > ox ? 'right' : 'left');
  const off = (x) => (x > ox ? -10 : 10);
  pill(ctx, 'Sun', ox, oy + 30, { alpha: alpha * inA * (1 - smooth(k.since - 0.3, k.since, t)), size: 11 });
  pill(ctx, 'Neptune’s orbit', ox - 30.07 * s + 6, oy, { anchor: 'left', alpha: alpha * inA * 0.85, size: 10.5 });
  const lapA = smooth(k.light, k.light + 0.5, t) * (1 - smooth(k.since - 0.4, k.since, t));
  pill(ctx, lap > 0 ? 'One lap · 248 years' : 'Pluto', px + off(px), py, { anchor: side(px), alpha: alpha * Math.max(pA * (1 - smooth(k.light, k.light + 0.4, t)), lapA * (lap > 0 ? 1 : 0)), gold: lap > 0, size: 11 });
  pill(ctx, 'Sunlight: about 5½ hours', px + off(px), py, { anchor: side(px), alpha: alpha * smooth(k.light + 2.0, k.light + 2.5, t) * (1 - smooth(k.lap - 0.3, k.lap, t)), gold: true, size: 11 });
  const fA = smooth(k.since + 0.2, k.since + 0.7, t);
  const [fx, fy] = P(plutoAt(found));
  pill(ctx, 'Found · 1930', fx + off(fx), fy - 12, { anchor: side(fx), alpha: alpha * fA, size: 11 });
  pill(ctx, 'One lap done · 2178', fx + off(fx), fy + 14, { anchor: side(fx), alpha: alpha * smooth(k.since + 2.4, k.since + 2.9, t), gold: true, size: 11 });
  pill(ctx, 'Today', px + off(px), py, { anchor: side(px), alpha: alpha * smooth(k.since + 2.0, k.since + 2.5, t), size: 11 });
  ctx.restore();
}
