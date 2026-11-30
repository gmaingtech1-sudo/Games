/* Riftborn: The Last War — the game controller: screens, taps, turns and saving. */
(function (RB) {
  'use strict';
  const U = RB.util;
  const D = RB.data;
  const E = RB.engine;
  const P = RB.path;
  const ui = RB.ui;
  const $ = ui.$;
  const esc = ui.esc;

  const SAVE = 'rb-lastwar-save';
  const SETTINGS = 'rb-lastwar-settings';
  const RECORD = 'rb-lastwar-record';

  const App = {
    G: null,
    board: null,
    player: null,
    settings: Object.assign({ sound: true, tips: true, fast: false }, RB.store.read(SETTINGS) || {}),
    record: RB.store.read(RECORD) || {},
    setup: { mission: 'first_blood', side: 'dominion', opp: 'ai' },
    mode: 'idle',      // idle · deploy · move · withdraw · shoot · charge · fight · spawn · order · busy · ai
    sel: null,         // the unit you are activating (or about to)
    view: null,        // the unit whose card is showing
    plan: null,        // move preview
    deploySide: null,
    hudState: null,
    returnTo: 'title',
  };
  RB.app = App;

  const isHuman = (side) => App.G && App.G.ctrl[side] === 'human';
  const unit = (id) => (id && App.G ? E.unitById(App.G, id) : null);
  const mission = () => RB.missions.list[App.G.mission];
  const tipsOn = () => App.settings.tips || (App.G && mission().tips);
  const sideName = (s) => D.factions[s].short;

  // ================================================================ boot
  function boot(hot) {
    App.board = new RB.Board($('board'));
    App.player = new RB.Player(App.board, ui);
    App.player.hud = (st) => { Object.assign(App.hudState, st); ui.hud(App.G, App.hudState); };
    App.board.onTap = onBoardTap;
    applySettings();
    wireTitle();
    wireSetup();
    wireCodex();
    wireSettings();
    wireBattle();
    window.addEventListener('resize', () => { App.board.resize(); sizeMaw(); });
    document.addEventListener('pointerdown', () => RB.audio.unlock(), { once: false, passive: true });
    if (window.claude && window.claude.hot && window.claude.hot.snapshot) {
      window.claude.hot.snapshot(() => (App.G ? { save: { G: E.serialize(App.G), setup: App.setup } } : {}));
    }
    const saved = (hot && hot.save) || RB.store.read(SAVE);
    App.saved = saved && saved.G && !saved.G.result ? saved : null;
    showTitle();
    registerSW();
  }

  function applySettings() {
    RB.audio.set(App.settings.sound);
    App.player.fast = App.settings.fast;
    $('set-sound').checked = App.settings.sound;
    $('set-tips').checked = App.settings.tips;
    $('set-fast').checked = App.settings.fast;
  }

  function registerSW() {
    if (!('serviceWorker' in navigator) || window.top !== window) return;
    if (location.protocol !== 'https:' && location.hostname !== 'localhost') return;
    navigator.serviceWorker.register('sw.js').catch(() => { /* offline support is optional */ });
  }

  // ================================================================ title
  let mawRaf = 0;
  function showTitle() {
    ui.show('title');
    const c = $('btn-continue');
    if (App.saved) {
      const M = RB.missions.list[App.saved.G.mission];
      c.hidden = false;
      $('continue-info').textContent = M.name + ' · round ' + App.saved.G.round + ' as the ' + D.factions[App.saved.setup.side].short;
    } else c.hidden = true;
    sizeMaw();
    cancelAnimationFrame(mawRaf);
    const loop = (ts) => {
      drawMaw(ts / 1000);
      if (!$('title').hidden) mawRaf = requestAnimationFrame(loop);
    };
    mawRaf = requestAnimationFrame(loop);
  }

  function wireTitle() {
    $('btn-new').onclick = () => { RB.audio.unlock(); RB.audio.play('tap'); showSetup(); };
    $('btn-continue').onclick = () => { RB.audio.unlock(); RB.audio.play('tap'); resume(App.saved); };
    $('btn-codex').onclick = () => { RB.audio.play('tap'); showCodex('world', 'title'); };
    $('btn-settings').onclick = () => { RB.audio.play('tap'); showSettings(); };
    for (const b of document.querySelectorAll('[data-back]')) {
      b.onclick = () => {
        RB.audio.play('tap');
        if (App.returnTo === 'battle' && App.G) { ui.show('battle'); App.board.resize(); refresh(); }
        else showTitle();
        App.returnTo = 'title';
      };
    }
  }

  // The Maw: a violet eye of a Rift over a broken horizon, armies marching towards it.
  const maw = { stars: [], shards: [] };
  function sizeMaw() {
    const c = $('maw');
    const r = c.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.max(1, Math.round(r.width * dpr));
    c.height = Math.max(1, Math.round(r.height * dpr));
    maw.dpr = dpr; maw.w = r.width; maw.h = r.height;
    if (!maw.stars.length) {
      for (let i = 0; i < 120; i++) maw.stars.push({ x: Math.random(), y: Math.random() * 0.6, s: Math.random() * 1.4 + 0.3, p: Math.random() * 6 });
      for (let i = 0; i < 26; i++) maw.shards.push({ a: Math.random() * Math.PI * 2, r: 0.35 + Math.random() * 0.6, s: 2 + Math.random() * 6, v: 0.05 + Math.random() * 0.15 });
    }
  }

  function drawMaw(t) {
    const c = $('maw');
    const g = c.getContext('2d');
    const W = maw.w, H = maw.h;
    if (!W) return;
    g.setTransform(maw.dpr, 0, 0, maw.dpr, 0, 0);
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#07050c');
    sky.addColorStop(0.55, '#1a0f2a');
    sky.addColorStop(1, '#0c0a12');
    g.fillStyle = sky;
    g.fillRect(0, 0, W, H);
    for (const s of maw.stars) {
      g.globalAlpha = 0.3 + Math.sin(t * 1.5 + s.p) * 0.25;
      g.fillStyle = '#e8ddff';
      g.fillRect(s.x * W, s.y * H, s.s, s.s);
    }
    g.globalAlpha = 1;
    const cx = W * (W > 860 ? 0.36 : 0.5), cy = H * (W > 860 ? 0.4 : 0.27);
    const R = Math.min(W, H) * (W > 860 ? 0.32 : 0.36);
    // Glow.
    const glow = g.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 1.8);
    glow.addColorStop(0, 'rgba(178,107,255,0.55)');
    glow.addColorStop(0.4, 'rgba(123,45,142,0.25)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, W, H);
    // Rings of the eye.
    for (let k = 5; k >= 0; k--) {
      g.save();
      g.translate(cx, cy);
      g.rotate(t * (0.04 + k * 0.012) * (k % 2 ? -1 : 1));
      g.strokeStyle = 'rgba(' + (190 + k * 8) + ',' + (120 + k * 15) + ',255,' + (0.18 + k * 0.05) + ')';
      g.lineWidth = 1.5 + k * 0.6;
      g.beginPath();
      g.ellipse(0, 0, R * (1 - k * 0.12), R * (0.42 - k * 0.05), 0, 0.2 + k, 5.6 + k);
      g.stroke();
      g.restore();
    }
    const eye = g.createRadialGradient(cx, cy, 2, cx, cy, R * 0.5);
    eye.addColorStop(0, '#ffffff');
    eye.addColorStop(0.2, '#f1dcff');
    eye.addColorStop(0.55, '#a35cf0');
    eye.addColorStop(1, 'rgba(60,20,100,0)');
    g.fillStyle = eye;
    g.beginPath();
    g.ellipse(cx, cy, R * 0.55, R * (0.13 + Math.sin(t * 0.8) * 0.015), 0, 0, Math.PI * 2);
    g.fill();
    // Drifting shards.
    for (const s of maw.shards) {
      const a = s.a + t * s.v;
      const x = cx + Math.cos(a) * R * s.r * 1.6, y = cy + Math.sin(a) * R * s.r * 0.6;
      g.fillStyle = 'rgba(230,210,255,0.7)';
      g.beginPath();
      g.moveTo(x, y - s.s);
      g.lineTo(x + s.s * 0.4, y);
      g.lineTo(x, y + s.s * 0.5);
      g.lineTo(x - s.s * 0.4, y);
      g.fill();
    }
    // Lightning now and then.
    const flick = (Math.sin(t * 2.3) + Math.sin(t * 3.7)) > 1.6;
    if (flick) {
      g.strokeStyle = 'rgba(235,215,255,0.85)';
      g.lineWidth = 1.5;
      g.shadowColor = '#b26bff';
      g.shadowBlur = 12;
      let x = cx + R * 0.6, y = cy;
      g.beginPath();
      g.moveTo(x, y);
      for (let i = 0; i < 7; i++) {
        x += 10 + Math.random() * 18; y += (Math.random() - 0.3) * 22;
        g.lineTo(x, y);
      }
      g.stroke();
      g.shadowBlur = 0;
    }
    // Horizon of broken realities.
    const hy = H * (W > 860 ? 0.72 : 0.42);
    g.fillStyle = '#0f0b17';
    g.beginPath();
    g.moveTo(0, hy + 30);
    const n = 18;
    for (let i = 0; i <= n; i++) {
      const x = (i / n) * W;
      const y = hy + Math.sin(i * 1.7) * 14 + Math.cos(i * 0.9) * 10 - (i % 5 === 2 ? 26 : 0);
      g.lineTo(x, y);
    }
    g.lineTo(W, H);
    g.lineTo(0, H);
    g.fill();
    // Two armies on the ridge.
    const step = Math.max(9, W / 70);
    for (let i = 0; i < 9; i++) {
      const x = W * 0.06 + i * step, y = hy + 20 + Math.sin(i) * 3;
      g.fillStyle = '#1a2436';
      g.fillRect(x, y - 10, 5, 10);
      g.beginPath();
      g.arc(x + 2.5, y - 12, 3, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#7fe7ff';
      g.fillRect(x + 3, y - 13, 2, 1.5);
    }
    g.fillStyle = '#1a2436';
    g.fillRect(W * 0.06 + 9 * step, hy - 4, 16, 14);
    g.fillRect(W * 0.06 + 9 * step + 16, hy + 1, 14, 3);
    for (let i = 0; i < 16; i++) {
      const x = W * 0.94 - i * step * 0.75, y = hy + 22 + Math.sin(i * 2.1) * 3;
      g.fillStyle = '#1e2a10';
      g.beginPath();
      g.ellipse(x, y - 4, 5, 3.5, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#e36bff';
      g.fillRect(x - 4, y - 5, 1.5, 1.5);
    }
  }

  // ================================================================ setup
  function showSetup() {
    ui.show('setup');
    renderSetup();
  }
  function renderSetup() {
    ui.missionList(App.setup.mission, recordByMission(), (id) => { RB.audio.play('select'); App.setup.mission = id; renderSetup(); });
    for (const b of document.querySelectorAll('#side-pick .side-card')) b.classList.toggle('on', b.dataset.side === App.setup.side);
    for (const b of document.querySelectorAll('#opp-pick button')) b.classList.toggle('on', b.dataset.opp === App.setup.opp);
  }
  function wireSetup() {
    for (const b of document.querySelectorAll('#side-pick .side-card')) {
      b.onclick = () => { RB.audio.play('select'); App.setup.side = b.dataset.side; renderSetup(); };
    }
    for (const c of document.querySelectorAll('canvas[data-art]')) {
      ui.icon(c, c.dataset.art === 'dominion' ? 'captain' : 'broodmother', c.dataset.art, 72);
    }
    for (const b of document.querySelectorAll('#opp-pick button')) {
      b.onclick = () => { RB.audio.play('tap'); App.setup.opp = b.dataset.opp; renderSetup(); };
    }
    $('btn-start').onclick = () => { RB.audio.unlock(); RB.audio.play('tap'); startGame(); };
  }

  function recordByMission() {
    const out = {};
    for (const k in App.record) {
      const id = k.split('|')[0];
      const r = App.record[k];
      const o = out[id] || (out[id] = { w: 0, l: 0, d: 0 });
      o.w += r.w; o.l += r.l; o.d += r.d;
    }
    return out;
  }

  // ================================================================ codex & settings
  function showCodex(tab, from) {
    App.returnTo = from || 'title';
    ui.show('codex');
    setTab(tab || 'world');
  }
  function setTab(tab) {
    for (const b of document.querySelectorAll('#codex-tabs button')) b.classList.toggle('on', b.dataset.tab === tab);
    for (const a of document.querySelectorAll('.codex-body article')) a.hidden = a.dataset.tab !== tab;
    document.querySelector('.codex-body').scrollTop = 0;
  }
  function wireCodex() {
    ui.unitCards();
    for (const b of document.querySelectorAll('#codex-tabs button')) b.onclick = () => { RB.audio.play('tap'); setTab(b.dataset.tab); };
  }

  function showSettings() {
    App.returnTo = 'title';
    ui.show('settings');
    renderRecord();
  }
  function renderRecord() {
    const rows = [];
    for (const id of RB.missions.order) {
      for (const side of E.SIDES) {
        const r = App.record[id + '|' + side];
        if (!r) continue;
        rows.push('<div><span>' + esc(RB.missions.list[id].name) + ' as the ' + esc(sideName(side)) + '</span><b>' + r.w + '–' + r.l + (r.d ? '–' + r.d : '') + '</b></div>');
      }
    }
    $('record').innerHTML = rows.length ? rows.join('') : '<p>No battles against the computer yet.</p>';
  }
  function wireSettings() {
    $('set-sound').onchange = (e) => { App.settings.sound = e.target.checked; saveSettings(); };
    $('set-tips').onchange = (e) => { App.settings.tips = e.target.checked; saveSettings(); };
    $('set-fast').onchange = (e) => { App.settings.fast = e.target.checked; saveSettings(); };
    $('btn-reset-record').onclick = () => {
      ui.modal('<h2>Clear your record?</h2><p>Your wins and losses against the computer will be forgotten.</p><div class="row2"><button class="btn" data-do="no">Keep it</button><button class="btn primary" data-do="yes">Clear</button></div>', (what) => {
        if (what === 'yes') { App.record = {}; RB.store.write(RECORD, App.record); renderRecord(); }
        ui.closeModal();
      });
    };
  }
  function saveSettings() {
    RB.store.write(SETTINGS, App.settings);
    applySettings();
  }

  // ================================================================ starting and saving
  function startGame() {
    const s = App.setup;
    const ctrl = {
      dominion: s.side === 'dominion' || s.opp === 'human' ? 'human' : 'ai',
      swarm: s.side === 'swarm' || s.opp === 'human' ? 'human' : 'ai',
    };
    const G = E.newGame(s.mission, ctrl);
    openBattle(G);
    enterDeploy();
  }

  function resume(saved) {
    App.setup = Object.assign(App.setup, saved.setup || {});
    const G = saved.G;
    openBattle(G);
    if (G.phase === 'deploy') enterDeploy();
    else advance();
  }

  function openBattle(G) {
    App.G = G;
    App.sel = App.view = null;
    App.mode = 'busy';
    App.plan = null;
    App.hudState = { round: G.round, vp: Object.assign({}, G.vp), re: Object.assign({}, G.re) };
    ui.show('battle');
    ui.closeModal();
    ui.trayHide();
    App.board.resize();
    App.board.setGame(G);
    App.board.flip = App.setup.opp === 'ai' && App.setup.side === 'swarm';
    App.board.focus(24, 24, 1);
    App.board.setOverlay(null);
    App.board.ghost = null;
    App.board.hiUnits = null;
    App.board.sel = null;
    ui.hud(G, App.hudState);
  }

  function save() {
    if (!App.G) return;
    if (App.G.result) {
      RB.store.remove(SAVE);
      App.saved = null;
      return;
    }
    const data = { G: E.serialize(App.G), setup: Object.assign({}, App.setup) };
    RB.store.write(SAVE, data);
    App.saved = data;
  }

  // ================================================================ deployment
  function enterDeploy() {
    const G = App.G;
    G.phase = 'deploy';
    const humans = E.SIDES.filter(isHuman);
    App.deploySide = App.deploySide && humans.indexOf(App.deploySide) >= 0 ? App.deploySide : humans[0];
    App.mode = 'deploy';
    App.board.showZones = true;
    App.sel = App.view = null;
    refresh();
  }

  function finishDeploy() {
    const humans = E.SIDES.filter(isHuman);
    const i = humans.indexOf(App.deploySide);
    if (i >= 0 && i < humans.length - 1) {
      App.deploySide = humans[i + 1];
      App.sel = App.view = null;
      ui.banner(D.factions[App.deploySide].name, 'Deploy your army');
      setTimeout(() => ui.banner(null), 1300);
      refresh();
      return;
    }
    App.deploySide = null;
    App.board.showZones = false;
    App.sel = App.view = null;
    run(E.startBattle(App.G));
  }

  // ================================================================ the turn loop
  async function run(events, after) {
    App.mode = 'busy';
    clearPick();
    refresh();
    await App.player.run(App.G, events);
    ui.trayHide();
    App.board.syncAll();
    if (after) after();
    else advance();
  }

  function syncHud() {
    const G = App.G;
    App.hudState = { round: G.round, vp: Object.assign({}, G.vp), re: Object.assign({}, G.re) };
    ui.hud(G, App.hudState);
  }

  function advance() {
    const G = App.G;
    if (!G) return;
    save();
    syncHud();
    if (G.result) { gameOver(); return; }
    if (G.phase === 'initiative') {
      const w = G.initWinner;
      if (isHuman(w)) chooseInitiative(w);
      else run(E.chooseFirst(G, RB.ai.chooseFirst(G, w)));
      return;
    }
    if (G.phase !== 'activation') return;
    if (isHuman(G.turn)) {
      App.mode = 'idle';
      App.board.sel = null;
      if (G.current) App.sel = App.view = G.current;
      else {
        const s = unit(App.sel);
        if (!s || s.side !== G.turn || s.activated || !E.isAlive(s)) App.sel = null;
        const v = unit(App.view);
        if (!v || !E.isAlive(v)) App.view = App.sel;
        if (!App.sel && E.SIDES.every(isHuman)) App.view = null;
      }
      App.board.sel = App.sel;
      refresh();
    } else {
      App.mode = 'ai';
      refresh();
      setTimeout(aiStep, App.player.fast ? 120 : 280);
    }
  }

  function aiStep() {
    const G = App.G;
    if (!G || G.result || G.phase !== 'activation' || isHuman(G.turn) || App.mode !== 'ai' || $('battle').hidden) return;
    const before = G.current;
    let events = RB.ai.act(G, G.turn);
    if (!events.length) {
      const u = unit(G.current);
      if (u) events = E.doHold(G, u);
    }
    const doneEv = events.find((e) => e.t === 'activated');
    const acting = G.current || before || (doneEv && doneEv.unit);
    App.board.sel = acting;
    App.view = acting;
    run(events);
  }

  function chooseInitiative(winner) {
    const G = App.G;
    const other = E.other(winner);
    const vsAI = !E.SIDES.every(isHuman);
    const who = vsAI ? 'You' : D.factions[winner].name;
    ui.modal('<h2>' + esc(who) + ' won the roll-off</h2><p>Round ' + G.round + '. ' + (vsAI ? 'Do you want to activate first, or let the enemy commit and react to it?' : D.factions[winner].short + ' choose who activates first.') + '</p>' +
      '<div class="btns"><button class="btn primary" data-do="' + winner + '">' + esc(sideName(winner)) + ' first</button><button class="btn" data-do="' + other + '">' + esc(sideName(other)) + ' first</button></div>', (side) => {
      ui.closeModal();
      run(E.chooseFirst(G, side));
    });
  }

  function gameOver() {
    const G = App.G;
    const r = G.result;
    const vsAI = !E.SIDES.every(isHuman);
    const me = App.setup.side;
    let title, cls;
    if (!r.winner) { title = 'A draw'; cls = ''; }
    else if (vsAI) { title = r.winner === me ? 'Victory' : 'Defeat'; cls = r.winner === me ? 'win' : 'lose'; }
    else { title = D.factions[r.winner].name + ' win'; cls = 'win'; }
    if (vsAI && !G.recorded) {
      G.recorded = true;
      const key = G.mission + '|' + me;
      const rec = App.record[key] || (App.record[key] = { w: 0, l: 0, d: 0 });
      if (!r.winner) rec.d++;
      else if (r.winner === me) rec.w++;
      else rec.l++;
      RB.store.write(RECORD, App.record);
    }
    RB.audio.play(cls === 'lose' ? 'lose' : 'win');
    const lost = (s) => G.units.filter((u) => u.side === s && !E.isAlive(u)).length;
    const M = mission();
    const vp = M.special === 'nest' ? '' : '<p><b>VP</b> Dominion ' + G.vp.dominion + ' · Riftspawn ' + G.vp.swarm + '</p>';
    ui.modal('<h2 class="' + cls + '">' + esc(title) + '</h2><p>' + esc(r.reason) + '</p>' + vp +
      '<p>Units destroyed: Dominion lost ' + lost('dominion') + ', Riftspawn lost ' + lost('swarm') + '.</p>' +
      '<div class="btns"><button class="btn primary" data-do="again">Play again</button><button class="btn" data-do="log">Battle log</button><button class="btn" data-do="menu">Main menu</button></div>', (what) => {
      if (what === 'again') { ui.closeModal(); startGame(); }
      else if (what === 'log') showLog(true);
      else { ui.closeModal(); App.G = null; showTitle(); }
    });
    App.mode = 'over';
    refresh();
  }

  // ================================================================ battle input
  function wireBattle() {
    $('z-in').onclick = () => App.board.setZoom(App.board.zoom * 1.4);
    $('z-out').onclick = () => App.board.setZoom(App.board.zoom / 1.4);
    $('tray').onclick = () => { if (App.player.busy) App.player.hurry = true; };
    $('btn-menu').onclick = () => { RB.audio.play('tap'); battleMenu(); };
    $('modal').onclick = (e) => {
      if (e.target === $('modal') && $('sheet').dataset.dismiss === '1') ui.closeModal();
    };
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !$('battle').hidden) {
        if (!$('modal').hidden) { if ($('sheet').dataset.dismiss === '1') ui.closeModal(); }
        else cancelMode();
      }
    });
  }

  function battleMenu() {
    ui.modal('<h2>Battle</h2><p>' + esc(mission().name) + ' · round ' + App.G.round + ' of 5. The battle is saved after every activation.</p>' +
      '<div class="btns"><button class="btn primary" data-do="resume">Resume</button><button class="btn" data-do="log">Battle log</button><button class="btn" data-do="rules">Rules</button><button class="btn" data-do="restart">Restart mission</button><button class="btn" data-do="quit">Quit to title</button></div>', (what) => {
      if (what === 'resume') ui.closeModal();
      else if (what === 'log') showLog(false);
      else if (what === 'rules') { ui.closeModal(); showCodex('rules', 'battle'); }
      else if (what === 'restart') {
        ui.modal('<h2>Restart?</h2><p>This battle will be lost.</p><div class="row2"><button class="btn" data-do="no">Keep playing</button><button class="btn primary" data-do="yes">Restart</button></div>', (w) => {
          ui.closeModal();
          if (w === 'yes') startGame();
        });
      } else if (what === 'quit') { ui.closeModal(); App.mode = 'busy'; showTitle(); }
    });
    $('sheet').dataset.dismiss = '1';
  }

  function showLog(fromEnd) {
    const items = App.G.log.slice().reverse().map((l) => '<div><small>R' + l.r + '</small>' + esc(l.text) + '</div>').join('');
    ui.modal('<h2>Battle log</h2><div class="log">' + items + '</div><div class="btns" style="margin-top:12px"><button class="btn" data-do="back">Back</button></div>', () => {
      if (fromEnd) gameOver();
      else ui.closeModal();
    });
    $('sheet').dataset.dismiss = fromEnd ? '0' : '1';
  }

  function onBoardTap(x, y, u) {
    const G = App.G;
    if (!G) return;
    if (App.player.busy) { App.player.hurry = true; return; }
    switch (App.mode) {
      case 'deploy':
        if (u && u.side === App.deploySide) { select(u); return; }
        if (u) { view(u); return; }
        if (App.sel) {
          const s = unit(App.sel);
          if (E.redeploy(G, s, { x, y })) { RB.audio.play(s.side === 'swarm' ? 'skitter' : 'march'); App.board.syncAll(); save(); refresh(); }
          else ui.toast('No room there. Pick a spot inside your deployment zone.');
        }
        return;
      case 'idle':
        if (u) select(u);
        else if (!G.current) { App.sel = null; App.view = null; App.board.sel = null; refresh(); }
        return;
      case 'move':
      case 'withdraw':
        planTo(x, y);
        return;
      case 'shoot': case 'charge': case 'fight': case 'spawn': case 'order': {
        if (!u) return;
        const t = (App.targets || []).find((t) => t.unit === u);
        if (t && t.ok) t.go();
        else if (t) ui.toast(t.why);
        else view(u);
        return;
      }
      default:
        if (u) view(u);
    }
  }

  function view(u) {
    App.view = u.id;
    RB.audio.play('select');
    refresh();
  }

  function select(u) {
    const G = App.G;
    RB.audio.play('select');
    if (App.mode === 'deploy') {
      App.sel = App.view = u.id;
      App.board.sel = u.id;
      refresh();
      return;
    }
    if (G.current && u.id !== G.current) { App.view = u.id; refresh(); return; }
    if (u.side === G.turn && isHuman(u.side) && !u.activated && E.isAlive(u)) {
      App.sel = u.id;
      App.board.sel = u.id;
    }
    App.view = u.id;
    refresh();
  }

  function cancelMode() {
    if (['move', 'withdraw', 'shoot', 'charge', 'fight', 'spawn', 'order'].indexOf(App.mode) < 0) return;
    App.mode = 'idle';
    clearPick();
    refresh();
  }

  function clearPick() {
    App.plan = null;
    App.targets = null;
    App.board.setOverlay(null);
    App.board.ghost = null;
    App.board.hiUnits = null;
  }

  // ================================================================ actions
  function startMove(kind) {
    const u = unit(App.sel);
    App.mode = kind;
    clearPick();
    const ov = P.reachOverlay(App.G, u, E.statM(u), kind === 'withdraw' ? 'withdraw' : 'move');
    App.board.setOverlay({ kind: 'reach', data: ov, color: u.side === 'dominion' ? '#9fd0ff' : '#c9f58a' });
    refresh();
  }

  function planTo(x, y) {
    const G = App.G;
    const u = unit(App.sel);
    const res = App.mode === 'withdraw'
      ? E.withdrawPlan(G, u, { x, y })
      : P.planMoveClamped(G, u, { x, y }, { maxCost: E.statM(u), mode: 'move' });
    App.plan = res.ok ? res : null;
    App.board.ghost = { unit: u.id, pos: res.ok ? res.pos : null, ok: res.ok, dest: res.ok ? res.dest : { x, y } };
    if (!res.ok) ui.toast(res.reason === 'Out of reach' ? 'Can\'t get there. Try somewhere in the shaded area.' : res.reason || 'Can\'t move there');
    else if (res.clamped) ui.toast('That\'s further than it can go, so it moves as far as it can.');
    RB.audio.play('tap');
    refresh();
  }

  function confirmMove() {
    const u = unit(App.sel);
    if (!App.plan) return;
    if (App.mode === 'withdraw') run(E.doWithdraw(App.G, u, App.plan.dest));
    else run(E.doMove(App.G, u, App.plan.pos));
  }

  function odds(G, u, t) {
    const cover = E.unitInCover(G, t.unit, u);
    const T = D.units[t.unit.type];
    let dice = 0, hits = 0, wounds = 0;
    for (const s of t.firing) {
      const w = D.weapons[s.weapon];
      const charged = u.overcharge && w.traits.includes('Rift-charged');
      const ph = E.pHit(s.need, s.mod);
      const pw = w.pw + (charged ? 1 : 0);
      const save = E.statAR(t.unit) + pw - (cover ? 1 : 0);
      const ps = save > 6 ? 0 : (7 - Math.max(2, save)) / 6;
      const crit = w.traits.includes('Rending') ? 1 / 6 : 0;
      const unsaved = s.attacks * ((ph - crit) * (1 - ps) + crit);
      dice += s.attacks;
      hits += s.attacks * ph;
      wounds += unsaved * Math.min(T.W, w.d + (charged ? 1 : 0));
    }
    const slain = Math.min(E.alive(t.unit).length, wounds / T.W);
    return { dice, hits, wounds, slain, cover };
  }

  function startShoot() {
    const G = App.G, u = unit(App.sel);
    App.mode = 'shoot';
    clearPick();
    const list = E.shootTargets(G, u);
    const hi = {};
    App.targets = list.map((t) => {
      hi[t.unit.id] = t.ok ? 'ok' : 'no';
      const o = t.ok ? odds(G, u, t) : null;
      const W = D.units[t.unit.type].W;
      return {
        unit: t.unit, ok: t.ok, why: t.why, name: t.unit.name,
        sub: t.ok ? o.dice + ' shots · ~' + o.hits.toFixed(1) + ' hits' + (o.cover ? ' · in cover' : '') + (t.firing.some((s) => s.mods.length) ? ' · ' + [...new Set(t.firing.flatMap((s) => s.mods))].join(', ') : '') : t.why,
        big: t.ok ? (W > 1 ? '~' + o.wounds.toFixed(1) + ' W' : '~' + o.slain.toFixed(1) + ' slain') : '',
        go: () => run(E.doShoot(G, u, t.unit)),
      };
    });
    App.board.hiUnits = hi;
    const rng = Math.max(...E.rangedOf(u).map((w) => w.range));
    App.board.setOverlay({ kind: 'range', circles: E.alive(u).map((m) => ({ x: m.x, y: m.y, r: rng + m.r })), color: '#ff9a9a' });
    refresh();
  }

  function startCharge() {
    const G = App.G, u = unit(App.sel);
    App.mode = 'charge';
    clearPick();
    const M = E.statM(u);
    const hi = {};
    App.targets = E.chargeTargets(G, u).map((v) => {
      hi[v.id] = 'ok';
      const d = E.unitEdge(u, v);
      let n = 0;
      for (let r = 1; r <= 6; r++) if (r + M >= d + 0.05) n++;
      return {
        unit: v, ok: true, name: v.name, sub: d.toFixed(1) + '" away · roll D6 + ' + M + '"', big: Math.round((n / 6) * 100) + '%',
        go: () => run(E.doCharge(G, u, v)),
      };
    });
    App.board.hiUnits = hi;
    App.board.setOverlay({ kind: 'range', circles: E.alive(u).map((m) => ({ x: m.x, y: m.y, r: E.CHARGE_RANGE + m.r })), color: '#ffb36b' });
    refresh();
  }

  function startFight() {
    const G = App.G, u = unit(App.sel);
    const list = E.fightTargets(G, u);
    if (list.length === 1) { run(E.doFight(G, u, list[0])); return; }
    App.mode = 'fight';
    clearPick();
    const hi = {};
    App.targets = list.map((v) => {
      hi[v.id] = 'ok';
      const n = E.meleeAttackers(u, v).length;
      return { unit: v, ok: true, name: v.name, sub: n + ' model' + (n > 1 ? 's' : '') + ' can attack', go: () => run(E.doFight(G, u, v)) };
    });
    App.board.hiUnits = hi;
    refresh();
  }

  function startSpawn() {
    const G = App.G, u = unit(App.sel);
    const list = E.spawnTargets(G, u);
    if (list.length === 1) { run(E.doSpawn(G, u, list[0])); return; }
    App.mode = 'spawn';
    clearPick();
    const hi = {};
    App.targets = list.map((v) => {
      hi[v.id] = 'friend';
      return { unit: v, ok: true, friend: true, name: v.name, sub: E.alive(v).length + ' of ' + v.start + ' left', go: () => run(E.doSpawn(G, u, v)) };
    });
    App.board.hiUnits = hi;
    refresh();
  }

  function startOrder() {
    const G = App.G, u = unit(App.sel);
    App.mode = 'order';
    clearPick();
    const hi = {};
    App.targets = E.orderTargets(G, u).map((v) => {
      hi[v.id] = 'friend';
      return { unit: v, ok: true, friend: true, name: v.name, sub: '+1 to hit on its next Shoot this round', big: '+1', go: () => run(E.doOrder(G, u, v)) };
    });
    App.board.hiUnits = hi;
    refresh();
  }

  function startEvolve() {
    const G = App.G, u = unit(App.sel);
    const opts = Object.keys(D.evolutions).map((k) => '<button class="evo" data-do="' + k + '"><b>' + esc(D.evolutions[k].name) + '</b><span>' + esc(D.evolutions[k].text) + '</span></button>').join('');
    ui.modal('<h2>Evolve ' + esc(u.name) + '</h2><p>Spend 2 Rift Energy. The change lasts for the rest of the battle. Then roll a D6: on a 1 the mutation goes wrong and the unit takes D3 damage.</p>' + opts +
      '<div class="btns"><button class="btn" data-do="cancel">Not now</button></div>', (what) => {
      ui.closeModal();
      if (what !== 'cancel') run(E.doEvolve(G, u, what));
    });
    $('sheet').dataset.dismiss = '1';
  }

  function overcharge() {
    const G = App.G, u = unit(App.sel);
    run(E.doOvercharge(G, u), () => { App.mode = 'idle'; save(); syncHud(); startShoot(); });
  }

  // ================================================================ the panel
  function refresh() {
    const G = App.G;
    if (!G) return;
    ui.hud(G, App.hudState || { round: G.round, vp: G.vp, re: G.re });
    const s = unit(App.sel);
    const v = unit(App.view) || s;
    const turnSide = G.phase === 'activation' ? G.turn : null;
    const rosterSide = App.mode === 'deploy' ? App.deploySide : turnSide && isHuman(turnSide) ? turnSide : (v ? v.side : E.SIDES.find(isHuman));
    ui.roster(G, rosterSide, s && s.id, v && v.id, (id) => {
      const u = unit(id);
      if (!u) return;
      if (App.player.busy) return;
      if (App.mode === 'deploy' || App.mode === 'idle') select(u);
      else view(u);
      if (App.board.zoom > 1.2) {
        const c = P.centroid(E.alive(u));
        App.board.focus(c.x, c.y);
      }
    });
    ui.card(G, v);
    renderPrompt(s, v);
    renderActions(s, v);
  }

  function tip(text) {
    return tipsOn() ? '<span class="tip">' + esc(text) + '</span>' : '';
  }

  function renderPrompt(s, v) {
    const G = App.G;
    const side = G.turn;
    const sideTag = (x) => '<b class="' + x + '">' + esc(D.factions[x].short) + '</b>';
    let h = '';
    switch (App.mode) {
      case 'deploy':
        h = sideTag(App.deploySide) + ' deployment. Tap a unit, then tap where it should stand in your shaded zone.' +
          tip(App.deploySide === 'dominion' ? 'The swarm is fast: a Swarmer can move 8" and then charge up to 12". Use terrain to slow them and keep your guns back.' : 'Your creatures are fast but fragile. Use ruins and craters to get close without being shot to pieces.');
        break;
      case 'idle': {
        if (!s) h = sideTag(side) + (E.SIDES.every(isHuman) ? ' player, your activation.' : ', your activation.') + ' Pick a unit to activate.' +
          tip('Each unit takes two actions, then the enemy activates one of theirs. Tap a model on the table or a chip below.');
        else if (!s.acts.length) h = '<b>' + esc(s.name) + '</b>: pick the first of two actions.' +
          tip(E.isEngaged(G, s) ? 'Engaged units can only Fight or Withdraw.' : 'Move can be taken twice. Aim then Shoot gives +1 to hit. Charge ends the activation.');
        else h = '<b>' + esc(s.name) + '</b>: one action left.' + tip('End activation if there is nothing more to do.');
        if (v && s && v.id !== s.id) h = 'Showing <b class="' + v.side + '">' + esc(v.name) + '</b>. ' + h;
        break;
      }
      case 'move':
        h = 'Tap where <b>' + esc(s.name) + '</b> should move (up to ' + E.statM(s) + '").' + tip('The shaded ground is in reach. Difficult ground costs double; models keep within 2" of each other.');
        break;
      case 'withdraw':
        h = 'Tap where <b>' + esc(s.name) + '</b> should withdraw to. Enemies in base contact strike first.' + tip('The unit must end more than 1" from every enemy.');
        break;
      case 'shoot':
        h = 'Pick a target for <b>' + esc(s.name) + '</b>.' + tip('Rapid weapons double their shots at half range; beyond half range is −1 to hit. Cover gives +1 to saves.');
        break;
      case 'charge':
        h = 'Pick a unit to charge.' + tip('Roll a D6 + ' + E.statM(s) + '". Reach base contact and you strike first with +1 to hit, then they strike back.');
        break;
      case 'fight':
        h = 'Pick which enemy to fight.';
        break;
      case 'spawn':
        h = 'Pick a Swarmer unit to reinforce.';
        break;
      case 'order':
        h = 'Pick a unit to order. Gold rings mark units in range.';
        break;
      case 'ai': case 'busy': {
        const a = unit(App.board.sel);
        if (G.phase === 'activation' && !isHuman(side)) h = sideTag(side) + (a ? ': <b>' + esc(a.name) + '</b> act.' : ' are moving.') + ' Tap to speed up.';
        else h = 'Tap to speed up.';
        break;
      }
      case 'over':
        h = 'The battle is over.';
        break;
    }
    ui.prompt(h);
  }

  function renderActions(s, v) {
    const G = App.G;
    const items = [];
    let extra = null;
    switch (App.mode) {
      case 'deploy': {
        const humans = E.SIDES.filter(isHuman);
        const last = humans.indexOf(App.deploySide) === humans.length - 1;
        items.push({ label: last ? 'Start the battle' : 'Ready', sub: last ? '' : D.factions[humans[humans.indexOf(App.deploySide) + 1]].short + ' deploy next', state: 'go', cls: 'full', onClick: finishDeploy });
        break;
      }
      case 'idle': {
        if (!s || (v && v.id !== s.id && !G.current)) {
          if (v && v.side === G.turn && isHuman(v.side) && !v.activated && E.isAlive(v)) {
            items.push({ label: 'Activate ' + v.name, state: 'go', cls: 'full', onClick: () => select(v) });
          }
          if (G.current && v && v.id !== G.current) items.push({ label: 'Back to ' + unit(G.current).name, cls: 'full', onClick: () => { App.view = G.current; refresh(); } });
          break;
        }
        if (v && v.id !== s.id) {
          items.push({ label: 'Back to ' + s.name, cls: 'full', onClick: () => { App.view = s.id; refresh(); } });
          break;
        }
        const L = E.legal(G, s);
        const st = (k) => (L[k] === true ? 'ok' : 'no');
        const moves = s.acts.filter((a) => a === 'move').length;
        items.push({ label: 'Move', sub: E.statM(s) + '"' + (moves ? ' again' : ''), state: st('move'), why: L.move, onClick: () => startMove('move') });
        items.push({ label: 'Shoot', state: st('shoot'), why: L.shoot, onClick: startShoot });
        items.push({ label: 'Charge', sub: '12"', state: st('charge'), why: L.charge, onClick: startCharge });
        items.push({ label: 'Fight', state: st('fight'), why: L.fight, onClick: startFight });
        items.push({ label: 'Aim', sub: '+1 to hit', state: st('aim'), why: L.aim, onClick: () => run(E.doAim(G, s)) });
        items.push({ label: 'Withdraw', sub: 'both actions', state: st('withdraw'), why: L.withdraw, onClick: () => startMove('withdraw') });
        if (L.spawn !== null) items.push({ label: 'Spawn', sub: 'D3 Swarmers', state: st('spawn'), why: L.spawn, onClick: startSpawn });
        if (L.order !== null) items.push({ label: 'Order', sub: 'free', state: st('order'), why: L.order, cls: 'rift', onClick: startOrder });
        if (L.evolve !== null) items.push({ label: 'Evolve', sub: '2 Rift Energy', state: st('evolve'), why: L.evolve, cls: 'rift', onClick: startEvolve });
        const span = 4 - (items.length % 4);
        items.push({ label: s.acts.length ? 'End activation' : 'Hold', state: 'ok', cls: { 1: '', 2: 'wide', 3: 'span3', 4: 'full' }[span], onClick: () => run(E.doHold(G, s)) });
        break;
      }
      case 'move':
      case 'withdraw':
        items.push({ label: 'Cancel', cls: 'wide', onClick: cancelMode });
        items.push({ label: App.mode === 'withdraw' ? 'Withdraw here' : 'Move here', state: App.plan ? 'go' : 'no', why: 'Tap the table first to choose where', cls: 'wide', onClick: confirmMove });
        break;
      case 'shoot': case 'charge': case 'fight': case 'spawn': case 'order': {
        if (App.mode === 'shoot') {
          const L = E.legal(G, s);
          if (L.overcharge !== null) items.push({ label: s.overcharge ? 'Overcharged' : 'Overcharge', sub: s.overcharge ? '+1 PW, +1 D' : '1 Rift Energy', state: L.overcharge === true ? 'ok' : s.overcharge ? 'on' : 'no', why: L.overcharge, cls: 'rift wide', onClick: overcharge });
        }
        items.push({ label: 'Cancel', cls: items.length ? 'wide' : 'full', onClick: cancelMode });
        const list = (App.targets || []).slice().sort((a, b) => (b.ok ? 1 : 0) - (a.ok ? 1 : 0));
        extra = list.length ? ui.targetList(list.map((t) => Object.assign({}, t, { onClick: t.go }))) : null;
        break;
      }
    }
    ui.actions(items, extra);
  }

  // ================================================================ go
  function start(hot) {
    try { boot(hot || {}); } catch (e) { console.error(e); }
  }
  if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(start);
  else start((window.claude && window.claude.hot && window.claude.hot.data) || {});
})(window.RB = window.RB || {});
