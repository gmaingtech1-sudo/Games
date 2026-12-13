// Small shared helpers: maths, easing, keyframes, seeded randomness and canvas-made textures.
import * as THREE from 'three';

export const PI = Math.PI;
export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const smooth = (t, a, b) => { const x = seg(t, a, b); return x * x * (3 - 2 * x); };
// 0 -> 1 -> 0 bump between a and b
export const bump = (t, a, b) => { const x = seg(t, a, b); return Math.sin(x * PI); };
// rises over [a, a+r], holds, falls over [b-r, b]
export const window_ = (t, a, b, r = 0.3) => Math.min(smooth(t, a, a + r), 1 - smooth(t, b - r, b));
export const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export const ease = {
  linear: (x) => x,
  in: (x) => x * x * x,
  out: (x) => 1 - Math.pow(1 - x, 3),
  inOut: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  sine: (x) => -(Math.cos(PI * x) - 1) / 2,
  outBack: (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
};

// Interpolate keyframes [[t, value], ...]; values are numbers or arrays of numbers.
export function keys(t, ks, e = ease.sine) {
  if (t <= ks[0][0]) return ks[0][1];
  const last = ks[ks.length - 1];
  if (t >= last[0]) return last[1];
  let i = 0;
  while (i < ks.length - 1 && t > ks[i + 1][0]) i++;
  const [t0, a] = ks[i];
  const [t1, b] = ks[i + 1];
  const u = e((t - t0) / (t1 - t0));
  if (typeof a === 'number') return lerp(a, b, u);
  return a.map((x, j) => lerp(x, b[j], u));
}

export function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// cheap value noise for terrain and wobble
export function noise2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const h = (a, b) => hash(a * 57 + b * 131);
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return lerp(lerp(h(xi, yi), h(xi + 1, yi), u), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v);
}
export function fbm(x, y, oct = 4) {
  let a = 0, f = 1, amp = 0.5;
  for (let i = 0; i < oct; i++) { a += amp * noise2(x * f, y * f); f *= 2; amp *= 0.5; }
  return a;
}

export const col = (c) => new THREE.Color(c);

// ---------------------------------------------------------------- canvas textures

export function canvasTex(w, h, draw, { repeat = null, srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const tex = new THREE.CanvasTexture(c);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(repeat[0], repeat[1]); }
  tex.anisotropy = 4;
  return tex;
}

const cache = new Map();
// Textures shared within a scene are rebuilt per scene (the director disposes them on cut).
export function radialTex(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)', size = 128) {
  const key = 'radial' + inner + outer + size;
  if (cache.has(key)) return cache.get(key);
  const tex = canvasTex(size, size, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, inner);
    gr.addColorStop(0.25, inner.replace(/[\d.]+\)$/, '0.55)'));
    gr.addColorStop(1, outer);
    g.fillStyle = gr;
    g.fillRect(0, 0, w, w);
  });
  cache.set(key, tex);
  return tex;
}

export function speckle(g, w, h, n, colors, r0 = 0.5, r1 = 2, seed = 3) {
  const R = rng(seed);
  for (let i = 0; i < n; i++) {
    g.fillStyle = colors[Math.floor(R() * colors.length)];
    g.globalAlpha = 0.15 + R() * 0.35;
    const r = r0 + R() * (r1 - r0);
    g.beginPath();
    g.arc(R() * w, R() * h, r, 0, TAU);
    g.fill();
  }
  g.globalAlpha = 1;
}

// stone blocks: base colour, mortar colour
export function stoneTex(base = '#7d7468', mortar = '#4a443d', { rows = 8, cols = 4, seed = 2, repeat = [2, 2], moss = 0 } = {}) {
  return canvasTex(256, 256, (g, w, h) => {
    const R = rng(seed);
    g.fillStyle = mortar;
    g.fillRect(0, 0, w, h);
    const bh = h / rows;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (w / cols / 2);
      for (let c = -1; c < cols + 1; c++) {
        const bw = w / cols;
        const x = c * bw + off, y = r * bh;
        const shade = 0.82 + R() * 0.3;
        const bc = new THREE.Color(base).multiplyScalar(shade);
        g.fillStyle = '#' + bc.getHexString();
        g.fillRect(x + 2, y + 2, bw - 4, bh - 4);
        if (moss && R() < moss) {
          g.fillStyle = 'rgba(70,100,50,0.45)';
          g.fillRect(x + 2, y + bh * 0.55, bw - 4, bh * 0.4);
        }
      }
    }
    speckle(g, w, h, 900, ['#000', '#fff', mortar], 0.4, 1.6, seed + 1);
  }, { repeat });
}

