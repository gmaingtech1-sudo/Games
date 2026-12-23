/* Procedural planet textures, painted into equirectangular canvases.
   Everything is generated from noise, except Earth's coastlines, which come
   from Natural Earth (public domain) via the world-atlas package. */

const DEG = Math.PI / 180;

/* ---------- noise ---------- */

let SEED = 1;
export function seed(s) { SEED = s | 0; }

function hash(i, j, k) {
  let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1274126177) + Math.imul(SEED, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const a = hash(xi, yi, zi), b = hash(xi + 1, yi, zi), c = hash(xi, yi + 1, zi), d = hash(xi + 1, yi + 1, zi);
  const e = hash(xi, yi, zi + 1), f = hash(xi + 1, yi, zi + 1), g = hash(xi, yi + 1, zi + 1), h = hash(xi + 1, yi + 1, zi + 1);
  const x1 = a + (b - a) * u, x2 = c + (d - c) * u, x3 = e + (f - e) * u, x4 = g + (h - g) * u;
  const y1 = x1 + (x2 - x1) * v, y2 = x3 + (x4 - x3) * v;
  return y1 + (y2 - y1) * w;
}

export function fbm(x, y, z, oct = 5, lac = 2.03, gain = 0.5) {
  let s = 0, a = 0.5, n = 0;
  for (let i = 0; i < oct; i++) {
    s += a * noise3(x, y, z);
    n += a;
    x *= lac; y *= lac; z *= lac;
    a *= gain;
  }
  return s / n;
}

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
const mixc = (c1, c2, t) => [mix(c1[0], c2[0], t), mix(c1[1], c2[1], t), mix(c1[2], c2[2], t)];
const hex = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];

/* Paint an equirectangular canvas. fn(lon, lat, x, y, z, px, py) returns
   [r, g, b] or [r, g, b, a] in 0..255, where (x, y, z) is the unit-sphere
   point, so noise has no seam at the date line or pinch at the poles. */
export function paint(w, h, fn) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(w, h);
  const d = img.data;
  for (let py = 0; py < h; py++) {
    const lat = 90 - (py + 0.5) / h * 180;
    const cl = Math.cos(lat * DEG), sl = Math.sin(lat * DEG);
    for (let px = 0; px < w; px++) {
      const lon = (px + 0.5) / w * 360 - 180;
      const x = cl * Math.cos(lon * DEG), z = -cl * Math.sin(lon * DEG), y = sl;
      const c = fn(lon, lat, x, y, z, px, py);
      const i = (py * w + px) * 4;
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = c.length > 3 ? c[3] : 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}

/* ---------- Earth ---------- */

// Rasterise Natural Earth land polygons into a mask (and a blurred copy that
// tells us how far inland or offshore a pixel is).
function landMasks(topo, feature, w, h) {
  const land = feature(topo, topo.objects.land);
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#fff';
  const P = (p) => [(p[0] + 180) / 360 * w, (90 - p[1]) / 180 * h];
  const polys = land.features.flatMap((f) => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates));
  ctx.beginPath();
  for (const poly of polys) {
    for (const ring of poly) {
      // Rings that run along the date line wrap around; unwrap them so
      // they don't streak across the whole map.
      let prev = null;
      ring.forEach((pt, i) => {
        let [x, y] = P(pt);
        if (prev && Math.abs(x - prev) > w / 2) x += x < prev ? w : -w;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        prev = x;
      });
      ctx.closePath();
    }
  }
  ctx.fill('evenodd');
  // Antarctica's ring reaches the edge of the map; make sure the pole is solid.
  ctx.fillRect(0, h * (1 - 12 / 180), w, h * 12 / 180);
  const sharp = ctx.getImageData(0, 0, w, h).data;
  const bc = document.createElement('canvas');
  bc.width = w;
  bc.height = h;
  const b = bc.getContext('2d');
  b.filter = `blur(${Math.round(w / 300)}px)`;
  b.drawImage(cv, 0, 0);
  const near = b.getImageData(0, 0, w, h).data;
  b.filter = `blur(${Math.round(w / 60)}px)`;
  b.clearRect(0, 0, w, h);
  b.drawImage(cv, 0, 0);
  const inland = b.getImageData(0, 0, w, h).data;
  return { sharp, near, inland };
}

