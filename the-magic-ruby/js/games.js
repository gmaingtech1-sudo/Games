/* The Magic Ruby — the mini-games. Each is a factory (E, opts, end) that
   returns { update, draw, down, move, up, cleanup }. Call end({ ok: true })
   on success, or end({ ok: false, hint }) to offer another try.

   The rule that runs through all of them is Professor Alaric's: you guide
   the Ruby's light, you don't force it. Holding builds power; fear makes the
   power wild; calm keeps it in your hands. */
(function (MR) {
  'use strict';

  const U = MR.util;
  const A = MR.art;
  const AU = MR.audio;
  const { TAU, clamp, lerp, rand, dist, glow, rgba, roundRect, ellipse } = U;

  const G = {};

  // E.fear is the story's running measure of how frightened Leo is (0..1).
  function fear(E) { return E.fear || 0; }

  function rubyOrigin(E, o) {
    if (o.from) return [o.from[0] * E.W, o.from[1] * E.H];
    const p = E.pos(o.holder || 'leo');
    if (p && p.ruby) return p.ruby;
    return [E.W / 2, E.H * 0.7];
  }

  function bigRuby(E, g, x, y, r, gl, fr) {
    A.drawRuby(g, x, y, r, { t: E.t, glow: gl, fear: fr });
  }

  // A tap is a short press that barely moved.
  function tapTracker() {
    let down = null;
    return {
      down(p) { down = { x: p.x, y: p.y, t: performance.now() }; },
      up(p) {
        if (!down) return false;
        const ok = Math.hypot(p.x - down.x, p.y - down.y) < 16 && performance.now() - down.t < 450;
        down = null;
        return ok;
      },
    };
  }

  /* ---------- Breathe: calm the Ruby ---------- */

  G.breathe = function (E, o, end) {
    const need = o.breaths || 3;
    let r = 0;
    let holding = false;
    let count = 0;
    let ready = true;
    let msgT = 0;
    E.prompt(o.prompt || 'Hold to breathe in. Let go to breathe out.');
    function say(t) { if (o.coach) E.bark(o.coach, t); else E.prompt(t); msgT = 2.4; }
    return {
      update(dt) {
        if (holding) {
          r += dt / (o.inTime || 2.6);
          if (r > 1.3) { holding = false; ready = false; say(o.tooLong || 'Too long. Let it out slowly.'); AU.play('fizzle'); }
        } else {
          r = Math.max(0, r - dt / (o.outTime || 2.2));
          if (r <= 0.02) ready = true;
        }
        if (msgT > 0) { msgT -= dt; if (msgT <= 0 && !o.coach) E.prompt(holding ? 'Breathe in…' : 'Breathe out…'); }
      },
      down() {
        if (!ready) { say('Breathe all the way out first.'); return; }
        holding = true;
        ready = false;
        AU.play('glow');
        if (!o.coach) E.prompt('Breathe in…');
      },
      up() {
        if (!holding) return;
        holding = false;
        if (r >= 0.82 && r <= 1.22) {
          count++;
          E.fear = Math.max(0, fear(E) - 1 / need);
          AU.play('chime');
          E.ring(E.W / 2, E.H * 0.4, '#ffd8c0', E.W * 0.42, 1.2, 3);
          if (count >= need) { setTimeout(() => end({ ok: true }), 900); return; }
          if (o.coach && o.lines && o.lines[count - 1]) E.bark(o.coach, o.lines[count - 1]);
          else if (!o.coach) E.prompt('Breathe out…');
        } else if (r < 0.82) {
          say(o.tooShort || 'Slower. Breathe all the way in, until the light reaches the ring.');
        }
      },
      draw(g) {
        const cx = E.W / 2;
        const cy = E.H * 0.4;
        const R = E.W * 0.3;
        g.fillStyle = 'rgba(5,4,12,0.35)';
        g.fillRect(0, 0, E.W, E.H);
        g.strokeStyle = 'rgba(255,230,200,0.45)';
        g.lineWidth = 2;
        g.setLineDash([4, 6]);
        g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.stroke();
        g.setLineDash([]);
        const rr = R * Math.max(0.12, r);
        glow(g, cx, cy, rr * 1.6, '#ff6a5a', 0.35 + r * 0.3);
        g.beginPath(); g.arc(cx, cy, rr, 0, TAU);
        g.fillStyle = rgba('#ffb8a0', 0.12 + r * 0.1);
        g.fill();
        g.strokeStyle = rgba('#ffe0d0', 0.7);
        g.lineWidth = 2;
        g.stroke();
        bigRuby(E, g, cx, cy, 16 + r * 6, 0.4 + r * 0.6, fear(E) * 0.8);
        for (let i = 0; i < need; i++) {
          const x = cx + (i - (need - 1) / 2) * 22;
          g.beginPath(); g.arc(x, cy + R + 30, 6, 0, TAU);
          g.fillStyle = i < count ? '#ffd36b' : 'rgba(255,255,255,0.18)';
          g.fill();
        }
      },
    };
  };

  /* ---------- Beam: hold to gather the light, let go to send it ---------- */

  function drawTarget(E, g, tg, t) {
    const x = tg.px;
    const y = tg.py;
    const r = tg.r * E.W;
    const k = tg.flash;
    switch (tg.kind) {
      case 'pencil': {
        const lift = tg.done ? Math.min(1, tg.doneT) : 0;
        A.drawPencil(g, x, y - lift * 50 + (tg.done ? Math.sin(t * 2) * 4 : 0), r * 1.6, tg.done ? Math.sin(t) * 0.3 : 0.08);
        if (tg.done) glow(g, x, y - lift * 50, r * 1.4, '#ff6a5a', 0.4);
        break;
      }
      case 'mist': {
        const a = tg.done ? Math.max(0, 1 - tg.doneT) : 1;
        for (let i = 0; i < 5; i++) glow(g, x + Math.sin(t * 2 + i * 2) * r * 0.5, y + Math.cos(t * 1.6 + i) * r * 0.35, r * 1.1, '#1a0a26', 0.7 * a);
        g.globalAlpha = a;
        for (let i = 0; i < 6; i++) {
          ellipse(g, x + Math.cos(i + t) * r * 0.5, y + Math.sin(i * 1.7 + t) * r * 0.3, r * 0.6, r * 0.42);
          g.fillStyle = 'rgba(14,6,22,0.55)';
          g.fill();
        }
        for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * r * 0.22, y - r * 0.1, 2.4, 0, TAU); g.fillStyle = '#c070ff'; g.fill(); }
        g.globalAlpha = 1;
        break;
      }
      case 'orb': {
        const a = tg.done ? 1 : 0.5;
        glow(g, x, y, r * 2.2, tg.done ? '#ffd36b' : '#8a7a9a', a);
        g.beginPath(); g.arc(x, y, r * 0.45, 0, TAU);
        g.fillStyle = tg.done ? '#fff2c0' : 'rgba(200,190,220,0.4)';
        g.fill();
        break;
      }
      case 'candle': {
        roundRect(g, x - r * 0.25, y - r * 0.2, r * 0.5, r * 1.2, 3);
        A.fillStroke(g, '#efe6d0', 1.2);
        if (tg.done) { glow(g, x, y - r * 0.4, r * 1.6, '#ffb050', 0.8); ellipse(g, x, y - r * 0.45, 3, 6); g.fillStyle = '#ffe080'; g.fill(); }
        break;
      }
      case 'symbol': {
        if (tg.done) glow(g, x, y, r * 2, tg.glow || '#ff6a5a', 0.7);
        A.drawSymbol(g, tg.key || 'ruby', x, y, r * 0.8, tg.done ? '#fff0e0' : rgba('#e8d6b0', 0.55), 2);
        break;
      }
      case 'stone': {
        const lift = tg.done ? Math.min(1, tg.doneT) * 40 : 0;
        ellipse(g, x, y - lift, r * 0.8, r * 0.55);
        A.fillStroke(g, '#8a8278', 1.3);
        if (tg.done) glow(g, x, y - lift, r * 1.5, '#ff6a5a', 0.4);
        break;
      }
      case 'none':
        break;
      default: {
        glow(g, x, y, r * 1.5, '#ffffff', 0.25);
        break;
      }
    }
    if (k > 0) glow(g, x, y, r * 2.5, '#ffffff', k);
    if (!tg.done && tg.label) E.text(tg.label, x, y + r + 14, 11, 'rgba(255,245,230,0.8)');
    if (!tg.done && tg.hp > 1) E.text('×' + tg.hp, x + r, y - r, 11, '#ffd36b');
  }

  G.beam = function (E, o, end) {
    const color = o.color || '#ff4a3a';
    const gentle = !!o.gentle;
    const band0 = o.band || (gentle ? [0.18, 0.4] : [0.58, 0.82]);
    const speed = o.speed || (gentle ? 0.32 : 0.5);
    const allowed = o.misses == null ? 4 : o.misses;
    const targets = (o.targets || []).map((t, i) => ({
      ...t, i, hp: t.hp || 1, done: false, doneT: 0, flash: 0, x0: t.x, y0: t.y, r: t.r || 0.08, px: 0, py: 0,
    }));
    if (o.fear != null) E.fear = o.fear;
    let charge = 0;
    let holding = false;
    let aim = null;
    let misses = 0;
    let time = 0;
    let finished = false;
    const startles = (o.startle || []).map((s) => ({ ...s, fired: false }));
    let nextBark = 0;
    E.prompt(o.prompt || (gentle ? 'Hold on the target. Let go while the light is still soft.' : 'Press and hold on the target. Let go in the gold band.'));

    function band() {
      const f = fear(E);
      const c = (band0[0] + band0[1]) / 2;
      const w = ((band0[1] - band0[0]) / 2) * (1 - 0.45 * f);
      return [c - w, c + w];
    }
    function miss(kind) {
      misses++;
      const b = o.barks || {};
      const who = o.coach || 'alaric';
      if (kind === 'fizzle') {
        AU.play('fizzle');
        const [rx, ry] = rubyOrigin(E, o);
        E.burst(rx, ry, '#ffb0a0', 8, 60, 0.4);
        if (E.t > nextBark) { E.bark(o.fizzleWho || who, b.fizzle || 'Too little. Let the light gather.'); nextBark = E.t + 2.4; }
      } else if (kind === 'burst') {
        AU.play('burst');
        const [rx, ry] = rubyOrigin(E, o);
        E.burst(rx, ry, color, 40, 260, 0.9);
        E.flash('#ff6a5a', 0.45);
        E.shake(9, 0.4);
        E.vibrate(80);
        E.fear = Math.min(1, fear(E) + 0.15);
        if (E.t > nextBark) { E.bark(o.burstWho || who, b.burst || 'Too much! Guide it. Don’t force it.'); nextBark = E.t + 2.4; }
      } else if (kind === 'wide') {
        AU.play('fizzle');
        if (E.t > nextBark) { E.bark(who, b.wide || 'Aim at it. Hold your finger on what you want to move.'); nextBark = E.t + 2.4; }
      }
      if (misses > allowed && !finished) {
        finished = true;
        setTimeout(() => end({ ok: false, hint: o.hint || 'Hold until the ring reaches the gold band, then let go. If your hands shake, wait a moment: the Ruby calms when you do.' }), 700);
      }
    }
    function fire() {
      const [rx, ry] = rubyOrigin(E, o);
      const tx = aim ? aim.x : E.W / 2;
      const ty = aim ? aim.y : E.H * 0.3;
      let hit = null;
      let bd = 1e9;
      for (const tg of targets) {
        if (tg.done) continue;
        const d = dist(tx, ty, tg.px, tg.py);
        if (d < tg.r * E.W + 30 && d < bd) { hit = tg; bd = d; }
      }
      const ex = hit ? hit.px : tx;
      const ey = hit ? hit.py : ty;
      if (gentle) E.orb(rx, ry, ex, ey, '#ffd8a0', 0.7, 14).catch(() => {});
      else E.beamFx(rx, ry, ex, ey, color, 0.6, 9);
      AU.play(gentle ? 'glow' : 'beam');
      if (!hit) { miss('wide'); return; }
      setTimeout(() => {
        if (finished) return;
        hit.hp--;
        hit.flash = 1;
        AU.play('sparkle');
        E.burst(hit.px, hit.py, gentle ? '#ffe8b0' : '#ffb0a0', 16, 120);
        if (hit.hp <= 0) {
          hit.done = true;
          if (o.onHit) o.onHit(hit);
          const b = o.barks || {};
          if (b.hit && targets.some((t) => !t.done)) E.bark(o.coach || 'alaric', b.hit);
        }
        const need = o.need || targets.length;
        if (targets.filter((t) => t.done).length >= need) {
          finished = true;
          setTimeout(() => end({ ok: true }), 900);
        }
      }, gentle ? 700 : 120);
    }
    return {
      update(dt) {
        time += dt;
        for (const s of startles) {
          if (!s.fired && time >= s.at) {
            s.fired = true;
            if (s.sfx !== null) AU.play(s.sfx || 'thunder');
            if (s.flash !== false) E.flash(s.flashColor || '#e8f0ff', 0.6);
            E.shake(6, 0.3);
            E.fear = Math.min(1, fear(E) + (s.fear || 0.4));
            if (s.who) E.bark(s.who, s.text);
            if (s.fn) s.fn();
          }
        }
        for (const tg of targets) {
          let x = tg.x0;
          let y = tg.y0;
          if (tg.move === 'drift') { x += Math.sin(time * 0.7 + tg.i * 2) * 0.12; y += Math.cos(time * 0.9 + tg.i) * 0.04; }
          if (tg.move === 'creep') { y += Math.min(0.2, time * 0.006); x += Math.sin(time * 0.5 + tg.i) * 0.05; }
          tg.px = x * E.W;
          tg.py = y * E.H;
          tg.flash = Math.max(0, tg.flash - dt * 2);
          if (tg.done) tg.doneT += dt;
        }
        const f = fear(E);
        if (holding) {
          const jitter = f > 0 ? Math.sin(time * 23) * f * 0.6 + rand(-0.5, 0.5) * f : 0;
          charge += dt * speed * (1 + f * 1.4) * (1 + jitter);
          const over = gentle ? Math.max(band0[1] + 0.12, 0.5) : 1;
          if (charge >= over) { holding = false; charge = 0; miss('burst'); }
          if (charge > 0.05 && Math.random() < dt * 6) AU.play('tick');
        } else {
          charge = Math.max(0, charge - dt * 2);
          E.fear = Math.max(o.minFear || 0, f - dt * (o.calmRate || 0.12));
        }
      },
      down(p) {
        if (finished) return;
        holding = true;
        charge = 0;
        aim = { x: p.x, y: p.y };
        AU.play('charge');
      },
      move(p) { if (holding) aim = { x: p.x, y: p.y }; },
      up(p) {
        if (!holding || finished) return;
        holding = false;
        aim = { x: p.x, y: p.y };
        const [lo, hi] = band();
        if (charge < lo) miss('fizzle');
        else if (charge <= hi) fire();
        else if (gentle) miss('burst');
        else fire();
        charge = 0;
      },
      draw(g) {
        for (const tg of targets) drawTarget(E, g, tg, E.t);
        const [rx, ry] = rubyOrigin(E, o);
        const R = Math.max(30, E.W * 0.09);
        const [lo, hi] = band();
        const f = fear(E);
        bigRuby(E, g, rx, ry, 8 + charge * 6, 0.3 + charge * 0.9, f);
        g.lineCap = 'round';
        g.lineWidth = 6;
        g.strokeStyle = 'rgba(10,8,16,0.55)';
        g.beginPath(); g.arc(rx, ry, R, 0, TAU); g.stroke();
        const a0 = -Math.PI / 2;
        g.strokeStyle = 'rgba(255,211,107,0.75)';
        g.beginPath(); g.arc(rx, ry, R, a0 + lo * TAU, a0 + hi * TAU); g.stroke();
        if (!gentle) {
          g.strokeStyle = 'rgba(255,70,70,0.4)';
          g.beginPath(); g.arc(rx, ry, R, a0 + 0.97 * TAU, a0 + TAU); g.stroke();
        }
        if (charge > 0) {
          const inBand = charge >= lo && charge <= hi;
          g.lineWidth = 3.5;
          g.strokeStyle = inBand ? '#fff2c0' : charge > hi ? '#ff7a5a' : '#ffb8a0';
          g.beginPath(); g.arc(rx, ry, R, a0, a0 + Math.min(1, charge) * TAU); g.stroke();
          if (inBand) glow(g, rx, ry, R * 1.4, '#ffd36b', 0.35);
        }
        if (holding && aim) {
          g.setLineDash([5, 7]);
          g.strokeStyle = 'rgba(255,220,200,0.45)';
          g.lineWidth = 1.5;
          g.beginPath(); g.moveTo(rx, ry); g.lineTo(aim.x, aim.y); g.stroke();
          g.setLineDash([]);
          g.beginPath(); g.arc(aim.x, aim.y, 14, 0, TAU); g.strokeStyle = 'rgba(255,230,210,0.7)'; g.stroke();
        }
        // Calm meter
        if (o.showFear !== false) E.drawMeter(1 - f, 16, E.hudY - 4, E.W * 0.3, 8, f > 0.5 ? '#ff8a6a' : '#9ad0ff', 'Calm');
        const left = allowed - misses;
        E.text(`Tries left: ${Math.max(0, left + 1)}`, E.W - 16, E.hudY, 11, 'rgba(255,245,230,0.7)', 'right');
      },
    };
  };

  /* ---------- Barrier: hold to shield against the darkness ---------- */

  G.barrier = function (E, o, end) {
    const color = o.color || '#ff5a4a';
    const need = o.blocks || 8;
    const maxHearts = o.hearts || 3;
    let hearts = maxHearts;
    let blocked = 0;
    let holding = false;
    let stamina = 1;
    let tired = false;
    let bolts = [];
    let nextAt = 1.2;
    let time = 0;
    let progress = 0;
    let finished = false;
    let shieldA = 0;
    let hurtT = 0;
    const iv = o.interval || [1.3, 2.3];
    E.prompt(o.prompt || 'Hold to raise the shield. Rest it between attacks.');
    function centre() {
      if (o.protectActor) { const p = E.pos(o.protectActor); if (p) return [p.x + (o.protectOff || 0) * E.W, p.y - p.s * 50]; }
      return [o.protect[0] * E.W, o.protect[1] * E.H];
    }
    function sourcePos(s) {
      if (typeof s === 'string') { const p = E.pos(s); if (p) return [p.x, p.y - p.s * 40]; }
      return [s[0] * E.W, s[1] * E.H];
    }
    function radius() { return (o.radius || 0.3) * E.W; }
    function shieldUp() { return holding && !tired; }
    function spawn() {
      const srcs = o.sources || [[0.5, 0.1]];
      const n = time > 10 && Math.random() < (o.double || 0.25) ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const s = srcs[Math.floor(Math.random() * srcs.length)];
        bolts.push({ s, phase: 'tele', t: -i * 0.35, x: 0, y: 0, tele: o.tele || 0.75 });
      }
      AU.play('dark');
      if (o.onAttack) o.onAttack();
    }
    function finish(ok) {
      if (finished) return;
      finished = true;
      setTimeout(() => end(ok ? { ok: true } : { ok: false, hint: o.hint || 'Raise the shield just before the darkness reaches you, and lower it in between so it can recover.' }), 800);
    }
    return {
      update(dt) {
        time += dt;
        hurtT = Math.max(0, hurtT - dt);
        if (holding && !tired) {
          stamina -= dt * (o.drain || 0.3);
          if (stamina <= 0) { stamina = 0; tired = true; AU.play('fizzle'); E.bark(o.coach || 'leo', o.tiredLine || 'I can’t hold it any longer!'); }
        } else {
          stamina = Math.min(1, stamina + dt * (o.regen || 0.45));
          if (tired && stamina > 0.4) tired = false;
        }
        shieldA += ((shieldUp() ? 1 : 0) - shieldA) * Math.min(1, dt * 12);
        if (!finished && time >= nextAt) { spawn(); nextAt = time + rand(iv[0], iv[1]) * (time > 12 ? 0.85 : 1); }
        const [cx, cy] = centre();
        const R = radius();
        for (const b of bolts) {
          b.t += dt;
          const [sx, sy] = sourcePos(b.s);
          if (b.phase === 'tele') {
            b.x = sx; b.y = sy;
            if (b.t >= b.tele) { b.phase = 'fly'; b.t = 0; b.sx = sx; b.sy = sy; AU.play('whoosh'); }
          } else if (b.phase === 'fly') {
            const len = Math.max(1, dist(b.sx, b.sy, cx, cy) - R);
            const k = (b.t * (o.speed || 1) * E.H * 0.7) / len;
            const ang = Math.atan2(cy - b.sy, cx - b.sx);
            b.x = b.sx + Math.cos(ang) * len * Math.min(1, k);
            b.y = b.sy + Math.sin(ang) * len * Math.min(1, k);
            if (k >= 1) {
              b.phase = 'gone';
              if (shieldUp()) {
                blocked++;
                AU.play('block');
                E.burst(b.x, b.y, color, 14, 140);
                E.ring(cx, cy, color, R * 1.08, 0.4, 3);
                if (o.onBlock) o.onBlock(blocked);
                if (!o.progress && blocked >= need) finish(true);
              } else {
                hearts--;
                hurtT = 0.5;
                AU.play('hit');
                E.flash('#ff2a2a', 0.35);
                E.shake(10, 0.35);
                E.vibrate(120);
                E.burst(b.x, b.y, '#7a2ad0', 18, 160);
                if (o.onHurt) o.onHurt(hearts);
                if (hearts <= 0) finish(false);
              }
            }
          }
        }
        bolts = bolts.filter((b) => b.phase !== 'gone');
        if (o.progress && !finished) {
          const rate = 1 / (o.progress.time || 15);
          progress = Math.min(1, progress + dt * rate * (hurtT > 0 ? 0 : 1));
          if (o.progress.onTick) o.progress.onTick(progress);
          if (progress >= 1) finish(true);
        }
      },
      down() { holding = true; if (!tired) AU.play('shield'); },
      up() { holding = false; },
      draw(g) {
        const [cx, cy] = centre();
        const R = radius();
        for (const b of bolts) {
          if (b.phase === 'tele') {
            const k = clamp(b.t / b.tele, 0, 1);
            if (k <= 0) continue;
            glow(g, b.x, b.y, 16 + k * 26, '#6a1aa0', 0.8);
            g.beginPath(); g.arc(b.x, b.y, 4 + k * 8, 0, TAU); g.fillStyle = '#0a0410'; g.fill();
            g.strokeStyle = rgba('#c070ff', k); g.lineWidth = 2;
            g.beginPath(); g.arc(b.x, b.y, 30 * (1 - k) + 10, 0, TAU); g.stroke();
          } else {
            glow(g, b.x, b.y, 30, '#7a2ad0', 0.9);
            if (o.style === 'claw') {
              g.save(); g.translate(b.x, b.y); g.rotate(Math.atan2(cy - b.y, cx - b.x));
              g.strokeStyle = '#d8b0ff'; g.lineWidth = 3;
              for (let i = -1; i <= 1; i++) { g.beginPath(); g.arc(-6, i * 7, 12, -0.9, 0.9); g.stroke(); }
              g.restore();
            } else {
              g.beginPath(); g.arc(b.x, b.y, 9, 0, TAU); g.fillStyle = '#12061c'; g.fill();
              g.strokeStyle = '#b070ff'; g.lineWidth = 2; g.stroke();
            }
          }
        }
        if (shieldA > 0.02) {
          g.save();
          g.globalAlpha = shieldA;
          glow(g, cx, cy, R * 1.5, color, 0.35);
          g.beginPath(); g.arc(cx, cy, R, 0, TAU);
          g.fillStyle = rgba(color, 0.12);
          g.fill();
          g.strokeStyle = rgba(U.shade(color, 0.4), 0.9);
          g.lineWidth = 3;
          g.stroke();
          g.lineWidth = 1;
          g.strokeStyle = rgba('#ffffff', 0.35);
          for (let i = 0; i < 6; i++) {
            const a = E.t * 0.8 + (i / 6) * TAU;
            g.beginPath(); g.arc(cx, cy, R * 0.9, a, a + 0.5); g.stroke();
          }
          g.restore();
        } else if (holding && tired) {
          g.strokeStyle = 'rgba(255,120,100,0.4)';
          g.setLineDash([3, 8]);
          g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.stroke();
          g.setLineDash([]);
        }
        // Stamina ring
        g.lineWidth = 5;
        g.lineCap = 'round';
        g.strokeStyle = 'rgba(10,8,16,0.5)';
        g.beginPath(); g.arc(cx, cy, R + 12, -Math.PI / 2, Math.PI * 1.5); g.stroke();
        g.strokeStyle = tired ? '#ff7a5a' : rgba(color, 0.9);
        g.beginPath(); g.arc(cx, cy, R + 12, -Math.PI / 2, -Math.PI / 2 + stamina * TAU); g.stroke();
        E.drawHearts(hearts, maxHearts, 24, E.hudY);
        if (o.progress) E.drawMeter(progress, E.W * 0.55, E.hudY - 4, E.W * 0.4, 9, o.progress.color || '#9ad0ff', o.progress.label);
        else E.text(`Blocked ${blocked}/${need}`, E.W - 16, E.hudY, 12, '#f6efe2', 'right');
      },
    };
  };

  /* ---------- Dodge: swipe out of the way ---------- */

  G.dodge = function (E, o, end) {
    const rounds = o.count || 4;
    const maxHearts = o.hearts || 2;
    let hearts = maxHearts;
    let done = 0;
    let cur = null;
    let wait = 1;
    let start = null;
    let finished = false;
    const DIRS = { left: [-1, 0, '←'], right: [1, 0, '→'], up: [0, -1, '↑'], down: [0, 1, '↓'] };
    E.prompt(o.prompt || 'Swipe the way the arrow points!');
    function next() {
      const list = o.dirs || ['left', 'right'];
      cur = { dir: list[Math.floor(Math.random() * list.length)], t: 0, win: o.window || 1.2 };
      if (o.sequence) cur.dir = o.sequence[done % o.sequence.length];
      if (o.onWarn) o.onWarn(cur.dir);
      AU.play('growl');
      if (o.shout && o.shout[cur.dir]) E.bark(o.shout[cur.dir][0], o.shout[cur.dir][1]);
    }
    function resolve(ok) {
      const d = cur.dir;
      cur = null;
      if (ok) {
        done++;
        AU.play('whoosh');
        if (o.onDodge) o.onDodge(d);
        if (done >= rounds) { finished = true; setTimeout(() => end({ ok: true }), 700); return; }
      } else {
        hearts--;
        AU.play('hit');
        E.flash('#ff2a2a', 0.35);
        E.shake(10, 0.35);
        E.vibrate(120);
        if (o.onHit) o.onHit(d);
        if (hearts <= 0) { finished = true; setTimeout(() => end({ ok: false, hint: o.hint || 'Swipe as soon as the arrow appears, in the direction it points.' }), 700); return; }
      }
      wait = rand(0.8, 1.5);
    }
    return {
      update(dt) {
        if (finished) return;
        if (cur) { cur.t += dt; if (cur.t > cur.win) resolve(false); }
        else { wait -= dt; if (wait <= 0) next(); }
      },
      down(p) { start = p; },
      up(p) {
        if (!start || !cur) { start = null; return; }
        const dx = p.x - start.x;
        const dy = p.y - start.y;
        start = null;
        if (Math.hypot(dx, dy) < 30) return;
        const [vx, vy] = DIRS[cur.dir];
        const along = (dx * vx + dy * vy) / Math.hypot(dx, dy);
        resolve(along > 0.6);
      },
      draw(g) {
        E.drawHearts(hearts, maxHearts, 24, E.hudY);
        E.text(`${done}/${rounds}`, E.W - 16, E.hudY, 12, '#f6efe2', 'right');
        if (!cur) return;
        const k = cur.t / cur.win;
        const cx = E.W / 2;
        const cy = E.H * 0.42;
        g.fillStyle = rgba('#3a0a10', 0.25 * k);
        g.fillRect(0, 0, E.W, E.H);
        glow(g, cx, cy, 70, '#ffffff', 0.25);
        g.beginPath(); g.arc(cx, cy, 44, 0, TAU);
        g.fillStyle = 'rgba(15,10,20,0.7)';
        g.fill();
        g.lineWidth = 5;
        g.strokeStyle = '#ffd36b';
        g.beginPath(); g.arc(cx, cy, 44, -Math.PI / 2, -Math.PI / 2 + (1 - k) * TAU); g.stroke();
        E.text(DIRS[cur.dir][2], cx, cy + 2, 40, '#fff2d0', 'center', 700);
      },
    };
  };

  /* ---------- Pick: choose the right symbol ---------- */

  G.pick = function (E, o, end) {
    const opts = o.options;
    let wrong = 0;
    let chosen = -1;
    let chosenT = 0;
    let shakeI = -1;
    let shakeT = 0;
    E.prompt(o.prompt || 'Tap the right symbol');
    function layout() {
      const n = opts.length;
      const cols = n <= 3 ? n : Math.ceil(n / 2);
      const rows = Math.ceil(n / cols);
      const cw = E.W / (cols + 0.4);
      const r = Math.min(cw * 0.38, E.W * 0.13);
      return opts.map((k, i) => {
        const row = Math.floor(i / cols);
        const col = i % cols;
        const inRow = Math.min(cols, n - row * cols);
        return { k, x: E.W / 2 + (col - (inRow - 1) / 2) * cw, y: E.H * (o.y || 0.4) + (row - (rows - 1) / 2) * r * 2.8, r };
      });
    }
    return {
      update(dt) { shakeT = Math.max(0, shakeT - dt); if (chosen >= 0) chosenT += dt; },
      down(p) {
        if (chosen >= 0) return;
        const L = layout();
        const hit = L.findIndex((b) => dist(p.x, p.y, b.x, b.y) < b.r * 1.2);
        if (hit < 0) return;
        if (L[hit].k === o.answer) {
          chosen = hit;
          AU.play('chime');
          E.burst(L[hit].x, L[hit].y, '#ffd36b', 24, 140);
          setTimeout(() => end({ ok: true }), 900);
        } else {
          wrong++;
          shakeI = hit;
          shakeT = 0.4;
          AU.play('fail');
          if (o.wrong) E.bark(o.wrongWho || 'leo', typeof o.wrong === 'function' ? o.wrong(L[hit].k) : o.wrong);
          if (wrong >= (o.tries || 3)) setTimeout(() => end({ ok: false, hint: o.hint || 'Look again at the symbol you saw before.' }), 600);
        }
      },
      draw(g) {
        g.fillStyle = 'rgba(5,4,12,0.55)';
        g.fillRect(0, 0, E.W, E.H);
        if (o.q) {
          const fs = Math.round(15 * (E.W / 380) + 2);
          g.font = `600 ${fs}px "Crimson Pro", Georgia, serif`;
          g.fillStyle = '#f6efe2';
          g.textAlign = 'center';
          g.textBaseline = 'top';
          E.wrap(o.q, E.W * 0.8).forEach((l, i) => g.fillText(l, E.W / 2, E.H * 0.17 + i * (fs + 4)));
        }
        layout().forEach((b, i) => {
          const sx = i === shakeI && shakeT > 0 ? Math.sin(shakeT * 60) * 6 : 0;
          const on = i === chosen;
          roundRect(g, b.x - b.r + sx, b.y - b.r, b.r * 2, b.r * 2, 14);
          g.fillStyle = on ? 'rgba(90,40,30,0.9)' : 'rgba(30,24,36,0.9)';
          g.fill();
          g.strokeStyle = on ? '#ffd36b' : 'rgba(232,214,176,0.6)';
          g.lineWidth = 2;
          g.stroke();
          if (on) glow(g, b.x, b.y, b.r * 2, '#ff6a5a', 0.5 + 0.3 * Math.sin(chosenT * 8));
          A.drawSymbol(g, b.k, b.x + sx, b.y, b.r * 0.62, on ? '#fff0d0' : '#e8d6b0', 2.2);
          if (o.labels && o.labels[i]) E.text(o.labels[i], b.x, b.y + b.r + 14, 11, 'rgba(255,245,230,0.8)');
        });
      },
    };
  };

  /* ---------- Hold: keep your finger still (or win a tug of war) ---------- */

  G.hold = function (E, o, end) {
    const contest = o.mode === 'contest';
    const need = o.time || 3;
    let prog = 0;
    let holding = false;
    let anchor = null;
    let finished = false;
    let time = 0;
    let warnT = 0;
    // For a contest the Ruby itself moves: (rx, ry) as fractions.
    let rx = o.target[0];
    let ry = o.target[1];
    let pull = 0;
    E.prompt(o.prompt || (contest ? 'Hold the Ruby and pull it back to you!' : 'Press and hold on it. Keep your finger still.'));
    return {
      update(dt) {
        time += dt;
        warnT = Math.max(0, warnT - dt);
        if (finished) return;
        if (contest) {
          const ex = o.enemy[0];
          const ey = o.enemy[1];
          const force = (o.pull || 0.16) * (1 + Math.sin(time * 1.7) * 0.5 + (time > 4 ? 0.4 : 0));
          const ang = Math.atan2(ey - ry, ex - rx);
          if (holding) {
            const p = E.pointer();
            if (p) {
              const fx = p.x / E.W;
              const fy = p.y / E.H;
              rx += (fx - rx) * Math.min(1, dt * 3.2);
              ry += (fy - ry) * Math.min(1, dt * 3.2);
            }
          }
          rx += Math.cos(ang) * force * dt * (holding ? 0.6 : 1.4);
          ry += Math.sin(ang) * force * dt * (holding ? 0.6 : 1.4);
          const home = o.home || o.target;
          const inSafe = dist(rx, ry * (E.H / E.W), home[0], home[1] * (E.H / E.W)) < (o.safe || 0.16);
          if (holding && inSafe) prog += dt / need;
          else prog = Math.max(0, prog - dt / (need * 3));
          pull = dist(rx, ry, ex, ey);
          if (pull < 0.06) {
            finished = true;
            AU.play('dark');
            setTimeout(() => end({ ok: false, hint: o.hint || 'Keep your finger on the Ruby and drag it back into the circle near Leo.' }), 600);
          }
        } else if (holding) {
          prog += dt / need;
          if (o.onTick) o.onTick(prog);
        } else {
          prog = Math.max(0, prog - dt / (need * 1.5));
        }
        if (prog >= 1 && !finished) {
          finished = true;
          AU.play('glow');
          E.prompt(null);
          setTimeout(() => end({ ok: true }), contest ? 400 : 200);
        }
      },
      down(p) {
        const tx = rx * E.W;
        const ty = ry * E.H;
        if (dist(p.x, p.y, tx, ty) > (o.r || 0.12) * E.W + 30) { warnT = 1; return; }
        holding = true;
        anchor = { x: p.x, y: p.y };
        AU.play('glow');
      },
      move(p) {
        if (!holding || contest) return;
        if (dist(p.x, p.y, anchor.x, anchor.y) > (o.slack || 18)) {
          holding = false;
          prog *= 0.4;
          AU.play('fizzle');
          if (o.moved) E.bark(o.coach || 'leo', o.moved);
        }
      },
      up() {
        if (!holding) return;
        holding = false;
        if (!contest && prog < 1 && o.early) E.bark(o.coach || 'leo', o.early);
      },
      draw(g) {
        const tx = rx * E.W;
        const ty = ry * E.H;
        const R = (o.r || 0.12) * E.W;
        if (contest) {
          const home = o.home || o.target;
          g.strokeStyle = 'rgba(255,220,200,0.5)';
          g.setLineDash([4, 6]);
          g.lineWidth = 2;
          g.beginPath(); g.arc(home[0] * E.W, home[1] * E.H, (o.safe || 0.16) * E.W, 0, TAU); g.stroke();
          g.setLineDash([]);
          const ex = o.enemy[0] * E.W;
          const ey = o.enemy[1] * E.H;
          g.strokeStyle = 'rgba(120,40,200,0.6)';
          g.lineWidth = 3 + Math.sin(time * 9) * 1.5;
          g.beginPath();
          for (let i = 0; i <= 12; i++) {
            const k = i / 12;
            g.lineTo(lerp(ex, tx, k) + Math.sin(time * 6 + k * 9) * 8, lerp(ey, ty, k) + Math.cos(time * 5 + k * 7) * 6);
          }
          g.stroke();
          glow(g, ex, ey, 40, '#7a2ad0', 0.7);
          bigRuby(E, g, tx, ty, 14, holding ? 1 : 0.5, holding ? 0.2 : 0.7);
        } else if (o.drawTarget !== false) {
          glow(g, tx, ty, R * 1.2, o.glowColor || '#ff6a5a', 0.3 + prog * 0.6);
        }
        g.lineWidth = 5;
        g.lineCap = 'round';
        g.strokeStyle = 'rgba(10,8,16,0.55)';
        const rr = contest ? 30 : R;
        g.beginPath(); g.arc(tx, ty, rr, 0, TAU); g.stroke();
        g.strokeStyle = '#ffd36b';
        g.beginPath(); g.arc(tx, ty, rr, -Math.PI / 2, -Math.PI / 2 + prog * TAU); g.stroke();
        if (!holding && !finished && !contest) {
          const p = 0.5 + 0.5 * Math.sin(time * 4);
          g.strokeStyle = rgba('#ffffff', 0.3 + p * 0.4);
          g.lineWidth = 2;
          g.beginPath(); g.arc(tx, ty, rr + 8 + p * 6, 0, TAU); g.stroke();
        }
        if (warnT > 0) E.text(o.aimText || 'Press on the glow', tx, ty - rr - 18, 12, '#fff2d0');
      },
    };
  };

  /* ---------- Reveal: rub away the dust to read ---------- */

  G.reveal = function (E, o, end) {
    const cols = 14;
    const rows = 18;
    const cells = new Uint8Array(cols * rows);
    let cleared = 0;
    let done = false;
    let doneT = 0;
    let drag = false;
    let lastSfx = 0;
    E.prompt(o.prompt || 'Rub to brush away the dust');
    function rect() {
      const w = E.W * 0.86;
      const h = Math.min(E.H * 0.6, w * 1.3);
      return { x: (E.W - w) / 2, y: E.H * 0.13, w, h };
    }
    function rub(p) {
      const R = rect();
      const cw = R.w / cols;
      const ch = R.h / rows;
      const rad = Math.max(cw, ch) * 1.6;
      let n = 0;
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const idx = j * cols + i;
          if (cells[idx]) continue;
          const cx = R.x + (i + 0.5) * cw;
          const cy = R.y + (j + 0.5) * ch;
          if (Math.hypot(cx - p.x, cy - p.y) < rad) { cells[idx] = 1; cleared++; n++; }
        }
      }
      if (n && E.t - lastSfx > 0.12) { AU.play('page'); lastSfx = E.t; }
      if (!done && cleared / cells.length >= (o.need || 0.72)) {
        done = true;
        cells.fill(1);
        AU.play('glow');
        E.prompt(null);
        setTimeout(() => end({ ok: true }), o.hold || 2200);
      }
    }
    return {
      update(dt) { if (done) doneT += dt; },
      down(p) { drag = true; rub(p); },
      move(p) { if (drag) rub(p); },
      up() { drag = false; },
      draw(g) {
        const R = rect();
        g.fillStyle = 'rgba(5,4,12,0.55)';
        g.fillRect(0, 0, E.W, E.H);
        if (done) glow(g, R.x + R.w / 2, R.y + R.h / 2, R.w, '#ffd36b', Math.min(0.5, doneT));
        roundRect(g, R.x, R.y, R.w, R.h, 10);
        g.fillStyle = U.linGrad(g, 0, R.y, 0, R.y + R.h, [0, '#efe0b8', 1, '#d8c294']);
        g.fill();
        g.strokeStyle = '#8a6a3a';
        g.lineWidth = 3;
        g.stroke();
        const fs = Math.round((o.size || 14) * (E.W / 380) + 2);
        let y = R.y + 22;
        if (o.title) {
          E.text(o.title, R.x + R.w / 2, y + 4, (o.size || 14) + 3, '#5a3a1a', 'center', 700);
          y += fs + 16;
        }
        g.font = `italic 500 ${fs}px "Crimson Pro", Georgia, serif`;
        g.fillStyle = '#3a2410';
        g.textAlign = 'center';
        g.textBaseline = 'top';
        for (const para of o.lines) {
          if (para === '') { y += fs * 0.6; continue; }
          for (const l of E.wrap(para, R.w - 36)) { g.fillText(l, R.x + R.w / 2, y); y += fs + 4; }
        }
        if (o.big) A.drawSymbol(g, o.big, R.x + R.w / 2, y + R.w * 0.2, R.w * 0.16, '#3a2410', 2.6);
        if (o.scribble) {
          // Lines of a writing nobody in Ashbourne can read
          const rs2 = U.seeded(31);
          g.strokeStyle = 'rgba(58,36,16,0.7)';
          g.lineWidth = 1.4;
          for (let j = 0; j < o.scribble; j++) {
            const ly = y + R.w * 0.44 + j * (fs + 6);
            if (ly > R.y + R.h - 20) break;
            g.beginPath();
            for (let xx = R.x + 24; xx < R.x + R.w - 24; xx += 3) g.lineTo(xx, ly + Math.sin(xx * 0.4 + rs2() * 6) * 2.4 + (rs2() < 0.08 ? -4 : 0));
            g.stroke();
          }
        }
        if (o.symbols) {
          const sy = R.y + R.h - 34;
          A.ARTEFACTS.forEach((k, i) => A.drawSymbol(g, k, R.x + R.w / 2 + (i - 2.5) * 30, sy, 9, '#6a4a2a', 1.6));
        }
        const cw = R.w / cols;
        const ch = R.h / rows;
        const rs = U.seeded(7);
        for (let j = 0; j < rows; j++) {
          for (let i = 0; i < cols; i++) {
            const v = rs();
            if (cells[j * cols + i]) continue;
            g.fillStyle = `rgba(${70 + v * 30},${60 + v * 20},${50 + v * 20},0.96)`;
            g.fillRect(R.x + i * cw - 0.5, R.y + j * ch - 0.5, cw + 1, ch + 1);
          }
        }
        if (!done) E.drawMeter(cleared / cells.length / (o.need || 0.72), R.x, R.y + R.h + 22, R.w, 7, '#ffd36b');
      },
    };
  };

  /* ---------- Spot: catch something that appears for a moment ---------- */

  G.spot = function (E, o, end) {
    const need = o.count || 3;
    const spots = o.spots;
    let cur = null;
    let wait = 1.2;
    let got = 0;
    let missed = 0;
    let finished = false;
    let lastI = -1;
    E.prompt(o.prompt || 'Tap it before it disappears!');
    return {
      update(dt) {
        if (finished) return;
        if (cur) {
          cur.t += dt;
          if (cur.t > (o.show || 1.4)) {
            cur = null;
            missed++;
            AU.play('fizzle');
            if (missed > (o.misses || 3)) { finished = true; setTimeout(() => end({ ok: false, hint: o.hint || 'Watch all the places at once and tap the moment it appears.' }), 400); }
            wait = rand(0.6, 1.4);
          }
        } else {
          wait -= dt;
          if (wait <= 0) {
            let i;
            do { i = Math.floor(Math.random() * spots.length); } while (spots.length > 1 && i === lastI);
            lastI = i;
            cur = { i, t: 0 };
            if (o.sfx) AU.play(o.sfx);
          }
        }
      },
      down(p) {
        if (!cur || finished) return;
        const [x, y] = spots[cur.i];
        if (dist(p.x, p.y, x * E.W, y * E.H) < (o.r || 0.08) * E.W + 26) {
          got++;
          AU.play('chime');
          E.burst(x * E.W, y * E.H, o.color || '#9ad0ff', 18, 140);
          cur = null;
          wait = rand(0.7, 1.5);
          if (got >= need) { finished = true; setTimeout(() => end({ ok: true }), 600); }
        }
      },
      draw(g) {
        E.text(`${got}/${need}`, E.W - 16, E.hudY, 12, '#f6efe2', 'right');
        if (!cur) return;
        const [fx, fy] = spots[cur.i];
        const x = fx * E.W;
        const y = fy * E.H;
        const k = Math.min(1, cur.t * 5, ((o.show || 1.4) - cur.t) * 5);
        g.save();
        g.globalAlpha = k;
        if (o.kind === 'chain') {
          glow(g, x, y, 40, '#7a2ad0', 0.8);
          g.save(); g.translate(x, y); g.rotate(-0.5);
          for (let i = -2; i <= 2; i++) {
            ellipse(g, i * 11, 0, 7, 4);
            g.strokeStyle = '#1a0a26'; g.lineWidth = 4; g.stroke();
            g.strokeStyle = '#b07aff'; g.lineWidth = 2; g.stroke();
          }
          g.restore();
        } else if (o.kind === 'book') {
          // A book sliding off the edge of the desk, tipping as it goes
          g.save(); g.translate(x, y + cur.t * 10); g.rotate(Math.min(0.5, cur.t * 0.5));
          glow(g, 0, 0, 34, '#ff6a5a', 0.35);
          A.drawBook(g, -15, -4, 30, 8, '#3a6a9a');
          g.restore();
        } else if (o.kind === 'figure') {
          // A dark figure, partly hidden, watching through the glass
          glow(g, x, y, 34, '#0a0a14', 0.8);
          roundRect(g, x - 11, y - 4, 22, 30, 7);
          g.fillStyle = '#16161c'; g.fill();
          g.beginPath(); g.arc(x, y - 10, 7, 0, TAU); g.fillStyle = '#d8d4d0'; g.fill();
          g.fillStyle = '#1d1a22'; g.fillRect(x - 11, y - 18, 22, 4); g.fillRect(x - 7, y - 24, 14, 7);
          for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * 2.6, y - 10, 1.1, 0, TAU); g.fillStyle = '#5a8aa6'; g.fill(); }
        } else if (o.kind === 'crystal') {
          glow(g, x, y, 40, '#ff3a3a', 0.8);
          g.beginPath(); g.moveTo(x, y - 14); g.lineTo(x + 8, y); g.lineTo(x, y + 14); g.lineTo(x - 8, y); g.closePath();
          g.fillStyle = '#2a0a12'; g.fill();
          g.strokeStyle = '#ff6a6a'; g.lineWidth = 1.5; g.stroke();
        } else {
          glow(g, x, y, 36, o.color || '#9fc3d6', 0.5);
          for (const s of [-1, 1]) {
            ellipse(g, x + s * 7, y, 4.5, 2.6);
            g.fillStyle = '#e8f6ff';
            g.fill();
            g.beginPath(); g.arc(x + s * 7, y, 1.6, 0, TAU); g.fillStyle = '#1a2a3a'; g.fill();
          }
        }
        g.restore();
      },
    };
  };

  /* ---------- Search: feel for the book the Ruby is drawn to ---------- */

  G.search = function (E, o, end) {
    const rows = o.rows || 5;
    const perRow = o.perRow || 11;
    const rs = U.seeded(o.seed || 12);
    const books = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < perRow; i++) books.push({ i, j, c: U.pick(['#7a2a2a', '#2a4a7a', '#2a6a4a', '#7a5a2a', '#4a2a6a', '#6a3a2a', '#2a5a6a', '#8a7a5a']), h: 0.72 + rs() * 0.25 });
    const target = books[o.index != null ? o.index : Math.floor(rows / 2) * perRow + 3 + Math.floor(rs() * 5)];
    target.c = '#5a1a20';
    let finger = null;
    let wrong = 0;
    let found = false;
    let beatT = 0;
    let warm = 0;
    const tap = tapTracker();
    E.prompt(o.prompt || 'Slide your finger along the shelves. The Ruby grows warm near the right book.');
    function rect() { return { x: E.W * 0.06, y: E.H * 0.16, w: E.W * 0.88, h: E.H * 0.5 }; }
    function bookRect(b) {
      const R = rect();
      const rh = R.h / rows;
      const bw = R.w / perRow;
      const h = rh * 0.86 * b.h;
      return { x: R.x + b.i * bw + 2, y: R.y + b.j * rh + rh - 6 - h, w: bw - 4, h };
    }
    function at(p) {
      for (const b of books) { const r = bookRect(b); if (p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h + 6) return b; }
      return null;
    }
    return {
      update(dt) {
        if (finger) {
          const r = bookRect(target);
          const d = dist(finger.x, finger.y, r.x + r.w / 2, r.y + r.h / 2) / E.W;
          warm += (clamp(1 - d / 0.6, 0, 1) - warm) * Math.min(1, dt * 6);
        } else warm = Math.max(0, warm - dt * 0.3);
        beatT -= dt;
        if (warm > 0.15 && beatT <= 0 && !found) { AU.play('heart'); beatT = lerp(1.2, 0.25, warm); }
      },
      down(p) { finger = p; tap.down(p); },
      move(p) { finger = p; },
      up(p) {
        finger = null;
        if (found || !tap.up(p)) return;
        const b = at(p);
        if (!b) return;
        if (b === target) {
          found = true;
          AU.play('chime');
          const r = bookRect(b);
          E.burst(r.x + r.w / 2, r.y + r.h / 2, '#ff6a5a', 26, 140);
          setTimeout(() => end({ ok: true }), 1100);
        } else {
          wrong++;
          AU.play('page');
          E.bark(o.coach || 'leo', U.pick(o.wrongLines || ['Not this one…', 'No. The Ruby is cold here.', 'Hmm. Somewhere else.']));
        }
      },
      draw(g) {
        const R = rect();
        g.fillStyle = 'rgba(5,4,12,0.5)';
        g.fillRect(0, 0, E.W, E.H);
        roundRect(g, R.x - 8, R.y - 8, R.w + 16, R.h + 16, 6);
        g.fillStyle = '#3a2416';
        g.fill();
        const rh = R.h / rows;
        for (let j = 0; j < rows; j++) { g.fillStyle = '#5a3a24'; g.fillRect(R.x - 8, R.y + j * rh + rh - 6, R.w + 16, 7); }
        for (const b of books) {
          const r = bookRect(b);
          const lift = found && b === target ? -10 : 0;
          roundRect(g, r.x, r.y + lift, r.w, r.h, 2);
          g.fillStyle = b.c;
          g.fill();
          g.strokeStyle = 'rgba(0,0,0,0.35)';
          g.lineWidth = 1;
          g.stroke();
          g.fillStyle = 'rgba(255,230,180,0.25)';
          g.fillRect(r.x + 2, r.y + lift + r.h * 0.18, r.w - 4, 2);
          g.fillRect(r.x + 2, r.y + lift + r.h * 0.78, r.w - 4, 2);
          if (b === target) {
            const near = finger ? clamp(1 - dist(finger.x, finger.y, r.x + r.w / 2, r.y + r.h / 2) / (E.W * 0.18), 0, 1) : 0;
            A.drawSymbol(g, 'ruby', r.x + r.w / 2, r.y + lift + r.h * 0.5, r.w * 0.32, rgba('#d9b45a', 0.25 + near * 0.75), 1.2);
            if (found) glow(g, r.x + r.w / 2, r.y + lift + r.h / 2, 50, '#ff4a3a', 0.6);
          }
        }
        // The Ruby in the corner, warming up
        const rx = E.W / 2;
        const ry = R.y + R.h + E.H * 0.09;
        glow(g, rx, ry, 30 + warm * 50, warm > 0.7 ? '#ffb050' : '#ff3a3a', 0.25 + warm * 0.7);
        bigRuby(E, g, rx, ry, 12 + warm * 4, 0.2 + warm, 0);
        E.text(warm > 0.75 ? 'Hot!' : warm > 0.45 ? 'Warmer…' : warm > 0.2 ? 'A little warm' : 'Cold', rx, ry + 34, 12, '#f6efe2');
        if (finger) {
          g.beginPath(); g.arc(finger.x, finger.y, 18, 0, TAU);
          g.strokeStyle = 'rgba(255,230,210,0.5)';
          g.lineWidth = 2;
          g.stroke();
        }
      },
    };
  };

  /* ---------- Seek: find the guardians' symbols in the dark ---------- */

  G.seek = function (E, o, end) {
    const order = o.symbols;
    const decoys = o.decoys || [];
    const all = [...order.map((s, i) => ({ ...s, order: i })), ...decoys.map((s) => ({ ...s, order: -1 }))];
    const hazards = (o.hazards || []).map((h) => ({ ...h, cool: 0 }));
    let idx = 0;
    let light = { x: E.W / 2, y: E.H * 0.6 };
    let lr = (o.light || 0.2) * E.W;
    let dim = 0;
    let sinceFound = 0;
    let finished = false;
    let fox = null;
    let mask = U.canvas(E.W, E.H);
    let holding = false;
    const tap = tapTracker();
    E.prompt(o.prompt || 'Drag the Ruby’s light. Tap the symbols in the right order.');
    return {
      resize() { mask = U.canvas(E.W, E.H); lr = (o.light || 0.2) * E.W; },
      update(dt) {
        if (finished) return;
        sinceFound += dt;
        dim = Math.max(0, dim - dt * 0.3);
        for (const h of hazards) {
          h.cool = Math.max(0, h.cool - dt);
          if (h.cool <= 0 && dist(light.x, light.y, h.x * E.W, h.y * E.H) < E.W * 0.07) {
            h.cool = 5;
            dim = 0.6;
            AU.play('hiss');
            E.burst(h.x * E.W, h.y * E.H, '#b07aff', 20, 80, 1.4);
            E.fear = Math.min(1, fear(E) + 0.15);
            if (o.hazardLine) E.bark(o.hazardLine[0], o.hazardLine[1]);
          }
        }
        if (o.fox && sinceFound > (o.foxAfter || 10) && !fox && idx < order.length) {
          const s = order[idx];
          fox = { x: s.x + (s.x > 0.5 ? -0.1 : 0.1), y: s.y + 0.1, t: 0 };
          AU.play('sparkle');
          if (o.foxLine) E.bark(o.foxLine[0], o.foxLine[1]);
        }
        if (fox) fox.t += dt;
      },
      down(p) { holding = true; light = { x: p.x, y: p.y }; tap.down(p); },
      move(p) { if (holding) light = { x: p.x, y: p.y }; },
      up(p) {
        holding = false;
        if (finished || !tap.up(p)) return;
        let hit = null;
        for (const s of all) if (!s.found && dist(p.x, p.y, s.x * E.W, s.y * E.H) < 30) hit = s;
        if (!hit) return;
        if (dist(hit.x * E.W, hit.y * E.H, light.x, light.y) > lr * (1 - dim * 0.5)) return;
        if (hit.order === idx) {
          hit.found = true;
          idx++;
          sinceFound = 0;
          fox = null;
          AU.play('chime');
          E.burst(hit.x * E.W, hit.y * E.H, '#dfe8ff', 22, 120);
          if (o.onFound) o.onFound(idx);
          if (idx >= order.length) { finished = true; setTimeout(() => end({ ok: true }), 1000); }
        } else {
          AU.play('fail');
          if (o.wrongLine) E.bark(o.wrongLine[0], o.wrongLine[1]);
        }
      },
      draw(g) {
        // Symbols on the trees, faint unless lit
        for (const s of all) {
          const x = s.x * E.W;
          const y = s.y * E.H;
          g.fillStyle = 'rgba(20,14,10,0.8)';
          ellipse(g, x, y, 18, 22);
          g.fill();
          A.drawSymbol(g, s.key, x, y, 11, s.found ? '#ffffff' : 'rgba(223,232,255,0.8)', 1.8);
          if (s.found) glow(g, x, y, 36, '#dfe8ff', 0.7);
        }
        for (const h of hazards) {
          const x = h.x * E.W;
          const y = h.y * E.H;
          g.fillStyle = '#d8ccb0';
          g.fillRect(x - 4, y - 4, 8, 14);
          ellipse(g, x, y - 4, 16, 9);
          g.fillStyle = '#7a3a9a';
          g.fill();
          glow(g, x, y - 4, 22, '#c07aff', h.cool > 0 ? 0.2 : 0.55);
        }
        // Darkness with a hole of light
        const m = mask.getContext('2d');
        m.setTransform(1, 0, 0, 1, 0, 0);
        m.globalCompositeOperation = 'source-over';
        m.clearRect(0, 0, mask.width, mask.height);
        m.fillStyle = 'rgba(2,4,3,0.95)';
        m.fillRect(0, 0, mask.width, mask.height);
        m.globalCompositeOperation = 'destination-out';
        const R = lr * (1 - dim * 0.5) * (0.96 + 0.04 * Math.sin(E.t * 5));
        m.fillStyle = U.radGrad(m, light.x, light.y, R * 0.2, R, [0, 'rgba(0,0,0,1)', 0.7, 'rgba(0,0,0,0.85)', 1, 'rgba(0,0,0,0)']);
        m.beginPath(); m.arc(light.x, light.y, R, 0, TAU); m.fill();
        for (const s of all) if (s.found) { m.fillStyle = U.radGrad(m, s.x * E.W, s.y * E.H, 4, 40, [0, 'rgba(0,0,0,0.9)', 1, 'rgba(0,0,0,0)']); m.beginPath(); m.arc(s.x * E.W, s.y * E.H, 40, 0, TAU); m.fill(); }
        for (const h of hazards) { m.fillStyle = U.radGrad(m, h.x * E.W, h.y * E.H, 2, 24, [0, 'rgba(0,0,0,0.6)', 1, 'rgba(0,0,0,0)']); m.beginPath(); m.arc(h.x * E.W, h.y * E.H, 24, 0, TAU); m.fill(); }
        g.drawImage(mask, 0, 0, E.W, E.H);
        glow(g, light.x, light.y, R * 0.8, '#ff6a5a', 0.15);
        bigRuby(E, g, light.x, light.y + R * 0.15, 6, 0.8, fear(E));
        if (fox) {
          const x = fox.x * E.W;
          const y = fox.y * E.H;
          for (const s of [-1, 1]) { glow(g, x + s * 5, y, 10, '#bfe6ff', 0.9); g.beginPath(); g.arc(x + s * 5, y, 2, 0, TAU); g.fillStyle = '#ffffff'; g.fill(); }
        }
        // What to find next
        if (idx < order.length) {
          roundRect(g, E.W / 2 - 70, E.hudY - 20, 140, 40, 10);
          g.fillStyle = 'rgba(15,10,20,0.75)';
          g.fill();
          g.strokeStyle = 'rgba(223,232,255,0.5)';
          g.lineWidth = 1.5;
          g.stroke();
          E.text('Find', E.W / 2 - 36, E.hudY, 12, '#f6efe2');
          A.drawSymbol(g, order[idx].key, E.W / 2 + 6, E.hudY, 11, '#dfe8ff', 1.8);
          E.text(`${idx + 1}/${order.length}`, E.W / 2 + 46, E.hudY, 11, 'rgba(255,245,230,0.7)');
        }
      },
    };
  };

  /* ---------- Sneak: move only while the crawlers aren't looking ---------- */

  G.sneak = function (E, o, end) {
    const maxHearts = o.hearts || 3;
    let hearts = maxHearts;
    let prog = 0;
    let holding = false;
    let state = 'idle';
    let st = rand(2, 3.5);
    let finished = false;
    let caughtT = 0;
    const crawlers = o.crawlers || [[0.18, 0.42, 1], [0.84, 0.56, -1], [0.2, 0.7, 1]];
    E.prompt(o.prompt || 'Hold to creep forward. Freeze when their eyes light up!');
    return {
      update(dt) {
        if (finished) return;
        caughtT = Math.max(0, caughtT - dt);
        st -= dt;
        if (st <= 0) {
          if (state === 'idle') { state = 'warn'; st = o.warn || 0.9; AU.play('hiss'); }
          else if (state === 'warn') { state = 'look'; st = rand(1.4, 2.2); AU.play('growl'); }
          else { state = 'idle'; st = rand(1.6, 3.4); }
        }
        if (holding && caughtT <= 0) {
          prog = Math.min(1, prog + dt / (o.time || 16));
          if (o.onStep) o.onStep(prog, dt);
          if (state === 'look') {
            hearts--;
            caughtT = 1.2;
            holding = false;
            prog = Math.max(0, prog - 0.08);
            AU.play('hit');
            E.flash('#c8ffb0', 0.3);
            E.shake(8, 0.3);
            E.vibrate(100);
            if (o.caughtLine) E.bark(o.caughtLine[0], o.caughtLine[1]);
            if (hearts <= 0) { finished = true; setTimeout(() => end({ ok: false, hint: o.hint || 'Stop the moment the crawlers’ eyes start to shimmer, and only move again when they dim.' }), 600); }
          }
        } else if (o.onStep) o.onStep(prog, 0);
        if (prog >= 1 && !finished) { finished = true; setTimeout(() => end({ ok: true }), 500); }
      },
      down() { holding = true; },
      up() { holding = false; },
      draw(g) {
        const look = state === 'look' ? 1 : state === 'warn' ? 0.35 + 0.35 * Math.sin(E.t * 18) : 0;
        for (const [x, y, f] of crawlers) {
          g.save();
          g.translate(x * E.W, y * E.H);
          g.scale(f * E.W / 380, E.W / 380);
          A.crawler(g, { t: E.t, look });
          g.restore();
          if (state === 'look') {
            g.fillStyle = 'rgba(230,255,180,0.06)';
            g.beginPath();
            g.moveTo(x * E.W + f * 34, y * E.H);
            g.lineTo(E.W / 2 + f * 60, E.H * 0.9);
            g.lineTo(E.W / 2 - f * 60, E.H * 0.9);
            g.closePath();
            g.fill();
          }
        }
        E.drawHearts(hearts, maxHearts, 24, E.hudY);
        E.drawMeter(prog, E.W * 0.55, E.hudY - 4, E.W * 0.4, 9, '#9ad0ff', 'Through the pass');
        if (state !== 'idle') E.text(state === 'look' ? 'FREEZE!' : 'They’re stirring…', E.W / 2, 150, 15, state === 'look' ? '#ff8a7a' : '#ffe0a0', 'center', 700);
      },
    };
  };

  /* ---------- Echoes: keep to the path while the voices pull ---------- */

  G.echoes = function (E, o, end) {
    const voices = o.voices || [];
    let prog = 0;
    let off = 0;
    let vel = 0;
    let holding = false;
    let finger = null;
    let cur = null;
    let vi = 0;
    let nextV = 1.5;
    let outT = 0;
    let finished = false;
    let time = 0;
    E.prompt(o.prompt || 'Hold to walk. Steer with your finger to stay on the path.');
    return {
      update(dt) {
        if (finished) return;
        time += dt;
        nextV -= dt;
        if (!cur && nextV <= 0) {
          const v = voices[vi % voices.length];
          vi++;
          cur = { ...v, t: 0, side: v.side || (Math.random() < 0.5 ? -1 : 1) };
          AU.play('voice');
        }
        if (cur) {
          cur.t += dt;
          vel += cur.side * (o.pull || 0.9) * dt * (0.6 + Math.sin(cur.t * 3) * 0.4);
          if (cur.t > 3.2) { cur = null; nextV = rand(0.6, 1.6); }
        }
        if (holding && finger) {
          const want = (finger.x - E.W / 2) / (E.W * 0.35);
          vel += (want - off) * dt * 3;
          prog = Math.min(1, prog + dt / (o.time || 18));
        }
        vel *= Math.pow(0.15, dt);
        off = clamp(off + vel * dt, -1.3, 1.3);
        if (Math.abs(off) > 0.62) {
          outT += dt;
          if (outT > 0.3 && Math.random() < dt * 4) AU.play('fizzle');
          if (outT > (o.grace || 1.1)) {
            finished = true;
            AU.play('dark');
            setTimeout(() => end({ ok: false, hint: o.hint || 'The voices aren’t real. Keep holding, and drag the other way when one starts to pull you.' }), 600);
          }
        } else outT = Math.max(0, outT - dt);
        if (prog >= 1) { finished = true; setTimeout(() => end({ ok: true }), 500); }
        if (o.onStep) o.onStep(prog, off);
      },
      down(p) { holding = true; finger = p; },
      move(p) { finger = p; },
      up() { holding = false; finger = null; },
      draw(g) {
        const cx = E.W / 2;
        const py = E.H * 0.82;
        const pw = E.W * 0.35 * 0.62;
        g.fillStyle = 'rgba(200,220,255,0.08)';
        g.fillRect(cx - pw, E.H * 0.46, pw * 2, E.H * 0.5);
        const wx = cx + off * E.W * 0.35;
        const out = Math.abs(off) > 0.62;
        glow(g, wx, py - 30, 40, out ? '#ff6a5a' : '#ff9a7a', 0.5);
        bigRuby(E, g, wx, py - 30, 7, 0.8, out ? 0.6 : 0.1);
        if (cur) {
          const k = Math.min(1, cur.t * 3, (3.2 - cur.t) * 3);
          const x = cur.side < 0 ? E.W * 0.22 : E.W * 0.78;
          const y = E.H * 0.36 + Math.sin(cur.t * 2) * 10;
          g.save();
          g.globalAlpha = k * 0.9;
          glow(g, x, y, 80, '#9ab0ff', 0.25);
          const fs = Math.round(13 * (E.W / 380) + 2);
          g.font = `italic 600 ${fs}px "Crimson Pro", Georgia, serif`;
          g.fillStyle = '#e0e8ff';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          E.wrap(cur.text, E.W * 0.42).forEach((l, i, arr) => g.fillText(l, x, y + (i - (arr.length - 1) / 2) * (fs + 3)));
          g.restore();
        }
        E.drawMeter(prog, E.W * 0.3, E.hudY - 4, E.W * 0.4, 9, '#dfe8ff', 'Through the Hollow');
        if (out) E.text('Back to the path!', E.W / 2, E.hudY + 34, 15, '#ff9a8a', 'center', 700);
      },
    };
  };

  /* ---------- Friends: hold on to the voices that love you ---------- */

  G.friends = function (E, o, end) {
    const need = o.need || 8;
    const words = o.words;
    const taunts = o.taunts;
    let strength = 0;
    let grip = 0;
    let bubbles = [];
    let nextB = 0.4;
    let wi = 0;
    let ti = 0;
    let finished = false;
    E.prompt(o.prompt || 'Tap your friends’ words. Ignore Malvek.');
    function spawn() {
      const friendly = Math.random() < 0.55;
      const src = friendly ? words[wi++ % words.length] : taunts[ti++ % taunts.length];
      const fs = Math.round(12 * (E.W / 380) + 2);
      E.g.font = `600 ${fs}px "Crimson Pro", Georgia, serif`;
      const lines = E.wrap(src.text, E.W * 0.42);
      const w = Math.max(...lines.map((l) => E.g.measureText(l).width)) + 24;
      const h = lines.length * (fs + 3) + (friendly ? 26 : 14);
      bubbles.push({ friendly, who: src.who, lines, w, h, x: rand(w / 2 + 8, E.W - w / 2 - 8), y: E.H + h, vy: rand(42, 62) * (E.H / 700), t: 0, fs });
    }
    return {
      update(dt) {
        if (finished) return;
        nextB -= dt;
        if (nextB <= 0) { spawn(); nextB = rand(0.8, 1.3); }
        for (const b of bubbles) { b.y -= b.vy * dt; b.t += dt; }
        bubbles = bubbles.filter((b) => b.y > -b.h && !b.gone);
      },
      down(p) {
        if (finished) return;
        for (const b of bubbles) {
          if (Math.abs(p.x - b.x) < b.w / 2 + 6 && Math.abs(p.y - b.y) < b.h / 2 + 6) {
            b.gone = true;
            if (b.friendly) {
              strength++;
              AU.play('note', strength);
              E.burst(b.x, b.y, (E.VOICES[b.who] || {}).color || '#ffd36b', 16, 120);
              if (o.onStrength) o.onStrength(strength / need);
              if (strength >= need) { finished = true; setTimeout(() => end({ ok: true }), 600); }
            } else {
              grip++;
              AU.play('dark');
              E.flash('#3a0a4a', 0.4);
              E.shake(6, 0.3);
              if (o.onGrip) o.onGrip(grip);
              if (grip >= (o.maxGrip || 3)) { finished = true; setTimeout(() => end({ ok: false, hint: o.hint || 'Malvek’s words feed the darkness. Tap only the words of the people who care about you.' }), 600); }
            }
            return;
          }
        }
      },
      draw(g) {
        for (const b of bubbles) {
          const v = E.VOICES[b.who] || { color: '#ffffff', name: b.who };
          const x = b.x + Math.sin(b.t * 2 + b.w) * 4;
          roundRect(g, x - b.w / 2, b.y - b.h / 2, b.w, b.h, 12);
          g.fillStyle = b.friendly ? 'rgba(30,24,20,0.88)' : 'rgba(20,6,30,0.88)';
          g.fill();
          g.strokeStyle = b.friendly ? v.color : '#7a3aa0';
          g.lineWidth = 2;
          g.stroke();
          if (b.friendly) glow(g, x, b.y, b.w * 0.6, v.color, 0.15);
          else glow(g, x, b.y, b.w * 0.6, '#3a0a4a', 0.4);
          let y = b.y - b.h / 2 + 8;
          g.textAlign = 'center';
          g.textBaseline = 'top';
          if (b.friendly) {
            g.font = `700 ${b.fs - 1}px "Crimson Pro", Georgia, serif`;
            g.fillStyle = v.color;
            g.fillText(v.name, x, y);
            y += b.fs + 2;
          }
          g.font = `${b.friendly ? 600 : 'italic 600'} ${b.fs}px "Crimson Pro", Georgia, serif`;
          g.fillStyle = b.friendly ? '#f6efe2' : '#c8a8e0';
          for (const l of b.lines) { g.fillText(l, x, y); y += b.fs + 3; }
        }
        E.drawMeter(strength / need, 16, E.hudY - 4, E.W * 0.4, 9, '#ffd36b', 'Strength');
        E.text('Darkness ' + '●'.repeat(grip) + '○'.repeat(Math.max(0, (o.maxGrip || 3) - grip)), E.W - 16, E.hudY, 12, '#c8a8e0', 'right');
      },
    };
  };

  /* ---------- Final: the battle for the Ruby ---------- */

  G.final = function (E, o, end) {
    const maxHearts = o.hearts || 4;
    let hearts = maxHearts;
    let phase = 'brace';
    let time = 0;
    let waves = [];
    let braced = 0;
    const needBrace = o.braces || 4;
    let nextWave = 1.4;
    let holding = false;
    let lit = 0;
    let drag = null;
    let chains = [];
    let nextChain = 3;
    let finished = false;
    const tap = tapTracker();
    E.prompt('Press and hold the Ruby as each wave of darkness hits.');
    function ruby() { return [E.W / 2, E.H * 0.72]; }
    function symPos() { return MR.paint.secretsSymbolPos(E.W, E.H); }
    function hurt() {
      hearts--;
      AU.play('hit');
      E.flash('#3a0a4a', 0.5);
      E.shake(10, 0.4);
      E.vibrate(120);
      if (o.onHurt) o.onHurt(hearts);
      if (hearts <= 0 && !finished) {
        finished = true;
        setTimeout(() => end({ ok: false, hint: o.hint || 'Hold the Ruby when the darkness strikes. Then swipe from the Ruby to each glowing symbol, and tap the chains before they reach you.' }), 700);
      }
    }
    return {
      update(dt) {
        if (finished) return;
        time += dt;
        const [rx, ry] = ruby();
        if (phase === 'brace') {
          nextWave -= dt;
          if (nextWave <= 0) { waves.push({ t: 0, y: E.H * 0.12 }); nextWave = rand(1.6, 2.4); AU.play('dark'); }
          for (const w of waves) {
            w.t += dt;
            w.y += dt * E.H * 0.32;
            if (!w.hit && w.y >= ry - 20) {
              w.hit = true;
              if (holding) { braced++; AU.play('block'); E.ring(rx, ry, '#ff6a5a', 90, 0.5, 4); E.burst(rx, ry, '#ffb0a0', 16, 160); }
              else hurt();
              if (braced >= needBrace) {
                phase = 'symbols';
                waves = [];
                E.prompt('Swipe from the Ruby to each glowing symbol. Tap the chains!');
                if (o.onPhase) o.onPhase('symbols');
              }
            }
          }
          waves = waves.filter((w) => w.y < ry + 40);
        } else if (phase === 'symbols') {
          nextChain -= dt;
          if (nextChain <= 0) {
            const side = Math.random() < 0.5 ? -1 : 1;
            chains.push({ x: side < 0 ? -10 : E.W + 10, y: rand(E.H * 0.35, E.H * 0.6), t: 0, hp: 1 });
            nextChain = rand(2.2, 3.4) - lit * 0.15;
            AU.play('chain');
          }
          for (const c of chains) {
            c.t += dt;
            const ang = Math.atan2(ry - c.y, rx - c.x);
            const sp = E.W * 0.17;
            c.x += Math.cos(ang) * sp * dt;
            c.y += Math.sin(ang) * sp * dt;
            if (dist(c.x, c.y, rx, ry) < 26) { c.dead = true; hurt(); }
          }
          chains = chains.filter((c) => !c.dead);
        }
        if (o.onTick) o.onTick(phase, lit);
      },
      down(p) {
        tap.down(p);
        const [rx, ry] = ruby();
        if (phase === 'brace') {
          if (dist(p.x, p.y, rx, ry) < 70) { holding = true; AU.play('shield'); }
          return;
        }
        for (const c of chains) {
          if (dist(p.x, p.y, c.x, c.y) < 34) { c.dead = true; AU.play('snap'); E.burst(c.x, c.y, '#ffd0c0', 14, 120); chains = chains.filter((k) => !k.dead); return; }
        }
        if (dist(p.x, p.y, rx, ry) < 60) drag = { x: p.x, y: p.y };
      },
      move(p) { if (drag) drag = { x: p.x, y: p.y }; },
      up(p) {
        holding = false;
        tap.up(p);
        if (!drag || phase !== 'symbols') { drag = null; return; }
        drag = null;
        const pos = symPos();
        const [sx, sy] = pos[lit];
        if (dist(p.x, p.y, sx, sy) < 48) {
          const [rx, ry] = ruby();
          E.beamFx(rx, ry, sx, sy, '#ff4a3a', 0.7, 8);
          AU.play('beam');
          AU.play('note', lit + 2);
          lit++;
          if (o.onLit) o.onLit(lit);
          if (lit >= 6 && !finished) { finished = true; setTimeout(() => end({ ok: true }), 900); }
        }
      },
      draw(g) {
        const [rx, ry] = ruby();
        for (const w of waves) {
          g.fillStyle = U.linGrad(g, 0, w.y - 50, 0, w.y + 10, [0, 'rgba(20,0,30,0)', 1, 'rgba(60,10,90,0.6)']);
          g.fillRect(0, w.y - 50, E.W, 60);
          g.strokeStyle = 'rgba(190,120,255,0.8)';
          g.lineWidth = 2;
          g.beginPath();
          for (let x = 0; x <= E.W; x += 12) g.lineTo(x, w.y + Math.sin(x * 0.05 + time * 6) * 5);
          g.stroke();
        }
        glow(g, rx, ry, 70 + lit * 14, '#ff3a3a', 0.35 + (holding ? 0.4 : 0) + lit * 0.05);
        bigRuby(E, g, rx, ry, 16 + lit, 0.5 + lit * 0.08 + (holding ? 0.4 : 0), phase === 'brace' && !holding ? 0.4 : 0);
        if (phase === 'brace') {
          g.strokeStyle = holding ? '#ffd36b' : 'rgba(255,255,255,0.4)';
          g.lineWidth = 3;
          g.beginPath(); g.arc(rx, ry, 44, 0, TAU); g.stroke();
          E.text(`Steady ${braced}/${needBrace}`, E.W - 16, E.hudY, 12, '#f6efe2', 'right');
        } else {
          const pos = symPos();
          if (lit < 6) {
            const [sx, sy] = pos[lit];
            const p = 0.5 + 0.5 * Math.sin(time * 5);
            g.strokeStyle = rgba('#ffd36b', 0.5 + p * 0.5);
            g.lineWidth = 2;
            g.beginPath(); g.arc(sx, sy, 22 + p * 6, 0, TAU); g.stroke();
          }
          if (drag) {
            g.strokeStyle = 'rgba(255,120,100,0.8)';
            g.lineWidth = 4;
            g.lineCap = 'round';
            g.beginPath(); g.moveTo(rx, ry); g.lineTo(drag.x, drag.y); g.stroke();
            glow(g, drag.x, drag.y, 20, '#ff6a5a', 0.6);
          }
          for (const c of chains) {
            g.save();
            g.translate(c.x, c.y);
            g.rotate(Math.atan2(ry - c.y, rx - c.x));
            for (let i = 0; i < 4; i++) {
              ellipse(g, -i * 12, 0, 7, 4);
              g.strokeStyle = '#2a1a3a';
              g.lineWidth = 4;
              g.stroke();
              g.strokeStyle = '#8a6aa8';
              g.lineWidth = 2;
              g.stroke();
            }
            g.restore();
            glow(g, c.x, c.y, 24, '#6a1aa0', 0.6);
          }
          E.text(`Symbols ${lit}/6`, E.W - 16, E.hudY, 12, '#f6efe2', 'right');
        }
        E.drawHearts(hearts, maxHearts, 24, E.hudY);
      },
    };
  };

  MR.games = G;
})(window.MR = window.MR || {});
