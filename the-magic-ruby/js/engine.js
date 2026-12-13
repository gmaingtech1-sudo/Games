/* The Magic Ruby — the stage. It owns the canvas, the scene (a place from
   places.js and the actors standing in it), the dialogue box and the small
   bits of UI the story uses, and it turns them into promises so chapters can
   be written as plain async functions:

     E.bg('bedroom', { tod: 'morning' });
     E.cast({ leo: { x: 0.4 } });
     await E.say('leo', 'Something strange is happening.');
     await E.play('beam', { ... });

   Quitting a chapter rejects every pending promise with E.ABORT, which
   unwinds the running chapter wherever it is. */
(function (MR) {
  'use strict';

  const U = MR.util;
  const A = MR.art;
  const AU = MR.audio;
  const { TAU, clamp, lerp, rand, easeInOut, glow, rgba, roundRect, ellipse } = U;

  const GROUND = 0.73;
  const ABORT = { abort: true };

  // Who speaks: the name shown, the colour of the name and the pitch of the
  // little blips the text makes as it appears. `art` picks the portrait.
  const VOICES = {
    leo: { name: 'Leo', color: '#e0533a', pitch: 560, art: 'leo' },
    oliver: { name: 'Oliver', color: '#5b9be0', pitch: 470, art: 'oliver' },
    emma: { name: 'Emma', color: '#3fae8c', pitch: 650, art: 'emma' },
    pip: { name: 'Pip', color: '#8bc34a', pitch: 900, art: 'pip' },
    alaric: { name: 'Professor Alaric', color: '#d9b44a', pitch: 300, art: 'alaric' },
    elderly: { name: 'The elderly man', color: '#d9b44a', pitch: 300, art: 'alaricTown' },
    malvek: { name: 'Lord Malvek', color: '#b07ad0', pitch: 220, art: 'malvek' },
    stranger: { name: 'The stranger', color: '#9aa4b4', pitch: 230, art: 'stranger' },
    hooded: { name: 'The hooded figure', color: '#e7c16a', pitch: 210, art: 'hooded' },
    follower: { name: 'Follower', color: '#a09ab8', pitch: 250, art: 'follower' },
    messenger: { name: 'The messenger', color: '#a09ab8', pitch: 250, art: 'messenger' },
    wizard: { name: 'The old wizard', color: '#e8c35a', pitch: 280, art: 'wizard' },
    woman: { name: 'The young woman', color: '#e0a060', pitch: 600, art: 'woman' },
    mum: { name: 'Mum', color: '#e07a8a', pitch: 620, art: 'mum' },
    dad: { name: 'Dad', color: '#7aa6d0', pitch: 360, art: 'dad' },
    librarian: { name: 'The librarian', color: '#a68ac0', pitch: 520, art: 'librarian' },
    shadowking: { name: 'The Shadow King', color: '#ff5a5a', pitch: 160, art: 'shadowking' },
    voice: { name: 'A voice', color: '#ffd36b', pitch: 380, art: 'ruby' },
    ruby: { name: 'The Ruby', color: '#ff6a6a', pitch: 700, art: 'ruby' },
    book: { name: 'The book', color: '#c9a06a', pitch: 180, art: 'book' },
  };

  // Base sizes of the creatures, in children (a child is E.kidH tall).
  const KINDS = {
    person: { size: 1 },
    pip: { size: 0.42 },
    deer: { size: 1.35 },
    crawler: { size: 1 },
    fox: { size: 1.1 },
    butterfly: { size: 1.6 },
    fish: { size: 1.4 },
    lantern: { size: 1.4 },
    wdeer: { size: 1.4 },
    stag: { size: 1.9 },
    rabbit: { size: 1.4 },
    sprite: { size: 1.4 },
    prop: { size: 1 },
  };

  const E = {
    W: 360, H: 640, dpr: 1, hudY: 142, t: 0, kidH: 140, speed: 1, paused: false,
    ABORT, VOICES, GROUND,
    settings: { textSpeed: 'normal', vibrate: true },
    save: { journal: {}, wonders: {} },
    debugWin: false,
    onPersist: null,
  };

  let cvs, g, frameEl, dom = {};
  let bgLayer = null;
  let place = null;
  let placeKey = null;
  let bgO = {};
  let wide = 1;
  let vign = null;
  const actors = new Map();
  let amb = [];
  let fx = [];
  let barks = [];
  let timers = [];
  let tweens = [];
  const pending = new Set();
  let game = null;
  let mode = null;
  let shake = 0;
  let shakeT = 0;
  let flashA = 0;
  let flashCol = '#ffffff';
  let fadeA = 0;
  let fadeCol = '#000000';
  let tint = null;
  let last = 0;
  let pointer = null;
  E.camX = 0;
  E.camTarget = null;

  /* ---------- Promises that can be cancelled ---------- */

  function pend(start) {
    let entry;
    const p = new Promise((resolve, reject) => {
      entry = { reject };
      pending.add(entry);
      start((v) => {
        if (!pending.has(entry)) return;
        pending.delete(entry);
        resolve(v);
      });
    });
    return p;
  }

  E.abort = function () {
    for (const p of [...pending]) { pending.delete(p); p.reject(ABORT); }
    timers = [];
    tweens = [];
    endGame(null);
    mode = null;
    closeDialog();
    hideChoices();
    E.prompt(null);
    dom.card.classList.add('hidden');
    dom.retry.classList.add('hidden');
    barks = [];
  };

  E.wait = (sec) => pend((done) => timers.push({ at: E.t + sec, done }));

  E.tween = function (obj, key, to, dur, ease) {
    const from = obj[key];
    return pend((done) => {
      if (!dur) { obj[key] = to; done(); return; }
      tweens.push({ obj, key, from, to, dur, t: 0, ease: ease || easeInOut, done });
    });
  };

  /* ---------- Setup ---------- */

  E.init = function (frame, canvasEl) {
    frameEl = frame;
    cvs = canvasEl;
    g = cvs.getContext('2d');
    E.g = g;
    for (const id of ['dlg', 'face', 'dlgName', 'dlgText', 'dlgMore', 'choices', 'prompt', 'toast', 'card', 'retry', 'retryText', 'retryAgain', 'retrySkip', 'hud']) dom[id] = document.getElementById(id);
    dom.faceG = dom.face.getContext('2d');
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', () => setTimeout(resize, 200));
    resize();
    frameEl.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    window.addEventListener('keydown', onKey);
    requestAnimationFrame(loop);
  };

  function resize() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const w = Math.round(Math.min(vw, vh * 0.62));
    frameEl.style.width = w + 'px';
    frameEl.style.height = vh + 'px';
    frameEl.style.left = Math.round((vw - w) / 2) + 'px';
    E.W = w;
    E.H = vh;
    E.dpr = Math.min(2, window.devicePixelRatio || 1);
    cvs.width = Math.round(w * E.dpr);
    cvs.height = Math.round(vh * E.dpr);
    cvs.style.width = w + 'px';
    cvs.style.height = vh + 'px';
    E.kidH = Math.min(E.H * 0.2, E.W * 0.42);
    E.hudY = 142;
    frameEl.style.setProperty('--u', (Math.min(w / 380, vh / 700)).toFixed(3));
    vign = null;
    paintBg();
    if (game && game.resize) game.resize();
  }

  /* ---------- Scene ---------- */

  function paintBg() {
    if (!place) return;
    const W = E.W * wide;
    const H = E.H;
    if (!bgLayer) bgLayer = U.canvas(1, 1);
    bgLayer.width = Math.ceil(W * E.dpr);
    bgLayer.height = Math.ceil(H * E.dpr);
    const bg = bgLayer.getContext('2d');
    bg.setTransform(E.dpr, 0, 0, E.dpr, 0, 0);
    bg.clearRect(0, 0, W, H);
    place.draw(bg, W, H, bgO);
  }

  // Change the place. `o` holds the options its painter reads.
  E.bg = function (key, o) {
    const p = MR.places[key];
    if (!p) throw new Error('No place ' + key);
    place = p;
    placeKey = key;
    bgO = Object.assign({}, o || {});
    wide = p.wide || 1;
    E.camX = bgO.cam != null ? bgO.cam * E.W : 0;
    E.camTarget = null;
    paintBg();
    initAmbient();
    if (bgO.music !== undefined) AU.setMusic(bgO.music);
    else if (p.music !== undefined) AU.setMusic(p.music);
  };
  // Change options of the current place; repaints unless told the option only animates.
  E.set = function (o, live) {
    Object.assign(bgO, o);
    if (!live) paintBg();
  };
  E.o = () => bgO;
  E.placeKey = () => placeKey;
  E.wideW = () => E.W * wide;
  E.music = (m) => AU.setMusic(m);
  E.sfx = (n, a) => AU.play(n, a);
  E.setTint = (color, a) => { tint = color ? { color, a: a == null ? 0.4 : a } : null; };

  /* ---------- Actors ---------- */

  function makeActor(id, p) {
    const spec = p.spec || id;
    const kind = p.kind || (A.SPECS[spec] ? 'person' : KINDS[spec] ? spec : 'person');
    return Object.assign({
      id, spec, kind, x: 0.5, y: GROUND, scale: 1, face: 1, pose: 'stand', mood: 'calm', alpha: 1,
      talking: false, walk: null, look: 0, seed: Math.random() * 10, z: 0, t: 0, fly: false,
    }, p);
  }
  // Put actors on stage. Replaces everyone unless `keep` is true.
  E.cast = function (spec, keep) {
    if (!keep) actors.clear();
    for (const id in spec) {
      if (spec[id] === null) { actors.delete(id); continue; }
      const prev = actors.get(id);
      if (prev && keep) Object.assign(prev, spec[id]);
      else actors.set(id, makeActor(id, spec[id]));
    }
  };
  E.add = (id, p) => { actors.set(id, makeActor(id, p || {})); return actors.get(id); };
  E.remove = (id) => actors.delete(id);
  E.actor = (id) => actors.get(id);
  E.actors = () => [...actors.values()];
  E.pose = function (id, pose, extra) {
    const a = actors.get(id);
    if (!a) return;
    if (pose) a.pose = pose;
    if (extra) Object.assign(a, extra);
  };
  E.mood = function (map) {
    for (const id in map) { const a = actors.get(id); if (a) a.mood = map[id]; }
  };
  // Walk an actor to x over `dur` seconds (a speed of about a fifth of the screen a second).
  E.move = function (id, x, dur, o) {
    const a = actors.get(id);
    if (!a) return Promise.resolve();
    o = o || {};
    const d = Math.abs(x - a.x);
    dur = dur == null ? Math.max(0.3, d / 0.22) : dur;
    if (!o.noFace && d > 0.001) a.face = x > a.x ? 1 : -1;
    if (!o.glide && a.kind === 'person') a.walk = 0;
    const pose = a.pose;
    if (a.kind === 'person' && !o.glide) a.pose = null;
    const p = E.tween(a, 'x', x, dur, o.ease || ((k) => k));
    return p.then(() => {
      a.walk = null;
      if (a.kind === 'person' && !o.glide) a.pose = o.pose || (pose && pose !== 'walk' ? pose : 'stand');
      if (o.face) a.face = o.face;
    });
  };
  E.face = function (map) {
    for (const id in map) { const a = actors.get(id); if (a) a.face = map[id]; }
  };

  // Screen position of an actor's feet, head and (if holding it) the Ruby.
  E.pos = function (id) {
    const a = typeof id === 'string' ? actors.get(id) : id;
    if (!a) return null;
    const s = actorScale(a);
    const x = a.x * E.W - E.camX;
    const y = a.y * E.H;
    return { x, y, s, head: [x, y - s * 100 * (a.kind === 'person' ? 1.04 : 0.7)], ruby: a.rubyX != null ? [a.rubyX, a.rubyY] : [x + s * 14 * a.face, y - s * 52] };
  };

  function actorScale(a) {
    const k = KINDS[a.kind] || KINDS.person;
    const sp = A.SPECS[a.spec];
    const h = a.kind === 'person' && sp ? sp.h : 1;
    return (E.kidH / 100) * h * k.size * a.scale;
  }

  function drawActor(a) {
    if (a.hidden || a.alpha <= 0) return;
    let x = a.x * E.W - E.camX;
    let y = a.y * E.H;
    let s = actorScale(a);
    if (a.perch) {
      const host = actors.get(a.perch);
      if (host && !host.hidden) {
        const hs = actorScale(host);
        x = host.x * E.W - E.camX + host.face * hs * 12;
        y = host.y * E.H - hs * 66 + (host.walk != null ? -Math.abs(Math.sin(host.walk)) * 1.6 * hs : 0);
        s *= 0.85;
      }
    }
    if (x < -E.W * 0.5 || x > E.W * 1.5) return;
    a.t = E.t + a.seed;
    g.save();
    g.globalAlpha *= clamp(a.alpha, 0, 1);
    if (a.kind !== 'butterfly' && a.kind !== 'fish' && a.kind !== 'lantern' && a.kind !== 'sprite' && !a.perch && !a.fly && !a.noShadow) {
      ellipse(g, x, y + 1, s * (a.kind === 'deer' ? 46 : a.kind === 'crawler' ? 36 : a.kind === 'pip' ? 20 : 17), s * 4.2);
      g.fillStyle = rgba('#000000', 0.22);
      g.fill();
    }
    g.translate(x, y + (a.fly ? -s * 40 + Math.sin(E.t * 3 + a.seed) * s * 4 : 0));
    if (a.rot) g.rotate(a.rot);
    g.scale(a.face * s, s);
    switch (a.kind) {
      case 'person': {
        const r = A.person(g, a.spec, a);
        a.handLocal = r.hand;
        break;
      }
      case 'pip': A.pip(g, a); break;
      case 'deer': A.moonDeer(g, a); break;
      case 'crawler': A.crawler(g, a); break;
      case 'fox': A.skyFox(g, a); break;
      case 'butterfly': A.butterfly(g, a.t); break;
      case 'fish': A.flyingFish(g, a.t); break;
      case 'lantern': A.lantern(g, a.t, a.hue); break;
      case 'wdeer': A.wingedDeer(g, a.t); break;
      case 'stag': A.horseStag(g, a.t); break;
      case 'rabbit': A.rabbit(g, a.t); break;
      case 'sprite': A.sprite(g, a.t); break;
      case 'prop': if (a.draw) a.draw(g, a.t, a); break;
      default: break;
    }
    g.restore();
    if (a.kind === 'person' && a.ruby && a.rubyAt) {
      a.rubyX = x + a.face * s * a.rubyAt[0];
      a.rubyY = y + s * a.rubyAt[1];
    } else {
      a.rubyX = null;
      a.rubyY = null;
    }
    a.sx = x;
    a.sy = y;
    a.s = s;
  }

  /* ---------- Ambient particles ---------- */

  const AMB = {
    dust: { spawn: (p) => { p.x = Math.random(); p.y = Math.random(); p.vx = rand(-0.004, 0.004); p.vy = rand(-0.006, 0.002); p.r = rand(0.6, 1.6); }, color: '#fff2c0', a: 0.35, glowR: 0 },
    motes: { spawn: (p) => { p.x = Math.random(); p.y = Math.random() * 0.8; p.vx = rand(-0.006, 0.006); p.vy = rand(-0.01, -0.002); p.r = rand(1, 2.2); }, color: '#ffe8a0', a: 0.5, glowR: 6 },
    fireflies: { spawn: (p) => { p.x = Math.random(); p.y = rand(0.3, 0.9); p.vx = rand(-0.02, 0.02); p.vy = rand(-0.02, 0.01); p.r = rand(1.2, 2); }, color: '#d8ff7a', a: 0.8, glowR: 10, blink: true },
    sparkles: { spawn: (p) => { p.x = Math.random(); p.y = Math.random() * 0.9; p.vx = rand(-0.006, 0.006); p.vy = rand(-0.015, -0.004); p.r = rand(0.8, 1.8); p.c = U.pick(['#ffd0f0', '#bfe6ff', '#fff2a0', '#d0ffc8']); }, color: '#ffffff', a: 0.8, glowR: 7, blink: true },
    embers: { spawn: (p) => { p.x = Math.random(); p.y = rand(0.6, 1.05); p.vx = rand(-0.02, 0.03); p.vy = rand(-0.12, -0.05); p.r = rand(1, 2.2); }, color: '#ff8a3a', a: 0.9, glowR: 6, rise: true },
    ash: { spawn: (p) => { p.x = Math.random(); p.y = Math.random(); p.vx = rand(-0.01, 0.01); p.vy = rand(0.008, 0.02); p.r = rand(0.8, 1.8); }, color: '#8a8094', a: 0.45, glowR: 0 },
    leaves: { spawn: (p) => { p.x = Math.random(); p.y = rand(-0.1, 0.6); p.vx = rand(0.01, 0.03); p.vy = rand(0.02, 0.05); p.r = rand(2.5, 4); p.c = U.pick(['#c98a3a', '#a8b04a', '#d9a04a', '#8a9a3a']); p.spin = rand(0, TAU); }, color: '#c98a3a', a: 0.85, glowR: 0, leaf: true },
    mist: { spawn: (p) => { p.x = Math.random(); p.y = rand(0.55, 0.95); p.vx = rand(0.004, 0.012) * (Math.random() < 0.5 ? -1 : 1); p.vy = 0; p.r = rand(50, 90); }, color: '#c8d0e0', a: 0.07, glowR: 0, mist: true },
    rain: { spawn: (p) => { p.x = Math.random(); p.y = Math.random(); p.vx = -0.05; p.vy = rand(1.1, 1.5); p.r = 1; }, color: '#b0c4e8', a: 0.4, glowR: 0, rain: true },
  };

  function initAmbient() {
    amb = [];
    const spec = bgO.amb !== undefined ? bgO.amb : place && place.amb;
    if (!spec) return;
    const list = Array.isArray(spec[0]) ? spec : [spec];
    for (const [type, n] of list) {
      const def = AMB[type];
      if (!def) continue;
      for (let i = 0; i < n; i++) {
        const p = { type, def, life: Math.random() * TAU };
        def.spawn(p);
        amb.push(p);
      }
    }
  }
  E.ambient = function (spec) { bgO.amb = spec; initAmbient(); };

  function updateAmbient(dt) {
    for (const p of amb) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life += dt;
      if (p.def.leaf) p.x += Math.sin(p.life * 2) * 0.002;
      if (p.x < -0.1) p.x += 1.2;
      if (p.x > 1.1) p.x -= 1.2;
      if (p.y < -0.1 || p.y > 1.1) {
        p.def.spawn(p);
        if (p.def.rise) p.y = 1.05;
        else if (p.def.rain || p.def.leaf || p.vy > 0) p.y = -0.05;
        else p.y = 1.05;
      }
    }
  }

  function drawAmbient() {
    const W = E.W;
    const H = E.H;
    for (const p of amb) {
      const d = p.def;
      const x = p.x * W;
      const y = p.y * H;
      let a = d.a;
      if (d.blink) a *= 0.5 + 0.5 * Math.sin(p.life * 3);
      const col = p.c || d.color;
      if (d.mist) { glow(g, x, y, p.r, col, a); continue; }
      if (d.rain) {
        g.strokeStyle = rgba(col, a);
        g.lineWidth = 1;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x - 2, y + 12); g.stroke();
        continue;
      }
      if (d.leaf) {
        g.save();
        g.translate(x, y);
        g.rotate(p.spin + p.life * 2);
        ellipse(g, 0, 0, p.r, p.r * 0.5);
        g.fillStyle = rgba(col, a);
        g.fill();
        g.restore();
        continue;
      }
      if (d.glowR) glow(g, x, y, d.glowR * p.r * 0.6, col, a * 0.6);
      g.fillStyle = rgba(col, a);
      g.fillRect(x - p.r / 2, y - p.r / 2, p.r, p.r);
    }
  }

  /* ---------- Effects ---------- */

  E.flash = function (color, a) { flashCol = color || '#ffffff'; flashA = a == null ? 0.9 : a; };
  E.shake = function (mag, dur) { shake = mag == null ? 8 : mag; shakeT = dur == null ? 0.4 : dur; };
  E.fade = function (to, dur, color) {
    if (color) fadeCol = color;
    const o = { v: fadeA };
    const holder = { get v() { return fadeA; }, set v(x) { fadeA = x; } };
    void o;
    return E.tween(holder, 'v', to, dur == null ? 0.6 : dur);
  };
  E.setFade = (a, color) => { fadeA = a; if (color) fadeCol = color; };
  E.vibrate = function (ms) {
    if (!E.settings.vibrate) return;
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* not supported */ }
  };

  // Sparks flying out from a point.
  E.burst = function (x, y, color, n, speed, life) {
    for (let i = 0; i < (n || 20); i++) {
      const a = rand(0, TAU);
      const v = rand(0.3, 1) * (speed || 160);
      fx.push({ kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: life || rand(0.5, 1), age: 0, color: color || '#ffd36b', r: rand(1.5, 3.5) });
    }
  };
  E.ring = function (x, y, color, r, dur, w) {
    fx.push({ kind: 'ring', x, y, r: r || 80, life: dur || 0.7, age: 0, color: color || '#ffd36b', w: w || 4 });
  };
  E.beamFx = function (x0, y0, x1, y1, color, dur, w) {
    fx.push({ kind: 'beam', x0, y0, x1, y1, life: dur || 0.6, age: 0, color: color || '#ff4a3a', w: w || 10 });
  };
  E.glowFx = function (x, y, r, color, dur) {
    fx.push({ kind: 'glow', x, y, r, life: dur || 1, age: 0, color: color || '#ffd36b' });
  };
  // A soft orb that drifts from one point to another (used for light leaving the Ruby).
  E.orb = function (x0, y0, x1, y1, color, dur, r) {
    return pend((done) => fx.push({ kind: 'orb', x0, y0, x1, y1, life: dur || 0.8, age: 0, color: color || '#ff6a5a', r: r || 14, done }));
  };

  function updateFx(dt) {
    for (const f of fx) {
      f.age += dt;
      if (f.kind === 'spark') { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 0.96; f.vy = f.vy * 0.96 + 30 * dt; }
      if (f.kind === 'orb' && f.age >= f.life && f.done) { f.done(); f.done = null; }
    }
    fx = fx.filter((f) => f.age < f.life);
  }

  function drawFx() {
    for (const f of fx) {
      const k = f.age / f.life;
      switch (f.kind) {
        case 'spark':
          glow(g, f.x, f.y, f.r * 4, f.color, 1 - k);
          g.fillStyle = rgba('#ffffff', 1 - k);
          g.fillRect(f.x - 1, f.y - 1, 2, 2);
          break;
        case 'ring':
          g.strokeStyle = rgba(f.color, (1 - k) * 0.9);
          g.lineWidth = f.w * (1 - k) + 1;
          g.beginPath(); g.arc(f.x, f.y, f.r * U.easeOut(k), 0, TAU); g.stroke();
          break;
        case 'beam': {
          const a = k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85;
          g.save();
          g.globalCompositeOperation = 'lighter';
          g.lineCap = 'round';
          g.strokeStyle = rgba(f.color, 0.5 * a);
          g.lineWidth = f.w * 2.2;
          g.beginPath(); g.moveTo(f.x0, f.y0); g.lineTo(f.x1, f.y1); g.stroke();
          g.strokeStyle = rgba('#fff0e0', 0.9 * a);
          g.lineWidth = f.w * 0.5;
          g.stroke();
          g.restore();
          glow(g, f.x1, f.y1, f.w * 5, f.color, a);
          glow(g, f.x0, f.y0, f.w * 3, f.color, a);
          break;
        }
        case 'glow':
          glow(g, f.x, f.y, f.r, f.color, Math.sin(k * Math.PI));
          break;
        case 'orb': {
          const e = easeInOut(k);
          const x = lerp(f.x0, f.x1, e);
          const y = lerp(f.y0, f.y1, e) - Math.sin(k * Math.PI) * 30;
          glow(g, x, y, f.r * 2.5, f.color, 0.8);
          glow(g, x, y, f.r * 0.8, '#ffffff', 0.8);
          break;
        }
        default: break;
      }
    }
  }

  /* ---------- Barks: short speech bubbles that don't stop play ---------- */

  E.bark = function (who, text, dur) {
    barks = barks.filter((b) => b.who !== who);
    barks.push({ who, text, age: 0, life: dur || Math.max(2.2, text.length * 0.06) });
    if (barks.length > 2) barks.shift();
    const v = VOICES[who];
    AU.play('blip', v ? v.pitch : 500);
  };

  function wrap(text, maxW) {
    const words = text.split(' ');
    const lines = [];
    let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (g.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test;
    }
    if (line) lines.push(line);
    return lines;
  }
  E.wrap = wrap;

  function drawBarks() {
    const fs = Math.round(13 * (E.W / 380) + 2);
    g.font = `600 ${fs}px "Crimson Pro", Georgia, serif`;
    barks.forEach((b, i) => {
      const a = actors.get(b.who);
      const v = VOICES[b.who] || { color: '#ffffff', name: b.who };
      const k = Math.min(1, b.age * 6, (b.life - b.age) * 4);
      const lines = wrap(b.text, E.W * 0.52);
      const w = Math.max(...lines.map((l) => g.measureText(l).width)) + 20;
      const h = lines.length * (fs + 3) + 12;
      let x;
      let y;
      if (a && !a.hidden && a.sx != null) {
        x = clamp(a.sx, w / 2 + 6, E.W - w / 2 - 6);
        y = Math.max(h + 60, a.sy - a.s * (a.kind === 'person' ? 112 : 80)) - i * 4;
      } else {
        x = E.W / 2;
        y = E.hudY + 24 + h + i * (h + 8);
      }
      g.save();
      g.globalAlpha = k;
      roundRect(g, x - w / 2, y - h, w, h, 10);
      g.fillStyle = 'rgba(20,14,26,0.82)';
      g.fill();
      g.strokeStyle = v.color;
      g.lineWidth = 1.5;
      g.stroke();
      if (a && !a.hidden && a.sx != null) {
        g.beginPath();
        g.moveTo(clamp(a.sx, x - w / 2 + 12, x + w / 2 - 12) - 6, y);
        g.lineTo(clamp(a.sx, x - w / 2 + 12, x + w / 2 - 12), y + 8);
        g.lineTo(clamp(a.sx, x - w / 2 + 12, x + w / 2 - 12) + 6, y);
        g.fillStyle = 'rgba(20,14,26,0.82)';
        g.fill();
      }
      g.fillStyle = '#f6efe2';
      g.textAlign = 'center';
      g.textBaseline = 'top';
      lines.forEach((l, j) => g.fillText(l, x, y - h + 6 + j * (fs + 3)));
      g.restore();
    });
  }

  /* ---------- Dialogue ---------- */

  const dlg = { open: false, who: null, text: '', shown: 0, acc: 0, res: null, openedAt: 0, actor: null, art: null, narr: false };
  const SPEEDS = { slow: 26, normal: 48, fast: 100, instant: 100000 };

  function openDialog(who, text, o, res) {
    const v = VOICES[who] || { name: who, color: '#f0e6d0', pitch: 480, art: null };
    dlg.open = true;
    dlg.who = who;
    dlg.text = text;
    dlg.shown = 0;
    dlg.acc = 0;
    dlg.res = res;
    dlg.openedAt = performance.now();
    dlg.narr = who === null;
    dlg.actor = who ? actors.get(who) || null : null;
    dlg.art = (o && o.art) || (dlg.actor ? (dlg.actor.kind === 'person' ? dlg.actor.spec : dlg.actor.kind) : v.art);
    dlg.mood = o && o.mood;
    if (dlg.actor) dlg.actor.talking = true;
    dom.dlg.classList.remove('hidden');
    dom.dlg.classList.toggle('narr', dlg.narr);
    dom.dlg.classList.toggle('thought', !!(o && o.thought));
    dom.dlg.classList.toggle('noface', dlg.narr || !dlg.art);
    dom.dlgName.textContent = dlg.narr ? '' : (o && o.name) || v.name;
    dom.dlgName.style.color = v.color;
    dom.dlg.style.setProperty('--c', v.color);
    dom.dlgText.textContent = '';
    dom.dlgMore.style.visibility = 'hidden';
    dlg.pitch = v.pitch;
  }

  function closeDialog() {
    if (dlg.actor) dlg.actor.talking = false;
    dlg.open = false;
    dlg.actor = null;
    if (dom.dlg) dom.dlg.classList.add('hidden');
  }

  function updateDialog(dt) {
    if (!dlg.open) return;
    if (dlg.shown < dlg.text.length) {
      const cps = SPEEDS[E.settings.textSpeed] || SPEEDS.normal;
      dlg.acc += dt * cps;
      let n = Math.floor(dlg.acc);
      if (n > 0) {
        dlg.acc -= n;
        const before = dlg.shown;
        // Pause a little after full stops and commas.
        while (n-- > 0 && dlg.shown < dlg.text.length) {
          const ch = dlg.text[dlg.shown++];
          if ('.!?'.includes(ch)) { dlg.acc -= cps * 0.18; break; }
          if (',;:—'.includes(ch)) { dlg.acc -= cps * 0.07; break; }
        }
        dom.dlgText.textContent = dlg.text.slice(0, dlg.shown);
        if (!dlg.narr && Math.floor(before / 3) !== Math.floor(dlg.shown / 3) && cps < 1000) AU.play('blip', dlg.pitch * rand(0.94, 1.06));
      }
      if (dlg.shown >= dlg.text.length) finishTyping();
    }
    drawPortrait();
  }

  function finishTyping() {
    dlg.shown = dlg.text.length;
    dom.dlgText.textContent = dlg.text;
    dom.dlgMore.style.visibility = 'visible';
    if (dlg.actor) dlg.actor.talking = false;
  }

  function advanceDialog() {
    if (!dlg.open) return false;
    if (performance.now() - dlg.openedAt < 140) return true;
    if (dlg.shown < dlg.text.length) { finishTyping(); return true; }
    const r = dlg.res;
    AU.play('tap');
    closeDialog();
    if (r) r();
    return true;
  }

  function drawPortrait() {
    const fg = dom.faceG;
    const S = dom.face.width;
    fg.setTransform(1, 0, 0, 1, 0, 0);
    fg.clearRect(0, 0, S, S);
    if (dlg.narr || !dlg.art) return;
    const v = VOICES[dlg.who] || { color: '#f0e6d0' };
    fg.save();
    fg.beginPath();
    fg.arc(S / 2, S / 2, S / 2 - 2, 0, TAU);
    fg.fillStyle = U.linGrad(fg, 0, 0, 0, S, [0, U.shade(v.color, -0.55), 1, U.shade(v.color, -0.75)]);
    fg.fill();
    fg.clip();
    const st = dlg.actor ? Object.assign({}, dlg.actor) : { t: 0, pose: 'stand', mood: dlg.mood || 'calm', seed: 1 };
    st.t = E.t + (st.seed || 0);
    st.talking = dlg.shown < dlg.text.length;
    st.walk = null;
    if (st.pose === 'lie' || !st.pose) st.pose = 'stand';
    st.ruby = false;
    const art = dlg.art;
    if (art === 'ruby') {
      A.drawRuby(fg, S / 2, S / 2, S * 0.22, { t: E.t, glow: 0.8 });
    } else if (art === 'book') {
      A.drawBook(fg, S * 0.2, S * 0.3, S * 0.6, S * 0.42, '#6a2a3a', { mark: false });
    } else if (art === 'pip') {
      fg.translate(S / 2, S * 1.38);
      fg.scale(S / 52, S / 52);
      A.pip(fg, st);
    } else if (art === 'deer') {
      fg.translate(S * 0.2, S * 1.25);
      fg.scale(S / 70, S / 70);
      A.moonDeer(fg, st);
    } else if (A.SPECS[art]) {
      const sc = S / 34;
      fg.translate(S / 2, S / 2 + 80 * sc + S * 0.06);
      fg.scale(sc, sc);
      A.person(fg, art, st);
    }
    fg.restore();
    fg.beginPath();
    fg.arc(S / 2, S / 2, S / 2 - 2, 0, TAU);
    fg.lineWidth = 3;
    fg.strokeStyle = v.color;
    fg.stroke();
  }

  // A line of speech. `who` is a voice id; the actor with that id talks.
  E.say = function (who, text, o) {
    return pend((done) => openDialog(who, text, o, done));
  };
  // Narration: the book's own voice.
  E.nar = function (text) {
    return pend((done) => openDialog(null, text, null, done));
  };
  E.dialogOpen = () => dlg.open;

  /* ---------- Choices, cards, prompts, toasts ---------- */

  function hideChoices() {
    if (!dom.choices) return;
    dom.choices.innerHTML = '';
    dom.choices.classList.add('hidden');
  }
  E.choice = function (options, o) {
    return pend((done) => {
      dom.choices.innerHTML = '';
      if (o && o.q) {
        const q = document.createElement('div');
        q.className = 'q';
        q.textContent = o.q;
        dom.choices.appendChild(q);
      }
      options.forEach((txt, i) => {
        const b = document.createElement('button');
        b.className = 'choice';
        b.textContent = txt;
        b.addEventListener('pointerdown', (e) => e.stopPropagation());
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          AU.play('chime');
          hideChoices();
          done(i);
        });
        dom.choices.appendChild(b);
      });
      dom.choices.classList.remove('hidden');
    });
  };

  // A full-screen title card: chapter headings, verses, the end.
  let cardSeq = 0;
  E.card = function (html, o) {
    o = o || {};
    return pend((done) => {
      const el = dom.card;
      el.innerHTML = `<div class="inner ${o.cls || ''}">${html}</div><div class="tapnote">tap to continue</div>`;
      el.classList.remove('hidden', 'out');
      el.style.setProperty('--bg', o.bg || 'rgba(5,4,10,0.94)');
      const t0 = performance.now();
      const minT = o.min == null ? 900 : o.min;
      const my = ++cardSeq;
      let over = false;
      const finish = () => {
        if (over) return;
        over = true;
        el.removeEventListener('pointerdown', onTap);
        el.classList.add('out');
        setTimeout(() => { if (cardSeq === my) { el.classList.add('hidden'); el.classList.remove('out'); } }, 450);
        done();
      };
      const onTap = (e) => {
        e.stopPropagation();
        if (performance.now() - t0 < minT) return;
        AU.play('tap');
        finish();
      };
      el.addEventListener('pointerdown', onTap);
      if (o.auto) setTimeout(() => { if (cardSeq === my) finish(); }, o.auto * 1000);
      if (o.sfx) AU.play(o.sfx);
    });
  };

  E.prompt = function (text) {
    if (!dom.prompt) return;
    if (!text) { dom.prompt.classList.add('hidden'); return; }
    dom.prompt.textContent = text;
    dom.prompt.classList.remove('hidden');
  };

  let toastTimer = 0;
  E.toast = function (text, cls) {
    dom.toast.textContent = text;
    dom.toast.className = 'show ' + (cls || '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { dom.toast.className = ''; }, 2800);
  };

  E.journal = function (key, label) {
    if (!E.save.journal) E.save.journal = {};
    const fresh = !E.save.journal[key];
    E.save.journal[key] = true;
    if (fresh) {
      AU.play('page');
      E.toast('✦ Journal: ' + label);
      if (E.onPersist) E.onPersist();
    }
  };
  E.wonder = function (key, label) {
    if (!E.save.wonders) E.save.wonders = {};
    const fresh = !E.save.wonders[key];
    E.save.wonders[key] = true;
    if (fresh) {
      AU.play('sparkle');
      const n = Object.keys(E.save.wonders).length;
      E.toast(`✦ Wonder of Eldoria: ${label} (${n}/8)`, 'wonder');
      if (E.onPersist) E.onPersist();
    }
  };

  E.retry = function (hint, canSkip) {
    return pend((done) => {
      dom.retryText.textContent = hint || 'Try again.';
      dom.retrySkip.classList.toggle('hidden', !canSkip);
      dom.retry.classList.remove('hidden');
      const close = (v) => {
        dom.retry.classList.add('hidden');
        dom.retryAgain.onclick = null;
        dom.retrySkip.onclick = null;
        AU.play('tap');
        done(v);
      };
      dom.retryAgain.onclick = (e) => { e.stopPropagation(); close('retry'); };
      dom.retrySkip.onclick = (e) => { e.stopPropagation(); close('skip'); };
    });
  };

  /* ---------- Mini-games ---------- */

  function endGame(result) {
    if (!game) return;
    const g0 = game;
    game = null;
    if (g0.cleanup) g0.cleanup();
    E.prompt(null);
    if (result && g0.done) g0.done(result);
  }

  // Run one attempt of a mini-game. Resolves with { ok, hint }.
  E.game = function (name, opts) {
    const make = MR.games && MR.games[name];
    if (!make) return Promise.resolve({ ok: true });
    return pend((done) => {
      const inst = make(E, opts || {}, (r) => endGame(r || { ok: true }));
      inst.done = done;
      inst.name = name;
      game = inst;
      if (E.debugWin) timers.push({ at: E.t + 0.4, done: () => { if (game === inst) endGame({ ok: true }); } });
    });
  };
  // A mini-game with retries: after two misses the player may skip it.
  E.play = async function (name, opts) {
    let fails = 0;
    for (;;) {
      const r = await E.game(name, opts);
      if (r.ok) { AU.play('success'); return r; }
      fails++;
      AU.play('fail');
      const choice = await E.retry(r.hint, fails >= 2);
      if (choice === 'skip') return { ok: true, skipped: true };
      if (opts && opts.onRetry) opts.onRetry();
    }
  };
  E.inGame = () => !!game;
  E.currentGame = () => game;

  /* ---------- Explore: tap things in a room ---------- */

  // spots: [{ id, x, y, r, label, run: async () => {}, once, when: () => bool, exit }]
  // Coordinates are fractions of the screen (x of the scene's width when wide).
  // With `walker`, tapping the floor walks that actor there and the camera follows.
  E.explore = function (o) {
    return pend((done) => {
      mode = { type: 'explore', o, spots: o.spots, busy: false, done, seen: {}, born: E.t };
      if (o.prompt !== false) E.prompt(o.prompt || 'Tap the glimmers to look around');
    });
  };
  E.inExplore = () => mode && mode.type === 'explore';

  function liveSpots() {
    if (!mode) return [];
    return mode.spots.filter((s) => !(s.once !== false && mode.seen[s.id] && !s.exit && s.once !== 'never') && (!s.when || s.when()));
  }

  async function runSpot(s) {
    const m = mode;
    m.busy = true;
    E.prompt(null);
    AU.play('tap');
    try {
      const walker = m.o.walker && actors.get(m.o.walker);
      if (walker && s.walk !== false) {
        const tx = s.wx != null ? s.wx : s.x;
        if (Math.abs(tx - walker.x) > 0.04) await E.move(walker.id, tx - (tx > walker.x ? 0.06 : -0.06));
      }
      if (s.run) await s.run();
      m.seen[s.id] = true;
      if (mode !== m) return;
      const finished = s.exit || (m.o.until && m.o.until());
      if (finished) {
        mode = null;
        E.prompt(null);
        m.done();
        return;
      }
      m.busy = false;
      if (m.o.prompt !== false) E.prompt(m.o.prompt2 || m.o.prompt || 'Tap the glimmers to look around');
    } catch (e) {
      if (e !== ABORT) console.error(e);
    }
  }

  function exploreDown(x, y) {
    const m = mode;
    if (!m || m.busy || E.t - m.born < 0.25) return;
    let best = null;
    let bd = 1e9;
    for (const s of liveSpots()) {
      const sx = s.x * E.W - E.camX;
      const sy = s.y * E.H;
      const d = Math.hypot(sx - x, sy - y);
      const r = (s.r || 0.07) * E.W + 14;
      if (d < r && d < bd) { best = s; bd = d; }
    }
    if (best) { runSpot(best); return; }
    const walker = m.o.walker && actors.get(m.o.walker);
    if (walker && y > E.H * 0.45) {
      const tx = clamp((x + E.camX) / E.W, m.o.minX == null ? 0.06 : m.o.minX, m.o.maxX == null ? wide - 0.06 : m.o.maxX);
      walker.tw = tx;
      tweens = tweens.filter((tw) => !(tw.obj === walker && tw.key === 'x'));
      E.move(walker.id, tx).catch(() => {});
    }
  }

  function drawExplore() {
    if (!mode || mode.type !== 'explore' || mode.busy) return;
    const fs = Math.round(11 * (E.W / 380) + 2);
    g.font = `600 ${fs}px "Crimson Pro", Georgia, serif`;
    g.textAlign = 'center';
    g.textBaseline = 'top';
    for (const s of liveSpots()) {
      const x = s.x * E.W - E.camX;
      const y = s.y * E.H;
      if (x < -30 || x > E.W + 30) continue;
      const seen = mode.seen[s.id];
      const p = 0.5 + 0.5 * Math.sin(E.t * 3 + s.x * 9);
      const col = s.exit ? '#9ad0ff' : s.key ? '#ffd36b' : '#fff2d0';
      glow(g, x, y, 22 + p * 6, col, seen ? 0.25 : 0.55);
      g.strokeStyle = rgba(col, seen ? 0.35 : 0.85);
      g.lineWidth = 1.6;
      g.beginPath(); g.arc(x, y, 9 + p * 3, 0, TAU); g.stroke();
      g.fillStyle = rgba('#ffffff', seen ? 0.4 : 0.95);
      g.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU + E.t * 0.6;
        g.lineTo(x + Math.cos(a) * 5, y + Math.sin(a) * 5);
        g.lineTo(x + Math.cos(a + TAU / 8) * 1.8, y + Math.sin(a + TAU / 8) * 1.8);
      }
      g.closePath();
      g.fill();
      if (s.label) {
        const tw = g.measureText(s.label).width + 10;
        roundRect(g, x - tw / 2, y + 16, tw, fs + 6, 6);
        g.fillStyle = 'rgba(15,10,20,0.6)';
        g.fill();
        g.fillStyle = rgba('#f6efe2', seen ? 0.6 : 1);
        g.fillText(s.label, x, y + 19);
      }
    }
  }

  /* ---------- Input ---------- */

  function localPoint(e) {
    const r = frameEl.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top, id: e.pointerId, t: E.t };
  }

  function onDown(e) {
    if (e.target.closest && e.target.closest('button, .screen, #card, #retry, #choices, a, input, select')) return;
    AU.unlock();
    const p = localPoint(e);
    if (pointer && pointer.id !== p.id) return;
    pointer = p;
    if (E.paused) return;
    if (dlg.open) { advanceDialog(); pointer = null; return; }
    if (game && game.down) { game.down(p); return; }
    if (mode && mode.type === 'explore') exploreDown(p.x, p.y);
  }
  function onMove(e) {
    if (!pointer || e.pointerId !== pointer.id) return;
    const p = localPoint(e);
    pointer = p;
    if (E.paused) return;
    if (game && game.move) game.move(p);
  }
  function onUp(e) {
    if (!pointer || e.pointerId !== pointer.id) return;
    const p = localPoint(e);
    pointer = null;
    if (game && game.up) game.up(p);
  }
  function onKey(e) {
    if (e.key === ' ' || e.key === 'Enter') {
      if (dlg.open && !E.paused) { e.preventDefault(); advanceDialog(); }
    }
  }
  E.pointer = () => pointer;

  /* ---------- Loop ---------- */

  function update(dt) {
    for (const tm of timers) if (E.t >= tm.at) { tm.fired = true; tm.done(); }
    timers = timers.filter((tm) => !tm.fired);
    for (const tw of tweens) {
      tw.t += dt;
      const k = clamp(tw.t / tw.dur, 0, 1);
      const prev = tw.obj[tw.key];
      tw.obj[tw.key] = lerp(tw.from, tw.to, tw.ease(k));
      if (tw.key === 'x' && tw.obj.walk != null) tw.obj.walk += Math.abs(tw.obj[tw.key] - prev) * 34 * (E.W / Math.max(1, E.kidH * 2.4));
      if (k >= 1) { tw.fin = true; tw.done(); }
    }
    tweens = tweens.filter((tw) => !tw.fin);
    // Followers keep pace with the one they follow.
    for (const a of actors.values()) {
      if (!a.follow) continue;
      const host = actors.get(a.follow);
      if (!host) continue;
      const target = host.x + (a.followOff || -0.12) * host.face;
      const d = target - a.x;
      if (Math.abs(d) > 0.02) {
        const step = Math.sign(d) * Math.min(Math.abs(d), dt * 0.26);
        a.x += step;
        a.face = d > 0 ? 1 : -1;
        if (a.kind === 'person') { a.walk = (a.walk || 0) + Math.abs(step) * 34 * (E.W / Math.max(1, E.kidH * 2.4)); a.pose = null; }
      } else if (a.walk != null) {
        a.walk = null;
        if (a.kind === 'person') a.pose = 'stand';
        a.face = host.face;
      }
    }
    // Camera follows the walker in wide scenes.
    if (wide > 1) {
      const fol = mode && mode.o && mode.o.walker ? actors.get(mode.o.walker) : E.camFollow ? actors.get(E.camFollow) : null;
      let target = E.camTarget;
      if (fol) target = fol.x * E.W - E.W / 2;
      if (target != null) {
        target = clamp(target, 0, E.W * (wide - 1));
        E.camX += (target - E.camX) * Math.min(1, dt * 3);
      }
    }
    if (shakeT > 0) shakeT -= dt;
    flashA = Math.max(0, flashA - dt * 1.6);
    for (const b of barks) b.age += dt;
    barks = barks.filter((b) => b.age < b.life);
    updateAmbient(dt);
    updateFx(dt);
    updateDialog(dt);
    if (game && game.update) game.update(dt);
    if (E.auto) autoPlay(dt);
  }

  // ?auto: the story plays itself, for testing every chapter end to end.
  let autoT = 0;
  function autoPlay(dt) {
    autoT += dt / Math.max(1, E.speed);
    if (autoT < 0.1) return;
    autoT = 0;
    if (!dom.card.classList.contains('hidden') && !dom.card.classList.contains('out')) { dom.card.dispatchEvent(new Event('pointerdown')); return; }
    if (!dom.retry.classList.contains('hidden')) { (dom.retrySkip.classList.contains('hidden') ? dom.retryAgain : dom.retrySkip).click(); return; }
    const btn = !dom.choices.classList.contains('hidden') && dom.choices.querySelector('button');
    if (btn) { btn.click(); return; }
    if (dlg.open) {
      if (dlg.shown < dlg.text.length) finishTyping();
      else { dlg.openedAt = 0; advanceDialog(); }
      return;
    }
    if (mode && mode.type === 'explore' && !mode.busy) {
      const live = liveSpots();
      const pick = live.find((s) => !mode.seen[s.id] && !s.exit) || live.find((s) => s.exit) || live[0];
      if (pick) runSpot(pick);
    }
  }

  function drawVignette() {
    if (!vign) {
      vign = U.canvas(E.W, E.H);
      const v = vign.getContext('2d');
      v.fillStyle = U.radGrad(v, E.W / 2, E.H * 0.45, Math.min(E.W, E.H) * 0.35, Math.max(E.W, E.H) * 0.72, [0, 'rgba(0,0,0,0)', 1, 'rgba(0,0,0,0.5)']);
      v.fillRect(0, 0, E.W, E.H);
    }
    g.drawImage(vign, 0, 0, E.W, E.H);
  }

  function draw() {
    const W = E.W;
    const H = E.H;
    g.setTransform(E.dpr, 0, 0, E.dpr, 0, 0);
    g.fillStyle = '#05040a';
    g.fillRect(0, 0, W, H);
    g.save();
    if (shakeT > 0) g.translate(rand(-shake, shake) * (shakeT / 0.4), rand(-shake, shake) * (shakeT / 0.4));
    if (bgLayer && place) {
      const sx = Math.round(E.camX * E.dpr);
      g.drawImage(bgLayer, sx, 0, Math.min(bgLayer.width - sx, Math.round(W * E.dpr)), bgLayer.height, 0, 0, Math.min(bgLayer.width - sx, Math.round(W * E.dpr)) / E.dpr, H);
      if (place.anim) {
        g.save();
        g.translate(-E.camX, 0);
        place.anim(g, W * wide, H, E.t, bgO);
        g.restore();
      }
    }
    if (game && game.drawBack) game.drawBack(g);
    drawAmbient();
    const list = [...actors.values()].sort((a, b) => (a.y + a.z * 0.001) - (b.y + b.z * 0.001) || (a.perch ? 1 : 0) - (b.perch ? 1 : 0));
    for (const a of list) if (!a.perch) drawActor(a);
    for (const a of list) if (a.perch) drawActor(a);
    if (place && place.fg) {
      g.save();
      g.translate(-E.camX, 0);
      place.fg(g, W * wide, H, E.t, bgO);
      g.restore();
    }
    if (tint) { g.fillStyle = rgba(tint.color, tint.a); g.fillRect(0, 0, W, H); }
    drawVignette();
    if (game && game.draw) game.draw(g);
    drawFx();
    drawExplore();
    drawBarks();
    g.restore();
    if (flashA > 0) { g.fillStyle = rgba(flashCol, Math.min(1, flashA)); g.fillRect(0, 0, W, H); }
    if (fadeA > 0) { g.fillStyle = rgba(fadeCol, Math.min(1, fadeA)); g.fillRect(0, 0, W, H); }
  }

  function loop(now) {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    if (!E.paused) {
      const d = dt * E.speed;
      E.t += d;
      try { update(d); } catch (e) { console.error(e); }
    } else {
      drawPortrait();
    }
    try { draw(); } catch (e) { console.error(e); }
  }

  /* ---------- Small drawing helpers the games share ---------- */

  E.drawHearts = function (n, max, x, y) {
    for (let i = 0; i < max; i++) {
      const hx = x + i * 22;
      g.save();
      g.translate(hx, y);
      g.beginPath();
      g.moveTo(0, 5);
      g.bezierCurveTo(-9, -2, -6, -9, 0, -4);
      g.bezierCurveTo(6, -9, 9, -2, 0, 5);
      g.fillStyle = i < n ? '#ff4a5a' : 'rgba(255,255,255,0.15)';
      g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.4)';
      g.lineWidth = 1;
      g.stroke();
      g.restore();
    }
  };
  E.drawMeter = function (k, x, y, w, h, color, label) {
    roundRect(g, x, y, w, h, h / 2);
    g.fillStyle = 'rgba(10,8,16,0.6)';
    g.fill();
    if (k > 0) {
      roundRect(g, x, y, Math.max(h, w * clamp(k, 0, 1)), h, h / 2);
      g.fillStyle = color || '#ffd36b';
      g.fill();
    }
    g.strokeStyle = 'rgba(255,255,255,0.35)';
    g.lineWidth = 1;
    roundRect(g, x, y, w, h, h / 2);
    g.stroke();
    if (label) {
      const fs = Math.round(11 * (E.W / 380) + 2);
      g.font = `600 ${fs}px "Crimson Pro", Georgia, serif`;
      g.fillStyle = '#f6efe2';
      g.textAlign = 'left';
      g.textBaseline = 'bottom';
      g.fillText(label, x, y - 3);
    }
  };
  E.text = function (s, x, y, size, color, align, weight) {
    g.font = `${weight || 600} ${Math.round(size * (E.W / 380) + 2)}px "Crimson Pro", Georgia, serif`;
    g.fillStyle = color || '#f6efe2';
    g.textAlign = align || 'center';
    g.textBaseline = 'middle';
    g.fillText(s, x, y);
  };

  MR.engine = E;
})(window.MR = window.MR || {});
