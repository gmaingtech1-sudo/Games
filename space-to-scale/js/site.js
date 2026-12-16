/* Space To Scale — the interactive parts of the page (the game is in game.js). */
{
  const S = window.STS, D = window.DRAW, B = S.B;
  const $ = (id) => document.getElementById(id);
  const TAU = Math.PI * 2;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const state = { a: 'jupiter', b: 'earth', trip: 'sun', model: 'football', zoom: 0, speed: 60 };
  const redraws = [];
  const font = (w, px) => `${w} ${px}px "DM Sans", system-ui, sans-serif`;

  // ================= Hero =================
  const hero = $('hero-art'), room = $('hero-room');
  function drawHero() {
    const { ctx, w, h } = D.fit(hero);
    ctx.fillStyle = '#070b26';
    ctx.fillRect(0, 0, w, h);
    D.stars(ctx, w, h, 11, 1.3);
    const rr = room.getBoundingClientRect(), hr = hero.getBoundingClientRect();
    const rowY = rr.top - hr.top + rr.height * 0.56;
    const R = Math.min(w * 0.72, rr.height * 2.6);                     // the Sun's radius on screen
    const k = R / (S.SUN_D / 2);                                       // px per km
    const limb = Math.max(18, w * 0.07);
    const cy = rowY + R * 0.35, cx = limb - Math.sqrt(R * R - (R * 0.35) ** 2);

    // the Sun's glow and disc
    const g0 = ctx.createRadialGradient(cx, cy, R * 0.97, cx, cy, R * 1.22);
    g0.addColorStop(0, 'rgba(255,150,40,.55)');
    g0.addColorStop(1, 'rgba(255,150,40,0)');
    ctx.fillStyle = g0;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.22, 0, TAU);
    ctx.fill();
    const g1 = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
    g1.addColorStop(0, '#fff8dc');
    g1.addColorStop(0.72, '#ffd75e');
    g1.addColorStop(0.93, '#ffae2c');
    g1.addColorStop(1, '#ff8a1f');
    ctx.fillStyle = g1;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, TAU);
    ctx.fill();
    // granules near the visible edge
    const rnd = D.rng(5);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, TAU);
    ctx.clip();
    for (let i = 0; i < 900; i++) {
      const a = -0.9 + rnd() * 1.5, d = R * (0.8 + rnd() * 0.2);
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,250,220,.12)' : 'rgba(230,110,20,.1)';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1 + rnd() * R * 0.005, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    // prominences: loops of hot gas on the edge
    ctx.lineCap = 'round';
    for (const [a, s] of [[-0.3, 0.014], [-0.12, 0.009], [0.1, 0.012]]) {
      const x0 = cx + Math.cos(a - s) * R, y0 = cy + Math.sin(a - s) * R;
      const x1 = cx + Math.cos(a + s) * R, y1 = cy + Math.sin(a + s) * R;
      const xm = cx + Math.cos(a) * R * (1 + s * 1.8), ym = cy + Math.sin(a) * R * (1 + s * 1.8);
      ctx.strokeStyle = 'rgba(255,120,40,.8)';
      ctx.lineWidth = Math.max(2, R * 0.004);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(xm * 2 - (x0 + x1) / 2, ym * 2 - (y0 + y1) / 2, x1, y1);
      ctx.stroke();
    }
    const sy = rowY + 64, sx = cx + Math.sqrt(Math.max(0, R * R - (cy - sy) ** 2));
    label(ctx, 'The Sun', sx + 14, sy, '#ffe9a8', 'left', 15);

    // the planets, all at the Sun's scale
    const span = w - limb - Math.max(16, w * 0.03);
    const at = { mercury: 0.045, venus: 0.075, earth: 0.108, mars: 0.14, jupiter: 0.3, saturn: 0.55, uranus: 0.78, neptune: 0.94 };
    const smalls = ['mercury', 'venus', 'earth', 'mars'];
    ctx.lineWidth = 1;
    S.planets.forEach((b) => {
      const x = limb + span * at[b.id], r = (b.d / 2) * k;
      D.body(ctx, b, x, rowY, r, Math.PI);
      const i = smalls.indexOf(b.id);
      const isEarth = b.id === 'earth';
      ctx.fillStyle = isEarth ? '#ff5c8a' : '#ffffff';
      if (i >= 0) {
        const ly = rowY - Math.max(46, R * 0.13) - (3 - i) * 22;
        ctx.strokeStyle = isEarth ? '#ff5c8a' : 'rgba(255,255,255,.6)';
        ctx.beginPath();
        ctx.moveTo(x + 0.5, rowY - r - 4);
        ctx.lineTo(x + 0.5, ly + 4);
        ctx.stroke();
        ctx.font = font(isEarth ? 700 : 600, 14);
        ctx.textAlign = 'left';
        ctx.fillText(isEarth ? 'Earth, you are here' : b.name, x + 5, ly);
        if (isEarth) {
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(x, rowY, r + 6, 0, TAU);
          ctx.stroke();
          ctx.lineWidth = 1;
        }
      } else {
        const ext = b.id === 'saturn' ? r * 1.1 : r;
        ctx.font = font(600, 14);
        ctx.textAlign = 'center';
        ctx.fillText(b.name, x, rowY + ext + 22);
      }
    });
  }
  redraws.push(drawHero);

  // ================= Size comparer =================
  const selA = $('cmp-a'), selB = $('cmp-b'), stage = $('cmp-stage');
  const opts = (sel) => {
    const g = (label, list) => `<optgroup label="${label}">${list.map((b) => `<option value="${b.id}">${esc(b.the ? 'The ' + b.name : b.name)}</option>`).join('')}</optgroup>`;
    sel.innerHTML = g('Planets and moons', S.bodies.filter((b) => b.kind !== 'star')) + g('Stars', S.bodies.filter((b) => b.kind === 'star'));
  };
  opts(selA);
  opts(selB);
  const presets = [['earth', 'moon'], ['jupiter', 'earth'], ['sun', 'earth'], ['proxima', 'jupiter'], ['betelgeuse', 'sun']];
  $('cmp-presets').innerHTML = presets.map(([a, b]) => `<button type="button" data-a="${a}" data-b="${b}">${B[a].name} vs ${B[b].name}</button>`).join('');
  const notes = {
    sun: 'The Sun holds 99.8% of all the stuff in the Solar System.',
    betelgeuse: 'Put Betelgeuse where the Sun is and it would swallow Mercury, Venus, Earth and Mars. Its size is an estimate, and it wobbles.',
    rigel: 'Rigel is the bright blue-white star at the bottom right of Orion.',
    arcturus: 'Arcturus is an orange giant, one of the brightest stars in the night sky.',
    proxima: 'The nearest star after the Sun is a red dwarf, only a bit wider than Jupiter.',
    sirius: 'Sirius is the brightest star in the night sky. It\'s close: 8.6 light-years.',
    moon: 'The Moon is about a quarter as wide as Earth.',
    pluto: 'Pluto is smaller than our Moon. That\'s one reason it isn\'t called a planet any more.',
    jupiter: 'Jupiter is the biggest planet, more than twice as heavy as all the others put together.',
  };
  const wf = (b) => (b.id === 'saturn' ? 2.15 : b.kind === 'star' ? 1.3 : 1);
  const many = (b) => (b.kind === 'star' && b.id !== 'sun' ? `stars the size of ${b.name}` : b.name + (/s$/.test(b.name) ? 'es' : 's'));
  function drawCompare() {
    const a = B[state.a], b = B[state.b];
    selA.value = a.id;
    selB.value = b.id;
    $('cmp-presets').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.a === a.id && x.dataset.b === b.id)));
    const big = a.d >= b.d ? a : b, sm = big === a ? b : a;
    const ratio = sm.d / big.d;
    const { ctx, w, h } = D.fit(stage);
    ctx.fillStyle = '#070b26';
    ctx.fillRect(0, 0, w, h);
    D.stars(ctx, w, h, 3, 0.7);
    const pad = 22, gap = 34;
    const Dbig = Math.min(h - 2 * pad - 34, (w - 2 * pad - gap) / (wf(big) + ratio * wf(sm)) / 1.0);
    const Dsm = Dbig * ratio;
    const T = Dbig * wf(big) + gap + Math.max(Dsm * wf(sm), 4);
    const x0 = (w - T) / 2, cy = pad + (h - 2 * pad - 34) / 2;
    const xb = x0 + (Dbig * wf(big)) / 2, xs = x0 + Dbig * wf(big) + gap + Math.max(Dsm * wf(sm), 4) / 2;
    D.body(ctx, big, xb, cy, Dbig / 2, Math.PI * 1.2);
    const rs = Dsm / 2;
    D.body(ctx, sm, xs, cy, Math.max(rs, 1.2), Math.PI * 1.2);
    ctx.textAlign = 'center';
    ctx.font = font(700, 15);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(S.name(big, 1), xb, Math.min(h - 10, cy + Dbig / 2 + 24));
    if (rs < 2) {
      ctx.strokeStyle = '#ff5c8a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(xs, cy, 12, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = '#ff5c8a';
      ctx.textAlign = xs > w - 90 ? 'right' : 'center';
      ctx.fillText(S.name(sm, 1), Math.min(xs, w - 12), cy + 34);
      ctx.font = font(600, 13);
      ctx.fillText(rs < 0.6 ? 'too small to see: circled' : 'this dot', Math.min(xs, w - 12), cy + 52);
    } else {
      ctx.fillText(S.name(sm, 1), xs, Math.min(h - 10, cy + rs + 24));
    }
    const times = ratio > 0.97 ? null : S.sig(1 / ratio, 1 / ratio < 10 ? 2 : 3);
    $('cmp-line').innerHTML = a === b ? `That's ${esc(S.name(a))} twice. Pick something else to compare.`
      : times ? `${esc(S.name(big, 1))} is <b>${times} times</b> wider than ${esc(S.name(sm))}.`
      : `${esc(S.name(big, 1))} and ${esc(S.name(sm))} are almost exactly the same width.`;
    const vol = 1 / ratio ** 3;
    const round2 = +vol.toPrecision(2);
    $('cmp-sub').innerHTML = (a !== b && vol >= 1.5 ? `About <b>${S.big(round2, 2)}</b> ${esc(many(sm))} could fit inside ${esc(S.name(big))}. ` : '')
      + esc(notes[big.id] || notes[sm.id] || '');
  }
  selA.addEventListener('change', () => { state.a = selA.value; drawCompare(); save(); });
  selB.addEventListener('change', () => { state.b = selB.value; drawCompare(); save(); });
  $('cmp-swap').addEventListener('click', () => { [state.a, state.b] = [state.b, state.a]; drawCompare(); save(); });
  $('cmp-presets').addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    state.a = t.dataset.a;
    state.b = t.dataset.b;
    drawCompare();
    save();
  });
  redraws.push(drawCompare);

  // ================= Distance strip =================
  const strip = $('strip');
  function drawStrip() {
    const { ctx, w, h } = D.fit(strip);
    ctx.fillStyle = '#070b26';
    ctx.fillRect(0, 0, w, h);
    const L = 44, Rt = w - 70, MAX = 6000e6, y = 128;
    const X = (km) => L + (km / MAX) * (Rt - L);
    // belts
    const rnd = D.rng(9);
    const belt = (a, b, n, col, fade) => {
      for (let i = 0; i < n; i++) {
        const t = rnd(), xx = X(a + (b - a) * t);
        ctx.globalAlpha = fade ? 0.9 * (1 - t * 0.8) : 0.75;
        ctx.fillStyle = col;
        ctx.fillRect(xx, y - 16 + rnd() * 32, 1.4, 1.4);
      }
      ctx.globalAlpha = 1;
    };
    belt(329e6, 479e6, 160, '#c9b8a6');
    belt(4488e6, MAX, 260, '#bfe3ff', true);
    // axis
    ctx.strokeStyle = 'rgba(255,255,255,.18)';
    ctx.beginPath();
    ctx.moveTo(L, y);
    ctx.lineTo(Rt, y);
    ctx.stroke();
    ctx.font = font(600, 13);
    ctx.fillStyle = '#bdc6ec';
    ctx.textAlign = 'center';
    for (let v = 1e9; v <= MAX; v += 1e9) {
      const xx = X(v);
      ctx.fillRect(xx - 0.5, h - 30, 1, 8);
      ctx.fillText(`${v / 1e9} billion km`, xx, h - 8);
    }
    // the Sun on the left edge
    const sg = ctx.createRadialGradient(L - 30, y, 4, L - 30, y, 46);
    sg.addColorStop(0, '#fff6cf');
    sg.addColorStop(0.6, '#ffc93c');
    sg.addColorStop(1, 'rgba(255,154,31,0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(L - 30, y, 46, 0, TAU);
    ctx.fill();
    // planets (drawn far bigger than true size)
    const size = { mercury: 3, venus: 5, earth: 5, mars: 4, jupiter: 14, saturn: 12, uranus: 9, neptune: 9, pluto: 3 };
    const list = [...S.planets, B.pluto];
    list.forEach((b, i) => {
      const xx = X(b.km), r = size[b.id];
      D.body(ctx, b, xx, y, r, Math.PI);
      ctx.fillStyle = b.id === 'earth' ? '#ff5c8a' : '#ffffff';
      if (i < 4) {
        const ly = 26 + i * 18;
        ctx.strokeStyle = b.id === 'earth' ? '#ff5c8a' : 'rgba(255,255,255,.5)';
        ctx.beginPath();
        ctx.moveTo(xx + 0.5, y - r - 3);
        ctx.lineTo(xx + 0.5, ly + 4);
        ctx.stroke();
        ctx.textAlign = 'left';
        ctx.font = font(700, 14);
        ctx.fillText(b.name, xx + 5, ly);
      } else {
        ctx.textAlign = 'center';
        ctx.font = font(700, 14);
        ctx.fillText(b.name, xx, y + 40);
        ctx.font = font(600, 13);
        ctx.fillStyle = '#bdc6ec';
        ctx.fillText(S.km(b.km), xx, y + 58);
      }
    });
    ctx.textAlign = 'left';
    ctx.font = font(600, 13);
    ctx.fillStyle = '#c9b8a6';
    ctx.fillText('Asteroid belt', X(329e6) + 2, y - 24);
    ctx.fillStyle = '#bfe3ff';
    ctx.fillText('Kuiper belt: icy worlds', X(4600e6), y - 28);
    label(ctx, 'Sun', 8, y + 44, '#ffe9a8', 'left', 14);
  }
  redraws.push(drawStrip);

  // ================= Trip times =================
  S.trips.forEach((t) => { t.the = t.id === 'moon' || t.id === 'sun'; });
  const pick = (el, list, key, fn) => {
    el.innerHTML = list.map((t) => `<button type="button" data-v="${t.id}" aria-pressed="false">${esc(t.label || t.name)}</button>`).join('');
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      state[key] = isNaN(+b.dataset.v) ? b.dataset.v : +b.dataset.v;
      fn();
      save();
    });
  };
  const press = (el, v) => el.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === String(v))));
  const LOGMAX = Math.log10(31557600e9);
  function drawTrip() {
    const t = S.trips.find((x) => x.id === state.trip);
    press($('trip-pick'), t.id);
    const nm = (t.the ? 'the ' : '') + t.name;
    const secs = (v) => (t.km / v.kmh) * 3600;
    const car = secs(S.vehicles[1]), light = secs(S.vehicles[5]);
    $('trip-line').innerHTML = `Driving to ${esc(nm)} would take <b>${S.time(car)}</b>. Light gets there in ${S.time(light)}.`;
    $('trip-rows').innerHTML = S.vehicles.map((v, i) => {
      const s = secs(v), pct = Math.max(1.5, Math.min(100, (Math.log10(Math.max(1, s)) / LOGMAX) * 100));
      return `<div class="row${i === 5 ? ' hot' : ''}"><span class="nm">${esc(v.name)}</span><span class="val">${S.time(s)}</span><span class="bar"><i style="width:${pct.toFixed(1)}%"></i></span></div>`;
    }).join('') + `<p class="note">${esc(t.name)}: ${S.km(t.km)} (${esc(t.note)}).</p>`;
  }
  pick($('trip-pick'), S.trips, 'trip', drawTrip);
  const ticks = [[1, '1 sec'], [3600, '1 hour'], [31557600, '1 year'], [31557600e3, '1,000 yrs'], [31557600e6, '1M yrs'], [31557600e9, '1B yrs']];
  $('trip-axis').innerHTML = ticks.map(([s, l]) => `<span style="left:${(Math.log10(s) / LOGMAX) * 100}%">${l}</span>`).join('');

  // ================= Light race =================
  const race = { t: 0, on: false, last: 0, done: false };
  const LT = S.planets.map((b) => ({ b, t: b.km / S.C }));
  const NEP = LT[LT.length - 1].t;
  $('race-rows').innerHTML = LT.map(({ b, t }) => `<div class="row" data-id="${b.id}"><span class="nm">${b.name}</span><span class="val">${S.lightTime(t)}</span><span class="bar"><i style="width:0%;background:${b.c[1]}"></i></span></div>`).join('');
  $('race-ticks').innerHTML = LT.map(({ b, t }) => `<i style="left:${(t / NEP) * 100}%;--c:${b.c[0]}" title="${b.name}"></i>`).join('');
  const rRows = [...$('race-rows').children], rTicks = [...$('race-ticks').children];
  const speeds = [{ id: 1, label: 'Real time' }, { id: 60, label: '60× faster' }, { id: 600, label: '600× faster' }];
  pick($('race-speed'), speeds, 'speed', () => press($('race-speed'), state.speed));
  function paintRace() {
    $('race-clock').textContent = S.clock(race.t);
    $('race-front').style.width = Math.min(100, (race.t / NEP) * 100) + '%';
    LT.forEach(({ t }, i) => {
      const f = Math.min(1, race.t / t);
      rRows[i].querySelector('i').style.width = (f * 100).toFixed(2) + '%';
      rRows[i].classList.toggle('done', f >= 1);
      rRows[i].querySelector('.val').textContent = (f >= 1 ? 'Reached in ' : '') + S.lightTime(t);
      rTicks[i].classList.toggle('hit', f >= 1);
    });
    $('race-go').textContent = race.on ? 'Pause' : race.done ? 'Fire again' : race.t > 0 ? 'Keep going' : 'Fire the beam';
  }
  function raceTick(now) {
    if (!race.on) return;
    const dt = Math.min(0.25, (now - race.last) / 1000);
    race.last = now;
    race.t += dt * state.speed;
    if (race.t >= NEP) {
      race.t = NEP;
      race.on = false;
      race.done = true;
    }
    paintRace();
    if (race.on) requestAnimationFrame(raceTick);
  }
  $('race-go').addEventListener('click', () => {
    if (race.done) { race.t = 0; race.done = false; }
    race.on = !race.on;
    race.last = performance.now();
    paintRace();
    if (race.on) requestAnimationFrame(raceTick);
  });
  $('race-reset').addEventListener('click', () => { race.on = false; race.done = false; race.t = 0; paintRace(); });
  $('lookback').innerHTML = S.lookback.map((l) => `<li><h4>${esc(l.name)}</h4><b>${S.time(l.t)}</b><p>${esc(l.what)}</p></li>`).join('');

  // ================= Pocket model =================
  pick($('model-pick'), S.sunSizes, 'model', drawModel);
  function drawModel() {
    const sz = S.sunSizes.find((x) => x.id === state.model);
    press($('model-pick'), sz.id);
    const k = sz.mm / S.SUN_D;                     // mm per km
    const walk = (mm) => {
      const m = mm / 1000;
      if (m < 2000) return `${Math.max(1, Math.round(m * 1.3)).toLocaleString('en')} step${m * 1.3 < 1.5 ? '' : 's'}`;
      const s = (m / 5000) * 3600;
      return S.time(s) + (s > 86400 ? ' non-stop' : '');
    };
    const rows = [...S.planets, B.pluto, B.proxima].map((b) => {
      const kmFrom = b.id === 'proxima' ? b.ly * S.LY : b.km;
      return { b, size: b.d * k, dist: kmFrom * k };
    });
    const earth = rows[2], prox = rows[rows.length - 1];
    $('model-line').innerHTML = `If the Sun were ${esc(sz.name)}, Earth would be ${esc(S.thing(earth.size))} ${S.len(earth.dist)} away, and the nearest star would be <b>${S.len(prox.dist)}</b> away.`;
    const heads = ['What', 'Size', 'About as big as', 'Distance from the Sun', 'Walk to it'];
    $('model-table').tBodies[0].innerHTML = rows.map(({ b, size, dist }) => {
      const cells = [`<i style="background:${b.c[1]}"></i>${esc(b.name)}`, S.len(size), esc(S.thing(size)), S.len(dist), walk(dist)];
      return `<tr class="${b.id === 'proxima' ? 'far' : ''}">${cells.map((c, i) => `<td data-l="${heads[i]}">${c}</td>`).join('')}</tr>`;
    }).join('');
  }

  // ================= Zoom out =================
  const zc = $('zoom-canvas'), zr = $('zoom-range');
  const kmAcross = (v) => (v >= 0.1 * S.LY ? S.big(v / S.LY, 3) + ' light-years' : S.big(v, 3) + ' km');
  function label(ctx, t, x, y, col = '#ffffff', align = 'center', size = 14) {
    ctx.font = font(700, size);
    ctx.textAlign = align;
    ctx.fillStyle = 'rgba(3,5,26,.65)';
    const wd = ctx.measureText(t).width;
    const lx = align === 'center' ? x - wd / 2 : align === 'right' ? x - wd : x;
    ctx.fillRect(lx - 4, y - size + 1, wd + 8, size + 6);
    ctx.fillStyle = col;
    ctx.fillText(t, x, y);
  }
  function lastView(ctx, x, y, px, w) {
    ctx.strokeStyle = '#ff5c8a';
    ctx.lineWidth = 2;
    if (px >= 6) {
      ctx.strokeRect(x - px / 2, y - px / 2, px, px);
      label(ctx, 'last view', x + px / 2 + 6, y - px / 2 + 12, '#ff5c8a', 'left', 13);
    } else {
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, TAU);
      ctx.stroke();
      const right = x < w * 0.7;
      label(ctx, 'last view is in here', x + (right ? 14 : -14), y + 26, '#ff5c8a', right ? 'left' : 'right', 13);
    }
  }
  function orbit(ctx, x, y, r, col = 'rgba(255,255,255,.22)') {
    ctx.strokeStyle = col;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.stroke();
  }
  function sunDot(ctx, x, y, r) {
    ctx.drawImage(D.glow('rgba(255,201,60,.9)'), x - r * 4, y - r * 4, r * 8, r * 8);
    ctx.fillStyle = '#fff6cf';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }
  function spiral(ctx, x, y, R, tilt, seed, n, rot = 0) {
    const r = D.rng(seed);
    ctx.drawImage(D.glow('rgba(255,226,170,.9)'), x - R * 0.45, y - R * 0.45 * tilt, R * 0.9, R * 0.9 * tilt);
    for (let i = 0; i < n; i++) {
      const arm = Math.floor(r() * 4), t = r();
      const d = R * (0.08 + t * 0.92);
      const a = rot + arm * (Math.PI / 2) + Math.log(d / R + 0.08) * 2.6 + (r() - 0.5) * (0.5 + (arm % 2) * 0.4);
      const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * tilt;
      ctx.fillStyle = t < 0.25 ? 'rgba(255,224,170,.8)' : r() > 0.8 ? 'rgba(255,170,200,.7)' : 'rgba(190,215,255,.75)';
      ctx.fillRect(px, py, 1.3, 1.3);
    }
  }
  const zoomDraw = [
    (ctx, w, h) => {                                     // Earth
      D.stars(ctx, w, h, 21, 0.6);
      D.body(ctx, B.earth, w / 2, h / 2, Math.min(w, h) * 0.36, Math.PI * 1.15);
    },
    (ctx, w, h) => {                                     // Earth and Moon
      const k = (Math.min(w, h) * 0.42) / 384400, cx = w / 2, cy = h / 2;
      orbit(ctx, cx, cy, 384400 * k);
      D.body(ctx, B.earth, cx, cy, 6371 * k, Math.PI);
      const mx = cx + Math.cos(-0.6) * 384400 * k, my = cy + Math.sin(-0.6) * 384400 * k;
      D.body(ctx, B.moon, mx, my, Math.max(1.2, 1737 * k), Math.PI);
      label(ctx, 'Moon', mx, my - 14);
      label(ctx, 'Earth', cx, cy + 28);
      lastView(ctx, cx, cy, 12742 * k * 1.6, w);
    },
    (ctx, w, h) => {                                     // inner planets
      const k = (Math.min(w, h) * 0.44) / 228e6, cx = w / 2, cy = h / 2;
      sunDot(ctx, cx, cy, Math.max(3, 695700 * k));
      const ang = { mercury: 2.2, venus: 4.0, earth: 0.7, mars: 5.4 };
      ['mercury', 'venus', 'earth', 'mars'].forEach((id) => {
        const b = B[id], r = b.km * k;
        orbit(ctx, cx, cy, r);
        const x = cx + Math.cos(ang[id]) * r, y = cy + Math.sin(ang[id]) * r;
        D.body(ctx, b, x, y, 3, Math.atan2(cy - y, cx - x));
        if (id === 'earth') { lastView(ctx, x, y, 769000 * k, w); label(ctx, 'Earth', x, y - 16, '#ffffff', 'center', 13); }
        else label(ctx, b.name, x, y - 12, '#ffffff', 'center', 13);
      });
      label(ctx, 'Sun', cx, cy + 26, '#ffe9a8');
    },
    (ctx, w, h) => {                                     // all planets
      const k = (Math.min(w, h) * 0.46) / 4515e6, cx = w / 2, cy = h / 2;
      sunDot(ctx, cx, cy, 2.5);
      const ang = { jupiter: 3.6, saturn: 0.9, uranus: 2.3, neptune: 5.2 };
      S.planets.forEach((b) => {
        const r = b.km * k;
        orbit(ctx, cx, cy, r, b.km < 3e8 ? 'rgba(255,255,255,.14)' : 'rgba(255,255,255,.22)');
        if (ang[b.id] === undefined) return;
        const x = cx + Math.cos(ang[b.id]) * r, y = cy + Math.sin(ang[b.id]) * r;
        D.body(ctx, b, x, y, b.id === 'jupiter' || b.id === 'saturn' ? 4 : 3, Math.atan2(cy - y, cx - x));
        label(ctx, b.name, x, y - 12, '#ffffff', 'center', 13);
      });
      lastView(ctx, cx, cy, 456e6 * k, w);
    },
    (ctx, w, h) => {                                     // Oort cloud
      const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.46, r = D.rng(4);
      for (let i = 0; i < 2600; i++) {
        const a = r() * TAU, d = R * Math.sqrt(0.08 + r() * 0.92) * (0.75 + r() * 0.25);
        ctx.fillStyle = `rgba(190,225,255,${0.15 + r() * 0.45})`;
        ctx.fillRect(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1.2, 1.2);
      }
      sunDot(ctx, cx, cy, 1.5);
      label(ctx, 'Trillions of icy comets', cx, cy - R * 0.62, '#bfe3ff');
      lastView(ctx, cx, cy, 2, w);
    },
    (ctx, w, h) => {                                     // nearby stars
      D.stars(ctx, w, h, 8, 0.4);
      const cx = w / 2, cy = h / 2, k = (Math.min(w, h) * 0.46) / 10;
      for (const ly of [5, 10]) {
        orbit(ctx, cx, cy, ly * k, 'rgba(143,211,255,.28)');
        label(ctx, `${ly} light-years`, cx, cy - ly * k + 5, '#8fd3ff', 'center', 12);
      }
      const near = [['Alpha Centauri', 4.37, 3.5, '#ffe7a8', 3.5], ['Barnard\'s Star', 5.96, 0.4, '#ff8a6a', 2.5], ['Wolf 359', 7.86, 2.3, '#ff8a6a', 2.2],
        ['Lalande 21185', 8.31, 5.6, '#ff8a6a', 2.4], ['Sirius', 8.6, 1.3, '#dfeaff', 4], ['Luyten 726-8', 8.73, 4.3, '#ff8a6a', 2.2]];
      for (const [n, ly, a, c, s] of near) {
        const x = cx + Math.cos(a) * ly * k, y = cy + Math.sin(a) * ly * k;
        ctx.drawImage(D.glow(D.hexA(c, 0.8)), x - s * 4, y - s * 4, s * 8, s * 8);
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(x, y, s * 0.7, 0, TAU);
        ctx.fill();
        label(ctx, n, x, y + 20, '#ffffff', 'center', 13);
      }
      sunDot(ctx, cx, cy, 2.5);
      label(ctx, 'Sun', cx + 12, cy + 4, '#ffe9a8', 'left', 13);
      lastView(ctx, cx, cy, 3 * k, w);
    },
    (ctx, w, h) => {                                     // Milky Way
      D.stars(ctx, w, h, 12, 0.3);
      const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.47;
      spiral(ctx, cx, cy, R, 1, 31, 9000, 0.3);
      const a = 0.3 + Math.log(0.52 + 0.08) * 2.6 + Math.PI / 2, x = cx + Math.cos(a) * R * 0.52, y = cy + Math.sin(a) * R * 0.52;
      lastView(ctx, x, y, 1, w);
      label(ctx, 'You are here', x, y - 16, '#ff5c8a', 'center', 13);
    },
    (ctx, w, h) => {                                     // Local Group
      D.stars(ctx, w, h, 14, 0.15);
      const k = Math.min(w, h) / 10e6, cx = w * 0.4, cy = h * 0.52;
      const ax = cx + 2.5e6 * k * 0.92, ay = cy - 2.5e6 * k * 0.38;
      const tx = ax + 0.75e6 * k * 0.5, ty = ay + 0.75e6 * k * 0.86;
      spiral(ctx, cx, cy, Math.max(5, 50000 * k * 1.3), 0.6, 2, 500);
      spiral(ctx, ax, ay, Math.max(7, 110000 * k * 1.3), 0.35, 5, 700, 1);
      spiral(ctx, tx, ty, Math.max(4, 30000 * k * 1.3), 0.7, 6, 300, 2);
      const r = D.rng(17);
      for (let i = 0; i < 60; i++) {
        const near = i % 2 ? [cx, cy] : [ax, ay];
        const d = (0.06 + r() * 0.9) * 1.2e6 * k, a = r() * TAU;
        ctx.fillStyle = 'rgba(220,230,255,.75)';
        ctx.beginPath();
        ctx.arc(near[0] + Math.cos(a) * d, near[1] + Math.sin(a) * d, 0.9 + r() * 0.8, 0, TAU);
        ctx.fill();
      }
      label(ctx, 'Andromeda', ax, ay - 18, '#ffffff', 'center', 13);
      label(ctx, 'Triangulum', tx, ty + 22, '#ffffff', 'center', 13);
      label(ctx, 'Milky Way', cx, cy + 30, '#ffffff', 'center', 13);
      lastView(ctx, cx, cy, Math.max(10, 100000 * k * 1.4), w);
    },
    (ctx, w, h) => {                                     // observable universe
      const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.46, r = D.rng(41);
      const edge = ctx.createRadialGradient(cx, cy, R * 0.86, cx, cy, R);
      edge.addColorStop(0, 'rgba(255,140,90,0)');
      edge.addColorStop(1, 'rgba(255,140,90,.35)');
      ctx.fillStyle = edge;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, TAU);
      ctx.fill();
      const nodes = [];
      for (let i = 0; i < 70; i++) {
        const a = r() * TAU, d = R * Math.sqrt(r()) * 0.94;
        nodes.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d]);
      }
      ctx.lineWidth = 1;
      for (const p of nodes) {
        const near = nodes.filter((q) => q !== p).sort((u, v) => Math.hypot(u[0] - p[0], u[1] - p[1]) - Math.hypot(v[0] - p[0], v[1] - p[1])).slice(0, 3);
        for (const q of near) {
          for (let s = 0; s < 26; s++) {
            const t = r();
            ctx.fillStyle = `rgba(170,200,255,${0.2 + r() * 0.5})`;
            ctx.fillRect(p[0] + (q[0] - p[0]) * t + (r() - 0.5) * 5, p[1] + (q[1] - p[1]) * t + (r() - 0.5) * 5, 1.2, 1.2);
          }
        }
        ctx.drawImage(D.glow('rgba(220,210,255,.7)'), p[0] - 6, p[1] - 6, 12, 12);
      }
      label(ctx, 'Each dot is a cluster of galaxies', cx, cy + R + 2 > h - 4 ? h - 8 : cy + R - 10, '#bdc6ec', 'center', 12);
      lastView(ctx, cx, cy, 1, w);
      label(ctx, 'We are in the middle', cx, cy - 18, '#ff5c8a', 'center', 13);
    },
  ];
  function drawZoom() {
    const i = state.zoom, z = S.zoom[i];
    zr.value = i;
    const { ctx, w, h } = D.fit(zc);
    ctx.fillStyle = '#03051a';
    ctx.fillRect(0, 0, w, h);
    zoomDraw[i](ctx, w, h);
    $('zoom-step').textContent = `Step ${i + 1} of ${S.zoom.length}`;
    $('zoom-name').textContent = z.name;
    const vsEarth = z.km / S.zoom[0].km;
    $('zoom-size').textContent = `About ${kmAcross(z.km)} across` + (i ? ` · ${S.big(+vsEarth.toPrecision(2), 2)} times wider than Earth` : '');
    $('zoom-text').textContent = z.text;
    $('zoom-in').disabled = i === 0;
    $('zoom-out').disabled = i === S.zoom.length - 1;
  }
  const setZoom = (i) => { state.zoom = Math.max(0, Math.min(S.zoom.length - 1, i)); drawZoom(); save(); };
  zr.addEventListener('input', () => setZoom(+zr.value));
  $('zoom-in').addEventListener('click', () => setZoom(state.zoom - 1));
  $('zoom-out').addEventListener('click', () => setZoom(state.zoom + 1));
  redraws.push(drawZoom);

  // ================= Quiz =================
  const quiz = { list: [], i: 0, right: [], best: 0 };
  function newQuiz() {
    const all = S.quiz.map((q, n) => [Math.random(), n]).sort((a, b) => a[0] - b[0]).slice(0, 8).map(([, n]) => S.quiz[n]);
    quiz.list = all;
    quiz.i = 0;
    quiz.right = [];
    showQ();
  }
  function dots() {
    $('quiz-dots').innerHTML = quiz.list.map((_, n) => `<i class="${n < quiz.right.length ? (quiz.right[n] ? 'ok' : 'no') : n === quiz.i ? 'now' : ''}"></i>`).join('');
  }
  function showQ() {
    const q = quiz.list[quiz.i];
    dots();
    $('quiz-q').textContent = `${quiz.i + 1}. ${q.q}`;
    $('quiz-a').innerHTML = q.a.map((a, n) => `<button type="button" data-n="${n}">${esc(a)}</button>`).join('');
    $('quiz-f').textContent = '';
    $('quiz-next').hidden = true;
  }
  $('quiz-a').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    const q = quiz.list[quiz.i], n = +b.dataset.n, ok = n === q.k;
    const btns = [...$('quiz-a').children];
    btns.forEach((x, m) => { x.disabled = true; if (m === q.k) x.classList.add('right'); });
    if (!ok) b.classList.add('wrong');
    quiz.right.push(ok);
    dots();
    $('quiz-f').innerHTML = `<b>${ok ? 'Yes!' : 'Not quite.'}</b> ${esc(q.f)}`;
    const nx = $('quiz-next');
    nx.hidden = false;
    nx.textContent = quiz.i === quiz.list.length - 1 ? 'See my score' : 'Next question';
    nx.focus({ preventScroll: true });
  });
  $('quiz-next').addEventListener('click', () => {
    if (quiz.i < quiz.list.length - 1) {
      quiz.i++;
      showQ();
      return;
    }
    if (quiz.list.length === 0) { newQuiz(); return; }
    const got = quiz.right.filter(Boolean).length;
    const msg = got === 8 ? 'Perfect! You really know your space.' : got >= 6 ? 'Brilliant. You could be a space guide.' : got >= 4 ? 'Not bad at all. Space is weird!' : 'Space is bigger than anyone expects. Try again?';
    quiz.i = quiz.list.length;
    dots();
    $('quiz-q').innerHTML = `<span class="score-end">${got} out of 8</span>`;
    $('quiz-a').innerHTML = '';
    $('quiz-f').textContent = msg;
    $('quiz-next').textContent = 'New questions';
    quiz.list = [];
  });
  newQuiz();

  // ================= keep things in step =================
  function save() { /* the snapshot below reads state when needed */ }
  function renderAll() {
    drawTrip();
    drawModel();
    press($('race-speed'), state.speed);
    paintRace();
    redraws.forEach((f) => f());
  }
  let queued = false;
  const ro = new ResizeObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; redraws.forEach((f) => f()); });
  });
  [hero, stage, strip, zc].forEach((c) => ro.observe(c));
  const start = (d) => {
    if (d && typeof d === 'object') {
      for (const k of ['a', 'b']) if (B[d[k]]) state[k] = d[k];
      if (S.trips.some((t) => t.id === d.trip)) state.trip = d.trip;
      if (S.sunSizes.some((t) => t.id === d.model)) state.model = d.model;
      if (Number.isInteger(d.zoom) && d.zoom >= 0 && d.zoom < S.zoom.length) state.zoom = d.zoom;
      if ([1, 60, 600].includes(d.speed)) state.speed = d.speed;
    }
    renderAll();
  };
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ ...state }));
  if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => redraws.forEach((f) => f()));
  D.onLand(() => { drawCompare(); drawZoom(); });
}

// Offline support when the site is opened on its own (not inside another page).
{
  try {
    if ('serviceWorker' in navigator && window.top === window && location.protocol === 'https:') {
      navigator.serviceWorker.register('sw.js').catch(() => { /* offline support is optional */ });
    }
  } catch (e) { /* not allowed here */ }
}
