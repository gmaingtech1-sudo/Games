/* Nicko Pay — screens (title, setup, game), the menu, rules, settings and saving. */
(function (NP) {
  'use strict';

  const B = NP.board;
  const $ = (sel) => document.querySelector(sel);
  const esc = (s) => NP.ui.esc(s);
  const cleanName = (s, fallback) => (String(s || '').replace(/[<>&"'`]/g, '').trim().slice(0, 12) || fallback);

  /* ---------------- saving ---------------- */

  const blob = (() => {
    const b = NP.host.load();
    return b && typeof b === 'object' ? b : {};
  })();
  NP.settings = Object.assign({ sound: true, haptics: true, speed: 'normal' }, blob.settings || {});

  function write() {
    blob.v = 1;
    NP.host.save(blob);
  }

  NP.store = {
    saveGame(s) { blob.game = s || null; write(); },
    saveSetup(cfg) { blob.setup = cfg; write(); },
    saveSettings() { blob.settings = NP.settings; write(); },
  };

  function validSave(g) {
    return g && Array.isArray(g.players) && g.players.length >= 2 && Array.isArray(g.owner) && g.owner.length === B.SIZE && !g.over;
  }

  /* ---------------- screens ---------------- */

  let screen = 'title';
  function show(name) {
    screen = name;
    document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === 'screen-' + name));
    if (name === 'game') requestAnimationFrame(() => NP.ui.relayout());
    if (name === 'title') $('#btn-continue').hidden = !validSave(blob.game);
    syncBack();
  }

  // Android's back button belongs to the game whenever there's somewhere to go back to.
  function syncBack() {
    NP.host.overlay(screen !== 'title' || NP.ui.modalOpen());
  }

  /* ---------------- setup ---------------- */

  const DEFAULT_SLOTS = [
    { kind: 'human', name: 'Nicko', token: '🦊' },
    { kind: 'cpu', name: 'Byte', token: '🤖' },
    { kind: 'cpu', name: 'Penny', token: '🐼' },
    { kind: 'off', name: 'Dash', token: '🐸' },
  ];
  let setup = (blob.setup && Array.isArray(blob.setup.slots) && blob.setup.slots.length === 4)
    ? blob.setup
    : { slots: DEFAULT_SLOTS.map((s) => Object.assign({}, s)), maxRounds: 20 };

  function renderSetup() {
    const wrap = $('#slots');
    wrap.innerHTML = setup.slots.map((s, k) => `
      <div class="slot ${s.kind === 'off' ? 'off' : ''}" style="--pc:${B.COLORS[k]}" data-k="${k}">
        <button type="button" class="slot-token" aria-label="Change token">${s.token}</button>
        <input class="slot-name" maxlength="12" value="${esc(s.name)}" aria-label="Player ${k + 1} name" ${s.kind === 'off' ? 'disabled' : ''}>
        <div class="seg small">
          ${['human', 'cpu', 'off'].map((kind) => `<button type="button" data-kind="${kind}" class="${s.kind === kind ? 'on' : ''}">${kind === 'human' ? 'Human' : kind === 'cpu' ? 'CPU' : 'Off'}</button>`).join('')}
        </div>
      </div>`).join('');
    wrap.querySelectorAll('.slot').forEach((row) => {
      const k = +row.dataset.k;
      const s = setup.slots[k];
      row.querySelector('.slot-token').addEventListener('click', () => {
        const used = setup.slots.filter((o, j) => j !== k && o.kind !== 'off').map((o) => o.token);
        let idx = B.TOKENS.indexOf(s.token);
        do { idx = (idx + 1) % B.TOKENS.length; } while (used.includes(B.TOKENS[idx]));
        s.token = B.TOKENS[idx];
        NP.sfx.tap();
        renderSetup();
      });
      row.querySelector('.slot-name').addEventListener('input', (e) => { s.name = e.target.value; });
      row.querySelectorAll('.seg button').forEach((b) => b.addEventListener('click', () => {
        const kind = b.dataset.kind;
        if (kind === 'off' && setup.slots.filter((o) => o.kind !== 'off').length <= 2 && s.kind !== 'off') {
          NP.ui.toast('You need at least 2 players');
          return;
        }
        if (kind === 'cpu' && s.kind !== 'cpu' && /^(Nicko|Player \d)$/.test(s.name)) s.name = B.CPU_NAMES[k];
        if (kind === 'human' && s.kind === 'cpu' && B.CPU_NAMES.includes(s.name)) s.name = k === 0 ? 'Nicko' : `Player ${k + 1}`;
        s.kind = kind;
        NP.sfx.tap();
        renderSetup();
      }));
    });
    document.querySelectorAll('#rounds button').forEach((b) => b.classList.toggle('on', +b.dataset.r === setup.maxRounds));
  }

  function configFromSetup() {
    const players = setup.slots
      .map((s, k) => ({ s, k }))
      .filter(({ s }) => s.kind !== 'off')
      .map(({ s, k }) => ({ name: cleanName(s.name, s.kind === 'cpu' ? B.CPU_NAMES[k] : `Player ${k + 1}`), token: s.token, cpu: s.kind === 'cpu' }));
    return { players, maxRounds: setup.maxRounds };
  }

  let lastConfig = null;
  function startGame(cfg) {
    lastConfig = cfg;
    NP.ui.cancelAll();
    NP.game.stop();
    show('game');
    NP.game.newGame(cfg);
  }

  /* ---------------- menu and rules ---------------- */

  function rulesHtml() {
    const R = B.RULES;
    const fmt = B.fmt;
    return `<div class="sheet-head" style="--stripe:#2ee6c5"><span class="big-icon">📖</span><div><h2>How to play</h2><span class="pill" style="background:#2ee6c5">Nicko Pay</span></div></div>
    <div class="rules">
      <p><b>🏆 Goal.</b> Be the last player standing, or the richest when the rounds run out. Riches means net worth: your cash plus what your places and upgrades cost.</p>
      <p><b>🎲 Your turn.</b> Roll two dice and move clockwise. Doubles pay ${fmt(R.combo)} cashback.</p>
      <p><b>🏪 Places.</b> Land on a free place to buy it. There are six districts. Own a whole district and every fee in it doubles.</p>
      <p><b>⭐ Upgrades.</b> Land on your own place to upgrade it, up to level 3, or pick one place to upgrade each time you pass Pay Day. Each level raises the fee a lot. Level 3 is a <b>Star</b>.</p>
      <p><b>💳 Fees.</b> Land on a rival's place and you pay their fee.</p>
      <p><b>📈 City boom.</b> Every ${R.boomEvery} rounds the city booms and every fee goes up by a quarter of its normal amount. Late game gets expensive!</p>
      <p><b>🤝 Buyouts.</b> After paying a fee, you can buy that place from its owner for ${R.buyoutMultiplier}× what it cost them. They can't say no. Stars are safe from buyouts.</p>
      <p><b>🚄 Hyperloop.</b> Two stations you can buy. Their fee is ${fmt(R.stationFee)} for each station the owner has. After landing on one you can ride to any tile for ${fmt(R.rideFare)}, or for free on your own station.</p>
      <p><b>💸 Pay Day.</b> +${fmt(R.payday)} every time you pass it, and +${fmt(R.paydayBonus)} more if you land right on it. Passing it also lets you upgrade one of your places by a level, wherever it is.</p>
      <p><b>💰 Jackpot.</b> Bills, fines, Hyperloop fares and unfreezing fees all go into the pot. Land on the Jackpot corner to take the lot.</p>
      <p><b>❄️ Frozen.</b> Your card freezes. Next turn, pay ${fmt(R.unfreeze)} or use a Defrost token to roll, or skip the turn.</p>
      <p><b>🌀 Glitch.</b> Spin the Glitch Wheel: cash, a free upgrade, a warp, or a freeze.</p>
      <p><b>🎁 Cards.</b> Lucky Tap cards are mostly money. Mystery Box cards move you around or give tokens to keep: 🛡️ Fee Shield (skip your next fee), 🔥 Defrost, 🏷️ half-price coupon.</p>
      <p><b>🆘 Broke?</b> Sell places back to the bank for half what they cost. If you still can't pay, you're bankrupt and out.</p>
      <p class="note">Tap any tile to see its fees. Tap a player to see what they own.</p>
    </div>
    <div class="sheet-actions"><button type="button" class="opt primary" data-close>Got it</button></div>`;
  }

  function openRules() { NP.ui.modal(rulesHtml()); }

  function openMenu() {
    const st = NP.settings;
    const sheet = NP.ui.modal(`<div class="sheet-head" style="--stripe:#ffd23f"><span class="big-icon">⏸️</span><div><h2>Paused</h2></div></div>
      <div class="menu">
        <button type="button" class="opt primary" data-close>Resume</button>
        <button type="button" class="opt" id="m-rules">📖 How to play</button>
        <div class="toggles">
          <button type="button" class="opt" id="m-sound">${st.sound ? '🔊 Sound on' : '🔇 Sound off'}</button>
          <button type="button" class="opt" id="m-haptics">${st.haptics ? '📳 Vibration on' : '📴 Vibration off'}</button>
          <button type="button" class="opt" id="m-speed">${st.speed === 'fast' ? '⏩ Speed: fast' : '▶️ Speed: normal'}</button>
        </div>
        <button type="button" class="opt" id="m-new">✨ New game</button>
        <button type="button" class="opt" id="m-title">🏠 Main menu</button>
        <p class="note">Your game saves at the start of every turn.</p>
      </div>`);
    sheet.querySelector('#m-rules').addEventListener('click', openRules);
    sheet.querySelector('#m-sound').addEventListener('click', () => { st.sound = !st.sound; NP.store.saveSettings(); updateSoundBtn(); openMenu(); });
    sheet.querySelector('#m-haptics').addEventListener('click', () => { st.haptics = !st.haptics; NP.store.saveSettings(); openMenu(); });
    sheet.querySelector('#m-speed').addEventListener('click', () => { st.speed = st.speed === 'fast' ? 'normal' : 'fast'; NP.store.saveSettings(); openMenu(); });
    sheet.querySelector('#m-new').addEventListener('click', () => { NP.ui.closeModal(); leaveGame(); renderSetup(); show('setup'); });
    sheet.querySelector('#m-title').addEventListener('click', () => { NP.ui.closeModal(); toTitle(); });
  }

  function leaveGame() {
    NP.ui.cancelAll();
    NP.game.stop();
  }

  function toTitle() {
    leaveGame();
    show('title');
  }

  function updateSoundBtn() {
    $('#btn-sound').textContent = NP.settings.sound ? '🔊' : '🔇';
  }

  /* ---------------- wiring ---------------- */

  function init() {
    updateSoundBtn();
    $('#btn-new').addEventListener('click', () => { NP.audio.unlock(); NP.sfx.tap(); renderSetup(); show('setup'); });
    $('#btn-continue').addEventListener('click', () => {
      NP.audio.unlock();
      if (!validSave(blob.game)) return;
      NP.ui.cancelAll();
      NP.game.stop();
      blob.game.players.forEach((p) => { p.name = cleanName(p.name, 'Player'); });
      show('game');
      NP.game.resume(blob.game);
    });
    $('#btn-rules').addEventListener('click', openRules);
    $('#setup-back').addEventListener('click', () => show('title'));
    $('#setup-rules').addEventListener('click', openRules);
    document.querySelectorAll('#rounds button').forEach((b) => b.addEventListener('click', () => {
      setup.maxRounds = +b.dataset.r;
      NP.sfx.tap();
      renderSetup();
    }));
    $('#btn-start').addEventListener('click', () => {
      NP.audio.unlock();
      NP.store.saveSetup(setup);
      startGame(configFromSetup());
    });
    $('#btn-menu').addEventListener('click', openMenu);
    $('#btn-sound').addEventListener('click', () => {
      NP.settings.sound = !NP.settings.sound;
      NP.store.saveSettings();
      updateSoundBtn();
      if (NP.settings.sound) { NP.audio.unlock(); NP.sfx.tap(); }
    });

    NP.host.on('back', () => {
      if (NP.ui.closeModal()) return;
      if (screen === 'game') openMenu();
      else if (screen === 'setup') show('title');
    });
    NP.host.on('pause', () => NP.audio.suspend());
    NP.host.on('resume', () => NP.audio.resume());

    show('title');

    if (!NP.host.native && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  }

  NP.main = {
    syncBack,
    playAgain() { startGame(lastConfig || configFromSetup()); },
    toTitle,
    get screen() { return screen; },
  };

  document.addEventListener('DOMContentLoaded', init);
})(window.NP = window.NP || {});
