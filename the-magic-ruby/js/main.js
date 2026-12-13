/* The Magic Ruby — screens, saving and the chapter runner. */
(function (MR) {
  'use strict';

  const E = MR.engine;
  const AU = MR.audio;
  const A = MR.art;
  const KEY = 'magic-ruby-v1';
  const chapters = MR.chapters || [];
  const $ = (id) => document.getElementById(id);

  /* ---------- Save ---------- */

  function fresh() {
    return { unlocked: 0, done: {}, current: null, journal: {}, wonders: {}, settings: { sound: true, music: true, vibrate: true, textSpeed: 'normal' } };
  }
  let save = Object.assign(fresh(), MR.store.read(KEY) || {});
  save.settings = Object.assign(fresh().settings, save.settings || {});
  save.journal = save.journal || {};
  save.wonders = save.wonders || {};
  save.done = save.done || {};
  function persist() { MR.store.write(KEY, save); }

  function bindSave() {
    E.save = save;
    E.onPersist = persist;
  }

  function applySettings() {
    const s = save.settings;
    AU.setSound(s.sound);
    AU.setMusicOn(s.music);
    E.settings.vibrate = s.vibrate;
    E.settings.textSpeed = s.textSpeed;
  }

  /* ---------- Screens ---------- */

  const screens = ['title', 'contents', 'journal', 'settings', 'pause'];
  let backTo = 'title';
  function show(id) {
    for (const s of screens) $(s).classList.toggle('hidden', s !== id);
    $('hud').classList.toggle('hidden', !!id && id !== 'pause');
  }
  function showOverlay(id, from) {
    backTo = from;
    for (const s of screens) if (s !== from || from !== 'pause') $(s).classList.toggle('hidden', s !== id);
    if (from === 'pause') $('pause').classList.add('hidden');
  }

  function titleScene() {
    E.abort();
    E.paused = false;
    E.fear = 0;
    E.setTint(null);
    E.setFade(0);
    E.cast({});
    E.bg('chamberOld', { symbols: true, ringY: 0.475, ringR: 0.26, circle: 0.85, rubyGlow: 1, music: 'mystery', amb: ['motes', 22] });
  }

  function showTitle() {
    runId++;
    titleScene();
    show('title');
    const cur = save.current;
    const started = cur || Object.keys(save.done).length;
    $('btnContinue').classList.toggle('hidden', !cur);
    if (cur && chapters[cur.ch]) $('btnContinue').textContent = `Continue · ${chapters[cur.ch].label}`;
    $('btnBegin').textContent = started ? 'Begin again' : 'Begin the story';
    $('btnBegin').classList.toggle('primary', !cur);
  }

  function renderContents() {
    const ol = $('chapterList');
    ol.innerHTML = '';
    chapters.forEach((ch, i) => {
      const li = document.createElement('li');
      const open = i <= save.unlocked || E.debugWin;
      const done = save.done[ch.id];
      li.className = (open ? '' : 'locked') + (save.current && save.current.ch === i ? ' current' : '');
      li.innerHTML = `<span class="num"></span><span class="name"></span><span class="mark"></span>`;
      li.querySelector('.num').textContent = ch.label;
      li.querySelector('.name').textContent = open ? ch.title : '· · ·';
      li.querySelector('.mark').textContent = done ? '✦' : open ? '' : '🔒';
      if (open) li.addEventListener('click', () => { AU.play('tap'); play(i, 0); });
      ol.appendChild(li);
    });
  }

  /* ---------- Journal ---------- */

  const SYMBOL_NAMES = { ruby: 'The Ruby', ring: 'A ring', watch: 'The Watch', sword: 'A blade', crown: 'A crown', leafcurl: 'Forgotten' };

  function portrait(c, art) {
    const S = 112;
    c.width = S;
    c.height = S;
    const g = c.getContext('2d');
    g.save();
    g.beginPath();
    g.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2);
    g.clip();
    const st = { t: 0.5, pose: 'stand', mood: 'calm', seed: 2 };
    if (art === 'pip') { g.translate(S / 2, S * 1.38); g.scale(S / 52, S / 52); A.pip(g, st); }
    else if (art === 'deer') { g.translate(S * 0.18, S * 1.2); g.scale(S / 70, S / 70); A.moonDeer(g, { t: 0, heal: 1 }); }
    else if (art === 'ruby') A.drawRuby(g, S / 2, S / 2, S * 0.24, { t: 0, glow: 0.8 });
    else if (art === 'silverleaf') { g.fillStyle = '#16221c'; g.fillRect(0, 0, S, S); A.drawSilverLeaf(g, S / 2, S / 2, S * 0.24, 0); }
    else if (art === 'watch') {
      g.beginPath(); g.arc(S / 2, S / 2, S * 0.3, 0, Math.PI * 2);
      g.fillStyle = '#c9a24a'; g.fill();
      g.beginPath(); g.arc(S / 2, S / 2, S * 0.24, 0, Math.PI * 2);
      g.fillStyle = '#f6efd8'; g.fill();
      A.drawSymbol(g, 'watch', S / 2, S / 2, S * 0.14, '#6a4a1a', 2);
    } else if (A.SPECS[art]) {
      const sc = S / 34;
      g.translate(S / 2, S / 2 + 80 * sc + S * 0.06);
      g.scale(sc, sc);
      A.person(g, art, st);
    }
    g.restore();
  }

  function renderJournal() {
    const body = $('journalBody');
    body.innerHTML = '';
    const defs = MR.journalDefs || [];
    const j = save.journal;
    const sec = (title) => { const h = document.createElement('h3'); h.textContent = title; body.appendChild(h); };
    sec('People and creatures');
    for (const d of defs.filter((x) => x.cat === 'who')) {
      const known = j[d.key];
      const div = document.createElement('div');
      div.className = 'entry' + (known ? '' : ' unknown');
      const c = document.createElement('canvas');
      if (known) portrait(c, d.art || d.key);
      div.appendChild(c);
      const t = document.createElement('div');
      t.innerHTML = '<div class="t"></div><div class="d"></div>';
      t.querySelector('.t').textContent = known ? d.name : '? ? ?';
      t.querySelector('.d').textContent = known ? d.text : 'Not met yet.';
      div.appendChild(t);
      body.appendChild(div);
    }
    sec('Writings');
    let any = false;
    for (const d of defs.filter((x) => x.cat === 'text')) {
      if (!j[d.key]) continue;
      any = true;
      const div = document.createElement('div');
      div.className = 'entry';
      div.innerHTML = '<div><div class="t"></div><div class="verse"></div></div>';
      div.querySelector('.t').textContent = d.name;
      div.querySelector('.verse').textContent = d.text;
      body.appendChild(div);
    }
    if (!any) { const p = document.createElement('p'); p.className = 'muted'; p.textContent = 'Nothing written here yet.'; body.appendChild(p); }
    sec('The six symbols');
    const grid = document.createElement('div');
    grid.className = 'symbols';
    A.ARTEFACTS.forEach((k) => {
      const d = document.createElement('div');
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const g = c.getContext('2d');
      const seen = j.symbols;
      if (seen) MR.util.glow(g, 64, 64, 54, k === 'ruby' ? '#ff3a3a' : k === 'watch' && j.watch ? '#ffd36b' : '#8a7aa0', 0.45);
      A.drawSymbol(g, k, 64, 64, 34, seen ? '#f2e6cc' : 'rgba(255,255,255,0.15)', 4);
      d.appendChild(c);
      const n = document.createElement('span');
      n.textContent = seen ? SYMBOL_NAMES[k] : '?';
      d.appendChild(n);
      grid.appendChild(d);
    });
    body.appendChild(grid);
    const wonders = MR.wonderDefs || [];
    sec(`Wonders of Eldoria · ${wonders.filter((w) => save.wonders[w.key]).length}/${wonders.length}`);
    const wg = document.createElement('div');
    wg.className = 'wonders';
    for (const w of wonders) {
      const d = document.createElement('div');
      d.className = save.wonders[w.key] ? '' : 'no';
      d.textContent = save.wonders[w.key] ? '✦ ' + w.name : '· · ·';
      wg.appendChild(d);
    }
    body.appendChild(wg);
    if (wonders.some((w) => !save.wonders[w.key])) {
      const p = document.createElement('p');
      p.className = 'muted';
      p.textContent = 'Look closely as you walk through the valley in Chapter Seven.';
      body.appendChild(p);
    }
  }

  /* ---------- Settings ---------- */

  function renderSettings() {
    const s = save.settings;
    $('setSound').checked = s.sound;
    $('setMusic').checked = s.music;
    $('setVibrate').checked = s.vibrate;
    $('setSpeed').value = s.textSpeed;
  }
  function bindSettings() {
    $('setSound').addEventListener('change', (e) => { save.settings.sound = e.target.checked; applySettings(); persist(); AU.play('tap'); });
    $('setMusic').addEventListener('change', (e) => { save.settings.music = e.target.checked; applySettings(); persist(); });
    $('setVibrate').addEventListener('change', (e) => { save.settings.vibrate = e.target.checked; applySettings(); persist(); E.vibrate(40); });
    $('setSpeed').addEventListener('change', (e) => { save.settings.textSpeed = e.target.value; applySettings(); persist(); });
    $('btnReset').addEventListener('click', () => {
      if (!window.confirm('Forget your progress, journal and wonders, and start the story again?')) return;
      const keep = save.settings;
      save = fresh();
      save.settings = keep;
      bindSave();
      persist();
      showTitle();
    });
  }

  /* ---------- The chapter runner ---------- */

  let runId = 0;

  function resetScene() {
    E.fear = 0;
    E.setTint(null);
    E.setFade(0, '#000000');
    E.camFollow = null;
    E.prompt(null);
    E.cast({});
  }

  function chapterCard(ch, resumed) {
    const sub = resumed ? '<div class="small">Continuing…</div>' : '';
    return E.card(`<div class="gem"></div><div class="label">${ch.label}</div><div class="heading">${ch.title}</div>${sub}`, { min: 700, auto: 6, sfx: 'bell' });
  }

  async function play(ci, si) {
    const my = ++runId;
    E.abort();
    E.paused = false;
    show(null);
    $('hud').classList.remove('hidden');
    AU.unlock();
    try {
      for (let c = ci; c < chapters.length; c++) {
        const ch = chapters[c];
        let s = c === ci ? si || 0 : 0;
        save.current = { ch: c, sc: s };
        persist();
        resetScene();
        E.bg('black', { music: null });
        await chapterCard(ch, s > 0);
        for (; s < ch.scenes.length; s++) {
          if (my !== runId) return;
          save.current = { ch: c, sc: s };
          persist();
          resetScene();
          await ch.scenes[s](E);
        }
        save.done[ch.id] = true;
        save.unlocked = Math.max(save.unlocked, c + 1);
        persist();
      }
      save.current = null;
      persist();
      showTitle();
    } catch (e) {
      if (e === E.ABORT) return;
      console.error(e);
    }
  }

  /* ---------- Wiring ---------- */

  function pause() {
    if (!save.current) return;
    E.paused = true;
    const ch = chapters[save.current.ch];
    $('pauseTitle').textContent = ch ? ch.label : 'Paused';
    $('pauseSub').textContent = ch ? ch.title : '';
    show('pause');
    $('hud').classList.add('hidden');
  }
  function resume() {
    E.paused = false;
    show(null);
    $('hud').classList.remove('hidden');
  }

  function wire() {
    $('btnBegin').addEventListener('click', () => {
      AU.play('chime');
      if ((save.current || Object.keys(save.done).length) && !window.confirm('Start the story again from the Prologue? Your journal is kept.')) return;
      play(0, 0);
    });
    $('btnContinue').addEventListener('click', () => {
      AU.play('chime');
      const c = save.current;
      if (c) play(c.ch, c.sc);
    });
    $('btnContents').addEventListener('click', () => { AU.play('tap'); renderContents(); backTo = 'title'; show('contents'); });
    $('btnJournal').addEventListener('click', () => { AU.play('page'); renderJournal(); backTo = 'title'; show('journal'); });
    $('btnSettings').addEventListener('click', () => { AU.play('tap'); renderSettings(); backTo = 'title'; show('settings'); });
    document.querySelectorAll('[data-back]').forEach((b) => b.addEventListener('click', () => {
      AU.play('tap');
      if (backTo === 'pause') { show('pause'); $('hud').classList.add('hidden'); } else showTitle();
    }));
    $('menuBtn').addEventListener('click', (e) => { e.stopPropagation(); AU.play('tap'); pause(); });
    $('menuBtn').addEventListener('pointerdown', (e) => e.stopPropagation());
    $('btnResume').addEventListener('click', () => { AU.play('tap'); resume(); });
    $('btnRestartScene').addEventListener('click', () => {
      AU.play('tap');
      const c = save.current;
      if (c) play(c.ch, c.sc);
    });
    $('btnPauseJournal').addEventListener('click', () => { AU.play('page'); renderJournal(); backTo = 'pause'; show('journal'); });
    $('btnPauseSettings').addEventListener('click', () => { AU.play('tap'); renderSettings(); backTo = 'pause'; show('settings'); });
    $('btnQuit').addEventListener('click', () => { AU.play('tap'); showTitle(); });
    $('title').addEventListener('pointerdown', () => {
      AU.unlock();
      document.querySelector('#title .first-tap').classList.add('hidden');
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && save.current && !$('hud').classList.contains('hidden') && !E.auto) pause();
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && save.current && $('pause').classList.contains('hidden') && !$('hud').classList.contains('hidden')) pause();
    });
  }

  /* ---------- Start ---------- */

  E.init($('frame'), $('view'));
  bindSave();
  applySettings();
  bindSettings();
  wire();

  // Leaving a chapter part-way cancels its unfinished animations on purpose.
  window.addEventListener('unhandledrejection', (e) => { if (e.reason === E.ABORT) e.preventDefault(); });

  // Testing switches: ?win wins every mini-game at once, ?auto plays the
  // whole story by itself, ?ch=5&sc=1 jumps to a chapter and scene.
  const q = new URLSearchParams(location.search);
  if (q.has('win') || q.has('auto')) E.debugWin = true;
  if (q.has('auto')) { E.auto = true; E.speed = Number(q.get('auto')) || 4; E.settings.textSpeed = 'instant'; }
  if (q.has('ch')) {
    play(Number(q.get('ch')) || 0, Number(q.get('sc')) || 0);
  } else {
    showTitle();
  }

  MR.main = { play, showTitle, get save() { return save; } };
})(window.MR = window.MR || {});
