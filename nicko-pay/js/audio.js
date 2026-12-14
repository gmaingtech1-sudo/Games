/* Nicko Pay — little synth sound effects, made on the fly with Web Audio. */
(function (NP) {
  'use strict';

  let ctx = null;
  let master = null;

  function ac() {
    if (NP.settings && NP.settings.sound === false) return null;
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
      master = ctx.createGain();
      master.gain.value = 0.7;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, delay, slideTo) {
    const a = ac();
    if (!a) return;
    const t0 = a.currentTime + (delay || 0);
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.1, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(master);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, delay, hp) {
    const a = ac();
    if (!a) return;
    const t0 = a.currentTime + (delay || 0);
    const len = Math.max(1, Math.floor(a.sampleRate * dur));
    const buf = a.createBuffer(1, len, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = a.createBufferSource();
    src.buffer = buf;
    const f = a.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = hp || 1200;
    const g = a.createGain();
    g.gain.value = vol || 0.15;
    src.connect(f).connect(g).connect(master);
    src.start(t0);
  }

  const notes = (list, type, vol, gap, dur) => list.forEach((f, i) => tone(f, dur || 0.16, type, vol, i * gap));

  NP.sfx = {
    tap: () => tone(700, 0.05, 'triangle', 0.06),
    dice: () => { for (let i = 0; i < 7; i++) noise(0.04, 0.12, i * 0.07, 1800 + Math.random() * 1500); },
    land: () => tone(240, 0.12, 'sine', 0.12, 0, 160),
    step: () => tone(480 + Math.random() * 120, 0.05, 'triangle', 0.05),
    coin: () => { tone(988, 0.08, 'square', 0.05); tone(1319, 0.22, 'square', 0.05, 0.07); },
    pay: () => { tone(520, 0.1, 'triangle', 0.09); tone(390, 0.2, 'triangle', 0.09, 0.09); },
    buy: () => notes([523, 659, 784, 1047], 'triangle', 0.08, 0.06, 0.22),
    upgrade: () => notes([392, 523, 659, 784, 1047], 'square', 0.04, 0.05, 0.14),
    card: () => { noise(0.18, 0.08, 0, 3000); tone(880, 0.12, 'sine', 0.06, 0.08, 1320); },
    bad: () => { tone(180, 0.28, 'sawtooth', 0.06, 0, 120); },
    freeze: () => notes([1568, 1319, 1047, 784], 'sine', 0.06, 0.06, 0.2),
    tick: () => tone(1500, 0.025, 'square', 0.03),
    jackpot: () => notes([523, 659, 784, 1047, 1319, 1568], 'square', 0.05, 0.07, 0.2),
    win: () => notes([523, 659, 784, 1047, 784, 1047, 1319], 'triangle', 0.09, 0.12, 0.3),
    whoosh: () => noise(0.3, 0.06, 0, 600),
  };

  NP.audio = {
    unlock: () => { ac(); },
    suspend: () => { if (ctx && ctx.state === 'running') ctx.suspend(); },
    resume: () => { if (ctx && ctx.state === 'suspended' && NP.settings.sound !== false) ctx.resume(); },
  };
})(window.NP = window.NP || {});
