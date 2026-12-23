/* Flat drawings for the Olympus Mons video, painted on a canvas over the
   star field: a side view of the volcano beside Everest, and its footprint
   laid over Italy. Sizes are in km and drawn to scale; the side view starts
   with heights stretched (as every mountain diagram does) and then shows
   the real shape.

   Figures: Olympus Mons about 22 km high (21.9 km above Mars's mean surface
   level, from the Mars Orbiter Laser Altimeter) and about 600 km across,
   covering about 300,000 km². Summit caldera about 80 km long and up to
   3.2 km deep; the cliff around its edge up to 8 km high. Everest 8.849 km.
   Mars's radius 3,389.5 km. Italy 301,340 km². */

const MARS_R = 3389.5;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const lerp = (a, b, f) => a + (b - a) * f;
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeBack = (u) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2); };
const easeOut = (u) => 1 - Math.pow(1 - u, 3);   // no overshoot: heights never pass their real value

// Height of Olympus Mons (km) at a distance x (km) from its centre.
export function olympusHeight(x) {
  const a = Math.abs(x);
  if (a >= 300) return 0;
  if (a > 284) return 6.2 * smooth(300, 284, a);           // the cliff round the edge
  if (a > 40) return 6.2 + 15.8 * (1 - Math.pow((a - 40) / 244, 1.45));
  return 22 - 3 * smooth(40, 33, a);                         // the summit caldera, 3 km deep
}

// Everest, roughly: 8.85 km at the top, with a shoulder (Lhotse) to one side.
function everestHeight(x) {
  const a = Math.abs(x);
  if (a >= 16) return 0;
  const u = 1 - a / 16;
  let h = 8.849 * Math.pow(u, 1.35);
  h += 0.32 * Math.sin(a * 1.9) * u * (1 - u) * 4 * (a > 0.6 ? 1 : a / 0.6);
  if (x > 2 && x < 7) h += 0.55 * Math.sin(((x - 2) / 5) * Math.PI) * u;
  return Math.max(0, Math.min(8.849, h));
}

export function pill(ctx, text, x, y, { gold = false, alpha = 1, anchor = 'center', size = 12.5 } = {}) {
  if (alpha <= 0.002) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `700 ${size}px Inter, sans-serif`;
  const w = ctx.measureText(text).width + 18, h = size + 11;
  const x0 = anchor === 'left' ? x : anchor === 'right' ? x - w : x - w / 2;
  ctx.beginPath();
  ctx.roundRect(x0, y - h / 2, w, h, h / 2);
  ctx.fillStyle = 'rgba(8,12,30,0.72)';
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = gold ? 'rgba(255,200,97,0.6)' : 'rgba(255,255,255,0.22)';
  ctx.stroke();
  ctx.fillStyle = gold ? '#FFC861' : '#fff';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x0 + 9, y + 0.5);
  ctx.restore();
}

function plane(ctx, x, y, s) {
  // A small airliner seen from the side, flying right.
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#e9eef7';
  ctx.beginPath();
  ctx.moveTo(-14, -1.2); ctx.lineTo(10, -1.6); ctx.quadraticCurveTo(15, -1.2, 15.5, 0.2);
  ctx.quadraticCurveTo(15, 1.6, 10, 1.6); ctx.lineTo(-13, 1.4); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-11, -1); ctx.lineTo(-15, -7); ctx.lineTo(-12.5, -7); ctx.lineTo(-7, -1); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-1, 0.6); ctx.lineTo(-6, 4.6); ctx.lineTo(-3.5, 4.6); ctx.lineTo(4, 0.6); ctx.fill();
  ctx.restore();
}

/* The side view. Timing (seconds of the video) comes from `k`, so the
   drawing follows the narration: everest, plane, zoom, rise, width, flat. */