export function earth(topo, feature, w = 2048) {
  const h = w / 2;
  seed(11);
  const m = landMasks(topo, feature, w, h);
  const at = (arr, px, py) => arr[(py * w + px) * 4] / 255;

  const oceanDeep = hex('#06204A'), oceanMid = hex('#0B3D7A'), oceanShallow = hex('#1C6E9C');
  const forest = hex('#24401C'), jungle = hex('#1B3A17'), grass = hex('#4F6328'), savanna = hex('#8A7A45');
  const desert = hex('#C7A46C'), sandLight = hex('#D9BE8A'), tundra = hex('#5E5A48'), rock = hex('#6E5E4A'), ice = hex('#EEF3F7');

  const day = paint(w, h, (lon, lat, x, y, z, px, py) => {
    const L = at(m.sharp, px, py);
    const near = at(m.near, px, py);
    const inland = at(m.inland, px, py);
    const n = fbm(x * 6, y * 6, z * 6, 6);
    const n2 = fbm(x * 22 + 5, y * 22, z * 22, 4);
    const al = Math.abs(lat);
    if (L < 0.5) {
      const depth = clamp(1 - near * 1.6);
      let c = mixc(oceanShallow, oceanMid, smooth(0, 0.5, depth));
      c = mixc(c, oceanDeep, smooth(0.4, 1, depth) * (0.7 + 0.3 * n));
      if (al > 68) c = mixc(c, ice, smooth(68, 78, al) * 0.9);
      return c;
    }
    // Land: deserts in the subtropics and dry continental interiors,
    // jungle near the equator, forests and tundra further out, ice at the poles.
    const subtrop = Math.exp(-Math.pow((al - 24) / 9, 2));
    const interior = smooth(0.55, 0.95, inland);
    const gobi = Math.exp(-Math.pow((lat - 43) / 6, 2)) * smooth(80, 95, lon) * (1 - smooth(115, 125, lon));
    let dry = clamp(subtrop * (0.55 + 0.6 * interior) + gobi * 0.8 + (n - 0.5) * 0.9);
    // the wet tropics stay green even far inland
    if (al < 10) dry *= 0.35;
    let c;
    if (al < 18) c = mixc(jungle, savanna, smooth(8, 18, al) * 0.6);
    else if (al < 50) c = mixc(grass, forest, smooth(35, 50, al));
    else c = mixc(forest, tundra, smooth(52, 66, al));
    c = mixc(c, mixc(desert, sandLight, n2), smooth(0.45, 0.75, dry));
    c = mixc(c, rock, clamp((n2 - 0.6) * 1.5) * 0.5);
    const greenland = lat > 59 && lon > -74 && lon < -12;
    const iceAmt = Math.max(smooth(64, 74, al), lat < -60 ? 1 : 0, greenland ? smooth(0.3, 0.7, inland + 0.2) : 0);
    c = mixc(c, ice, iceAmt);
    // a little shading variation
    const k = 0.85 + 0.3 * n2;
    return [c[0] * k, c[1] * k, c[2] * k];
  });

  const spec = paint(w / 2, h / 2, (lon, lat, x, y, z, px, py) => {
    const v = at(m.sharp, px * 2, py * 2) < 0.5 ? 255 : 0;
    return [v, v, v];
  });

  // City lights: clustered on land, densest near coasts and in the mid-latitudes.
  seed(23);
  const night = paint(w, h, (lon, lat, x, y, z, px, py) => {
    const L = at(m.sharp, px, py);
    if (L < 0.5) return [0, 0, 0];
    const al = Math.abs(lat);
    const near = at(m.near, px, py);
    const inland = at(m.inland, px, py);
    const habitable = smooth(62, 52, al) * (lat < -50 ? 0 : 1);
    const subtrop = Math.exp(-Math.pow((al - 24) / 9, 2)) * smooth(0.6, 0.95, inland);
    const region = fbm(x * 4 + 9, y * 4, z * 4, 3);
    const cluster = fbm(x * 40, y * 40 + 3, z * 40, 3);
    const dots = noise3(x * 260, y * 260, z * 260);
    let v = habitable * (1 - subtrop * 0.9) * smooth(0.45, 0.7, region + (1 - near) * 0.25);
    v *= smooth(0.52, 0.8, cluster) * 0.7 + smooth(0.8, 0.95, dots) * 0.6;
    v = clamp(v * 1.6);
    return [255 * v, 190 * v, 110 * v];
  });

  seed(37);
  const clouds = paint(w, h, (lon, lat, x, y, z) => {
    // warp the coordinates so the clouds swirl
    const wx = fbm(x * 2 + 1, y * 2, z * 2, 3) - 0.5;
    const wz = fbm(x * 2, y * 2 + 7, z * 2, 3) - 0.5;
    const n = fbm(x * 4 + wx * 2.2, y * 4 * 1.6, z * 4 + wz * 2.2, 6);
    const al = Math.abs(lat);
    const bands = 0.55 + 0.25 * Math.exp(-Math.pow(al / 8, 2)) + 0.25 * Math.exp(-Math.pow((al - 55) / 12, 2)) - 0.2 * Math.exp(-Math.pow((al - 24) / 8, 2));
    const v = smooth(0.62 - bands * 0.22, 0.8 - bands * 0.12, n);
    return [255, 255, 255, 255 * v];
  });
  return { day, spec, night, clouds };
}

