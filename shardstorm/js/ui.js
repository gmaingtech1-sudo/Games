/* Shardstorm — the interface around the arena: title, heroes, stages, the
   Forge, settings, the in-run HUD, level-up cards, pause and results, plus
   the touch joystick. Game rules stay in game.js; saving stays in main.js. */
(function (SS) {
  'use strict';

  const U = SS.U;
  const $ = (id) => document.getElementById(id);
  const SCREENS = ['menu', 'heroes', 'stages', 'forge', 'settings'];
  const COIN = '<i class="coin" aria-hidden="true"></i>';
  const LOCK = '<svg class="lock" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V7a3 3 0 0 0-6 0z"/></svg>';

  let app, game;
  let current = null;
  let lockUntil = 0;
  let confirmCb = null;
  let toastTimer = 0;
  let hintMoved = 0, hintT = 0;
  const last = {};

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  function tap() {
    SS.audio.sfx('click');
    SS.host.haptic(6);
  }

  /* ---------------- screens ---------------- */

  function show(name) {
    for (const s of SCREENS) $(s).hidden = s !== name;
    current = name;
    if (name === 'menu') renderMenu();
    else if (name === 'heroes') renderHeroes();
    else if (name === 'stages') renderStages();
    else if (name === 'forge') renderForge();
    else if (name === 'settings') renderSettings();
    syncBack();
  }

  function hideScreens() {
    for (const s of SCREENS) $(s).hidden = true;
    current = null;
  }

  // Android's back button leaves the app only from the bare title screen.
  function syncBack() {
    const bare = current === 'menu' && game.state === 'menu' && $('confirm').hidden;
    SS.host.setOverlay(!bare);
  }

  function setBank() {
    const g = U.fmtNum(app.data.gold);
    $('menu-gold').textContent = g;
    for (const el of document.querySelectorAll('.bank-gold')) el.textContent = g;
  }

  function renderMenu() {
    const d = app.data;
    setBank();
    const hero = SS.HEROES.find((h) => h.id === d.hero);
    $('pick-hero-img').src = SS.art.heroIcon(hero.id);
    $('pick-hero-name').textContent = hero.name;
    $('pick-hero-name').style.color = hero.color;
    $('pick-hero-sub').textContent = SS.WEAPONS[hero.weapon].name + ' · ' + hero.perk;
    const st = SS.STAGES[d.stage];
    const best = d.best[d.stage];
    $('pick-stage-label').textContent = 'STAGE ' + (d.stage + 1);
    $('pick-stage-name').textContent = st.name;
    const sw = $('pick-stage-swatch');
    sw.style.color = st.accent;
    sw.style.background = st.bg;
    sw.style.setProperty('--g', st.grid);
    sw.style.setProperty('--a', st.accent);
    $('pick-stage-sub').textContent = best ? (best.won ? 'Cleared · ' : '') + 'Best ' + U.fmtTime(best.time) + ' · ' + U.fmtNum(best.kills) + ' kills' : st.blurb;
    const s = d.stats;
    $('menu-stats').textContent = s.runs ? s.runs + ' runs · ' + U.fmtNum(s.kills) + ' kills · ' + s.wins + ' wins' : '';
  }

  function renderHeroes() {
    const d = app.data;
    setBank();
    $('hero-list').innerHTML = SS.HEROES.map((h) => {
      const owned = !!d.owned[h.id], sel = d.hero === h.id;
      const w = SS.WEAPONS[h.weapon];
      let tag;
      if (sel) tag = '<span class="tag on">SELECTED</span>';
      else if (owned) tag = '<span class="tag">SELECT</span>';
      else tag = '<span class="tag buy' + (d.gold < h.price ? ' poor' : '') + '">' + COIN + h.price + '</span>';
      return '<button class="card' + (sel ? ' sel' : '') + '" type="button" data-hero="' + h.id + '" style="--c:' + h.color + '">' +
        '<img src="' + SS.art.heroIcon(h.id) + '" alt="">' +
        '<span class="card-body"><span class="card-title">' + esc(h.name) + '</span>' +
        '<span class="card-weapon"><img src="' + SS.art.icon(h.weapon) + '" alt="">' + esc(w.name) + '</span>' +
        '<span class="card-text">' + esc(h.perk) + '</span></span>' + tag + '</button>';
    }).join('');
  }

  function renderStages() {
    const d = app.data;
    setBank();
    $('stage-list').innerHTML = SS.STAGES.map((st, i) => {
      const locked = i >= d.unlocked, sel = d.stage === i;
      const best = d.best[i];
      let text = esc(st.blurb);
      if (locked) text = 'Beat ' + esc(SS.STAGES[i - 1].name) + ' to unlock.';
      else if (best) text += '<br>Best ' + U.fmtTime(best.time) + (best.won ? ' · Cleared' : '');
      const tag = locked ? '<span class="tag">' + LOCK + 'LOCKED</span>' : sel ? '<span class="tag on">SELECTED</span>' : '<span class="tag">' + COIN + '+' + st.reward + '</span>';
      return '<button class="card' + (sel ? ' sel' : '') + (locked ? ' locked' : '') + '" type="button" data-stage="' + i + '" style="--c:' + st.accent + '">' +
        '<span class="stage-swatch" style="background:' + st.bg + ';--g:' + st.grid + ';--a:' + st.accent + '"></span>' +
        '<span class="card-body"><span class="card-title">' + (i + 1) + '. ' + esc(st.name) + '</span>' +
        '<span class="card-text">' + text + '</span></span>' + tag + '</button>';
    }).join('');
  }

  function renderForge() {
    const d = app.data;
    setBank();
    $('forge-list').innerHTML = SS.UPGRADES.map((u) => {
      const lv = d.up[u.id] || 0, max = u.cost.length;
      const pips = '<span class="pips">' + u.cost.map((_, i) => '<i class="' + (i < lv ? 'on' : '') + '"></i>').join('') + '</span>';
      const tag = lv >= max ? '<span class="tag on" style="--c:var(--gold)">MAX</span>' :
        '<span class="tag buy' + (d.gold < u.cost[lv] ? ' poor' : '') + '">' + COIN + u.cost[lv] + '</span>';
      return '<button class="up' + (lv >= max ? ' maxed' : '') + '" type="button" data-up="' + u.id + '">' +
        '<span class="up-name">' + esc(u.name) + '</span><span class="up-text">' + esc(u.text) + '</span>' + pips + tag + '</button>';
    }).join('');
  }

  function renderSettings() {
    const s = app.data.settings;
    $('set-music').checked = s.music;
    $('set-sfx').checked = s.sfx;
    $('set-haptics').checked = s.haptics;
    $('set-numbers').checked = s.numbers;
    for (const b of $('set-quality').children) b.setAttribute('aria-checked', String(b.dataset.q === s.quality));
  }

  /* ---------------- dialogs ---------------- */

  function confirmBox(text, yes, cb) {
    $('confirm-text').textContent = text;
    $('confirm-yes').textContent = yes;
    $('confirm').hidden = false;
    confirmCb = cb;
    syncBack();
  }

  function closeConfirm(ok) {
    $('confirm').hidden = true;
    const cb = confirmCb;
    confirmCb = null;
    syncBack();
    if (ok && cb) cb();
  }

  function toast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }

  /* ---------------- run flow ---------------- */

  function startRun() {
    hideScreens();
    $('results').hidden = true;
    $('pause').hidden = true;
    $('levelup').hidden = true;
    $('bossbar').hidden = true;
    $('hud').classList.remove('has-boss');
    $('hud').hidden = false;
    $('combo').classList.remove('on');
    for (const k in last) delete last[k];
    app.startRun();
    SS.audio.duck(false);
    SS.host.keepAwake(true);
    if (!app.data.tutorial) {
      $('hint').hidden = false;
      hintMoved = 0;
      hintT = 0;
    } else {
      $('hint').hidden = true;
    }
    syncBack();
  }

  function toMenu() {
    $('results').hidden = true;
    $('pause').hidden = true;
    $('levelup').hidden = true;
    $('hud').hidden = true;
    $('hurt').style.opacity = 0;
    $('flash').style.opacity = 0;
    if (game.state !== 'menu') game.quit();
    SS.audio.duck(false);
    SS.host.keepAwake(false);
    show('menu');
  }

  function pauseGame() {
    if (!game.pause()) return;
    $('banner').classList.remove('show');
    renderPause();
    $('pause').hidden = false;
    SS.audio.duck(true);
    syncBack();
  }

  function resumeGame() {
    $('pause').hidden = true;
    game.unpause();
    SS.audio.duck(false);
  }

  function renderPause() {
    const g = game;
    $('pause-stats').innerHTML =
      box(U.fmtTime(g.t), 'TIME') + box(U.fmtNum(g.kills), 'KILLS') + box(g.level, 'LEVEL');
    const rows = [];
    for (const w of g.weapons) {
      const d = SS.WEAPONS[w.id];
      rows.push(buildRow(SS.art.icon(w.id, { evo: w.evo }), w.evo ? d.evo.name : d.name, w.evo ? '#ffd23d' : d.color, w.evo ? 5 : w.lvl, 5));
    }
    for (const id in g.passives) {
      const d = SS.PASSIVES[id];
      rows.push(buildRow(SS.art.icon(id), d.name, d.color, g.passives[id], d.max));
    }
    $('pause-build').innerHTML = rows.join('');
    $('btn-pause-sound').textContent = 'Sound: ' + (app.data.settings.sfx || app.data.settings.music ? 'On' : 'Off');
  }

  function box(v, label) {
    return '<div class="stat-box"><b>' + v + '</b><span>' + label + '</span></div>';
  }

  function buildRow(icon, name, color, lv, max) {
    let pips = '';
    for (let i = 0; i < max; i++) pips += '<i class="' + (i < lv ? 'on' : '') + '"></i>';
    return '<div class="pb-row" style="--c:' + color + '"><img src="' + icon + '" alt=""><b>' + esc(name) + '</b><span class="pips">' + pips + '</span></div>';
  }

  function showResults(sum) {
    $('hud').hidden = true;
    $('levelup').hidden = true;
    $('pause').hidden = true;
    $('hurt').style.opacity = 0;
    SS.host.keepAwake(false);
    const title = $('res-title');
    title.textContent = sum.won ? 'VICTORY' : sum.quit ? 'RUN OVER' : 'DEFEATED';
    title.className = sum.won ? 'won' : 'lost';
    const st = SS.STAGES[sum.stage];
    const hero = SS.HEROES.find((h) => h.id === sum.hero);
    $('res-sub').textContent = st.name + ' · ' + hero.name;
    $('res-grid').innerHTML =
      box(U.fmtTime(sum.time), 'TIME') + box(U.fmtNum(sum.kills), 'KILLS') + box(sum.level, 'LEVEL') +
      box(sum.bosses, 'BOSSES') + box(U.fmtNum(sum.combo), 'BEST COMBO') + box(U.fmtNum(sum.damage), 'DAMAGE');
    let gold = '<div class="row"><span>Gold collected</span><span>' + sum.collected + '</span></div>';
    if (sum.bonus) gold += '<div class="row"><span>Survival bonus</span><span>+' + sum.bonus + '</span></div>';
    if (sum.clear) gold += '<div class="row"><span>Stage clear</span><span>+' + sum.clear + '</span></div>';
    gold += '<div class="row total"><span>TOTAL</span><span>' + COIN.replace('aria-hidden="true"', 'aria-hidden="true" style="margin-right:6px"') + sum.total + '</span></div>';
    $('res-gold').innerHTML = gold;
    $('res-news').innerHTML = sum.news.map((n) => '<p>' + esc(n) + '</p>').join('');
    $('results').hidden = false;
    syncBack();
  }

  /* ---------------- level up ---------------- */

  function showLevelUp(choices, chest) {
    const el = $('levelup');
    el.classList.toggle('chest', chest);
    $('lu-title').textContent = chest ? 'PRISM CHEST' : 'LEVEL UP';
    $('lu-sub').textContent = chest ? 'Spoils of the fallen boss' : 'Level ' + game.level + ' · choose an upgrade';
    renderCards(choices);
    el.hidden = false;
    lockUntil = performance.now() + 380;
    game.stick.on = false;
    game.input.x = game.input.y = 0;
    pointerId = null;
  }

  function renderCards(choices) {
    $('lu-cards').innerHTML = choices.map((c, i) => {
      const isNew = c.tag === 'NEW' || c.tag === 'NEW WEAPON';
      return '<button class="choice' + (c.kind === 'evo' ? ' evo' : '') + '" type="button" data-i="' + i + '" style="--c:' + c.color + '">' +
        '<img src="' + c.icon + '" alt="">' +
        '<span class="c-body"><span class="c-top"><span class="c-name">' + esc(c.name) + '</span>' +
        '<span class="c-tag' + (isNew ? ' new' : '') + '">' + esc(c.tag) + '</span></span>' +
        '<span class="c-text">' + esc(c.text) + '</span></span></button>';
    }).join('');
    const rr = $('btn-reroll');
    rr.hidden = game.rerolls <= 0;
    $('reroll-label').textContent = 'Reroll (' + game.rerolls + ')';
  }

  /* ---------------- HUD ---------------- */

  function setText(key, el, v) {
    if (last[key] === v) return;
    last[key] = v;
    $(el).textContent = v;
  }

  function updateHud(dt) {
    const g = game;
    if (g.state === 'menu' || g.state === 'over') return;
    const t = Math.floor(g.t);
    setText('t', 'timer', U.fmtTime(t));
    setText('k', 'kills', U.fmtNum(g.kills));
    setText('g', 'gold', U.fmtNum(g.gold));
    setText('lv', 'xp-lv', 'LV ' + g.level);
    const f = Math.round(U.clamp(g.xp / g.need, 0, 1) * 200) / 200;
    if (last.xp !== f) {
      last.xp = f;
      $('xp-fill').style.transform = 'scaleX(' + f + ')';
    }

    // Countdown to the next boss.
    const nb = g.stage.bosses[g.bossIdx];
    let nbText = '';
    if (nb && !g.bosses.length) nbText = (nb.final ? 'FINAL BOSS ' : 'BOSS ') + U.fmtTime(g.nextBossAt() - g.t + 0.99);
    setText('nb', 'next-boss', nbText);

    if (g.bosses.length) {
      const b = g.bosses[0];
      if ($('bossbar').hidden) {
        $('bossbar').hidden = false;
        $('hud').classList.add('has-boss');
        $('bossbar').style.color = b.def.color;
        $('boss-name').textContent = b.def.name.toUpperCase();
      }
      const bf = Math.round(U.clamp(b.hp / b.maxHp, 0, 1) * 300) / 300;
      if (last.bf !== bf) {
        last.bf = bf;
        $('boss-fill').style.transform = 'scaleX(' + bf + ')';
      }
    } else if (!$('bossbar').hidden) {
      $('bossbar').hidden = true;
      $('hud').classList.remove('has-boss');
      last.bf = -1;
    }

    const combo = g.combo >= 10 ? g.combo : 0;
    if (last.combo !== combo) {
      const el = $('combo');
      el.classList.toggle('on', combo > 0);
      if (combo > 0) {
        $('combo-n').textContent = 'x' + combo;
        if (combo % 10 === 0) {
          el.classList.remove('pop');
          void el.offsetWidth;
          el.classList.add('pop');
        }
      }
      last.combo = combo;
    }

    // Red edges when hurt or low on health.
    const pl = g.player;
    const low = pl.hp / pl.maxHp < 0.3 && g.state === 'playing' ? 0.35 + 0.2 * Math.sin(performance.now() / 180) : 0;
    const hurt = Math.max(low, g.hurtT * 1.6);
    const hr = Math.round(hurt * 50) / 50;
    if (last.hurt !== hr) {
      last.hurt = hr;
      $('hurt').style.opacity = hr;
    }
    const fl = Math.round(Math.min(0.85, g.flash) * 50) / 50;
    if (last.flash !== fl) {
      last.flash = fl;
      $('flash').style.opacity = fl;
    }

    // Build icons, refreshed only when the build changes.
    let sig = '';
    for (const w of g.weapons) sig += w.id + w.lvl + (w.evo ? '*' : '') + ',';
    for (const id in g.passives) sig += id + g.passives[id] + ',';
    if (last.sig !== sig) {
      last.sig = sig;
      let html = '';
      for (const w of g.weapons) {
        html += '<div class="b' + (w.evo ? ' evo' : '') + '"><img src="' + SS.art.icon(w.id, { evo: w.evo }) + '" alt=""><em>' + (w.evo ? '★' : w.lvl) + '</em></div>';
      }
      for (const id in g.passives) html += '<div class="b p"><img src="' + SS.art.icon(id) + '" alt=""><em>' + g.passives[id] + '</em></div>';
      $('build').innerHTML = html;
    }

    // First-run hint: goes once you've moved around a little.
    if (!$('hint').hidden) {
      hintT += dt;
      if (pl.moving && g.state === 'playing') hintMoved += dt;
      if (hintMoved > 1.2 || hintT > 12) {
        $('hint').hidden = true;
        app.data.tutorial = true;
        app.save();
      }
    }
  }

  let bannerTimer = 0;
  function banner(title, sub, color, dur) {
    const el = $('banner');
    $('banner-t').textContent = title;
    $('banner-s').textContent = sub || '';
    el.style.setProperty('--c', color || '#ff3df0');
    el.style.setProperty('--dur', (dur || 2) + 's');
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => el.classList.remove('show'), (dur || 2) * 1000 + 100);
  }

  /* ---------------- input ---------------- */

  const RADIUS = 52;
  let pointerId = null;
  const keys = {};

  function bindInput() {
    const cv = $('game');
    const st = game.stick;

    cv.addEventListener('pointerdown', (e) => {
      if (game.state !== 'playing' || pointerId !== null) return;
      pointerId = e.pointerId;
      try {
        cv.setPointerCapture(e.pointerId);
      } catch (err) {
        /* not supported */
      }
      st.on = true;
      st.bx = st.kx = e.clientX;
      st.by = st.ky = e.clientY;
      game.input.x = game.input.y = 0;
    });

    cv.addEventListener('pointermove', (e) => {
      if (e.pointerId !== pointerId || game.state !== 'playing') return;
      let dx = e.clientX - st.bx, dy = e.clientY - st.by;
      let d = Math.hypot(dx, dy);
      if (d > RADIUS) {
        // The stick follows a finger that drags past its edge.
        st.bx = e.clientX - (dx / d) * RADIUS;
        st.by = e.clientY - (dy / d) * RADIUS;
        dx = (dx / d) * RADIUS;
        dy = (dy / d) * RADIUS;
        d = RADIUS;
      }
      st.kx = st.bx + dx;
      st.ky = st.by + dy;
      const m = d / RADIUS;
      const mag = m < 0.12 ? 0 : Math.min(1, ((m - 0.12) / 0.88) * 1.25);
      game.input.x = d ? (dx / d) * mag : 0;
      game.input.y = d ? (dy / d) * mag : 0;
    });

    const end = (e) => {
      if (e.pointerId !== pointerId) return;
      pointerId = null;
      st.on = false;
      game.input.x = game.input.y = 0;
    };
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
    cv.addEventListener('lostpointercapture', end);
    cv.addEventListener('contextmenu', (e) => e.preventDefault());

    // Keyboard, for playing in a desktop browser.
    const KEYMAP = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
    const applyKeys = () => {
      if (pointerId !== null) return;
      let x = 0, y = 0;
      for (const k in keys) if (keys[k] && KEYMAP[k]) {
        x += KEYMAP[k][0];
        y += KEYMAP[k][1];
      }
      const m = Math.hypot(x, y) || 1;
      game.input.x = x / m;
      game.input.y = y / m;
    };
    window.addEventListener('keydown', (e) => {
      SS.audio.unlock();
      if (e.code === 'Escape' || e.code === 'KeyP') {
        ui.back();
        return;
      }
      if (game.state === 'levelup' && /^Digit[123]$/.test(e.code)) {
        pickCard(+e.code.slice(5) - 1);
        return;
      }
      if (KEYMAP[e.code]) {
        keys[e.code] = true;
        applyKeys();
        e.preventDefault();
      }
    });
    window.addEventListener('keyup', (e) => {
      if (KEYMAP[e.code]) {
        keys[e.code] = false;
        applyKeys();
      }
    });
    window.addEventListener('blur', () => {
      for (const k in keys) keys[k] = false;
      if (pointerId === null) game.input.x = game.input.y = 0;
    });
  }

  function pickCard(i) {
    if (performance.now() < lockUntil || game.state !== 'levelup') return;
    SS.host.haptic(12);
    game.choose(i);
  }

  /* ---------------- wiring ---------------- */

  function bind() {
    // Any first touch unlocks sound (browsers require a gesture).
    document.addEventListener('pointerdown', () => SS.audio.unlock(), true);

    $('btn-play').addEventListener('click', () => {
      tap();
      startRun();
    });
    $('btn-forge').addEventListener('click', () => {
      tap();
      show('forge');
    });
    $('btn-settings').addEventListener('click', () => {
      tap();
      show('settings');
    });
    $('pick-hero').addEventListener('click', () => {
      tap();
      show('heroes');
    });
    $('pick-stage').addEventListener('click', () => {
      tap();
      show('stages');
    });
    for (const b of document.querySelectorAll('[data-back]')) {
      b.addEventListener('click', () => {
        tap();
        show('menu');
      });
    }

    $('hero-list').addEventListener('click', (e) => {
      const el = e.target.closest('[data-hero]');
      if (!el) return;
      const h = SS.HEROES.find((x) => x.id === el.dataset.hero);
      const d = app.data;
      if (d.owned[h.id]) {
        tap();
        app.selectHero(h.id);
        renderHeroes();
      } else if (d.gold >= h.price) {
        tap();
        confirmBox('Unlock ' + h.name + ' for ' + h.price + ' gold?', 'Unlock', () => {
          if (app.buyHero(h.id)) {
            SS.audio.sfx('levelup');
            SS.host.haptic([0, 20, 60, 20]);
            toast(h.name + ' joins the fight!');
            renderHeroes();
          }
        });
      } else {
        SS.audio.sfx('click');
        toast('You need ' + (h.price - d.gold) + ' more gold');
      }
    });

    $('stage-list').addEventListener('click', (e) => {
      const el = e.target.closest('[data-stage]');
      if (!el) return;
      const i = +el.dataset.stage;
      if (i >= app.data.unlocked) {
        SS.audio.sfx('click');
        toast('Beat ' + SS.STAGES[i - 1].name + ' first');
        return;
      }
      tap();
      app.selectStage(i);
      show('menu');
    });

    $('forge-list').addEventListener('click', (e) => {
      const el = e.target.closest('[data-up]');
      if (!el) return;
      const r = app.buyUpgrade(el.dataset.up);
      if (r === 'ok') {
        SS.audio.sfx('pick');
        SS.host.haptic(16);
        renderForge();
      } else {
        SS.audio.sfx('click');
        toast(r === 'max' ? 'Already at max level' : 'Not enough gold');
      }
    });

    const setting = (id, key) => {
      $(id).addEventListener('change', (e) => {
        app.data.settings[key] = e.target.checked;
        app.applySettings();
        app.save();
        tap();
      });
    };
    setting('set-music', 'music');
    setting('set-sfx', 'sfx');
    setting('set-haptics', 'haptics');
    setting('set-numbers', 'numbers');
    $('set-quality').addEventListener('click', (e) => {
      const b = e.target.closest('[data-q]');
      if (!b) return;
      tap();
      app.data.settings.quality = b.dataset.q;
      app.applySettings();
      app.save();
      renderSettings();
    });
    $('btn-reset').addEventListener('click', () => {
      tap();
      confirmBox('Erase all gold, heroes, upgrades and records? This cannot be undone.', 'Erase', () => {
        app.reset();
        toast('Progress reset');
        renderSettings();
      });
    });

    $('confirm-yes').addEventListener('click', () => {
      tap();
      closeConfirm(true);
    });
    $('confirm-no').addEventListener('click', () => {
      tap();
      closeConfirm(false);
    });

    $('lu-cards').addEventListener('click', (e) => {
      const el = e.target.closest('[data-i]');
      if (el) pickCard(+el.dataset.i);
    });
    $('btn-reroll').addEventListener('click', () => {
      if (performance.now() < lockUntil) return;
      const c = game.reroll();
      if (c) {
        tap();
        renderCards(c);
        lockUntil = performance.now() + 250;
      }
    });

    $('btn-pause').addEventListener('click', () => {
      tap();
      pauseGame();
    });
    $('btn-resume').addEventListener('click', () => {
      tap();
      resumeGame();
    });
    $('btn-pause-sound').addEventListener('click', () => {
      tap();
      const s = app.data.settings;
      const on = !(s.sfx || s.music);
      s.sfx = s.music = on;
      app.applySettings();
      app.save();
      renderPause();
    });
    $('btn-quit').addEventListener('click', () => {
      tap();
      confirmBox('End this run now? You keep the gold you have collected.', 'End run', () => {
        $('pause').hidden = true;
        game.abandon();
      });
    });

    $('btn-again').addEventListener('click', () => {
      tap();
      startRun();
    });
    $('btn-menu').addEventListener('click', () => {
      tap();
      toMenu();
    });

    bindInput();
  }

  const ui = (SS.ui = {
    init(a, g) {
      app = a;
      game = g;
      bind();
      show('menu');
    },
    frame(dt) {
      updateHud(dt);
    },
    // Game events.
    events: {
      banner,
      levelUp: (choices, chest) => showLevelUp(choices, chest),
      resume() {
        $('levelup').hidden = true;
      },
      boss() {
        last.bf = -1;
        $('bossbar').hidden = true; // re-shown with the right colour next frame
      },
      bossDead() {},
      combo(n) {
        banner('x' + n + ' FRENZY', n >= 1000 ? 'Unstoppable' : 'Keep it going', '#ff3df0', 1.4);
      },
      end(result) {
        const sum = app.endRun(result);
        // Let the last explosion settle before the results slide in.
        setTimeout(() => showResults(sum), result.quit ? 0 : 300);
      },
    },
    // Android back button, Escape on a keyboard.
    back() {
      if (!$('confirm').hidden) {
        closeConfirm(false);
        return;
      }
      if (game.state === 'playing') {
        pauseGame();
        return;
      }
      if (game.state === 'paused') {
        resumeGame();
        return;
      }
      if (game.state === 'levelup' || game.state === 'dying' || game.state === 'won') return;
      if (!$('results').hidden) {
        toMenu();
        return;
      }
      if (current && current !== 'menu') show('menu');
    },
    // The app was sent to the background.
    autoPause() {
      if (game.state === 'playing') pauseGame();
    },
    toast,
  });
})(window.SS = window.SS || {});