export function drawProfile(ctx, w, h, t, k, alpha) {
  if (alpha <= 0.002) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  const zoomOut = smooth(k.zoom, k.zoom + 1.6, t);
  const rise = smooth(k.rise, k.rise + 2.3, t);
  const flat = smooth(k.flat, k.flat + 2.6, t);
  const sxA = 6, sxB = 0.44, sxC = 0.5;
  const sx = flat > 0 ? lerp(sxB, sxC, flat) : Math.exp(lerp(Math.log(sxA), Math.log(sxB), zoomOut));
  const sy = Math.exp(lerp(Math.log(15), Math.log(sxC), flat));
  const cx = lerp(lerp(-345, -60, zoomOut), 0, flat);
  const gy = lerp(h * 0.915, h * 0.58, flat);
  const X = (x) => w / 2 + (x - cx) * sx;
  // Mars curves away under the volcano: at 300 km out its surface has dropped about 13 km.
  const curve = (x) => flat * (x * x) / (2 * MARS_R);
  const Y = (hk, x = 0) => gy - (hk - curve(x)) * sy;
  const earthA = 1 - smooth(k.flat - 0.2, k.flat + 1.0, t);

  // A soft dark backdrop so the drawing reads over the stars.
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, 'rgba(3,5,14,0.0)');
  bg.addColorStop(0.5, 'rgba(3,5,14,0.35)');
  bg.addColorStop(1, 'rgba(3,5,14,0.55)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Height scale on the left.
  const axA = earthA * smooth(k.everest - 0.3, k.everest + 0.5, t);
  if (axA > 0) {
    ctx.save();
    ctx.globalAlpha = alpha * axA * 0.85;
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '600 9.5px Inter, sans-serif';
    ctx.lineWidth = 1;
    for (let km = 5; km <= 20; km += 5) {
      const y = Y(km);
      ctx.beginPath(); ctx.setLineDash([2, 4]); ctx.moveTo(10, y); ctx.lineTo(w - 10, y); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillText(`${km} km`, 12, y - 4);
    }
    ctx.restore();
  }

  // Ground.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let x = -1200; x <= 1200; x += 10) { const px = X(x), py = Y(0, x); x === -1200 ? ctx.moveTo(px, py) : ctx.lineTo(px, py); }
  ctx.stroke();

  // Olympus Mons.
  if (rise > 0) {
    const hs = easeOut(rise);
    const path = new Path2D();
    path.moveTo(X(-300), Y(0, -300));
    for (let x = -300; x <= 300; x += 1) path.lineTo(X(x), Y(olympusHeight(x) * hs, x));
    path.lineTo(X(300), Y(0, 300));
    path.closePath();
    const g = ctx.createLinearGradient(0, Y(22), 0, Y(0));
    g.addColorStop(0, '#e59a62');
    g.addColorStop(0.45, '#b8572f');
    g.addColorStop(1, '#5d2616');
    ctx.fillStyle = g;
    ctx.fill(path);
    ctx.strokeStyle = 'rgba(255,214,170,0.85)';
    ctx.lineWidth = 1.1;
    ctx.stroke(path);
  }

  // Everest.
  const evA = earthA * smooth(k.everest, k.everest + 1.1, t);
  if (evA > 0) {
    ctx.save();
    ctx.globalAlpha = alpha * Math.min(1, evA * 2);
    const ex = -345, eh = easeOut(evA);
    const path = new Path2D();
    path.moveTo(X(ex - 16), Y(0));
    for (let x = -16; x <= 16; x += 0.25) path.lineTo(X(ex + x), Y(everestHeight(x) * eh));
    path.lineTo(X(ex + 16), Y(0));
    path.closePath();
    const g = ctx.createLinearGradient(0, Y(8.85), 0, Y(0));
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.3, '#c9d7ea');
    g.addColorStop(1, '#3b4a63');
    ctx.fillStyle = g;
    ctx.fill(path);
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 1;
    ctx.stroke(path);
    ctx.restore();
    const tagA = 1 - smooth(k.width - 0.2, k.width + 0.4, t);   // name tags make way for the width
    pill(ctx, 'Everest · 8.8 km', Math.max(70, X(ex)), Y(8.85) - 18, { alpha: alpha * earthA * tagA * smooth(k.everest + 0.6, k.everest + 1.1, t) });
  }

  // Airliners at about 11 km.
  const plA = earthA * smooth(k.plane, k.plane + 0.6, t);
  if (plA > 0) {
    ctx.save();
    ctx.globalAlpha = alpha * plA;
    ctx.strokeStyle = 'rgba(127,214,255,0.75)';
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(0, Y(11)); ctx.lineTo(w, Y(11)); ctx.stroke();
    ctx.setLineDash([]);
    const px = lerp(-30, w * 0.58, smooth(k.plane, k.plane + 4.5, t)) + (t - k.plane) * 2;
    plane(ctx, px, Y(11) - 1, 0.9);
    ctx.restore();
    pill(ctx, 'Airliners · about 11 km', w - 14, Y(11) - 18, { anchor: 'right', alpha: alpha * plA * (1 - smooth(k.width - 0.2, k.width + 0.4, t)) });
  }

  // Olympus Mons's height, then its width.
  const top = Y(22);
  pill(ctx, 'Olympus Mons · 22 km', w / 2 + 20, top - 20, { gold: true, alpha: alpha * smooth(k.rise + 1.6, k.rise + 2.2, t) * (1 - flat) });
  const wA = smooth(k.width, k.width + 0.6, t);
  if (wA > 0) {
    // Inside the volcano while heights are stretched, then under its real shape.
    const y = lerp(Y(2.2), Y(0, 300) + 26, flat);
    const x0 = X(-300), x1 = X(300);
    ctx.save();
    ctx.globalAlpha = alpha * wA;
    ctx.strokeStyle = '#FFC861';
    ctx.fillStyle = '#FFC861';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
    for (const [x, d] of [[x0, 1], [x1, -1]]) {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 7 * d, y - 4); ctx.lineTo(x + 7 * d, y + 4); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(x, y - 7); ctx.lineTo(x, y + 7); ctx.stroke();
    }
    ctx.restore();
    pill(ctx, 'About 600 km across', w / 2, flat > 0.5 ? y + 22 : y - 22, { gold: true, alpha: alpha * wA });
  }
  const fA = smooth(k.flat + 2.4, k.flat + 3.0, t);
  pill(ctx, 'Its real shape', w / 2, Y(22) - 44, { gold: true, alpha: alpha * fA, size: 14 });
  if (fA > 0) {
    ctx.save();
    ctx.globalAlpha = alpha * fA * 0.85;
    ctx.fillStyle = '#fff';
    ctx.font = '500 11px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('22 km high, 600 km wide: 27 times wider than tall', w / 2, Y(22) - 20);
    ctx.restore();
  }
  ctx.restore();
}