/* ---------- Moon, Mercury ---------- */

export function rocky(opts = {}) {
  const { w = 1024, base = '#8E8B86', dark = '#4D4B49', light = '#BDB9B2', maria = 0.5, craters = 260, s = 5, cap = null, capLat = 66 } = opts;
  seed(s);
  const cB = hex(base), cD = hex(dark), cL = hex(light);
  const cr = [];
  for (let i = 0; i < craters; i++) {
    const u = Math.random(), v = Math.random();
    const lat = Math.asin(2 * v - 1);
    const lon = u * 2 * Math.PI - Math.PI;
    const r = 0.012 + Math.pow(Math.random(), 4) * 0.12;
    cr.push([Math.cos(lat) * Math.cos(lon), Math.sin(lat), -Math.cos(lat) * Math.sin(lon), r]);
  }
  return paint(w, w / 2, (lon, lat, x, y, z) => {
    const n = fbm(x * 5, y * 5, z * 5, 6);
    const fine = fbm(x * 40, y * 40, z * 40, 3);
    const mare = smooth(0.52, 0.6, fbm(x * 1.6 + 3, y * 1.6, z * 1.6, 4) + (x > 0.2 ? 0.06 : -0.06)) * maria;
    let c = mixc(cB, cD, mare * 0.85);
    c = mixc(c, cL, clamp((n - 0.5) * 1.2 + 0.2) * 0.5);
    // an optional dark polar cap, like Charon's red north pole
    if (cap) c = mixc(c, hex(cap), smooth(capLat - 5, capLat + 5, lat + (n - 0.5) * 16) * 0.85);
    let shade = 0.82 + 0.3 * fine;
    for (const k of cr) {
      const d = Math.hypot(x - k[0], y - k[1], z - k[2]) / k[3];
      if (d < 1.25) {
        if (d < 0.85) shade *= 0.84 + 0.1 * d;
        else if (d < 1.1) shade *= 1.18;
      }
    }
    return [c[0] * shade, c[1] * shade, c[2] * shade];
  });
}

/* ---------- Mars, Venus ---------- */

export function mars(w = 1024) {
  seed(41);
  const rust = hex('#B5562F'), darkr = hex('#5E3020'), bright = hex('#D6875A'), cap = hex('#F2EEE8');
  return paint(w, w / 2, (lon, lat, x, y, z) => {
    const n = fbm(x * 3, y * 3, z * 3, 6);
    const f = fbm(x * 18, y * 18, z * 18, 3);
    let c = mixc(rust, darkr, smooth(0.5, 0.65, n) * 0.85);
    c = mixc(c, bright, smooth(0.45, 0.25, n) * 0.6);
    const k = 0.85 + 0.3 * f;
    c = [c[0] * k, c[1] * k, c[2] * k];
    return mixc(c, cap, smooth(76, 84, Math.abs(lat) + (n - 0.5) * 8));
  });
}

