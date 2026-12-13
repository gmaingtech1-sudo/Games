/* The Magic Ruby — every place in the book, painted with canvas paths.
   Each place has draw(g, W, H, o), painted once into a cached layer, and an
   optional anim(g, W, H, t, o) drawn every frame on top of it. `ground` is
   where actors' feet go, as a fraction of the height. `fg` is drawn after the
   actors (bars of a cage, a curtain of vines). */
(function (MR) {
  'use strict';

  const { TAU, clamp, rgba, shade, mix, glow, ellipse, roundRect, linGrad, radGrad, seeded } = MR.util;
  const { drawRuby, drawSymbol, ARTEFACTS, drawSilverLeaf, drawBook, fillStroke, INK } = MR.art;

  /* ---------- Painting helpers ---------- */

  function sky(g, W, H, stops, h) {
    g.fillStyle = linGrad(g, 0, 0, 0, h || H, stops);
    g.fillRect(0, 0, W, h || H);
  }

  function stars(g, W, h, n, seed, a) {
    const r = seeded(seed);
    for (let i = 0; i < n; i++) {
      const x = r() * W;
      const y = r() * h;
      const s = r() * 1.3 + 0.3;
      g.fillStyle = rgba('#ffffff', (a || 0.8) * (0.3 + r() * 0.7));
      g.fillRect(x, y, s, s);
    }
  }

  function moon(g, x, y, r, col) {
    glow(g, x, y, r * 5, col || '#dfe8ff', 0.35);
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fillStyle = col || '#eef2ff';
    g.fill();
    g.fillStyle = rgba('#b9c4dc', 0.35);
    g.beginPath(); g.arc(x - r * 0.3, y - r * 0.2, r * 0.22, 0, TAU); g.fill();
    g.beginPath(); g.arc(x + r * 0.25, y + r * 0.3, r * 0.15, 0, TAU); g.fill();
  }

  function hills(g, W, base, amp, color, seed, freq) {
    const r = seeded(seed);
    const p1 = r() * 10;
    const p2 = r() * 10;
    g.beginPath();
    g.moveTo(0, base + 400);
    for (let x = 0; x <= W + 10; x += 10) {
      const y = base - amp * (0.55 + 0.3 * Math.sin(x * (freq || 0.006) + p1) + 0.15 * Math.sin(x * (freq || 0.006) * 2.7 + p2));
      g.lineTo(x, y);
    }
    g.lineTo(W, base + 400);
    g.closePath();
    g.fillStyle = color;
    g.fill();
  }

  // A line of rounded tree crowns (silhouette).
  function treeLine(g, W, base, h, color, seed, gap) {
    const r = seeded(seed);
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, base + 300);
    for (let x = -20; x < W + 40; x += gap || 26) {
      const th = h * (0.6 + r() * 0.5);
      const rr = (gap || 26) * (0.7 + r() * 0.5);
      g.moveTo(x + rr, base - th);
      g.arc(x, base - th, rr, 0, TAU);
      g.rect(x - 3, base - th, 6, th);
    }
    g.fill();
    g.fillRect(0, base - 2, W, 400);
  }

  // A single storybook tree: trunk and layered round crown.
  function tree(g, x, base, h, trunk, leaf, seed, opts) {
    const r = seeded(seed);
    const tw = h * 0.09;
    g.beginPath();
    g.moveTo(x - tw, base);
    g.quadraticCurveTo(x - tw * 0.6, base - h * 0.4, x - tw * 0.4, base - h * 0.62);
    g.lineTo(x + tw * 0.4, base - h * 0.62);
    g.quadraticCurveTo(x + tw * 0.6, base - h * 0.4, x + tw, base);
    g.closePath();
    g.fillStyle = trunk;
    g.fill();
    const blobs = 7;
    for (let i = 0; i < blobs; i++) {
      const a = (i / blobs) * TAU;
      const rr = h * (0.16 + r() * 0.08);
      const cx = x + Math.cos(a) * h * 0.18;
      const cy = base - h * 0.72 + Math.sin(a) * h * 0.14;
      g.beginPath();
      g.arc(cx, cy, rr, 0, TAU);
      g.fillStyle = i % 2 ? leaf : shade(leaf, 0.08);
      g.fill();
    }
    g.beginPath();
    g.arc(x, base - h * 0.75, h * 0.2, 0, TAU);
    g.fillStyle = shade(leaf, 0.12);
    g.fill();
    if (opts && opts.glowFruit) {
      for (let i = 0; i < 6; i++) {
        const fx = x + (r() - 0.5) * h * 0.5;
        const fy = base - h * (0.6 + r() * 0.3);
        glow(g, fx, fy, 8, opts.glowFruit, 0.8);
      }
    }
  }

  function stoneWall(g, x, y, w, h, col, seed, bw, bh) {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
    const r = seeded(seed);
    bw = bw || 34;
    bh = bh || 16;
    for (let row = 0, yy = y; yy < y + h; row++, yy += bh) {
      const off = row % 2 ? bw / 2 : 0;
      for (let xx = x - off; xx < x + w; xx += bw) {
        const k = (r() - 0.5) * 0.14;
        g.fillStyle = shade(col, k);
        g.fillRect(xx + 1, yy + 1, bw - 2, bh - 2);
      }
    }
    g.strokeStyle = rgba('#000000', 0.18);
    g.lineWidth = 1;
    for (let yy = y; yy < y + h; yy += bh) { g.beginPath(); g.moveTo(x, yy); g.lineTo(x + w, yy); g.stroke(); }
  }

  function planks(g, x, y, w, h, col, seed) {
    g.fillStyle = linGrad(g, 0, y, 0, y + h, [0, shade(col, -0.15), 1, shade(col, 0.05)]);
    g.fillRect(x, y, w, h);
    const r = seeded(seed);
    g.strokeStyle = rgba('#000000', 0.25);
    g.lineWidth = 1;
    const rows = 7;
    for (let i = 1; i < rows; i++) {
      const yy = y + h * Math.pow(i / rows, 1.6);
      g.beginPath(); g.moveTo(x, yy); g.lineTo(x + w, yy); g.stroke();
      for (let k = 0; k < 3; k++) {
        const xx = x + r() * w;
        g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx, y + h * Math.pow((i + 1) / rows, 1.6)); g.stroke();
      }
    }
  }

  function tiles(g, x, y, w, h, col, seed) {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
    const r = seeded(seed);
    g.strokeStyle = rgba('#000000', 0.22);
    g.lineWidth = 1;
    const cx = x + w / 2;
    for (let i = -8; i <= 8; i++) {
      g.beginPath(); g.moveTo(cx + i * w * 0.06, y); g.lineTo(cx + i * w * 0.2, y + h); g.stroke();
    }
    for (let i = 1; i < 6; i++) {
      const yy = y + h * Math.pow(i / 6, 1.5);
      g.beginPath(); g.moveTo(x, yy); g.lineTo(x + w, yy); g.stroke();
    }
    for (let i = 0; i < 30; i++) {
      g.fillStyle = rgba('#000000', r() * 0.06);
      g.fillRect(x + r() * w, y + r() * h, r() * 40, r() * 10);
    }
  }

  function wallpaper(g, x, y, w, h, col, seed, peel) {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
    g.strokeStyle = rgba('#ffffff', 0.06);
    g.lineWidth = 6;
    for (let xx = x; xx < x + w; xx += 22) { g.beginPath(); g.moveTo(xx, y); g.lineTo(xx, y + h); g.stroke(); }
    if (peel) {
      const r = seeded(seed);
      for (let i = 0; i < peel; i++) {
        const px = x + r() * w;
        const py = y + r() * h * 0.6;
        const ph = 30 + r() * 60;
        g.beginPath();
        g.moveTo(px, py);
        g.quadraticCurveTo(px + 14, py + ph * 0.5, px + 6 + r() * 10, py + ph);
        g.lineTo(px + 14, py + ph * 0.9);
        g.quadraticCurveTo(px + 18, py + ph * 0.4, px + 10, py);
        g.fillStyle = shade(col, 0.12);
        g.fill();
        g.fillStyle = shade(col, -0.25);
        g.fillRect(px - 2, py, 12, ph * 0.7);
      }
    }
  }

  function windowFrame(g, x, y, w, h, frame, glassStops, arched) {
    g.save();
    g.beginPath();
    if (arched) {
      g.moveTo(x, y + h);
      g.lineTo(x, y + w / 2);
      g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
      g.lineTo(x + w, y + h);
      g.closePath();
    } else {
      g.rect(x, y, w, h);
    }
    g.fillStyle = linGrad(g, 0, y, 0, y + h, glassStops);
    g.fill();
    g.lineWidth = 5;
    g.strokeStyle = frame;
    g.stroke();
    g.clip();
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h);
    g.moveTo(x, y + h * 0.55); g.lineTo(x + w, y + h * 0.55);
    g.stroke();
    g.restore();
  }

  function bookshelf(g, x, y, w, h, seed, wood) {
    wood = wood || '#5a3a24';
    g.fillStyle = shade(wood, -0.25);
    g.fillRect(x, y, w, h);
    const r = seeded(seed);
    const rows = Math.max(2, Math.round(h / 46));
    const rh = h / rows;
    const cols = ['#8a2f2f', '#2f4f8a', '#2f7a4f', '#8a6a2f', '#5a2f7a', '#7a4a2f', '#2f6a7a', '#a08a5a', '#4a4a5a'];
    for (let i = 0; i < rows; i++) {
      const sy = y + i * rh;
      let bx = x + 4;
      while (bx < x + w - 8) {
        const bw = 5 + r() * 7;
        const bh = rh * (0.55 + r() * 0.35);
        if (bx + bw > x + w - 4) break;
        g.fillStyle = cols[Math.floor(r() * cols.length)];
        g.fillRect(bx, sy + rh - 4 - bh, bw, bh);
        g.fillStyle = rgba('#ffffff', 0.12);
        g.fillRect(bx + 1, sy + rh - 4 - bh + 3, bw - 2, 2);
        bx += bw + (r() < 0.1 ? 8 : 1);
      }
      g.fillStyle = wood;
      g.fillRect(x, sy + rh - 4, w, 5);
    }
    g.lineWidth = 4;
    g.strokeStyle = wood;
    g.strokeRect(x, y, w, h);
  }

  function pillar(g, x, top, bottom, w, col) {
    g.fillStyle = linGrad(g, x - w / 2, 0, x + w / 2, 0, [0, shade(col, -0.35), 0.35, shade(col, 0.12), 0.7, col, 1, shade(col, -0.4)]);
    g.fillRect(x - w / 2, top, w, bottom - top);
    g.fillStyle = shade(col, -0.1);
    g.fillRect(x - w * 0.65, top, w * 1.3, 10);
    g.fillRect(x - w * 0.65, bottom - 10, w * 1.3, 10);
    g.strokeStyle = rgba('#000000', 0.2);
    g.lineWidth = 1;
    for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(x - w / 2 + (w * i) / 4, top + 10); g.lineTo(x - w / 2 + (w * i) / 4, bottom - 10); g.stroke(); }
  }

  function house(g, x, base, w, h, wall, roof, seed, opts) {
    opts = opts || {};
    const r = seeded(seed);
    g.fillStyle = wall;
    g.fillRect(x, base - h, w, h);
    if (opts.stone) stoneWall(g, x, base - h, w, h, wall, seed, 20, 10);
    g.beginPath();
    g.moveTo(x - 6, base - h);
    g.lineTo(x + w / 2, base - h - w * (opts.steep ? 0.6 : 0.38));
    g.lineTo(x + w + 6, base - h);
    g.closePath();
    g.fillStyle = roof;
    g.fill();
    if (r() < 0.7) { g.fillStyle = shade(roof, -0.2); g.fillRect(x + w * 0.7, base - h - w * 0.35, 8, 20); }
    const lit = opts.lit;
    const win = (wx, wy) => {
      const on = lit && r() < 0.65;
      g.fillStyle = on ? '#ffd98a' : opts.dusty ? '#5a5a52' : '#3a4a5e';
      g.fillRect(wx, wy, 14, 16);
      if (on) glow(g, wx + 7, wy + 8, 22, '#ffcf6a', 0.35);
      g.strokeStyle = shade(wall, -0.4);
      g.lineWidth = 2;
      g.strokeRect(wx, wy, 14, 16);
    };
    win(x + w * 0.18, base - h * 0.75);
    if (w > 60) win(x + w * 0.62, base - h * 0.75);
    if (opts.door !== false) {
      g.fillStyle = opts.doorCol || shade(wall, -0.45);
      g.fillRect(x + w * 0.42, base - h * 0.42, w * 0.18, h * 0.42);
    }
    if (opts.sign) {
      g.fillStyle = shade(opts.sign, -0.1);
      g.fillRect(x + w * 0.1, base - h * 0.5, w * 0.8, 10);
      g.fillStyle = rgba('#ffffff', 0.15);
      for (let i = 0; i < 6; i++) g.fillRect(x + w * 0.14 + i * w * 0.12, base - h * 0.5 + 3, w * 0.07, 4);
    }
  }

  function ivy(g, x, y, w, h, seed, dense) {
    const r = seeded(seed);
    const n = Math.round((w * h) / (dense ? 70 : 160));
    for (let i = 0; i < n; i++) {
      const lx = x + r() * w;
      const ly = y + r() * h;
      const s = 3 + r() * 4;
      g.fillStyle = mix('#2f5a2a', '#5a8a3a', r());
      g.beginPath();
      g.ellipse(lx, ly, s, s * 0.7, r() * TAU, 0, TAU);
      g.fill();
    }
  }

  function grass(g, W, y, h, col, seed) {
    g.fillStyle = col;
    g.fillRect(0, y, W, h);
    const r = seeded(seed);
    g.strokeStyle = shade(col, 0.15);
    g.lineWidth = 1.2;
    for (let i = 0; i < W / 3; i++) {
      const x = r() * W;
      const yy = y + r() * h;
      g.beginPath();
      g.moveTo(x, yy);
      g.lineTo(x + (r() - 0.5) * 4, yy - 4 - r() * 6);
      g.stroke();
    }
  }

  function carvings(g, x, y, w, h, seed, col) {
    const r = seeded(seed);
    const keys = ['ruby', 'ring', 'passage', 'protection', 'eye', 'leaf', 'crown', 'restraint'];
    for (let i = 0; i < 10; i++) {
      drawSymbol(g, keys[Math.floor(r() * keys.length)], x + r() * w, y + r() * h, 6 + r() * 6, col || rgba('#000000', 0.25), 1.2);
    }
  }

  function symbolRing(g, cx, cy, R, r, col, lit) {
    ARTEFACTS.forEach((k, i) => {
      const a = -Math.PI / 2 + (i / 6) * TAU;
      const x = cx + Math.cos(a) * R;
      const y = cy + Math.sin(a) * R;
      const on = lit == null ? true : lit > i;
      if (on) glow(g, x, y, r * 2.4, col, 0.5);
      drawSymbol(g, k, x, y, r, on ? mix(col, '#ffffff', 0.4) : rgba('#ffffff', 0.18), 1.6);
    });
  }

  function vignette(g, W, H, a, col) {
    g.fillStyle = radGrad(g, W / 2, H * 0.45, Math.min(W, H) * 0.3, Math.max(W, H) * 0.75, [0, rgba(col || '#000000', 0), 1, rgba(col || '#000000', a)]);
    g.fillRect(0, 0, W, H);
  }

  function lightBeam(g, x0, y0, x1, w0, w1, y1, col, a) {
    g.beginPath();
    g.moveTo(x0 - w0 / 2, y0);
    g.lineTo(x0 + w0 / 2, y0);
    g.lineTo(x1 + w1 / 2, y1);
    g.lineTo(x1 - w1 / 2, y1);
    g.closePath();
    g.fillStyle = linGrad(g, 0, y0, 0, y1, [0, rgba(col, a), 1, rgba(col, 0)]);
    g.fill();
  }

  function pedestal(g, x, y, w, col) {
    g.fillStyle = shade(col, -0.2);
    ellipse(g, x, y + 4, w * 0.75, w * 0.18); g.fill();
    g.fillStyle = linGrad(g, x - w / 2, 0, x + w / 2, 0, [0, shade(col, -0.3), 0.5, shade(col, 0.1), 1, shade(col, -0.35)]);
    g.beginPath();
    g.moveTo(x - w * 0.3, y);
    g.lineTo(x - w * 0.22, y - w * 0.9);
    g.lineTo(x + w * 0.22, y - w * 0.9);
    g.lineTo(x + w * 0.3, y);
    g.closePath();
    g.fill();
    g.fillStyle = shade(col, 0.15);
    ellipse(g, x, y - w * 0.9, w * 0.36, w * 0.09); g.fill();
    return y - w * 0.9;
  }

  function lamp(g, x, y, on, t) {
    g.strokeStyle = '#2a2a30';
    g.lineWidth = 2;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 30); g.stroke();
    g.fillStyle = '#d8c38a';
    g.beginPath(); g.moveTo(x - 12, y + 2); g.lineTo(x + 12, y + 2); g.lineTo(x + 7, y - 12); g.lineTo(x - 7, y - 12); g.closePath(); g.fill();
    if (on > 0) glow(g, x, y + 2, 70 + Math.sin((t || 0) * 3) * 2, '#ffd27a', 0.55 * on);
  }

  function floatLamp(g, x, y, t, i) {
    const yy = y + Math.sin(t * 1.2 + i) * 4;
    glow(g, x, yy, 34, '#ffcf6a', 0.55);
    g.fillStyle = '#ffe9b0';
    g.beginPath(); g.arc(x, yy, 4, 0, TAU); g.fill();
  }

  function fireGlow(g, x, y, r, t, i) {
    const k = 0.7 + 0.3 * Math.sin(t * 9 + i * 3) * Math.sin(t * 5.3 + i);
    glow(g, x, y, r * k, '#ff7a2a', 0.6);
    glow(g, x, y - r * 0.2, r * 0.5 * k, '#ffd36b', 0.7);
  }

  /* ---------- Places ---------- */

  const P = {};

  // Prologue: Eldoria burning, the Forgotten Kingdom in ruins.
  P.burning = {
    music: 'doom', amb: ['embers', 40], ground: 0.8,
    draw(g, W, H) {
      sky(g, W, H, [0, '#1a0608', 0.4, '#5a1410', 0.75, '#c2481a', 1, '#2a0a06']);
      for (let i = 0; i < 6; i++) {
        const r = seeded(30 + i);
        ellipse(g, r() * W, H * (0.1 + r() * 0.3), W * 0.4, H * 0.06);
        g.fillStyle = rgba('#120606', 0.55);
        g.fill();
      }
      hills(g, W, H * 0.66, H * 0.1, '#2a0c08', 3, 0.01);
      // Golden towers, broken
      const r = seeded(7);
      for (let i = 0; i < 9; i++) {
        const x = W * (0.05 + i * 0.11) + r() * 10;
        const h = H * (0.18 + r() * 0.25);
        const w = 14 + r() * 14;
        const base = H * 0.72;
        g.fillStyle = mix('#3a1a0a', '#8a5a1a', r() * 0.4);
        g.beginPath();
        g.moveTo(x, base);
        g.lineTo(x, base - h);
        g.lineTo(x + w * 0.3, base - h - (r() < 0.5 ? 14 : -10));
        g.lineTo(x + w * 0.6, base - h + 8);
        g.lineTo(x + w, base - h - 4);
        g.lineTo(x + w, base);
        g.fill();
      }
      g.fillStyle = '#140604';
      g.fillRect(0, H * 0.72, W, H);
      hills(g, W, H * 0.86, H * 0.05, '#0c0302', 5, 0.02);
    },
    anim(g, W, H, t) {
      for (let i = 0; i < 7; i++) fireGlow(g, W * (0.08 + i * 0.14), H * (0.68 + (i % 3) * 0.02), 60, t, i);
      const fl = Math.sin(t * 0.7) > 0.97 ? 0.4 : 0;
      if (fl) { g.fillStyle = rgba('#ffb0a0', fl * 0.3); g.fillRect(0, 0, W, H); }
    },
  };

  // The chamber beneath the palace where the ruby was hidden.
  P.chamberOld = {
    music: 'doom', amb: ['dust', 18], ground: 0.8,
    draw(g, W, H, o) {
      stoneWall(g, 0, 0, W, H * 0.66, '#3a2a22', 11, 40, 20);
      g.fillStyle = linGrad(g, 0, 0, 0, H * 0.66, [0, rgba('#000000', 0.7), 1, rgba('#000000', 0.1)]);
      g.fillRect(0, 0, W, H * 0.66);
      tiles(g, 0, H * 0.66, W, H * 0.34, '#2a201c', 12);
      pillar(g, W * 0.08, 0, H * 0.7, 34, '#4a3a30');
      pillar(g, W * 0.92, 0, H * 0.7, 34, '#4a3a30');
      carvings(g, W * 0.15, H * 0.1, W * 0.7, H * 0.3, 4, rgba('#c9a24a', 0.15));
      pedestal(g, W * 0.5, H * 0.74, W * 0.22, '#5a4a40');
    },
    anim(g, W, H, t, o) {
      if (o.circle) {
        const k = o.circle;
        g.save();
        g.translate(W / 2, H * 0.8);
        g.scale(1, 0.28);
        g.strokeStyle = rgba('#ffd36b', 0.6 * k);
        g.lineWidth = 4;
        g.beginPath(); g.arc(0, 0, W * 0.42 * k, 0, TAU); g.stroke();
        g.lineWidth = 2;
        g.beginPath(); g.arc(0, 0, W * 0.36 * k, 0, TAU); g.stroke();
        g.restore();
        glow(g, W / 2, H * 0.8, W * 0.4, '#ffcf6a', 0.15 * k);
      }
      if (o.symbols) symbolRing(g, W / 2, H * (o.ringY || 0.4), W * (o.ringR || 0.3), W * 0.055, '#ffd36b');
      if (o.ruby !== false) drawRuby(g, W / 2, H * 0.74 - W * 0.22 * 0.9 - 10, 11, { t, glow: o.rubyGlow == null ? 0.7 : o.rubyGlow });
      if (o.mark) glow(g, W / 2, H * 0.74 - W * 0.2, 20, '#ff3a3a', 0.6);
    },
  };

  // A red spark crossing between worlds, over sleeping countryside.
  P.spark = {
    music: 'mystery', ground: 0.8,
    draw(g, W, H) {
      sky(g, W, H, [0, '#05081a', 0.6, '#16224a', 1, '#2a3460']);
      stars(g, W, H * 0.6, 140, 21);
      hills(g, W, H * 0.7, H * 0.08, '#141a30', 2, 0.008);
      hills(g, W, H * 0.8, H * 0.08, '#0d1226', 9, 0.012);
      const r = seeded(5);
      for (let i = 0; i < 14; i++) {
        const x = W * 0.55 + r() * W * 0.35;
        const y = H * 0.78 + r() * H * 0.05;
        g.fillStyle = '#ffd98a';
        g.fillRect(x, y, 2, 2);
        glow(g, x, y, 6, '#ffcf6a', 0.4);
      }
      g.fillStyle = '#080b18';
      g.fillRect(0, H * 0.86, W, H);
    },
    anim(g, W, H, t) {
      const k = (t * 0.12) % 1.3;
      const x = -20 + k * (W + 40);
      const y = H * 0.2 + Math.sin(k * 3) * H * 0.08 + k * H * 0.4;
      for (let i = 0; i < 10; i++) glow(g, x - i * 6, y - i * 2.2, 10 - i * 0.7, '#ff4a3a', 0.6 - i * 0.05);
      glow(g, x, y, 22, '#ff3a2a', 0.8);
    },
  };

  // Leo's dream: a castle of moonlight and silver, a red light beyond the tallest tower.
  P.dream = {
    music: 'mystery', amb: ['mist', 8], ground: 0.8,
    draw(g, W, H) {
      sky(g, W, H, [0, '#05040c', 0.5, '#1a1630', 1, '#2a2440']);
      for (let i = 0; i < 8; i++) {
        const r = seeded(60 + i);
        ellipse(g, r() * W, H * (0.05 + r() * 0.3), W * 0.5, H * 0.05);
        g.fillStyle = rgba('#0a0814', 0.6);
        g.fill();
      }
      hills(g, W, H * 0.8, H * 0.18, '#16142a', 4, 0.01);
      // Castle
      const cx = W * 0.5;
      const base = H * 0.68;
      const castle = linGrad(g, 0, H * 0.2, 0, base, [0, '#d9e2f2', 1, '#7a86a6']);
      g.fillStyle = castle;
      g.fillRect(cx - W * 0.3, base - H * 0.16, W * 0.6, H * 0.16);
      const towers = [[-0.3, 0.26, 0.07], [-0.14, 0.34, 0.06], [0.02, 0.44, 0.07], [0.18, 0.3, 0.06], [0.3, 0.22, 0.07]];
      for (const [dx, th, tw] of towers) {
        const x = cx + dx * W;
        g.fillStyle = castle;
        g.fillRect(x - (tw * W) / 2, base - th * H, tw * W, th * H);
        g.beginPath();
        g.moveTo(x - (tw * W) / 2 - 4, base - th * H);
        g.lineTo(x, base - th * H - H * 0.07);
        g.lineTo(x + (tw * W) / 2 + 4, base - th * H);
        g.fillStyle = '#5a6488';
        g.fill();
        g.fillStyle = '#2a2a44';
        g.fillRect(x - 3, base - th * H + 20, 6, 12);
      }
      g.fillStyle = '#0a0a14';
      g.fillRect(cx - 12, base - 30, 24, 30);
      g.fillStyle = '#0d0c18';
      g.fillRect(0, H * 0.78, W, H);
    },
    anim(g, W, H, t) {
      const k = 0.7 + 0.3 * Math.sin(t * 1.7);
      glow(g, W * 0.52, H * 0.18, W * 0.5 * k, '#ff2a3a', 0.45);
      glow(g, W * 0.52, H * 0.18, W * 0.12 * k, '#ffb0a0', 0.6);
    },
  };

  function todSky(tod) {
    if (tod === 'night') return [0, '#0a1030', 1, '#1a2a5a'];
    if (tod === 'evening') return [0, '#3a3a7a', 0.6, '#d9826a', 1, '#f2c08a'];
    if (tod === 'storm') return [0, '#141820', 1, '#2a3040'];
    return [0, '#8fc4f2', 1, '#dff0ff'];
  }

  // Leo's bedroom in Ashbourne.
  P.bedroom = {
    music: 'home', ground: 0.78,
    draw(g, W, H, o) {
      const tod = o.tod || 'morning';
      const dark = tod === 'night' || tod === 'storm';
      const wall = dark ? '#2a3050' : tod === 'evening' ? '#9a7a8a' : '#a9c2d6';
      g.fillStyle = wall;
      g.fillRect(0, 0, W, H * 0.64);
      g.strokeStyle = rgba('#ffffff', dark ? 0.03 : 0.08);
      g.lineWidth = 8;
      for (let x = 0; x < W; x += 26) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H * 0.64); g.stroke(); }
      planks(g, 0, H * 0.64, W, H * 0.36, dark ? '#3a2a22' : '#9a6a44', 3);
      // Window with curtains
      const wx = W * 0.56;
      const wy = H * 0.1;
      const ww = W * 0.34;
      const wh = H * 0.24;
      windowFrame(g, wx, wy, ww, wh, '#f2efe8', todSky(tod));
      if (dark) stars(g, ww, wh * 0.5, 20, 4);
      g.fillStyle = dark ? '#4a3a6a' : '#d9667a';
      g.fillRect(wx - 16, wy - 8, 20, wh + 20);
      g.fillRect(wx + ww - 4, wy - 8, 20, wh + 20);
      g.fillStyle = '#c9b38a';
      g.fillRect(wx - 22, wy - 12, ww + 44, 5);
      // Bed
      const by = H * 0.6;
      roundRect(g, -10, by - 50, W * 0.46, 22, 8);
      fillStroke(g, '#7a5a3a', 1.5);
      roundRect(g, -10, by - 34, W * 0.5, 54, 8);
      fillStroke(g, dark ? '#3a4a8a' : '#4a6ab0', 1.5);
      roundRect(g, 6, by - 46, W * 0.16, 18, 8);
      fillStroke(g, '#eeeae0', 1.2);
      g.strokeStyle = rgba('#ffffff', 0.25);
      g.lineWidth = 3;
      for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(10 + i * 30, by - 30); g.lineTo(i * 30, by + 18); g.stroke(); }
      // Desk
      const dx = W * 0.58;
      const dy = H * 0.56;
      roundRect(g, dx, dy, W * 0.4, 10, 2);
      fillStroke(g, '#8a5a34', 1.4);
      g.fillStyle = '#6a4428';
      g.fillRect(dx + 6, dy + 10, 8, H * 0.1);
      g.fillRect(dx + W * 0.4 - 14, dy + 10, 8, H * 0.1);
      roundRect(g, dx + W * 0.22, dy + 10, W * 0.15, H * 0.06, 2);
      fillStroke(g, '#7a4e2e', 1.2);
      drawBook(g, dx + W * 0.24, dy - 7, 28, 7, '#3a6a9a');
      // Wardrobe and schoolbag
      roundRect(g, -6, H * 0.2, W * 0.12, H * 0.33, 3);
      fillStroke(g, '#7a5232', 1.4);
      roundRect(g, W * 0.04, H * 0.58, 26, 30, 6);
      fillStroke(g, '#2f6a4a', 1.3);
      // Iron dragon? No: a poster of a castle he keeps drawing.
      roundRect(g, W * 0.18, H * 0.16, W * 0.18, H * 0.12, 2);
      fillStroke(g, '#efe6d0', 1.2);
      g.strokeStyle = '#7a6a8a'; g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(W * 0.2, H * 0.26); g.lineTo(W * 0.2, H * 0.21); g.lineTo(W * 0.22, H * 0.19); g.lineTo(W * 0.24, H * 0.21); g.lineTo(W * 0.24, H * 0.26);
      g.moveTo(W * 0.26, H * 0.26); g.lineTo(W * 0.26, H * 0.2); g.lineTo(W * 0.28, H * 0.18); g.lineTo(W * 0.3, H * 0.2); g.lineTo(W * 0.3, H * 0.26);
      g.moveTo(W * 0.19, H * 0.26); g.lineTo(W * 0.35, H * 0.26);
      g.stroke();
      if (dark) { g.fillStyle = rgba('#05081a', 0.45); g.fillRect(0, 0, W, H); }
      if (tod === 'morning') lightBeam(g, wx + ww * 0.5, wy + wh, W * 0.42, ww * 0.9, ww * 1.4, H * 0.9, '#fff2c0', 0.25);
    },
    anim(g, W, H, t, o) {
      const dx = W * 0.58;
      const dy = H * 0.56;
      const lampOn = o.lamp == null ? (o.tod === 'night' || o.tod === 'storm' || o.tod === 'evening' ? 1 : 0) : o.lamp;
      let fl = lampOn;
      if (o.flicker) fl *= Math.sin(t * 40) > 0 ? 1 : 0.15;
      lamp(g, dx + W * 0.34, dy - 32, fl, t);
      if (o.storm) {
        g.strokeStyle = rgba('#b0c4e8', 0.35);
        g.lineWidth = 1;
        const wx = W * 0.56;
        for (let i = 0; i < 18; i++) {
          const x = wx + ((i * 37 + t * 300) % (W * 0.34));
          const y = H * 0.1 + ((i * 53 + t * 900) % (H * 0.24));
          g.beginPath(); g.moveTo(x, y); g.lineTo(x - 3, y + 10); g.stroke();
        }
      }
    },
  };

  P.kitchen = {
    music: 'home', ground: 0.8,
    draw(g, W, H, o) {
      const eve = o.tod === 'evening';
      g.fillStyle = eve ? '#c9a27a' : '#f2deb8';
      g.fillRect(0, 0, W, H * 0.62);
      for (let x = 0; x < W; x += 22) for (let y = H * 0.36; y < H * 0.5; y += 22) {
        g.fillStyle = (x / 22 + y / 22) % 2 < 1 ? '#e8e2d6' : '#d6cfc2';
        g.fillRect(x, y, 21, 21);
      }
      tiles(g, 0, H * 0.62, W, H * 0.38, eve ? '#8a6a4a' : '#b8946a', 8);
      windowFrame(g, W * 0.32, H * 0.08, W * 0.36, H * 0.2, '#ffffff', todSky(eve ? 'evening' : 'morning'));
      for (let i = 0; i < 3; i++) { roundRect(g, W * (0.02 + i * 0.1), H * 0.06, W * 0.09, H * 0.16, 3); fillStroke(g, '#7aa6a0', 1.2); }
      roundRect(g, W * 0.74, H * 0.06, W * 0.24, H * 0.16, 3); fillStroke(g, '#7aa6a0', 1.2);
      roundRect(g, 0, H * 0.5, W, 10, 2); fillStroke(g, '#ded6c6', 1.2);
      // Kettle
      ellipse(g, W * 0.86, H * 0.47, 16, 12); fillStroke(g, '#c94a3a', 1.3);
      // Table
      roundRect(g, W * 0.1, H * 0.7, W * 0.8, 14, 4); fillStroke(g, '#8a5a34', 1.5);
      g.fillStyle = '#6a4428'; g.fillRect(W * 0.14, H * 0.7 + 14, 10, H * 0.2); g.fillRect(W * 0.84, H * 0.7 + 14, 10, H * 0.2);
      for (const x of [0.3, 0.7]) { ellipse(g, W * x, H * 0.7 + 4, 18, 6); fillStroke(g, '#f6f2ea', 1.1); }
      ellipse(g, W * 0.3, H * 0.7 + 2, 7, 3); g.fillStyle = '#f2c94a'; g.fill();
      if (eve) { g.fillStyle = rgba('#2a1a3a', 0.25); g.fillRect(0, 0, W, H); }
    },
    anim(g, W, H, t, o) { if (o.tod === 'evening') glow(g, W * 0.5, H * 0.05, 120, '#ffd27a', 0.35); },
  };

  P.school = {
    music: 'home', amb: ['leaves', 6], ground: 0.8,
    draw(g, W, H, o) {
      sky(g, W, H, o.tod === 'afternoon' ? [0, '#7ab0e6', 1, '#f6d8a8'] : [0, '#8fc4f2', 1, '#e8f4ff'], H * 0.6);
      house(g, W * 0.05, H * 0.6, W * 0.9, H * 0.28, '#a8553a', '#5a3a3a', 3, { stone: false, door: false });
      g.fillStyle = '#efe6d6';
      for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) g.fillRect(W * (0.1 + i * 0.14), H * (0.38 + j * 0.1), W * 0.08, H * 0.06);
      g.fillStyle = '#5a3a2a'; g.fillRect(W * 0.43, H * 0.5, W * 0.14, H * 0.1);
      tiles(g, 0, H * 0.6, W, H * 0.4, '#9a9a96', 5);
      tree(g, W * 0.9, H * 0.66, H * 0.36, '#5a3a24', '#4a8a3a', 4);
      // Gates
      g.strokeStyle = '#1e2a3a';
      g.lineWidth = 3;
      for (let x = 0; x < W * 0.3; x += 10) { g.beginPath(); g.moveTo(x, H * 0.6); g.lineTo(x, H * 0.7); g.stroke(); }
      g.beginPath(); g.moveTo(0, H * 0.61); g.lineTo(W * 0.3, H * 0.61); g.moveTo(0, H * 0.69); g.lineTo(W * 0.3, H * 0.69); g.stroke();
    },
  };

  // The old part of Ashbourne: a wide strip for walking along.
  P.oldroad = {
    music: 'mystery', amb: ['leaves', 4], ground: 0.8, wide: 3,
    draw(g, W, H, o) {
      const late = o.tod !== 'day';
      sky(g, W, H, late ? [0, '#6a8ac2', 0.7, '#f2c48a', 1, '#f6dcae'] : [0, '#8fc4f2', 1, '#e8f4ff'], H * 0.7);
      hills(g, W, H * 0.62, H * 0.06, '#7a9a7a', 3, 0.004);
      treeLine(g, W, H * 0.62, H * 0.06, '#5a7a5a', 7, 30);
      const base = H * 0.7;
      const r = seeded(11);
      let x = 10;
      const unit = W / 3;
      // Old houses and closed shops
      while (x < unit * 1.45) {
        const w = 70 + r() * 50;
        const h = H * (0.2 + r() * 0.08);
        const shop = r() < 0.45;
        house(g, x, base, w, h, mix('#8a8378', '#b0a08a', r()), mix('#4a3a3a', '#5a4a3a', r()), Math.floor(r() * 1000), { stone: true, dusty: true, sign: shop ? '#6a5a4a' : null, lit: false });
        x += w + 4 + r() * 10;
      }
      // The old railway station
      const sx = unit * 1.55;
      const sw = unit * 0.9;
      g.fillStyle = '#7a6a5a';
      g.fillRect(sx, base - H * 0.22, sw, H * 0.22);
      stoneWall(g, sx, base - H * 0.22, sw, H * 0.22, '#8a7a6a', 4, 24, 12);
      g.fillStyle = '#4a3030';
      g.beginPath(); g.moveTo(sx - 16, base - H * 0.22); g.lineTo(sx + sw / 2, base - H * 0.3); g.lineTo(sx + sw + 16, base - H * 0.22); g.fill();
      g.fillStyle = '#3a4a5a';
      for (let i = 0; i < 4; i++) g.fillRect(sx + 16 + i * (sw / 4.4), base - H * 0.16, 18, H * 0.09);
      g.save();
      g.translate(sx + sw / 2, base - H * 0.24);
      g.rotate(-0.05);
      roundRect(g, -50, -9, 100, 18, 2);
      fillStroke(g, '#2a3a2a', 1.2);
      g.fillStyle = rgba('#e8e0c0', 0.55);
      g.font = 'bold 11px Georgia, serif';
      g.textAlign = 'center';
      g.fillText('ASHB  URNE', 0, 4);
      g.restore();
      // Platform and rusty tracks
      g.fillStyle = '#8a8478';
      g.fillRect(sx - 10, base - 6, sw + 20, 10);
      // More old houses
      x = sx + sw + 20;
      while (x < unit * 2.6) {
        const w = 60 + r() * 40;
        const h = H * (0.18 + r() * 0.08);
        house(g, x, base, w, h, mix('#7a7368', '#9a8a7a', r()), '#4a3a3a', Math.floor(r() * 1000), { stone: true, dusty: true });
        x += w + 6;
      }
      // The narrow passage and, through it, Blackwood Manor
      const px = unit * 2.62;
      g.fillStyle = '#6a6258';
      g.fillRect(px, base - H * 0.3, 30, H * 0.3);
      g.fillRect(px + 70, base - H * 0.3, 40, H * 0.3);
      stoneWall(g, px, base - H * 0.3, 30, H * 0.3, '#6a6258', 9, 15, 9);
      stoneWall(g, px + 70, base - H * 0.3, W - px - 70, H * 0.3, '#6a6258', 10, 15, 9);
      g.fillStyle = '#2a2a30';
      g.fillRect(px + 30, base - H * 0.3, 40, H * 0.3);
      g.fillStyle = '#3a3438';
      g.beginPath(); g.moveTo(px + 34, base - H * 0.14); g.lineTo(px + 50, base - H * 0.24); g.lineTo(px + 66, base - H * 0.14); g.fill();
      g.fillStyle = '#4a4248';
      g.fillRect(px + 36, base - H * 0.14, 28, H * 0.09);
      ivy(g, px + 30, base - H * 0.3, 40, H * 0.2, 5, false);
      // Road
      g.fillStyle = linGrad(g, 0, base, 0, H, [0, '#8a857a', 1, '#5a564e']);
      g.fillRect(0, base, W, H - base);
      g.strokeStyle = rgba('#000000', 0.12);
      for (let i = 0; i < W; i += 40) { g.beginPath(); g.moveTo(i, base + 12); g.lineTo(i + 20, base + 12); g.stroke(); }
      g.fillStyle = '#6a665e';
      g.fillRect(0, base - 4, W, 6);
      // Rusty tracks in front of the station
      g.strokeStyle = '#7a4a2a';
      g.lineWidth = 3;
      g.beginPath(); g.moveTo(sx - 30, base + 30); g.lineTo(sx + sw + 40, base + 30); g.moveTo(sx - 30, base + 44); g.lineTo(sx + sw + 40, base + 44); g.stroke();
      for (let i = sx - 30; i < sx + sw + 40; i += 14) { g.fillStyle = '#4a3a2a'; g.fillRect(i, base + 26, 6, 22); }
      if (late) { g.fillStyle = rgba('#ffb070', 0.08); g.fillRect(0, 0, W, H); }
    },
  };

  // Blackwood Manor, behind its leaning gate.
  P.manorGate = {
    music: 'mystery', amb: ['leaves', 5], ground: 0.82,
    draw(g, W, H, o) {
      sky(g, W, H, [0, '#7a8aaa', 1, '#d8c8b0'], H * 0.6);
      const mx = W * 0.1;
      const base = H * 0.62;
      g.fillStyle = '#3a3438';
      g.fillRect(mx, base - H * 0.3, W * 0.8, H * 0.3);
      stoneWall(g, mx, base - H * 0.3, W * 0.8, H * 0.3, '#4a4248', 14, 22, 12);
      g.fillStyle = '#26222a';
      g.beginPath(); g.moveTo(mx - 14, base - H * 0.3); g.lineTo(W * 0.5, base - H * 0.5); g.lineTo(mx + W * 0.8 + 14, base - H * 0.3); g.fill();
      g.fillRect(W * 0.72, base - H * 0.47, 14, H * 0.1);
      for (let i = 0; i < 4; i++) {
        g.fillStyle = '#14121a';
        g.fillRect(mx + 20 + i * W * 0.19, base - H * 0.24, 22, 30);
        g.fillStyle = '#4a3a2a';
        if (i === 1) for (let k = 0; k < 3; k++) g.fillRect(mx + 18 + i * W * 0.19, base - H * 0.235 + k * 10, 26, 4);
      }
      ivy(g, mx, base - H * 0.3, W * 0.25, H * 0.3, 2, true);
      ivy(g, W * 0.62, base - H * 0.42, W * 0.25, H * 0.4, 3, true);
      // Courtyard wall and the gate
      stoneWall(g, 0, base, W, H * 0.12, '#6a6258', 4, 22, 11);
      g.fillStyle = '#8a857a';
      g.fillRect(0, base + H * 0.12, W, H);
      g.save();
      g.translate(W * 0.36, base - 2);
      g.rotate(-0.06);
      g.fillStyle = '#4a3020';
      for (let i = 0; i < 6; i++) g.fillRect(i * 13, 0, 11, H * 0.15);
      g.fillRect(0, H * 0.03, 78, 6);
      g.fillRect(0, H * 0.11, 78, 6);
      g.restore();
      // Rusted metal sign
      g.fillStyle = '#6a3a22';
      roundRect(g, W * 0.3, base - 18, W * 0.4, 16, 2);
      g.fill();
      g.fillStyle = '#e8d6b0';
      g.font = 'bold 12px Georgia, serif';
      g.textAlign = 'center';
      g.fillText('MANOR', W * 0.58, base - 6);
      g.fillStyle = rgba('#e8d6b0', 0.3);
      g.fillText('BL  KW  D', W * 0.4, base - 6);
      // The patch of stone where the carving waits
      const cx = W * 0.16;
      const cy = base + H * 0.06;
      g.fillStyle = '#4a4440';
      roundRect(g, cx - 26, cy - 22, 52, 44, 4);
      g.fill();
      if (o.carving) drawSymbol(g, 'ruby', cx, cy, 15, '#2a2420', 2.2);
      if (!o.carving) ivy(g, cx - 30, cy - 26, 60, 52, 8, true);
    },
    anim(g, W, H, t, o) {
      if (o.carving && o.glimmer) glow(g, W * 0.16, H * 0.62 + H * 0.06, 16, '#ff3a3a', 0.4 + 0.4 * Math.sin(t * 5));
    },
  };

  P.courtyard = {
    music: 'mystery', amb: ['leaves', 6], ground: 0.82,
    draw(g, W, H) {
      sky(g, W, H, [0, '#6a7a96', 1, '#bab0a2'], H * 0.25);
      stoneWall(g, 0, H * 0.05, W, H * 0.57, '#4a4248', 20, 26, 13);
      ivy(g, 0, H * 0.05, W * 0.3, H * 0.5, 22, true);
      ivy(g, W * 0.75, H * 0.05, W * 0.25, H * 0.4, 23, true);
      // Main door
      roundRect(g, W * 0.38, H * 0.3, W * 0.24, H * 0.32, 4);
      fillStroke(g, '#3a2418', 1.5);
      g.strokeStyle = '#2a1a10';
      g.lineWidth = 2;
      for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(W * (0.38 + i * 0.06), H * 0.3); g.lineTo(W * (0.38 + i * 0.06), H * 0.62); g.stroke(); }
      g.fillStyle = '#7a5a2a';
      g.beginPath(); g.arc(W * 0.58, H * 0.47, 3, 0, TAU); g.fill();
      g.fillStyle = '#0a0808';
      g.fillRect(W * 0.62, H * 0.31, 3, H * 0.3);
      // Rusted lantern
      g.strokeStyle = '#4a2a1a'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(W * 0.5, H * 0.2); g.lineTo(W * 0.5, H * 0.24); g.stroke();
      roundRect(g, W * 0.48, H * 0.24, W * 0.04, H * 0.04, 2);
      fillStroke(g, '#6a3a22', 1.2);
      tiles(g, 0, H * 0.62, W, H * 0.38, '#6a665e', 3);
      // Weeds and leaves
      const r = seeded(9);
      for (let i = 0; i < 40; i++) {
        g.fillStyle = mix('#4a6a2a', '#8a6a2a', r());
        ellipse(g, r() * W, H * 0.64 + r() * H * 0.34, 4 + r() * 4, 2 + r() * 2, r() * 3);
        g.fill();
      }
      // The dry fountain
      const fx = W * 0.5;
      const fy = H * 0.84;
      ellipse(g, fx, fy, W * 0.22, H * 0.035);
      fillStroke(g, '#8a8478', 1.5);
      ellipse(g, fx, fy - 4, W * 0.18, H * 0.025);
      g.fillStyle = '#4a4640';
      g.fill();
      g.fillStyle = '#7a756c';
      g.fillRect(fx - 6, fy - H * 0.09, 12, H * 0.08);
      ellipse(g, fx, fy - H * 0.09, 20, 6);
      fillStroke(g, '#8a8478', 1.2);
      g.strokeStyle = '#2a2620'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(fx - 30, fy - 3); g.lineTo(fx - 12, fy + 2); g.lineTo(fx - 4, fy - 2); g.stroke();
    },
  };

  P.hall = {
    music: 'mystery', amb: ['dust', 26], ground: 0.8,
    draw(g, W, H) {
      wallpaper(g, 0, 0, W, H * 0.62, '#6a5a48', 5, 6);
      planks(g, 0, H * 0.62, W, H * 0.38, '#5a3e2a', 5);
      // Staircase at the far end climbing into darkness
      g.fillStyle = '#2a1e16';
      g.fillRect(W * 0.55, H * 0.12, W * 0.35, H * 0.5);
      for (let i = 0; i < 9; i++) {
        g.fillStyle = shade('#5a3e2a', -i * 0.05);
        g.fillRect(W * 0.55 + i * 10, H * 0.62 - (i + 1) * H * 0.05, W * 0.35 - i * 10, H * 0.05);
      }
      g.fillStyle = linGrad(g, 0, H * 0.1, 0, H * 0.4, [0, rgba('#000000', 0.95), 1, rgba('#000000', 0)]);
      g.fillRect(W * 0.55, H * 0.1, W * 0.35, H * 0.3);
      g.strokeStyle = '#3a2618'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(W * 0.55, H * 0.58); g.lineTo(W * 0.9, H * 0.15); g.stroke();
      // Doorway to the sitting room
      roundRect(g, W * 0.08, H * 0.24, W * 0.2, H * 0.38, 3);
      fillStroke(g, '#1e1610', 1.4);
      // Pale sunlight patches
      lightBeam(g, W * 0.4, 0, W * 0.38, 30, 80, H * 0.9, '#fff2c0', 0.16);
    },
  };

  P.sitting = {
    music: 'mystery', amb: ['dust', 24], ground: 0.82,
    draw(g, W, H) {
      wallpaper(g, 0, 0, W, H * 0.62, '#5a6a5a', 8, 4);
      planks(g, 0, H * 0.62, W, H * 0.38, '#5a3e2a', 6);
      windowFrame(g, W * 0.06, H * 0.1, W * 0.3, H * 0.24, '#3a2a1a', [0, '#b8b8a8', 1, '#d8d0b8']);
      g.fillStyle = rgba('#8a8478', 0.4); g.fillRect(W * 0.06, H * 0.1, W * 0.3, H * 0.24);
      roundRect(g, W * 0.04, H * 0.46, W * 0.34, 8, 2); fillStroke(g, '#6a4a2a', 1.3);
      g.fillStyle = '#5a3a20'; g.fillRect(W * 0.07, H * 0.46 + 8, 6, H * 0.14); g.fillRect(W * 0.34, H * 0.46 + 8, 6, H * 0.14);
      // Mantelpiece with empty frames and a stopped clock
      g.fillStyle = '#7a6a5a';
      g.fillRect(W * 0.45, H * 0.34, W * 0.42, 10);
      g.fillStyle = '#2a2420';
      g.fillRect(W * 0.52, H * 0.44, W * 0.28, H * 0.18);
      stoneWall(g, W * 0.47, H * 0.36, W * 0.04, H * 0.26, '#8a7a6a', 2, 12, 10);
      stoneWall(g, W * 0.81, H * 0.36, W * 0.04, H * 0.26, '#8a7a6a', 3, 12, 10);
      for (let i = 0; i < 3; i++) { g.strokeStyle = '#b89a5a'; g.lineWidth = 2.5; g.strokeRect(W * (0.48 + i * 0.07), H * 0.29, 18, 20); }
      ellipse(g, W * 0.79, H * 0.31, 10, 11); fillStroke(g, '#c9a24a', 1.2);
      g.fillStyle = '#f2ead6'; ellipse(g, W * 0.79, H * 0.31, 7, 8); g.fill();
      g.strokeStyle = '#2a2420'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(W * 0.79, H * 0.31); g.lineTo(W * 0.79, H * 0.3 - 5); g.moveTo(W * 0.79, H * 0.31); g.lineTo(W * 0.79 + 4, H * 0.31); g.stroke();
      // Broken sofa
      roundRect(g, W * 0.02, H * 0.66, W * 0.42, H * 0.12, 10); fillStroke(g, '#6a3a3a', 1.4);
      roundRect(g, W * 0.0, H * 0.62, W * 0.46, H * 0.08, 10); fillStroke(g, '#7a4444', 1.4);
      g.strokeStyle = '#2a1a1a'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(W * 0.2, H * 0.66); g.lineTo(W * 0.24, H * 0.72); g.lineTo(W * 0.21, H * 0.76); g.stroke();
      // Narrow doorway to the study
      roundRect(g, W * 0.88, H * 0.22, W * 0.12, H * 0.4, 2); fillStroke(g, '#1a120c', 1.2);
    },
  };

  P.study = {
    music: 'mystery', amb: ['dust', 22], ground: 0.84,
    draw(g, W, H) {
      wallpaper(g, 0, 0, W, H * 0.62, '#5a4a3a', 12, 3);
      planks(g, 0, H * 0.62, W, H * 0.38, '#4a3422', 9);
      bookshelf(g, W * 0.02, H * 0.06, W * 0.3, H * 0.5, 31);
      bookshelf(g, W * 0.68, H * 0.06, W * 0.3, H * 0.5, 32);
      windowFrame(g, W * 0.38, H * 0.08, W * 0.24, H * 0.2, '#3a2a1a', [0, '#a8b0a8', 1, '#d0ccb8']);
      // Desk with papers
      roundRect(g, W * 0.18, H * 0.58, W * 0.64, 14, 3); fillStroke(g, '#6a4428', 1.5);
      g.fillStyle = '#4a2e1a'; g.fillRect(W * 0.2, H * 0.58 + 14, W * 0.12, H * 0.16); g.fillRect(W * 0.68, H * 0.58 + 14, W * 0.12, H * 0.16);
      const r = seeded(4);
      for (let i = 0; i < 6; i++) {
        g.save();
        g.translate(W * (0.24 + r() * 0.5), H * 0.565);
        g.rotate((r() - 0.5) * 0.4);
        g.fillStyle = '#e8dcb8';
        g.fillRect(-14, -5, 28, 10);
        g.strokeStyle = rgba('#3a2a1a', 0.4);
        g.lineWidth = 0.6;
        for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-10, -2 + k * 2.5); g.lineTo(10, -2 + k * 2.5); g.stroke(); }
        g.restore();
      }
      // The drawing
      g.save();
      g.translate(W * 0.5, H * 0.55);
      g.rotate(-0.06);
      g.fillStyle = '#efe4c4';
      g.fillRect(-24, -14, 48, 26);
      drawSymbol(g, 'ruby', 0, -1, 9, '#3a2a1a', 1.2);
      g.restore();
      // Glass containers, brass instrument, crystals
      for (let i = 0; i < 3; i++) {
        roundRect(g, W * (0.05 + i * 0.07), H * 0.33, 12, 20, 4);
        g.fillStyle = rgba('#cfe8f0', 0.35); g.fill();
        g.strokeStyle = rgba('#ffffff', 0.6); g.lineWidth = 1; g.stroke();
        g.fillStyle = '#3a1a1a'; g.fillRect(W * (0.05 + i * 0.07) + 2, H * 0.33 + 15, 8, 4);
      }
      g.strokeStyle = '#c9a24a'; g.lineWidth = 2;
      for (let i = 0; i < 3; i++) { ellipse(g, W * 0.78, H * 0.5, 14, 14 * (0.3 + i * 0.3), i); g.stroke(); }
      roundRect(g, W * 0.3, H * 0.535, 22, 10, 2); fillStroke(g, '#6a4428', 1);
      for (let i = 0; i < 4; i++) glow(g, W * 0.31 + i * 5, H * 0.535, 5, ['#ff6a6a', '#6ab0ff', '#7aff8a', '#ffd36a'][i], 0.6);
    },
  };

  P.manorBedroom = {
    music: 'mystery', amb: ['dust', 20], ground: 0.82,
    draw(g, W, H, o) {
      wallpaper(g, 0, 0, W, H * 0.62, '#6a5a52', 14, 3);
      planks(g, 0, H * 0.62, W, H * 0.38, '#4a3422', 12);
      g.strokeStyle = rgba('#000000', 0.3); g.lineWidth = 1;
      g.beginPath(); g.moveTo(W * 0.2, 0); g.lineTo(W * 0.24, H * 0.08); g.lineTo(W * 0.22, H * 0.14); g.stroke();
      g.fillStyle = rgba('#3a3028', 0.4); ellipse(g, W * 0.75, H * 0.05, 40, 18); g.fill();
      // Narrow bed and leaning wardrobe
      roundRect(g, W * 0.02, H * 0.6, W * 0.26, H * 0.08, 4); fillStroke(g, '#5a4a3a', 1.3);
      roundRect(g, W * 0.02, H * 0.56, W * 0.08, H * 0.06, 4); fillStroke(g, '#8a7a6a', 1.2);
      g.save(); g.translate(W * 0.88, H * 0.62); g.rotate(-0.06);
      roundRect(g, -W * 0.1, -H * 0.36, W * 0.16, H * 0.36, 3); fillStroke(g, '#5a3a24', 1.4); g.restore();
      // Fireplace
      const fx = W * 0.5;
      g.fillStyle = '#8a7a6a';
      g.fillRect(fx - W * 0.2, H * 0.4, W * 0.4, H * 0.22);
      stoneWall(g, fx - W * 0.2, H * 0.4, W * 0.4, H * 0.22, '#8a7a6a', 6, 14, 10);
      g.fillStyle = '#1a1412';
      roundRect(g, fx - W * 0.12, H * 0.47, W * 0.24, H * 0.15, 6);
      g.fill();
      g.fillStyle = '#6a5a4a'; g.fillRect(fx - W * 0.24, H * 0.38, W * 0.48, 10);
      // Six symbols drawn on the plaster above it
      const cx = fx;
      const cy = H * 0.22;
      ARTEFACTS.forEach((k, i) => {
        const a = -Math.PI / 2 + (i / 6) * TAU;
        drawSymbol(g, k, cx + Math.cos(a) * W * 0.17, cy + Math.sin(a) * H * 0.085, W * 0.045, '#2a2018', 1.8);
      });
      if (o.open) {
        // The hidden doorway beside the fireplace
        g.fillStyle = '#050404';
        g.fillRect(fx + W * 0.22, H * 0.22, W * 0.14, H * 0.4);
        for (let i = 0; i < 5; i++) { g.fillStyle = shade('#3a3430', -i * 0.15); g.fillRect(fx + W * 0.22, H * 0.56 - i * H * 0.03, W * 0.14 - i * 4, 6); }
      } else {
        g.strokeStyle = rgba('#000000', 0.25); g.lineWidth = 1;
        g.strokeRect(fx + W * 0.22, H * 0.22, W * 0.14, H * 0.4);
      }
    },
    anim(g, W, H, t, o) {
      if (o.open) glow(g, W * 0.79, H * 0.58, 40, '#ff2a2a', 0.25 + 0.2 * Math.sin(t * 2));
      if (o.warm != null) {
        const a = -Math.PI / 2;
        glow(g, W * 0.5 + Math.cos(a) * W * 0.17, H * 0.22 + Math.sin(a) * H * 0.085, 26, '#ff4a3a', o.warm);
      }
    },
  };

  P.stairs = {
    music: 'mystery', amb: ['dust', 14], ground: 0.86,
    draw(g, W, H) {
      g.fillStyle = '#0a0808';
      g.fillRect(0, 0, W, H);
      stoneWall(g, 0, 0, W * 0.22, H, '#2a2420', 3, 26, 14);
      stoneWall(g, W * 0.78, 0, W * 0.22, H, '#2a2420', 4, 26, 14);
      for (let i = 0; i < 12; i++) {
        const k = i / 12;
        const y = H * (0.98 - k * 0.7);
        const w = W * (0.56 - k * 0.36);
        g.fillStyle = shade('#4a4038', -k * 0.8);
        g.fillRect(W / 2 - w / 2, y - H * 0.06 * (1 - k * 0.6), w, H * 0.06 * (1 - k * 0.6));
      }
      carvings(g, W * 0.02, H * 0.1, W * 0.16, H * 0.7, 6, rgba('#c9a24a', 0.15));
      carvings(g, W * 0.82, H * 0.1, W * 0.16, H * 0.7, 7, rgba('#c9a24a', 0.15));
      g.fillStyle = linGrad(g, 0, 0, 0, H * 0.5, [0, rgba('#000000', 0.2), 1, rgba('#000000', 0)]);
      g.fillRect(0, 0, W, H);
    },
    anim(g, W, H, t) {
      const k = 0.5 + 0.5 * Math.sin(t * 1.3) * Math.sin(t * 0.7);
      glow(g, W / 2, H * 0.26, W * 0.4, '#ff2a2a', 0.18 + 0.25 * k);
    },
  };

  // The enormous circular chamber beneath Blackwood Manor.
  P.chamber = {
    music: 'mystery', amb: ['dust', 22], ground: 0.84,
    draw(g, W, H, o) {
      stoneWall(g, 0, 0, W, H * 0.64, '#3a3430', 31, 40, 18);
      g.fillStyle = linGrad(g, 0, 0, 0, H * 0.64, [0, rgba('#000000', 0.8), 1, rgba('#000000', 0.2)]);
      g.fillRect(0, 0, W, H * 0.64);
      tiles(g, 0, H * 0.64, W, H * 0.36, '#2e2824', 33);
      // Shelves of strange objects
      for (const sx of [0.02, 0.74]) {
        g.fillStyle = '#4a4038';
        for (let i = 0; i < 3; i++) g.fillRect(W * sx, H * (0.2 + i * 0.12), W * 0.24, 6);
        const r = seeded(sx * 100);
        for (let i = 0; i < 9; i++) {
          const x = W * sx + 6 + (i % 3) * W * 0.07 + r() * 8;
          const y = H * (0.2 + Math.floor(i / 3) * 0.12);
          g.fillStyle = mix('#6a5a3a', '#9a7a4a', r());
          if (r() < 0.5) { roundRect(g, x, y - 14, 12, 14, 2); g.fill(); } else { ellipse(g, x + 6, y - 6, 7, 6); g.fill(); }
        }
      }
      // Inscription with six symbols
      g.fillStyle = rgba('#000000', 0.25);
      roundRect(g, W * 0.3, H * 0.08, W * 0.4, H * 0.16, 6);
      g.fill();
      g.strokeStyle = rgba('#c9a24a', 0.3);
      g.lineWidth = 1;
      for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(W * 0.34, H * (0.1 + i * 0.015)); g.lineTo(W * 0.66, H * (0.1 + i * 0.015)); g.stroke(); }
      ARTEFACTS.forEach((k, i) => drawSymbol(g, k, W * (0.35 + i * 0.06), H * 0.19, 8, i === 0 ? rgba('#e8c87a', 0.8) : rgba('#c9a24a', 0.45), i === 0 ? 2 : 1.3));
      pillar(g, W * 0.12, 0, H * 0.68, 30, '#4a4038');
      pillar(g, W * 0.88, 0, H * 0.68, 30, '#4a4038');
      // Raised platform and pedestal under the ceiling opening
      ellipse(g, W / 2, H * 0.74, W * 0.32, H * 0.05);
      fillStroke(g, '#4a4038', 1.5);
      ellipse(g, W / 2, H * 0.72, W * 0.3, H * 0.045);
      g.fillStyle = '#3a3430';
      g.fill();
      pedestal(g, W / 2, H * 0.72, W * 0.16, '#5a5048');
      lightBeam(g, W / 2, 0, W / 2, 30, 90, H * 0.74, '#c9d6ff', 0.12);
      if (o.dark) { g.fillStyle = rgba('#000000', 0.55); g.fillRect(0, 0, W, H); }
    },
    anim(g, W, H, t, o) {
      const py = H * 0.72 - W * 0.16 * 0.9 - 9;
      if (o.ruby !== false) drawRuby(g, W / 2, py, 10, { t, glow: o.rubyGlow == null ? 0.25 : o.rubyGlow });
      if (o.firstGlow) glow(g, W * 0.35, H * 0.19, 18, '#ff4a3a', o.firstGlow);
    },
  };

  // The vision: a magnificent kingdom, then darkness.
  P.vision = {
    music: 'wonder', amb: ['sparkles', 12], ground: 0.86,
    draw(g, W, H, o) {
      const d = o.dark ? 1 : 0;
      sky(g, W, H, d ? [0, '#140a14', 0.6, '#3a1a20', 1, '#5a2a20'] : [0, '#6ab0f2', 0.7, '#f6e0a8', 1, '#f2c88a']);
      hills(g, W, H * 0.5, H * 0.1, d ? '#2a2030' : '#8a9ac2', 2, 0.008);
      // Towers of pale stone
      const base = H * 0.56;
      const r = seeded(3);
      for (let i = 0; i < 11; i++) {
        const x = W * (0.08 + i * 0.085);
        const h = H * (0.1 + r() * 0.2);
        const w = 12 + r() * 12;
        g.fillStyle = d ? '#3a3040' : mix('#f2ead6', '#d8ccb0', r());
        g.fillRect(x - w / 2, base - h, w, h);
        g.beginPath(); g.moveTo(x - w / 2 - 3, base - h); g.lineTo(x, base - h - 18); g.lineTo(x + w / 2 + 3, base - h); g.closePath();
        g.fillStyle = d ? '#241c2a' : '#c9a24a';
        g.fill();
      }
      g.fillStyle = d ? '#2a2234' : '#e8dcc0';
      g.fillRect(W * 0.1, base - H * 0.05, W * 0.8, H * 0.05);
      hills(g, W, H * 0.72, H * 0.12, d ? '#1a1420' : '#5a9a4a', 6, 0.01);
      // A river winding through the valley
      g.strokeStyle = d ? '#2a2a3a' : '#7ac2f2';
      g.lineWidth = 10;
      g.beginPath(); g.moveTo(-10, H * 0.8); g.bezierCurveTo(W * 0.3, H * 0.7, W * 0.5, H * 0.9, W + 10, H * 0.76); g.stroke();
      hills(g, W, H * 0.92, H * 0.06, d ? '#0e0a12' : '#3a7a3a', 9, 0.02);
      if (d) {
        for (let i = 0; i < 10; i++) {
          const x = r() * W;
          const y = H * (0.6 + r() * 0.2);
          g.fillStyle = '#0a060c';
          ellipse(g, x, y, 10 + r() * 8, 6 + r() * 4); g.fill();
          ellipse(g, x + 6, y - 8, 5, 4); g.fill();
        }
      }
    },
    anim(g, W, H, t, o) {
      if (o.dark) {
        for (let i = 0; i < 4; i++) {
          const x = W * (0.2 + i * 0.2);
          const k = Math.max(0, Math.sin(t * 2 + i * 1.7));
          glow(g, x, H * 0.5, 50 * k, '#7a2ad0', 0.5 * k);
        }
        if (o.light) {
          glow(g, W / 2, H * 0.42, 90 + Math.sin(t * 3) * 10, '#ff2a2a', 0.6);
          glow(g, W / 2, H * 0.42, 24, '#ffd0c0', 0.8);
        }
      } else {
        for (let i = 0; i < 5; i++) {
          const x = (t * 30 + i * 90) % (W + 40) - 20;
          const y = H * 0.25 + Math.sin(t + i) * 20;
          g.fillStyle = '#ffffff';
          g.beginPath(); g.moveTo(x - 6, y); g.quadraticCurveTo(x - 3, y - 4 - Math.sin(t * 9 + i) * 3, x, y); g.quadraticCurveTo(x + 3, y - 4 - Math.sin(t * 9 + i) * 3, x + 6, y); g.stroke();
          glow(g, x, y, 8, '#b0f0ff', 0.4);
        }
      }
    },
  };

  // An ordinary street in Ashbourne.
  P.street = {
    music: 'home', ground: 0.82,
    draw(g, W, H, o) {
      const tod = o.tod || 'evening';
      sky(g, W, H, todSky(tod), H * 0.66);
      if (tod === 'night') stars(g, W, H * 0.4, 60, 3);
      const r = seeded(8);
      let x = -10;
      while (x < W) {
        const w = 80 + r() * 50;
        house(g, x, H * 0.66, w, H * (0.2 + r() * 0.1), mix('#a8553a', '#c9a27a', r()), '#4a3a3a', Math.floor(r() * 999), { lit: tod !== 'morning' });
        x += w + 6;
      }
      tiles(g, 0, H * 0.66, W, H * 0.34, '#6a665e', 4);
      g.fillStyle = '#8a857a';
      g.fillRect(0, H * 0.66, W, 8);
      tree(g, W * 0.12, H * 0.7, H * 0.3, '#4a3424', tod === 'night' ? '#1a2a2a' : '#4a7a3a', 2);
      g.fillStyle = '#2a2a30';
      g.fillRect(W * 0.8, H * 0.38, 4, H * 0.3);
      if (tod !== 'morning') glow(g, W * 0.8 + 2, H * 0.38, 60, '#ffd27a', 0.6);
      if (tod === 'night') { g.fillStyle = rgba('#05081a', 0.45); g.fillRect(0, 0, W, H); }
    },
  };

  // An inn at the edge of town, and a black carriage.
  P.inn = {
    music: 'dark', amb: ['mist', 6], ground: 0.82,
    draw(g, W, H) {
      sky(g, W, H, [0, '#05081a', 1, '#1a2240'], H * 0.62);
      stars(g, W, H * 0.4, 50, 9);
      house(g, W * 0.12, H * 0.64, W * 0.7, H * 0.28, '#5a4a40', '#2a2024', 12, { stone: true, lit: true });
      g.strokeStyle = '#2a2020'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(W * 0.15, H * 0.42); g.lineTo(W * 0.15, H * 0.46); g.stroke();
      roundRect(g, W * 0.08, H * 0.46, W * 0.14, H * 0.05, 2); fillStroke(g, '#6a4a2a', 1);
      tiles(g, 0, H * 0.64, W, H * 0.36, '#3a3a40', 6);
      // Black carriage with dark windows
      const cx = W * 0.62;
      const cy = H * 0.78;
      roundRect(g, cx - W * 0.2, cy - H * 0.14, W * 0.4, H * 0.12, 8);
      fillStroke(g, '#0e0c12', 1.5);
      g.fillStyle = '#1a1820';
      g.fillRect(cx - W * 0.14, cy - H * 0.12, W * 0.1, H * 0.06);
      g.fillRect(cx + W * 0.04, cy - H * 0.12, W * 0.1, H * 0.06);
      for (const wx of [-0.13, 0.13]) {
        g.beginPath(); g.arc(cx + W * wx, cy, H * 0.035, 0, TAU);
        g.fillStyle = '#0a0a0e'; g.fill();
        g.strokeStyle = '#4a4a52'; g.lineWidth = 2; g.stroke();
      }
      g.fillStyle = rgba('#000000', 0.35);
      g.fillRect(0, 0, W, H);
    },
    anim(g, W, H, t) {
      glow(g, W * 0.15, H * 0.4, 30, '#ffd27a', 0.4);
      glow(g, W * 0.5, H * 0.3, 160, '#7a2ad0', 0.06 + 0.04 * Math.sin(t));
    },
  };

  P.innRoom = {
    music: 'dark', ground: 0.84,
    draw(g, W, H) {
      wallpaper(g, 0, 0, W, H * 0.62, '#3a2e2a', 3, 0);
      planks(g, 0, H * 0.62, W, H * 0.38, '#2a1e16', 4);
      roundRect(g, W * 0.1, H * 0.62, W * 0.8, 12, 3); fillStroke(g, '#4a3020', 1.4);
      // The open travelling case and the black instrument
      roundRect(g, W * 0.2, H * 0.55, W * 0.34, H * 0.07, 3); fillStroke(g, '#2a2228', 1.2);
      roundRect(g, W * 0.2, H * 0.47, W * 0.34, H * 0.08, 3); fillStroke(g, '#3a3036', 1.2);
      roundRect(g, W * 0.58, H * 0.56, W * 0.2, H * 0.06, 4); fillStroke(g, '#0e0c12', 1.2);
      g.fillStyle = '#1e2430';
      g.fillRect(W * 0.6, H * 0.565, W * 0.16, H * 0.045);
      g.fillStyle = rgba('#000000', 0.5);
      g.fillRect(0, 0, W, H);
    },
    anim(g, W, H, t) {
      glow(g, W * 0.15, H * 0.5, 80, '#ffb050', 0.35 + 0.05 * Math.sin(t * 8));
      g.fillStyle = '#ff3a3a';
      g.fillRect(W * 0.61, H * 0.585, W * 0.14, 2);
      glow(g, W * 0.68, H * 0.586, 30, '#ff3a3a', 0.5 + 0.3 * Math.sin(t * 4));
    },
  };

  // Ashbourne's town library.
  P.library = {
    music: 'mystery', amb: ['dust', 16], ground: 0.84,
    draw(g, W, H) {
      g.fillStyle = '#6a5040';
      g.fillRect(0, 0, W, H * 0.64);
      for (const x of [0.05, 0.4, 0.75]) windowFrame(g, W * x, H * 0.04, W * 0.2, H * 0.26, '#3a2a1a', [0, '#d8e8f2', 1, '#f2ead6'], true);
      bookshelf(g, W * 0.02, H * 0.32, W * 0.3, H * 0.3, 41);
      bookshelf(g, W * 0.35, H * 0.32, W * 0.3, H * 0.3, 42);
      bookshelf(g, W * 0.68, H * 0.32, W * 0.3, H * 0.3, 43);
      planks(g, 0, H * 0.64, W, H * 0.36, '#6a4a30', 7);
      // Clock above the entrance
      g.beginPath(); g.arc(W * 0.5, H * 0.025, 12, 0, Math.PI); g.fillStyle = '#efe6d0'; g.fill();
      roundRect(g, W * 0.06, H * 0.76, W * 0.4, 10, 2); fillStroke(g, '#5a3a22', 1.3);
      roundRect(g, W * 0.6, H * 0.72, W * 0.34, H * 0.08, 3); fillStroke(g, '#5a3a22', 1.3);
      for (let i = 0; i < 3; i++) lightBeam(g, W * (0.15 + i * 0.35), H * 0.3, W * (0.2 + i * 0.35), W * 0.18, W * 0.3, H * 0.9, '#fff2c0', 0.1);
    },
  };

  P.footpath = {
    music: 'mystery', amb: ['leaves', 8], ground: 0.82,
    draw(g, W, H) {
      sky(g, W, H, [0, '#7a8ac2', 0.7, '#f2b48a', 1, '#f6d0a0'], H * 0.6);
      treeLine(g, W, H * 0.6, H * 0.12, '#3a4a3a', 5, 24);
      for (let i = 0; i < 4; i++) tree(g, W * (0.1 + i * 0.28), H * 0.66, H * (0.36 + (i % 2) * 0.08), '#3a2a1e', '#3a5a32', 20 + i);
      grass(g, W, H * 0.64, H * 0.36, '#4a6a3a', 3);
      g.fillStyle = '#8a7a5a';
      g.beginPath(); g.moveTo(W * 0.3, H); g.quadraticCurveTo(W * 0.5, H * 0.75, W * 0.55, H * 0.64); g.lineTo(W * 0.65, H * 0.64); g.quadraticCurveTo(W * 0.62, H * 0.8, W * 0.8, H); g.fill();
      g.strokeStyle = '#6a3a1e'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(0, H * 0.7); g.lineTo(W * 0.3, H * 0.66); g.moveTo(0, H * 0.73); g.lineTo(W * 0.3, H * 0.69); g.stroke();
    },
  };

  // The ancient oak that hides the gateway to Eldoria.
  P.oak = {
    music: 'mystery', amb: ['fireflies', 10], ground: 0.86,
    draw(g, W, H) {
      sky(g, W, H, [0, '#3a4a7a', 0.7, '#c98a6a', 1, '#e0a878'], H * 0.6);
      treeLine(g, W, H * 0.58, H * 0.1, '#2a3a2a', 9, 22);
      grass(g, W, H * 0.6, H * 0.4, '#3a5a2e', 6);
      // The oak: a huge trunk, roots like a sleeping giant's fingers
      const cx = W / 2;
      g.fillStyle = '#3a2a1e';
      g.beginPath();
      g.moveTo(cx - W * 0.26, H * 0.74);
      g.bezierCurveTo(cx - W * 0.18, H * 0.6, cx - W * 0.2, H * 0.4, cx - W * 0.16, H * 0.16);
      g.lineTo(cx + W * 0.16, H * 0.16);
      g.bezierCurveTo(cx + W * 0.2, H * 0.4, cx + W * 0.18, H * 0.6, cx + W * 0.26, H * 0.74);
      g.closePath();
      g.fill();
      g.strokeStyle = '#2a1e14';
      g.lineWidth = 2;
      for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(cx + i * W * 0.04, H * 0.2); g.quadraticCurveTo(cx + i * W * 0.05, H * 0.45, cx + i * W * 0.06, H * 0.72); g.stroke(); }
      for (let i = 0; i < 6; i++) {
        const s = i < 3 ? -1 : 1;
        g.strokeStyle = '#3a2a1e';
        g.lineWidth = 14 - (i % 3) * 3;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(cx + s * W * 0.15, H * 0.7);
        g.quadraticCurveTo(cx + s * W * (0.28 + (i % 3) * 0.06), H * 0.74, cx + s * W * (0.36 + (i % 3) * 0.08), H * (0.8 + (i % 3) * 0.04));
        g.stroke();
      }
      const r = seeded(4);
      for (let i = 0; i < 26; i++) {
        g.beginPath();
        g.arc(cx + (r() - 0.5) * W * 0.95, H * (0.02 + r() * 0.2), W * (0.08 + r() * 0.08), 0, TAU);
        g.fillStyle = mix('#2a4a26', '#3a6a32', r());
        g.fill();
      }
      ivy(g, cx - W * 0.14, H * 0.2, W * 0.28, H * 0.16, 7, true);
    },
    anim(g, W, H, t, o) {
      const cx = W / 2;
      const cy = H * 0.5;
      if (o.carving) {
        drawSymbol(g, 'ruby', cx, H * 0.3, 14, o.silver ? '#e8f2ff' : '#7ac8ff', 2);
        glow(g, cx, H * 0.3, 26, o.silver ? '#dfe8ff' : '#6ab0ff', 0.6);
      }
      const k = o.gate || 0;
      if (k > 0) {
        g.save();
        g.beginPath();
        g.moveTo(cx - W * 0.12, H * 0.72);
        g.lineTo(cx - W * 0.12, cy - H * 0.05);
        g.arc(cx, cy - H * 0.05, W * 0.12, Math.PI, 0);
        g.lineTo(cx + W * 0.12, H * 0.72);
        g.closePath();
        g.globalAlpha = Math.min(1, k * 2);
        if (o.open) {
          g.fillStyle = linGrad(g, 0, cy - H * 0.17, 0, H * 0.72, [0, '#f2d88a', 0.45, '#8ac2e8', 0.7, '#5aa04a', 1, '#3a7a3a']);
          g.fill();
          g.clip();
          g.fillStyle = '#e8f0ff';
          g.beginPath(); g.moveTo(cx - W * 0.12, cy + H * 0.02); g.lineTo(cx - W * 0.04, cy - H * 0.06); g.lineTo(cx + W * 0.02, cy); g.lineTo(cx + W * 0.08, cy - H * 0.08); g.lineTo(cx + W * 0.12, cy + H * 0.02); g.fill();
          g.strokeStyle = '#bfe6ff'; g.lineWidth = 3;
          g.beginPath(); g.moveTo(cx - W * 0.12, H * 0.66); g.quadraticCurveTo(cx, H * 0.6, cx + W * 0.12, H * 0.64); g.stroke();
        } else {
          g.fillStyle = '#050510';
          g.fill();
          g.clip();
          for (let i = 0; i < 6; i++) {
            g.strokeStyle = rgba('#3a4a8a', 0.5);
            g.lineWidth = 2;
            g.beginPath();
            g.ellipse(cx, cy + H * 0.05, (W * 0.1 * ((t * 0.3 + i / 6) % 1)), (H * 0.12 * ((t * 0.3 + i / 6) % 1)), 0, 0, TAU);
            g.stroke();
          }
        }
        g.restore();
        if (o.open) {
          glow(g, cx, cy, W * 0.4, '#ffe8b0', 0.35);
        }
        for (let i = 0; i < 14; i++) {
          const a = t * (o.open ? 0.6 : 2) + (i / 14) * TAU;
          glow(g, cx + Math.cos(a) * W * 0.14, cy + Math.sin(a) * H * 0.16, 6, o.open ? '#ffd36b' : '#9ad0ff', 0.8 * k);
        }
      }
    },
  };

  // Eldoria: a wide valley for walking along.
  P.valley = {
    music: 'wonder', amb: ['sparkles', 14], ground: 0.82, wide: 3,
    draw(g, W, H, o) {
      const eve = o.tod === 'evening';
      sky(g, W, H, eve ? [0, '#4a5a9a', 0.6, '#f2a878', 1, '#f6d0a0'] : [0, '#5aa8f2', 0.6, '#cfe8ff', 1, '#fff0c8'], H * 0.6);
      // Crystal mountains
      const r = seeded(17);
      for (let i = 0; i < 14; i++) {
        const x = (i / 13) * W;
        const h = H * (0.18 + r() * 0.14);
        const w = W * 0.06 + r() * W * 0.04;
        g.beginPath();
        g.moveTo(x - w, H * 0.5);
        g.lineTo(x, H * 0.5 - h);
        g.lineTo(x + w, H * 0.5);
        g.fillStyle = mix('#8a9ac8', '#b0b8e0', r());
        g.fill();
        g.beginPath();
        g.moveTo(x - w * 0.3, H * 0.5 - h * 0.7);
        g.lineTo(x, H * 0.5 - h);
        g.lineTo(x + w * 0.3, H * 0.5 - h * 0.7);
        g.fillStyle = '#f2f6ff';
        g.fill();
        glow(g, x, H * 0.5 - h, 14, ['#ff9ad0', '#9ad0ff', '#c0ffb0'][i % 3], 0.6);
      }
      hills(g, W, H * 0.58, H * 0.07, '#7ab06a', 4, 0.004);
      // Towers and shining buildings in the distance
      for (let i = 0; i < 6; i++) {
        const x = W * (0.38 + i * 0.025);
        const h = H * (0.06 + r() * 0.06);
        g.fillStyle = '#f2ead6';
        g.fillRect(x, H * 0.55 - h, 8, h);
        g.beginPath(); g.moveTo(x - 2, H * 0.55 - h); g.lineTo(x + 4, H * 0.55 - h - 10); g.lineTo(x + 10, H * 0.55 - h); g.fillStyle = '#6a9ad8'; g.fill();
      }
      hills(g, W, H * 0.66, H * 0.06, '#5a9a4a', 8, 0.005);
      grass(g, W, H * 0.66, H * 0.34, '#4a8a3a', 12);
      // The river, sparkling, under a wooden bridge
      g.fillStyle = linGrad(g, 0, H * 0.76, 0, H * 0.9, [0, '#7ad0f2', 1, '#3a8ac2']);
      g.beginPath();
      g.moveTo(W * 0.4, H);
      g.bezierCurveTo(W * 0.42, H * 0.85, W * 0.48, H * 0.75, W * 0.46, H * 0.66);
      g.lineTo(W * 0.5, H * 0.66);
      g.bezierCurveTo(W * 0.54, H * 0.75, W * 0.52, H * 0.85, W * 0.56, H);
      g.fill();
      // Bridge
      g.fillStyle = '#8a5a34';
      g.fillRect(W * 0.39, H * 0.8, W * 0.19, 10);
      g.fillStyle = '#6a4428';
      for (let i = 0; i < 6; i++) g.fillRect(W * (0.395 + i * 0.035), H * 0.75, 5, H * 0.05);
      g.fillRect(W * 0.39, H * 0.75, W * 0.19, 5);
      // Silver-trunk trees with blue leaves, trees of glowing flowers
      for (let i = 0; i < 12; i++) {
        const x = W * (0.02 + i * 0.085) + r() * 20;
        if (x > W * 0.37 && x < W * 0.6) continue;
        const silver = i % 2 === 0;
        tree(g, x, H * 0.7 + r() * 10, H * (0.22 + r() * 0.1), silver ? '#d8dde6' : '#6a4a34', silver ? '#4a8ad8' : '#5aa04a', 50 + i, { glowFruit: silver ? null : '#ffd0f0' });
      }
      // The clearing with floating carriages at the far end
      g.fillStyle = '#9a8a5a';
      g.beginPath(); g.ellipse(W * 0.86, H * 0.86, W * 0.12, H * 0.06, 0, 0, TAU); g.fill();
      // Path
      g.fillStyle = rgba('#c9b07a', 0.8);
      g.beginPath();
      g.moveTo(0, H * 0.86);
      g.bezierCurveTo(W * 0.2, H * 0.82, W * 0.3, H * 0.88, W * 0.39, H * 0.84);
      g.lineTo(W * 0.58, H * 0.84);
      g.bezierCurveTo(W * 0.7, H * 0.88, W * 0.8, H * 0.83, W, H * 0.86);
      g.lineTo(W, H * 0.92);
      g.bezierCurveTo(W * 0.8, H * 0.89, W * 0.7, H * 0.94, W * 0.58, H * 0.9);
      g.lineTo(W * 0.39, H * 0.9);
      g.bezierCurveTo(W * 0.3, H * 0.94, W * 0.2, H * 0.88, 0, H * 0.92);
      g.fill();
      // Glowing flowers
      for (let i = 0; i < 60; i++) {
        const x = r() * W;
        const y = H * (0.7 + r() * 0.28);
        g.fillStyle = ['#ff9ad0', '#ffd36b', '#9ad0ff', '#ffffff'][i % 4];
        g.beginPath(); g.arc(x, y, 2, 0, TAU); g.fill();
      }
      if (eve) { g.fillStyle = rgba('#ff9a6a', 0.1); g.fillRect(0, 0, W, H); }
    },
    anim(g, W, H, t) {
      // Points of light on the river
      for (let i = 0; i < 12; i++) {
        const k = (t * 0.2 + i / 12) % 1;
        glow(g, W * (0.46 + Math.sin(i) * 0.02), H * (0.66 + k * 0.34), 5, '#ffffff', 0.6 * Math.sin(k * Math.PI));
      }
    },
  };

  // The clearing with floating carriages.
  P.clearing = {
    music: 'wonder', amb: ['sparkles', 12], ground: 0.82,
    draw(g, W, H, o) {
      sky(g, W, H, [0, '#6ab0f2', 0.7, '#dff0ff', 1, '#fff2d0'], H * 0.6);
      hills(g, W, H * 0.56, H * 0.08, o.cloud ? '#5a6a6a' : '#8ab07a', 3, 0.006);
      treeLine(g, W, H * 0.58, H * 0.1, '#4a7a3a', 4, 26);
      grass(g, W, H * 0.6, H * 0.4, '#5a9a4a', 5);
      g.fillStyle = '#b8a06a';
      ellipse(g, W / 2, H * 0.84, W * 0.6, H * 0.1); g.fill();
      for (let i = 0; i < 3; i++) tree(g, W * (0.06 + i * 0.44), H * 0.66, H * 0.3, '#6a4a34', '#5aa04a', 70 + i, { glowFruit: '#ffe08a' });
      // Bushes
      for (let i = 0; i < 5; i++) { ellipse(g, W * (0.05 + i * 0.22), H * 0.66, 26, 16); g.fillStyle = '#3a7a3a'; g.fill(); }
    },
    anim(g, W, H, t, o) {
      // Floating carriages
      for (let i = 0; i < 2; i++) {
        const x = W * (0.2 + i * 0.6);
        const y = H * (0.68 + i * 0.03) + Math.sin(t * 1.5 + i) * 3;
        g.fillStyle = rgba('#000000', 0.15);
        ellipse(g, x, H * (0.76 + i * 0.03), 36, 5); g.fill();
        roundRect(g, x - 34, y - 26, 68, 30, 8);
        fillStroke(g, i ? '#8a5a34' : '#6a4a8a', 1.5);
        g.fillStyle = '#e8d6b0';
        g.fillRect(x - 24, y - 20, 18, 12);
        g.fillRect(x + 6, y - 20, 18, 12);
        glow(g, x, y + 6, 20, '#9ad0ff', 0.5);
      }
      if (o.cloud) {
        for (let i = 0; i < 5; i++) glow(g, W * (0.7 + i * 0.06), H * (0.42 + Math.sin(t + i) * 0.01), 50, '#1a0a20', 0.35);
      }
    },
  };

  // Professor Alaric's tower, outside.
  P.towerExt = {
    music: 'tower', amb: ['fireflies', 12], ground: 0.84,
    draw(g, W, H, o) {
      const night = o.tod === 'night';
      sky(g, W, H, night ? [0, '#0a1030', 1, '#2a2a5a'] : [0, '#3a4a8a', 0.6, '#d98a6a', 1, '#f2c08a'], H * 0.7);
      if (night) stars(g, W, H * 0.5, 80, 6);
      hills(g, W, H * 0.66, H * 0.06, night ? '#1a2a2a' : '#4a6a4a', 7, 0.006);
      const cx = W / 2;
      const tw = W * 0.3;
      const top = H * 0.12;
      g.fillStyle = '#7a7268';
      g.fillRect(cx - tw / 2, top, tw, H * 0.6);
      stoneWall(g, cx - tw / 2, top, tw, H * 0.6, '#7a7268', 21, 24, 13);
      g.fillStyle = linGrad(g, cx - tw / 2, 0, cx + tw / 2, 0, [0, rgba('#000000', 0.35), 0.5, rgba('#000000', 0), 1, rgba('#000000', 0.45)]);
      g.fillRect(cx - tw / 2, top, tw, H * 0.6);
      g.beginPath(); g.moveTo(cx - tw / 2 - 10, top); g.lineTo(cx, top - H * 0.14); g.lineTo(cx + tw / 2 + 10, top); g.closePath();
      g.fillStyle = '#3a3a5a'; g.fill();
      for (let i = 0; i < 3; i++) {
        const wy = top + H * (0.06 + i * 0.15);
        windowFrame(g, cx - 10, wy, 20, 30, '#4a3a2a', [0, '#ffd98a', 1, '#f2b04a'], true);
        drawSymbol(g, 'protection', cx - 24, wy + 14, 6, '#e8d6a8', 1);
        drawSymbol(g, 'passage', cx + 24, wy + 14, 6, '#e8d6a8', 1);
      }
      roundRect(g, cx - 22, H * 0.6, 44, H * 0.12, 4);
      fillStroke(g, '#5a3a20', 1.5);
      drawSymbol(g, 'ruby', cx, H * 0.64, 8, '#d8dde6', 1.4);
      grass(g, W, H * 0.72, H * 0.28, night ? '#1a3a2a' : '#4a7a3a', 9);
      for (const x of [0.08, 0.88]) tree(g, W * x, H * 0.78, H * 0.38, '#3a2a1e', night ? '#1e3a2a' : '#3a6a32', x * 100);
      if (night) { g.fillStyle = rgba('#05081a', 0.35); g.fillRect(0, 0, W, H); }
    },
    anim(g, W, H, t, o) {
      glow(g, W / 2, H * 0.04, 50, '#ffd36b', 0.5 + 0.2 * Math.sin(t * 2));
      for (let i = 0; i < 3; i++) glow(g, W / 2, H * (0.2 + i * 0.15), 26, '#ffcf6a', 0.35);
      if (o.attack) {
        const k = Math.max(0, Math.sin(t * 3));
        g.strokeStyle = rgba('#ffd36b', 0.5 * k);
        g.lineWidth = 2;
        g.beginPath(); g.ellipse(W / 2, H * 0.42, W * 0.3, H * 0.36, 0, 0, TAU); g.stroke();
      }
    },
  };

  // Inside the tower: a magnificent curling staircase, floating lamps.
  P.towerHall = {
    music: 'tower', amb: ['motes', 14], ground: 0.84,
    draw(g, W, H, o) {
      g.fillStyle = '#5a4a3e';
      g.fillRect(0, 0, W, H * 0.64);
      stoneWall(g, 0, 0, W, H * 0.64, '#5a4a3e', 41, 36, 18);
      g.fillStyle = rgba('#000000', 0.25); g.fillRect(0, 0, W, H * 0.64);
      // The circular window overlooking the valley
      g.save();
      g.beginPath(); g.arc(W / 2, H * 0.2, W * 0.15, 0, TAU);
      g.fillStyle = linGrad(g, 0, H * 0.06, 0, H * 0.35, o.tod === 'night' ? [0, '#0a1030', 1, '#2a3a6a'] : [0, '#7ab0e6', 0.6, '#f2c48a', 1, '#5a8a4a']);
      g.fill();
      g.clip();
      if (o.tod === 'night') stars(g, W, H * 0.4, 30, 3);
      hills(g, W, H * 0.3, H * 0.04, o.tod === 'night' ? '#0a1a1a' : '#4a7a3a', 3, 0.02);
      g.restore();
      g.lineWidth = 6; g.strokeStyle = '#3a2a1e'; g.beginPath(); g.arc(W / 2, H * 0.2, W * 0.15, 0, TAU); g.stroke();
      g.lineWidth = 3; g.beginPath(); g.moveTo(W * 0.35, H * 0.2); g.lineTo(W * 0.65, H * 0.2); g.moveTo(W / 2, H * 0.2 - W * 0.15); g.lineTo(W / 2, H * 0.2 + W * 0.15); g.stroke();
      // Staircase curling up the wall
      for (let i = 0; i < 14; i++) {
        const a = i / 14;
        const x = W * (0.95 - a * 0.25) - Math.sin(a * 3) * W * 0.05;
        const y = H * (0.62 - a * 0.6);
        g.fillStyle = shade('#7a5a3e', -a * 0.4);
        g.fillRect(x - 22, y, 44, 8);
      }
      bookshelf(g, W * 0.02, H * 0.3, W * 0.2, H * 0.32, 44);
      tiles(g, 0, H * 0.64, W, H * 0.36, '#6a5a4a', 41);
      g.fillStyle = radGrad(g, W / 2, H * 0.8, 10, W * 0.5, [0, rgba('#7a2a2a', 0.5), 1, rgba('#7a2a2a', 0)]);
      ellipse(g, W / 2, H * 0.82, W * 0.45, H * 0.08); g.fill();
      // Table with a bowl of golden biscuits
      roundRect(g, W * 0.06, H * 0.68, W * 0.26, 8, 2); fillStroke(g, '#6a4428', 1.3);
      g.fillStyle = '#4a2e1a'; g.fillRect(W * 0.08, H * 0.68 + 8, 5, H * 0.08); g.fillRect(W * 0.28, H * 0.68 + 8, 5, H * 0.08);
      ellipse(g, W * 0.19, H * 0.67, 18, 6); fillStroke(g, '#c9d6e0', 1.1);
      for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(W * 0.16 + i * 7, H * 0.66, 3.5, 0, TAU); g.fillStyle = '#e0a84a'; g.fill(); }
    },
    anim(g, W, H, t) {
      for (let i = 0; i < 5; i++) floatLamp(g, W * (0.15 + i * 0.18), H * (0.08 + (i % 2) * 0.06), t, i);
    },
  };

  P.towerLibrary = {
    music: 'tower', amb: ['motes', 12], ground: 0.86,
    draw(g, W, H, o) {
      g.fillStyle = '#3a2a20';
      g.fillRect(0, 0, W, H * 0.66);
      bookshelf(g, W * 0.0, H * 0.02, W * 0.32, H * 0.62, 51, '#6a4428');
      bookshelf(g, W * 0.34, H * 0.02, W * 0.32, H * 0.62, 52, '#6a4428');
      bookshelf(g, W * 0.68, H * 0.02, W * 0.32, H * 0.62, 53, '#6a4428');
      g.fillStyle = '#5a3a24';
      g.fillRect(0, H * 0.3, W, 6);
      g.strokeStyle = '#7a5a3a'; g.lineWidth = 3;
      for (const x of [0.3, 0.64]) { g.beginPath(); g.moveTo(W * x, H * 0.04); g.lineTo(W * x + 14, H * 0.64); g.moveTo(W * x + 14, H * 0.04); g.lineTo(W * x + 28, H * 0.64); g.stroke(); for (let k = 0; k < 10; k++) { g.beginPath(); g.moveTo(W * x + k * 1.4, H * (0.06 + k * 0.06)); g.lineTo(W * x + 14 + k * 1.4, H * (0.06 + k * 0.06)); g.stroke(); } }
      planks(g, 0, H * 0.66, W, H * 0.34, '#5a3a24', 51);
      // Desk with the map, or the long table
      roundRect(g, W * 0.2, H * 0.72, W * 0.6, 12, 3); fillStroke(g, '#6a4428', 1.5);
      g.fillStyle = '#4a2e1a'; g.fillRect(W * 0.23, H * 0.72 + 12, 8, H * 0.12); g.fillRect(W * 0.75, H * 0.72 + 12, 8, H * 0.12);
      if (o.map) {
        g.save(); g.translate(W / 2, H * 0.71); g.rotate(0.03);
        g.fillStyle = '#e8d8b0'; g.fillRect(-W * 0.22, -10, W * 0.44, 12);
        g.fillStyle = '#4a7a3a'; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(-W * 0.1 + i * 6, -5, 3, 0, TAU); g.fill(); }
        drawSilverLeaf(g, -W * 0.08, -4, 3, 0);
        g.restore();
      }
      // The snoring book on its stand
      g.fillStyle = '#4a2e1a'; g.fillRect(W * 0.86, H * 0.7, 6, H * 0.12);
      drawBook(g, W * 0.8, H * 0.66, 40, 26, '#6a2a3a');
    },
    anim(g, W, H, t) {
      for (let i = 0; i < 4; i++) {
        const x = W * (0.15 + i * 0.22) + Math.sin(t * 0.7 + i) * 10;
        const y = H * (0.36 + Math.sin(t + i * 2) * 0.03);
        drawBook(g, x, y, 22, 16, ['#2f4f8a', '#8a2f2f', '#2f7a4f', '#8a6a2f'][i]);
        glow(g, x + 11, y + 8, 22, '#ffe8a0', 0.2);
      }
      const z = (t * 0.5) % 1;
      g.fillStyle = rgba('#e8d6a8', 1 - z);
      g.font = `${10 + z * 6}px Georgia, serif`;
      g.fillText('z', W * 0.88 + z * 10, H * 0.64 - z * 30);
      for (let i = 0; i < 3; i++) floatLamp(g, W * (0.2 + i * 0.3), H * 0.06, t, i);
    },
  };

  // The chamber of instruments, and the circular energy detector.
  P.instruments = {
    music: 'tower', amb: ['motes', 10], ground: 0.86,
    draw(g, W, H) {
      stoneWall(g, 0, 0, W, H * 0.64, '#4a4048', 61, 34, 17);
      g.fillStyle = rgba('#000000', 0.3); g.fillRect(0, 0, W, H * 0.64);
      tiles(g, 0, H * 0.64, W, H * 0.36, '#4a4048', 62);
      for (const [x, w] of [[0.02, 0.3], [0.68, 0.3]]) {
        roundRect(g, W * x, H * 0.52, W * w, 10, 2); fillStroke(g, '#6a4428', 1.3);
        g.fillStyle = '#4a2e1a'; g.fillRect(W * x + 6, H * 0.52 + 10, 6, H * 0.12); g.fillRect(W * (x + w) - 12, H * 0.52 + 10, 6, H * 0.12);
      }
      // Telescope
      g.save(); g.translate(W * 0.85, H * 0.48); g.rotate(-0.6);
      roundRect(g, -6, -40, 12, 50, 4); fillStroke(g, '#c9a24a', 1.2); g.restore();
      // The big table with the detector
      roundRect(g, W * 0.3, H * 0.66, W * 0.4, 12, 3); fillStroke(g, '#6a4428', 1.5);
      g.fillStyle = '#4a2e1a'; g.fillRect(W * 0.33, H * 0.66 + 12, 8, H * 0.12); g.fillRect(W * 0.65, H * 0.66 + 12, 8, H * 0.12);
    },
    anim(g, W, H, t, o) {
      // Glass spheres of swirling mist
      for (let i = 0; i < 3; i++) {
        const x = W * (0.07 + i * 0.1);
        const y = H * 0.49;
        g.beginPath(); g.arc(x, y, 11, 0, TAU);
        g.fillStyle = rgba('#cfe0ff', 0.25); g.fill();
        g.strokeStyle = rgba('#ffffff', 0.5); g.lineWidth = 1; g.stroke();
        glow(g, x + Math.sin(t * 2 + i) * 4, y + Math.cos(t * 1.6 + i) * 4, 12, ['#9ad0ff', '#d09aff', '#9affc0'][i], 0.6);
      }
      // Brass devices with moving needles
      for (let i = 0; i < 2; i++) {
        const x = W * (0.74 + i * 0.1);
        const y = H * 0.48;
        g.beginPath(); g.arc(x, y, 10, Math.PI, 0); g.fillStyle = '#c9a24a'; g.fill();
        g.strokeStyle = '#2a1a10'; g.lineWidth = 1.5;
        const a = Math.PI + 0.5 + (Math.sin(t * 2 + i * 2) * 0.5 + 0.5) * 2.1;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9); g.stroke();
      }
      // The energy detector: crystals around a disc, a dark patch to the east
      const cx = W / 2;
      const cy = H * 0.6;
      g.save();
      g.translate(cx, cy);
      g.scale(1, 0.5);
      g.beginPath(); g.arc(0, 0, W * 0.16, 0, TAU);
      g.fillStyle = '#1a2040'; g.fill();
      g.strokeStyle = '#c9a24a'; g.lineWidth = 3; g.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        glow(g, Math.cos(a) * W * 0.16, Math.sin(a) * W * 0.16, 8, '#7ac8ff', 0.6);
      }
      const k = (t * 0.6) % 1;
      g.strokeStyle = rgba('#7ac8ff', 1 - k); g.lineWidth = 2;
      g.beginPath(); g.arc(0, 0, W * 0.15 * k, 0, TAU); g.stroke();
      const patch = o.patch || 0;
      if (patch > 0) {
        g.fillStyle = rgba('#05000a', 0.85);
        ellipse(g, W * 0.07, 0, W * 0.04 + patch * W * 0.06, W * 0.04 + patch * W * 0.05);
        g.fill();
        glow(g, W * 0.07, 0, W * 0.06 * (1 + patch), '#7a2ad0', 0.4);
      }
      g.restore();
    },
  };

  // The paintings of Eldoria's past.
  P.gallery = {
    music: 'tower', amb: ['motes', 10], ground: 0.86,
    draw(g, W, H) {
      wallpaper(g, 0, 0, W, H * 0.64, '#5a2a2a', 3, 0);
      planks(g, 0, H * 0.64, W, H * 0.36, '#4a2e1a', 71);
      const frames = [[0.04, 0.06, 0.42, 0.22], [0.54, 0.06, 0.42, 0.22], [0.2, 0.33, 0.6, 0.26]];
      frames.forEach(([x, y, w, h], i) => {
        const fx = W * x; const fy = H * y; const fw = W * w; const fh = H * h;
        g.save();
        g.beginPath(); g.rect(fx, fy, fw, fh); g.clip();
        if (i === 0) {
          sky(g, W, H, [0, '#7ab0e6', 1, '#f2e0b0']);
          g.save(); g.translate(fx, fy); g.scale(fw / W, fh / H);
          P.vision.draw(g, W, H, {});
          g.restore();
        } else if (i === 1) {
          g.fillStyle = linGrad(g, 0, fy, 0, fy + fh, [0, '#1a0a14', 1, '#5a2a1a']);
          g.fillRect(fx, fy, fw, fh);
          for (let k = 0; k < 6; k++) { g.fillStyle = '#0a0608'; ellipse(g, fx + fw * (0.6 + k * 0.07), fy + fh * (0.6 + (k % 2) * 0.1), 10, 14); g.fill(); }
          g.fillStyle = rgba('#ffd36b', 0.5);
          g.fillRect(fx + fw * 0.45, fy, 4, fh);
          for (let k = 0; k < 4; k++) { g.fillStyle = '#e8d6b0'; g.fillRect(fx + fw * (0.1 + k * 0.08), fy + fh * 0.6, 6, fh * 0.25); }
          glow(g, fx + fw * 0.3, fy + fh * 0.35, 20, '#ff2a2a', 0.9);
          g.strokeStyle = rgba('#ffcf6a', 0.5); g.lineWidth = 1.5;
          g.beginPath(); g.arc(fx + fw * 0.3, fy + fh * 0.6, fw * 0.25, Math.PI, 0); g.stroke();
        } else {
          g.fillStyle = linGrad(g, 0, fy, 0, fy + fh, [0, '#2a2030', 1, '#4a3a3a']);
          g.fillRect(fx, fy, fw, fh);
          g.fillStyle = '#5a4a40';
          g.fillRect(fx + fw * 0.4, fy + fh * 0.55, fw * 0.2, fh * 0.35);
          drawRuby(g, fx + fw * 0.5, fy + fh * 0.48, 7, { t: 0, glow: 0.8 });
          symbolRing(g, fx + fw * 0.5, fy + fh * 0.45, fh * 0.32, 6, '#ffd36b');
          for (let k = 0; k < 6; k++) { const s = k < 3 ? -1 : 1; g.fillStyle = ['#3a5a8a', '#6a3a5a', '#3a6a5a'][k % 3]; roundRect(g, fx + fw * 0.5 + s * fw * (0.18 + (k % 3) * 0.08), fy + fh * 0.5, 12, fh * 0.42, 5); g.fill(); }
        }
        g.restore();
        g.lineWidth = 8;
        g.strokeStyle = '#c9a24a';
        g.strokeRect(fx, fy, fw, fh);
        g.lineWidth = 2;
        g.strokeStyle = '#7a5a2a';
        g.strokeRect(fx - 4, fy - 4, fw + 8, fh + 8);
      });
    },
    anim(g, W, H, t, o) {
      if (o.hi != null) {
        const f = [[0.04, 0.06, 0.42, 0.22], [0.54, 0.06, 0.42, 0.22], [0.2, 0.33, 0.6, 0.26]][o.hi];
        g.strokeStyle = rgba('#fff2c0', 0.5 + 0.3 * Math.sin(t * 4));
        g.lineWidth = 3;
        g.strokeRect(W * f[0] - 8, H * f[1] - 8, W * f[2] + 16, H * f[3] + 16);
      }
    },
  };

  // The small room at the top of the tower where the prophecy is kept.
  P.prophecy = {
    music: 'tower', amb: ['motes', 10], ground: 0.86,
    draw(g, W, H) {
      stoneWall(g, 0, 0, W, H * 0.64, '#4a3e36', 81, 30, 15);
      g.fillStyle = rgba('#000000', 0.45); g.fillRect(0, 0, W, H * 0.64);
      tiles(g, 0, H * 0.64, W, H * 0.36, '#3e342e', 81);
      roundRect(g, W * 0.02, H * 0.3, W * 0.2, H * 0.34, 3); fillStroke(g, '#5a3a24', 1.3);
      roundRect(g, W * 0.78, H * 0.3, W * 0.2, H * 0.34, 3); fillStroke(g, '#5a3a24', 1.3);
      windowFrame(g, W * 0.44, H * 0.06, W * 0.12, H * 0.16, '#3a2a1a', [0, '#1a1a40', 1, '#4a3a6a'], true);
      // Glass case on a carved pedestal
      g.fillStyle = '#5a4a40';
      g.fillRect(W * 0.4, H * 0.58, W * 0.2, H * 0.14);
      carvings(g, W * 0.4, H * 0.58, W * 0.2, H * 0.14, 3, rgba('#c9a24a', 0.3));
      roundRect(g, W * 0.36, H * 0.46, W * 0.28, H * 0.12, 3);
      g.fillStyle = rgba('#cfe0f0', 0.18); g.fill();
      g.strokeStyle = rgba('#ffffff', 0.5); g.lineWidth = 1.5; g.stroke();
      roundRect(g, W * 0.4, H * 0.52, W * 0.2, 12, 6);
      fillStroke(g, '#e8d6a8', 1);
      g.fillStyle = '#c9ced6'; g.fillRect(W * 0.49, H * 0.52, 6, 12);
    },
    anim(g, W, H, t) {
      floatLamp(g, W * 0.5, H * 0.32, t, 0);
      glow(g, W * 0.5, H * 0.53, 40, '#ffd36b', 0.2 + 0.1 * Math.sin(t * 2));
    },
  };

  // The courtyard behind the tower where Leo trains.
  P.yard = {
    music: 'tower', amb: ['leaves', 4], ground: 0.86,
    draw(g, W, H) {
      sky(g, W, H, [0, '#7ab8f2', 1, '#e0f0ff'], H * 0.3);
      stoneWall(g, 0, H * 0.12, W, H * 0.5, '#8a8070', 91, 30, 15);
      ivy(g, 0, H * 0.12, W, H * 0.25, 91, false);
      tiles(g, 0, H * 0.62, W, H * 0.38, '#9a9284', 91);
      // Circular platform with markings
      ellipse(g, W * 0.5, H * 0.86, W * 0.42, H * 0.07);
      fillStroke(g, '#b0a898', 1.5);
      g.save(); g.translate(W * 0.5, H * 0.86); g.scale(1, 0.17);
      g.strokeStyle = rgba('#7a6a5a', 0.7); g.lineWidth = 3;
      g.beginPath(); g.arc(0, 0, W * 0.34, 0, TAU); g.stroke();
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; drawSymbol(g, ['protection', 'passage', 'ruby', 'eye'][i % 4], Math.cos(a) * W * 0.38, Math.sin(a) * W * 0.38, 10, rgba('#5a4a3a', 0.8), 3); }
      g.restore();
      // Stone bench and small table
      roundRect(g, W * 0.04, H * 0.66, W * 0.24, 10, 2); fillStroke(g, '#7a7264', 1.3);
      g.fillStyle = '#6a6254'; g.fillRect(W * 0.06, H * 0.66 + 10, 10, 20); g.fillRect(W * 0.24, H * 0.66 + 10, 10, 20);
    },
  };

  // The entrance to the Enchanted Forest.
  P.forestGate = {
    music: 'forest', amb: ['fireflies', 16], ground: 0.86,
    draw(g, W, H) {
      sky(g, W, H, [0, '#2a5a3a', 1, '#8ac27a'], H * 0.6);
      treeLine(g, W, H * 0.5, H * 0.2, '#1e3a24', 11, 20);
      treeLine(g, W, H * 0.6, H * 0.14, '#2a4a2e', 12, 24);
      for (let i = 0; i < 4; i++) lightBeam(g, W * (0.2 + i * 0.2), 0, W * (0.25 + i * 0.2), 10, 50, H * 0.85, '#fff2a0', 0.16);
      grass(g, W, H * 0.66, H * 0.34, '#3a6a32', 11);
      g.fillStyle = '#7a6a4a';
      g.beginPath(); g.moveTo(W * 0.35, H); g.quadraticCurveTo(W * 0.46, H * 0.75, W * 0.48, H * 0.62); g.lineTo(W * 0.54, H * 0.62); g.quadraticCurveTo(W * 0.56, H * 0.75, W * 0.7, H); g.fill();
      // Two enormous guardian trees with silver markings
      for (const s of [-1, 1]) {
        const x = W / 2 + s * W * 0.3;
        g.fillStyle = '#3a2a1e';
        g.beginPath();
        g.moveTo(x - W * 0.12, H * 0.9);
        g.bezierCurveTo(x - W * 0.08, H * 0.5, x - W * 0.07, H * 0.2, x - W * 0.06, 0);
        g.lineTo(x + W * 0.06, 0);
        g.bezierCurveTo(x + W * 0.07, H * 0.2, x + W * 0.08, H * 0.5, x + W * 0.12, H * 0.9);
        g.fill();
        for (let k = 0; k < 4; k++) drawSymbol(g, ['protection', 'passage', 'leaf', 'eye'][k], x, H * (0.2 + k * 0.13), 9, '#d8e2f0', 1.4);
      }
    },
    anim(g, W, H, t) {
      for (let s = -1; s <= 1; s += 2) for (let k = 0; k < 4; k++) glow(g, W / 2 + s * W * 0.3, H * (0.2 + k * 0.13), 16, '#cfe0ff', 0.3 + 0.3 * Math.sin(t * 2 + k + s));
      for (let i = 0; i < 3; i++) {
        const x = (t * 40 + i * 120) % (W + 60) - 30;
        const y = H * (0.3 + i * 0.08) + Math.sin(t * 3 + i) * 10;
        g.fillStyle = '#5ab0ff';
        ellipse(g, x, y, 5, 3); g.fill();
        g.beginPath(); g.moveTo(x - 2, y); g.lineTo(x - 6, y - 5 * Math.abs(Math.sin(t * 20 + i))); g.lineTo(x + 2, y); g.fill();
      }
    },
  };

  // Where three paths meet, and the stone with guardian symbols.
  P.crossroads = {
    music: 'forest', amb: ['fireflies', 14], ground: 0.86,
    draw(g, W, H) {
      sky(g, W, H, [0, '#1e3a24', 1, '#4a7a4a'], H * 0.6);
      treeLine(g, W, H * 0.55, H * 0.25, '#14281a', 13, 18);
      grass(g, W, H * 0.6, H * 0.4, '#2e5a2a', 13);
      g.fillStyle = '#6a5a40';
      for (const [x0, x1] of [[0.0, 0.2], [0.45, 0.55], [0.8, 1.0]]) {
        g.beginPath(); g.moveTo(W / 2 - 20, H * 0.92); g.lineTo(W * x0, H * 0.6); g.lineTo(W * x1, H * 0.6); g.lineTo(W / 2 + 20, H * 0.92); g.fill();
      }
      ellipse(g, W / 2, H * 0.9, W * 0.3, H * 0.06); g.fill();
    },
    anim(g, W, H, t, o) {
      if (o.paths) {
        const cols = ['#5aff7a', '#5ab0ff', '#b05aff'];
        [[0.1], [0.5], [0.9]].forEach(([x], i) => glow(g, W * x, H * 0.62, 50, cols[i], 0.45 + 0.2 * Math.sin(t * 3 + i)));
      }
      // The stone, split if the forest has moved
      const sx = W / 2;
      const sy = H * 0.8;
      const split = o.split ? 6 : 0;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(sx + s * split, sy);
        g.lineTo(sx + s * (split + 26), sy);
        g.lineTo(sx + s * (split + 20), sy - 46);
        g.lineTo(sx + s * split, sy - 52);
        g.closePath();
        fillStroke(g, '#7a7a74', 1.5);
      }
      drawSymbol(g, 'protection', sx - 12, sy - 34, 7, '#d8e2f0', 1.3);
      drawSymbol(g, 'passage', sx + 12, sy - 34, 7, '#d8e2f0', 1.3);
      drawSymbol(g, 'leaf', sx, sy - 14, 8, '#d8e2f0', 1.3);
      if (o.split) glow(g, sx, sy - 26, 30, '#ffffff', 0.4);
    },
  };

  // Deep in the forest, where the trees stand so close that little light reaches the ground.
  P.darkwood = {
    music: 'forest', amb: ['motes', 10], ground: 0.86,
    draw(g, W, H) {
      sky(g, W, H, [0, '#060a08', 1, '#12201a']);
      const r = seeded(101);
      for (let layer = 0; layer < 3; layer++) {
        for (let i = 0; i < 7; i++) {
          const x = r() * W;
          const w = 20 + layer * 14 + r() * 20;
          g.fillStyle = mix('#0a120e', '#1e2a22', layer * 0.4);
          g.beginPath();
          g.moveTo(x - w, H);
          g.bezierCurveTo(x - w * 0.5, H * 0.6, x - w * 0.8 + Math.sin(i) * 20, H * 0.3, x - w * 0.3, -10);
          g.lineTo(x + w * 0.3, -10);
          g.bezierCurveTo(x + w * 0.6, H * 0.3, x + w * 0.5, H * 0.6, x + w, H);
          g.fill();
        }
      }
      g.fillStyle = '#0e1a12';
      g.fillRect(0, H * 0.82, W, H);
      // Giant mushrooms
      for (const [x, s] of [[0.18, 1], [0.8, 1.2], [0.55, 0.8]]) {
        const mx = W * x;
        const my = H * 0.86;
        g.fillStyle = '#d8ccb0';
        g.fillRect(mx - 6 * s, my - 40 * s, 12 * s, 40 * s);
        ellipse(g, mx, my - 40 * s, 32 * s, 16 * s);
        g.fillStyle = '#6a3a7a'; g.fill();
        for (let k = 0; k < 5; k++) { g.fillStyle = '#e8d8ff'; g.beginPath(); g.arc(mx - 20 * s + k * 10 * s, my - 44 * s + (k % 2) * 4, 2.5 * s, 0, TAU); g.fill(); }
      }
    },
  };

  // The still pool and the ancient pillar of the Silver Leaf.
  P.pool = {
    music: 'forest', amb: ['fireflies', 18], ground: 0.86,
    draw(g, W, H) {
      sky(g, W, H, [0, '#0e1a16', 1, '#2a4a3a'], H * 0.6);
      treeLine(g, W, H * 0.5, H * 0.3, '#0e1e16', 21, 20);
      grass(g, W, H * 0.58, H * 0.42, '#24442a', 21);
      // Shallow pool reflecting the trees
      ellipse(g, W * 0.45, H * 0.76, W * 0.36, H * 0.07);
      g.fillStyle = linGrad(g, 0, H * 0.7, 0, H * 0.83, [0, '#2a4a5a', 1, '#0e1e2a']);
      g.fill();
      g.strokeStyle = rgba('#9ad0ff', 0.3); g.lineWidth = 1.5; g.stroke();
      // The ancient stone pillar with the leaf symbol
      const px = W * 0.82;
      g.fillStyle = '#7a7a72';
      g.fillRect(px - 18, H * 0.42, 36, H * 0.3);
      g.fillStyle = '#8a8a82';
      g.fillRect(px - 22, H * 0.4, 44, 10);
      g.fillRect(px - 22, H * 0.71, 44, 8);
      drawSymbol(g, 'leaf', px, H * 0.5, 11, '#d8e2f0', 1.6);
    },
    anim(g, W, H, t, o) {
      const px = W * 0.82;
      glow(g, px, H * 0.5, 22, '#dfe8ff', 0.4 + 0.2 * Math.sin(t * 2));
      if (o.leafLight) {
        const k = o.leafLight;
        const x = W * 0.45 + (px - W * 0.45) * Math.max(0, k - 0.5) * 2;
        const y = H * 0.74 - Math.min(k, 0.5) * 2 * H * 0.1;
        drawSilverLeaf(g, x, y, 10, t);
      }
      if (o.open) {
        g.fillStyle = '#1a1a1a';
        g.fillRect(px - 10, H * 0.58, 20, 22);
        if (o.leaf !== false) drawSilverLeaf(g, px, H * 0.6 + 10, 8, t);
      }
      if (o.stairs) {
        g.fillStyle = '#050505';
        g.fillRect(px - 18, H * 0.42, 36, H * 0.3);
        for (let i = 0; i < 4; i++) { g.fillStyle = shade('#4a4a44', -i * 0.2); g.fillRect(px - 16 + i * 2, H * 0.66 - i * 14, 32 - i * 4, 6); }
      }
      for (let i = 0; i < 8; i++) glow(g, W * (0.2 + i * 0.07), H * (0.74 + Math.sin(t + i) * 0.01), 4, '#ffffff', 0.4);
    },
  };

  // The clearing where the corrupted moon deer waits, and its split, blackened tree.
  P.glade = {
    music: 'danger', amb: ['motes', 8], ground: 0.9,
    draw(g, W, H) {
      sky(g, W, H, [0, '#0a0e14', 1, '#1e2a26'], H * 0.6);
      treeLine(g, W, H * 0.52, H * 0.3, '#0a1410', 31, 18);
      grass(g, W, H * 0.56, H * 0.44, '#1e3426', 31);
      // Split, blackened tree
      const x = W * 0.5;
      for (const s of [-1, 1]) {
        g.fillStyle = '#1a1210';
        g.beginPath();
        g.moveTo(x + s * 4, H * 0.58);
        g.lineTo(x + s * 30, H * 0.58);
        g.lineTo(x + s * 26, H * 0.3);
        g.lineTo(x + s * 40, H * 0.12);
        g.lineTo(x + s * 10, H * 0.28);
        g.closePath();
        g.fill();
      }
      // Broken twigs, crushed flowers
      const r = seeded(31);
      g.strokeStyle = '#3a2a1e'; g.lineWidth = 2;
      for (let i = 0; i < 20; i++) { const tx = r() * W; const ty = H * (0.6 + r() * 0.35); g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx + (r() - 0.5) * 30, ty + (r() - 0.5) * 8); g.stroke(); }
      for (let i = 0; i < 12; i++) { g.fillStyle = rgba('#8a4a8a', 0.5); ellipse(g, r() * W, H * (0.62 + r() * 0.3), 4, 2); g.fill(); }
      // Ancient symbols carved on the trees at the edges
      for (const [sx, k] of [[0.08, 'restraint'], [0.92, 'release'], [0.2, 'protection'], [0.8, 'eye']]) {
        g.fillStyle = '#1a1210';
        g.fillRect(W * sx - 16, H * 0.2, 32, H * 0.4);
        drawSymbol(g, k, W * sx, H * 0.38, 9, rgba('#c9d6e8', 0.55), 1.6);
      }
    },
    anim(g, W, H, t, o) {
      if (o.circle) {
        g.save();
        g.translate(W / 2, H * 0.82);
        g.scale(1, 0.25);
        g.strokeStyle = rgba('#dfe8ff', 0.7 * o.circle);
        g.lineWidth = 6;
        g.beginPath(); g.arc(0, 0, W * 0.46, 0, TAU); g.stroke();
        g.restore();
        glow(g, W / 2, H * 0.82, W * 0.5, '#dfe8ff', 0.2 * o.circle);
      }
      if (o.lit) for (const [sx, i] of [[0.08, 0], [0.92, 1]]) if (o.lit > i) glow(g, W * sx, H * 0.38, 24, '#dfe8ff', 0.6);
    },
  };

  P.ferns = {
    music: 'forest', amb: ['fireflies', 10], ground: 0.86,
    draw(g, W, H) {
      sky(g, W, H, [0, '#14241c', 1, '#3a5a3a'], H * 0.6);
      treeLine(g, W, H * 0.5, H * 0.25, '#122218', 41, 20);
      grass(g, W, H * 0.58, H * 0.42, '#2a4a2a', 41);
      g.fillStyle = '#5a4a32';
      g.beginPath(); g.moveTo(W * 0.3, H); g.bezierCurveTo(W * 0.5, H * 0.8, W * 0.3, H * 0.7, W * 0.5, H * 0.58); g.lineTo(W * 0.56, H * 0.58); g.bezierCurveTo(W * 0.4, H * 0.7, W * 0.62, H * 0.8, W * 0.66, H); g.fill();
      const r = seeded(41);
      for (let i = 0; i < 14; i++) {
        const fx = r() < 0.5 ? r() * W * 0.3 : W * 0.7 + r() * W * 0.3;
        const fy = H * (0.6 + r() * 0.35);
        for (let k = 0; k < 7; k++) {
          const a = -Math.PI / 2 + (k - 3) * 0.32;
          g.strokeStyle = '#3a7a3a';
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(fx, fy);
          g.quadraticCurveTo(fx + Math.cos(a) * 30, fy + Math.sin(a) * 40, fx + Math.cos(a) * 50, fy + Math.sin(a) * 50 + 20);
          g.stroke();
        }
      }
    },
  };

  // The archive of the first guardians, beneath the pillar.
  P.archive = {
    music: 'mystery', amb: ['dust', 18], ground: 0.86,
    draw(g, W, H) {
      stoneWall(g, 0, 0, W, H * 0.64, '#3a3a40', 111, 36, 18);
      g.fillStyle = rgba('#000000', 0.45); g.fillRect(0, 0, W, H * 0.64);
      tiles(g, 0, H * 0.64, W, H * 0.36, '#2e2e34', 111);
      pillar(g, W * 0.06, 0, H * 0.7, 26, '#4a4a50');
      pillar(g, W * 0.94, 0, H * 0.7, 26, '#4a4a50');
      for (const sx of [0.12, 0.7]) for (let i = 0; i < 3; i++) {
        g.fillStyle = '#4a4040';
        g.fillRect(W * sx, H * (0.3 + i * 0.1), W * 0.18, 5);
        for (let k = 0; k < 4; k++) { g.fillStyle = '#c9b88a'; roundRect(g, W * sx + 4 + k * 12, H * (0.3 + i * 0.1) - 9, 10, 9, 4); g.fill(); }
      }
      // The narrow doorway at the far end, half hidden by a fallen shelf
      roundRect(g, W * 0.42, H * 0.3, W * 0.16, H * 0.34, 3);
      g.fillStyle = '#0a0a0c'; g.fill();
      g.save(); g.translate(W * 0.6, H * 0.58); g.rotate(-0.5);
      g.fillStyle = '#4a3a2a'; g.fillRect(-30, -4, 60, 8); g.restore();
      // The circular table with six spaces
      ellipse(g, W / 2, H * 0.8, W * 0.3, H * 0.06);
      fillStroke(g, '#5a5a60', 1.5);
      g.fillStyle = '#4a4a50';
      g.fillRect(W / 2 - W * 0.3, H * 0.8, W * 0.6, H * 0.05);
      ellipse(g, W / 2, H * 0.85, W * 0.3, H * 0.06); g.fill();
      ellipse(g, W / 2, H * 0.8, W * 0.3, H * 0.06); g.fillStyle = '#6a6a70'; g.fill();
    },
    anim(g, W, H, t, o) {
      // Writing on the walls that glows into view
      const panels = [[0.03, 0.06], [0.36, 0.06], [0.69, 0.06]];
      panels.forEach(([x, y], i) => {
        const on = o.wall && o.wall[i];
        g.strokeStyle = rgba(on ? '#ffe8a0' : '#c9c0a0', on ? 0.8 : 0.12);
        g.lineWidth = 1.4;
        for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(W * (x + 0.02), H * (y + 0.03 + k * 0.03)); g.lineTo(W * (x + 0.26), H * (y + 0.03 + k * 0.03)); g.stroke(); }
        if (on) glow(g, W * (x + 0.14), H * (y + 0.09), 50, '#ffd36b', 0.25);
      });
      if (o.door) {
        g.fillStyle = rgba('#ffe8a0', 0.6 + 0.2 * Math.sin(t * 3));
        g.font = '10px Georgia, serif';
        g.textAlign = 'center';
        g.fillText('ꙮ ᚦ ᛟ ᚱ ᛉ', W / 2, H * 0.28);
      }
      const lit = o.symbols || 0;
      ARTEFACTS.forEach((k, i) => {
        const a = (i / 6) * TAU - Math.PI / 2;
        const x = W / 2 + Math.cos(a) * W * 0.2;
        const y = H * 0.8 + Math.sin(a) * H * 0.035;
        if (o.leaf && i === 0) drawSilverLeaf(g, x, y - 2, 6, t);
        if (lit) {
          const fy = H * 0.5 + Math.sin(a) * H * 0.07 + Math.sin(t * 2 + i) * 3;
          const fx = W / 2 + Math.cos(a) * W * 0.26;
          glow(g, fx, fy, 22, '#ffd36b', 0.4);
          drawSymbol(g, k, fx, fy, 10, '#fff0c0', 1.6);
        }
      });
      if (o.dark) { g.fillStyle = rgba('#000000', 0.82 * (o.dark === true ? 1 : o.dark)); g.fillRect(0, 0, W, H); }
    },
  };

  // Lord Malvek's fortress beyond the mountains.
  P.fortress = {
    music: 'dark', amb: ['ash', 10], ground: 0.86,
    draw(g, W, H) {
      stoneWall(g, 0, 0, W, H * 0.66, '#1e1a22', 121, 40, 20);
      g.fillStyle = rgba('#000000', 0.4); g.fillRect(0, 0, W, H * 0.66);
      // Tall window: jagged mountains under gathering clouds
      g.save();
      g.beginPath();
      g.moveTo(W * 0.3, H * 0.62); g.lineTo(W * 0.3, H * 0.16); g.lineTo(W * 0.5, H * 0.04); g.lineTo(W * 0.7, H * 0.16); g.lineTo(W * 0.7, H * 0.62); g.closePath();
      g.fillStyle = linGrad(g, 0, 0, 0, H * 0.6, [0, '#14101e', 1, '#3a2a4a']);
      g.fill();
      g.clip();
      for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(W * (0.25 + i * 0.07), H * 0.62); g.lineTo(W * (0.29 + i * 0.07), H * (0.36 + (i % 3) * 0.05)); g.lineTo(W * (0.33 + i * 0.07), H * 0.62); g.fillStyle = '#0a080e'; g.fill(); }
      g.restore();
      g.strokeStyle = '#0a080c'; g.lineWidth = 6;
      g.beginPath(); g.moveTo(W * 0.3, H * 0.62); g.lineTo(W * 0.3, H * 0.16); g.lineTo(W * 0.5, H * 0.04); g.lineTo(W * 0.7, H * 0.16); g.lineTo(W * 0.7, H * 0.62); g.stroke();
      tiles(g, 0, H * 0.66, W, H * 0.34, '#1a161e', 121);
      // Stone table and map
      roundRect(g, W * 0.06, H * 0.7, W * 0.4, 12, 2); fillStroke(g, '#2a2630', 1.4);
      g.fillStyle = '#e0d0a8'; g.fillRect(W * 0.08, H * 0.69, W * 0.36, 8);
      g.fillStyle = '#7a1a1a'; g.beginPath(); g.arc(W * 0.3, H * 0.692, 3, 0, TAU); g.fill();
    },
    anim(g, W, H, t) {
      for (let i = 0; i < 4; i++) glow(g, W * (0.38 + i * 0.08), H * (0.2 + Math.sin(t * 0.4 + i) * 0.02), 40, '#3a1a4a', 0.4);
      glow(g, W * 0.3, H * 0.69, 14, '#ff2a2a', 0.5);
    },
  };

  // The woods behind the tower at night.
  P.woodsNight = {
    music: 'battle', amb: ['mist', 8], ground: 0.88,
    draw(g, W, H) {
      sky(g, W, H, [0, '#05081a', 1, '#1a2240'], H * 0.6);
      stars(g, W, H * 0.3, 40, 12);
      moon(g, W * 0.8, H * 0.1, 16);
      treeLine(g, W, H * 0.54, H * 0.2, '#0a1410', 51, 18);
      g.fillStyle = '#1a2a22'; g.fillRect(0, H * 0.56, W, H);
      g.fillStyle = '#2a2a28';
      g.beginPath(); g.moveTo(W * 0.3, H); g.quadraticCurveTo(W * 0.5, H * 0.7, W * 0.45, H * 0.56); g.lineTo(W * 0.55, H * 0.56); g.quadraticCurveTo(W * 0.6, H * 0.7, W * 0.75, H); g.fill();
      for (const x of [0.06, 0.94]) tree(g, W * x, H * 0.9, H * 0.5, '#14100c', '#0e1e16', x * 33);
      ellipse(g, W * 0.18, H * 0.84, 30, 18); fillStroke(g, '#3a3a40', 1.3);
    },
    anim(g, W, H, t, o) {
      if (o.mist) for (let i = 0; i < 8; i++) glow(g, W * ((i * 0.15 + t * 0.03) % 1.2 - 0.1), H * (0.8 + Math.sin(t + i) * 0.03), 70, '#100818', 0.6 * o.mist);
    },
  };

  // A hollow beneath ancient trees, hidden by Alaric's blue shimmer.
  P.hideout = {
    music: 'mystery', amb: ['fireflies', 6], ground: 0.88,
    draw(g, W, H) {
      sky(g, W, H, [0, '#05081a', 1, '#142030'], H * 0.6);
      treeLine(g, W, H * 0.5, H * 0.3, '#0a1410', 61, 22);
      g.fillStyle = '#14201a'; g.fillRect(0, H * 0.58, W, H);
      for (const x of [0.0, 1.0]) {
        g.fillStyle = '#1a140e';
        g.beginPath(); g.moveTo(W * x - W * 0.2, H); g.quadraticCurveTo(W * x, H * 0.5, W * x - (x ? 0.3 : -0.3) * W, 0); g.lineTo(W * x + (x ? 0.1 : -0.1) * W, 0); g.lineTo(W * x, H); g.fill();
      }
      roundRect(g, W * 0.14, H * 0.84, W * 0.36, 16, 8); fillStroke(g, '#4a3424', 1.3);
    },
    anim(g, W, H, t) {
      g.strokeStyle = rgba('#7ac8ff', 0.25 + 0.1 * Math.sin(t * 2));
      g.lineWidth = 3;
      g.beginPath(); g.ellipse(W / 2, H * 0.9, W * 0.55, H * 0.5, 0, Math.PI, 0); g.stroke();
      glow(g, W / 2, H * 0.6, W * 0.6, '#4a8aff', 0.08);
    },
  };

  // The western passage between steep rock walls. `o.scroll` slides the ledges along.
  P.pass = {
    music: 'danger', amb: ['dust', 8], ground: 0.86,
    draw(g, W, H) {
      sky(g, W, H, [0, '#05081a', 1, '#1a2240'], H * 0.3);
      stars(g, W, H * 0.2, 30, 71);
      g.fillStyle = '#2a2630';
      g.fillRect(0, H * 0.15, W, H * 0.85);
      g.fillStyle = linGrad(g, 0, H * 0.15, 0, H, [0, '#3a3440', 1, '#14121a']);
      g.fillRect(0, H * 0.15, W, H * 0.85);
      g.fillStyle = '#4a4450';
      g.beginPath(); g.moveTo(W * 0.3, H); g.lineTo(W * 0.45, H * 0.62); g.lineTo(W * 0.55, H * 0.62); g.lineTo(W * 0.7, H); g.fill();
    },
    anim(g, W, H, t, o) {
      const sc = o.scroll || 0;
      for (let i = -1; i < 6; i++) {
        const y = H * (0.2 + ((i * 0.18 + sc) % 1.08));
        const k = y / H;
        g.fillStyle = mix('#2a2630', '#4a4450', clamp(k, 0, 1));
        g.fillRect(0, y, W * (0.18 + k * 0.08), 10 + k * 6);
        g.fillRect(W - W * (0.18 + k * 0.08), y + 30, W * (0.18 + k * 0.08), 10 + k * 6);
      }
    },
  };

  // The Hollow of Echoes.
  P.hollow = {
    music: 'mystery', amb: ['mist', 10], ground: 0.88,
    draw(g, W, H) {
      sky(g, W, H, [0, '#05081a', 1, '#2a2a4a'], H * 0.5);
      stars(g, W, H * 0.35, 50, 81);
      moon(g, W * 0.25, H * 0.1, 18, '#f2eedc');
      g.fillStyle = '#1a1e1a'; g.fillRect(0, H * 0.45, W, H);
      const r = seeded(81);
      for (let i = 0; i < 10; i++) {
        const x = r() < 0.5 ? r() * W * 0.32 : W * 0.68 + r() * W * 0.32;
        const y = H * (0.45 + r() * 0.4);
        g.strokeStyle = '#0a0c0a';
        g.lineWidth = 6 + r() * 6;
        g.lineCap = 'round';
        g.beginPath(); g.moveTo(x, y + 40); g.bezierCurveTo(x - 20, y, x + 30, y - 40, x - 10, y - 90); g.stroke();
        g.lineWidth = 3;
        g.beginPath(); g.moveTo(x + 4, y - 50); g.quadraticCurveTo(x + 30, y - 70, x + 40, y - 60); g.stroke();
      }
      g.fillStyle = '#5a5a52';
      g.beginPath(); g.moveTo(W * 0.36, H); g.lineTo(W * 0.46, H * 0.46); g.lineTo(W * 0.54, H * 0.46); g.lineTo(W * 0.64, H); g.fill();
      g.strokeStyle = rgba('#9ac0e0', 0.5); g.lineWidth = 3;
      g.beginPath(); g.moveTo(0, H * 0.7); g.bezierCurveTo(W * 0.3, H * 0.66, W * 0.6, H * 0.76, W, H * 0.7); g.stroke();
    },
  };

  // From the ridge: the ruins of the Forgotten Kingdom.
  P.ruins = {
    music: 'mystery', amb: ['mist', 8], ground: 0.9,
    draw(g, W, H) {
      sky(g, W, H, [0, '#05081a', 0.7, '#2a2a4a', 1, '#4a3a5a'], H * 0.6);
      stars(g, W, H * 0.4, 70, 91);
      moon(g, W * 0.78, H * 0.12, 14);
      const base = H * 0.62;
      const r = seeded(91);
      for (let i = 0; i < 18; i++) {
        const x = W * (0.02 + i * 0.055);
        const h = H * (0.05 + r() * 0.16) * (1 - Math.abs(i - 9) / 14);
        const w = 10 + r() * 14;
        g.fillStyle = mix('#3a3448', '#5a5068', r() * 0.5);
        g.beginPath();
        g.moveTo(x, base); g.lineTo(x, base - h); g.lineTo(x + w * 0.4, base - h - (r() < 0.5 ? 10 : -6)); g.lineTo(x + w, base - h + 6); g.lineTo(x + w, base);
        g.fill();
      }
      // The palace and its tallest tower
      g.fillStyle = '#4a4258';
      g.fillRect(W * 0.38, base - H * 0.16, W * 0.24, H * 0.16);
      g.fillRect(W * 0.47, base - H * 0.3, W * 0.06, H * 0.3);
      g.fillStyle = '#1a1622';
      g.fillRect(0, base, W, H);
      g.fillStyle = '#0e0c14';
      g.beginPath(); g.moveTo(0, H * 0.82); g.quadraticCurveTo(W * 0.5, H * 0.74, W, H * 0.84); g.lineTo(W, H); g.lineTo(0, H); g.fill();
    },
    anim(g, W, H, t) {
      for (let i = 0; i < 6; i++) {
        const a = t * 0.4 + (i / 6) * TAU;
        glow(g, W * 0.5 + Math.cos(a) * W * 0.1, H * 0.34 + Math.sin(a) * H * 0.03, 40, '#14081e', 0.7);
      }
    },
  };

  // The palace door with its six shallow spaces.
  P.palaceDoor = {
    music: 'mystery', amb: ['dust', 10], ground: 0.88,
    draw(g, W, H) {
      sky(g, W, H, [0, '#05081a', 1, '#2a2a4a'], H * 0.4);
      stars(g, W, H * 0.2, 30, 101);
      stoneWall(g, 0, H * 0.12, W, H * 0.52, '#4a4458', 131, 32, 16);
      // Broken arch
      g.strokeStyle = '#5a5468'; g.lineWidth = 18;
      g.beginPath(); g.arc(W / 2, H * 0.3, W * 0.32, Math.PI, Math.PI * 1.7); g.stroke();
      g.fillStyle = '#3a3448';
      g.fillRect(W * 0.2, H * 0.24, W * 0.6, H * 0.4);
      // Carved robed figures holding strange objects
      for (const s of [-1, 1]) for (let k = 0; k < 2; k++) {
        const x = W / 2 + s * W * (0.22 + k * 0.08);
        g.fillStyle = '#5a5468';
        roundRect(g, x - 7, H * 0.36, 14, H * 0.24, 6); g.fill();
        g.beginPath(); g.arc(x, H * 0.34, 7, 0, TAU); g.fill();
      }
      tiles(g, 0, H * 0.64, W, H * 0.36, '#3a3444', 131);
    },
    anim(g, W, H, t, o) {
      const open = o.open || 0;
      const dw = W * 0.14 * (1 - open);
      g.fillStyle = '#050408';
      g.fillRect(W * 0.36, H * 0.26, W * 0.28, H * 0.38);
      for (const s of [-1, 1]) {
        g.fillStyle = '#4e4860';
        g.fillRect(s < 0 ? W * 0.36 : W * 0.64 - dw, H * 0.26, dw, H * 0.38);
      }
      if (open < 0.05) {
        const cx = W / 2;
        const cy = H * 0.42;
        drawSymbol(g, 'ruby', cx, cy, 16, o.lit ? '#ffd0c0' : '#2a2434', 2.4);
        if (o.lit) glow(g, cx, cy, 40, '#ff3a3a', 0.6);
        ARTEFACTS.slice(1).forEach((k, i) => {
          const a = -Math.PI / 2 + ((i + 1) / 6) * TAU;
          drawSymbol(g, k, cx + Math.cos(a) * 38, cy + Math.sin(a) * 38, 8, o.lit ? '#ffcfa0' : '#2a2434', 1.6);
        });
      } else {
        glow(g, W / 2, H * 0.6, 60, '#7ac8ff', 0.15);
      }
    },
  };

  // The Chamber of Secrets beneath the palace.
  P.secrets = {
    music: 'mystery', amb: ['dust', 14], ground: 0.86,
    draw(g, W, H) {
      g.fillStyle = '#2a2632';
      g.fillRect(0, 0, W, H);
      g.fillStyle = radGrad(g, W / 2, -H * 0.2, 10, H * 0.9, [0, '#4a4458', 1, '#1a1622']);
      g.beginPath(); g.ellipse(W / 2, H * 0.62, W * 0.9, H * 0.7, 0, Math.PI, 0); g.fill();
      for (let i = 0; i < 7; i++) {
        g.strokeStyle = rgba('#000000', 0.2); g.lineWidth = 2;
        g.beginPath(); g.moveTo(W / 2, -H * 0.05); g.quadraticCurveTo(W * (i / 6), H * 0.1, W * (i / 6), H * 0.62); g.stroke();
      }
      for (const x of [0.08, 0.3, 0.7, 0.92]) pillar(g, W * x, H * 0.04, H * 0.68, x === 0.08 || x === 0.92 ? 30 : 22, '#5a5468');
      // Wall inscriptions and the stone panel
      for (const [x, y] of [[0.14, 0.2], [0.58, 0.2]]) {
        g.strokeStyle = rgba('#c9c0a0', 0.2); g.lineWidth = 1.3;
        for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(W * x, H * (y + k * 0.03)); g.lineTo(W * (x + 0.26), H * (y + k * 0.03)); g.stroke(); }
      }
      roundRect(g, W * 0.38, H * 0.12, W * 0.24, H * 0.2, 4); fillStroke(g, '#3a3448', 1.3);
      g.fillStyle = '#5a5468';
      roundRect(g, W * 0.48, H * 0.18, W * 0.04, H * 0.11, 5); g.fill();
      g.beginPath(); g.arc(W * 0.5, H * 0.17, 6, 0, TAU); g.fill();
      // Broken tree carving
      g.strokeStyle = '#5a5468'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(W * 0.85, H * 0.5); g.lineTo(W * 0.85, H * 0.38); g.lineTo(W * 0.8, H * 0.3); g.moveTo(W * 0.85, H * 0.4); g.lineTo(W * 0.9, H * 0.32); g.stroke();
      tiles(g, 0, H * 0.64, W, H * 0.36, '#2e2a38', 141);
      // Channels across the floor to the raised platform
      g.strokeStyle = rgba('#000000', 0.4); g.lineWidth = 4;
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + (i / 6) * TAU;
        g.beginPath(); g.moveTo(W / 2, H * 0.8); g.lineTo(W / 2 + Math.cos(a) * W * 0.6, H * 0.8 + Math.sin(a) * H * 0.18); g.stroke();
      }
      ellipse(g, W / 2, H * 0.8, W * 0.22, H * 0.045); fillStroke(g, '#4a4458', 1.5);
      g.save(); g.translate(W / 2, H * 0.8); g.scale(1, 0.2);
      drawSymbol(g, 'ruby', 0, 0, W * 0.12, rgba('#000000', 0.45), 4);
      g.restore();
    },
    anim(g, W, H, t, o) {
      const lit = o.lit || 0;
      const pos = secretsSymbolPos(W, H);
      pos.forEach(([x, y], i) => {
        const uncovered = (o.uncovered || 0) > i;
        const on = lit > i;
        g.fillStyle = rgba('#000000', uncovered ? 0.2 : 0.5);
        ellipse(g, x, y, 15, 12); g.fill();
        if (!uncovered) { g.fillStyle = '#4a4458'; roundRect(g, x - 14, y - 10, 28, 20, 4); g.fill(); }
        drawSymbol(g, ARTEFACTS[i], x, y, 10, on ? '#fff0d0' : uncovered ? rgba('#ffb0a0', 0.8) : rgba('#ffffff', 0.15), 1.8);
        if (on) glow(g, x, y, 30, '#ff3a3a', 0.6);
        else if (uncovered) glow(g, x, y, 22, '#ff9a6a', 0.25 + 0.2 * Math.sin(t * 5));
      });
      if (o.inscr) {
        o.inscr.forEach((on, i) => {
          if (!on) return;
          const [x, y] = [[0.27, 0.24], [0.5, 0.22], [0.71, 0.24]][i];
          glow(g, W * x, H * y, 60, '#ffd36b', 0.25);
        });
      }
      if (o.column) {
        const k = o.column;
        g.fillStyle = linGrad(g, W / 2 - 40, 0, W / 2 + 40, 0, [0, rgba('#ff3a3a', 0), 0.5, rgba('#ffd0c0', 0.6 * k), 1, rgba('#ff3a3a', 0)]);
        g.fillRect(W / 2 - 40, 0, 80, H * 0.82);
        glow(g, W / 2, H * 0.6, W * 0.6 * k, '#ff3a3a', 0.4 * k);
      }
      if (o.dark) {
        g.fillStyle = rgba('#05000a', 0.35 * o.dark);
        g.fillRect(0, 0, W, H);
        for (let i = 0; i < 6; i++) glow(g, W * (0.1 + i * 0.16), H * (0.86 + Math.sin(t + i) * 0.02), 60, '#0a0012', 0.7 * o.dark);
      }
    },
  };
  function secretsSymbolPos(W, H) {
    const out = [];
    for (let i = 0; i < 6; i++) {
      const a = Math.PI + (i / 5) * Math.PI;
      out.push([W / 2 + Math.cos(a) * W * 0.42, H * 0.56 + Math.sin(a) * H * 0.2]);
    }
    return out;
  }

  // The cell where Oliver is kept.
  P.cage = {
    music: 'battle', amb: ['dust', 8], ground: 0.86,
    draw(g, W, H) {
      stoneWall(g, 0, 0, W, H * 0.66, '#2e2a34', 151, 30, 15);
      g.fillStyle = rgba('#000000', 0.45); g.fillRect(0, 0, W, H * 0.66);
      tiles(g, 0, H * 0.66, W, H * 0.34, '#24202a', 151);
      carvings(g, W * 0.05, H * 0.1, W * 0.9, H * 0.3, 15, rgba('#c9c0a0', 0.12));
    },
    fg(g, W, H, t, o) {
      if (o.open) {
        g.save(); g.translate(W * 0.62, H * 0.86); g.transform(0.4, 0.2, 0, 1, 0, 0);
        drawBars(g, 0, -H * 0.32, W * 0.3, H * 0.32);
        g.restore();
        return;
      }
      drawBars(g, W * 0.6, H * 0.54, W * 0.34, H * 0.34);
      if (!o.open) {
        const lx = W * 0.6;
        const ly = H * 0.72;
        roundRect(g, lx - 9, ly - 9, 18, 18, 3);
        fillStroke(g, '#1a1620', 1.2);
        drawSymbol(g, 'eye', lx, ly, 6, '#c9b8ff', 1);
        glow(g, lx, ly, 16, '#9a6aff', 0.4 + 0.2 * Math.sin(t * 5));
      }
    },
  };
  function drawBars(g, x, y, w, h) {
    g.strokeStyle = INK;
    g.lineWidth = 6;
    for (let i = 0; i <= 6; i++) { g.beginPath(); g.moveTo(x + (w * i) / 6, y); g.lineTo(x + (w * i) / 6, y + h); g.stroke(); }
    g.strokeStyle = '#3a3640';
    g.lineWidth = 3.5;
    for (let i = 0; i <= 6; i++) { g.beginPath(); g.moveTo(x + (w * i) / 6, y); g.lineTo(x + (w * i) / 6, y + h); g.stroke(); }
    g.fillStyle = '#2a2630';
    g.fillRect(x - 4, y - 4, w + 8, 8);
    g.fillRect(x - 4, y + h - 4, w + 8, 8);
  }

  P.hills = {
    music: 'finale', amb: ['leaves', 6], ground: 0.86,
    draw(g, W, H) {
      sky(g, W, H, [0, '#7ab8f2', 0.6, '#ffe0b0', 1, '#ffd08a'], H * 0.6);
      glow(g, W * 0.8, H * 0.2, 140, '#fff2c0', 0.6);
      hills(g, W, H * 0.56, H * 0.1, '#8ab07a', 2, 0.008);
      hills(g, W, H * 0.66, H * 0.08, '#6a9a5a', 5, 0.01);
      grass(g, W, H * 0.66, H * 0.34, '#5a8a4a', 7);
      for (const [x, s] of [[0.1, 1], [0.86, 1.2]]) tree(g, W * x, H * 0.74, H * 0.34 * s, '#4a3424', '#4a7a3a', x * 50);
      const r = seeded(4);
      for (let i = 0; i < 6; i++) { g.fillStyle = '#9a9488'; roundRect(g, r() * W, H * (0.72 + r() * 0.2), 20 + r() * 20, 10 + r() * 8, 4); g.fill(); }
      g.fillStyle = rgba('#b8a070', 0.7);
      g.beginPath(); g.moveTo(W * 0.2, H); g.quadraticCurveTo(W * 0.5, H * 0.75, W * 0.6, H * 0.66); g.lineTo(W * 0.66, H * 0.66); g.quadraticCurveTo(W * 0.6, H * 0.8, W * 0.8, H); g.fill();
    },
  };

  // The dark fortress under a sky without stars, and its wall of symbols.
  P.shadowHall = {
    music: 'dark', amb: ['ash', 14], ground: 0.88,
    draw(g, W, H) {
      g.fillStyle = '#07060a';
      g.fillRect(0, 0, W, H);
      g.save();
      g.beginPath(); g.rect(W * 0.08, H * 0.06, W * 0.36, H * 0.5);
      g.fillStyle = linGrad(g, 0, H * 0.06, 0, H * 0.56, [0, '#000000', 1, '#1a0e1a']); g.fill(); g.clip();
      for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(W * (0.06 + i * 0.07), H * 0.56); g.lineTo(W * (0.1 + i * 0.07), H * (0.3 + (i % 2) * 0.08)); g.lineTo(W * (0.14 + i * 0.07), H * 0.56); g.fillStyle = '#050406'; g.fill(); }
      g.restore();
      g.strokeStyle = '#151218'; g.lineWidth = 6; g.strokeRect(W * 0.08, H * 0.06, W * 0.36, H * 0.5);
      // Black stone wall with carved symbols
      g.fillStyle = '#100e14';
      g.fillRect(W * 0.5, H * 0.08, W * 0.46, H * 0.52);
      tiles(g, 0, H * 0.66, W, H * 0.34, '#0e0c12', 161);
      for (const x of [0.06, 0.94]) {
        g.fillStyle = '#2a2630';
        g.beginPath(); g.moveTo(W * x - 16, H * 0.62); g.lineTo(W * x + 16, H * 0.62); g.lineTo(W * x + 8, H * 0.68); g.lineTo(W * x - 8, H * 0.68); g.fill();
        g.fillRect(W * x - 3, H * 0.68, 6, H * 0.14);
      }
    },
    anim(g, W, H, t, o) {
      for (const x of [0.06, 0.94]) {
        const k = 0.8 + 0.2 * Math.sin(t * 7 + x * 10);
        glow(g, W * x, H * 0.6, 40 * k, '#c8d8ff', 0.4);
        glow(g, W * x, H * 0.6, 14 * k, '#ffffff', 0.5);
      }
      const cx = W * 0.73;
      const cy = H * 0.34;
      ARTEFACTS.forEach((k, i) => {
        if (k === 'ruby') return;
        const a = -Math.PI / 2 + (i / 6) * TAU;
        const x = cx + Math.cos(a) * W * 0.15;
        const y = cy + Math.sin(a) * H * 0.16;
        const on = o.watch && k === 'watch';
        if (on) glow(g, x, y, 30 + Math.sin(t * 6) * 4, '#ffd36b', 0.7);
        drawSymbol(g, k, x, y, 13, on ? '#fff0c0' : rgba('#8a8496', 0.5), 2);
      });
    },
  };

  // The lonely tower where the golden watch lies on black velvet.
  P.watchRoom = {
    music: 'time', amb: ['dust', 12], ground: 0.88,
    draw(g, W, H) {
      stoneWall(g, 0, 0, W, H * 0.66, '#2a2830', 171, 30, 15);
      g.fillStyle = rgba('#000000', 0.55); g.fillRect(0, 0, W, H * 0.66);
      for (const x of [0.2, 0.74]) windowFrame(g, W * x, H * 0.08, W * 0.06, H * 0.2, '#1a181e', [0, '#1a1e2a', 1, '#3a3a4a'], true);
      tiles(g, 0, H * 0.66, W, H * 0.34, '#1e1c22', 171);
      g.fillStyle = '#3a3440';
      g.fillRect(W * 0.4, H * 0.56, W * 0.2, H * 0.2);
      ellipse(g, W / 2, H * 0.55, W * 0.14, H * 0.025); g.fillStyle = '#0e0a12'; g.fill();
    },
    anim(g, W, H, t, o) {
      const x = W / 2;
      const y = H * 0.52;
      const on = o.glow || 0;
      if (on) glow(g, x, y, 60 * on, '#ffd36b', 0.6 * on);
      g.beginPath(); g.arc(x, y, 18, 0, TAU);
      g.fillStyle = linGrad(g, x - 18, y - 18, x + 18, y + 18, [0, '#ffe8a0', 1, '#a07a2a']);
      g.fill();
      g.strokeStyle = '#6a4a1a'; g.lineWidth = 2; g.stroke();
      g.beginPath(); g.arc(x, y, 14, 0, TAU); g.fillStyle = '#f6efd8'; g.fill();
      ARTEFACTS.forEach((k, i) => { const a = (i / 6) * TAU - Math.PI / 2; g.fillStyle = '#6a4a1a'; g.beginPath(); g.arc(x + Math.cos(a) * 11, y + Math.sin(a) * 11, 1.2, 0, TAU); g.fill(); });
      const spin = o.spin ? -t * 6 : -(Math.floor(t) * 0.1);
      g.strokeStyle = '#2a1a0a'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(spin - Math.PI / 2) * 10, y + Math.sin(spin - Math.PI / 2) * 10); g.stroke();
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(spin * 0.1) * 7, y + Math.sin(spin * 0.1) * 7); g.stroke();
      g.fillStyle = '#c9a24a'; g.fillRect(x - 3, y - 24, 6, 6);
      if (o.vision) {
        const k = o.vision;
        g.fillStyle = rgba('#ffe8a0', 0.12 * k);
        g.beginPath(); g.moveTo(x - 10, y - 14); g.lineTo(x - W * 0.3, H * 0.08); g.lineTo(x + W * 0.3, H * 0.08); g.lineTo(x + 10, y - 14); g.fill();
      }
    },
  };

  // Leo asleep in the tower.
  P.towerBedroom = {
    music: 'calm', amb: ['motes', 6], ground: 0.86,
    draw(g, W, H) {
      stoneWall(g, 0, 0, W, H * 0.64, '#3a3440', 181, 30, 15);
      g.fillStyle = rgba('#05081a', 0.5); g.fillRect(0, 0, W, H * 0.64);
      windowFrame(g, W * 0.6, H * 0.08, W * 0.26, H * 0.26, '#2a2028', [0, '#0a1030', 1, '#2a2a5a'], true);
      planks(g, 0, H * 0.64, W, H * 0.36, '#2a2018', 181);
      lightBeam(g, W * 0.73, H * 0.3, W * 0.45, W * 0.2, W * 0.4, H * 0.95, '#c8d8ff', 0.12);
      roundRect(g, W * 0.06, H * 0.62, W * 0.62, H * 0.1, 8); fillStroke(g, '#3a3a6a', 1.4);
      roundRect(g, W * 0.06, H * 0.56, W * 0.06, H * 0.16, 4); fillStroke(g, '#5a3a24', 1.2);
      roundRect(g, W * 0.1, H * 0.6, W * 0.14, H * 0.04, 8); fillStroke(g, '#d8d4e0', 1.1);
      roundRect(g, W * 0.74, H * 0.64, W * 0.12, H * 0.1, 2); fillStroke(g, '#5a3a24', 1.2);
    },
    anim(g, W, H, t) {
      moon(g, W * 0.73, H * 0.16, 8);
      drawRuby(g, W * 0.8, H * 0.625, 6, { t, glow: 0.4 });
    },
  };

  // Plain dark, for cards and fades.
  P.black = { music: null, ground: 0.8, draw(g, W, H) { g.fillStyle = '#05040a'; g.fillRect(0, 0, W, H); } };

  MR.places = P;
  MR.paint = { sky, stars, moon, hills, tree, stoneWall, vignette, glowAt: glow, symbolRing, secretsSymbolPos };
})(window.MR = window.MR || {});