export function plankTex(base = '#6b4a2f', { seed = 5, repeat = [2, 2], boards = 6 } = {}) {
  return canvasTex(256, 256, (g, w, h) => {
    const R = rng(seed);
    const bw = w / boards;
    for (let i = 0; i < boards; i++) {
      const c = new THREE.Color(base).multiplyScalar(0.8 + R() * 0.35);
      g.fillStyle = '#' + c.getHexString();
      g.fillRect(i * bw, 0, bw, h);
      g.strokeStyle = 'rgba(0,0,0,0.12)';
      for (let k = 0; k < 7; k++) {
        g.beginPath();
        const x = i * bw + R() * bw;
        g.moveTo(x, 0);
        g.bezierCurveTo(x + 4, h * 0.3, x - 4, h * 0.6, x + 2, h);
        g.stroke();
      }
      g.fillStyle = 'rgba(0,0,0,0.5)';
      g.fillRect(i * bw, 0, 2, h);
    }
  }, { repeat });
}

export function noiseTex(a = '#556b3a', b = '#3b4d28', { seed = 9, repeat = [8, 8], n = 2500 } = {}) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = a;
    g.fillRect(0, 0, w, h);
    speckle(g, w, h, n, [b, a, '#000'], 1, 5, seed);
  }, { repeat });
}

export function wallpaperTex(base = '#5a4a3a', motif = '#6e5a44', { repeat = [3, 2] } = {}) {
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = motif;
    g.lineWidth = 3;
    for (let x = 0; x < w; x += 32) {
      g.beginPath();
      for (let y = 0; y <= h; y += 4) g.lineTo(x + 16 + Math.sin(y / 10) * 8, y);
      g.stroke();
    }
    speckle(g, w, h, 300, ['#000', '#2a2018'], 1, 4, 4);
  }, { repeat });
}

// ---------------------------------------------------------------- the six symbols

// 0 ruby, 1 ring, 2 watch, 3 sword, 4 crown, 5 the unknown one
export function drawSymbol(g, i, cx, cy, s, color = '#ffcc66', lw = 0.07) {
  g.save();
  g.translate(cx, cy);
  g.strokeStyle = color;
  g.fillStyle = color;
  g.lineWidth = s * lw;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const arc = (r, a0, a1) => { g.beginPath(); g.arc(0, 0, r * s, a0, a1); g.stroke(); };
  if (i === 0) {
    arc(0.62, 0, TAU);
    for (let k = 0; k < 4; k++) {
      const a = k * PI / 2 + PI / 4;
      g.beginPath();
      g.arc(Math.cos(a) * 0.62 * s, Math.sin(a) * 0.62 * s, 0.3 * s, a + PI * 0.6, a + PI * 1.4);
      g.stroke();
    }
    g.beginPath();
    g.moveTo(0, -0.78 * s);
    g.quadraticCurveTo(0.2 * s, 0, 0, 0.78 * s);
    g.quadraticCurveTo(-0.2 * s, 0, 0, -0.78 * s);
    g.stroke();
  } else if (i === 1) {
    arc(0.48, 0, TAU);
    arc(0.36, PI * 0.15, PI * 0.85);
    g.beginPath();
    g.moveTo(0, -0.48 * s); g.lineTo(-0.16 * s, -0.68 * s); g.lineTo(0, -0.86 * s); g.lineTo(0.16 * s, -0.68 * s); g.closePath();
    g.stroke();
  } else if (i === 2) {
    arc(0.6, 0, TAU);
    arc(0.48, 0, TAU);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -0.36 * s); g.moveTo(0, 0); g.lineTo(0.24 * s, 0.1 * s); g.stroke();
    g.beginPath(); g.moveTo(0, -0.6 * s); g.lineTo(0, -0.78 * s); g.stroke();
    g.beginPath(); g.arc(0, -0.84 * s, 0.07 * s, 0, TAU); g.stroke();
    for (let k = 0; k < 12; k++) {
      const a = k * TAU / 12;
      g.beginPath(); g.moveTo(Math.cos(a) * 0.5 * s, Math.sin(a) * 0.5 * s); g.lineTo(Math.cos(a) * 0.56 * s, Math.sin(a) * 0.56 * s); g.stroke();
    }
  } else if (i === 3) {
    g.beginPath();
    g.moveTo(0, -0.85 * s); g.lineTo(0.09 * s, -0.7 * s); g.lineTo(0.09 * s, 0.35 * s); g.lineTo(-0.09 * s, 0.35 * s); g.lineTo(-0.09 * s, -0.7 * s); g.closePath();
    g.stroke();
    g.beginPath(); g.moveTo(-0.38 * s, 0.38 * s); g.lineTo(0.38 * s, 0.38 * s); g.stroke();
    g.beginPath(); g.moveTo(0, 0.4 * s); g.lineTo(0, 0.72 * s); g.stroke();
    g.beginPath(); g.arc(0, 0.8 * s, 0.08 * s, 0, TAU); g.stroke();
  } else if (i === 4) {
    g.beginPath();
    g.moveTo(-0.6 * s, 0.4 * s); g.lineTo(-0.6 * s, -0.3 * s); g.lineTo(-0.3 * s, 0.05 * s); g.lineTo(0, -0.55 * s);
    g.lineTo(0.3 * s, 0.05 * s); g.lineTo(0.6 * s, -0.3 * s); g.lineTo(0.6 * s, 0.4 * s); g.closePath();
    g.stroke();
    g.beginPath(); g.moveTo(-0.6 * s, 0.55 * s); g.lineTo(0.6 * s, 0.55 * s); g.stroke();
    for (const x of [-0.6, 0, 0.6]) { g.beginPath(); g.arc(x * s, (x === 0 ? -0.65 : -0.4) * s, 0.06 * s, 0, TAU); g.fill(); }
  } else {
    g.beginPath();
    for (let a = 0; a < TAU * 2.2; a += 0.08) {
      const r = (0.08 + a * 0.05) * s;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (a === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();
    g.beginPath(); g.moveTo(-0.7 * s, 0.7 * s); g.quadraticCurveTo(-0.7 * s, -0.2 * s, 0, -0.75 * s); g.stroke();
    g.beginPath(); g.moveTo(0.7 * s, 0.7 * s); g.quadraticCurveTo(0.7 * s, -0.2 * s, 0, -0.75 * s); g.stroke();
  }
  g.restore();
}

export function symbolTex(i, color = '#ffd27a', { size = 256, glow = 18, bg = null } = {}) {
  return canvasTex(size, size, (g, w) => {
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, w); }
    g.shadowColor = color;
    g.shadowBlur = glow;
    drawSymbol(g, i, w / 2, w / 2, w * 0.4, color);
    g.shadowBlur = glow * 0.4;
    drawSymbol(g, i, w / 2, w / 2, w * 0.4, '#ffffff', 0.025);
  });
}