export function venus(w = 1024) {
  seed(43);
  const a = hex('#E8CF95'), b = hex('#C9A665'), c2 = hex('#F3E3BC');
  return paint(w, w / 2, (lon, lat, x, y, z) => {
    const wv = fbm(x * 2, y * 2, z * 2, 3);
    const n = fbm(x * 3 + wv, y * 7, z * 3 + wv, 5);
    let c = mixc(a, b, smooth(0.35, 0.7, n));
    c = mixc(c, c2, smooth(0.6, 0.8, fbm(x * 6, y * 10, z * 6, 3)) * 0.5);
    return c;
  });
}

/* ---------- Pluto ---------- */

// Pale nitrogen and methane ice, a broken dark red-brown belt along the
// equator, and the bright heart (Tombaugh Regio) centred on longitude 180,
// the side that always faces away from Charon. Its smooth western lobe is
// Sputnik Planitia, a plain of frozen nitrogen about 1,000 km across.
export function pluto(w = 2048) {
  seed(61);
  const pale = hex('#C6AA88'), tan = hex('#A27A57'), polar = hex('#BCAF98');
  const dark = hex('#4A2619'), red = hex('#83452A'), ice = hex('#F6F2EA'), plain = hex('#EFEEEA');
  const tilt = 0.3, ct = Math.cos(tilt), st = Math.sin(tilt);
  return paint(w, w / 2, (lon, lat, x, y, z) => {
    const n = fbm(x * 4, y * 4, z * 4, 6);
    const f = fbm(x * 26, y * 26, z * 26, 3);
    // The heart: a heart curve in degrees from its middle, turned a little, with ragged edges.
    const dl = ((lon - 180 + 540) % 360) - 180;
    const u0 = dl / 37, v0 = (lat - 14) / 31;
    const u = u0 * ct - v0 * st, v = u0 * st + v0 * ct;
    const H = Math.pow(u * u + v * v - 1, 3) - u * u * v * v * v;
    const heart = smooth(0.1, -0.12, H + (fbm(x * 7 + 7, y * 7, z * 7, 4) - 0.5) * 0.5);
    const west = smooth(0.15, -0.25, u0) * heart;          // Sputnik Planitia
    // The dark belt: patchy, strongest west of the heart (Cthulhu Macula).
    const band = smooth(27, 9, Math.abs(lat + 6 + (n - 0.5) * 26));
    const patch = smooth(0.4, 0.52, fbm(x * 2.6 + 3, y * 2.6, z * 2.6, 5) + 0.12 * smooth(150, 40, Math.abs(dl + 95)));
    const belt = band * patch * (1 - smooth(0.3, -0.6, H));
    let c = mixc(pale, tan, smooth(0.42, 0.68, n) * 0.75);
    c = mixc(c, polar, smooth(45, 70, lat) * 0.6);
    c = mixc(c, mixc(dark, red, smooth(0.35, 0.7, f)), belt * 0.92);
    c = mixc(c, ice, heart * 0.95);
    // Sputnik's ice is broken into slowly churning cells, outlined by faint troughs.
    const cells = smooth(0.035, 0.0, Math.abs(fbm(x * 22 + 1, y * 22, z * 22, 2) - 0.5));
    c = mixc(c, plain, west * 0.5);
    let k = 0.86 + 0.26 * f;
    k = k + (0.98 - cells * 0.1 - k) * west;
    return [c[0] * k, c[1] * k, c[2] * k];
  });
}

/* ---------- Gas and ice giants ---------- */

function bandColor(palette, t) {
  const n = palette.length - 1;
  const i = Math.max(0, Math.min(n - 1, Math.floor(t * n)));
  return mixc(palette[i], palette[i + 1], t * n - i);
}

