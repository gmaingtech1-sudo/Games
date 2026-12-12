/* Shardstorm — sound. Every effect is synthesised with WebAudio (no sound
   files), and the music is a small synthwave sequencer that gets heavier
   when a boss shows up. */
(function (SS) {
  'use strict';

  let ctx = null;
  let master, sfxBus, musicBus, noiseBuf;
  let sfxOn = true, musicOn = true;
  const last = {};

  function init() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC({ latencyHint: 'interactive' });
    } catch (e) {
      return false;
    }
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 10;
    comp.ratio.value = 5;
    comp.attack.value = 0.003;
    comp.release.value = 0.25;
    comp.connect(ctx.destination);
    master = ctx.createGain();
    master.gain.value = 0.9;
    master.connect(comp);
    sfxBus = ctx.createGain();
    sfxBus.gain.value = sfxOn ? 0.6 : 0;
    sfxBus.connect(master);
    musicBus = ctx.createGain();
    musicBus.gain.value = musicOn ? 0.34 : 0;
    musicBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }

  function tone(type, f0, f1, dur, vol, at, dest, attack) {
    const t = at || ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + (attack || 0.004));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(dest || sfxBus);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  function noise(dur, vol, ftype, f0, f1, q, at, dest) {
    const t = at || ctx.currentTime;
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = ftype;
    f.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    f.Q.value = q || 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(dest || sfxBus);
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.03);
  }

  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

  // Pickup chimes climb a pentatonic scale while you keep collecting.
  const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
  let gemStep = 0, gemT = 0;

  /* name: [minimum gap in ms, player] */
  const SFX = {
    bolt: [70, () => tone('square', 1500, 520, 0.07, 0.03)],
    lance: [60, () => tone('sawtooth', 1900, 700, 0.05, 0.022)],
    shard: [80, () => tone('triangle', 2100, 900, 0.06, 0.05)],
    disc: [90, () => {
      tone('triangle', 420, 900, 0.14, 0.05);
      noise(0.12, 0.04, 'bandpass', 1200, 3000, 2);
    }],
    nova: [120, () => {
      tone('sine', 200, 55, 0.4, 0.22);
      noise(0.35, 0.12, 'lowpass', 1600, 200, 1);
    }],
    zap: [70, () => {
      noise(0.14, 0.12, 'highpass', 3000, 6000, 1);
      tone('square', 240, 90, 0.12, 0.04);
    }],
    beam: [90, () => {
      tone('sawtooth', 260, 1400, 0.2, 0.05);
      tone('sine', 1400, 700, 0.22, 0.05);
    }],
    drop: [100, () => tone('sine', 700, 500, 0.06, 0.04)],
    boom: [70, () => {
      noise(0.5, 0.32, 'lowpass', 1400, 90, 1);
      tone('sine', 130, 38, 0.42, 0.3);
    }],
    bigboom: [150, () => {
      noise(1.1, 0.5, 'lowpass', 2000, 60, 1);
      tone('sine', 110, 28, 1.0, 0.45);
      tone('sawtooth', 220, 40, 0.8, 0.08);
    }],
    hit: [38, () => noise(0.035, 0.05, 'highpass', 2600, 2600, 1)],
    pop: [30, () => {
      const f = 420 + Math.random() * 260;
      tone('sine', f, f * 0.32, 0.09, 0.09);
    }],
    gem: [32, () => {
      const now = ctx.currentTime;
      if (now - gemT > 0.6) gemStep = 0;
      gemT = now;
      const n = 79 + PENTA[Math.min(gemStep, PENTA.length - 1)];
      gemStep++;
      tone('sine', midi(n), midi(n), 0.08, 0.05);
      tone('triangle', midi(n + 12), midi(n + 12), 0.05, 0.015);
    }],
    coin: [50, () => {
      const t = ctx.currentTime;
      tone('square', 1320, 1320, 0.05, 0.035, t);
      tone('square', 1760, 1760, 0.12, 0.035, t + 0.05);
    }],
    heal: [200, () => {
      const t = ctx.currentTime;
      [72, 76, 79, 84].forEach((n, i) => tone('sine', midi(n), midi(n), 0.16, 0.08, t + i * 0.06));
    }],
    hurt: [90, () => {
      tone('square', 170, 55, 0.2, 0.12);
      noise(0.16, 0.12, 'lowpass', 900, 200, 1);
    }],
    levelup: [200, () => {
      const t = ctx.currentTime;
      [72, 76, 79, 84, 88].forEach((n, i) => {
        tone('triangle', midi(n), midi(n), 0.22, 0.09, t + i * 0.055);
        tone('sine', midi(n + 12), midi(n + 12), 0.15, 0.03, t + i * 0.055);
      });
    }],
    pick: [80, () => {
      const t = ctx.currentTime;
      tone('triangle', 660, 990, 0.09, 0.08, t);
      tone('sine', 1320, 1320, 0.14, 0.04, t + 0.05);
    }],
    evolve: [400, () => {
      const t = ctx.currentTime;
      noise(0.9, 0.12, 'bandpass', 400, 6000, 3, t);
      [60, 64, 67, 72, 76, 79, 84, 88].forEach((n, i) => tone('triangle', midi(n), midi(n), 0.35, 0.08, t + i * 0.06));
    }],
    warn: [500, () => {
      const t = ctx.currentTime;
      for (let i = 0; i < 3; i++) {
        tone('sawtooth', 440, 440, 0.16, 0.08, t + i * 0.36);
        tone('sawtooth', 330, 330, 0.16, 0.08, t + i * 0.36 + 0.18);
      }
    }],
    boss: [800, () => {
      tone('sawtooth', 90, 38, 1.4, 0.2);
      noise(1.4, 0.2, 'lowpass', 500, 60, 1);
    }],
    roar: [600, () => {
      tone('sawtooth', 160, 60, 0.7, 0.12);
      noise(0.7, 0.12, 'bandpass', 300, 120, 2);
    }],
    dash: [120, () => noise(0.22, 0.06, 'bandpass', 700, 2600, 3)],
    eshot: [70, () => tone('sine', 420, 240, 0.09, 0.035)],
    click: [40, () => tone('triangle', 1250, 1250, 0.03, 0.05)],
    death: [800, () => {
      tone('sawtooth', 320, 36, 1.3, 0.16);
      noise(1.2, 0.2, 'lowpass', 1200, 80, 1);
    }],
    victory: [800, () => {
      const t = ctx.currentTime;
      [60, 64, 67, 72, 67, 72, 76, 79, 84].forEach((n, i) => {
        tone('triangle', midi(n), midi(n), 0.3, 0.09, t + i * 0.11);
        tone('square', midi(n - 12), midi(n - 12), 0.2, 0.025, t + i * 0.11);
      });
    }],
    chest: [300, () => {
      const t = ctx.currentTime;
      [76, 79, 83, 88, 91].forEach((n, i) => tone('sine', midi(n), midi(n), 0.25, 0.07, t + i * 0.05));
      noise(0.5, 0.06, 'highpass', 5000, 9000, 1, t);
    }],
    frenzy: [300, () => {
      const t = ctx.currentTime;
      [84, 88, 91].forEach((n, i) => tone('square', midi(n), midi(n), 0.1, 0.03, t + i * 0.05));
    }],
  };

  /* ---------------- music ---------------- */

  const BPM = 124;
  const STEP = 60 / BPM / 4;
  let mode = 'off', step = 0, nextAt = 0, timer = null;
  let lastKick = -10;

  // A minor: i-VI-III-VII for normal play, an Andalusian cadence for bosses.
  const SONGS = {
    menu: { chords: [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]], roots: [33, 29, 36, 31] },
    play: { chords: [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62]], roots: [33, 29, 36, 31] },
    boss: { chords: [[57, 60, 64], [55, 59, 62], [53, 57, 60], [52, 56, 59]], roots: [33, 31, 29, 28] },
  };
  // A fixed lead line for the boss theme (indices into the chord, -1 rest).
  const LEAD = [2, -1, 1, 2, 0, -1, 2, 1, 2, -1, 0, 1, 2, 2, -1, 1];

  function kick(t, vol) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g);
    g.connect(musicBus);
    o.start(t);
    o.stop(t + 0.32);
    lastKick = t;
  }

  function pad(chord, t, dur, vol) {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(700, t);
    f.frequency.linearRampToValueAtTime(1300, t + dur * 0.5);
    f.frequency.linearRampToValueAtTime(700, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.3);
    g.gain.setValueAtTime(vol, t + dur - 0.3);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    f.connect(g);
    g.connect(musicBus);
    for (const n of chord) {
      for (const det of [-7, 7]) {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = midi(n);
        o.detune.value = det;
        o.connect(f);
        o.start(t);
        o.stop(t + dur + 0.05);
      }
    }
  }

  function scheduleStep(s, t) {
    const song = SONGS[mode];
    if (!song) return;
    const bar = Math.floor(s / 16) % 4;
    const i = s % 16;
    const chord = song.chords[bar];
    const root = song.roots[bar];
    const boss = mode === 'boss', play = mode === 'play' || boss, menu = mode === 'menu';

    if (i === 0) pad(chord, t, STEP * 16, menu ? 0.05 : 0.035);

    if (play) {
      if (i % 4 === 0 && (boss || i === 0 || i === 8)) kick(t, 0.5);
      if (!boss && (i === 6 || i === 14) && bar % 2 === 1) kick(t, 0.32);
      if (i === 4 || i === 12) {
        noise(0.16, 0.16, 'bandpass', 1800, 1200, 0.9, t, musicBus);
        tone('triangle', 190, 140, 0.08, 0.08, t, musicBus);
      }
      if (boss || i % 2 === 0) noise(0.04, i % 4 === 2 ? 0.07 : 0.035, 'highpass', 7000, 7000, 1, t, musicBus);
      // Bass: driving eighths, sixteenths for the boss.
      if (boss || i % 2 === 0) {
        const n = root + (i % 4 === 2 ? 12 : 0);
        tone('sawtooth', midi(n), midi(n), STEP * 1.6, 0.075, t, musicBus, 0.005);
        tone('square', midi(n - 12), midi(n - 12), STEP * 1.4, 0.05, t, musicBus, 0.005);
      }
    }

    // Arpeggio.
    if (menu ? i % 2 === 0 : true) {
      const seq = [0, 1, 2, 1, 2, 0, 1, 2];
      const k = (i / (menu ? 2 : 1)) | 0;
      const n = chord[seq[k % seq.length]] + 12 + (k % 8 >= 4 ? 12 : 0);
      tone(menu ? 'sine' : 'triangle', midi(n), midi(n), STEP * (menu ? 3 : 1.2), menu ? 0.05 : 0.04, t, musicBus);
    }

    if (boss && i % 2 === 0) {
      const li = LEAD[(i / 2 + bar * 8) % LEAD.length];
      if (li >= 0) {
        const n = chord[li] + 12;
        tone('square', midi(n), midi(n), STEP * 1.8, 0.03, t, musicBus, 0.01);
      }
    }
  }

  function tick() {
    if (!ctx || mode === 'off') return;
    while (nextAt < ctx.currentTime + 0.15) {
      scheduleStep(step, nextAt);
      nextAt += STEP;
      step++;
    }
  }

  SS.audio = {
    // Must be called from a user gesture the first time.
    unlock() {
      if (!init()) return;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      if (!timer) timer = setInterval(tick, 30);
    },
    suspend() {
      if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {});
    },
    resume() {
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    sfx(name) {
      if (!ctx || !sfxOn || ctx.state !== 'running') return;
      const d = SFX[name];
      if (!d) return;
      const now = performance.now();
      if (now - (last[name] || 0) < d[0]) return;
      last[name] = now;
      try {
        d[1]();
      } catch (e) {
        /* a dropped sound is fine */
      }
    },
    music(m) {
      if (m === mode) return;
      const wasOff = mode === 'off';
      mode = m;
      if (ctx && wasOff) {
        // Start on a fresh bar.
        step = 0;
        nextAt = ctx.currentTime + 0.05;
      } else if (ctx) {
        // Switch songs at the next bar line.
        const into = step % 16;
        if (into) {
          nextAt += (16 - into) * STEP;
          step += 16 - into;
        }
      }
    },
    // Music ducks under menus such as pause.
    duck(on) {
      if (!ctx) return;
      musicBus.gain.setTargetAtTime(musicOn ? (on ? 0.12 : 0.34) : 0, ctx.currentTime, 0.15);
    },
    setSfx(on) {
      sfxOn = on;
      if (ctx) sfxBus.gain.value = on ? 0.6 : 0;
    },
    setMusic(on) {
      musicOn = on;
      if (ctx) musicBus.gain.setTargetAtTime(on ? 0.34 : 0, ctx.currentTime, 0.05);
    },
    // 1 on each kick drum, fading quickly: the floor pulses with the beat.
    beat() {
      if (!ctx || mode === 'off' || mode === 'menu') return 0;
      const dt = ctx.currentTime - lastKick;
      return dt < 0 ? 0 : Math.exp(-dt * 9);
    },
  };
})(window.SS = window.SS || {});
