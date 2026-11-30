/* Riftborn: The Last War — replays what the rules engine did, one step at a time:
   models march, guns fire, dice tumble in the tray, casualties fall. */
(function (RB) {
  'use strict';
  const U = RB.util;
  const E = RB.engine;
  const D = RB.data;

  const WEAPON_FX = {
    volt_rifle: { fx: 'bolt', color: '#7fe7ff', sound: 'volt' },
    volt_pistol: { fx: 'bolt', color: '#a7e2ff', sound: 'pistol', w: 0.12 },
    flame_projector: { fx: 'flame', sound: 'flame' },
    rift_lance: { fx: 'beam', color: '#c58bff', sound: 'lance', w: 0.45 },
    battle_cannon: { fx: 'shell', color: '#ffb347', sound: 'cannon', r: 2.2 },
    corrosive_bile: { fx: 'shell', color: '#b6f264', sound: 'bile', r: 1.1, arc: 4 },
    spore_gout: { fx: 'shell', color: '#9fdc6a', sound: 'spore', r: 1.6, arc: 2 },
  };

  function Player(board, ui) {
    this.board = board;
    this.ui = ui;
    this.fast = false;
    this.hurry = false;
    this.busy = false;
    this.hud = null;
  }

  Player.prototype.k = function () {
    return (this.fast ? 0.55 : 1) * (this.hurry ? 0.15 : 1);
  };

  Player.prototype.wait = function (ms) {
    return new Promise((res) => setTimeout(res, Math.max(0, ms * this.k())));
  };

  // Animate fn(k) for k from 0 to 1 over ms.
  Player.prototype.tween = function (ms, fn) {
    const dur = Math.max(1, ms * this.k());
    return new Promise((res) => {
      const t0 = performance.now();
      const step = (now) => {
        const k = Math.min(1, (now - t0) / dur);
        fn(k);
        if (k < 1) requestAnimationFrame(step);
        else res();
      };
      requestAnimationFrame(step);
    });
  };

  Player.prototype.run = async function (G, events) {
    this.busy = true;
    this.hurry = false;
    this.G = G;
    try {
      for (const ev of events) {
        const h = this['on_' + ev.t];
        if (h) await h.call(this, ev);
      }
    } finally {
      this.busy = false;
      this.hurry = false;
      this.board.syncAll();
    }
  };

  Player.prototype.centre = function (unitId) {
    const u = E.unitById(this.G, unitId);
    if (!u) return { x: 24, y: 24 };
    let x = 0, y = 0, n = 0;
    for (const m of u.models) {
      const d = this.board.disp[m.id];
      if (!d || d.alpha < 0.05) continue;
      x += d.x; y += d.y; n++;
    }
    if (!n) {
      for (const m of u.models) { x += m.x; y += m.y; n++; }
    }
    return { x: x / n, y: y / n };
  };

  // ---------------------------------------------------------------- handlers
  Player.prototype.on_move = async function (ev) {
    const b = this.board;
    const u = E.unitById(this.G, ev.unit);
    let far = 0;
    for (const p of ev.paths) far = Math.max(far, Math.hypot(p.tx - p.fx, p.ty - p.fy));
    if (far < 0.05) return;
    RB.audio.play(ev.kind === 'charge' ? 'charge' : u && u.side === 'swarm' ? 'skitter' : 'march');
    for (const p of ev.paths) {
      const d = b.disp[p.id];
      if (!d) continue;
      d.moving = true;
      if (Math.hypot(p.tx - p.fx, p.ty - p.fy) > 0.1) d.a = Math.atan2(p.ty - p.fy, p.tx - p.fx);
    }
    const dur = U.clamp(far * (ev.kind === 'charge' ? 45 : 70), 260, 900);
    let lastDust = 0;
    await this.tween(dur, (k) => {
      const e = U.easeInOut(k);
      for (const p of ev.paths) {
        const d = b.disp[p.id];
        if (!d) continue;
        d.x = U.lerp(p.fx, p.tx, e);
        d.y = U.lerp(p.fy, p.ty, e);
      }
      if (ev.kind === 'charge' && k - lastDust > 0.12) {
        lastDust = k;
        for (const p of ev.paths.slice(0, 6)) {
          const d = b.disp[p.id];
          if (d) b.addFx({ type: 'dust', x: d.x, y: d.y, dur: 0.6 });
        }
      }
    });
    for (const p of ev.paths) {
      const d = b.disp[p.id];
      if (!d) continue;
      d.x = p.tx; d.y = p.ty; d.moving = false;
    }
    await this.wait(120);
  };

  Player.prototype.on_shoot = async function (ev) {
    const b = this.board;
    const target = E.unitById(this.G, ev.target);
    const tms = target ? target.models.filter((m) => b.disp[m.id] && b.disp[m.id].alpha > 0.5) : [];
    if (!tms.length) return;
    const sounds = {};
    ev.shots.slice(0, 14).forEach((s, i) => {
      const d = b.disp[s.id];
      if (!d) return;
      const t = tms[(i * 7 + 3) % tms.length];
      const td = b.disp[t.id];
      d.a = Math.atan2(td.y - d.y, td.x - d.x);
      const W = WEAPON_FX[s.weapon] || WEAPON_FX.volt_rifle;
      sounds[W.sound] = true;
      const x0 = d.x + Math.cos(d.a) * d.r, y0 = d.y + Math.sin(d.a) * d.r;
      const jx = (Math.random() - 0.5) * td.r, jy = (Math.random() - 0.5) * td.r;
      const delay = i * 0.04;
      if (W.fx === 'bolt') {
        b.addFx({ type: 'bolt', x0, y0, x1: td.x + jx, y1: td.y + jy, color: W.color, w: W.w, dur: 0.35 });
        b.fx[b.fx.length - 1].t0 += delay;
      } else if (W.fx === 'beam') {
        b.addFx({ type: 'beam', x0, y0, x1: td.x, y1: td.y, color: W.color, w: W.w, dur: 0.5 });
        b.addFx({ type: 'boom', x: td.x, y: td.y, r: 0.9, color: W.color, dur: 0.45 });
      } else if (W.fx === 'flame') {
        b.addFx({ type: 'flame', x0, y0, x1: td.x + jx, y1: td.y + jy, dur: 0.7 });
      } else if (W.fx === 'shell') {
        b.addFx({ type: 'glob', x0, y0, x1: td.x + jx, y1: td.y + jy, color: W.color, arc: W.arc || 3, dur: 0.5 });
        const f = { type: 'boom', x: td.x + jx, y: td.y + jy, r: W.r, color: W.color, dur: 0.5 };
        b.addFx(f);
        f.t0 += 0.45 * this.k();
      }
    });
    for (const s in sounds) RB.audio.play(s);
    await this.wait(620);
  };

  Player.prototype.on_melee = async function (ev) {
    const b = this.board;
    const target = E.unitById(this.G, ev.target);
    const tms = target ? target.models.filter((m) => b.disp[m.id] && b.disp[m.id].alpha > 0.5) : [];
    const att = E.unitById(this.G, ev.unit);
    RB.audio.play(att && att.side === 'swarm' ? 'claws' : 'clash');
    const lunge = [];
    for (const id of ev.models) {
      const d = b.disp[id];
      if (!d || !tms.length) continue;
      let near = tms[0], nd = Infinity;
      for (const t of tms) {
        const td = b.disp[t.id];
        const dd = Math.hypot(td.x - d.x, td.y - d.y);
        if (dd < nd) { nd = dd; near = t; }
      }
      const td = b.disp[near.id];
      d.a = Math.atan2(td.y - d.y, td.x - d.x);
      lunge.push(d);
      if (lunge.length <= 8) b.addFx({ type: 'slash', x: td.x, y: td.y, a: d.a + Math.PI, color: att && att.side === 'swarm' ? '#d9ff9a' : '#ffffff', dur: 0.4 });
    }
    await this.tween(360, (k) => {
      const s = Math.sin(k * Math.PI) * 0.35;
      for (const d of lunge) { d.jx = Math.cos(d.a) * s; d.jy = Math.sin(d.a) * s; }
    });
    for (const d of lunge) { d.jx = 0; d.jy = 0; }
  };

  Player.prototype.on_roll = async function (ev) {
    RB.audio.play('dice');
    this.ui.tray(ev);
    const n = ev.dice ? ev.dice.length : 0;
    await this.wait(380);
    this.ui.traySettle();
    await this.wait(800 + Math.min(n, 24) * 25);
  };

  Player.prototype.on_initiative = async function (ev) {
    this.hud && this.hud({ round: ev.round });
    RB.audio.play('dice');
    this.ui.trayInitiative(ev);
    await this.wait(380);
    this.ui.traySettle();
    await this.wait(1300);
  };

  Player.prototype.on_damage = async function (ev) {
    const b = this.board;
    const d = b.disp[ev.model];
    if (!d) return;
    d.flash = b.t;
    d.w = ev.w != null ? ev.w : d.w;
    const T = D.units[d.type];
    if (ev.killed) {
      d.gone = true;
      b.addDecal(d.x, d.y, d.side, d.r);
      if (T.W >= 6) {
        b.addFx({ type: 'boom', x: d.x, y: d.y, r: d.r * 2.4, color: d.side === 'swarm' ? '#b6f264' : '#ffb347', dur: 0.8 });
        RB.audio.play('big');
      } else RB.audio.play('death');
      if (T.W > 1) b.addFx({ type: 'text', x: d.x, y: d.y - d.r, text: 'Slain', color: '#ff8a8a', dur: 1 });
      await this.wait(T.W >= 6 ? 500 : 90);
    } else {
      if (ev.amount) b.addFx({ type: 'text', x: d.x, y: d.y - d.r, text: '−' + ev.amount, color: '#ff8a8a', dur: 0.9 });
      RB.audio.play('hit');
      await this.wait(160);
    }
  };

  Player.prototype.on_flash = async function (ev) {
    const c = this.centre(ev.unit);
    const colors = { aim: '#9fd0ff', hold: '#d6cfe6', order: '#e8c26a', evolve: '#c9f58a', rift: '#d7a8ff' };
    this.board.addFx({ type: 'text', x: c.x, y: c.y - 1.2, text: ev.text, color: colors[ev.kind] || '#fff', dur: 1.1 });
    if (ev.kind === 'rift' || ev.kind === 'evolve') {
      this.board.addFx({ type: 'ring', x: c.x, y: c.y, r0: 0.5, r1: 3, color: '#b26bff', dur: 0.7 });
      RB.audio.play('rift');
    } else RB.audio.play('select');
    await this.wait(600);
  };

  Player.prototype.on_banner = async function (ev) {
    RB.audio.play('banner');
    this.ui.banner(ev.text, ev.small);
    await this.wait(1250);
    this.ui.banner(null);
  };

  Player.prototype.on_score = async function (ev) {
    const b = this.board;
    this.G.objectives.forEach((o, i) => {
      const owner = ev.owners[i];
      if (!owner) return;
      const col = RB.render.PAL[owner].rim;
      b.addFx({ type: 'ring', x: o.x, y: o.y, r0: 0.6, r1: 3, color: col, dur: 0.9 });
      if (ev.points && ev.points[i]) b.addFx({ type: 'text', x: o.x, y: o.y - 1.4, text: '+' + ev.points[i] + ' VP', color: col, dur: 1.4 });
    });
    RB.audio.play('score');
    this.hud && this.hud({ vp: ev.vp });
    await this.wait(1300);
  };

  Player.prototype.on_energy = async function (ev) {
    this.hud && this.hud({ re: ev.re });
    await this.wait(200);
  };

  Player.prototype.on_spawn = async function (ev) {
    const b = this.board;
    b.syncAll();
    RB.audio.play('skitter');
    b.addFx({ type: 'ring', x: ev.from.x, y: ev.from.y, r0: 1, r1: 5, color: '#b26bff', dur: 0.8 });
    const list = ev.models.map((m) => b.disp[m.id]).filter(Boolean);
    for (const d of list) { d.gone = false; d.alpha = 0; d.moving = true; }
    await this.tween(650, (k) => {
      ev.models.forEach((m, i) => {
        const d = list[i];
        if (!d) return;
        d.x = U.lerp(ev.from.x, m.x, U.easeOut(k));
        d.y = U.lerp(ev.from.y, m.y, U.easeOut(k));
        d.alpha = k;
      });
    });
    for (const d of list) { d.moving = false; d.alpha = 1; }
  };

  Player.prototype.on_destroyed = async function (ev) {
    const c = this.centre(ev.unit);
    const u = E.unitById(this.G, ev.unit);
    this.board.addFx({ type: 'text', x: c.x, y: c.y - 2, text: (u ? u.name : 'Unit') + ' destroyed', color: '#ffb3b3', dur: 1.6 });
    await this.wait(400);
  };

  RB.Player = Player;
})(window.RB = window.RB || {});