/* Italy, with Olympus Mons's footprint laid over it at the same scale. */
export function makeMap(topo, feature) {
  const lon0 = 12.5, lat0 = 41.9;
  const kx = 111.32 * Math.cos(lat0 * Math.PI / 180), ky = 110.57;
  const proj = ([lon, lat]) => [(lon - lon0) * kx, -(lat - lat0) * ky];   // km, y down
  const countries = feature(topo, topo.objects.countries).features;
  const shapes = [];
  for (const f of countries) {
    const g = f.geometry;
    if (!g) continue;
    const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
    const rings = [];
    for (const poly of polys) for (const ring of poly) {
      if (!ring.some(([lon, lat]) => lon > -5 && lon < 32 && lat > 30 && lat < 52)) continue;
      rings.push(ring.map(proj));
    }
    if (rings.length) shapes.push({ id: f.id, italy: f.id === '380', rings });
  }
  return { shapes };
}

export function drawMap(ctx, w, h, t, k, map, alpha) {
  if (alpha <= 0.002 || !map) return;
  const s = 0.33 * (1 + 0.04 * smooth(k.start, k.start + 4.5, t));   // px per km, with a slow push in
  const ox = w / 2 + 6, oy = h * 0.6;
  const X = (x) => ox + x * s, Y = (y) => oy + y * s;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#060b1c';
  ctx.fillRect(0, 0, w, h);
  const draw = (shape) => {
    const p = new Path2D();
    for (const ring of shape.rings) {
      ring.forEach(([x, y], i) => (i ? p.lineTo(X(x), Y(y)) : p.moveTo(X(x), Y(y))));
      p.closePath();
    }
    return p;
  };
  for (const sh of map.shapes) {
    if (sh.italy) continue;
    const p = draw(sh);
    ctx.fillStyle = '#121a33';
    ctx.fill(p);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 0.6;
    ctx.stroke(p);
  }
  const itA = smooth(k.start + 0.2, k.start + 0.8, t);
  for (const sh of map.shapes) {
    if (!sh.italy) continue;
    const p = draw(sh);
    ctx.fillStyle = `rgba(68,118,190,${0.35 + 0.35 * itA})`;
    ctx.fill(p);
    ctx.strokeStyle = `rgba(255,255,255,${0.35 + 0.6 * itA})`;
    ctx.lineWidth = 1.1;
    ctx.stroke(p);
  }
  // The volcano's footprint: a disc of 300,000 km², about 618 km across.
  const dA = smooth(k.disc, k.disc + 0.7, t);
  if (dA > 0) {
    const r = Math.sqrt(300000 / Math.PI) * s * easeBack(dA);
    const cx = X(25), cy = Y(10);
    ctx.save();
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, 'rgba(229,154,98,0.78)');
    g.addColorStop(0.85, 'rgba(184,87,47,0.62)');
    g.addColorStop(1, 'rgba(120,50,26,0.7)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#FFC861';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // the summit caldera, about 80 km long
    ctx.strokeStyle = 'rgba(70,25,12,0.8)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(cx, cy, 40 * s * easeBack(dA), 30 * s * easeBack(dA), 0.3, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  const lA = smooth(k.disc + 0.5, k.disc + 1.0, t);
  // Legends at the top, clear of the phone's buttons at the bottom.
  pill(ctx, 'Italy · 301,000 km²', w / 2, h * 0.3, { alpha: alpha * itA });
  pill(ctx, 'Olympus Mons · about 300,000 km²', w / 2, h * 0.3 + 28, { gold: true, alpha: alpha * lA });
  // scale bar
  ctx.save();
  ctx.globalAlpha = alpha * itA * 0.85;
  ctx.strokeStyle = '#fff';
  ctx.fillStyle = '#fff';
  ctx.lineWidth = 1.2;
  const bx = 16, by = Y(420), bl = 200 * s;
  ctx.beginPath(); ctx.moveTo(bx, by - 4); ctx.lineTo(bx, by); ctx.lineTo(bx + bl, by); ctx.lineTo(bx + bl, by - 4); ctx.stroke();
  ctx.font = '600 9.5px Inter, sans-serif';
  ctx.fillText('200 km', bx, by - 7);
  ctx.restore();
  ctx.restore();
}