export function jupiter(w = 2048) {
  seed(53);
  const h = w / 2;
  // Zones and belts from south pole to north pole (rough, but in the right places).
  const bands = [
    [-90, '#8A7E70'], [-60, '#9C8B74'], [-45, '#C9B694'], [-36, '#A98D6C'], [-28, '#E4D6BC'], [-20, '#B88B63'],
    [-12, '#9C6B4B'], [-6, '#EADFC9'], [0, '#F1E8D6'], [6, '#E8DAC0'], [10, '#A8704E'], [17, '#8E5E43'],
    [21, '#E9DDC5'], [28, '#C29A74'], [34, '#DCCBAE'], [42, '#B09576'], [55, '#A3907A'], [90, '#857B70'],
  ].map(([l, c]) => [l, hex(c)]);
  const bandAt = (lat) => {
    for (let i = 0; i < bands.length - 1; i++) {
      if (lat <= bands[i + 1][0]) return mixc(bands[i][1], bands[i + 1][1], smooth(0, 1, (lat - bands[i][0]) / (bands[i + 1][0] - bands[i][0])));
    }
    return bands[bands.length - 1][1];
  };
  // Great Red Spot: about 15,700 km by 12,400 km, at 22°S.
  const grsLon = 40, grsLat = -22.3, grsA = 6.8, grsB = 5.0;
  return paint(w, h, (lon, lat, x, y, z) => {
    const turb = fbm(x * 5, y * 18, z * 5, 5) - 0.5;
    const curl = fbm(x * 14 + 3, y * 40, z * 14, 4) - 0.5;
    let la = lat + turb * 3.2 + curl * 1.1;
    // spot
    let dl = lon - grsLon;
    if (dl > 180) dl -= 360;
    if (dl < -180) dl += 360;
    const ex = dl / grsA, ey = (lat - grsLat) / grsB;
    const d = Math.hypot(ex, ey);
    if (d < 2.2) {
      // swirl the bands around the spot
      const ang = Math.atan2(ey, ex) + (1 - smooth(0, 2.2, d)) * 2.4;
      la = grsLat + Math.sin(ang) * d * grsB + turb * 1.5 * smooth(0.6, 2.2, d);
    }
    let c = bandAt(la);
    const fine = fbm(x * 30, y * 90, z * 30, 3);
    c = mixc(c, [250, 245, 235], smooth(0.62, 0.8, fine) * 0.25);
    if (d < 1.25) {
      const core = smooth(1.06, 0.8, d);
      const swirl = 0.5 + 0.5 * Math.sin(d * 9 + Math.atan2(ey, ex) + turb * 9 + curl * 6);
      const red = mixc(hex('#B65B3A'), hex('#D39068'), swirl * 0.45 + fine * 0.35 + (1 - d) * 0.15);
      c = mixc(c, red, core);
      c = mixc(c, hex('#F0E2CB'), smooth(1.02, 1.12, d) * (1 - smooth(1.14, 1.3, d)) * 0.55);
    }
    return c;
  });
}

export function saturn(w = 2048) {
  seed(61);
  const pal = ['#BFA779', '#D9C493', '#E7D7AE', '#D2B985', '#E3D2A6', '#C8AE7C', '#DCC89A'].map(hex);
  const hexColor = hex('#A3AAA0');
  return paint(w, w / 2, (lon, lat, x, y, z) => {
    const turb = fbm(x * 4, y * 22, z * 4, 4) - 0.5;
    const la = lat + turb * 1.6;
    const t = 0.5 + 0.5 * Math.sin(la * 0.33 + Math.sin(la * 0.11) * 2.0);
    let c = bandColor(pal, t);
    const fine = fbm(x * 20, y * 120, z * 20, 3);
    c = mixc(c, [244, 232, 205], smooth(0.6, 0.85, fine) * 0.18);
    // The north polar hexagon, about 78°N.
    const colat = 90 - lat;
    const seg = (((lon % 60) + 60) % 60) - 30;
    const edge = 12.5 * Math.cos(30 * DEG) / Math.cos(seg * DEG);
    if (lat > 60) {
      c = mixc(c, hexColor, smooth(edge + 0.8, edge - 0.6, colat) * 0.38);
      c = mixc(c, hex('#857F6C'), smooth(edge + 1.4, edge + 0.5, colat) * smooth(edge - 0.6, edge + 0.4, colat) * 0.55);
      c = mixc(c, hex('#5A5E58'), smooth(1.6, 0.4, colat) * 0.8);
    }
    if (lat < -80) c = mixc(c, hex('#A89870'), smooth(-80, -88, lat));
    return c;
  });
}

