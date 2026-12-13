/* The Magic Ruby — sound effects and music, all synthesised with WebAudio, so
   the game ships with no audio files. Music is generative: each mood is a key,
   a scale, a chord loop and a few habits, and the scheduler improvises on it. */
(function (MR) {
  'use strict';

  const { rand, pick } = MR.util;

  let ctx = null;
  let master = null;
  let sfxBus = null;
  let musicBus = null;
  let verb = null;
  let noiseBuf = null;
  let soundOn = true;
  let musicOn = true;
  const last = {};

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch (e) { return null; }
      master = ctx.createGain();
      master.gain.value = 0.75;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.ratio.value = 4;
      master.connect(comp);
      comp.connect(ctx.destination);
      sfxBus = ctx.createGain();
      sfxBus.gain.value = soundOn ? 0.9 : 0;
      sfxBus.connect(master);
      musicBus = ctx.createGain();
      musicBus.gain.value = musicOn ? 0.55 : 0;
      musicBus.connect(master);
      const len = ctx.sampleRate * 2;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      // A cheap reverb: a decaying noise impulse. Makes magic sound like magic.
      verb = ctx.createConvolver();
      const ir = ctx.createBuffer(2, ctx.sampleRate * 2.2, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const b = ir.getChannelData(ch);
        for (let i = 0; i < b.length; i++) b[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / b.length, 2.6);
      }
      verb.buffer = ir;
      const verbGain = ctx.createGain();
      verbGain.gain.value = 0.35;
      verb.connect(verbGain);
      verbGain.connect(master);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function out(bus, wet) {
    if (wet && verb) {
      const s = ctx.createGain();
      s.gain.value = wet;
      s.connect(verb);
      return [bus, s];
    }
    return [bus];
  }

  function tone(o) {
    const c = ctx;
    const t = (o.at || c.currentTime) + (o.delay || 0);
    const dur = o.dur || 0.15;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f || 440, t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + dur);
    if (o.detune) osc.detune.value = o.detune;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.vol || 0.2, t + (o.attack || 0.006));
    if (o.hold) g.gain.setValueAtTime(o.vol || 0.2, t + o.hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = g;
    if (o.lp) {
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = o.lp;
      g.connect(f);
      node = f;
    }
    osc.connect(g);
    for (const b of out(o.bus || sfxBus, o.wet)) node.connect(b);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  function noise(o) {
    const c = ctx;
    const t = (o.at || c.currentTime) + (o.delay || 0);
    const dur = o.dur || 0.1;
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const filt = c.createBiquadFilter();
    filt.type = o.filter || 'bandpass';
    filt.frequency.setValueAtTime(o.f || 1000, t);
    if (o.f2) filt.frequency.exponentialRampToValueAtTime(o.f2, t + dur);
    filt.Q.value = o.q || 1;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.vol || 0.2, t + (o.attack || 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filt);
    filt.connect(g);
    for (const b of out(o.bus || sfxBus, o.wet)) g.connect(b);
    src.start(t, Math.random());
    src.stop(t + dur + 0.05);
  }

  const N = (semi, base) => (base || 440) * Math.pow(2, semi / 12);

  const SFX = {
    tap() { tone({ f: 880, f2: 660, dur: 0.06, vol: 0.06, type: 'triangle' }); },
    blip(p) { tone({ f: p || 520, dur: 0.045, vol: 0.035, type: 'triangle', lp: 2400 }); },
    chime() {
      [0, 4, 7, 12].forEach((s, i) => tone({ f: N(s, 660), dur: 1.1, vol: 0.07, delay: i * 0.07, wet: 0.6 }));
    },
    sparkle() {
      for (let i = 0; i < 5; i++) tone({ f: rand(1400, 2800), dur: 0.25, vol: 0.03, delay: i * 0.05, wet: 0.7 });
    },
    glow() { tone({ f: 330, f2: 495, dur: 0.9, vol: 0.08, attack: 0.25, wet: 0.6, type: 'sine' }); },
    whoosh() { noise({ f: 400, f2: 2400, dur: 0.45, vol: 0.18, q: 0.7 }); },
    thunder() {
      noise({ f: 900, f2: 60, dur: 2.4, vol: 0.5, filter: 'lowpass', attack: 0.02 });
      noise({ f: 200, dur: 3, vol: 0.3, filter: 'lowpass', delay: 0.15, attack: 0.3 });
    },
    creak() {
      tone({ f: 120, f2: 210, dur: 0.7, vol: 0.06, type: 'sawtooth', lp: 900 });
      tone({ f: 140, f2: 95, dur: 0.6, vol: 0.05, type: 'sawtooth', lp: 700, delay: 0.5 });
    },
    drip() { tone({ f: 1400, f2: 500, dur: 0.12, vol: 0.06, wet: 0.8 }); },
    rumble() { noise({ f: 120, f2: 50, dur: 1.6, vol: 0.4, filter: 'lowpass', attack: 0.2 }); },
    grind() { noise({ f: 300, dur: 1.4, vol: 0.18, filter: 'bandpass', q: 3, attack: 0.15 }); tone({ f: 55, dur: 1.4, vol: 0.12, type: 'sawtooth', lp: 200 }); },
    burst() {
      noise({ f: 3000, f2: 300, dur: 0.6, vol: 0.3, wet: 0.5 });
      tone({ f: 880, f2: 220, dur: 0.5, vol: 0.1, type: 'sawtooth', lp: 3000 });
    },
    beam() {
      tone({ f: 660, f2: 990, dur: 0.5, vol: 0.09, type: 'triangle', wet: 0.6 });
      tone({ f: 1320, dur: 0.6, vol: 0.04, delay: 0.05, wet: 0.7 });
    },
    fizzle() { noise({ f: 2000, f2: 600, dur: 0.3, vol: 0.06 }); },
    hit() { noise({ f: 300, f2: 80, dur: 0.35, vol: 0.4, filter: 'lowpass' }); tone({ f: 120, f2: 50, dur: 0.3, vol: 0.2 }); },
    shield() { tone({ f: 220, f2: 440, dur: 0.35, vol: 0.07, type: 'triangle', wet: 0.5 }); },
    block() { tone({ f: 520, f2: 380, dur: 0.25, vol: 0.12, type: 'square', lp: 1800, wet: 0.4 }); noise({ f: 1800, dur: 0.15, vol: 0.15 }); },
    crack() { noise({ f: 4000, f2: 800, dur: 0.4, vol: 0.35 }); tone({ f: 300, f2: 90, dur: 0.4, vol: 0.12, type: 'sawtooth', lp: 1500 }); },
    growl() {
      tone({ f: 70, f2: 55, dur: 1.0, vol: 0.2, type: 'sawtooth', lp: 400, attack: 0.1 });
      noise({ f: 200, dur: 1.0, vol: 0.15, q: 4, attack: 0.1 });
    },
    dark() {
      tone({ f: 110, f2: 55, dur: 0.9, vol: 0.14, type: 'sawtooth', lp: 600, wet: 0.5 });
      noise({ f: 600, f2: 150, dur: 0.8, vol: 0.15, wet: 0.4 });
    },
    charge() { tone({ f: 80, f2: 160, dur: 0.9, vol: 0.1, type: 'sawtooth', lp: 500, attack: 0.3 }); },
    page() { noise({ f: 3500, dur: 0.18, vol: 0.07, q: 0.6 }); },
    step() { noise({ f: 250, dur: 0.07, vol: 0.06, filter: 'lowpass' }); },
    knock() { [0, 0.18].forEach((d) => tone({ f: 160, f2: 90, dur: 0.12, vol: 0.25, delay: d, lp: 600 })); },
    bell() { [0, 7, 12].forEach((s) => tone({ f: N(s - 12, 440), dur: 2.4, vol: 0.09, wet: 0.7, type: 'sine' })); },
    tick() { tone({ f: 2400, dur: 0.03, vol: 0.06, type: 'square', lp: 4000, wet: 0.3 }); },
    success() { [0, 4, 7, 12, 16].forEach((s, i) => tone({ f: N(s, 523), dur: 0.5, vol: 0.07, delay: i * 0.08, wet: 0.5, type: 'triangle' })); },
    fail() { [0, -3, -7].forEach((s, i) => tone({ f: N(s, 330), dur: 0.4, vol: 0.07, delay: i * 0.12, type: 'triangle' })); },
    voice() { tone({ f: 330, f2: 300, dur: 1.4, vol: 0.05, attack: 0.3, wet: 0.9 }); tone({ f: 495, f2: 450, dur: 1.4, vol: 0.03, attack: 0.3, wet: 0.9 }); },
    snap() { noise({ f: 1500, dur: 0.08, vol: 0.3, q: 2 }); },
    note(i) {
      const scale = [0, 2, 4, 7, 9, 12, 14, 16];
      tone({ f: N(scale[(i || 0) % scale.length], 523), dur: 0.9, vol: 0.08, wet: 0.7, type: 'sine' });
    },
    portal() {
      noise({ f: 200, f2: 3000, dur: 1.8, vol: 0.2, q: 2, wet: 0.6, attack: 0.5 });
      [0, 7, 12, 19].forEach((s, i) => tone({ f: N(s, 220), dur: 2, vol: 0.06, delay: i * 0.15, wet: 0.8 }));
    },
    hiss() { noise({ f: 5000, dur: 0.5, vol: 0.12, q: 0.5, attack: 0.05 }); },
    chain() { for (let i = 0; i < 4; i++) tone({ f: rand(1800, 2600), dur: 0.08, vol: 0.06, delay: i * 0.05, type: 'square', lp: 4000 }); },
    flash() { noise({ f: 6000, f2: 1000, dur: 0.6, vol: 0.2, wet: 0.6 }); tone({ f: 1046, dur: 1.2, vol: 0.06, wet: 0.8 }); },
    heart() { tone({ f: 70, dur: 0.12, vol: 0.25 }); tone({ f: 60, dur: 0.14, vol: 0.2, delay: 0.16 }); },
  };

  function play(name, arg) {
    if (!soundOn) return;
    if (!ensure()) return;
    const now = ctx.currentTime;
    if (last[name] && now - last[name] < 0.03) return;
    last[name] = now;
    const fn = SFX[name];
    if (fn) fn(arg);
  }

  /* ---------- Music ---------- */

  // root: MIDI-ish semitone offset from A440. chords: scale-degree triads.
  const MOODS = {
    home:    { root: -9, scale: [0, 2, 4, 5, 7, 9, 11], chords: [0, 5, 3, 4], bpm: 72, mel: 0.45, pad: 0.05, wave: 'triangle', bass: true },
    mystery: { root: -12, scale: [0, 2, 3, 5, 7, 9, 10], chords: [0, 0, 5, 6], bpm: 58, mel: 0.25, pad: 0.05, wave: 'sine', bass: true, low: true },
    wonder:  { root: -4, scale: [0, 2, 4, 6, 7, 9, 11], chords: [0, 1, 4, 0], bpm: 76, mel: 0.6, pad: 0.05, wave: 'sine', bells: true },
    tower:   { root: -7, scale: [0, 2, 4, 5, 7, 9, 11], chords: [0, 3, 5, 4], bpm: 66, mel: 0.45, pad: 0.05, wave: 'triangle', bells: true },
    forest:  { root: -5, scale: [0, 3, 5, 7, 10], chords: [0, 3, 1, 4], bpm: 62, mel: 0.4, pad: 0.045, wave: 'sine', penta: true },
    danger:  { root: -7, scale: [0, 2, 3, 5, 7, 8, 10], chords: [0, 0, 5, 4], bpm: 96, mel: 0.2, pad: 0.04, wave: 'sawtooth', pulse: true, low: true },
    battle:  { root: -9, scale: [0, 2, 3, 5, 7, 8, 11], chords: [0, 5, 3, 4], bpm: 118, mel: 0.35, pad: 0.04, wave: 'sawtooth', pulse: true, bass: true },
    doom:    { root: -14, scale: [0, 1, 3, 5, 7, 8, 10], chords: [0, 1, 0, 5], bpm: 50, mel: 0.15, pad: 0.06, wave: 'sawtooth', low: true, drone: true },
    dark:    { root: -10, scale: [0, 1, 3, 4, 7, 8, 10], chords: [0, 1, 4, 0], bpm: 54, mel: 0.2, pad: 0.05, wave: 'sawtooth', low: true, drone: true },
    calm:    { root: -4, scale: [0, 2, 4, 7, 9], chords: [0, 3, 0, 4], bpm: 48, mel: 0.25, pad: 0.05, wave: 'sine', penta: true },
    finale:  { root: -6, scale: [0, 2, 4, 5, 7, 9, 11], chords: [0, 4, 5, 3], bpm: 84, mel: 0.6, pad: 0.06, wave: 'triangle', bells: true, bass: true },
    time:    { root: -8, scale: [0, 2, 3, 5, 7, 8, 11], chords: [0, 5, 4, 0], bpm: 60, mel: 0.3, pad: 0.05, wave: 'sine', bells: true, tick: true },
  };

  let mood = null;
  let moodName = null;
  let timer = null;
  let nextBeat = 0;
  let beat = 0;

  function triad(m, degree) {
    const s = m.scale;
    const notes = [];
    for (let k = 0; k < 3; k++) {
      const idx = degree + k * 2;
      notes.push(s[idx % s.length] + 12 * Math.floor(idx / s.length));
    }
    return notes;
  }

  function schedule() {
    if (!ctx || !mood) return;
    const spb = 60 / mood.bpm;
    while (nextBeat < ctx.currentTime + 0.35) {
      const m = mood;
      const bar = Math.floor(beat / 4);
      const chord = triad(m, m.chords[bar % m.chords.length]);
      const base = 440 * Math.pow(2, m.root / 12);
      const t = nextBeat;
      if (beat % 4 === 0) {
        // Pad: the chord, held for the bar, swelling in and out.
        chord.forEach((s, i) => {
          tone({ at: t, f: base * Math.pow(2, s / 12) / (m.low ? 2 : 1), dur: spb * 4.2, vol: m.pad * (i === 0 ? 1 : 0.7), attack: spb * 1.2, hold: spb * 2.4, type: m.wave === 'sawtooth' ? 'sawtooth' : 'sine', lp: m.wave === 'sawtooth' ? 700 : 2200, bus: musicBus, detune: rand(-6, 6) });
        });
        if (m.bass) tone({ at: t, f: base * Math.pow(2, chord[0] / 12) / 4, dur: spb * 3.5, vol: 0.09, attack: 0.05, type: 'triangle', lp: 400, bus: musicBus });
        if (m.drone) tone({ at: t, f: base / 4, dur: spb * 4.3, vol: 0.06, attack: spb, type: 'sawtooth', lp: 260, bus: musicBus });
      }
      if (m.pulse) {
        tone({ at: t, f: base * Math.pow(2, chord[0] / 12) / 4, dur: spb * 0.45, vol: 0.08, type: 'square', lp: 500, bus: musicBus });
        if (beat % 2 === 1) noise({ at: t, f: 6000, dur: 0.05, vol: 0.025, bus: musicBus });
      }
      if (m.tick) tone({ at: t, f: beat % 4 === 0 ? 2000 : 1600, dur: 0.03, vol: 0.025, type: 'square', lp: 4000, bus: musicBus });
      // Melody: a random walk over the scale, landing on chord tones on the downbeat.
      for (let sub = 0; sub < 2; sub++) {
        if (Math.random() < m.mel * (sub ? 0.5 : 1)) {
          let deg;
          if (beat % 4 === 0 && sub === 0) deg = pick(chord);
          else deg = m.scale[Math.floor(Math.random() * m.scale.length)] + (Math.random() < 0.3 ? 12 : 0);
          const f = base * Math.pow(2, deg / 12) * (m.low ? 1 : 2);
          tone({ at: t + sub * spb / 2, f, dur: spb * (m.bells ? 2.2 : 1.2), vol: m.bells ? 0.045 : 0.05, type: m.bells ? 'sine' : 'triangle', lp: 3000, bus: musicBus, wet: 0.5 });
          if (m.bells && Math.random() < 0.35) tone({ at: t + sub * spb / 2, f: f * 2, dur: spb * 1.6, vol: 0.015, bus: musicBus, wet: 0.6 });
        }
      }
      nextBeat += spb;
      beat++;
    }
  }

  function setMusic(name) {
    if (name === moodName) return;
    moodName = name || null;
    mood = name ? MOODS[name] || null : null;
    if (!ensure()) return;
    if (mood && !timer) {
      nextBeat = ctx.currentTime + 0.1;
      beat = 0;
      timer = setInterval(schedule, 120);
    } else if (!mood && timer) {
      clearInterval(timer);
      timer = null;
    }
    if (mood) {
      nextBeat = Math.max(nextBeat, ctx.currentTime + 0.05);
      beat = 0;
    }
  }

  function setSound(on) {
    soundOn = !!on;
    if (sfxBus) sfxBus.gain.value = soundOn ? 0.9 : 0;
  }
  function setMusicOn(on) {
    musicOn = !!on;
    if (musicBus && ctx) musicBus.gain.setTargetAtTime(musicOn ? 0.55 : 0, ctx.currentTime, 0.2);
  }
  // Duck the music while something dramatic happens.
  function duck(k, secs) {
    if (!musicBus || !musicOn) return;
    musicBus.gain.setTargetAtTime(0.55 * k, ctx.currentTime, 0.1);
    musicBus.gain.setTargetAtTime(0.55, ctx.currentTime + (secs || 1), 0.6);
  }

  // Browsers only start audio after a gesture; the first tap unlocks it.
  function unlock() { ensure(); }

  MR.audio = { play, setMusic, setSound, setMusicOn, duck, unlock, get mood() { return moodName; } };
})(window.MR = window.MR || {});
