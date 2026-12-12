/* Shardstorm — start-up: the save file, rewards at the end of a run, the
   Forge and hero shop, settings, the frame loop and app lifecycle. */
(function (SS) {
  'use strict';

  const U = SS.U;

  function defaults() {
    return {
      v: 1,
      gold: 0,
      hero: 'kai',
      stage: 0,
      owned: { kai: true },
      unlocked: 1,
      up: {},
      best: [],
      stats: { runs: 0, kills: 0, wins: 0, bosses: 0, time: 0, gold: 0 },
      settings: { music: true, sfx: true, haptics: true, numbers: true, quality: 'auto' },
      tutorial: false,
    };
  }

  function load() {
    const d = defaults();
    let raw = null;
    try {
      raw = JSON.parse(SS.host.loadSave() || 'null');
    } catch (e) {
      raw = null;
    }
    if (raw && typeof raw === 'object') {
      for (const k in d) {
        if (raw[k] === undefined || raw[k] === null) continue;
        if (typeof d[k] === 'object' && !Array.isArray(d[k])) d[k] = Object.assign(d[k], raw[k]);
        else d[k] = raw[k];
      }
    }
    // Keep a hand-edited or old save from breaking anything.
    d.gold = Math.max(0, Math.floor(+d.gold || 0));
    d.unlocked = U.clamp(Math.floor(+d.unlocked || 1), 1, SS.STAGES.length);
    d.stage = U.clamp(Math.floor(+d.stage || 0), 0, d.unlocked - 1);
    d.owned.kai = true;
    if (!SS.HEROES.some((h) => h.id === d.hero) || !d.owned[d.hero]) d.hero = 'kai';
    if (!Array.isArray(d.best)) d.best = [];
    if (['auto', 'high', 'low'].indexOf(d.settings.quality) < 0) d.settings.quality = 'auto';
    for (const u of SS.UPGRADES) d.up[u.id] = U.clamp(Math.floor(+d.up[u.id] || 0), 0, u.cost.length);
    return d;
  }

  const data = load();

  function save() {
    SS.host.writeSave(JSON.stringify(data));
  }

  // Vibration respects the setting everywhere.
  const rawHaptic = SS.host.haptic;
  SS.host.haptic = (ms) => {
    if (data.settings.haptics) rawHaptic(ms);
  };

  const canvas = document.getElementById('game');
  const game = new SS.Game(canvas, SS.ui.events);

  const app = (SS.app = {
    data,
    save,

    applySettings() {
      const s = data.settings;
      SS.audio.setMusic(s.music);
      SS.audio.setSfx(s.sfx);
      game.settings.numbers = s.numbers;
      if (game.settings.quality !== s.quality) game.setQuality(s.quality);
    },

    startRun() {
      game.start({ stage: data.stage, hero: data.hero, meta: data.up });
    },

    // Banks the run's gold and records; returns what the results screen shows.
    endRun(r) {
      const st = SS.STAGES[r.stage];
      const collected = r.gold;
      const bonus = r.quit ? 0 : Math.round((r.time / 10 + r.kills / 25 + r.bosses * 20) * st.gold);
      const clear = r.won ? st.reward : 0;
      const total = collected + bonus + clear;
      const news = [];

      data.gold += total;
      const s = data.stats;
      s.runs++;
      s.kills += r.kills;
      s.bosses += r.bosses;
      s.time += Math.round(r.time);
      s.gold += total;
      if (r.won) s.wins++;

      const prev = data.best[r.stage];
      const better = !prev || (r.won && !prev.won) || (r.won === !!prev.won && (r.won ? r.time < prev.time : r.time > prev.time));
      if (better && !r.quit) {
        if (prev) news.push(r.won ? 'New fastest clear!' : 'New best time!');
        data.best[r.stage] = { time: Math.round(r.time), kills: r.kills, level: r.level, won: r.won };
      } else if (prev && r.kills > prev.kills && !r.quit) {
        prev.kills = r.kills;
      }
      if (r.won && r.stage + 1 < SS.STAGES.length && data.unlocked <= r.stage + 1) {
        data.unlocked = r.stage + 2;
        news.push('New stage unlocked: ' + SS.STAGES[r.stage + 1].name);
      }
      if (r.won && r.stage === SS.STAGES.length - 1 && (!prev || !prev.won)) news.push('You conquered The Void. Legend.');
      const affordable = SS.HEROES.filter((h) => !data.owned[h.id] && data.gold >= h.price && data.gold - total < h.price);
      if (affordable.length) news.push('You can now unlock ' + affordable[0].name + '!');
      save();
      return Object.assign({}, r, { collected, bonus, clear, total, news });
    },

    selectHero(id) {
      if (!data.owned[id]) return;
      data.hero = id;
      save();
    },

    buyHero(id) {
      const h = SS.HEROES.find((x) => x.id === id);
      if (!h || data.owned[id] || data.gold < h.price) return false;
      data.gold -= h.price;
      data.owned[id] = true;
      data.hero = id;
      save();
      return true;
    },

    selectStage(i) {
      if (i < 0 || i >= data.unlocked) return;
      data.stage = i;
      save();
    },

    buyUpgrade(id) {
      const u = SS.UPGRADES.find((x) => x.id === id);
      const lv = data.up[id] || 0;
      if (lv >= u.cost.length) return 'max';
      if (data.gold < u.cost[lv]) return 'poor';
      data.gold -= u.cost[lv];
      data.up[id] = lv + 1;
      save();
      return 'ok';
    },

    reset() {
      const keep = data.settings;
      const fresh = defaults();
      for (const k in fresh) data[k] = fresh[k];
      data.settings = keep;
      data.tutorial = true;
      save();
    },
  });

  app.applySettings();
  SS.ui.init(app, game);
  SS.audio.music('menu');

  /* ---------------- loop ---------------- */

  let lastT = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - lastT) / 1000));
    lastT = now;
    game.tick(dt);
    SS.ui.frame(dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  window.addEventListener('resize', () => game.resize());

  /* ---------------- lifecycle ---------------- */

  function background() {
    SS.ui.autoPause();
    SS.audio.suspend();
    save();
  }

  function foreground() {
    SS.audio.resume();
    lastT = performance.now();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) background();
    else foreground();
  });
  SS.host.on('pause', background);
  SS.host.on('resume', foreground);
  SS.host.on('back', () => SS.ui.back());

  // Offline play for the web version; the Android app ships its files.
  if ('serviceWorker' in navigator && location.protocol === 'https:' && SS.host.kind === 'browser') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  // Handy for testing in a desktop browser's console.
  SS.game = game;
})(window.SS = window.SS || {});
