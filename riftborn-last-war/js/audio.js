/* Riftborn: The Last War — sound effects, synthesised with WebAudio so the game ships no audio files. */
(function (RB) {
  'use strict';

  let ctx = null, master = null, noise = null;
  let on = true;
  const last = {};

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch (e) { return null; }
    master = ctx.createGain();
    master.gain.value = 0.55;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 4;
    master.connect(comp);
    comp.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }

  function unlock() {
    const c = ensure();
    if (c && c.state === 'suspended') c.resume().catch(() => {});
  }

  function env(g, t, a, peak, dec) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
  }

  function tone(type, f0, f1, dur, vol, delay) {
    const t = ctx.currentTime + (delay || 0);
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    env(g, t, 0.005, vol, dur);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  function hiss(freq, q, dur, vol, delay, type) {
    const t = ctx.currentTime + (delay || 0);
    const s = ctx.createBufferSource();
    s.buffer = noise;
    const f = ctx.createBiquadFilter();
    f.type = type || 'bandpass';
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    env(g, t, 0.004, vol, dur);
    s.connect(f);
    f.connect(g);
    g.connect(master);
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.05);
  }

  const sounds = {
    tap: () => tone('triangle', 660, 520, 0.06, 0.12),
    select: () => { tone('triangle', 520, 780, 0.08, 0.14); },
    dice: () => {
      for (let i = 0; i < 6; i++) hiss(2400 + Math.random() * 2000, 4, 0.03, 0.18, i * 0.045 + Math.random() * 0.02);
    },
    hit: () => tone('square', 880, 660, 0.05, 0.06),
    volt: () => { tone('sawtooth', 1800, 300, 0.12, 0.09); hiss(5000, 1, 0.06, 0.1); },
    pistol: () => tone('sawtooth', 1400, 400, 0.08, 0.07),
    lance: () => { tone('sawtooth', 220, 1200, 0.25, 0.1); tone('sine', 90, 50, 0.4, 0.2, 0.1); },
    cannon: () => { hiss(180, 0.7, 0.5, 0.5, 0, 'lowpass'); tone('sine', 110, 40, 0.5, 0.35); },
    flame: () => { hiss(900, 0.6, 0.6, 0.3); hiss(300, 0.8, 0.5, 0.2, 0.05, 'lowpass'); },
    bile: () => { tone('sine', 300, 90, 0.2, 0.18); hiss(700, 3, 0.15, 0.12, 0.05); },
    spore: () => hiss(500, 1.2, 0.4, 0.2),
    claws: () => { hiss(3200, 2, 0.08, 0.25); hiss(2600, 2, 0.08, 0.2, 0.07); },
    clash: () => { hiss(1800, 1.5, 0.12, 0.3); tone('square', 160, 80, 0.15, 0.1); },
    death: () => { tone('sawtooth', 240, 60, 0.18, 0.08); hiss(400, 1, 0.12, 0.15); },
    big: () => { hiss(120, 0.7, 0.7, 0.55, 0, 'lowpass'); tone('sine', 70, 30, 0.7, 0.35); },
    charge: () => { tone('sawtooth', 110, 220, 0.3, 0.12); hiss(400, 1, 0.35, 0.18); },
    march: () => { for (let i = 0; i < 3; i++) hiss(240, 1, 0.05, 0.12, i * 0.12, 'lowpass'); },
    skitter: () => { for (let i = 0; i < 5; i++) hiss(3000 + Math.random() * 1500, 6, 0.025, 0.1, i * 0.05); },
    banner: () => { tone('sawtooth', 110, 0, 0.9, 0.08); tone('sawtooth', 165, 0, 0.9, 0.05); },
    rift: () => { tone('sine', 300, 900, 0.5, 0.12); tone('sine', 450, 1350, 0.5, 0.07); },
    score: () => { tone('triangle', 660, 0, 0.12, 0.12); tone('triangle', 990, 0, 0.18, 0.1, 0.1); },
    win: () => { [523, 659, 784, 1046].forEach((f, i) => tone('triangle', f, 0, 0.35, 0.14, i * 0.14)); },
    lose: () => { [392, 330, 262, 196].forEach((f, i) => tone('sawtooth', f, 0, 0.4, 0.07, i * 0.18)); },
  };

  function play(name) {
    if (!on || !ensure() || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (last[name] && now - last[name] < 0.04) return;
    last[name] = now;
    try { sounds[name] && sounds[name](); } catch (e) { /* audio is optional */ }
  }

  RB.audio = {
    play,
    unlock,
    set: (v) => { on = !!v; },
    get on() { return on; },
  };
})(window.RB = window.RB || {});
