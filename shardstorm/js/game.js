/* Shardstorm — the run itself: the player, weapons, enemies, bosses, pickups
   and effects, updated and drawn on one canvas. The UI talks to it through
   a handful of methods (start, choose, pause) and the events it fires. */
(function (SS) {
  'use strict';

  const U = SS.U, TAU = U.TAU;
  const WEAPONS = SS.WEAPONS, PASSIVES = SS.PASSIVES, ENEMIES = SS.ENEMIES, BOSSES = SS.BOSSES;
  const art = SS.art;
  const sfx = (n) => SS.audio.sfx(n);

  const MAX_WEAPONS = 6, MAX_PASSIVES = 6;
  const RUN_LENGTH = 600; // the final boss arrives at 10:00

  let nextId = 1;

  function xpNeed(lv) {
    const n = lv - 1;
    return Math.round(4 + n * 5 + n * n * 0.6 + n * n * n * 0.012);
  }

  function gemTier(v) {
    return v >= 40 ? 3 : v >= 10 ? 2 : v >= 3 ? 1 : 0;
  }

  class Game {
    constructor(canvas, events) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: false });
      this.events = events;
      this.grid = new SS.Grid(64);
      this.near = [];
      this.near2 = [];
      this.enemies = new SS.Pool(() => ({}));
      this.shots = new SS.Pool(() => ({ hits: [] }));
      this.ebullets = new SS.Pool(() => ({}));
      this.pickups = new SS.Pool(() => ({}));
      this.particles = new SS.Pool(() => ({}));
      this.texts = new SS.Pool(() => ({}));
      this.fx = new SS.Pool(() => ({ pts: [] }));
      this.mines = new SS.Pool(() => ({}));
      this.blasts = [];
      this.bosses = [];
      this.state = 'menu';
      this.input = { x: 0, y: 0 };
      this.stick = { on: false, bx: 0, by: 0, kx: 0, ky: 0 };
      this.settings = { quality: 'auto', numbers: true, haptics: true };
      this.qLevel = 0; // 0 sharp, 1 lighter, 2 fastest
      this.lowQ = false;
      this.cam = { x: 0, y: 0 };
      this.menuT = 0;
      this.stage = SS.STAGES[0];
      this.stampSeq = 0;
      this.frameNo = 0;
      this.fpsT = 0;
      this.fpsN = 0;
      this.slowFrames = 0;
      this.resize();
    }

    /* ---------------- setup ---------------- */

    setQuality(q) {
      this.settings.quality = q;
      this.setQLevel(q === 'low' ? 2 : 0);
    }

    setQLevel(n) {
      this.qLevel = n;
      this.lowQ = n >= 2;
      this.slowFrames = 0;
      this.resize();
    }

    resize() {
      const cssW = Math.max(1, window.innerWidth), cssH = Math.max(1, window.innerHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, [2, 1.5, 1][this.qLevel]);
      this.dpr = dpr;
      this.cssW = cssW;
      this.cssH = cssH;
      this.canvas.width = Math.round(cssW * dpr);
      this.canvas.height = Math.round(cssH * dpr);
      this.zoom = U.clamp(Math.min(cssW, cssH) / 420, 0.75, 1.8);
      this.k = this.zoom * dpr;
      this.viewW = cssW / this.zoom;
      this.viewH = cssH / this.zoom;
      if (!art.res || Math.abs(art.res - this.k) / art.res > 0.2) art.build(this.k, this.stage);
    }

    start(opts) {
      this.stageIdx = opts.stage;
      this.stage = SS.STAGES[opts.stage];
      this.hero = SS.HEROES.find((h) => h.id === opts.hero) || SS.HEROES[0];
      this.meta = opts.meta;
      art.setStage(this.stage);

      for (const p of [this.enemies, this.shots, this.ebullets, this.pickups, this.particles, this.texts, this.fx, this.mines]) p.clear();
      this.bosses.length = 0;
      this.blasts.length = 0;

      this.t = 0;
      this.kills = 0;
      this.gold = 0;
      this.level = 1;
      this.xp = 0;
      this.need = xpNeed(1);
      this.pending = 0;
      this.chestPending = 0;
      this.combo = 0;
      this.comboT = 0;
      this.bestCombo = 0;
      this.bossIdx = 0;
      this.bossWarned = false;
      this.bossesKilled = 0;
      this.bossClearT = 0;
      this.eventIdx = 0;
      this.eliteT = 65;
      this.spawnAcc = 0;
      this.magnetT = 0;
      this.rareCd = 20;
      this.gemCount = 0;
      this.shake = 0;
      this.flash = 0;
      this.hurtT = 0;
      this.slow = 1;
      this.hitStop = 0;
      this.levelDelay = 0;
      this.endT = 0;
      this.won = false;
      this.quitted = false;
      this.dmgDealt = 0;
      this.rerolls = this.meta.reroll || 0;

      this.player = {
        x: 0, y: 0, r: 12, hp: 100, maxHp: 100, inv: 1.2,
        face: -Math.PI / 2, moving: false, revive: (this.meta.revive || 0) > 0, trailT: 0,
      };
      this.weapons = [];
      this.passives = {};
      this.recalc();
      this.player.hp = this.player.maxHp;
      this.addWeapon(this.hero.weapon);
      this.cam.x = 0;
      this.cam.y = 0;
      this.state = 'playing';
      this.shock(0, 0, 160, this.hero.color, 0.6);
      this.burst(0, 0, this.hero.color, 30, 260);
      for (let i = 0; i < 6; i++) {
        this.spawnPoint(-Math.PI / 2 + (i - 2.5) * 0.35);
        this.spawnEnemy('mite', false, this.sp.x, this.sp.y);
      }
      SS.audio.music('play');
    }

    recalc() {
      const p = this.passives, m = this.meta, h = this.hero.mods;
      const lv = (id) => p[id] || 0;
      const s = (this.stats = {
        might: (1 + 0.1 * lv('might')) * (1 + 0.05 * (m.power || 0)) * (1 + (h.might || 0)),
        cd: (1 - 0.08 * lv('haste')) * (1 - 0.03 * (m.haste || 0)),
        area: 1 + 0.12 * lv('reach') + (h.area || 0),
        amount: lv('multishot'),
        speed: 150 * (1 + 0.08 * lv('swift') + 0.04 * (m.swift || 0) + (h.speed || 0)),
        projSpeed: 1 + 0.1 * lv('swift'),
        magnet: 85 * (1 + 0.4 * lv('magnet') + 0.15 * (m.magnet || 0)),
        maxHp: 120 + 20 * lv('vitality') + 12 * (m.vigor || 0) + (h.hp || 0),
        regen: 0.3 * lv('vitality') + 0.15 * (m.recovery || 0),
        armor: lv('armor') + (h.armor || 0),
        xp: (1 + 0.05 * lv('magnet')) * (1 + 0.06 * (m.growth || 0)) * (1 + (h.xp || 0)),
        gold: (1 + 0.12 * (m.greed || 0)) * this.stage.gold,
      });
      const pl = this.player;
      const old = pl.maxHp;
      pl.maxHp = s.maxHp;
      if (s.maxHp > old) pl.hp += s.maxHp - old;
      pl.hp = Math.min(pl.hp, pl.maxHp);
    }

    addWeapon(id) {
      this.weapons.push({ id, lvl: 1, evo: false, t: 0.4, burst: 0, burstT: 0, a: 0, rot: 0, targets: [] });
    }

    /* ---------------- frame ---------------- */

    tick(dtReal) {
      this.frameNo++;
      this.trackFps(dtReal);
      if (this.state === 'playing' || this.state === 'dying' || this.state === 'won') {
        if (this.hitStop > 0) {
          this.hitStop -= dtReal;
        } else {
          this.slow += (1 - this.slow) * Math.min(1, dtReal * 2.5);
          const dt = dtReal * this.slow;
          this.update(dt, dtReal);
        }
      } else if (this.state === 'menu') {
        this.menuT += dtReal;
        this.cam.x = Math.cos(this.menuT * 0.05) * 400;
        this.cam.y = this.menuT * -30;
      }
      this.render(dtReal);
    }

    // Auto quality: if the phone can't keep up, step the resolution down.
    trackFps(dt) {
      if (this.settings.quality !== 'auto' || this.qLevel >= 2 || this.state !== 'playing') {
        this.fpsT = this.fpsN = 0;
        return;
      }
      this.fpsT += dt;
      this.fpsN++;
      if (this.fpsT >= 2) {
        const fps = this.fpsN / this.fpsT;
        this.fpsT = 0;
        this.fpsN = 0;
        this.slowFrames = fps < 48 ? this.slowFrames + 1 : 0;
        if (this.slowFrames >= 2) this.setQLevel(this.qLevel + 1);
      }
    }

    update(dt, dtReal) {
      const pl = this.player;
      const playing = this.state === 'playing';
      this.t += playing ? dt : 0;

      if (playing) {
        const ix = this.input.x, iy = this.input.y;
        const mag = Math.hypot(ix, iy);
        pl.x += ix * this.stats.speed * dt;
        pl.y += iy * this.stats.speed * dt;
        pl.moving = mag > 0.12;
        if (pl.moving) {
          pl.face = Math.atan2(iy, ix);
          pl.trailT -= dt;
          if (pl.trailT <= 0) {
            pl.trailT = 0.03;
            this.particle(pl.x - Math.cos(pl.face) * 10, pl.y - Math.sin(pl.face) * 10, -ix * 40, -iy * 40, 0.35, 7, this.hero.color, 0.9);
          }
        }
        if (this.stats.regen > 0 && pl.hp < pl.maxHp) pl.hp = Math.min(pl.maxHp, pl.hp + this.stats.regen * dt);
        pl.inv -= dt;
        this.director(dt);
      }

      this.updateEnemies(dt);
      for (let i = 0; i < this.bosses.length; i++) this.updateBoss(this.bosses[i], dt);
      this.buildGrid();
      this.separate();
      if (playing) this.updateWeapons(dt);
      this.updateShots(dt);
      this.updateEnemyBullets(dt);
      this.updateMines(dt);
      this.updateFx(dt);
      this.updateBlasts(dt);
      if (playing) this.contactDamage();
      this.updatePickups(dt);
      this.updateParticles(dt);

      this.enemies.sweep();
      this.shots.sweep();
      this.ebullets.sweep();
      this.pickups.sweep();
      this.particles.sweep();
      this.texts.sweep();
      this.fx.sweep();
      this.mines.sweep();

      if (this.comboT > 0) {
        this.comboT -= dt;
        if (this.comboT <= 0) this.combo = 0;
      }
      if (this.magnetT > 0) this.magnetT -= dt;
      this.rareCd -= dt;

      // Camera: follow with a little lead in the direction of travel.
      const lead = pl.moving ? 34 : 0;
      const tx = pl.x + Math.cos(pl.face) * lead, ty = pl.y + Math.sin(pl.face) * lead;
      const f = Math.min(1, dtReal * 6);
      this.cam.x += (tx - this.cam.x) * f;
      this.cam.y += (ty - this.cam.y) * f;

      this.shake = Math.max(0, this.shake - dtReal * 40);
      this.flash = Math.max(0, this.flash - dtReal * 2.2);
      this.hurtT = Math.max(0, this.hurtT - dtReal);

      if (this.state === 'dying' || this.state === 'won') {
        this.endT -= dtReal;
        if (this.endT <= 0) this.finish();
        return;
      }

      // Level ups and chests wait for a short burst of slow motion.
      if ((this.pending > 0 || this.chestPending > 0) && this.state === 'playing') {
        if (this.levelDelay <= 0) {
          this.levelDelay = 0.22;
          this.slow = 0.15;
          if (this.chestPending > 0) sfx('chest');
          else sfx('levelup');
          this.shock(pl.x, pl.y, 120, '#ffffff', 0.4);
          this.burst(pl.x, pl.y, '#ffffff', 16, 220);
          SS.host.haptic([0, 20, 60, 20]);
        } else {
          this.levelDelay -= dtReal;
          if (this.levelDelay <= 0) this.openLevelUp();
        }
      }
    }

    /* ---------------- spawning ---------------- */

    director(dt) {
      const t = this.t, st = this.stage;
      const bt = st.bosses[this.bossIdx];
      if (bt && !this.bosses.length) {
        const at = this.nextBossAt();
        if (!this.bossWarned && t >= at - 5) {
          this.bossWarned = true;
          this.events.banner('WARNING', BOSSES[bt.id].name + ' approaches', '#ff2d55', 4);
          sfx('warn');
        }
        if (t >= at) {
          this.spawnBoss(bt.id, !!bt.final);
          this.bossIdx++;
          this.bossWarned = false;
        }
      }

      while (this.eventIdx < st.events.length && t >= st.events[this.eventIdx].t) this.runEvent(st.events[this.eventIdx++]);

      this.eliteT -= dt;
      if (this.eliteT <= 0) {
        this.eliteT = t > 300 ? U.rand(22, 32) : U.rand(38, 52);
        this.spawnPoint();
        this.spawnEnemy(this.rollType(), true, this.sp.x, this.sp.y);
      }

      let rate = 1.7 + t * 0.016 + Math.max(0, t - 240) * 0.03;
      if (this.bosses.length) rate *= 0.55;
      const cap = 110 + t * 0.5;
      this.spawnAcc += rate * dt;
      while (this.spawnAcc >= 1) {
        this.spawnAcc -= 1;
        if (this.enemies.items.length >= cap) continue;
        const type = this.rollType();
        this.spawnPoint();
        // Sometimes they come in little packs.
        const n = Math.random() < 0.22 ? U.randInt(3, 5) : 1;
        for (let i = 0; i < n; i++) this.spawnEnemy(type, false, this.sp.x + U.rand(-26, 26), this.sp.y + U.rand(-26, 26));
        this.spawnAcc -= (n - 1) * 0.6;
      }
    }

    // When the next boss arrives: its scheduled time, but never while another
    // boss is still alive, and not straight after one falls.
    nextBossAt() {
      const bt = this.stage.bosses[this.bossIdx];
      if (!bt) return Infinity;
      return Math.max(bt.t, this.bossClearT + (this.bossesKilled ? 6 : 0));
    }

    rollType() {
      const ro = this.stage.roster, t = this.t;
      const list = this._roster || (this._roster = []);
      list.length = 0;
      for (let i = 0; i < ro.length; i++) if (ro[i].from <= t) list.push(ro[i]);
      return U.weighted(list).type;
    }

    // A point just outside the view, biased toward where the player is heading.
    spawnPoint(angle) {
      const pl = this.player;
      const hw = this.viewW / 2 + 40, hh = this.viewH / 2 + 40;
      let a = angle;
      if (a === undefined) a = pl.moving && Math.random() < 0.55 ? pl.face + U.rand(-1.1, 1.1) : Math.random() * TAU;
      const c = Math.cos(a), s = Math.sin(a);
      const d = Math.min(hw / Math.max(1e-4, Math.abs(c)), hh / Math.max(1e-4, Math.abs(s)));
      const sp = this.sp || (this.sp = { x: 0, y: 0 });
      sp.x = this.cam.x + c * d;
      sp.y = this.cam.y + s * d;
      return sp;
    }

    runEvent(ev) {
      const pl = this.player;
      if (ev.kind === 'ring') {
        const R = Math.max(this.viewW, this.viewH) * 0.52;
        for (let i = 0; i < ev.n; i++) {
          const a = (i / ev.n) * TAU;
          this.spawnEnemy(ev.type, false, pl.x + Math.cos(a) * R, pl.y + Math.sin(a) * R);
        }
        this.events.banner('SURROUNDED', '', '#ff3df0', 1.6);
      } else if (ev.kind === 'swarm') {
        const a = Math.random() * TAU;
        this.spawnPoint(a);
        for (let i = 0; i < ev.n; i++) this.spawnEnemy(ev.type, false, this.sp.x + U.rand(-70, 70), this.sp.y + U.rand(-70, 70));
        this.events.banner('SWARM', '', '#ffb02e', 1.4);
      } else if (ev.kind === 'stampede') {
        // A wall of enemies sweeping straight across the screen.
        const a = Math.random() * TAU;
        const dx = Math.cos(a), dy = Math.sin(a);
        const start = Math.max(this.viewW, this.viewH) * 0.62;
        for (let i = 0; i < ev.n; i++) {
          const off = (i - (ev.n - 1) / 2) * 34;
          const e = this.spawnEnemy(ev.type, false, pl.x - dx * start - dy * off + U.rand(-10, 10), pl.y - dy * start + dx * off + U.rand(-10, 10));
          e.ai = 'line';
          e.lx = dx;
          e.ly = dy;
          e.spd *= 2.1;
        }
        this.events.banner('STAMPEDE', '', '#ffe23d', 1.4);
      }
    }

    // Enemy health grows over the run, faster toward the end.
    timeMul() {
      const t = this.t;
      return this.stage.hp * (1 + t / 120 + (t / 300) * (t / 300));
    }

    spawnEnemy(type, elite, x, y) {
      const d = ENEMIES[type];
      const st = this.stage;
      const e = this.enemies.get();
      e.id = nextId++;
      e.type = type;
      e.def = d;
      e.boss = false;
      e.elite = !!elite;
      e.x = x;
      e.y = y;
      e.r = d.r * (elite ? 1.45 : 1);
      e.maxHp = e.hp = d.hp * this.timeMul() * (elite ? 10 : 1);
      e.spd = d.spd * st.spd * U.rand(0.9, 1.1) * (elite ? 0.92 : 1);
      e.dmg = d.dmg * st.dmg * (1 + this.t / 900) * (elite ? 1.5 : 1);
      e.xp = d.xp;
      e.mass = (d.mass || 1) * (elite ? 3 : 1);
      e.ai = d.ai || 'chase';
      e.st = 0;
      e.timer = U.rand(0.6, 2.2);
      e.phase = Math.random() * TAU;
      e.dir = Math.random() < 0.5 ? 1 : -1;
      e.ang = 0;
      e.lx = 0;
      e.ly = 0;
      e.kbx = 0;
      e.kby = 0;
      e.flash = 0;
      e.spawnT = 0.35;
      e.cdOrbit = 0;
      e.stampNova = 0;
      e.stampChain = 0;
      e.stampBeam = 0;
      e.stampBlast = 0;
      e.silent = false;
      return e;
    }

    spawnBoss(id, final) {
      const d = BOSSES[id];
      const pl = this.player;
      const b = {
        id: nextId++, boss: true, bossId: id, def: d, final,
        x: pl.x, y: pl.y - this.viewH / 2 - 80, r: d.r,
        maxHp: d.hp * this.stage.hp, hp: d.hp * this.stage.hp,
        spd: d.spd * this.stage.spd, dmg: d.dmg * this.stage.dmg,
        mass: 40, kbx: 0, kby: 0, flash: 0, spin: 0,
        atk: null, atkT: 0, cool: 2.5, fired: 0, shotT: 0, spinAng: 0, lastAtk: '',
        lx: 0, ly: 0, enraged: false, dead: false, entry: 1.2,
        cdOrbit: 0, stampNova: 0, stampChain: 0, stampBeam: 0, stampBlast: 0, spawnT: 0,
      };
      this.bosses.push(b);
      this.events.boss(b);
      this.events.banner(d.name.toUpperCase(), final ? 'Defeat it to win' : 'Boss', d.color, 2.4);
      SS.audio.music('boss');
      sfx('boss');
      this.shake = 16;
      SS.host.haptic(60);
    }

    /* ---------------- enemies ---------------- */

    updateEnemies(dt) {
      const pl = this.player;
      const items = this.enemies.items;
      const farX = this.viewW / 2 + 360, farY = this.viewH / 2 + 360;
      const kd = Math.exp(-7 * dt);
      const alive = this.state === 'playing';
      for (let i = 0; i < items.length; i++) {
        const e = items[i];
        if (e.dead) continue;
        if (e.flash > 0) e.flash -= dt;
        if (e.spawnT > 0) e.spawnT -= dt;
        let dx = pl.x - e.x, dy = pl.y - e.y;
        const d = Math.hypot(dx, dy) || 1;
        dx /= d;
        dy /= d;
        let mx = dx, my = dy, spd = e.spd;
        if (!alive) {
          // The player is gone: the swarm drifts away.
          mx = -dx;
          my = -dy;
          spd *= 0.4;
        } else {
          switch (e.ai) {
            case 'dash':
              e.timer -= dt;
              if (e.st === 0) {
                if (d < 260 && e.timer <= 0) {
                  e.st = 1;
                  e.timer = 0.65;
                }
              } else if (e.st === 1) {
                spd = 0;
                if (e.timer > 0.22) {
                  e.lx = dx;
                  e.ly = dy;
                }
                if (e.timer <= 0) {
                  e.st = 2;
                  e.timer = 0.45;
                  if (d < 420) sfx('dash');
                }
              } else {
                mx = e.lx;
                my = e.ly;
                spd = 370 * this.stage.spd;
                if (this.frameNo % 3 === 0) this.particle(e.x, e.y, 0, 0, 0.3, 9, e.def.color, 0.7);
                if (e.timer <= 0) {
                  e.st = 0;
                  e.timer = U.rand(1.4, 2.2);
                }
              }
              break;
            case 'ranged':
              if (d < 170) {
                mx = -dx;
                my = -dy;
                spd *= 0.75;
              } else if (d < 250) {
                mx = -dy * e.dir;
                my = dx * e.dir;
                spd *= 0.55;
              }
              e.timer -= dt;
              if (e.timer <= 0) {
                e.timer = U.rand(2.2, 3.2);
                if (d < 440) {
                  this.enemyShot(e.x, e.y, Math.atan2(dy, dx), 150, e.dmg * 0.85, e.def.color, 5);
                  e.flash = 0.06;
                  sfx('eshot');
                }
              }
              break;
            case 'bomb':
              if (e.st === 0 && d < 58) {
                e.st = 1;
                e.timer = 0.75;
              }
              if (e.st === 1) {
                spd = 0;
                e.timer -= dt;
                if (e.timer <= 0) {
                  // Self-destruct: hurts you and anything else nearby.
                  e.dead = true;
                  this.explode(e.x, e.y, 78, e.dmg, 30 * this.timeMul(), '#ff4040', 0.6);
                  continue;
                }
              }
              break;
            case 'weave': {
              const w = Math.sin(this.t * 3.2 + e.phase) * 0.9;
              mx = dx - dy * w;
              my = dy + dx * w;
              const m = Math.hypot(mx, my) || 1;
              mx /= m;
              my /= m;
              break;
            }
            case 'line':
              mx = e.lx;
              my = e.ly;
              break;
          }
        }
        e.x += (mx * spd + e.kbx) * dt;
        e.y += (my * spd + e.kby) * dt;
        e.kbx *= kd;
        e.kby *= kd;
        if (spd > 0) e.ang = Math.atan2(my, mx);
        else e.ang = Math.atan2(dy, dx);

        // Never sit inside the player.
        const minD = e.r + pl.r;
        const ex = e.x - pl.x, ey = e.y - pl.y;
        const d2 = ex * ex + ey * ey;
        if (d2 < minD * minD && d2 > 0.01) {
          const dd = Math.sqrt(d2);
          e.x = pl.x + (ex / dd) * minD;
          e.y = pl.y + (ey / dd) * minD;
        }

        // Left far behind: wrap around ahead of the player.
        if (Math.abs(e.x - this.cam.x) > farX || Math.abs(e.y - this.cam.y) > farY) {
          if (e.ai === 'line' || !alive) {
            e.dead = true;
            continue;
          }
          this.spawnPoint();
          e.x = this.sp.x;
          e.y = this.sp.y;
          e.spawnT = 0;
        }
      }
    }

    buildGrid() {
      this.grid.clear();
      const items = this.enemies.items;
      for (let i = 0; i < items.length; i++) if (!items[i].dead) this.grid.add(items[i]);
    }

    // Enemies push each other apart (half of them each frame).
    separate() {
      const items = this.enemies.items, near = this.near;
      for (let i = this.frameNo & 1; i < items.length; i += 2) {
        const e = items[i];
        if (e.dead) continue;
        this.grid.near(e.x, e.y, e.r + 22, near);
        for (let j = 0; j < near.length; j++) {
          const o = near[j];
          if (o === e || o.dead) continue;
          const dx = e.x - o.x, dy = e.y - o.y, rr = (e.r + o.r) * 0.9;
          const d2 = dx * dx + dy * dy;
          if (d2 < rr * rr && d2 > 0.0001) {
            const d = Math.sqrt(d2);
            const push = ((rr - d) / d) * 0.5;
            const we = o.mass / (e.mass + o.mass);
            e.x += dx * push * we * 2;
            e.y += dy * push * we * 2;
            o.x -= dx * push * (1 - we) * 2;
            o.y -= dy * push * (1 - we) * 2;
          }
        }
      }
      // Bosses shove the small fry aside.
      for (let b = 0; b < this.bosses.length; b++) {
        const boss = this.bosses[b];
        this.grid.near(boss.x, boss.y, boss.r + 30, near);
        for (let j = 0; j < near.length; j++) {
          const o = near[j];
          const dx = o.x - boss.x, dy = o.y - boss.y, rr = boss.r + o.r;
          const d2 = dx * dx + dy * dy;
          if (d2 < rr * rr && d2 > 0.0001) {
            const d = Math.sqrt(d2);
            o.x = boss.x + (dx / d) * rr;
            o.y = boss.y + (dy / d) * rr;
          }
        }
      }
    }

    updateBoss(b, dt) {
      const pl = this.player, d = b.def;
      if (b.flash > 0) b.flash -= dt;
      b.spin += dt * (b.enraged ? 2.4 : 1.4);
      let dx = pl.x - b.x, dy = pl.y - b.y;
      const dist = Math.hypot(dx, dy) || 1;
      dx /= dist;
      dy /= dist;
      const kd = Math.exp(-6 * dt);
      b.x += b.kbx * dt;
      b.y += b.kby * dt;
      b.kbx *= kd;
      b.kby *= kd;

      if (this.state !== 'playing') return;
      if (b.entry > 0) {
        b.entry -= dt;
        b.x += dx * b.spd * 1.6 * dt;
        b.y += dy * b.spd * 1.6 * dt;
        return;
      }
      if (!b.enraged && b.hp < b.maxHp * 0.5) {
        b.enraged = true;
        this.events.banner('ENRAGED', d.name, d.color, 1.6);
        sfx('roar');
        this.shake = 10;
      }
      const rage = b.enraged ? 1.3 : 1;

      if (!b.atk) {
        b.x += dx * b.spd * rage * dt;
        b.y += dy * b.spd * rage * dt;
        b.cool -= dt;
        if (b.cool <= 0) {
          let a;
          do a = U.pick(d.attacks);
          while (a === b.lastAtk && d.attacks.length > 1);
          b.atk = b.lastAtk = a;
          b.atkT = 0;
          b.fired = 0;
          b.shotT = 0;
          b.lx = dx;
          b.ly = dy;
        }
      } else {
        b.atkT += dt;
        let done = false;
        switch (b.atk) {
          case 'ring': {
            const waves = d.shape === 'eclipse' || b.enraged ? 2 : 1;
            if (b.fired < waves && b.atkT >= 0.7 + b.fired * 0.45) {
              const n = Math.round(d.ring * (b.enraged ? 1.2 : 1));
              const off = b.fired * (Math.PI / n);
              for (let i = 0; i < n; i++) this.enemyShot(b.x, b.y, off + (i / n) * TAU, 150, b.dmg * 0.7, d.color, 7);
              b.fired++;
              sfx('eshot');
              this.shock(b.x, b.y, b.r + 40, d.color, 0.35);
            }
            done = b.atkT > 0.8 + waves * 0.45;
            break;
          }
          case 'spiral':
            b.x += dx * b.spd * 0.3 * dt;
            b.y += dy * b.spd * 0.3 * dt;
            if (b.atkT > 0.5) {
              b.shotT -= dt;
              while (b.shotT <= 0) {
                b.shotT += 0.1 / rage;
                for (let k = 0; k < d.arms; k++) this.enemyShot(b.x, b.y, b.spinAng + (k / d.arms) * TAU, 140, b.dmg * 0.6, d.color, 6);
                b.spinAng += 0.26;
              }
              if (this.frameNo % 6 === 0) sfx('eshot');
            }
            done = b.atkT > 3.0;
            break;
          case 'charge':
            if (b.atkT < 0.85) {
              if (b.atkT < 0.6) {
                b.lx = dx;
                b.ly = dy;
              }
            } else if (b.atkT < 1.5) {
              if (!b.fired) {
                b.fired = 1;
                sfx('dash');
                sfx('roar');
              }
              b.x += b.lx * 560 * rage * dt;
              b.y += b.ly * 560 * rage * dt;
              if (this.frameNo % 2 === 0) this.particle(b.x, b.y, 0, 0, 0.5, b.r * 1.2, d.color, 0.5);
            } else {
              done = true;
              this.shock(b.x, b.y, 90, d.color, 0.4);
              this.shake = Math.max(this.shake, 8);
            }
            break;
          case 'summon':
            if (!b.fired && b.atkT >= 0.5) {
              b.fired = 1;
              const n = b.enraged ? 10 : 7;
              for (let i = 0; i < n; i++) {
                const a = (i / n) * TAU;
                const e = this.spawnEnemy(d.minion, false, b.x + Math.cos(a) * (b.r + 30), b.y + Math.sin(a) * (b.r + 30));
                e.kbx = Math.cos(a) * 200;
                e.kby = Math.sin(a) * 200;
              }
              this.shock(b.x, b.y, b.r + 60, d.color, 0.4);
              sfx('roar');
            }
            done = b.atkT > 0.9;
            break;
        }
        if (done) {
          b.atk = null;
          b.cool = d.cool / rage;
        }
      }

      // Never let it fall far behind.
      if (dist > 900) {
        this.spawnPoint(Math.atan2(-dy, -dx) + Math.PI);
        b.x = this.sp.x;
        b.y = this.sp.y;
      }
    }

    enemyShot(x, y, ang, spd, dmg, color, r) {
      if (this.ebullets.items.length > 400) return;
      const b = this.ebullets.get();
      b.x = x;
      b.y = y;
      b.vx = Math.cos(ang) * spd;
      b.vy = Math.sin(ang) * spd;
      b.dmg = dmg;
      b.color = color;
      b.r = r;
      b.life = 6;
    }

    updateEnemyBullets(dt) {
      const pl = this.player, items = this.ebullets.items;
      const playing = this.state === 'playing';
      for (let i = 0; i < items.length; i++) {
        const b = items[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.life -= dt;
        if (b.life <= 0) {
          b.dead = true;
          continue;
        }
        if (playing) {
          const rr = b.r + pl.r * 0.65;
          if (U.dist2(b.x, b.y, pl.x, pl.y) < rr * rr) {
            b.dead = true;
            this.hurtPlayer(b.dmg);
          }
        }
      }
    }

    /* ---------------- damage ---------------- */

    hurt(e, dmg, kx, ky, kb, quiet) {
      if (e.dead) return;
      let crit = false;
      if (Math.random() < 0.08) {
        dmg *= 2;
        crit = true;
      }
      this.dmgDealt += Math.min(dmg, Math.max(0, e.hp));
      e.hp -= dmg;
      e.flash = 0.07;
      if (kb && (kx || ky)) {
        const m = Math.hypot(kx, ky) || 1;
        const k = kb / (e.mass || 1);
        e.kbx += (kx / m) * k;
        e.kby += (ky / m) * k;
      }
      if (!quiet) {
        if (this.settings.numbers && this.texts.items.length < 46) this.text(e.x, e.y - e.r, Math.round(dmg), crit ? '#ffe23d' : '#ffffff', crit);
        sfx('hit');
      }
      if (e.hp <= 0) this.kill(e);
    }

    kill(e) {
      if (e.dead) return;
      e.dead = true;
      if (e.boss) return this.bossDown(e);
      this.kills++;
      this.combo++;
      this.comboT = 2.4;
      if (this.combo > this.bestCombo) this.bestCombo = this.combo;
      if (this.combo % 100 === 0) {
        // A little gold for every hundred in a row; a fanfare at milestones.
        const bonus = Math.round(4 * this.stats.gold);
        this.gold += bonus;
        if (this.combo === 100 || this.combo === 250 || this.combo % 500 === 0) {
          this.events.combo(this.combo);
          sfx('frenzy');
        }
      }
      const c = e.def.color;
      this.dropGem(e.x, e.y, e.xp * (e.elite ? 25 : 1) * (1 + this.stageIdx * 0.15) * (1 + this.t / 600));
      if (e.elite) {
        for (let i = 0; i < 6; i++) this.dropPickup('coin', e.x + U.rand(-20, 20), e.y + U.rand(-20, 20));
        if (Math.random() < 0.5) this.dropPickup('heart', e.x, e.y);
        this.burst(e.x, e.y, c, this.lowQ ? 16 : 30, 320);
        this.shock(e.x, e.y, 80, c, 0.35);
        sfx('boom');
        this.shake = Math.max(this.shake, 6);
      } else {
        if (Math.random() < 0.03) this.dropPickup('coin', e.x, e.y);
        if (this.rareCd <= 0) {
          const r = Math.random();
          let kind = null;
          if (r < 0.006) kind = 'heart';
          else if (r < 0.009) kind = 'magnet';
          else if (r < 0.0115) kind = 'bomb';
          if (kind) {
            this.dropPickup(kind, e.x, e.y);
            this.rareCd = 12;
          }
        }
        this.burst(e.x, e.y, c, this.lowQ ? 4 : 8, 170);
      }
      sfx('pop');
      if (e.ai === 'split') {
        const n = e.elite ? 6 : 3;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU + Math.random();
          const m = this.spawnEnemy(e.elite ? 'drone' : 'mite', false, e.x + Math.cos(a) * 8, e.y + Math.sin(a) * 8);
          m.kbx = Math.cos(a) * 240;
          m.kby = Math.sin(a) * 240;
          m.spawnT = 0;
        }
      }
      // A bomber shot down still goes off, but only hurts its friends.
      if (e.ai === 'bomb') this.blasts.push({ x: e.x, y: e.y, t: 0.12, r: 70, dmg: 30 * this.timeMul(), color: '#ff4040' });
    }

    bossDown(b) {
      const i = this.bosses.indexOf(b);
      if (i >= 0) this.bosses.splice(i, 1);
      this.bossesKilled++;
      this.bossClearT = this.t;
      this.kills++;
      this.events.bossDead(b);
      sfx('bigboom');
      this.slow = 0.2;
      this.hitStop = 0.12;
      this.flash = 0.9;
      this.shake = 26;
      SS.host.haptic(80);
      this.burst(b.x, b.y, b.def.color, this.lowQ ? 50 : 110, 520);
      this.burst(b.x, b.y, '#ffffff', this.lowQ ? 20 : 40, 380);
      for (let k = 0; k < 4; k++) this.shock(b.x, b.y, 140 + k * 90, k % 2 ? '#ffffff' : b.def.color, 0.5 + k * 0.15);
      // Clear the board of enemy bullets.
      for (const eb of this.ebullets.items) eb.dead = true;
      if (b.final) {
        // The run ends here, so the boss's gold goes straight in the bank.
        this.gold += b.def.gold * this.stats.gold;
        this.won = true;
        this.state = 'won';
        this.endT = 3.2;
        this.events.banner('VICTORY', this.stage.name + ' cleared', '#ffd23d', 3);
        setTimeout(() => sfx('victory'), 600);
        for (const e of this.enemies.items) if (!e.dead) {
          e.dead = true;
          this.burst(e.x, e.y, e.def.color, 3, 150);
        }
        SS.audio.music('menu');
      } else {
        for (let k = 0; k < 10; k++) this.dropGem(b.x + U.rand(-40, 40), b.y + U.rand(-40, 40), b.def.xp / 10);
        for (let k = 0; k < b.def.gold; k++) this.dropPickup('coin', b.x + U.rand(-60, 60), b.y + U.rand(-60, 60));
        this.dropPickup('chest', b.x, b.y);
        this.dropPickup('heart', b.x + 24, b.y + 10);
        this.events.banner(b.def.name.toUpperCase(), 'Destroyed', b.def.color, 2);
        if (!this.bosses.length) SS.audio.music('play');
      }
    }

    // Damage everything in a circle. pdmg hurts the player, edmg the enemies.
    explode(x, y, r, pdmg, edmg, color, shake) {
      const stamp = ++this.stampSeq;
      this.shock(x, y, r, color, 0.35);
      this.burst(x, y, color, this.lowQ ? 10 : 22, r * 3.2);
      this.burst(x, y, '#ffffff', this.lowQ ? 4 : 8, r * 2);
      sfx('boom');
      this.shake = Math.max(this.shake, 8 * (shake || 1));
      if (edmg > 0) {
        const near = this.grid.near(x, y, r + 30, this.near2);
        for (let i = 0; i < near.length; i++) {
          const e = near[i];
          if (e.dead || e.stampBlast === stamp) continue;
          const rr = r + e.r;
          if (U.dist2(x, y, e.x, e.y) < rr * rr) {
            e.stampBlast = stamp;
            this.hurt(e, edmg, e.x - x, e.y - y, 260);
          }
        }
        for (let i = 0; i < this.bosses.length; i++) {
          const b = this.bosses[i];
          if (U.dist2(x, y, b.x, b.y) < (r + b.r) * (r + b.r)) this.hurt(b, edmg, 0, 0, 0);
        }
      }
      if (pdmg > 0 && this.state === 'playing') {
        const pl = this.player, rr = r + pl.r;
        if (U.dist2(x, y, pl.x, pl.y) < rr * rr) this.hurtPlayer(pdmg);
      }
    }

    updateBlasts(dt) {
      for (let i = this.blasts.length - 1; i >= 0; i--) {
        const b = this.blasts[i];
        b.t -= dt;
        if (b.t <= 0) {
          this.blasts.splice(i, 1);
          this.explode(b.x, b.y, b.r, 0, b.dmg, b.color, 0.4);
        }
      }
    }

    hurtPlayer(dmg) {
      const pl = this.player;
      if (pl.inv > 0 || this.state !== 'playing') return;
      const d = Math.max(1, Math.round(dmg - this.stats.armor));
      pl.hp -= d;
      pl.inv = 0.7;
      this.hurtT = 0.5;
      this.shake = Math.min(18, this.shake + 7);
      sfx('hurt');
      SS.host.haptic(40);
      this.text(pl.x, pl.y - 20, '-' + d, '#ff4f6d', true);
      if (pl.hp <= 0) {
        if (pl.revive) {
          pl.revive = false;
          pl.hp = pl.maxHp * 0.5;
          pl.inv = 2.5;
          this.flash = 0.8;
          this.events.banner('SECOND WIND', '', '#ffd23d', 2);
          sfx('evolve');
          this.explode(pl.x, pl.y, 240, 0, 500 * this.stage.hp, '#ffd23d', 1.5);
        } else {
          this.die();
        }
      }
    }

    heal(n) {
      const pl = this.player;
      const before = pl.hp;
      pl.hp = Math.min(pl.maxHp, pl.hp + n);
      const got = Math.round(pl.hp - before);
      if (got >= 1) this.text(pl.x, pl.y - 22, '+' + got, '#5dff7a', false);
    }

    die() {
      const pl = this.player;
      pl.hp = 0;
      this.state = 'dying';
      this.endT = 2.0;
      this.slow = 0.25;
      this.flash = 0.6;
      this.shake = 22;
      sfx('death');
      SS.host.haptic(120);
      this.burst(pl.x, pl.y, this.hero.color, 60, 420);
      this.burst(pl.x, pl.y, '#ffffff', 24, 300);
      this.shock(pl.x, pl.y, 200, this.hero.color, 0.8);
      SS.audio.music('menu');
    }

    // Quitting from the pause menu ends the run where it stands.
    abandon() {
      this.quitted = true;
      this.finish();
    }

    finish() {
      this.state = 'over';
      this.input.x = this.input.y = 0;
      this.stick.on = false;
      this.events.end({
        won: this.won,
        quit: this.quitted,
        damage: Math.round(this.dmgDealt),
        time: this.t,
        kills: this.kills,
        level: this.level,
        gold: Math.round(this.gold),
        bosses: this.bossesKilled,
        combo: this.bestCombo,
        stage: this.stageIdx,
        hero: this.hero.id,
        weapons: this.weapons.map((w) => ({ id: w.id, lvl: w.lvl, evo: w.evo })),
      });
    }

    contactDamage() {
      const pl = this.player;
      if (pl.inv > 0) return;
      const near = this.grid.near(pl.x, pl.y, pl.r + 40, this.near);
      for (let i = 0; i < near.length; i++) {
        const e = near[i];
        if (e.dead || e.spawnT > 0.1) continue;
        const rr = e.r + pl.r + 1.5;
        if (U.dist2(e.x, e.y, pl.x, pl.y) < rr * rr) {
          this.hurtPlayer(e.dmg);
          return;
        }
      }
      for (let i = 0; i < this.bosses.length; i++) {
        const b = this.bosses[i];
        const rr = b.r * 0.9 + pl.r;
        if (U.dist2(b.x, b.y, pl.x, pl.y) < rr * rr) {
          this.hurtPlayer(b.dmg);
          return;
        }
      }
    }

    /* ---------------- weapons ---------------- */

    updateWeapons(dt) {
      for (let i = 0; i < this.weapons.length; i++) {
        const w = this.weapons[i];
        const def = WEAPONS[w.id];
        const s = w.evo ? def.evo : def.levels[w.lvl - 1];
        this['w_' + w.id](w, s, dt);
      }
    }

    // Up to n nearest enemies within range (bosses included), nearest first.
    nearest(n, range, out) {
      out.length = 0;
      const pl = this.player, r2 = range * range;
      const best = this._bestD || (this._bestD = []);
      best.length = 0;
      const consider = (e) => {
        if (e.dead || e.spawnT > 0.2) return;
        let d = U.dist2(e.x, e.y, pl.x, pl.y);
        if (d > r2) return;
        if (e.boss) d *= 0.2; // a boss in range counts as the nearest thing
        if (out.length === n && d >= best[n - 1]) return;
        let i = out.length < n ? out.length : n - 1;
        while (i > 0 && best[i - 1] > d) {
          if (i < n) {
            best[i] = best[i - 1];
            out[i] = out[i - 1];
          }
          i--;
        }
        best[i] = d;
        out[i] = e;
      };
      const items = this.enemies.items;
      for (let i = 0; i < items.length; i++) consider(items[i]);
      for (let i = 0; i < this.bosses.length; i++) consider(this.bosses[i]);
      return out;
    }

    // Aim at the nearest enemy, or straight ahead if there's nothing close.
    aimAngle(w) {
      const pl = this.player;
      const t = this.nearest(1, 380, w.targets);
      if (t.length) return Math.atan2(t[0].y - pl.y, t[0].x - pl.x);
      return pl.face;
    }

    shoot(kind, sprite, x, y, ang, spd, dmg, pierce, life, r) {
      const s = this.shots.get();
      s.kind = kind;
      s.sprite = sprite;
      s.x = x;
      s.y = y;
      s.ang = ang;
      s.spd = spd;
      s.vx = Math.cos(ang) * spd;
      s.vy = Math.sin(ang) * spd;
      s.dmg = dmg;
      s.pierce = pierce;
      s.life = life;
      s.r = r;
      s.scale = 1;
      s.hits.length = 0;
      s.target = null;
      s.spin = 0;
      s.out = true;
      s.dist = 0;
      s.range = 0;
      s.spiral = false;
      return s;
    }

    w_bolt(w, s, dt) {
      const pl = this.player, st = this.stats;
      w.t -= dt;
      if (w.t <= 0) {
        const n = s.n + st.amount;
        const targets = this.nearest(n, 520, w.targets);
        if (!targets.length) {
          w.t = 0.15;
        } else {
          w.t = s.cd * st.cd;
          w.burst = n;
          w.burstT = 0;
          w.bi = 0;
        }
      }
      if (w.burst > 0) {
        w.burstT -= dt;
        while (w.burst > 0 && w.burstT <= 0) {
          w.burstT += w.evo ? 0.03 : 0.07;
          w.burst--;
          let t = w.targets[w.bi % Math.max(1, w.targets.length)];
          w.bi++;
          if (!t || t.dead) t = this.nearest(1, 520, this.near2)[0];
          const ang = t ? Math.atan2(t.y - pl.y, t.x - pl.x) : pl.face;
          const spr = w.evo ? art.shot.lance : art.shot.bolt;
          const shot = this.shoot('bolt', spr, pl.x, pl.y, ang + U.rand(-0.12, 0.12), (w.evo ? 640 : 430) * st.projSpeed,
            s.dmg * st.might, s.pierce, w.evo ? 1.2 : 1.5, (w.evo ? 8 : 6) * st.area);
          shot.target = t || null;
          shot.scale = Math.sqrt(st.area);
          sfx(w.evo ? 'lance' : 'bolt');
        }
      }
    }

    w_orbit(w, s, dt) {
      const pl = this.player, st = this.stats;
      w.a += s.spin * dt;
      const n = s.n + st.amount;
      let rad = s.rad * st.area;
      if (w.evo) rad *= 1 + 0.3 * Math.sin(this.t * 2.2);
      const br = (w.evo ? 15 : 10) * st.area;
      w.n = n;
      w.rad = rad;
      w.br = br;
      const near = this.near;
      for (let i = 0; i < n; i++) {
        const a = w.a + (i / n) * TAU;
        const bx = pl.x + Math.cos(a) * rad, by = pl.y + Math.sin(a) * rad;
        this.grid.near(bx, by, br + 30, near);
        for (let j = 0; j < near.length; j++) this.orbitHit(near[j], bx, by, br, s, pl);
        for (let j = 0; j < this.bosses.length; j++) this.orbitHit(this.bosses[j], bx, by, br, s, pl);
      }
    }

    orbitHit(e, bx, by, br, s, pl) {
      if (e.dead || e.cdOrbit > this.t) return;
      const rr = br + e.r;
      if (U.dist2(bx, by, e.x, e.y) >= rr * rr) return;
      e.cdOrbit = this.t + 0.42;
      this.hurt(e, s.dmg * this.stats.might, e.x - pl.x, e.y - pl.y, 130);
      this.particle(bx, by, U.rand(-60, 60), U.rand(-60, 60), 0.25, 8, WEAPONS.orbit.color, 1);
    }

    w_nova(w, s, dt) {
      const st = this.stats;
      w.t -= dt;
      if (w.t <= 0) {
        w.t = s.cd * st.cd;
        w.burst = 1 + st.amount;
        w.burstT = 0;
      }
      if (w.burst > 0) {
        w.burstT -= dt;
        if (w.burstT <= 0) {
          w.burst--;
          w.burstT = 0.28;
          const f = this.fx.get();
          f.kind = 'nova';
          f.x = this.player.x;
          f.y = this.player.y;
          f.r = 0;
          f.max = s.rad * st.area;
          f.life = f.maxLife = 0.5;
          f.dmg = s.dmg * st.might;
          f.kb = s.kb;
          f.stamp = ++this.stampSeq;
          f.color = w.evo ? '#ffb03d' : WEAPONS.nova.color;
          f.width = w.evo ? 14 : 8;
          sfx('nova');
          if (s.heal) this.heal(s.heal);
        }
      }
    }

    w_chain(w, s, dt) {
      const st = this.stats;
      w.t -= dt;
      if (w.t > 0) return;
      w.t = s.cd * st.cd;
      const n = 1 + st.amount;
      let any = false;
      for (let i = 0; i < n; i++) any = this.lightning(s.dmg * st.might, s.jumps, 320, 160, w.evo) || any;
      if (s.sky) {
        for (let i = 0; i < s.sky; i++) {
          const items = this.enemies.items;
          if (!items.length) break;
          const e = items[(Math.random() * items.length) | 0];
          if (e.dead || Math.abs(e.x - this.cam.x) > this.viewW / 2 || Math.abs(e.y - this.cam.y) > this.viewH / 2) continue;
          this.skyStrike(e.x, e.y, s.dmg * st.might * 1.4, 50 * st.area);
          any = true;
        }
      }
      if (any) sfx('zap');
      else w.t = 0.2;
    }

    lightning(dmg, jumps, range, jumpRange, evo) {
      const pl = this.player;
      const stamp = ++this.stampSeq;
      // Start on one of the three nearest enemies, for variety.
      const first = this.nearest(3, range, this.near2);
      if (!first.length) return false;
      let cur = first[(Math.random() * first.length) | 0];
      const f = this.fx.get();
      f.kind = 'zap';
      f.life = f.maxLife = 0.22;
      f.color = evo ? '#e0d8ff' : WEAPONS.chain.color;
      f.pts.length = 0;
      this.zigzag(f.pts, pl.x, pl.y, cur.x, cur.y);
      cur.stampChain = stamp;
      this.hurt(cur, dmg, cur.x - pl.x, cur.y - pl.y, 60);
      for (let j = 0; j < jumps; j++) {
        const near = this.grid.near(cur.x, cur.y, jumpRange, this.near);
        let best = null, bd = jumpRange * jumpRange;
        for (let i = 0; i < near.length; i++) {
          const e = near[i];
          if (e.dead || e.stampChain === stamp) continue;
          const d = U.dist2(e.x, e.y, cur.x, cur.y);
          if (d < bd) {
            bd = d;
            best = e;
          }
        }
        if (!best) {
          for (let i = 0; i < this.bosses.length; i++) {
            const b = this.bosses[i];
            if (b.stampChain !== stamp && U.dist2(b.x, b.y, cur.x, cur.y) < jumpRange * jumpRange * 2) best = b;
          }
        }
        if (!best) break;
        this.zigzag(f.pts, cur.x, cur.y, best.x, best.y);
        best.stampChain = stamp;
        this.hurt(best, dmg, best.x - cur.x, best.y - cur.y, 60);
        cur = best;
      }
      return true;
    }

    zigzag(pts, x0, y0, x1, y1) {
      const segs = 5;
      const dx = x1 - x0, dy = y1 - y0;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;
      pts.push(NaN, NaN); // pen up
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const j = i === 0 || i === segs ? 0 : U.rand(-1, 1) * Math.min(18, len * 0.15);
        pts.push(x0 + dx * t + nx * j, y0 + dy * t + ny * j);
      }
    }

    skyStrike(x, y, dmg, r) {
      const f = this.fx.get();
      f.kind = 'zap';
      f.life = f.maxLife = 0.25;
      f.color = '#ffffff';
      f.pts.length = 0;
      this.zigzag(f.pts, x + U.rand(-30, 30), y - 420, x, y);
      this.explode(x, y, r, 0, dmg, '#b9a8ff', 0.3);
    }

    w_spray(w, s, dt) {
      const pl = this.player, st = this.stats;
      w.t -= dt;
      if (w.t > 0) return;
      w.t = s.cd * st.cd;
      const base = this.aimAngle(w);
      const dmg = s.dmg * st.might, spd = 470 * st.projSpeed, r = 5 * st.area;
      if (!w.evo) {
        const n = s.n + st.amount;
        const spread = s.spread * (1 + 0.12 * st.amount);
        for (let i = 0; i < n; i++) {
          const a = base + (n === 1 ? 0 : -spread / 2 + (spread * i) / (n - 1));
          this.shoot('shard', art.shot.shard, pl.x, pl.y, a, spd * U.rand(0.95, 1.05), dmg, s.pierce, 0.62, r).scale = Math.sqrt(st.area);
        }
      } else {
        const n = s.n + st.amount * 2;
        w.rot += 0.21;
        for (let i = 0; i < n; i++) {
          this.shoot('shard', art.shot.prism, pl.x, pl.y, w.rot + (i / n) * TAU, spd, dmg, s.pierce, 0.7, r * 1.2).scale = Math.sqrt(st.area);
        }
        for (let i = -1; i <= 1; i++) this.shoot('shard', art.shot.prism, pl.x, pl.y, base + i * 0.15, spd * 1.1, dmg, s.pierce, 0.7, r * 1.2);
      }
      sfx('shard');
    }

    w_mine(w, s, dt) {
      const pl = this.player, st = this.stats;
      w.t -= dt;
      if (w.t > 0) return;
      w.t = s.cd * st.cd;
      const n = s.n + st.amount;
      for (let i = 0; i < n; i++) {
        if (this.mines.items.length >= 16) {
          // Too many out: the oldest goes off now.
          const old = this.mines.items[0];
          if (old && !old.dead) this.detonate(old);
        }
        const m = this.mines.get();
        const a = Math.random() * TAU, d = n > 1 ? U.rand(20, 60) : U.rand(0, 14);
        m.x = pl.x + Math.cos(a) * d;
        m.y = pl.y + Math.sin(a) * d;
        m.arm = 0.45;
        m.life = 10;
        m.dmg = s.dmg * st.might;
        m.blast = s.blast * st.area;
        m.evo = w.evo;
        m.pull = (s.pull || 0) * st.area;
        m.t = Math.random() * 3;
      }
      sfx('drop');
    }

    updateMines(dt) {
      const items = this.mines.items, near = this.near;
      for (let i = 0; i < items.length; i++) {
        const m = items[i];
        if (m.dead) continue;
        m.t += dt;
        m.arm -= dt;
        m.life -= dt;
        if (m.life <= 0) {
          this.detonate(m);
          continue;
        }
        if (m.arm > 0) continue;
        const trig = 16 + (m.evo ? 10 : 0);
        this.grid.near(m.x, m.y, trig + 30, near);
        let hit = false;
        for (let j = 0; j < near.length && !hit; j++) {
          const e = near[j];
          if (!e.dead && U.dist2(e.x, e.y, m.x, m.y) < (trig + e.r) * (trig + e.r)) hit = true;
        }
        for (let j = 0; j < this.bosses.length && !hit; j++) {
          const b = this.bosses[j];
          if (U.dist2(b.x, b.y, m.x, m.y) < (trig + b.r) * (trig + b.r)) hit = true;
        }
        if (hit) this.detonate(m);
      }
    }

    detonate(m) {
      m.dead = true;
      if (m.evo) {
        const f = this.fx.get();
        f.kind = 'hole';
        f.x = m.x;
        f.y = m.y;
        f.life = f.maxLife = 1.4;
        f.pull = m.pull;
        f.dmg = m.dmg;
        f.blast = m.blast;
        f.tick = 0;
        sfx('nova');
      } else {
        this.explode(m.x, m.y, m.blast, 0, m.dmg, WEAPONS.mine.color, 0.4);
      }
    }

    w_beam(w, s, dt) {
      const pl = this.player, st = this.stats;
      w.t -= dt;
      if (w.t > 0) return;
      const n = s.n + st.amount;
      const targets = this.nearest(n, 460, w.targets);
      if (!targets.length) {
        w.t = 0.2;
        return;
      }
      w.t = s.cd * st.cd;
      for (let i = 0; i < n; i++) {
        const t = targets[i % targets.length];
        let ang = Math.atan2(t.y - pl.y, t.x - pl.x);
        if (i >= targets.length) ang += (i - targets.length + 1) * 0.5;
        this.fireBeam(pl.x, pl.y, ang, s.len * st.area, s.width * st.area, s.dmg * st.might, s.heal || 0, w.evo);
      }
      sfx('beam');
    }

    fireBeam(x, y, ang, len, width, dmg, heal, evo) {
      const stamp = ++this.stampSeq;
      const dx = Math.cos(ang), dy = Math.sin(ang);
      const f = this.fx.get();
      f.kind = 'beam';
      f.x = x;
      f.y = y;
      f.x2 = x + dx * len;
      f.y2 = y + dy * len;
      f.width = width;
      f.life = f.maxLife = 0.3;
      f.color = evo ? '#ff9db0' : WEAPONS.beam.color;
      let healed = 0;
      const check = (e) => {
        if (e.dead || e.stampBeam === stamp) return;
        const px = e.x - x, py = e.y - y;
        const t = U.clamp(px * dx + py * dy, 0, len);
        const qx = x + dx * t - e.x, qy = y + dy * t - e.y;
        const rr = width / 2 + e.r;
        if (qx * qx + qy * qy < rr * rr) {
          e.stampBeam = stamp;
          this.hurt(e, dmg, dx, dy, 90);
          if (heal && healed < 5) {
            healed++;
            this.player.hp = Math.min(this.player.maxHp, this.player.hp + heal);
          }
        }
      };
      const near = this.near2;
      for (let d = 0; d <= len; d += 48) {
        this.grid.near(x + dx * d, y + dy * d, 30 + width, near);
        for (let i = 0; i < near.length; i++) check(near[i]);
      }
      for (let i = 0; i < this.bosses.length; i++) check(this.bosses[i]);
      for (let i = 0; i < 6; i++) {
        const d = Math.random() * len;
        this.particle(x + dx * d, y + dy * d, U.rand(-50, 50), U.rand(-50, 50), 0.35, 8, f.color, 1);
      }
    }

    w_disc(w, s, dt) {
      const pl = this.player, st = this.stats;
      w.t -= dt;
      if (w.t > 0) return;
      w.t = s.cd * st.cd;
      const n = s.n + st.amount;
      const base = this.aimAngle(w);
      for (let i = 0; i < n; i++) {
        const a = w.evo ? base + (i / n) * TAU : base + (i - (n - 1) / 2) * 0.55;
        const shot = this.shoot('disc', w.evo ? art.shot.comet : art.shot.disc, pl.x, pl.y, a, (w.evo ? 420 : 380) * st.projSpeed,
          s.dmg * st.might, 9999, 5, (w.evo ? 14 : 10) * st.area);
        shot.range = s.range * st.area;
        shot.spiral = w.evo;
        shot.scale = st.area;
      }
      sfx('disc');
    }

    updateShots(dt) {
      const items = this.shots.items, near = this.near, pl = this.player;
      for (let i = 0; i < items.length; i++) {
        const s = items[i];
        if (s.dead) continue;
        s.life -= dt;
        if (s.life <= 0) {
          s.dead = true;
          continue;
        }
        if (s.kind === 'bolt') {
          const t = s.target;
          if (t && !t.dead) {
            const want = Math.atan2(t.y - s.y, t.x - s.x);
            const diff = U.angleDiff(s.ang, want);
            const turn = 7 * dt;
            s.ang += U.clamp(diff, -turn, turn);
            s.vx = Math.cos(s.ang) * s.spd;
            s.vy = Math.sin(s.ang) * s.spd;
          }
        } else if (s.kind === 'disc') {
          s.spin += dt * 16;
          if (s.out) {
            if (s.spiral) {
              s.ang += 2.4 * dt;
              s.vx = Math.cos(s.ang) * s.spd;
              s.vy = Math.sin(s.ang) * s.spd;
            }
            s.dist += s.spd * dt;
            if (s.dist >= s.range) {
              s.out = false;
              s.hits.length = 0;
            }
          } else {
            const dx = pl.x - s.x, dy = pl.y - s.y;
            const d = Math.hypot(dx, dy) || 1;
            if (d < 18) {
              s.dead = true;
              continue;
            }
            const sp = s.spd * 1.25;
            s.vx += ((dx / d) * sp - s.vx) * Math.min(1, dt * 8);
            s.vy += ((dy / d) * sp - s.vy) * Math.min(1, dt * 8);
          }
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.kind !== 'disc') s.ang = Math.atan2(s.vy, s.vx);

        this.grid.near(s.x, s.y, s.r + 30, near);
        for (let j = 0; j < near.length; j++) {
          if (this.shotHit(s, near[j])) break;
        }
        if (!s.dead) for (let j = 0; j < this.bosses.length; j++) if (this.shotHit(s, this.bosses[j])) break;
      }
    }

    shotHit(s, e) {
      if (e.dead || s.dead) return s.dead;
      const rr = s.r + e.r;
      if (U.dist2(s.x, s.y, e.x, e.y) >= rr * rr) return false;
      if (s.hits.indexOf(e.id) >= 0) return false;
      s.hits.push(e.id);
      this.hurt(e, s.dmg, s.vx, s.vy, s.kind === 'disc' ? 90 : 60);
      this.particle(s.x, s.y, -s.vx * 0.2 + U.rand(-40, 40), -s.vy * 0.2 + U.rand(-40, 40), 0.25, 7, '#ffffff', 1);
      if (--s.pierce <= 0) {
        s.dead = true;
        return true;
      }
      return false;
    }

    /* ---------------- effects ---------------- */

    updateFx(dt) {
      const items = this.fx.items, near = this.near;
      for (let i = 0; i < items.length; i++) {
        const f = items[i];
        if (f.dead) continue;
        f.life -= dt;
        if (f.life <= 0) {
          if (f.kind === 'hole') this.explode(f.x, f.y, f.blast, 0, f.dmg, '#c06bff', 0.6);
          f.dead = true;
          continue;
        }
        if (f.kind === 'nova') {
          f.x = this.player.x;
          f.y = this.player.y;
          f.r = f.max * U.easeOutCubic(1 - f.life / f.maxLife);
          this.grid.near(f.x, f.y, f.r + 30, near);
          for (let j = 0; j < near.length; j++) this.novaHit(f, near[j]);
          for (let j = 0; j < this.bosses.length; j++) this.novaHit(f, this.bosses[j]);
        } else if (f.kind === 'hole') {
          f.tick -= dt;
          const doTick = f.tick <= 0;
          if (doTick) f.tick = 0.25;
          this.grid.near(f.x, f.y, f.pull + 20, near);
          for (let j = 0; j < near.length; j++) {
            const e = near[j];
            if (e.dead) continue;
            const dx = f.x - e.x, dy = f.y - e.y;
            const d = Math.hypot(dx, dy) || 1;
            if (d > f.pull) continue;
            const pull = 260 * (1 - d / f.pull) + 40;
            e.x += (dx / d) * pull * dt;
            e.y += (dy / d) * pull * dt;
            if (doTick && d < 60) this.hurt(e, f.dmg * 0.12, 0, 0, 0);
          }
          if (this.frameNo % 2 === 0) {
            const a = Math.random() * TAU, r = f.pull * U.rand(0.5, 1);
            this.particle(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r, -Math.cos(a) * r * 2, -Math.sin(a) * r * 2, 0.45, 8, '#c06bff', 1);
          }
        }
      }
    }

    novaHit(f, e) {
      if (e.dead || e.stampNova === f.stamp) return;
      const d = Math.sqrt(U.dist2(f.x, f.y, e.x, e.y));
      if (d - e.r > f.r) return;
      e.stampNova = f.stamp;
      this.hurt(e, f.dmg, e.x - f.x, e.y - f.y, f.kb);
    }

    shock(x, y, r, color, life) {
      const f = this.fx.get();
      f.kind = 'shock';
      f.x = x;
      f.y = y;
      f.max = r;
      f.color = color;
      f.life = f.maxLife = life;
    }

    particle(x, y, vx, vy, life, size, color, alpha) {
      const cap = this.lowQ ? 260 : 650;
      if (this.particles.items.length >= cap) return;
      const p = this.particles.get();
      p.x = x;
      p.y = y;
      p.vx = vx;
      p.vy = vy;
      p.life = p.max = life;
      p.size = size;
      p.color = color;
      p.alpha = alpha === undefined ? 1 : alpha;
    }

    burst(x, y, color, n, speed) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU, v = speed * (0.25 + Math.random() * 0.75);
        this.particle(x, y, Math.cos(a) * v, Math.sin(a) * v, U.rand(0.3, 0.7), U.rand(6, 13), color, 1);
      }
    }

    text(x, y, str, color, big) {
      const t = this.texts.get();
      t.x = x + U.rand(-6, 6);
      t.y = y;
      t.str = String(str);
      t.color = color;
      t.big = big;
      t.life = t.max = big ? 0.9 : 0.6;
    }

    updateParticles(dt) {
      const items = this.particles.items;
      const drag = Math.exp(-3.2 * dt);
      for (let i = 0; i < items.length; i++) {
        const p = items[i];
        p.life -= dt;
        if (p.life <= 0) {
          p.dead = true;
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= drag;
        p.vy *= drag;
      }
      const tx = this.texts.items;
      for (let i = 0; i < tx.length; i++) {
        const t = tx[i];
        t.life -= dt;
        t.y -= 34 * dt;
        if (t.life <= 0) t.dead = true;
      }
    }

    /* ---------------- pickups ---------------- */

    dropGem(x, y, value) {
      if (this.gemCount > 260) {
        // Too many on the floor: fold this one into a gem close by.
        const items = this.pickups.items;
        let best = null, bd = Infinity;
        for (let tries = 0; tries < 10; tries++) {
          const g = items[(Math.random() * items.length) | 0];
          if (!g || g.dead || g.kind !== 'gem' || g.mag) continue;
          const d = U.dist2(g.x, g.y, x, y);
          if (d < bd) {
            bd = d;
            best = g;
          }
        }
        if (best) {
          best.value += value;
          best.tier = gemTier(best.value);
          return;
        }
      }
      const p = this.dropPickup('gem', x, y);
      p.value = value;
      p.tier = gemTier(value);
      this.gemCount++;
    }

    dropPickup(kind, x, y) {
      const p = this.pickups.get();
      p.kind = kind;
      p.x = x;
      p.y = y;
      const a = Math.random() * TAU, v = kind === 'gem' ? U.rand(0, 40) : U.rand(40, 120);
      p.vx = Math.cos(a) * v;
      p.vy = Math.sin(a) * v;
      p.mag = false;
      p.spd = 0;
      p.t = Math.random() * 6;
      p.age = 0;
      p.value = 1;
      p.tier = 0;
      return p;
    }

    updatePickups(dt) {
      const pl = this.player, items = this.pickups.items;
      const R = this.stats ? this.stats.magnet : 70;
      const R2 = R * R;
      const playing = this.state === 'playing';
      const drag = Math.exp(-5 * dt);
      for (let i = 0; i < items.length; i++) {
        const p = items[i];
        p.t += dt;
        p.age += dt;
        if (!p.mag) {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= drag;
          p.vy *= drag;
          if (!playing) continue;
          const reach2 = p.kind === 'chest' ? 60 * 60 : R2;
          // Shards left lying around for a while find their own way back.
          const homing = p.kind === 'gem' && (this.magnetT > 0 || p.age > 20);
          if (homing || U.dist2(p.x, p.y, pl.x, pl.y) < reach2) {
            p.mag = true;
            p.spd = -120; // a little hop away, then it flies in
          }
        } else {
          p.spd = Math.min(1100, p.spd + 1900 * dt);
          const dx = pl.x - p.x, dy = pl.y - p.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d < pl.r + 8 && playing) {
            p.dead = true;
            this.collect(p);
            continue;
          }
          const step = Math.min(d, p.spd * dt);
          p.x += (dx / d) * step;
          p.y += (dy / d) * step;
        }
      }
    }

    collect(p) {
      const pl = this.player;
      switch (p.kind) {
        case 'gem':
          this.gemCount--;
          this.addXp(p.value);
          sfx('gem');
          break;
        case 'coin':
          this.gold += p.value * this.stats.gold;
          sfx('coin');
          break;
        case 'heart':
          this.heal(30);
          sfx('heal');
          this.burst(pl.x, pl.y, '#ff4f6d', 12, 160);
          break;
        case 'magnet':
          this.magnetT = 1.5;
          for (const g of this.pickups.items) if (g.kind === 'gem' && !g.mag) {
            g.mag = true;
            g.spd = -80;
          }
          sfx('chest');
          this.shock(pl.x, pl.y, 260, '#9d8cff', 0.5);
          break;
        case 'bomb': {
          sfx('bigboom');
          this.flash = 1;
          this.shake = 20;
          SS.host.haptic(70);
          const hw = this.viewW / 2 + 20, hh = this.viewH / 2 + 20;
          for (const e of this.enemies.items) {
            if (!e.dead && Math.abs(e.x - this.cam.x) < hw && Math.abs(e.y - this.cam.y) < hh) this.hurt(e, 1e9, 0, 0, 0, true);
          }
          for (const b of this.bosses.slice()) this.hurt(b, b.maxHp * 0.06, 0, 0, 0);
          this.shock(pl.x, pl.y, 500, '#ff7a3d', 0.7);
          break;
        }
        case 'chest':
          this.chestPending++;
          this.burst(pl.x, pl.y, '#ffd23d', 30, 300);
          break;
      }
    }

    addXp(v) {
      this.xp += v * this.stats.xp;
      while (this.xp >= this.need) {
        this.xp -= this.need;
        this.level++;
        this.need = xpNeed(this.level);
        this.pending++;
      }
    }

    /* ---------------- level up ---------------- */

    openLevelUp() {
      const chest = this.chestPending > 0;
      this.state = 'levelup';
      this.choices = this.rollChoices(chest);
      this.events.levelUp(this.choices, chest);
    }

    canEvolve(w) {
      return !w.evo && w.lvl >= 5 && (this.passives[WEAPONS[w.id].pair] || 0) > 0;
    }

    rollChoices(chest) {
      const opts = [];
      const owned = {};
      for (const w of this.weapons) {
        owned[w.id] = true;
        if (this.canEvolve(w)) opts.push({ kind: 'evo', id: w.id, w: 1000 });
        else if (!w.evo && w.lvl < 5) opts.push({ kind: 'weapon', id: w.id, w: 3 });
      }
      if (this.weapons.length < MAX_WEAPONS) for (const id in WEAPONS) if (!owned[id]) opts.push({ kind: 'weapon', id, w: 1.7 });
      const pcount = Object.keys(this.passives).length;
      for (const id in PASSIVES) {
        const lv = this.passives[id] || 0;
        if (lv > 0 && lv < PASSIVES[id].max) opts.push({ kind: 'passive', id, w: 2.2 });
        else if (lv === 0 && pcount < MAX_PASSIVES) opts.push({ kind: 'passive', id, w: 1.4 });
      }
      // A chest always offers an upgrade to something you own if it can.
      if (chest) for (const o of opts) if (o.kind !== 'evo' && (owned[o.id] || this.passives[o.id])) o.w *= 3;
      const picks = [];
      while (picks.length < 3 && opts.length) {
        const o = U.weighted(opts);
        picks.push(o);
        opts.splice(opts.indexOf(o), 1);
      }
      if (picks.length < 3) picks.push({ kind: 'heal' });
      if (picks.length < 3) picks.push({ kind: 'gold' });
      return picks.map((o) => this.describe(o));
    }

    describe(o) {
      const c = { kind: o.kind, id: o.id };
      if (o.kind === 'evo') {
        const d = WEAPONS[o.id];
        c.name = d.evo.name;
        c.tag = 'EVOLUTION';
        c.text = d.evo.text;
        c.icon = art.icon(o.id, { evo: true });
        c.color = '#ffd23d';
      } else if (o.kind === 'weapon') {
        const d = WEAPONS[o.id];
        const w = this.weapons.find((x) => x.id === o.id);
        const lv = w ? w.lvl + 1 : 1;
        c.name = d.name;
        c.tag = w ? 'LV ' + lv : 'NEW WEAPON';
        c.text = d.levels[lv - 1].text;
        if (lv === 5) c.text += ' Max level. Add ' + PASSIVES[d.pair].name + ' to evolve it.';
        c.icon = art.icon(o.id);
        c.color = d.color;
        c.lv = lv;
      } else if (o.kind === 'passive') {
        const d = PASSIVES[o.id];
        const lv = (this.passives[o.id] || 0) + 1;
        c.name = d.name;
        c.tag = lv > 1 ? 'LV ' + lv : 'NEW';
        c.text = d.text;
        const evolves = Object.keys(WEAPONS).find((k) => WEAPONS[k].pair === o.id);
        if (lv === 1 && evolves && this.weapons.some((w) => w.id === evolves && !w.evo)) c.text += ' Evolves ' + WEAPONS[evolves].name + '.';
        c.icon = art.icon(o.id);
        c.color = d.color;
        c.lv = lv;
      } else if (o.kind === 'heal') {
        c.name = 'Restore';
        c.tag = 'BONUS';
        c.text = 'Heal 40% of your health.';
        c.icon = art.icon('heal');
        c.color = '#ff4f6d';
      } else {
        c.name = 'Gold Cache';
        c.tag = 'BONUS';
        c.text = '+25 gold.';
        c.icon = art.icon('gold');
        c.color = '#ffcc33';
      }
      return c;
    }

    reroll() {
      if (this.rerolls <= 0 || this.state !== 'levelup') return null;
      this.rerolls--;
      this.choices = this.rollChoices(this.chestPending > 0);
      return this.choices;
    }

    choose(i) {
      const c = this.choices && this.choices[i];
      if (!c || this.state !== 'levelup') return;
      const pl = this.player;
      if (c.kind === 'evo') {
        const w = this.weapons.find((x) => x.id === c.id);
        w.evo = true;
        w.t = 0;
        sfx('evolve');
        this.flash = 0.7;
        this.events.banner('EVOLVED', c.name, '#ffd23d', 2.2);
        this.shock(pl.x, pl.y, 260, '#ffd23d', 0.7);
        this.burst(pl.x, pl.y, '#ffd23d', 50, 420);
      } else if (c.kind === 'weapon') {
        const w = this.weapons.find((x) => x.id === c.id);
        if (w) w.lvl++;
        else this.addWeapon(c.id);
        sfx('pick');
      } else if (c.kind === 'passive') {
        this.passives[c.id] = (this.passives[c.id] || 0) + 1;
        this.recalc();
        sfx('pick');
      } else if (c.kind === 'heal') {
        this.heal(pl.maxHp * 0.4);
        sfx('heal');
      } else {
        this.gold += 25;
        sfx('coin');
      }
      if (this.chestPending > 0) this.chestPending--;
      else this.pending--;
      this.choices = null;
      if (this.pending > 0 || this.chestPending > 0) {
        this.openLevelUp();
      } else {
        this.state = 'playing';
        this.player.inv = Math.max(this.player.inv, 0.8);
        this.events.resume();
      }
    }

    pause() {
      if (this.state === 'playing') {
        this.state = 'paused';
        this.input.x = this.input.y = 0;
        this.stick.on = false;
        return true;
      }
      return false;
    }

    unpause() {
      if (this.state === 'paused') this.state = 'playing';
    }

    quit() {
      this.state = 'menu';
      this.bosses.length = 0;
      for (const p of [this.enemies, this.shots, this.ebullets, this.pickups, this.particles, this.texts, this.fx, this.mines]) p.clear();
      this.blasts.length = 0;
      SS.audio.music('menu');
    }

    /* ---------------- drawing ---------------- */

    render() {
      const ctx = this.ctx, k = this.k, cw = this.canvas.width, ch = this.canvas.height;
      let sx = 0, sy = 0;
      if (this.shake > 0.2) {
        sx = (Math.random() * 2 - 1) * this.shake;
        sy = (Math.random() * 2 - 1) * this.shake;
      }
      const camX = this.cam.x + sx / this.zoom * 0.5, camY = this.cam.y + sy / this.zoom * 0.5;
      const ox = cw / 2 - camX * k, oy = ch / 2 - camY * k;
      this.ox = ox;
      this.oy = oy;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.fillStyle = this.stage.bg;
      ctx.fillRect(0, 0, cw, ch);
      ctx.setTransform(k, 0, 0, k, ox, oy);

      const x0 = camX - this.viewW / 2 - 40, x1 = camX + this.viewW / 2 + 40;
      const y0 = camY - this.viewH / 2 - 40, y1 = camY + this.viewH / 2 + 40;
      this.vx0 = x0;
      this.vx1 = x1;
      this.vy0 = y0;
      this.vy1 = y1;

      this.drawGround(ctx, x0, x1, y0, y1);
      if (this.state === 'menu') {
        this.drawMenuScene(ctx);
        return;
      }
      this.drawPickups(ctx);
      this.drawMines(ctx);
      this.drawUnderFx(ctx);
      this.drawEnemies(ctx);
      this.drawBosses(ctx);
      this.drawPlayer(ctx);
      ctx.globalCompositeOperation = 'lighter';
      this.drawShots(ctx);
      this.drawEnemyBullets(ctx);
      this.drawParticles(ctx);
      this.drawFx(ctx);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      this.drawTexts(ctx);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      this.drawScreen(ctx, cw, ch);
    }

    inView(x, y, r) {
      return x + r > this.vx0 && x - r < this.vx1 && y + r > this.vy0 && y - r < this.vy1;
    }

    drawGround(ctx, x0, x1, y0, y1) {
      const st = this.stage;
      const beat = SS.audio.beat();
      const s = 64;
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = st.grid;
      ctx.globalAlpha = 0.13 + beat * 0.08;
      ctx.beginPath();
      for (let x = Math.floor(x0 / s) * s; x <= x1; x += s) {
        ctx.moveTo(x, y0);
        ctx.lineTo(x, y1);
      }
      for (let y = Math.floor(y0 / s) * s; y <= y1; y += s) {
        ctx.moveTo(x0, y);
        ctx.lineTo(x1, y);
      }
      ctx.stroke();
      const S = 320;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.22 + beat * 0.14;
      ctx.beginPath();
      for (let x = Math.floor(x0 / S) * S; x <= x1; x += S) {
        ctx.moveTo(x, y0);
        ctx.lineTo(x, y1);
      }
      for (let y = Math.floor(y0 / S) * S; y <= y1; y += S) {
        ctx.moveTo(x0, y);
        ctx.lineTo(x1, y);
      }
      ctx.stroke();

      // Scattered scenery, fixed to the floor.
      ctx.globalAlpha = 0.8;
      const D = 150;
      const decor = art.decor;
      for (let cx = Math.floor(x0 / D); cx <= Math.floor(x1 / D); cx++) {
        for (let cy = Math.floor(y0 / D); cy <= Math.floor(y1 / D); cy++) {
          const h = U.hash2(cx, cy);
          if (h > 0.42) continue;
          const spr = decor[Math.floor(h * 1000) % decor.length];
          const px = cx * D + U.hash2(cy, cx) * D, py = cy * D + U.hash2(cx + 7, cy - 3) * D;
          ctx.drawImage(spr.c, px - spr.w / 2, py - spr.h / 2, spr.w, spr.h);
        }
      }

      // A pool of light around the player.
      if (this.player && this.state !== 'menu') {
        const g = art.dot(this.hero.color);
        ctx.globalAlpha = 0.1;
        const R = 230;
        ctx.drawImage(g, this.player.x - R, this.player.y - R, R * 2, R * 2);
      }
      ctx.globalAlpha = 1;
    }

    drawMenuScene(ctx) {
      // Drifting shards behind the title screen.
      const t = this.menuT;
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 26; i++) {
        const h = U.hash2(i, 99);
        const x = this.cam.x + (U.hash2(i, 1) - 0.5) * this.viewW * 1.2 + Math.sin(t * 0.3 + i) * 30;
        const y = this.cam.y + (((U.hash2(i, 2) + t * 0.02 * (0.5 + h)) % 1) - 0.5) * this.viewH * 1.2;
        const spr = art.gem[i % 4];
        const s = 1 + h * 1.5;
        ctx.globalAlpha = 0.35 + h * 0.4;
        ctx.drawImage(spr.c, x - (spr.w * s) / 2, y - (spr.h * s) / 2, spr.w * s, spr.h * s);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }

    drawRot(spr, x, y, ang, scale) {
      const k = this.k * (scale || 1);
      const c = Math.cos(ang) * k, s = Math.sin(ang) * k;
      this.ctx.setTransform(c, s, -s, c, this.ox + x * this.k, this.oy + y * this.k);
      this.ctx.drawImage(spr.c, -spr.w / 2, -spr.h / 2, spr.w, spr.h);
    }

    resetTransform() {
      this.ctx.setTransform(this.k, 0, 0, this.k, this.ox, this.oy);
    }

    drawPickups(ctx) {
      const items = this.pickups.items;
      for (let i = 0; i < items.length; i++) {
        const p = items[i];
        if (!this.inView(p.x, p.y, 20)) continue;
        let spr;
        switch (p.kind) {
          case 'gem': spr = art.gem[p.tier]; break;
          case 'coin': spr = art.coin; break;
          case 'heart': spr = art.heart; break;
          case 'magnet': spr = art.magnet; break;
          case 'bomb': spr = art.bomb; break;
          case 'chest': spr = art.chest; break;
        }
        const bob = p.mag ? 0 : Math.sin(p.t * 4) * 2;
        if (p.kind === 'chest' || p.kind === 'heart' || p.kind === 'magnet' || p.kind === 'bomb') {
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.35 + Math.sin(p.t * 5) * 0.15;
          const g = art.dot(p.kind === 'chest' ? '#ffd23d' : p.kind === 'heart' ? '#ff4f6d' : p.kind === 'magnet' ? '#9d8cff' : '#ff7a3d');
          const R = p.kind === 'chest' ? 50 : 26;
          ctx.drawImage(g, p.x - R, p.y - R + bob, R * 2, R * 2);
          ctx.globalAlpha = 1;
          ctx.globalCompositeOperation = 'source-over';
        }
        ctx.drawImage(spr.c, p.x - spr.w / 2, p.y - spr.h / 2 + bob, spr.w, spr.h);
      }
    }

    drawMines(ctx) {
      const items = this.mines.items;
      for (let i = 0; i < items.length; i++) {
        const m = items[i];
        if (!this.inView(m.x, m.y, 20)) continue;
        this.drawRot(m.evo ? art.mineEvo : art.mine, m.x, m.y, m.t * 1.5, 1);
        const armed = m.arm <= 0;
        const blink = armed ? 0.5 + 0.5 * Math.sin(m.t * 10) : 0.25;
        this.resetTransform();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = blink;
        const g = art.dot(m.evo ? '#c06bff' : '#ff7a3d');
        ctx.drawImage(g, m.x - 10, m.y - 10, 20, 20);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      }
    }

    // Telegraphs and black holes, drawn under the enemies.
    drawUnderFx(ctx) {
      const items = this.fx.items;
      for (let i = 0; i < items.length; i++) {
        const f = items[i];
        if (f.kind !== 'hole') continue;
        const t = 1 - f.life / f.maxLife;
        const r = 26 + Math.sin(t * Math.PI) * 14;
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.6;
        const g = art.dot('#c06bff');
        ctx.drawImage(g, f.x - f.pull, f.y - f.pull, f.pull * 2, f.pull * 2);
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(f.x, f.y, r, 0, TAU);
        ctx.fillStyle = '#05000a';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#e2b8ff';
        ctx.stroke();
      }
      // Bomber fuses and dasher wind-ups.
      const en = this.enemies.items;
      for (let i = 0; i < en.length; i++) {
        const e = en[i];
        if (e.dead || e.st !== 1 || !this.inView(e.x, e.y, 90)) continue;
        if (e.ai === 'bomb') {
          const p = 1 - e.timer / 0.75;
          ctx.globalAlpha = 0.15 + 0.25 * (Math.sin(p * 40) * 0.5 + 0.5);
          ctx.beginPath();
          ctx.arc(e.x, e.y, 78, 0, TAU);
          ctx.fillStyle = '#ff4040';
          ctx.fill();
          ctx.globalAlpha = 0.8;
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#ff4040';
          ctx.beginPath();
          ctx.arc(e.x, e.y, 78 * p, 0, TAU);
          ctx.stroke();
        } else if (e.ai === 'dash') {
          ctx.globalAlpha = 0.35;
          ctx.lineWidth = e.r * 1.2;
          ctx.strokeStyle = e.def.color;
          ctx.beginPath();
          ctx.moveTo(e.x, e.y);
          ctx.lineTo(e.x + e.lx * 180, e.y + e.ly * 180);
          ctx.stroke();
        }
      }
      for (let i = 0; i < this.bosses.length; i++) {
        const b = this.bosses[i];
        if (b.atk === 'charge' && b.atkT < 0.85) {
          ctx.globalAlpha = 0.25 + 0.2 * Math.sin(b.atkT * 30);
          ctx.lineWidth = b.r * 1.6;
          ctx.strokeStyle = b.def.color;
          ctx.beginPath();
          ctx.moveTo(b.x, b.y);
          const len = 364 * (b.enraged ? 1.3 : 1);
          ctx.lineTo(b.x + b.lx * len, b.y + b.ly * len);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }

    drawEnemies(ctx) {
      const items = this.enemies.items;
      const gold = art.dot('#ffd23d');
      for (let i = 0; i < items.length; i++) {
        const e = items[i];
        if (e.dead || !this.inView(e.x, e.y, e.r * 2)) continue;
        const spr = e.flash > 0 ? art.enemyFlash[e.type] : art.enemy[e.type];
        const scale = e.elite ? 1.45 : 1;
        const alpha = e.spawnT > 0 ? 1 - e.spawnT / 0.35 : 1;
        if (e.elite) {
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.5 * alpha;
          const R = e.r * 3;
          ctx.drawImage(gold, e.x - R, e.y - R, R * 2, R * 2);
          ctx.globalCompositeOperation = 'source-over';
        }
        ctx.globalAlpha = alpha;
        if (e.def.rotate || e.elite) {
          this.drawRot(spr, e.x, e.y, e.def.rotate ? e.ang : this.t * 2, scale);
          this.resetTransform();
        } else {
          const w = spr.w * scale, h = spr.h * scale;
          ctx.drawImage(spr.c, e.x - w / 2, e.y - h / 2, w, h);
        }
        if (e.ai === 'ranged' && e.timer < 0.45 && !e.dead) {
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 1 - e.timer / 0.45;
          const g = art.dot(e.def.color);
          ctx.drawImage(g, e.x - 16, e.y - 16, 32, 32);
          ctx.globalCompositeOperation = 'source-over';
        }
      }
      ctx.globalAlpha = 1;
    }

    drawBosses(ctx) {
      for (let i = 0; i < this.bosses.length; i++) {
        const b = this.bosses[i];
        const d = b.def;
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.45 + (b.enraged ? 0.25 * Math.sin(this.t * 12) : 0);
        const g = art.dot(d.color);
        const R = b.r * 2.8;
        ctx.drawImage(g, b.x - R, b.y - R, R * 2, R * 2);
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
        // Spinning outer ring.
        ctx.lineWidth = 3;
        ctx.strokeStyle = d.color;
        ctx.globalAlpha = 0.8;
        for (let k = 0; k < 6; k++) {
          const a = b.spin + (k / 6) * TAU;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r + 14, a, a + 0.6);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        const tele = b.atk && b.atkT < 0.7 && b.atk !== 'charge';
        const pulse = tele ? 1 + 0.08 * Math.sin(b.atkT * 40) : 1;
        const spr = b.flash > 0 ? art.bossFlash[b.bossId] : art.boss[b.bossId];
        this.drawRot(spr, b.x, b.y, b.spin * 0.4, pulse);
        this.resetTransform();
      }
    }

    drawPlayer(ctx) {
      const pl = this.player;
      if (this.state === 'dying' || this.state === 'over') return;
      // Orbit blades.
      for (const w of this.weapons) {
        if (w.id !== 'orbit' || !w.n) continue;
        const spr = w.evo ? art.shot.saw : art.shot.blade;
        const sc = w.br / (w.evo ? 15 : 10);
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < w.n; i++) {
          const a = w.a + (i / w.n) * TAU;
          this.drawRot(spr, pl.x + Math.cos(a) * w.rad, pl.y + Math.sin(a) * w.rad, w.evo ? this.t * 12 : a + Math.PI / 2, sc);
        }
        ctx.globalCompositeOperation = 'source-over';
        this.resetTransform();
      }
      const blink = pl.inv > 0 && this.t > 1.3 && Math.floor(this.t * 18) % 2 === 0;
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.6;
      const g = art.dot(this.hero.color);
      ctx.drawImage(g, pl.x - 34, pl.y - 34, 68, 68);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = blink ? 0.35 : 1;
      this.drawRot(art.hero[this.hero.id], pl.x, pl.y, pl.face, 1);
      this.resetTransform();
      ctx.globalAlpha = 1;

      // Health bar under the player.
      const w = 34, h = 4.5, bx = pl.x - w / 2, by = pl.y + 22;
      const f = U.clamp(pl.hp / pl.maxHp, 0, 1);
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(bx - 1, by - 1, w + 2, h + 2);
      ctx.fillStyle = f > 0.5 ? '#5dff7a' : f > 0.25 ? '#ffd23d' : '#ff4f6d';
      ctx.fillRect(bx, by, w * f, h);

      // A sweeping ring when a magnet is picked up.
      if (this.magnetT > 0) {
        ctx.globalAlpha = Math.min(0.5, this.magnetT);
        ctx.strokeStyle = '#9d8cff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pl.x, pl.y, 40 + (1.5 - this.magnetT) * 300, 0, TAU);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }

    drawShots(ctx) {
      const items = this.shots.items;
      for (let i = 0; i < items.length; i++) {
        const s = items[i];
        if (s.dead || !this.inView(s.x, s.y, 40)) continue;
        const fade = s.kind === 'shard' && s.life < 0.15 ? s.life / 0.15 : 1;
        ctx.globalAlpha = fade;
        this.drawRot(s.sprite, s.x, s.y, s.kind === 'disc' ? s.spin : s.ang, s.scale);
      }
      this.resetTransform();
      ctx.globalAlpha = 1;
    }

    drawEnemyBullets(ctx) {
      const items = this.ebullets.items;
      for (let i = 0; i < items.length; i++) {
        const b = items[i];
        if (!this.inView(b.x, b.y, 20)) continue;
        const R = b.r * 2.4;
        ctx.drawImage(art.orb(b.color), b.x - R, b.y - R, R * 2, R * 2);
      }
    }

    drawParticles(ctx) {
      const items = this.particles.items;
      for (let i = 0; i < items.length; i++) {
        const p = items[i];
        if (!this.inView(p.x, p.y, p.size)) continue;
        const t = p.life / p.max;
        ctx.globalAlpha = t * p.alpha;
        const s = p.size * (0.4 + t * 0.6);
        ctx.drawImage(art.dot(p.color), p.x - s, p.y - s, s * 2, s * 2);
      }
      ctx.globalAlpha = 1;
    }

    drawFx(ctx) {
      const items = this.fx.items;
      for (let i = 0; i < items.length; i++) {
        const f = items[i];
        const t = f.life / f.maxLife;
        if (f.kind === 'nova') {
          ctx.globalAlpha = t;
          ctx.lineWidth = f.width * (0.5 + t);
          ctx.strokeStyle = f.color;
          ctx.beginPath();
          ctx.arc(f.x, f.y, Math.max(1, f.r), 0, TAU);
          ctx.stroke();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#ffffff';
          ctx.stroke();
        } else if (f.kind === 'shock') {
          const r = f.max * U.easeOutCubic(1 - t);
          ctx.globalAlpha = t * 0.9;
          ctx.lineWidth = 2 + t * 6;
          ctx.strokeStyle = f.color;
          ctx.beginPath();
          ctx.arc(f.x, f.y, Math.max(1, r), 0, TAU);
          ctx.stroke();
        } else if (f.kind === 'zap') {
          ctx.globalAlpha = t;
          this.polyline(ctx, f.pts);
          ctx.lineWidth = 7;
          ctx.strokeStyle = f.color;
          ctx.stroke();
          ctx.lineWidth = 2.2;
          ctx.strokeStyle = '#ffffff';
          ctx.stroke();
        } else if (f.kind === 'beam') {
          ctx.globalAlpha = t;
          ctx.beginPath();
          ctx.moveTo(f.x, f.y);
          ctx.lineTo(f.x2, f.y2);
          ctx.lineWidth = f.width * (0.6 + t * 0.8);
          ctx.strokeStyle = f.color;
          ctx.stroke();
          ctx.lineWidth = f.width * 0.35 * t + 1;
          ctx.strokeStyle = '#ffffff';
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }

    polyline(ctx, pts) {
      ctx.beginPath();
      let pen = false;
      for (let i = 0; i < pts.length; i += 2) {
        const x = pts[i], y = pts[i + 1];
        if (x !== x) {
          pen = false;
          continue;
        }
        if (!pen) {
          ctx.moveTo(x, y);
          pen = true;
        } else ctx.lineTo(x, y);
      }
    }

    drawTexts(ctx) {
      const items = this.texts.items;
      if (!items.length) return;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let pass = 0; pass < 2; pass++) {
        ctx.font = pass ? '800 15px Orbitron, sans-serif' : '700 11px Orbitron, sans-serif';
        for (let i = 0; i < items.length; i++) {
          const t = items[i];
          if (!!t.big !== !!pass || !this.inView(t.x, t.y, 30)) continue;
          const a = Math.min(1, (t.life / t.max) * 2);
          ctx.globalAlpha = a;
          ctx.fillStyle = 'rgba(0,0,0,0.7)';
          ctx.fillText(t.str, t.x + 1, t.y + 1.5);
          ctx.fillStyle = t.color;
          ctx.fillText(t.str, t.x, t.y);
        }
      }
      ctx.globalAlpha = 1;
    }

    // Screen-space layer: boss pointer and the joystick.
    drawScreen(ctx, cw, ch) {
      const dpr = this.dpr;
      for (let i = 0; i < this.bosses.length; i++) {
        const b = this.bosses[i];
        if (this.inView(b.x, b.y, -b.r)) continue;
        const sx = this.ox + b.x * this.k, sy = this.oy + b.y * this.k;
        const cx = cw / 2, cy = ch / 2;
        const a = Math.atan2(sy - cy, sx - cx);
        const m = 34 * dpr;
        const c = Math.cos(a), s = Math.sin(a);
        const d = Math.min((cw / 2 - m) / Math.max(1e-4, Math.abs(c)), (ch / 2 - m) / Math.max(1e-4, Math.abs(s)));
        const px = cx + c * d, py = cy + s * d;
        ctx.setTransform(c * dpr, s * dpr, -s * dpr, c * dpr, px, py);
        ctx.beginPath();
        ctx.moveTo(14, 0);
        ctx.lineTo(-8, 10);
        ctx.lineTo(-8, -10);
        ctx.closePath();
        ctx.globalAlpha = 0.6 + 0.4 * Math.sin(this.t * 8);
        ctx.fillStyle = b.def.color;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
      }
      const st = this.stick;
      if (st.on && this.state === 'playing') {
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 2 * dpr;
        ctx.strokeStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(st.bx * dpr, st.by * dpr, 52 * dpr, 0, TAU);
        ctx.stroke();
        ctx.globalAlpha = 0.5;
        ctx.fillStyle = this.hero.color;
        ctx.beginPath();
        ctx.arc(st.kx * dpr, st.ky * dpr, 22 * dpr, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  }

  SS.Game = Game;
  SS.xpNeed = xpNeed;
  SS.RUN_LENGTH = RUN_LENGTH;
})(window.SS = window.SS || {});