// a ring of the six symbols, for floors and walls
export function symbolRingTex(color = '#ffcf6e', { size = 1024, ringColor = null, inner = 0.3, outer = 0.47, lit = [1, 1, 1, 1, 1, 1], bg = null } = {}) {
  return canvasTex(size, size, (g, w) => {
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, w); }
    const c = w / 2;
    g.shadowColor = color;
    g.shadowBlur = 24;
    g.strokeStyle = ringColor || color;
    g.lineWidth = w * 0.008;
    for (const r of [outer, outer - 0.02, inner]) { g.beginPath(); g.arc(c, c, r * w, 0, TAU); g.stroke(); }
    for (let k = 0; k < 6; k++) {
      const a = -PI / 2 + k * TAU / 6;
      const r = (inner + outer) / 2 * w;
      g.globalAlpha = lit[k];
      drawSymbol(g, k, c + Math.cos(a) * r, c + Math.sin(a) * r, w * 0.06, color);
      g.globalAlpha = 1;
    }
    // runes around the rim
    g.font = `${Math.round(w * 0.022)}px Cinzel, serif`;
    g.fillStyle = color;
    const runes = 'ᚱᚢᛒᛁᛚᛁᚷᚺᛏᚠᛟᚱᛖᚹᛖᚱ';
    for (let k = 0; k < 48; k++) {
      const a = k * TAU / 48;
      g.save();
      g.translate(c + Math.cos(a) * (outer + 0.025) * w, c + Math.sin(a) * (outer + 0.025) * w);
      g.rotate(a + PI / 2);
      g.fillText(runes[k % runes.length], 0, 0);
      g.restore();
    }
  });
}

// multi-line text on a transparent (or coloured) canvas
export function textTex(lines, { w = 1024, h = 256, font = '64px Cinzel, serif', color = '#fff', glow = 0, glowColor = null, bg = null, align = 'center', lineH = 1.25, pad = 40 } = {}) {
  return canvasTex(w, h, (g) => {
    if (bg) { if (typeof bg === 'function') bg(g, w, h); else { g.fillStyle = bg; g.fillRect(0, 0, w, h); } }
    g.font = font;
    g.fillStyle = color;
    g.textAlign = align;
    g.textBaseline = 'middle';
    const size = parseInt(font.match(/(\d+)px/)[1], 10);
    const total = lines.length * size * lineH;
    const x = align === 'center' ? w / 2 : align === 'left' ? pad : w - pad;
    lines.forEach((ln, i) => {
      const y = h / 2 - total / 2 + (i + 0.5) * size * lineH;
      if (glow) { g.shadowColor = glowColor || color; g.shadowBlur = glow; }
      g.fillText(ln, x, y);
    });
  });
}

export function parchmentBg(g, w, h, seed = 4) {
  const gr = g.createRadialGradient(w / 2, h / 2, w * 0.1, w / 2, h / 2, w * 0.75);
  gr.addColorStop(0, '#efdcb0');
  gr.addColorStop(0.7, '#d9bd85');
  gr.addColorStop(1, '#9c7a45');
  g.fillStyle = gr;
  g.fillRect(0, 0, w, h);
  speckle(g, w, h, 700, ['#7a5a30', '#5a3f1f', '#fff3d0'], 0.5, 3, seed);
}

export function disposeTree(obj) {
  const seen = new Set();
  obj.traverse((o) => {
    if (o.geometry && !seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.dispose(); }
    const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of ms) {
      if (seen.has(m)) continue;
      seen.add(m);
      for (const k in m) {
        const v = m[k];
        if (v && v.isTexture && !seen.has(v)) { seen.add(v); v.dispose(); }
      }
      if (m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k].value; if (v && v.isTexture && !seen.has(v)) { seen.add(v); v.dispose(); } }
      m.dispose();
    }
  });
  cache.clear();
}
