/* Space To Scale — drawing helpers shared by the page and the game. Everything
   is drawn in code; the only picture file is Earth's land map. */
window.DRAW = (() => {
  const TAU = Math.PI * 2;

  // A canvas that matches its box on screen at the device's pixel ratio.
  function fit(cv, maxDpr = 2) {
    const r = cv.getBoundingClientRect();
    const dpr = Math.min(maxDpr, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
    }
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h, dpr };
  }

  // Seeded random numbers, so star fields stay put between redraws.
  function rng(seed) {
    let s = seed >>> 0 || 1;
    return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  }

  // Soft round glow, cached by colour.
  const glows = {};
  function glow(col) {
    if (glows[col]) return glows[col];
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, col);
    g.addColorStop(0.35, col.replace(/([\d.]+)\)$/, (m, v) => +v * 0.45 + ')'));
    g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)'));
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    return (glows[col] = c);
  }

  // ---------- Earth from the land map, seen as a globe ----------
  let land = null;
  const waiting = [];
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const x = c.getContext('2d');
    x.drawImage(img, 0, 0);
    try {
      land = { w: img.width, h: img.height, d: x.getImageData(0, 0, img.width, img.height).data };
    } catch (e) {
      return; // opened from the file system: Earth stays a plain blue ball
    }
    waiting.splice(0).forEach((f) => f());
  };
  img.src = 'assets/earth-land.png';
  const onLand = (f) => (land ? f() : waiting.push(f));

  const earths = {};
  // size in device pixels; light = direction the light comes from (x right, y up, z towards you)
  function earth(size, light = [-0.55, 0.25, 0.8], lon0 = 15, tilt = 18) {
    size = Math.max(8, Math.round(size));
    const key = size + light.join() + lon0;
    if (earths[key]) return earths[key];
    if (Object.keys(earths).length > 16) for (const k in earths) delete earths[k];
    const c = document.createElement('canvas');
    c.width = c.height = size;
    if (!land) return c;
    const x = c.getContext('2d');
    const im = x.createImageData(size, size);
    const p = im.data;
    const L = Math.hypot(...light), lx = light[0] / L, ly = light[1] / L, lz = light[2] / L;
    const ct = Math.cos(tilt * Math.PI / 180), st = Math.sin(tilt * Math.PI / 180);
    const l0 = lon0 * Math.PI / 180;
    for (let j = 0; j < size; j++) {
      for (let i = 0; i < size; i++) {
        const nx = ((i + 0.5) / size) * 2 - 1, ny = 1 - ((j + 0.5) / size) * 2;
        const r2 = nx * nx + ny * ny;
        if (r2 > 1) continue;
        const nz = Math.sqrt(1 - r2);
        const y2 = ny * ct + nz * st, z2 = -ny * st + nz * ct;
        const lat = Math.asin(Math.max(-1, Math.min(1, y2)));
        const lon = Math.atan2(nx, z2) + l0;
        const u = Math.floor((((lon / TAU) + 0.5) % 1 + 1) % 1 * land.w);
        const v = Math.min(land.h - 1, Math.floor((0.5 - lat / Math.PI) * land.h));
        const isLand = land.d[(v * land.w + u) * 4] > 127;
        const al = Math.abs(lat) * 180 / Math.PI;
        let col;
        if (al > 80 || (al > 64 && isLand)) col = [236, 244, 255];
        else if (isLand) {
          const n = Math.sin(lon * 3.1 + 0.6) * Math.cos(lat * 2.7) + Math.sin(lon * 5.3 - lat * 3.3) * 0.5;
          const dry = al > 12 && al < 34 ? Math.max(0, Math.min(1, (n - 0.05) * 3)) : 0;
          col = [70 + dry * 120, 140 + dry * 20, 74 + dry * 30];
        } else col = [24, 92 + (1 - al / 90) * 20, 196];
        // a few soft cloud bands
        const cl = Math.max(0, Math.sin(lat * 9 + Math.sin(lon * 3) * 1.5) * Math.sin(lon * 5 + lat * 4) - 0.62) * 1.3;
        const dot = Math.max(0, nx * lx + ny * ly + nz * lz);
        const sh = 0.12 + 0.88 * dot;
        const rim = Math.pow(1 - nz, 3) * 0.55;
        const k = (j * size + i) * 4;
        for (let n = 0; n < 3; n++) {
          let v2 = col[n] * (1 - cl) + 250 * cl;
          v2 = v2 * sh;
          v2 = v2 * (1 - rim) + [143, 211, 255][n] * rim * (0.3 + dot);
          p[k + n] = v2;
        }
        p[k + 3] = 255 * Math.min(1, (1 - Math.sqrt(r2)) * size * 0.5);
      }
    }
    x.putImageData(im, 0, 0);
    return (earths[key] = c);
  }

  // ---------- planets, moons and stars ----------
  const JUP = [[-1, '#efdcc0'], [-0.62, '#c99a6b'], [-0.48, '#f1e0c4'], [-0.3, '#b9845a'], [-0.14, '#f4e4cb'],
    [0.08, '#c4916a'], [0.24, '#ead3ae'], [0.42, '#a9714d'], [0.55, '#efdcbf'], [0.76, '#c7a07c']];

  // light: angle (radians) the light comes FROM, in canvas coordinates
  function body(ctx, b, x, y, r, light = Math.PI) {
    if (r < 0.6) {
      ctx.fillStyle = b.c[0];
      ctx.beginPath();
      ctx.arc(x, y, Math.max(r, 0.6), 0, TAU);
      ctx.fill();
      return;
    }
    const lx = Math.cos(light), ly = Math.sin(light);
    if (b.kind === 'star') return star(ctx, b, x, y, r);
    if (b.id === 'saturn') rings(ctx, x, y, r, true);
    let lit = false;
    if (b.id === 'earth' && land && r > 5) {
      lit = true;
      const dpr = ctx.getTransform().a || 1;
      const e = earth(r * 2 * dpr, [lx * 0.8, -ly * 0.8, 0.6].map((v) => Math.round(v * 20) / 20));
      ctx.drawImage(e, x - r, y - r, r * 2, r * 2);
    } else {
      const g = ctx.createRadialGradient(x + lx * r * 0.45, y + ly * r * 0.45, r * 0.1, x, y, r * 1.05);
      g.addColorStop(0, b.c[0]);
      g.addColorStop(1, b.c[1]);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
      if (r > 4) detail(ctx, b, x, y, r);
    }
    // the night side
    if (lit) return;
    const s = ctx.createLinearGradient(x + lx * r, y + ly * r, x - lx * r, y - ly * r);
    s.addColorStop(0.42, 'rgba(4,6,24,0)');
    s.addColorStop(0.78, 'rgba(4,6,24,.55)');
    s.addColorStop(1, 'rgba(4,6,24,.8)');
    ctx.fillStyle = s;
    ctx.beginPath();
    ctx.arc(x, y, r + 0.3, 0, TAU);
    ctx.fill();
    if (b.id === 'saturn') rings(ctx, x, y, r, false);
  }

  function detail(ctx, b, x, y, r) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.clip();
    const id = b.id;
    if (id === 'jupiter') {
      for (let i = 0; i < JUP.length; i++) {
        const y0 = JUP[i][0], y1 = i + 1 < JUP.length ? JUP[i + 1][0] : 1;
        ctx.fillStyle = JUP[i][1];
        ctx.globalAlpha = 0.75;
        ctx.fillRect(x - r, y + y0 * r, r * 2, (y1 - y0) * r + 0.5);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#c4543a';
      ctx.beginPath();
      ctx.ellipse(x + r * 0.28, y + r * 0.34, r * 0.17, r * 0.09, 0, 0, TAU);
      ctx.fill();
    } else if (id === 'saturn' || id === 'venus' || id === 'uranus' || id === 'neptune') {
      const cols = { saturn: '#e6c48a', venus: '#f6dfa6', uranus: '#bfeef1', neptune: '#5f86ec' };
      ctx.fillStyle = cols[id];
      ctx.globalAlpha = 0.45;
      for (const f of [-0.55, -0.2, 0.15, 0.5]) ctx.fillRect(x - r, y + f * r, r * 2, r * 0.13);
      ctx.globalAlpha = 1;
      if (id === 'neptune') {
        ctx.fillStyle = '#1d3594';
        ctx.beginPath();
        ctx.ellipse(x - r * 0.2, y + r * 0.2, r * 0.16, r * 0.08, 0, 0, TAU);
        ctx.fill();
      }
    } else if (id === 'mars') {
      ctx.fillStyle = 'rgba(120,40,24,.45)';
      ctx.beginPath();
      ctx.ellipse(x - r * 0.2, y + r * 0.1, r * 0.5, r * 0.18, -0.3, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#fff4ec';
      ctx.beginPath();
      ctx.ellipse(x, y - r * 0.93, r * 0.38, r * 0.14, 0, 0, TAU);
      ctx.fill();
    } else if (id === 'moon' || id === 'mercury') {
      ctx.fillStyle = 'rgba(70,64,60,.32)';
      for (const [a, d, s] of [[0.4, 0.5, 0.2], [2.2, 0.35, 0.14], [3.6, 0.6, 0.12], [5.1, 0.25, 0.22], [1.2, 0.75, 0.1]]) {
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * d * r, y + Math.sin(a) * d * r, s * r, 0, TAU);
        ctx.fill();
      }
    } else if (id === 'pluto') {
      ctx.fillStyle = '#fff6ea';
      const hx = x + r * 0.15, hy = y + r * 0.1, s = r * 0.42;
      ctx.beginPath();
      ctx.moveTo(hx, hy + s * 0.9);
      ctx.bezierCurveTo(hx - s * 1.2, hy + s * 0.1, hx - s * 0.6, hy - s * 0.9, hx, hy - s * 0.3);
      ctx.bezierCurveTo(hx + s * 0.6, hy - s * 0.9, hx + s * 1.2, hy + s * 0.1, hx, hy + s * 0.9);
      ctx.fill();
    }
    ctx.restore();
  }

  function rings(ctx, x, y, r, back) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.38);
    ctx.scale(1, 0.26);
    const a0 = back ? Math.PI : 0, a1 = back ? TAU : Math.PI;
    for (const [m, w, c] of [[1.38, 0.24, 'rgba(201,178,140,.35)'], [1.74, 0.42, 'rgba(240,222,184,.9)'], [2.15, 0.24, 'rgba(214,192,152,.8)']]) {
      ctx.strokeStyle = c;
      ctx.lineWidth = w * r;
      ctx.beginPath();
      ctx.arc(0, 0, m * r, a0, a1);
      ctx.stroke();
    }
    ctx.restore();
  }

  function star(ctx, b, x, y, r) {
    const h = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * 1.6);
    h.addColorStop(0, hexA(b.c[1], 0.45));
    h.addColorStop(1, hexA(b.c[1], 0));
    ctx.fillStyle = h;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.6, 0, TAU);
    ctx.fill();
    const g = ctx.createRadialGradient(x - r * 0.15, y - r * 0.15, r * 0.05, x, y, r);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.25, b.c[0]);
    g.addColorStop(1, b.c[1]);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }

  function hexA(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
  }

  // A star field: small dots, a few brighter.
  function stars(ctx, w, h, seed = 7, density = 1) {
    const R = rng(seed);
    const n = Math.round((w * h) / 2600 * density);
    for (let i = 0; i < n; i++) {
      const s = R();
      ctx.globalAlpha = 0.35 + R() * 0.65;
      ctx.fillStyle = s > 0.93 ? '#ffe7c2' : s > 0.86 ? '#cfe8ff' : '#ffffff';
      const r = s > 0.97 ? 1.5 : s > 0.8 ? 1 : 0.6;
      ctx.beginPath();
      ctx.arc(R() * w, R() * h, r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  const hasLand = () => !!land;
  return { TAU, fit, rng, glow, earth, onLand, hasLand, body, star, rings, stars, hexA };
})();