// Radial profile of Saturn's main rings, from 74,500 km to 140,600 km.
export const SATURN_RINGS = { inner: 74.5, outer: 140.6 };
export function saturnRings(w = 2048) {
  seed(67);
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = 4;
  const ctx = cv.getContext('2d');
  const img = ctx.createImageData(w, 4);
  const { inner, outer } = SATURN_RINGS;
  for (let i = 0; i < w; i++) {
    const r = inner + (i + 0.5) / w * (outer - inner); // thousands of km
    const n = noise3(r * 9, 0.5, 0.5) * 0.6 + noise3(r * 40, 3.5, 0.5) * 0.4;
    let a = 0;
    let c = hex('#CDB894');
    if (r < 92.0) { a = 0.12 + 0.18 * smooth(74.6, 92, r) + 0.08 * n; c = hex('#8F826F'); }
    else if (r < 117.58) { a = 0.78 + 0.18 * n * smooth(92, 96, r); c = mixc(hex('#E0CDA5'), hex('#F2E4C2'), n); }
    else if (r < 122.17) { a = 0.04 + 0.05 * n; c = hex('#7F7568'); }
    else if (r < 136.78) { a = 0.55 + 0.2 * n; c = hex('#D3C09C'); if (Math.abs(r - 133.59) < 0.25) a = 0.03; }
    else if (Math.abs(r - 140.18) < 0.35) { a = 0.45; c = hex('#D8CCB4'); }
    for (let j = 0; j < 4; j++) {
      const k = (j * w + i) * 4;
      img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2]; img.data[k + 3] = 255 * clamp(a);
    }
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}

export function iceGiant(kind, w = 1024) {
  seed(kind === 'uranus' ? 71 : 73);
  const pal = kind === 'uranus'
    ? ['#9FD6DD', '#AEE1E6', '#B9E6EA', '#A7DCE2'].map(hex)
    : ['#2E50C8', '#3A62D6', '#4A74E0', '#3558CF', '#2B47B5'].map(hex);
  return paint(w, w / 2, (lon, lat, x, y, z) => {
    const turb = fbm(x * 3, y * 14, z * 3, 4) - 0.5;
    const t = 0.5 + 0.5 * Math.sin((lat + turb * 4) * 0.12);
    let c = bandColor(pal, t);
    if (kind === 'neptune') {
      const d = Math.hypot((lon - 30) / 12, (lat + 20) / 7);
      c = mixc(c, hex('#1A2C78'), smooth(1, 0.4, d) * 0.8);
      c = mixc(c, hex('#E8F0FF'), smooth(0.7, 0.85, fbm(x * 9 + 2, y * 30, z * 9, 3)) * 0.35);
    }
    return c;
  });
}

/* ---------- The Sun ---------- */

export function sun(w = 1024) {
  seed(83);
  return paint(w, w / 2, (lon, lat, x, y, z) => {
    const g = fbm(x * 60, y * 60, z * 60, 3);
    const big = fbm(x * 6, y * 6, z * 6, 4);
    const v = 0.72 + 0.28 * g + 0.12 * (big - 0.5);
    const spot = smooth(0.8, 0.85, fbm(x * 14 + 5, y * 14, z * 14, 4)) * smooth(30, 10, Math.abs(Math.abs(lat) - 18) + 6);
    const k = v * (1 - spot * 0.55);
    return [255 * clamp(k * 1.05), 255 * clamp(k * 0.7), 255 * clamp(k * 0.3)];
  });
}

/* ---------- Sky ---------- */

// A faint Milky Way band for the background sphere.
export function milkyWay(w = 2048) {
  seed(97);
  return paint(w, w / 2, (lon, lat, x, y, z) => {
    const band = Math.exp(-Math.pow(lat / 11, 2));
    const core = Math.exp(-Math.pow((lon - 0) / 40, 2)) * Math.exp(-Math.pow(lat / 7, 2));
    const n = fbm(x * 5, y * 5, z * 5, 6);
    const dust = smooth(0.55, 0.7, fbm(x * 9 + 4, y * 9, z * 9, 5)) * Math.exp(-Math.pow(lat / 4, 2));
    let v = (band * (0.35 + 0.65 * n) + core * 0.9) * (1 - dust * 0.85);
    v = clamp(v * 0.32);
    const glow = 0.03 * fbm(x * 2, y * 2, z * 2, 3);
    return [255 * (v * 0.95 + glow * 0.6), 255 * (v * 0.88 + glow * 0.5), 255 * (v * 0.8 + glow)];
  });
}

export function radialGlow(size = 256, stops = [[0, 'rgba(255,255,255,1)'], [1, 'rgba(255,255,255,0)']]) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [o, c] of stops) g.addColorStop(o, c);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return cv;
}
