/* Nicko Pay — everything on screen during a game: the board, tokens, dice,
   player chips, the action panel, cards, the Glitch Wheel and the pop-ups. */
(function (NP) {
  'use strict';

  const B = NP.board;
  const { TILES, fmt } = B;
  const $ = (sel) => document.querySelector(sel);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const spd = () => (NP.settings.speed === 'fast' ? 0.45 : 1) * (NP.speedScale || 1);

  let S = null;
  let board;
  let tileEls = [];
  let tokenEls = [];
  let pending = null;   // resolves the panel's current choice
  let picking = null;   // { filter, resolve } while choosing a Hyperloop stop
  let overlayDone = null;

  const G = () => NP.game;

  /* ---------------- board ---------------- */

  const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  function setDie(el, v) {
    const on = PIPS[v];
    [...el.children].forEach((pip, k) => pip.classList.toggle('on', on.includes(k)));
  }

  function buildBoard() {
    board = $('#board');
    board.querySelectorAll('.tile').forEach((t) => t.remove());
    tileEls = TILES.map((t, i) => {
      const { r, c } = B.cell(i);
      const el = document.createElement('button');
      el.type = 'button';
      el.className = `tile t-${t.type}` + (i % 7 === 0 ? ' corner' : '');
      el.style.gridRow = r + 1;
      el.style.gridColumn = c + 1;
      el.dataset.i = i;
      if (t.d) el.style.setProperty('--d', B.DISTRICTS[t.d].color);
      let sub = '';
      if (t.type === 'biz' || t.type === 'station') sub = String(t.price);
      else if (t.type === 'bill') sub = '-' + t.amount;
      else sub = t.label || '';
      el.innerHTML = `<span class="t-lv"></span><span class="t-icon">${t.icon}</span><span class="t-sub">${sub}</span>`;
      el.setAttribute('aria-label', t.name);
      el.addEventListener('click', () => onTile(i));
      board.insertBefore(el, board.firstChild);
      return el;
    });
    ['#die1', '#die2'].forEach((sel) => {
      const d = $(sel);
      if (!d.children.length) d.innerHTML = '<i></i>'.repeat(9);
      setDie(d, sel === '#die1' ? 5 : 2);
    });
  }

  function renderTiles() {
    if (!S) return;
    TILES.forEach((t, i) => {
      if (t.type !== 'biz' && t.type !== 'station') return;
      const el = tileEls[i];
      const o = S.owner[i];
      const sub = el.querySelector('.t-sub');
      const lv = el.querySelector('.t-lv');
      if (o >= 0) {
        el.classList.add('owned');
        el.style.setProperty('--own', S.players[o].color);
        sub.textContent = G().fee(i);
        lv.textContent = S.level[i] ? '★'.repeat(S.level[i]) : '';
        el.classList.toggle('star', S.level[i] >= B.MAX_LEVEL);
      } else {
        el.classList.remove('owned', 'star');
        sub.textContent = t.price;
        lv.textContent = '';
      }
    });
  }

  const OFFSETS = [[-0.2, -0.19], [0.2, -0.19], [-0.2, 0.21], [0.2, 0.21]];
  function placeToken(p) {
    const el = tokenEls[p.id];
    if (!el) return;
    const tile = tileEls[p.pos];
    const cs = tile.offsetWidth;
    const [ox, oy] = OFFSETS[p.id % 4];
    const x = tile.offsetLeft + tile.offsetWidth / 2 + ox * cs;
    const y = tile.offsetTop + tile.offsetHeight / 2 + oy * cs;
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    el.hidden = p.out;
  }

  function buildTokens() {
    const layer = $('#tokens');
    layer.innerHTML = '';
    tokenEls = S.players.map((p) => {
      const el = document.createElement('div');
      el.className = 'token';
      el.style.setProperty('--pc', p.color);
      el.innerHTML = `<span>${p.token}</span>`;
      layer.appendChild(el);
      return el;
    });
    S.players.forEach(placeToken);
  }

  function moveToken(p, warp) {
    const el = tokenEls[p.id];
    if (!el) return;
    if (warp) {
      el.classList.remove('warp');
      void el.offsetWidth;
      el.classList.add('warp');
    } else {
      el.classList.remove('hop');
      void el.offsetWidth;
      el.classList.add('hop');
    }
    placeToken(p);
  }

  function focusTile(i) {
    const el = tileEls[i];
    if (!el) return;
    el.classList.remove('focus');
    void el.offsetWidth;
    el.classList.add('focus');
    clearTimeout(el._f);
    el._f = setTimeout(() => el.classList.remove('focus'), 1400);
  }

  /* ---------------- players, money, jackpot, log ---------------- */

  function renderPlayers() {
    if (!S) return;
    const wrap = $('#players');
    wrap.style.setProperty('--n', S.players.length);
    wrap.innerHTML = S.players.map((p) => {
      const badges = [p.frozen ? '❄️' : '', p.shield ? '🛡️'.repeat(p.shield) : '', p.defrost ? '🔥'.repeat(p.defrost) : '', p.coupon ? '🏷️'.repeat(p.coupon) : ''].join('');
      const cls = ['chip', p.id === S.turn && !S.over ? 'active' : '', p.out ? 'out' : ''].join(' ');
      return `<button type="button" class="${cls}" data-id="${p.id}" style="--pc:${p.color}">
        <span class="chip-token">${p.token}</span>
        <span class="chip-body"><span class="chip-name">${esc(p.name)}${p.cpu ? ' <small>CPU</small>' : ''}</span>
        <span class="chip-cash">${p.out ? 'OUT' : fmt(p.cash)}</span></span>
        ${badges ? `<span class="chip-badges">${badges}</span>` : ''}
      </button>`;
    }).join('');
    wrap.querySelectorAll('.chip').forEach((c) => c.addEventListener('click', () => showPlayer(+c.dataset.id)));
    tokenEls.forEach((el, id) => {
      el.classList.toggle('active', id === S.turn);
      el.hidden = S.players[id].out;
    });
  }

  function money(p, delta) {
    renderPlayers();
    if (!delta) return;
    const chip = document.querySelector(`.chip[data-id="${p.id}"]`);
    if (!chip) return;
    const f = document.createElement('div');
    f.className = 'float ' + (delta > 0 ? 'up' : 'down');
    f.textContent = (delta > 0 ? '+' : '-') + fmt(Math.abs(delta));
    const r = chip.getBoundingClientRect();
    f.style.left = r.left + r.width / 2 + 'px';
    f.style.top = r.top + 'px';
    document.body.appendChild(f);
    setTimeout(() => f.remove(), 1300);
  }

  function jackpot() {
    if (!S) return;
    const el = $('#pot b');
    el.textContent = fmt(S.jackpot);
    const pot = $('#pot');
    pot.classList.remove('pulse');
    void pot.offsetWidth;
    pot.classList.add('pulse');
    tileEls[B.JACKPOT].querySelector('.t-sub').textContent = S.jackpot ? fmt(S.jackpot).replace('N$', '') : 'JACKPOT';
  }

  function log() {
    if (!S) return;
    const last = S.log.slice(-3).reverse();
    $('#ticker').innerHTML = last.map((e, k) => {
      const p = S.players[e.pid];
      const dot = p ? `<i style="background:${p.color}"></i>` : '';
      return `<div class="tk${k === 0 ? ' new' : ''}">${dot}${esc(e.text)}</div>`;
    }).join('');
  }

  function roundLabel() {
    const r = S.maxRounds ? `Round ${Math.min(S.round, S.maxRounds)} / ${S.maxRounds}` : `Round ${S.round}`;
    const b = G().boom();
    $('#round-label').textContent = b > 1 ? `${r} · 📈 fees ×${b}` : r;
  }

  function turnStart(p) {
    roundLabel();
    renderPlayers();
    placeToken(p);
    const chip = document.querySelector(`.chip[data-id="${p.id}"]`);
    if (chip && chip.scrollIntoView) chip.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  /* ---------------- the action panel ---------------- */

  function prompt(pr, p, interactive) {
    if (pending) { const r = pending; pending = null; r(null); }
    const panel = $('#panel');
    const tile = pr.tile !== undefined ? TILES[pr.tile] : null;
    const stripe = tile && tile.d ? B.DISTRICTS[tile.d].color : (tile ? '#9aa0c8' : '');
    const who = p ? `<div class="pr-who" style="--pc:${p.color}">${p.token} ${esc(p.name)}${p.cpu ? ' · CPU' : ''}</div>` : '';
    const opts = (pr.options || []).map((o) => {
      const cls = ['opt', o.kind || '', !interactive ? 'cpu' : ''].join(' ');
      const dot = o.color ? `<i class="sw" style="background:${o.color}"></i>` : '';
      return `<button type="button" class="${cls}" data-id="${o.id}" ${o.disabled || !interactive ? 'disabled' : ''}>${dot}<span>${esc(o.label)}</span>${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</button>`;
    }).join('');
    panel.innerHTML = `<div class="pr${tile ? ' has-tile' : ''}" style="${stripe ? `--stripe:${stripe}` : ''}">
      <div class="pr-head"><span class="pr-icon">${pr.icon || ''}</span><div class="pr-titles">${who}<div class="pr-title">${esc(pr.title || '')}</div></div>
      ${tile ? `<button type="button" class="pr-info" data-tile="${pr.tile}" aria-label="Details">i</button>` : ''}</div>
      ${pr.text ? `<div class="pr-text">${esc(pr.text)}</div>` : ''}
      ${opts ? `<div class="pr-opts${pr.list ? ' list' : ''}">${opts}</div>` : ''}
      ${!interactive && p && p.cpu && opts ? '<div class="pr-think">thinking<span>.</span><span>.</span><span>.</span></div>' : ''}
    </div>`;
    const info = panel.querySelector('.pr-info');
    if (info) info.addEventListener('click', () => showTile(+info.dataset.tile));
    panel.classList.toggle('roll-ready', !!(pr.roll && interactive));
    if (!interactive) return Promise.resolve(null);
    return new Promise((resolve) => {
      pending = resolve;
      panel.querySelectorAll('.opt').forEach((b) => b.addEventListener('click', () => {
        if (pending !== resolve) return;
        pending = null;
        NP.sfx.tap();
        NP.host.haptic(8);
        panel.classList.remove('roll-ready');
        panel.querySelectorAll('.opt').forEach((x) => { x.disabled = true; });
        b.classList.add('chosen');
        resolve(b.dataset.id);
      }));
    });
  }

  function pressed(id) {
    const b = document.querySelector(`#panel .opt[data-id="${id}"]`);
    if (b) b.classList.add('chosen');
    const t = document.querySelector('#panel .pr-think');
    if (t) t.remove();
  }

  // Tapping the dice rolls too, when it's a human's turn to roll.
  function tapDice() {
    const b = document.querySelector('#panel.roll-ready .opt[data-id="roll"]');
    if (b) b.click();
  }

  function rollDice(d1, d2) {
    const a = $('#die1');
    const b = $('#die2');
    const dice = $('#dice');
    dice.classList.add('rolling');
    const iv = setInterval(() => {
      setDie(a, 1 + Math.floor(Math.random() * 6));
      setDie(b, 1 + Math.floor(Math.random() * 6));
    }, 70);
    return new Promise((res) => setTimeout(() => {
      clearInterval(iv);
      setDie(a, d1);
      setDie(b, d2);
      dice.classList.remove('rolling');
      dice.classList.toggle('doubles', d1 === d2);
      setTimeout(res, 260 * spd());
    }, 700 * spd()));
  }

  /* ---------------- center overlay: cards and the wheel ---------------- */

  function showOverlay(html) {
    const ov = $('#overlay');
    ov.innerHTML = html;
    ov.hidden = false;
    ov.classList.remove('in');
    void ov.offsetWidth;
    ov.classList.add('in');
    return ov;
  }

  function hideOverlay() {
    const ov = $('#overlay');
    ov.hidden = true;
    ov.innerHTML = '';
    if (overlayDone) { const d = overlayDone; overlayDone = null; d(); }
  }

  function showCard(card, deck, p) {
    const name = deck === 'lucky' ? 'Lucky Tap' : 'Mystery Box';
    const ov = showOverlay(`<div class="card ${deck}">
      <div class="card-deck">${deck === 'lucky' ? '💳' : '🎁'} ${name}</div>
      <div class="card-icon">${card.icon}</div>
      <div class="card-title">${esc(card.title)}</div>
      <div class="card-text">${esc(card.text)}</div>
      ${p.cpu ? `<div class="card-who">${p.token} ${esc(p.name)}</div>` : '<button type="button" class="opt primary card-ok">OK</button>'}
    </div>`);
    return new Promise((res) => {
      overlayDone = res;
      if (p.cpu) {
        setTimeout(() => { if (overlayDone === res) hideOverlay(); }, 2100 * spd());
      } else {
        ov.querySelector('.card-ok').addEventListener('click', () => { NP.sfx.tap(); hideOverlay(); });
      }
    });
  }

  function wheelSvg() {
    const n = B.WHEEL.length;
    const R = 100;
    let slices = '';
    B.WHEEL.forEach((w, k) => {
      const a0 = (k / n) * Math.PI * 2 - Math.PI / 2;
      const a1 = ((k + 1) / n) * Math.PI * 2 - Math.PI / 2;
      const am = (a0 + a1) / 2;
      const p = (a, r) => `${(Math.cos(a) * r).toFixed(2)},${(Math.sin(a) * r).toFixed(2)}`;
      slices += `<path d="M0,0 L${p(a0, R)} A${R},${R} 0 0 1 ${p(a1, R)} Z" fill="${w.color}" stroke="#14163a" stroke-width="3"/>`;
      const [x, y] = p(am, R * 0.64).split(',');
      slices += `<text x="${x}" y="${y}" font-size="30" text-anchor="middle" dominant-baseline="central">${w.icon}</text>`;
    });
    return `<svg viewBox="-106 -106 212 212">${slices}<circle r="20" fill="#14163a" stroke="#fff" stroke-width="3"/><text font-size="20" text-anchor="middle" dominant-baseline="central">🌀</text></svg>`;
  }

  function spinWheel(k) {
    const ov = showOverlay(`<div class="wheel-wrap"><div class="wheel-pointer"></div><div class="wheel">${wheelSvg()}</div><div class="wheel-label">Glitch Wheel</div></div>`);
    const wheel = ov.querySelector('.wheel');
    const n = B.WHEEL.length;
    const slice = 360 / n;
    const jitter = (Math.random() - 0.5) * slice * 0.6;
    const target = 360 * 5 + (360 - (k * slice + slice / 2)) + jitter;
    const dur = 2800 * Math.max(0.5, spd());
    wheel.style.transition = `transform ${dur}ms cubic-bezier(.12,.7,.15,1)`;
    requestAnimationFrame(() => requestAnimationFrame(() => { wheel.style.transform = `rotate(${target}deg)`; }));
    // Ticks that slow down with the wheel.
    let t = 0;
    let gap = 45;
    const tick = () => {
      if (t > dur - 200) return;
      NP.sfx.tick();
      t += gap;
      gap *= 1.09;
      setTimeout(tick, gap);
    };
    tick();
    return new Promise((res) => setTimeout(() => {
      ov.querySelector('.wheel-label').textContent = B.WHEEL[k].text;
      ov.classList.add('done');
      NP.host.haptic(30);
      res();
    }, dur + 150));
  }

  /* ---------------- picking a tile (Hyperloop) ---------------- */

  function pickTile(p, title, filter) {
    prompt({ icon: '🚄', title, text: 'Every tile on the board is a stop.', options: [{ id: 'cancel', label: 'Cancel' }] }, p, true)
      .then((id) => { if (id === 'cancel' && picking) finishPick(-1); });
    board.classList.add('picking');
    tileEls.forEach((el, i) => el.classList.toggle('pickable', filter(i)));
    return new Promise((resolve) => { picking = { filter, resolve }; });
  }

  function finishPick(i) {
    const pk = picking;
    picking = null;
    board.classList.remove('picking');
    tileEls.forEach((el) => el.classList.remove('pickable'));
    if (pending) { const r = pending; pending = null; r(null); }
    if (pk) pk.resolve(i);
  }

  function onTile(i) {
    if (picking) {
      if (picking.filter(i)) {
        NP.sfx.tap();
        finishPick(i);
      }
      return;
    }
    showTile(i);
  }

  /* ---------------- pop-ups ---------------- */

  const HELP = {
    payday: `Pass it: +${fmt(B.RULES.payday)}. Land right on it: +${fmt(B.RULES.paydayBonus)} more.`,
    lucky: 'Draw a Lucky Tap card. Mostly money, mostly good.',
    mystery: 'Draw a Mystery Box card: dashes, warps, swaps and tokens to keep.',
    frozen: `Land here and your card freezes. Next turn, pay ${fmt(B.RULES.unfreeze)} (or use a Defrost token) to roll, or skip the turn.`,
    jackpot: 'Land here to take everything in the pot. Bills, fines, fares and unfreezing fees all go in.',
    glitch: 'Spin the Glitch Wheel: cash, a free upgrade, a warp… or a freeze.',
  };

  function showTile(i) {
    const t = TILES[i];
    let body = '';
    const st = NP.game.state;
    if (t.type === 'biz') {
      const fees = B.feeTable(t);
      const o = st ? st.owner[i] : -1;
      const L = st ? st.level[i] : 0;
      const d = B.DISTRICTS[t.d];
      const names = ['Just bought', '★ Level 1', '★★ Level 2', '★★★ Star'];
      body += `<div class="kv"><span>Price</span><b>${fmt(t.price)}</b></div>
        <div class="kv"><span>Each upgrade</span><b>${fmt(B.upgradeCost(t))}</b></div>
        <table class="fees"><tr><th>Level</th><th>Fee</th><th>Whole district</th></tr>
        ${fees.map((f, k) => `<tr class="${o >= 0 && k === L ? 'now' : ''}"><td>${names[k]}</td><td>${fmt(f)}</td><td>${fmt(f * B.RULES.districtMultiplier)}</td></tr>`).join('')}
        </table>`;
      if (NP.game.boom() > 1) body += `<p class="note">📈 City boom: every fee is ×${NP.game.boom()} right now.</p>`;
      body += `<p class="note">${d.name}: ${B.districtTiles(t.d).map((j) => TILES[j].icon + ' ' + TILES[j].name).join(', ')}.</p>`;
      if (st && o >= 0) {
        const p = st.players[o];
        body += `<div class="owner" style="--pc:${p.color}">${p.token} Owned by <b>${esc(p.name)}</b> · fee now <b>${fmt(NP.game.fee(i))}</b></div>`;
        body += `<p class="note">${NP.game.canBuyOut(i) ? `Buyout price: ${fmt(NP.game.buyoutPrice(i))}.` : 'A Star: safe from buyouts.'}</p>`;
      } else {
        body += '<div class="owner">For sale</div>';
      }
    } else if (t.type === 'station') {
      body += `<div class="kv"><span>Price</span><b>${fmt(t.price)}</b></div>
        <p class="note">Fee: ${fmt(B.RULES.stationFee)} for each Hyperloop station the owner has. After landing here you can ride to any tile for ${fmt(B.RULES.rideFare)}, or for free if it's your station.</p>`;
      if (st && st.owner[i] >= 0) {
        const p = st.players[st.owner[i]];
        body += `<div class="owner" style="--pc:${p.color}">${p.token} Owned by <b>${esc(p.name)}</b> · fee now <b>${fmt(NP.game.fee(i))}</b></div>`;
      } else {
        body += '<div class="owner">For sale</div>';
      }
    } else if (t.type === 'bill') {
      body += `<p class="note">Pay ${fmt(t.amount)}. It goes into the Jackpot.</p>`;
    } else {
      body += `<p class="note">${HELP[t.type]}</p>`;
      if (t.type === 'jackpot' && st) body += `<div class="owner">In the pot now: <b>${fmt(st.jackpot)}</b></div>`;
    }
    const color = t.d ? B.DISTRICTS[t.d].color : '#9aa0c8';
    modal(`<div class="sheet-head" style="--stripe:${color}"><span class="big-icon">${t.icon}</span><div><h2>${esc(t.name)}</h2>
      ${t.d ? `<span class="pill" style="background:${color}">${B.DISTRICTS[t.d].name}</span>` : ''}</div></div>${body}
      <div class="sheet-actions"><button type="button" class="opt primary" data-close>Close</button></div>`);
  }

  function showPlayer(id) {
    const st = NP.game.state;
    if (!st) return;
    const p = st.players[id];
    const mine = NP.game.ownedBy(p);
    const rows = mine.map((i) => {
      const t = TILES[i];
      const c = t.d ? B.DISTRICTS[t.d].color : '#9aa0c8';
      return `<li><i class="sw" style="background:${c}"></i>${t.icon} ${t.name}<span>${st.level[i] ? '★'.repeat(st.level[i]) : ''} ${fmt(NP.game.fee(i))}</span></li>`;
    }).join('');
    const extras = [p.shield ? `🛡️ Fee Shield ×${p.shield}` : '', p.defrost ? `🔥 Defrost token ×${p.defrost}` : '', p.coupon ? `🏷️ Half-price coupon ×${p.coupon}` : '', p.frozen ? '❄️ Card frozen' : ''].filter(Boolean);
    modal(`<div class="sheet-head" style="--stripe:${p.color}"><span class="big-icon">${p.token}</span><div><h2>${esc(p.name)}</h2>
      <span class="pill" style="background:${p.color}">${p.out ? 'Bankrupt' : p.cpu ? 'Computer' : 'Human'}</span></div></div>
      <div class="kv"><span>Cash</span><b>${fmt(p.cash)}</b></div>
      <div class="kv"><span>Net worth</span><b>${fmt(NP.game.netWorth(p))}</b></div>
      ${extras.length ? `<p class="note">${extras.join(' · ')}</p>` : ''}
      <h3>Places (${mine.length})</h3>
      ${rows ? `<ul class="places">${rows}</ul>` : '<p class="note">None yet.</p>'}
      <div class="sheet-actions"><button type="button" class="opt primary" data-close>Close</button></div>`);
  }

  let modalClose = null;
  function modal(html, opts) {
    const m = $('#modal');
    m.querySelector('.sheet').innerHTML = html;
    m.hidden = false;
    m.classList.remove('in');
    void m.offsetWidth;
    m.classList.add('in');
    modalClose = (opts && opts.onClose) || null;
    m.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => closeModal()));
    NP.main && NP.main.syncBack();
    return m.querySelector('.sheet');
  }

  function closeModal() {
    const m = $('#modal');
    if (m.hidden) return false;
    m.hidden = true;
    const c = modalClose;
    modalClose = null;
    NP.main && NP.main.syncBack();
    if (c) c();
    return true;
  }

  const modalOpen = () => !$('#modal').hidden;

  function toast(msg) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2600);
  }

  function gameOver(rank) {
    const st = NP.game.state;
    const win = rank[0];
    const medals = ['🥇', '🥈', '🥉', '4️⃣'];
    const reason = st.players.filter((p) => !p.out).length <= 1 ? 'Last one standing!' : `Richest after ${st.maxRounds} rounds!`;
    hideOverlay();
    prompt({ icon: '🏆', title: `${win.name} wins!`, text: reason, options: [] }, win, false);
    renderPlayers();
    modal(`<div class="winner" style="--pc:${win.color}"><div class="crown">👑</div><div class="win-token">${win.token}</div>
      <h2>${esc(win.name)} wins!</h2><p>${reason}</p></div>
      <ol class="rank">${rank.map((p, k) => `<li style="--pc:${p.color}"><span>${medals[k] || ''}</span>${p.token} ${esc(p.name)}<b>${p.out ? 'bankrupt' : fmt(NP.game.netWorth(p))}</b></li>`).join('')}</ol>
      <p class="note">Net worth is cash plus what your places and upgrades cost.</p>
      <div class="sheet-actions"><button type="button" class="opt" id="go-title">Main menu</button><button type="button" class="opt primary" id="go-again">Play again</button></div>`,
    { onClose: () => {} });
    $('#go-again').addEventListener('click', () => { closeModal(); NP.main.playAgain(); });
    $('#go-title').addEventListener('click', () => { closeModal(); NP.main.toTitle(); });
  }

  /* ---------------- lifecycle ---------------- */

  function startBoard(state) {
    S = state;
    if (pending) { const r = pending; pending = null; r(null); }
    if (picking) finishPick(-1);
    hideOverlay();
    buildBoard();
    buildTokens();
    renderTiles();
    renderPlayers();
    jackpot();
    log();
    roundLabel();
    $('#panel').innerHTML = '';
  }

  function cancelAll() {
    if (pending) { const r = pending; pending = null; r(null); }
    if (picking) finishPick(-1);
    hideOverlay();
  }

  function relayout() {
    if (S && tokenEls.length) S.players.forEach(placeToken);
  }

  window.addEventListener('resize', relayout);
  document.addEventListener('DOMContentLoaded', () => {
    $('#dice').addEventListener('click', tapDice);
    $('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal') closeModal(); });
  });

  NP.ui = {
    startBoard, renderTiles, renderPlayers, renderAll() { renderTiles(); renderPlayers(); jackpot(); },
    moveToken, focusTile, money, jackpot, log, turnStart,
    prompt, pressed, rollDice, showCard, spinWheel, hideOverlay, pickTile,
    modal, closeModal, modalOpen, toast, gameOver, cancelAll, relayout, showTile, esc,
  };
})(window.NP = window.NP || {});
