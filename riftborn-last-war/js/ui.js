/* Riftborn: The Last War — the parts of the screen that aren't the table:
   score bar, unit cards, action buttons, the dice tray, banners and dialogs. */
(function (RB) {
  'use strict';
  const D = RB.data;
  const E = RB.engine;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function show(id) {
    for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id;
  }

  // A unit's miniature drawn on a small canvas.
  function icon(canvas, type, side, size) {
    const px = size || 26;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = canvas.height = Math.round(px * dpr);
    const g = canvas.getContext('2d');
    const P = RB.render.PAL[side];
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.translate(px / 2, px / 2);
    const r = px * 0.44;
    g.fillStyle = P.base;
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = P.rim;
    g.lineWidth = Math.max(1, px / 26);
    g.stroke();
    g.rotate(-Math.PI / 2);
    g.scale(r * 0.92, r * 0.92);
    RB.render.figure(g, type, P, 1);
  }

  // ---------------------------------------------------------------- HUD
  function hud(G, st) {
    const M = RB.missions.list[G.mission];
    $('hud-mission').textContent = M.name + ' · ' + M.place;
    $('hud-round').textContent = st.round;
    for (const side of E.SIDES) {
      $('vp-' + side).textContent = M.special === 'nest' ? '–' : st.vp[side];
      const re = $('re-' + side);
      let h = '';
      for (let i = 0; i < E.RE_MAX; i++) h += '<i class="' + (i < st.re[side] ? 'on' : '') + '"></i>';
      re.innerHTML = h;
      re.title = st.re[side] + ' Rift Energy';
      const box = re.parentElement;
      box.classList.toggle('turn', G.phase === 'activation' && G.turn === side);
    }
    if (M.special === 'nest') {
      const bm = G.units.find((u) => u.type === 'broodmother');
      const w = bm ? E.alive(bm).reduce((s, m) => s + m.w, 0) : 0;
      $('vp-swarm').textContent = '♥' + w;
      $('vp-swarm').parentElement.title = 'Brood-Mother wounds left';
      $('vp-dominion').textContent = '–';
    }
  }

  function prompt(html) {
    $('prompt').innerHTML = html;
  }

  // ---------------------------------------------------------------- roster
  function roster(G, side, selId, viewId, onPick) {
    const el = $('roster');
    if (!side) { el.innerHTML = ''; return; }
    const units = G.units.filter((u) => u.side === side && E.isAlive(u));
    el.innerHTML = units.map((u) => {
      const cls = ['chip'];
      if (u.activated && G.phase === 'activation') cls.push('done');
      if (u.id === viewId) cls.push('sel');
      if (u.id === G.current) cls.push('cur');
      return '<button type="button" class="' + cls.join(' ') + '" data-unit="' + u.id + '"><canvas data-type="' + u.type + '" data-side="' + u.side + '"></canvas>' +
        esc(u.name) + '<small>' + E.alive(u).length + '</small></button>';
    }).join('');
    for (const c of el.querySelectorAll('canvas')) icon(c, c.dataset.type, c.dataset.side, 26);
    for (const b of el.querySelectorAll('button')) b.onclick = () => onPick(b.dataset.unit);
    const sel = el.querySelector('.sel');
    if (sel && sel.scrollIntoView) sel.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  // ---------------------------------------------------------------- unit card
  function statBlock(T, u) {
    const M = u ? E.statM(u) : T.M, AR = u ? E.statAR(u) : T.AR;
    const cell = (k, v, up) => '<div><span>' + k + '</span><b' + (up ? ' class="up"' : '') + '>' + v + '</b></div>';
    return '<div class="stats">' + cell('Move', M + '"', M !== T.M) + cell('Aim', T.A + '+') + cell('Fight', T.F + '+') +
      cell('Armour', AR + '+', AR !== T.AR) + cell('Wounds', T.W) + cell('Nerve', T.N) + '</div>';
  }

  function weaponTable(T, u) {
    const rows = T.weapons.map((id) => {
      const w = D.weapons[id];
      const pw = w.pw + (u && u.evo === 'claws' && w.range === 0 ? 1 : 0);
      return '<tr><td>' + esc(w.name) + '</td><td>' + (w.range ? w.range + '"' : 'Melee') + '</td><td>' + w.at + '</td><td>' + pw + '</td><td>' + w.d +
        '</td><td class="tr">' + (w.traits.length ? w.traits.map(esc).join(', ') : '–') + '</td></tr>';
    });
    if (!T.weapons.some((id) => D.weapons[id].range === 0)) {
      const w = D.weapons.close_combat;
      rows.push('<tr><td>' + w.name + '</td><td>Melee</td><td>1</td><td>0</td><td>1</td><td class="tr">–</td></tr>');
    }
    return '<table class="wtab"><tr><th>Weapon</th><th>R</th><th>AT</th><th>PW</th><th>D</th><th>Traits</th></tr>' + rows.join('') + '</table>';
  }

  function card(G, u) {
    const el = $('card');
    if (!u) { el.innerHTML = ''; return; }
    const T = D.units[u.type];
    const n = E.alive(u).length;
    const badges = [];
    if (!E.isAlive(u)) badges.push('<span class="badge warn">Destroyed</span>');
    if (G.phase === 'activation' && u.activated) badges.push('<span class="badge">Activated</span>');
    if (G.current === u.id) badges.push('<span class="badge gold">Acting · ' + (2 - u.acts.length) + ' action' + (u.acts.length === 1 ? '' : 's') + ' left</span>');
    if (E.isAlive(u) && E.isEngaged(G, u)) badges.push('<span class="badge warn">Engaged</span>');
    if (u.aimed) badges.push('<span class="badge good">Aiming +1</span>');
    if (u.ordered) badges.push('<span class="badge gold">Ordered +1</span>');
    if (u.overcharge) badges.push('<span class="badge">Overcharged</span>');
    if (u.evo) badges.push('<span class="badge good">' + esc(D.evolutions[u.evo].name) + '</span>');
    const abil = (T.abilities || []).map((a) => '<div class="abil"><b>' + esc(D.abilities[a].name) + '.</b> ' + esc(D.abilities[a].text) + '</div>').join('');
    let wounds = '';
    if (T.W > 1) wounds = ' · ' + E.alive(u).map((m) => m.w).join('/') + ' W';
    el.innerHTML = '<div class="card-head"><h3 class="' + u.side + '">' + esc(u.name) + '</h3><span class="role">' + esc(T.role) + ' · ' + n + '/' + u.start + ' models' + wounds + '</span></div>' +
      (badges.length ? '<div class="badges">' + badges.join('') + '</div>' : '') +
      statBlock(T, u) + weaponTable(T, u) + abil;
  }

  // ---------------------------------------------------------------- actions
  // items: { label, sub, state: 'ok'|'no'|'on'|'go', cls, why, onClick }
  function actions(items, extra) {
    const el = $('actions');
    el.innerHTML = '';
    for (const it of items) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'act ' + (it.state === 'no' ? 'no ' : it.state === 'on' ? 'on ' : it.state === 'go' ? 'go ' : '') + (it.cls || '');
      b.innerHTML = esc(it.label) + (it.sub ? '<small>' + esc(it.sub) + '</small>' : '');
      b.onclick = () => {
        RB.audio.unlock();
        if (it.state === 'no') { toast(it.why || 'Not now'); return; }
        RB.audio.play('tap');
        it.onClick();
      };
      el.appendChild(b);
    }
    if (extra) el.appendChild(extra);
  }

  // A list of targets with the odds.
  function targetList(list) {
    const box = document.createElement('div');
    box.className = 'targets';
    for (const t of list) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'target ' + (t.friend ? 'friend ' : '') + (t.ok ? '' : 'no');
      b.innerHTML = '<b>' + esc(t.name) + '</b><span>' + esc(t.sub || '') + '</span>' + (t.big ? '<em>' + esc(t.big) + '</em>' : '');
      b.onclick = () => {
        if (!t.ok) { toast(t.why || 'Not a valid target'); return; }
        RB.audio.play('tap');
        t.onClick();
      };
      box.appendChild(b);
    }
    return box;
  }

  // ---------------------------------------------------------------- dice tray
  let settleDice = null;
  function dieEl(v, cls) {
    const d = document.createElement('span');
    d.className = 'die rolling ' + (cls || '');
    d.innerHTML = '<i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i>';
    d.classList.add('v' + (1 + Math.floor(Math.random() * 6)));
    d._v = v;
    return d;
  }

  function tray(ev) {
    $('tray').hidden = false;
    const title = $('tray-title');
    title.textContent = ev.title;
    title.className = ev.side || '';
    $('tray-sub').textContent = ev.sub || '';
    $('tray-result').textContent = '';
    const box = $('tray-dice');
    box.innerHTML = '';
    const dice = [];
    for (const d of ev.dice || []) {
      const el = dieEl(d.v, (d.save ? 'save ' : '') + (ev.side === 'swarm' ? 'sw' : ''));
      el._ok = d.ok; el._crit = d.crit;
      box.appendChild(el);
      dice.push(el);
    }
    settleDice = () => {
      for (const el of dice) {
        el.className = el.className.replace(/\bv\d\b/g, '').replace('rolling', '');
        el.classList.add('v' + el._v);
        el.classList.add(el._crit ? 'crit' : el._ok ? 'ok' : 'fail');
      }
      $('tray-result').textContent = ev.result || '';
    };
  }

  function trayInitiative(ev) {
    $('tray').hidden = false;
    $('tray-title').textContent = 'Initiative roll-off · Round ' + ev.round;
    $('tray-title').className = '';
    const ties = ev.rolls.length - 1;
    $('tray-sub').textContent = 'Both players roll a D6. The winner chooses who activates first.' + (ties ? ' (' + ties + ' tie' + (ties > 1 ? 's' : '') + ' re-rolled)' : '');
    $('tray-result').textContent = '';
    const last = ev.rolls[ev.rolls.length - 1];
    const box = $('tray-dice');
    box.innerHTML = '';
    const vs = document.createElement('div');
    vs.className = 'vs';
    const a = dieEl(last[0], 'big'), b = dieEl(last[1], 'big');
    a._ok = ev.winner === 'dominion'; b._ok = ev.winner === 'swarm';
    const col = (el, side) => {
      const c = document.createElement('div');
      c.className = side;
      c.appendChild(el);
      c.appendChild(document.createTextNode(D.factions[side].short));
      return c;
    };
    vs.appendChild(col(a, 'dominion'));
    vs.appendChild(col(b, 'swarm'));
    box.appendChild(vs);
    settleDice = () => {
      for (const el of [a, b]) {
        el.className = el.className.replace(/\bv\d\b/g, '').replace('rolling', '');
        el.classList.add('v' + el._v);
        el.classList.add(el._ok ? 'ok' : 'fail');
      }
      $('tray-result').textContent = D.factions[ev.winner].short + ' win';
    };
  }

  function traySettle() {
    if (settleDice) settleDice();
    settleDice = null;
  }
  function trayHide() {
    $('tray').hidden = true;
  }

  // ---------------------------------------------------------------- banner, modal, toast
  function banner(text, small) {
    const el = $('banner');
    if (!text) { el.hidden = true; return; }
    el.querySelector('b').textContent = text;
    el.querySelector('span').textContent = small || '';
    el.hidden = false;
    el.style.animation = 'none';
    void el.offsetWidth;
    el.style.animation = '';
  }

  function modal(html, wire) {
    $('sheet').innerHTML = html;
    $('modal').hidden = false;
    if (wire) {
      for (const b of $('sheet').querySelectorAll('[data-do]')) {
        b.onclick = () => {
          RB.audio.play('tap');
          wire(b.dataset.do, b);
        };
      }
    }
  }
  function closeModal() {
    $('modal').hidden = true;
    $('sheet').innerHTML = '';
  }

  let toastTimer = 0;
  function toast(text) {
    const el = $('toast');
    el.textContent = text;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2200);
  }

  // ---------------------------------------------------------------- setup, codex
  function missionList(sel, record, onPick) {
    const el = $('mission-list');
    el.innerHTML = RB.missions.order.map((id) => {
      const M = RB.missions.list[id];
      const r = record[id];
      const rec = r ? 'Your record: ' + r.w + ' won · ' + r.l + ' lost' + (r.d ? ' · ' + r.d + ' drawn' : '') : '';
      return '<button type="button" class="mission' + (id === sel ? ' on' : '') + '" data-m="' + id + '"><b>' + esc(M.name) + '</b><span class="tag">' + esc(M.tag) + '</span>' +
        '<span class="place">' + esc(M.place) + '</span><span class="brief">' + esc(M.brief) + '</span><span class="goal">' + esc(M.goal) + '</span>' +
        (rec ? '<span class="rec">' + esc(rec) + '</span>' : '') + '</button>';
    }).join('');
    for (const b of el.querySelectorAll('.mission')) b.onclick = () => onPick(b.dataset.m);
  }

  function unitCards() {
    const el = $('unit-cards');
    let h = '';
    for (const side of E.SIDES) {
      h += '<h3>' + esc(D.factions[side].name) + '</h3>';
      for (const id in D.units) {
        const T = D.units[id];
        if (T.faction !== side) continue;
        const abil = (T.abilities || []).map((a) => '<p><b>' + esc(D.abilities[a].name) + '.</b> ' + esc(D.abilities[a].text) + '</p>').join('');
        h += '<div class="ucard"><canvas data-type="' + id + '" data-side="' + side + '"></canvas><h4>' + esc(T.name) + '<small>' + esc(T.role) + ' · ' + T.count + (T.count > 1 ? ' models' : ' model') + '</small></h4>' +
          '<p>' + esc(T.blurb) + '</p>' + abil + statBlock(T) + '<div class="scroll wt">' + weaponTable(T) + '</div></div>';
      }
    }
    el.innerHTML = h;
    for (const c of el.querySelectorAll('canvas')) icon(c, c.dataset.type, c.dataset.side, 64);
    $('trait-list').innerHTML = Object.keys(D.traits).map((k) => '<dt>' + esc(k) + '</dt><dd>' + esc(D.traits[k]) + '</dd>').join('');
  }

  RB.ui = {
    $, esc, show, icon, hud, prompt, roster, card, actions, targetList,
    tray, trayInitiative, traySettle, trayHide, banner, modal, closeModal, toast,
    missionList, unitCards, statBlock, weaponTable,
  };
})(window.RB = window.RB || {});
