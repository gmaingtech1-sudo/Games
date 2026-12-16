/* Voyage To Scale — fly from Earth to the nearest star. The distances are real;
   each leg runs at its own warp so the whole trip fits in about five minutes. */
{
  const S = window.STS, D = window.DRAW, V = S.voyage;
  const $ = (id) => document.getElementById(id);
  const TAU = Math.PI * 2;
  const cv = $('game'), arcade = $('arcade');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let ctx = cv.getContext('2d'), W = 300, H = 400, DPR = 1, u = 1;

  // ---------- saved bits ----------
  const store = {
    get(k, d) { try { const v = localStorage.getItem('sts-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('sts-' + k, JSON.stringify(v)); } catch (e) { /* private mode */ } },
  };
  let best = store.get('best', { score: 0, leg: 0 });
  if (!best || typeof best.score !== 'number') best = { score: 0, leg: 0 };
  let muted = !!store.get('muted', false);

  // ---------- sound, synthesised ----------
  const AU = {
    ac: null,
    init() {
      if (!this.ac) { try { this.ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.ac = null; } }
      if (this.ac && this.ac.state === 'suspended') this.ac.resume().catch(() => {});
    },
    tone(f, d = 0.12, type = 'sine', v = 0.1, f2) {
      if (muted || !this.ac) return;
      const t = this.ac.currentTime, o = this.ac.createOscillator(), g = this.ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
      g.gain.setValueAtTime(v, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g).connect(this.ac.destination);
      o.start(t);
      o.stop(t + d + 0.02);
    },
    noise(d = 0.3, v = 0.2) {
      if (muted || !this.ac) return;
      const n = Math.floor(this.ac.sampleRate * d), buf = this.ac.createBuffer(1, n, this.ac.sampleRate), ch = buf.getChannelData(0);
      for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
      const s = this.ac.createBufferSource(), g = this.ac.createGain(), f = this.ac.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 900;
      s.buffer = buf;
      g.gain.value = v;
      s.connect(f).connect(g).connect(this.ac.destination);
      s.start();
    },
  };
  const later = (fs, gap, d, type, v) => fs.forEach((f, i) => setTimeout(() => AU.tone(f, d, type, v), i * gap));
  const sfx = {
    dust: () => AU.tone(900 + Math.random() * 300, 0.06, 'triangle', 0.04),
    fuel: () => { AU.tone(520, 0.1, 'square', 0.04, 780); setTimeout(() => AU.tone(1040, 0.12, 'triangle', 0.05), 70); },
    hit: () => { AU.noise(0.35, 0.35); AU.tone(160, 0.3, 'sawtooth', 0.07, 50); },
    ring: () => AU.tone(380, 0.45, 'sine', 0.12, 1300),
    shield: () => AU.tone(660, 0.25, 'sine', 0.08, 990),
    mile: () => later([523, 659, 784, 1046], 90, 0.25, 'triangle', 0.06),
    over: () => later([392, 330, 262], 160, 0.35, 'triangle', 0.08),
    win: () => later([523, 659, 784, 1046, 1318, 1568], 120, 0.4, 'triangle', 0.08),
  };

  // ---------- sizing ----------
  function resize() {
    const old = { W, H };
    const f = D.fit(cv);
    ctx = f.ctx;
    W = f.w;
    H = f.h;
    DPR = f.dpr;
    u = Math.max(0.8, Math.min(W, H * 0.62) / 400);
    if (G) {
      G.ship.x *= W / old.W; G.ship.tx *= W / old.W;
      G.ship.y *= H / old.H; G.ship.ty *= H / old.H;
    }
    sprites = {};
    if (mode !== 'play') draw(0);
  }

  // ---------- pre-drawn sprites ----------
  let sprites = {};
  function sprite(key, w, h, paint) {
    if (sprites[key]) return sprites[key];
    const c = document.createElement('canvas');
    c.width = Math.ceil(w * DPR);
    c.height = Math.ceil(h * DPR);
    const x = c.getContext('2d');
    x.scale(DPR, DPR);
    paint(x, w, h);
    return (sprites[key] = c);
  }
  function rockImg(o) {
    const s = o.r * 2 + 4, ice = o.type === 'ice';
    const c = document.createElement('canvas');
    c.width = c.height = Math.ceil(s * DPR);
    const x = c.getContext('2d');
    x.scale(DPR, DPR);
    x.translate(s / 2, s / 2);
    const pts = o.shape;
    const path = () => { x.beginPath(); pts.forEach(([a, d], i) => x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d * o.r, Math.sin(a) * d * o.r)); x.closePath(); };
    path();
    x.fillStyle = ice ? '#cdeaf7' : '#97897b';
    x.fill();
    x.save();
    path();
    x.clip();
    x.fillStyle = ice ? 'rgba(70,120,170,.55)' : 'rgba(40,30,30,.55)';
    x.beginPath();
    x.arc(o.r * 0.45, -o.r * 0.45, o.r * 1.05, 0, TAU);
    x.fill();
    x.fillStyle = ice ? 'rgba(255,255,255,.7)' : 'rgba(60,50,45,.45)';
    for (const [a, d, r] of o.craters) {
      x.beginPath();
      x.ellipse(Math.cos(a) * d * o.r, Math.sin(a) * d * o.r, r * o.r, r * o.r * 0.75, a, 0, TAU);
      x.fill();
    }
    x.restore();
    path();
    x.strokeStyle = ice ? 'rgba(255,255,255,.8)' : 'rgba(230,214,196,.55)';
    x.lineWidth = 1.5;
    x.stroke();
    return c;
  }

  // ---------- the run ----------
  let G = null, mode = 'attract', last = 0, looping = false, visible = true, hudAt = 0;
  const keys = {};
  function newRun() {
    return {
      leg: 1, km: V[0].km, fuel: 100, shields: 3, inv: 0, score: 0, t: 0, calm: 2.2,
      ship: { x: W / 2, y: H * 0.78, tx: W / 2, ty: H * 0.78, tilt: 0 },
      things: [], fx: [], pops: [], acc: {}, scenery: [], earthY: 0, shake: 0, end: null, ringHit: false, reached: 0,
    };
  }
  const legOf = (g) => V[Math.min(g.leg, V.length - 1)];
  const scroll = (g) => (230 + 14 * g.leg) * (H / 720);
  const remaining = (g) => (legOf(g).km - g.km) / (legOf(g).warp * S.C);
  const PR = { mars: 0.2, jupiter: 0.46, saturn: 0.28, uranus: 0.24, neptune: 0.23, pluto: 0.12, proxima: 0.62, probe: 0.05 };
  function scene(leg) {
    // where a milestone sits across the screen, and its ring
    const r = PR[leg.sprite] * Math.min(W, H * 0.7);
    const cx = leg.sprite === 'proxima' ? W / 2 : leg.sprite === 'probe' ? W * (0.5 + 0.3 * leg.side) : leg.side > 0 ? W - r * 0.35 : r * 0.35;
    const rx = 52 * u;
    let ringX = leg.side > 0 ? cx - r * (leg.sprite === 'saturn' ? 1.9 : 1) - rx - 10 * u : cx + r * (leg.sprite === 'saturn' ? 1.9 : 1) + rx + 10 * u;
    if (leg.sprite === 'probe') ringX = leg.side > 0 ? cx - 70 * u : cx + 70 * u;
    ringX = Math.max(rx + 8, Math.min(W - rx - 8, ringX));
    return { r, cx, ringX, rx, ring: !['line', 'proxima'].includes(leg.sprite) };
  }

  function spawn(type, g) {
    const v = scroll(g);
    const o = { type, x: 20 + Math.random() * (W - 40), y: -60 * u, vx: 0, vy: 0, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 2, t: 0 };
    if (type === 'rock' || type === 'ice') {
      o.r = (type === 'ice' ? 10 + Math.random() * 18 : 13 + Math.random() * 24) * u;
      o.vy = Math.random() * 50 * u;
      o.vx = (Math.random() - 0.5) * 40 * u;
      o.shape = Array.from({ length: 11 }, (_, i) => [(i / 11) * TAU, 0.74 + Math.random() * 0.26]);
      o.craters = Array.from({ length: 3 }, () => [Math.random() * TAU, Math.random() * 0.5, 0.12 + Math.random() * 0.12]);
      o.img = rockImg(o);
    } else if (type === 'junk') {
      o.r = 15 * u;
      o.vy = 30 * u;
      o.vx = (Math.random() - 0.5) * 60 * u;
      o.vr = (Math.random() - 0.5) * 4;
    } else if (type === 'comet') {
      o.r = 9 * u;
      const dir = Math.random() < 0.5 ? -1 : 1;
      o.x = dir > 0 ? -20 : W + 20;
      o.x = Math.random() < 0.5 ? o.x : Math.random() * W;
      o.vx = (Math.random() < 0.5 ? -1 : 1) * (60 + Math.random() * 110) * u;
      o.vy = v * (0.45 + Math.random() * 0.4);
    } else if (type === 'fuel') {
      o.r = 14 * u;
    } else if (type === 'shield') {
      o.r = 15 * u;
    } else if (type === 'dust') {
      const n = 5 + Math.floor(Math.random() * 4), x0 = 40 + Math.random() * (W - 80), amp = Math.random() * 50 * u;
      for (let i = 0; i < n; i++) g.things.push({ type: 'dust', x: Math.max(16, Math.min(W - 16, x0 + Math.sin(i * 0.8) * amp)), y: -30 * u - i * 34 * u, r: 9 * u, vx: 0, vy: 0, rot: Math.random() * TAU, vr: 2, t: 0 });
      return;
    }
    g.things.push(o);
  }

  function reach(g) {
    const leg = legOf(g), sc = scene(leg);
    g.reached = g.leg;
    g.km = leg.km;
    let bonus = 250 * g.leg;
    const hit = sc.ring && Math.abs(g.ship.x - sc.ringX) < sc.rx * 0.9;
    if (leg.sprite !== 'line') g.scenery.push({ leg, y: g.ship.y, sc, hit });
    if (hit) {
      bonus += 500;
      g.fuel = Math.min(100, g.fuel + 35);
      pop(g, g.ship.x, g.ship.y - 50 * u, leg.sprite === 'probe' ? 'Hi, Voyager! +500' : 'Slingshot! +500', '#8fd3ff');
      burst(g, g.ship.x, g.ship.y, '#8fd3ff', 26);
      sfx.ring();
    }
    g.score += bonus;
    if (g.leg >= V.length - 1) return finish('win');
    const next = V[g.leg + 1];
    const s = leg.km / S.C;
    banner(leg.name, `${S.km(leg.km)} from the Sun · light takes ${s < 172800 ? S.lightTime(s) : S.time(s)} to get here`,
      `${leg.fact} Warp up: ${warpText(next.warp)}.`);
    sfx.mile();
    g.leg++;
    g.calm = 2.2;
  }
  const warpText = (w) => `${S.big(w)}× the speed of light`;
  const at = (leg) => leg.at || leg.name.replace(/^The /, 'the ');
  const pctText = (p) => (p <= 0 ? '0' : p >= 0.01 ? S.sig(p, 2) : p.toFixed(Math.min(12, 1 - Math.floor(Math.log10(p)))).replace(/0+$/, ''));

  let bannerTimer = 0;
  function banner(t, sub, fact) {
    $('banner-title').textContent = t;
    $('banner-sub').textContent = sub;
    $('banner-fact').textContent = fact;
    const b = $('banner');
    b.hidden = false;
    b.style.animation = 'none';
    void b.offsetWidth;
    b.style.animation = '';
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => { b.hidden = true; }, 5200);
  }
  function pop(g, x, y, text, col) { g.pops.push({ x, y, text, col, life: 1.3 }); }
  function burst(g, x, y, col, n = 14, sp = 220) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, s = (0.3 + Math.random()) * sp * u;
      g.fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 + Math.random() * 0.5, max: 1, col, size: (1.5 + Math.random() * 2.5) * u });
    }
  }

  function step(g, dt) {
    g.t += dt;
    const leg = legOf(g), v = scroll(g);
    // flying
    g.km += leg.warp * S.C * dt;
    if (g.km >= leg.km) reach(g);
    if (g.end) return;
    g.fuel -= dt * (2.9 + 0.1 * g.leg);
    if (g.fuel <= 0) { g.fuel = 0; return finish('fuel'); }
    g.calm = Math.max(0, g.calm - dt);
    g.inv = Math.max(0, g.inv - dt);
    g.shake = Math.max(0, g.shake - dt);
    g.earthY += v * 0.3 * dt;

    // the ship
    const sh = g.ship, sp = 470 * u;
    if (keys.left) sh.tx -= sp * dt;
    if (keys.right) sh.tx += sp * dt;
    if (keys.up) sh.ty -= sp * dt;
    if (keys.down) sh.ty += sp * dt;
    sh.tx = Math.max(22 * u, Math.min(W - 22 * u, sh.tx));
    sh.ty = Math.max(H * 0.32, Math.min(H - 46 * u, sh.ty));
    const k = Math.min(1, dt * 16);
    sh.tilt += (Math.max(-0.45, Math.min(0.45, (sh.tx - sh.x) * 0.012)) - sh.tilt) * k;
    sh.x += (sh.tx - sh.x) * k;
    sh.y += (sh.ty - sh.y) * k;
    if (Math.random() < dt * 40) g.fx.push({ x: sh.x + (Math.random() - 0.5) * 8 * u, y: sh.y + 30 * u, vx: (Math.random() - 0.5) * 30 * u, vy: v * 0.6 + 120 * u, life: 0.35, max: 0.35, col: Math.random() < 0.5 ? '#ffc93c' : '#ff5c8a', size: 3 * u });

    // spawning
    const m = (g.calm > 0 ? 0.15 : 1) * (1 + 0.035 * g.leg);
    const rates = { ...leg.rate, fuel: 0.25, dust: 0.42, shield: g.shields < 3 ? 0.03 : 0 };
    for (const t in rates) {
      g.acc[t] = (g.acc[t] || 0) + dt * rates[t] * (t === 'fuel' || t === 'dust' || t === 'shield' ? 1 : m) * (0.5 + Math.random());
      while (g.acc[t] >= 1) { g.acc[t]--; spawn(t, g); }
    }

    // moving things and bumping into them
    const hitR = 11 * u;
    for (const o of g.things) {
      o.t += dt;
      o.x += o.vx * dt;
      o.y += (v + o.vy) * dt;
      o.rot += o.vr * dt;
      if (o.type === 'fuel' || o.type === 'dust' || o.type === 'shield') {
        const dx = sh.x - o.x, dy = sh.y - o.y, d = Math.hypot(dx, dy);
        if (d < 70 * u && d > 1) { o.x += (dx / d) * 260 * u * dt; o.y += (dy / d) * 260 * u * dt; }
        if (d < o.r + 18 * u) {
          o.dead = true;
          if (o.type === 'fuel') { g.fuel = Math.min(100, g.fuel + 28); g.score += 25; pop(g, o.x, o.y, '+fuel', '#ffc93c'); burst(g, o.x, o.y, '#ffc93c', 10, 140); sfx.fuel(); }
          else if (o.type === 'shield') { g.shields = Math.min(3, g.shields + 1); g.score += 50; pop(g, o.x, o.y, '+shield', '#ff5c8a'); burst(g, o.x, o.y, '#ff5c8a', 12, 160); sfx.shield(); }
          else { g.score += 10; burst(g, o.x, o.y, '#ffffff', 4, 90); sfx.dust(); }
        }
      } else if (g.inv <= 0 && Math.hypot(sh.x - o.x, sh.y - o.y) < o.r * 0.82 + hitR) {
        o.dead = true;
        g.shields--;
        g.inv = 1.6;
        g.shake = 0.35;
        burst(g, o.x, o.y, o.type === 'ice' || o.type === 'comet' ? '#cdeaf7' : '#e6c9a8', 22, 260);
        burst(g, sh.x, sh.y, '#ff5c8a', 10, 180);
        sfx.hit();
        if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) { /* not allowed */ }
        if (g.shields <= 0) return finish('wreck');
      }
      if (o.y > H + 90 * u || o.x < -160 || o.x > W + 160) o.dead = true;
    }
    g.things = g.things.filter((o) => !o.dead);
    for (const p of g.fx) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
    g.fx = g.fx.filter((p) => p.life > 0);
    for (const p of g.pops) { p.y -= 40 * u * dt; p.life -= dt; }
    g.pops = g.pops.filter((p) => p.life > 0);
    for (const s of g.scenery) s.y += v * dt;
    g.scenery = g.scenery.filter((s) => s.y - s.sc.r * 2 < H + 100);
  }

  function finish(why) {
    const g = G;
    g.end = why;
    mode = 'over';
    if (why === 'win') g.score += 5000 + Math.round(g.fuel) * 10 + g.shields * 500;
    const isBest = g.score > best.score;
    if (isBest || g.reached > best.leg) {
      best = { score: Math.max(best.score, g.score), leg: Math.max(best.leg, g.reached) };
      store.set('best', best);
    }
    (why === 'win' ? sfx.win : sfx.over)();
    const where = V[g.reached];
    const pct = ((g.km - V[0].km) / (V[V.length - 1].km - V[0].km)) * 100;
    $('over-title').textContent = why === 'win' ? 'You reached another star!' : why === 'fuel' ? 'Out of fuel!' : 'Rocket wrecked!';
    $('over-where').textContent = why === 'win'
      ? 'You flew 40 trillion km to Proxima Centauri. Light takes 4.2 years to make that trip.'
      : `You got ${S.km(g.km)} from the Sun${g.reached ? `, past ${at(where)}` : ''}.`;
    $('over-pct').textContent = why === 'win'
      ? 'At the speed of Voyager 1, the trip would take about 75,000 years.'
      : `That's ${pctText(pct)}% of the way to the nearest star.`;
    $('over-score').textContent = g.score.toLocaleString('en');
    $('over-best').textContent = isBest ? 'New best!' : `Best: ${best.score.toLocaleString('en')}`;
    clearTimeout(bannerTimer);
    $('banner').hidden = true;
    show('over');
    bestLine();
  }

  // ---------- drawing ----------
  const STAR = [[], [], []];
  for (let l = 0; l < 3; l++) for (let i = 0; i < 70 - l * 15; i++) STAR[l].push([Math.random(), Math.random()]);
  let starShift = [0, 0, 0];

  function drawShip(x, y, s, tilt, t, blink) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale(s, s);
    if (blink) ctx.globalAlpha = 0.45;
    // flame
    const fl = 18 + Math.sin(t * 38) * 4 + Math.random() * 4;
    const fg = ctx.createLinearGradient(0, 14, 0, 16 + fl);
    fg.addColorStop(0, '#fff6cf');
    fg.addColorStop(0.35, '#ffc93c');
    fg.addColorStop(1, 'rgba(255,92,138,0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-7, 14);
    ctx.quadraticCurveTo(0, 22 + fl, 7, 14);
    ctx.fill();
    // fins
    ctx.fillStyle = '#ff5c8a';
    ctx.strokeStyle = '#1a1d3a';
    ctx.lineWidth = 1.6;
    for (const sd of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sd * 9, 2);
      ctx.quadraticCurveTo(sd * 20, 10, sd * 18, 22);
      ctx.lineTo(sd * 8, 15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // body
    const body = () => {
      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.bezierCurveTo(10, -22, 12, -6, 10, 16);
      ctx.lineTo(-10, 16);
      ctx.bezierCurveTo(-12, -6, -10, -22, 0, -28);
      ctx.closePath();
    };
    const bg = ctx.createLinearGradient(-11, 0, 11, 0);
    bg.addColorStop(0, '#ffffff');
    bg.addColorStop(0.55, '#eef1fb');
    bg.addColorStop(1, '#b8c0dc');
    body();
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.save();
    body();
    ctx.clip();
    ctx.fillStyle = '#ff5c8a';
    ctx.fillRect(-14, -30, 28, 13);
    ctx.fillRect(-14, 8, 28, 4);
    ctx.fillStyle = 'rgba(20,24,60,.18)';
    ctx.fillRect(4, -30, 10, 50);
    ctx.restore();
    body();
    ctx.stroke();
    // window with a pilot
    ctx.fillStyle = '#8fd3ff';
    ctx.beginPath();
    ctx.arc(0, -5, 6.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#ffd9b8';
    ctx.beginPath();
    ctx.arc(0, -4, 3.8, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#1a1d3a';
    ctx.fillRect(-1.8, -5, 1.1, 1.3);
    ctx.fillRect(0.8, -5, 1.1, 1.3);
    ctx.beginPath();
    ctx.arc(0, -3.4, 1.4, 0.2, Math.PI - 0.2);
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.lineWidth = 1.6;
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    ctx.beginPath();
    ctx.arc(-2.6, -7.6, 1.6, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -5, 6.5, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  function drawThing(o) {
    if (o.type === 'rock' || o.type === 'ice') {
      const s = o.r * 2 + 4;
      ctx.save();
      ctx.translate(o.x, o.y);
      ctx.rotate(o.rot);
      ctx.drawImage(o.img, -s / 2, -s / 2, s, s);
      ctx.restore();
    } else if (o.type === 'junk') {
      const img = sprite('junk', 44 * u, 26 * u, (x, w, h) => {
        x.translate(w / 2, h / 2);
        x.scale(u, u);
        x.fillStyle = '#3d6fd8';
        x.strokeStyle = '#1a1d3a';
        x.lineWidth = 1;
        for (const sd of [-1, 1]) {
          x.fillRect(sd > 0 ? 7 : -21, -6, 14, 12);
          x.strokeRect(sd > 0 ? 7 : -21, -6, 14, 12);
          x.beginPath();
          x.moveTo(sd * 14, -6);
          x.lineTo(sd * 14, 6);
          x.stroke();
        }
        x.fillStyle = '#e4b95c';
        x.fillRect(-7, -8, 14, 16);
        x.fillStyle = '#b88a35';
        x.fillRect(1, -8, 6, 16);
        x.strokeRect(-7, -8, 14, 16);
        x.strokeStyle = '#d9d9e6';
        x.beginPath();
        x.moveTo(0, -8);
        x.lineTo(0, -12);
        x.stroke();
      });
      ctx.save();
      ctx.translate(o.x, o.y);
      ctx.rotate(o.rot);
      ctx.drawImage(img, -22 * u, -13 * u, 44 * u, 26 * u);
      ctx.restore();
    } else if (o.type === 'comet') {
      const a = Math.atan2(o.vy, o.vx) + Math.PI, len = 90 * u;
      const tx = o.x + Math.cos(a) * len, ty = o.y + Math.sin(a) * len;
      const g = ctx.createLinearGradient(o.x, o.y, tx, ty);
      g.addColorStop(0, 'rgba(205,234,247,.85)');
      g.addColorStop(1, 'rgba(143,211,255,0)');
      ctx.fillStyle = g;
      const px = -Math.sin(a) * o.r, py = Math.cos(a) * o.r;
      ctx.beginPath();
      ctx.moveTo(o.x + px, o.y + py);
      ctx.lineTo(tx + px * 2.2, ty + py * 2.2);
      ctx.lineTo(tx - px * 2.2, ty - py * 2.2);
      ctx.lineTo(o.x - px, o.y - py);
      ctx.fill();
      ctx.drawImage(D.glow('rgba(205,234,247,.9)'), o.x - o.r * 2.6, o.y - o.r * 2.6, o.r * 5.2, o.r * 5.2);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r * 0.55, 0, TAU);
      ctx.fill();
    } else if (o.type === 'fuel') {
      const p = 1 + Math.sin(o.t * 6) * 0.12;
      ctx.drawImage(D.glow('rgba(255,201,60,.8)'), o.x - 26 * u * p, o.y - 26 * u * p, 52 * u * p, 52 * u * p);
      const img = sprite('fuel', 22 * u, 30 * u, (x, w, h) => {
        x.scale(u, u);
        x.fillStyle = '#ffc93c';
        x.strokeStyle = '#4a2a00';
        x.lineWidth = 1.5;
        x.beginPath();
        if (x.roundRect) x.roundRect(3, 4, 16, 22, 5); else x.rect(3, 4, 16, 22);
        x.fill();
        x.stroke();
        x.fillStyle = '#4a2a00';
        x.fillRect(7, 1, 8, 4);
        x.beginPath();
        x.moveTo(12, 8);
        x.lineTo(7, 16);
        x.lineTo(11, 16);
        x.lineTo(9, 23);
        x.lineTo(15, 13);
        x.lineTo(11, 13);
        x.closePath();
        x.fill();
        x.fillStyle = 'rgba(255,255,255,.65)';
        x.fillRect(5, 7, 2.5, 14);
      });
      ctx.drawImage(img, o.x - 11 * u, o.y - 15 * u, 22 * u, 30 * u);
    } else if (o.type === 'shield') {
      ctx.drawImage(D.glow('rgba(255,92,138,.7)'), o.x - 28 * u, o.y - 28 * u, 56 * u, 56 * u);
      ctx.strokeStyle = '#ff5c8a';
      ctx.lineWidth = 3 * u;
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(o.x - 6 * u, o.y - 1.5 * u, 12 * u, 3 * u);
      ctx.fillRect(o.x - 1.5 * u, o.y - 6 * u, 3 * u, 12 * u);
    } else if (o.type === 'dust') {
      const s = o.r * (0.8 + Math.sin(o.t * 8 + o.rot) * 0.2);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const rr = i % 2 ? s * 0.3 : s, a = o.rot + (i / 8) * TAU;
        ctx.lineTo(o.x + Math.cos(a) * rr, o.y + Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.drawImage(D.glow('rgba(255,170,200,.6)'), o.x - s * 1.4, o.y - s * 1.4, s * 2.8, s * 2.8);
    }
  }

  function drawMilestone(leg, y, sc, hit) {
    if (leg.sprite === 'line') {
      if (y < -40 || y > H + 40) return;
      const col = /asteroid/.test(leg.name) ? '#e6c9a8' : /helio/.test(leg.name) ? '#ff5c8a' : /Oort/.test(leg.name) ? '#8fd3ff' : '#ffc93c';
      ctx.strokeStyle = col;
      ctx.lineWidth = 3 * u;
      ctx.setLineDash([14 * u, 10 * u]);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
      ctx.setLineDash([]);
      const t = leg.name.replace(/^Out of the/, 'Leaving the');
      ctx.font = `800 ${Math.round(14 * u)}px Unbounded, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      const wd = ctx.measureText(t).width + 24 * u;
      ctx.fillStyle = '#050818';
      ctx.fillRect(W / 2 - wd / 2, y - 14 * u, wd, 28 * u);
      ctx.fillStyle = col;
      ctx.fillText(t, W / 2, y + 5 * u);
      return;
    }
    const r = sc.r;
    if (y + r * 2.2 < 0 || y - r * 2.2 > H) return;
    if (leg.sprite === 'probe') {
      ctx.save();
      ctx.translate(sc.cx, y);
      ctx.scale(u * 1.3, u * 1.3);
      ctx.strokeStyle = '#d9d9e6';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(-26, 14);
      ctx.moveTo(0, 0); ctx.lineTo(24, 10);
      ctx.moveTo(0, 0); ctx.lineTo(4, -34);
      ctx.stroke();
      ctx.fillStyle = '#f4f6ff';
      ctx.beginPath();
      ctx.ellipse(0, -2, 16, 6, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#b8c0dc';
      ctx.beginPath();
      ctx.ellipse(0, -1, 16, 3, 0, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = '#e4b95c';
      ctx.fillRect(-5, 2, 10, 7);
      ctx.fillStyle = '#9aa0b8';
      ctx.fillRect(-30, 12, 8, 5);
      ctx.restore();
      ctx.font = `700 ${Math.round(13 * u)}px "DM Sans", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('Voyager 1', sc.cx, y + 34 * u);
    } else if (leg.sprite === 'proxima') {
      ctx.drawImage(D.glow('rgba(255,90,50,.75)'), sc.cx - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4);
      D.star(ctx, S.B.proxima, sc.cx, y, r);
    } else {
      D.body(ctx, S.B[leg.sprite], sc.cx, y, r, Math.PI / 2 + (leg.side > 0 ? 0.5 : -0.5));
    }
    if (sc.ring && !hit) {
      ctx.save();
      ctx.translate(sc.ringX, y);
      ctx.scale(1, 0.3);
      ctx.drawImage(D.glow('rgba(143,211,255,.5)'), -sc.rx * 1.4, -sc.rx * 1.4, sc.rx * 2.8, sc.rx * 2.8);
      ctx.strokeStyle = '#8fd3ff';
      ctx.lineWidth = 6 * u;
      ctx.beginPath();
      ctx.arc(0, 0, sc.rx, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
  }

  function draw(dt) {
    const g = G, playing = mode !== 'attract' && g;
    const km = playing ? g.km : V[0].km;
    const v = playing ? scroll(g) : 40 * (H / 720);
    const warp = playing ? legOf(g).warp : 1;
    ctx.save();
    if (playing && g.shake > 0) ctx.translate((Math.random() - 0.5) * 10 * u * g.shake, (Math.random() - 0.5) * 10 * u * g.shake);
    // sky, warmer near the Sun
    const near = Math.min(1, V[0].km / km);
    ctx.fillStyle = '#04061a';
    ctx.fillRect(-20, -20, W + 40, H + 40);
    const sg = ctx.createRadialGradient(W / 2, H * 1.25, 0, W / 2, H * 1.25, H * 1.1);
    sg.addColorStop(0, `rgba(255,170,60,${0.4 * near})`);
    sg.addColorStop(1, 'rgba(255,170,60,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, W, H);
    // stars
    const streak = 1 + Math.log10(Math.max(1, warp)) * 0.7;
    for (let l = 0; l < 3; l++) {
      const f = [0.18, 0.4, 0.8][l];
      starShift[l] = (starShift[l] + (v * f * dt) / H) % 1;
      ctx.fillStyle = ['rgba(255,255,255,.45)', 'rgba(220,235,255,.7)', '#ffffff'][l];
      const len = playing ? Math.max(1.2, v * f * 0.03 * streak) : 1.4;
      const sz = [1, 1.4, 1.8][l] * Math.max(1, u * 0.8);
      for (const [sx, sy] of STAR[l]) {
        const y = ((sy + starShift[l]) % 1) * (H + 20) - 10;
        ctx.fillRect(sx * W, y, sz, len);
      }
    }
    // Earth at the start
    const er = Math.min(W * 0.85, H * 0.75);
    const ey = H + er * 0.5 + (playing ? g.earthY : 0);
    if (ey - er < H) {
      ctx.drawImage(D.glow('rgba(143,211,255,.55)'), W / 2 - er * 1.12, ey - er * 1.12, er * 2.24, er * 2.24);
      if (D.hasLand()) ctx.drawImage(D.earth(Math.min(1000, er * 2 * DPR), [0.25, -0.2, 0.9], 15, -32), W / 2 - er, ey - er, er * 2, er * 2);
      else D.body(ctx, S.B.earth, W / 2, ey, er, Math.PI / 2);
    }
    if (playing) {
      for (const s of g.scenery) drawMilestone(s.leg, s.y, s.sc, s.hit);
      const leg = legOf(g);
      if (!g.end || g.end !== 'win') drawMilestone(leg, g.ship.y - remaining(g) * v, scene(leg));
      for (const o of g.things) drawThing(o);
      for (const p of g.fx) {
        ctx.globalAlpha = Math.max(0, p.life / p.max);
        ctx.fillStyle = p.col;
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      }
      ctx.globalAlpha = 1;
      if (g.end !== 'wreck') {
        if (g.inv > 0) {
          ctx.strokeStyle = 'rgba(143,211,255,.6)';
          ctx.lineWidth = 2 * u;
          ctx.beginPath();
          ctx.arc(g.ship.x, g.ship.y, 36 * u, 0, TAU);
          ctx.stroke();
        }
        drawShip(g.ship.x, g.ship.y, u, g.ship.tilt, g.t, g.inv > 0 && Math.floor(g.t * 10) % 2 === 0);
      }
      ctx.textAlign = 'center';
      for (const p of g.pops) {
        ctx.globalAlpha = Math.min(1, p.life * 1.5);
        ctx.font = `800 ${Math.round(15 * u)}px Unbounded, system-ui, sans-serif`;
        ctx.fillStyle = p.col;
        ctx.fillText(p.text, p.x, p.y);
      }
      ctx.globalAlpha = 1;
    } else {
      const t = performance.now() / 1000;
      drawShip(W / 2, H * 0.6 + (calm.matches ? 0 : Math.sin(t * 2) * 6), u * 1.3, calm.matches ? 0 : Math.sin(t * 1.3) * 0.08, t, false);
    }
    ctx.restore();
  }

  // ---------- HUD ----------
  function hud(force) {
    const g = G;
    const now = performance.now();
    if (!force && now - hudAt < 100) return;
    hudAt = now;
    const fl = $('fuel-fill');
    fl.style.width = Math.max(0, g.fuel) + '%';
    fl.parentElement.parentElement.classList.toggle('low', g.fuel < 25);
    $('shields').innerHTML = [0, 1, 2].map((i) => `<i class="${i < g.shields ? 'on' : ''}"></i>`).join('');
    $('hud-score').textContent = g.score.toLocaleString('en');
    const leg = legOf(g), prev = V[Math.min(g.leg, V.length - 1) - 1];
    $('route-from').textContent = prev.name;
    $('route-to').textContent = leg.name;
    $('route-fill').style.width = Math.min(100, ((g.km - prev.km) / (leg.km - prev.km)) * 100) + '%';
    $('hud-dist').textContent = `${S.km(g.km)} from the Sun`;
    $('hud-warp').textContent = warpText(leg.warp);
  }

  // ---------- loop ----------
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    if (mode === 'play') {
      step(G, dt);
      if (mode === 'play') hud();
      else hud(true);
    }
    draw(mode === 'play' || (mode === 'attract' && !calm.matches) ? dt : 0);
    const go = mode === 'play' || (mode === 'attract' && visible && !calm.matches);
    if (go) requestAnimationFrame(frame); else looping = false;
  }
  function run() {
    if (looping) return;
    looping = true;
    last = performance.now();
    requestAnimationFrame(frame);
  }

  // ---------- screens ----------
  const cards = { start: $('card-start'), pause: $('card-pause'), over: $('card-over') };
  function show(which) {
    for (const k in cards) cards[k].hidden = k !== which;
    $('hud').hidden = !(which === null || which === 'pause');
    const f = which && cards[which].querySelector('.btn');
    if (f) f.focus({ preventScroll: true });
  }
  function full(on) {
    arcade.classList.toggle('full', on);
    document.documentElement.classList.toggle('lock', on);
    resize();
  }
  function start() {
    AU.init();
    full(true);
    G = newRun();
    mode = 'play';
    $('banner').hidden = true;
    banner('Launch!', 'Earth: 150 million km from the Sun', `First stop Mars. You're going ${warpText(V[1].warp)}.`);
    show(null);
    hud(true);
    run();
  }
  function pause() {
    if (mode !== 'play') return;
    mode = 'pause';
    show('pause');
  }
  function resume() {
    if (mode !== 'pause') return;
    mode = 'play';
    show(null);
    run();
  }
  function leave() {
    mode = 'attract';
    G = null;
    $('banner').hidden = true;
    full(false);
    show('start');
    arcade.scrollIntoView({ block: 'center' });
    run();
  }
  function bestLine() {
    const t = best.score
      ? `Your best: ${best.score.toLocaleString('en')} points, as far as ${at(V[best.leg])}.`
      : 'No voyages yet. Will you make it to Mars?';
    $('best-line').textContent = t;
    $('start-best').textContent = best.score ? `Best: ${best.score.toLocaleString('en')}` : '';
  }

  $('btn-play').addEventListener('click', start);
  $('btn-again').addEventListener('click', start);
  $('btn-pause').addEventListener('click', pause);
  $('btn-resume').addEventListener('click', resume);
  $('btn-restart').addEventListener('click', start);
  $('btn-quit').addEventListener('click', leave);
  $('btn-leave').addEventListener('click', leave);
  const muteBtn = $('btn-mute');
  const paintMute = () => { muteBtn.setAttribute('aria-pressed', String(muted)); muteBtn.setAttribute('aria-label', muted ? 'Sound off' : 'Sound on'); };
  muteBtn.addEventListener('click', () => { muted = !muted; store.set('muted', muted); paintMute(); AU.init(); });
  paintMute();

  // steering: drag with a finger, follow the mouse, or use the keys
  let drag = null;
  cv.addEventListener('pointerdown', (e) => {
    if (mode !== 'play') return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: G.ship.tx, sy: G.ship.ty };
    try { cv.setPointerCapture(e.pointerId); } catch (err) { /* fine */ }
  });
  cv.addEventListener('pointermove', (e) => {
    if (mode !== 'play') return;
    if (drag && e.pointerId === drag.id) {
      G.ship.tx = drag.sx + (e.clientX - drag.x) * 1.3;
      G.ship.ty = drag.sy + (e.clientY - drag.y) * 1.3;
    } else if (e.pointerType === 'mouse') {
      const r = cv.getBoundingClientRect();
      G.ship.tx = e.clientX - r.left;
      G.ship.ty = e.clientY - r.top;
    }
  });
  const endDrag = (e) => { if (drag && e.pointerId === drag.id) drag = null; };
  cv.addEventListener('pointerup', endDrag);
  cv.addEventListener('pointercancel', endDrag);
  const map = { ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right', ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down' };
  addEventListener('keydown', (e) => {
    if (mode === 'attract') return;
    if (map[e.key]) { keys[map[e.key]] = true; if (mode === 'play') e.preventDefault(); }
    if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
      e.preventDefault();
      if (mode === 'play') pause(); else if (mode === 'pause') resume();
    }
  });
  addEventListener('keyup', (e) => { if (map[e.key]) keys[map[e.key]] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

  const watch = new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) run(); });
  watch.observe(arcade);
  const sizer = new ResizeObserver(() => resize());
  sizer.observe(cv);
  calm.addEventListener && calm.addEventListener('change', run);
  D.onLand(() => { if (mode !== 'play') draw(0); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (mode !== 'play') draw(0); });
  resize();
  bestLine();
  run();
}
