// Scenes: chapters 14-20, the epilogue and the end credits.
import * as THREE from 'three';
import * as F from './fx.js';
import * as A from './actors.js';
import * as SET from './sets.js';
import { sets, fog, setFog, skyDome, SKIES, speak, place, symSprite, frame, frameMove } from './rig.js';
import { PI, TAU, clamp, lerp, smooth, bump, seg, ease, fbm, rng, hash, symbolTex, symbolRingTex, textTex, canvasTex } from './core.js';

const { POSE } = A;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const flashAt = (lt, times, decay = 7) => times.reduce((a, ft) => (lt >= ft && lt < ft + 1.2 ? Math.max(a, Math.exp(-(lt - ft) * decay)) : a), 0);
const GLOOM = { top: 0x141428, horizon: 0x6a4a5a, bottom: 0x1a1418, sun: 0.6, sunDir: [-0.5, 0.05, -0.8], sunColor: 0xff8a60 };

// something small held in an actor's right hand
function inHand(actor, obj) {
  obj.position.set(0, -actor.B.fore - actor.B.limb * 1.6, actor.B.limb * 0.5);
  actor.arms[1].el.add(obj);
  return obj;
}
// a plain stone room lit by candles or a fire
function stoneRoom(parent, o = {}) {
  const R = SET.room(parent, { w: 5, d: 5, h: 3.2, wall: '#6a5e50', floor: '#4a3828', stone: true, ...o });
  return R;
}

// ======================================================================= chapter 14: Lord Malvek's plan
function ch14(ctx) {
  const c = ctx.cue;
  const G = sets(ctx, ['ext', 'lair', 'study', 'woods']);
  fog(ctx, 0x0c0a12, 30, 240);
  // the black fortress among jagged mountains
  skyDome(G.ext, { top: 0x0a0a14, horizon: 0x4a2a3a, bottom: 0x0a0a0e });
  SET.fortress(G.ext, { center: [0, 0, -40], flames: false });
  const fGlow = F.glow(0xff2a40, 30, 0.35);
  fGlow.position.set(0, 30, -48);
  G.ext.add(fGlow);
  SET.point(G.ext, 0xff3048, 30, 60, [0, 20, -26]);
  const gnd = SET.terrain({ size: 300, seg: 60, color: 0x1a181e, color2: 0x24202a, height: (x, z) => fbm(x * 0.03, z * 0.03, 3) * 4 - 1 });
  G.ext.add(gnd);
  G.ext.add(new THREE.HemisphereLight(0x5a5a80, 0x100810, 0.8));
  const moonL = new THREE.DirectionalLight(0x9aa8d0, 1.4);
  moonL.position.set(-30, 40, 40);
  G.ext.add(moonL);
  const bolts = [F.lightning(3, 0xc0b0ff), F.lightning(8, 0xc0b0ff)];
  bolts[0].position.set(-24, 70, -80);
  bolts[1].position.set(30, 70, -90);
  G.ext.add(...bolts);
  const extMist = F.mist({ center: [0, 2, -10], box: [60, 3, 40], count: 80, size: 9, opacity: 0.35, color: 0x1a1424, seed: 6 });
  G.ext.add(extMist);
  // Malvek's chamber
  const LR = SET.lair(G.lair);
  SET.point(G.lair, 0x9a60ff, 8, 9, [1.8, 2.6, 2.8]);
  SET.point(G.lair, 0xff6a80, 2, 6, [-1.5, 1.8, 3.2]);
  G.lair.add(new THREE.HemisphereLight(0x6a5a8a, 0x100810, 0.5));
  const mal = A.malvek();
  G.lair.add(mal.root);
  const fol = [A.follower(41), A.follower(43)];
  fol.forEach((f, i) => { place(f, i ? 1.3 : -1.3, 0, 4.2, PI); G.lair.add(f.root); });
  // Alaric's study in the tower
  stoneRoom(G.study);
  G.study.add(new THREE.HemisphereLight(0xffd8b0, 0x201410, 0.45));
  const dk = SET.desk(1.6, 0.8);
  dk.position.set(0, 0, -1.3);
  G.study.add(dk);
  const pp = SET.papers(9, 5, true);
  pp.position.set(0, 0.79, -1.3);
  G.study.add(pp);
  SET.candle(G.study, 0.6, 0.79, -1.5);
  SET.candle(G.study, -0.65, 0.79, -1.55, 0.8);
  const cl = SET.point(G.study, 0xffb060, 2.5, 7, [0.2, 1.3, -1.7]);
  const arm = SET.armillary(0.9);
  arm.position.set(-0.55, 0.79, -1.45);
  G.study.add(arm);
  for (const x of [-1.9, 1.9]) { const b = SET.bookshelf(1.2, 2.4, x > 0 ? 3 : 4); b.position.set(x, 0, -2.25); G.study.add(b); }
  const alr = A.alaric({ eldoria: true });
  place(alr, 0, 0, -0.45, PI);
  G.study.add(alr.root);
  // the dark woods outside
  skyDome(G.woods, SKIES.night);
  const WF = SET.forest(G.woods, { radius: 26, density: 55, seed: 21, clear: 3, night: true });
  G.woods.add(new THREE.HemisphereLight(0x5a6a90, 0x080a10, 0.9));
  const wmoon = new THREE.DirectionalLight(0x9ab0e0, 0.9);
  wmoon.position.set(-8, 20, 12);
  G.woods.add(wmoon);
  const tower = SET.towerMesh({ r: 3.2, h: 22, wall: 0x6a6460, roof: 0x1a2440, seed: 41, windows: 9, glowTop: 1 });
  tower.position.set(6, 0, -34);
  G.woods.add(tower);
  const spy = A.follower(47);
  place(spy, 0, 0, 0, PI * 0.9);
  G.woods.add(spy.root);
  const token = new THREE.Group();
  SET.cyl(0.07, 0.07, 0.014, SET.std(0x050407, { m: 0.8, r: 0.2 }), 0, 0, 0, token, 20).rotation.x = PI / 2;
  const tokenSym = F.decal(symbolTex(5, '#c090ff', { glow: 14 }), 0.12, { flat: false });
  tokenSym.position.z = 0.01;
  token.add(tokenSym);
  const tokenGlow = F.glow(0x9a4aff, 0.5, 0);
  token.add(tokenGlow);
  const tokenL = new THREE.PointLight(0x9a4aff, 0, 2.5, 1.6);
  token.add(tokenL);
  inHand(spy, token);
  const wMist = F.mist({ center: [0, 0.5, 0], box: [14, 1.2, 14], count: 70, size: 3, opacity: 0.4, color: 0x0e0a16, seed: 12 });
  G.woods.add(wMist);
  return (lt) => {
    const L = ctx.look;
    const set = lt < c('fortress', 4.6) ? 'ext' : lt < c('tower') ? 'lair' : lt < c('token') ? 'study' : 'woods';
    G.show(set);
    if (set === 'ext') {
      setFog(ctx, 0x0c0a12, 30, 240);
      L.bloom = 0.7; L.threshold = 0.6; L.sat = 0.8;
      extMist.set(lt);
      const fl = flashAt(lt, [1.4, 3.9, 6.2], 6);
      bolts[0].set(flashAt(lt, [1.4, 6.2], 6)); bolts[1].set(flashAt(lt, [3.9], 6));
      L.flash = fl * 0.35; L.flashColor = [0.8, 0.8, 1.0];
      ctx.shots(lt, [[0, { p: [0, 3, 34], p2: [0, 6, 18], t: [0, 20, -40], t2: [0, 17, -40], fov: 42 }]]);
      return;
    }
    if (set === 'lair') {
      setFog(ctx, 0x050307, 6, 26);
      L.bloom = 0.8; L.threshold = 0.65; L.tint = [1.0, 0.92, 1.02]; L.sat = 0.9; L.exposure = 1.25;
      LR.signal.set(lt, 0.45 + 0.2 * Math.sin(lt * 6));
      LR.rings.forEach((r, i) => (r.rotation.z = lt * (0.2 + i * 0.15)));
      LR.braziers.forEach((b) => b.set(lt));
      LR.mist.set(lt);
      const turn = smooth(lt, c('orders', 0.2), c('orders', 1.4));
      place(mal, 0, 0, 1.4, PI - turn * PI);
      mal.update(lt, speak(ctx, 'MALVEK', lt, { head: [0, turn > 0.5 ? 0 : 0.45], brow: 0.8, smile: lt > c('atlast') && lt < c('orders') ? 0.4 : 0, armR: lt > c('orders', 1.5) ? POSE.pointR : undefined }));
      fol.forEach((f) => f.update(lt, { kneel: 1, head: [0, 0.35 + bump(lt, c('orders', 5), c('tower')) * 0.2] }));
      ctx.shots(lt, [
        [c('fortress', 4.6), { p: [0.6, 1.6, -0.9], p2: [0.45, 1.5, -0.7], t: [0.15, 1.1, -0.1], fov: 34 }],
        [c('atlast'), () => frameMove(mal, { side: 0.35, dist: 1.4, up: -0.15, fov: 28 }, { dist: 1.1 }, { e: ease.sine })],
        [c('orders'), { p: [-2.4, 1.9, 6.4], p2: [-2.0, 1.8, 6.0], t: [0, 1.2, 2.2], fov: 42 }],
        [c('orders', 3.4), () => frame(mal, { side: -0.4, dist: 1.6, up: -0.25, fov: 30 })],
      ]);
      return;
    }
    if (set === 'study') {
      setFog(ctx, 0x100a08, 6, 20);
      L.bloom = 0.7; L.threshold = 0.72; L.tint = [1.08, 0.98, 0.88];
      cl.intensity = 2.5 * (0.9 + 0.1 * Math.sin(lt * 9) * Math.sin(lt * 5.3));
      arm.userData.rings.forEach((r, i) => (r.rotation.y = lt * (0.5 + i * 0.3)));
      alr.update(lt, speak(ctx, 'ALARIC', lt, { head: [0, lt < c('spy') ? 0.5 : 0.15], brow: -0.6, armR: [-0.6, 0.1, -0.1], elbowR: 0.9, staffGlow: 0.25 }));
      ctx.shots(lt, [
        [c('tower'), { p: [1.9, 1.9, 1.5], p2: [1.5, 1.8, 1.0], t: [0, 1.0, -1.2], fov: 40 }],
        [c('spy'), () => frameMove(alr, { side: -0.3, dist: 1.3, fov: 30 }, { dist: 1.1 })],
      ]);
      return;
    }
    setFog(ctx, 0x06080c, 5, 40);
    L.bloom = 0.85; L.threshold = 0.55; L.tint = [0.92, 0.96, 1.08];
    WF.motes.set(lt); WF.flowers.set(lt); wMist.set(lt);
    const tk = smooth(lt, c('token', 0.2), c('token', 1.4));
    tokenGlow.material.opacity = tk * (0.6 + 0.3 * Math.sin(lt * 5));
    tokenL.intensity = tk * 1.2;
    tokenSym.set(tk);
    spy.update(lt, { armR: [-1.2, 0.1, -0.2], elbowR: 0.8, head: [0, 0.3] });
    const hp = spy.handWorld(1, V());
    ctx.shots(lt, [
      [c('token'), { p: [hp.x + 0.5, hp.y + 0.15, hp.z - 0.6], p2: [hp.x + 0.35, hp.y + 0.1, hp.z - 0.4], t: [hp.x, hp.y, hp.z], fov: 34 }],
      [c('token', 2.8), { p: [-3, 1.6, -3.2], p2: [-2.6, 1.5, -2.6], t: [6, 9, -34], fov: 42 }],
      [c('found'), () => frameMove(spy, { side: 0.3, dist: 1.4, up: -0.15, fov: 30 }, { dist: 1.1 })],
    ]);
  };
}

// ======================================================================= chapter 15: the capture
function ch15(ctx) {
  const c = ctx.cue;
  const G = sets(ctx, ['ext', 'hall', 'woods', 'hide']);
  fog(ctx, 0x0a0c16, 30, 200);
  // the tower under attack
  skyDome(G.ext, SKIES.night);
  SET.towerExterior(G.ext, { night: true });
  G.ext.add(new THREE.HemisphereLight(0x4a5a90, 0x0a0810, 0.6));
  const dome = F.dome({ radius: 12, color: 0xffc040 });
  dome.scale.y = 2.0;
  G.ext.add(dome);
  const darkBolts = [0, 1, 2].map(() => F.beam(0x8a30ff, 0.18));
  G.ext.add(...darkBolts);
  const boltSrc = [V(-26, 3, 30), V(22, 4, 26), V(-6, 2, 40)];
  const boltDst = [V(-7.5, 8, 7.5), V(7, 10, 7.5), V(-1.5, 6, 11.4)];
  const hits = boltDst.map((p) => { const g = F.glow(0xb070ff, 4, 0); g.position.copy(p); G.ext.add(g); return g; });
  // inside: Alaric and the children
  const HALL = SET.towerHall(G.hall);
  G.hall.add(new THREE.HemisphereLight(0xffe0b0, 0x2a1a10, 0.6));
  const alrH = A.alaric({ eldoria: true }), leoH = A.leo(), oliH = A.oliver(), emH = A.emma(), pipH = new A.Pip();
  G.hall.add(alrH.root, leoH.root, oliH.root, emH.root, pipH.root);
  place(alrH, 0, 0, 0.6, 0);
  place(leoH, -0.7, 0, 2.4, PI);
  place(oliH, 0.4, 0, 2.7, PI + 0.2);
  place(emH, 1.3, 0, 2.2, PI + 0.4);
  place(pipH, -1.4, 1.5, 2.6, PI);
  // the woods: the followers and the chains
  skyDome(G.woods, SKIES.night);
  const WF = SET.forest(G.woods, { radius: 30, density: 60, seed: 33, clear: 4, night: true });
  G.woods.add(new THREE.HemisphereLight(0x5a6a90, 0x080a10, 0.7));
  const wMoon = new THREE.DirectionalLight(0x9ab0e0, 0.8);
  wMoon.position.set(-10, 20, 10);
  G.woods.add(wMoon);
  const leo = A.leo(), oli = A.oliver(), emma = A.emma(), alr = A.alaric({ eldoria: true }), pip = new A.Pip();
  G.woods.add(leo.root, oli.root, emma.root, alr.root, pip.root);
  const ruby = leo.holdRuby(1, 0.06);
  const fols = [A.follower(41), A.follower(43), A.follower(45)];
  const folPos = [V(-3.8, 0, -3.6), V(3.6, 0, -4.6), V(0.4, 0, -8.2)];
  fols.forEach((f, i) => { G.woods.add(f.root); f.root.position.copy(folPos[i]); });
  const chain = F.chain();
  G.woods.add(chain);
  const goneMist = F.mist({ center: [2.2, 0.8, -3.6], box: [2.4, 1.6, 2.4], count: 90, size: 2.4, opacity: 0, color: 0x0a0610, seed: 5, mode: 'float' });
  G.woods.add(goneMist);
  const wMist = F.mist({ center: [0, 0.5, -4], box: [18, 1.2, 18], count: 80, size: 3, opacity: 0.35, color: 0x0e0a16, seed: 14 });
  G.woods.add(wMist);
  const staffL = SET.point(G.woods, 0xbfd8ff, 3, 8, [0, 2, 0]);
  // the hiding place and the message in the air
  stoneRoom(G.hide, { w: 4.4, d: 4.4, h: 2.6, wall: '#4a4440', ceiling: true });
  const fire = F.fire({ center: [0, 0, 0.3], radius: 0.3, height: 0.8, power: 5 });
  G.hide.add(fire);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; const r = SET.rock(0.12, i + 4, 0x4a4440); r.position.set(Math.cos(a) * 0.4, 0.05, 0.3 + Math.sin(a) * 0.4); G.hide.add(r); }
  G.hide.add(new THREE.HemisphereLight(0x8a7a90, 0x100808, 0.35));
  const leoX = A.leo(), emX = A.emma(), alrX = A.alaric({ eldoria: true }), pipX = new A.Pip();
  G.hide.add(leoX.root, emX.root, alrX.root, pipX.root);
  place(leoX, 0.2, 0, 1.4, PI);
  place(emX, 1.2, 0, 1.0, PI + 0.5);
  place(alrX, -1.1, 0, 1.1, PI - 0.5);
  place(pipX, 0.8, 1.45, 1.5, PI);
  const rubyX = leoX.holdRuby(1, 0.06);
  const msgLines = ['Your friend Oliver is in our possession.', 'Surrender the Magic Ruby, and come alone.', 'You have until the next sunset.'];
  const msg = F.card(textTex(msgLines, { w: 1400, h: 420, font: 'italic 58px "EB Garamond", serif', color: '#ff7080', glow: 22, glowColor: '#ff2040' }), 2.4, 0.72);
  msg.position.set(0.1, 1.75, -0.6);
  G.hide.add(msg);
  const msgL = SET.point(G.hide, 0xff3050, 0, 6, [0.1, 1.8, -0.2]);
  const msgSparks = F.particles({ count: 120, mode: 'float', center: [0.1, 1.75, -0.6], box: [2.6, 0.9, 0.2], color: 0xff5060, size: 0.05, swirl: 0.15, seed: 3 });
  G.hide.add(msgSparks);
  const pts = (a) => a.map((p) => V(...p));
  const pL = pts([[0.2, 0, 9], [0.4, 0, 2], [0.2, 0, -1.2]]), pO = pts([[1.4, 0, 9.6], [1.6, 0, 2.6], [1.8, 0, -0.6]]), pE = pts([[-0.8, 0, 9.8], [-0.9, 0, 2.8], [-1.0, 0, -0.4]]), pA = pts([[-0.4, 0, 8], [-0.3, 0, 1.0], [-0.5, 0, -2.0]]);
  const curvePts = [V(), V(), V(), V(), V(), V(), V()];
  const curve = new THREE.CatmullRomCurve3(curvePts);
  return (lt) => {
    const L = ctx.look;
    const set = lt < c('company') ? 'ext' : lt < c('woods') ? 'hall' : lt < c('message') ? 'woods' : 'hide';
    G.show(set);
    if (set === 'ext') {
      setFog(ctx, 0x0a0c16, 30, 200);
      L.bloom = 0.85; L.threshold = 0.55;
      const times = [c('attack', 0.6), c('attack', 2.0), c('attack', 3.4)];
      darkBolts.forEach((b, i) => {
        const k = bump(lt, times[i] - 0.2, times[i] + 0.7);
        b.set(boltSrc[i], boltDst[i], k, lt);
        hits[i].material.opacity = flashAt(lt, [times[i]], 3) * 0.9;
      });
      const crack = smooth(lt, c('attack', 0.6), c('attack', 4.6)) * 0.45;
      dome.set(lt, 0.14 + flashAt(lt, times, 3) * 0.4, crack);
      L.flash = flashAt(lt, times, 5) * 0.3; L.flashColor = [0.9, 0.7, 1];
      ctx.shake = flashAt(lt, times, 3) * 0.8;
      ctx.shots(lt, [[0, { p: [8, 2, 34], p2: [6, 3, 28], t: [0, 10, 0], fov: 50 }]]);
      return;
    }
    if (set === 'hall') {
      setFog(ctx, 0x1a120c, 10, 40);
      L.bloom = 0.7; L.threshold = 0.75; L.tint = [1.05, 1.0, 0.92];
      HALL.lamps.forEach((lp, i) => { lp.position.y = 4 + (i % 3) * 2.2 + Math.sin(lt * 0.8 + i) * 0.25 + Math.sin(lt * 30 + i) * 0.03; });
      ctx.shake = 0.35 + flashAt(lt, [c('company', 1.4)], 3) * 0.8;
      alrH.update(lt, speak(ctx, 'ALARIC', lt, { armR: POSE.staffUp, armL: POSE.wideL, brow: 0.6, staffGlow: 1.4 }));
      leoH.update(lt, { surprise: 0.8, crouch: 0.2 });
      oliH.update(lt, { surprise: 0.9, crouch: 0.3 });
      emH.update(lt, { surprise: 0.6, brow: -0.4 });
      pipH.update(lt, { fly: 1, ears: 0.8, surprise: 1 });
      ctx.shots(lt, [
        [c('company'), () => frameMove(alrH, { side: 0.3, dist: 1.6, up: -0.1, fov: 32 }, { dist: 1.3 })],
        [c('company', 2.2), { p: [-2.4, 1.4, 4.6], p2: [-2.0, 1.5, 4.2], t: [0.2, 1.3, 1.2], fov: 44 }],
      ]);
      return;
    }
    if (set === 'woods') {
      setFog(ctx, 0x070a10, 5, 40);
      L.bloom = 0.8; L.threshold = 0.6; L.tint = [0.92, 0.96, 1.08];
      WF.motes.set(lt); WF.flowers.set(lt); wMist.set(lt);
      const runEnd = c('chain', 0.6);
      const w = A.walkAlong(leo, lt, c('woods'), runEnd, pL, { strideLen: 1.2 });
      const we = A.walkAlong(emma, lt, c('woods'), runEnd, pE, { strideLen: 1.2 });
      const wa = A.walkAlong(alr, lt, c('woods'), runEnd - 0.3, pA, { strideLen: 1.2 });
      let wo = { walk: null };
      // Oliver is caught and dragged towards the follower
      const caught = lt > c('chain', 0.9);
      const drag = ease.inOut(seg(lt, c('chain', 2.0), c('gone', 0.4)));
      if (!caught) wo = A.walkAlong(oli, lt, c('woods'), runEnd + 0.3, pO, { strideLen: 1.2 });
      else {
        const p0 = pO[pO.length - 1];
        oli.root.position.copy(p0).lerp(V(3.0, 0, -3.8), drag * 0.85);
        oli.root.rotation.y = A.faceYaw(oli.root.position, leo.root.position);
      }
      const stopped = lt > runEnd;
      if (stopped) {
        leo.root.rotation.y = A.faceYaw(leo.root.position, oli.root.position);
        emma.root.rotation.y = A.faceYaw(emma.root.position, oli.root.position);
        alr.root.rotation.y = A.faceYaw(alr.root.position, folPos[1]);
      }
      const gone = lt > c('gone', 0.9);
      oli.root.visible = !gone;
      const reach = lt > c('dontlet', 1.5);
      leo.update(lt, speak(ctx, 'LEO', lt, { walk: w.walk, run: !stopped, armR: reach ? POSE.reachR : undefined, surprise: caught ? 0.9 : 0.3, brow: -0.5, ruby: 0.6 }));
      ruby.set(lt, 0.6);
      emma.update(lt, { walk: we.walk, run: !stopped, surprise: caught ? 0.8 : 0.2 });
      alr.update(lt, { walk: wa.walk, run: !stopped, armR: stopped ? POSE.staffFwd : undefined, staffGlow: 1.2, brow: 0.5 });
      oli.update(lt, speak(ctx, 'OLIVER', lt, { walk: wo.walk, run: !caught, armL: caught ? POSE.reachR.map((v, i) => (i === 2 ? -v : v)) : undefined, armR: caught ? [-0.4, 0, -0.5] : undefined, surprise: caught ? 1 : 0.2, brow: -0.7, lean: caught ? -0.2 : 0 }));
      const ap = alr.handWorld(1, V());
      staffL.position.copy(ap).add(V(0, 0.8, 0));
      pip.root.position.set(leo.root.position.x - 0.7, 1.6 + Math.sin(lt * 3) * 0.1, leo.root.position.z + 0.4);
      pip.root.rotation.y = leo.root.rotation.y;
      pip.update(lt, { fly: 1, ears: caught ? 0.9 : 0.3, surprise: caught ? 1 : 0 });
      fols.forEach((f, i) => {
        f.root.rotation.y = A.faceYaw(f.root.position, leo.root.position);
        f.update(lt, { armR: i === 1 && lt > c('chain') - 0.3 ? POSE.pointR : undefined, head: [0, 0.1] });
        f.root.visible = !(i === 1 && gone);
      });
      // the chain from the follower's hand, wrapping around Oliver
      const ck = ease.out(seg(lt, c('chain'), c('chain', 0.9)));
      if (lt > c('chain') && !gone) {
        const hand = fols[1].handWorld(1, V());
        const op = oli.root.position;
        curvePts[0].copy(hand);
        curvePts[1].copy(hand).lerp(op, 0.35).add(V(0, 0.5, 0));
        curvePts[2].copy(hand).lerp(op, 0.75).add(V(0, 0.3, 0));
        for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU * 0.9; curvePts[3 + i].set(op.x + Math.cos(a) * 0.24, 0.85 + i * 0.06, op.z + Math.sin(a) * 0.24); }
        curve.updateArcLengths();
        chain.visible = true;
        chain.set(curve, ck, lt);
      } else chain.visible = false;
      const gk = bump(lt, c('gone', 0.2), c('gone', 2.6));
      goneMist.position.set(oli.root.position.x - 2.2, 0, oli.root.position.z + 3.6);
      goneMist.set(lt, { opacity: gk * 0.9 });
      const lp = leo.root.position;
      ctx.shots(lt, [
        [c('woods'), () => ({ p: [lp.x + 1.4, 1.5, lp.z - 3.6], t: [lp.x, 1.1, lp.z + 1], fov: 44 })],
        [c('woods', 3.2), { p: [-4.2, 2.4, 4.4], p2: [-3.6, 2.2, 3.6], t: [1, 1, -2], fov: 46 }],
        [c('chain'), { p: [-2.4, 1.8, 3.2], p2: [-2.0, 1.7, 2.6], t: [2.4, 1.0, -2.6], fov: 44 }],
        [c('chain', 2.2), { p: [4.6, 1.3, 0.6], p2: [4.3, 1.3, 0.2], t: [1.8, 1.0, -2.0], fov: 40 }],
        [c('dontlet'), () => frameMove(oli, { side: 0.3, dist: 1.4, fov: 30 }, { dist: 1.15 })],
        [c('gone'), () => ({ p: [lp.x - 0.9, 1.5, lp.z + 2.0], t: [2.8, 1.0, -3.6], fov: 40 })],
      ]);
      return;
    }
    // the message
    setFog(ctx, 0x0a0606, 6, 20);
    L.bloom = 0.9; L.threshold = 0.5; L.tint = [1.06, 0.96, 0.94];
    fire.set(lt, 0.8);
    const mk = ease.out(seg(lt, c('message', 0.8), c('message', 2.6)));
    msg.scale.set(0.3 + mk * 0.7, Math.max(0.001, mk), 1);
    msg.set(mk * (0.9 + 0.1 * Math.sin(lt * 4)));
    msgL.intensity = mk * 3;
    msgSparks.set(lt, { opacity: mk });
    leoX.update(lt, { head: [0, -0.25], brow: -0.5, surprise: 0.4, ruby: 0.5 });
    rubyX.set(lt, 0.5);
    emX.update(lt, { head: [0, -0.25], brow: -0.4 });
    alrX.update(lt, { head: [0, -0.2], brow: -0.6, staffGlow: 0.5 });
    pipX.update(lt, { fly: 1, ears: 1, look: [0, -0.3] });
    ctx.shots(lt, [
      [c('message'), { p: [0.4, 1.4, 3.2], p2: [0.3, 1.5, 2.6], t: [0.1, 1.5, -0.6], fov: 46 }],
      [c('ultimatum'), { p: [0.1, 1.75, 1.6], p2: [0.1, 1.75, 1.25], t: [0.1, 1.75, -0.6], fov: 44 }],
      [c('ultimatum', 6.0), () => frameMove(leoX, { side: 0.3, dist: 1.1, fov: 30 }, { dist: 0.95 })],
    ]);
  };
}

// ======================================================================= chapter 16: the journey to the Forgotten Kingdom
function ch16(ctx) {
  const c = ctx.cue;
  const G = sets(ctx, ['camp', 'canyon', 'hollow', 'ridge']);
  fog(ctx, 0x080a10, 6, 40);
  // a fire at the edge of the woods
  skyDome(G.camp, SKIES.night);
  const CF = SET.forest(G.camp, { radius: 24, density: 45, seed: 51, clear: 5, night: true });
  G.camp.add(new THREE.HemisphereLight(0x4a5a80, 0x080a10, 0.5));
  const fire = F.fire({ center: [0, 0, 0], radius: 0.35, height: 0.9, power: 7 });
  G.camp.add(fire);
  const leoC = A.leo(), alrC = A.alaric({ eldoria: true }), emC = A.emma(), pipC = new A.Pip();
  G.camp.add(leoC.root, alrC.root, emC.root, pipC.root);
  place(leoC, 0.9, 0, 1.3, A.faceYaw(V(0.9, 0, 1.3), V(0, 0, 0)));
  place(alrC, 1.9, 0, 1.4, A.faceYaw(V(1.9, 0, 1.4), V(0.9, 0, 1.3)));
  place(emC, -1.3, 0, 0.9, A.faceYaw(V(-1.3, 0, 0.9), V(0, 0, 0)));
  place(pipC, -0.9, 0.35, 1.3, A.faceYaw(V(-0.9, 0, 1.3), V(0, 0, 0)));
  const rubyC = leoC.holdRuby(1, 0.06);
  // the old western passage
  skyDome(G.canyon, SKIES.night);
  SET.canyon(G.canyon, { length: 60 });
  G.canyon.add(new THREE.HemisphereLight(0x5a6a90, 0x0a0a10, 0.9));
  const cMoon = new THREE.DirectionalLight(0x9ab0e0, 1.6);
  cMoon.position.set(-6, 30, -10);
  G.canyon.add(cMoon);
  G.canyon.add(F.moon(14, [-40, 80, -220]));
  const crawlers = [];
  for (let i = 0; i < 8; i++) {
    const cr = new A.RockCrawler(i + 1);
    cr.root.scale.setScalar(2.2);
    G.canyon.add(cr.root);
    crawlers.push(cr);
  }
  const leoN = A.leo(), alrN = A.alaric({ eldoria: true }), emN = A.emma(), pipN = new A.Pip();
  G.canyon.add(leoN.root, alrN.root, emN.root, pipN.root);
  const rubyN = leoN.holdRuby(1, 0.06);
  const staffN = SET.point(G.canyon, 0xbfd8ff, 4, 9, [0, 2, 0]);
  // the Hollow of Echoes
  skyDome(G.hollow, SKIES.storm);
  const HF = SET.forest(G.hollow, { radius: 24, density: 70, seed: 61, clear: 4, night: true, giant: false });
  for (let i = 0; i < 10; i++) {
    const t = SET.tree(i % 2 ? 'twisted' : 'dead', 400 + i, 1.6);
    const a = (i / 10) * TAU, d = 4.5 + hash(i) * 2;
    t.position.set(Math.cos(a) * d, 0, Math.sin(a) * d);
    G.hollow.add(t);
  }
  G.hollow.add(new THREE.HemisphereLight(0x5a6a80, 0x0a0a10, 0.55));
  const hMist = F.mist({ center: [0, 0.7, 0], box: [20, 1.6, 20], count: 120, size: 3.4, opacity: 0.4, color: 0x5a6a80, seed: 9 });
  const wisps = F.particles({ count: 40, mode: 'float', center: [4, 1.8, -1], box: [4, 2, 6], color: 0xbfe0ff, size: 0.25, swirl: 1.2, seed: 21 });
  G.hollow.add(hMist, wisps);
  const leoH = A.leo(), alrH = A.alaric({ eldoria: true }), emH = A.emma(), pipH = new A.Pip();
  G.hollow.add(leoH.root, alrH.root, emH.root, pipH.root);
  place(leoH, 0.3, 0, 0, 0);
  place(alrH, -0.6, 0, 0.4, 0.3);
  place(emH, -0.4, 0, -1.0, 0.2);
  place(pipH, 0.9, 1.5, -0.4, 0);
  const rubyH = leoH.holdRuby(1, 0.06);
  // the ridge above the ruins
  skyDome(G.ridge, GLOOM);
  const rh = (x, z) => (z > -6 ? fbm(x * 0.1, z * 0.1, 2) * 0.4 : -Math.min(26, (-6 - z) * 0.7) + fbm(x * 0.05, z * 0.05, 3) * 3);
  G.ridge.add(SET.terrain({ size: 360, seg: 110, color: 0x3a3630, color2: 0x2a2824, height: rh }));
  const ruins = SET.city(G.ridge, { style: 'ruins', center: [0, -24, -110], scale: 1.4, seed: 5 });
  const ruinMist = F.particles({ count: 200, mode: 'orbit', center: [0, 8, -110], shape: 'ring', radius: 9, box: [1, 28, 1], color: 0x140818, size: 7, opacity: 0.75, swirl: 0.35, additive: false, scale: 300, seed: 8, vel: [0, 6, 0] });
  G.ridge.add(ruinMist);
  G.ridge.add(new THREE.HemisphereLight(0x8a7a9a, 0x1a1418, 0.8));
  const rSun = new THREE.DirectionalLight(0xff9a70, 1.4);
  rSun.position.set(-50, 12, -80);
  G.ridge.add(rSun);
  const leoR = A.leo(), alrR = A.alaric({ eldoria: true }), emR = A.emma(), pipR = new A.Pip();
  G.ridge.add(leoR.root, alrR.root, emR.root, pipR.root);
  place(leoR, 0.4, rh(0.4, -1), -1, PI);
  place(alrR, -0.7, rh(-0.7, -0.6), -0.6, PI);
  place(emR, 1.4, rh(1.4, -0.7), -0.7, PI);
  place(pipR, 0.9, 1.55, -1.2, PI);
  const pts = (a) => a.map((p) => V(...p));
  const pA = pts([[-0.2, 0, 22], [0.1, 0, 10]]), pL = pts([[0.4, 0, 23.4], [0.5, 0, 11.4]]), pE = pts([[-0.6, 0, 24.4], [-0.5, 0, 12.4]]);
  return (lt) => {
    const L = ctx.look;
    const set = lt < c('passage') ? 'camp' : lt < c('hollow') ? 'canyon' : lt < c('ruins') ? 'hollow' : 'ridge';
    G.show(set);
    if (set === 'camp') {
      setFog(ctx, 0x080a10, 6, 40);
      L.bloom = 0.75; L.threshold = 0.6; L.tint = [1.06, 0.98, 0.92];
      fire.set(lt);
      CF.motes.set(lt);
      leoC.update(lt, speak(ctx, 'LEO', lt, { head: [0.5, 0.1], brow: -0.4, ruby: 0.4 }));
      rubyC.set(lt, 0.4);
      alrC.update(lt, speak(ctx, 'ALARIC', lt, { armL: [-1.0, 0.2, 0.45], elbowL: 0.4, staffGlow: 0.5, smile: 0.3 }));
      emC.update(lt, { sit: 1, seat: 0.35, head: [0, 0.2] });
      pipC.update(lt, { look: [0, 0.2] });
      ctx.shots(lt, [
        [0, { p: [-1.8, 1.4, 4.6], p2: [-1.2, 1.3, 3.8], t: [1.0, 1.1, 0.8], fov: 42 }],
        [c('plan'), () => frameMove(alrC, { side: 0.35, dist: 1.5, fov: 30 }, { dist: 1.25 })],
        [c('plan', 4.2), () => frame(leoC, { side: -0.35, dist: 1.2, fov: 30 })],
      ]);
      return;
    }
    if (set === 'canyon') {
      setFog(ctx, 0x0a0c14, 6, 50);
      L.bloom = 0.8; L.threshold = 0.6; L.tint = [0.92, 0.96, 1.08];
      const w = A.walkAlong(leoN, lt, c('passage'), c('hollow', 0.5), pL), wa = A.walkAlong(alrN, lt, c('passage'), c('hollow', 0.5), pA), we = A.walkAlong(emN, lt, c('passage'), c('hollow', 0.5), pE);
      leoN.update(lt, { walk: w.walk, head: [0.4 * Math.sin(lt * 0.7), 0], ruby: 0.7 });
      rubyN.set(lt, 0.7);
      alrN.update(lt, { walk: wa.walk, armR: POSE.staffFwd, staffGlow: 1.4 });
      emN.update(lt, { walk: we.walk, head: [-0.4, 0] });
      pipN.root.position.set(leoN.root.position.x + 0.6, 1.55 + Math.sin(lt * 3) * 0.08, leoN.root.position.z + 0.3);
      pipN.root.rotation.y = PI;
      pipN.update(lt, { fly: 1, ears: 0.6 });
      staffN.position.copy(alrN.handWorld(1, V())).add(V(0, 0.9, 0));
      crawlers.forEach((cr, i) => {
        const side = i % 2 ? 1 : -1;
        const z = 24 - i * 2.4 - ((lt * 0.4 + i) % 3);
        const wallUp = i % 3 === 0;
        cr.root.position.set(side * (wallUp ? 2.7 : 1.9), wallUp ? 1.0 + (i % 4) * 0.3 : 0.05, z);
        cr.root.rotation.set(0, PI, wallUp ? side * PI / 2 : 0);
        cr.update(lt + i, { crawl: lt * 2.2 + i });
      });
      const lp = leoN.root.position;
      ctx.shots(lt, [
        [c('passage'), { p: [0.8, 1.4, 9.0], p2: [0.6, 1.5, 7.5], t: [0, 1.3, 20], fov: 42 }],
        [c('passage', 3.0), () => ({ p: [-1.2, 0.5, lp.z - 1.6], t: [1.8, 0.6, lp.z + 0.6], fov: 40 })],
      ]);
      return;
    }
    if (set === 'hollow') {
      setFog(ctx, 0x2a3040, 4, 26);
      L.bloom = 0.7; L.threshold = 0.65; L.sat = 0.75; L.tint = [0.92, 0.98, 1.06];
      hMist.set(lt); wisps.set(lt); HF.motes.set(lt);
      const echoing = lt > c('echo') && lt < c('notanswer', 1.5);
      L.aberr = echoing ? 0.0015 : 0;
      leoH.update(lt, speak(ctx, 'LEO', lt, { head: lt > c('echo') ? [0.9, 0] : [0, 0.05], surprise: echoing ? 0.8 : 0.2, armR: lt > c('echo', 0.8) && lt < c('notanswer') ? [-0.9, 0.3, -0.2] : undefined, ruby: 0.5 }));
      rubyH.set(lt, 0.5);
      alrH.update(lt, speak(ctx, 'ALARIC', lt, { armL: lt > c('notanswer') ? [-1.2, -0.6, 0.6] : undefined, brow: -0.5, staffGlow: 0.9, head: lt > c('notanswer') ? [0.6, 0] : [0, 0] }));
      emH.update(lt, { head: [-0.5, 0], surprise: 0.5 });
      pipH.update(lt, { fly: 1, ears: 0.9, look: [-0.4, 0] });
      ctx.shots(lt, [
        [c('hollow'), { p: [2.6, 1.6, 5.4], p2: [2.2, 1.5, 4.6], t: [0, 1.2, 0], fov: 42 }],
        [c('echo'), { p: [0.9, 1.5, 1.4], p2: [1.0, 1.55, 1.8], t: [5, 1.6, -1], fov: 40 }],
        [c('echo', 1.0), () => frame(leoH, { side: -0.2, dist: 1.0, fov: 30, yaw: 0.8 })],
        [c('notanswer'), () => frameMove(alrH, { side: -0.2, dist: 1.4, fov: 30, yaw: 0.8 }, { dist: 1.2 })],
      ]);
      return;
    }
    setFog(ctx, 0x4a3a48, 40, 320);
    L.bloom = 0.6; L.threshold = 0.8; L.sat = 0.85; L.tint = [1.04, 0.96, 1.0];
    ruinMist.set(lt);
    leoR.update(lt, { head: [0, 0.15], ruby: 0.4 });
    alrR.update(lt, { staffGlow: 0.6 });
    emR.update(lt, { head: [0, 0.1] });
    pipR.update(lt, { fly: 1 });
    ctx.shots(lt, [
      [c('ruins'), { p: [0.6, 0.9, 2.4], p2: [0.6, 2.2, 3.4], t: [0.3, 1.4, -6], t2: [0, -2, -100], fov: 40, e: ease.inOut }],
      [c('ruins', 5.0), { p: [-4, 2.2, -6], p2: [-4.5, 2.6, -7.5], t: [0, 0, -100], fov: 34 }],
    ]);
  };
}

// ======================================================================= the chamber beneath the palace (chapters 17-19)
function chamberSet(G) {
  const CH = SET.chamber(G, { r: 9, h: 8, pillars: 10, stone: '#5e564c', mortar: '#2e2a24', ringColor: '#ff6a6a', ruined: 0.4, platform: false, opening: false, shelves: false, seed: 23 });
  G.add(new THREE.HemisphereLight(0x8a7a90, 0x140c10, 0.5));
  // torches
  const torches = [];
  for (const a of [0.45, 1.75, 2.35, 4.0, 5.5]) {
    const x = Math.cos(a) * 8.5, z = Math.sin(a) * 8.5;
    const f = F.fire({ center: [x, 2.6, z], radius: 0.12, height: 0.45, count: 30, power: 3.5, seed: Math.round(a * 10) });
    SET.cyl(0.08, 0.05, 0.4, SET.std(0x2a2420), x, 2.4, z, G, 6);
    G.add(f);
    torches.push(f);
  }
  // stairs down the side wall
  const sm = SET.std(0x6a6258, { flat: true });
  for (let i = 0; i < 12; i++) SET.box(0.34, 0.25 * (i + 1), 1.8, sm, -5.0 - i * 0.32, 0.125 * (i + 1), 1.1, G);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.6), new THREE.MeshBasicMaterial({ color: 0x050306 }));
  door.position.set(-8.85, 4.3, 1.1);
  door.rotation.y = PI / 2;
  G.add(door);
  const stairY = (x) => { const i = Math.floor((-5.0 - x) / 0.32 + 0.5); return i < 0 ? 0 : 0.25 * (Math.min(i, 11) + 1); };
  // the inscription
  const slab = SET.box(3.4, 2.0, 0.3, SET.std(0x7a7064, { flat: true }), 1.0, 2.0, -8.45, G);
  const insc = [
    ['The Ruby shall answer the hand that bears it.', 'But its heart shall answer the purpose of that hand.'],
    ['The light was given not only to shield what remained,', 'but to restore what darkness had broken.'],
  ].map((lines, i) => {
    const card = F.card(textTex(lines, { w: 1400, h: 300, font: 'italic 52px "EB Garamond", serif', color: '#ffd890', glow: 16, glowColor: '#ffae40' }), 3.1, 0.66);
    card.position.set(1.0, 2.45 - i * 0.8, -8.28);
    G.add(card);
    return card;
  });
  // the guardian symbols on the walls
  const wallSyms = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + 0.45;
    const s = symSprite(i % 6, '#ffd27a', 0.8);
    s.position.set(Math.cos(a) * 8.3, 3.6, Math.sin(a) * 8.3);
    s.userData.a = a;
    G.add(s);
    wallSyms.push(s);
  }
  const darkMist = F.mist({ center: [0, 0.8, 0], box: [16, 1.6, 16], count: 120, size: 3.6, opacity: 0.0, seed: 31 });
  G.add(darkMist);
  return { CH, torches, insc, wallSyms, stairY, darkMist, slab };
}

// ======================================================================= chapter 17: the chamber of secrets
function ch17(ctx) {
  const c = ctx.cue;
  const G = sets(ctx, ['door', 'chamber']);
  fog(ctx, 0x1a1418, 20, 160);
  // the great palace door
  skyDome(G.door, GLOOM);
  const ground = SET.terrain({ size: 200, seg: 50, color: 0x3a3630, color2: 0x2a2824, height: (x, z) => (z < -3 ? 0 : fbm(x * 0.1, z * 0.1, 2) * 0.3) });
  G.door.add(ground);
  const pal = new THREE.Group();
  G.door.add(pal);
  SET.box(16, 10, 1.6, SET.std(0x5a5450, { flat: true }), 0, 5, -3.6, pal);
  SET.box(4.4, 0.8, 2.0, SET.std(0x6a6460, { flat: true }), 0, 5.4, -3.2, pal);
  const leaves = [];
  for (const s of [-1, 1]) {
    const lf = SET.box(1.6, 4.6, 0.3, SET.std(0x4a4440, { flat: true }), s * 0.8, 2.3, -2.7, pal);
    leaves.push(lf);
  }
  const doorSyms = [];
  for (let i = 0; i < 6; i++) {
    const d = F.decal(symbolTex(i, '#ffd27a', { glow: 18 }), 0.55, { flat: false });
    const s = i < 3 ? -1 : 1;
    d.position.set(s * 0.8, 3.8 - (i % 3) * 0.9, -2.53);
    doorSyms.push(d);
    G.door.add(d);
  }
  const doorLight = F.glow(0xffc070, 6, 0);
  doorLight.position.set(0, 2.3, -2.9);
  G.door.add(doorLight);
  const innerL = SET.point(G.door, 0xffb060, 0, 10, [0, 2.2, -1.6]);
  for (let i = 0; i < 18; i++) { const r = SET.rock(0.3 + hash(i) * 0.6, i + 9, 0x4a4440); r.position.set((hash(i + 1) - 0.5) * 16, 0.2, -1 + hash(i + 2) * 6); if (Math.abs(r.position.x) < 2.4) r.position.x += 3 * Math.sign(r.position.x || 1); G.door.add(r); }
  const ruinsBg = SET.city(G.door, { style: 'ruins', center: [0, -2, -40], scale: 1.0, seed: 5 });
  G.door.add(new THREE.HemisphereLight(0x8a7a9a, 0x1a1418, 0.8));
  const dSun = new THREE.DirectionalLight(0xff9a70, 1.2);
  dSun.position.set(-30, 12, 20);
  G.door.add(dSun);
  const leoD = A.leo(), alrD = A.alaric({ eldoria: true }), emD = A.emma(), pipD = new A.Pip();
  G.door.add(leoD.root, alrD.root, emD.root, pipD.root);
  place(leoD, 0.1, 0, 0.6, PI);
  place(alrD, -1.3, 0, 1.6, PI + 0.2);
  place(emD, 1.3, 0, 1.4, PI - 0.2);
  place(pipD, 0.9, 1.6, 1.0, PI);
  const rubyD = leoD.holdRuby(1, 0.07, { lightPower: 2 });
  const rayD = F.beam(0xff4050, 0.03);
  G.door.add(rayD);
  // the chamber
  const S = chamberSet(G.chamber);
  const leo = A.leo(), alr = A.alaric({ eldoria: true }), emma = A.emma(), pip = new A.Pip(), mal = A.malvek();
  G.chamber.add(leo.root, alr.root, emma.root, pip.root, mal.root);
  const coldL = SET.point(G.chamber, 0x8ab0ff, 0, 9, [-5.4, 3.6, 3.2]);
  const ruby = leo.holdRuby(1, 0.07, { lightPower: 1.6 });
  const pts = (a) => a.map((p) => V(...p));
  const pL = pts([[0.6, 0, 8.2], [1.2, 0, 1], [1.9, 0, -5.4]]), pE = pts([[-0.3, 0, 8.6], [0.4, 0, 1.4], [1.0, 0, -6.0]]), pA = pts([[-1.0, 0, 8.0], [-0.6, 0, 1.6], [-0.3, 0, -5.0]]);
  const malPath = pts([[-8.4, 0, 1.1], [-6.6, 0, 1.1], [-4.4, 0, 1.0], [-3.4, 0, 0.0]]);
  return (lt) => {
    const L = ctx.look;
    const inDoor = lt < c('chamber');
    G.show(inDoor ? 'door' : 'chamber');
    if (inDoor) {
      setFog(ctx, 0x4a3a48, 30, 200);
      L.bloom = 0.7; L.threshold = 0.7; L.sat = 0.85;
      const raise = lt > c('door', 0.8);
      leoD.update(lt, { armR: raise ? POSE.raiseR : undefined, elbowR: raise ? 0.1 : undefined, head: [0, -0.3], ruby: raise ? 1.4 : 0.5 });
      rubyD.set(lt, raise ? 1.4 : 0.5);
      alrD.update(lt, { staffGlow: 0.8, head: [0, -0.2] });
      emD.update(lt, { head: [0, -0.3], surprise: 0.5 });
      pipD.update(lt, { fly: 1, look: [0, -0.3] });
      // the ruby's light touches each symbol in turn
      const rp = rubyD.getWorldPosition(V());
      const step = (lt - c('door', 1.4)) / 0.55;
      const cur = Math.floor(step);
      doorSyms.forEach((d, i) => d.set(clamp(step - i) * 0.9 + 0.1));
      if (cur >= 0 && cur < 6) rayD.set(rp, doorSyms[cur].position, 0.8, lt); else rayD.set(rp, rp, 0, lt);
      const ok = ease.inOut(seg(lt, c('door', 5.0), c('chamber', -0.3)));
      leaves[0].position.x = -0.8 - ok * 1.5;
      leaves[1].position.x = 0.8 + ok * 1.5;
      doorSyms.forEach((d, i) => (d.position.x = (i < 3 ? -0.8 - ok * 1.5 : 0.8 + ok * 1.5)));
      doorLight.material.opacity = ok * 0.8;
      innerL.intensity = ok * 8;
      ctx.shots(lt, [
        [0, { p: [2.2, 1.6, 7], p2: [1.8, 1.7, 6], t: [0, 3, -2.6], fov: 44 }],
        [c('door', 1.6), { p: [0.9, 2.2, -0.4], p2: [0.6, 2.4, -0.8], t: [0, 2.9, -2.6], fov: 42 }],
        [c('door', 4.8), { p: [1.6, 1.2, 4.4], p2: [1.2, 1.3, 3.6], t: [0, 2.6, -2.6], fov: 46 }],
      ]);
      return;
    }
    setFog(ctx, 0x0e0a0c, 8, 30);
    L.bloom = 0.75; L.threshold = 0.65; L.tint = [1.06, 0.98, 0.92];
    S.torches.forEach((t) => t.set(lt));
    S.wallSyms.forEach((s) => s.set(0.15));
    S.CH.ring.set(0.25);
    const w = A.walkAlong(leo, lt, c('chamber'), c('inscription', 0.5), pL), we = A.walkAlong(emma, lt, c('chamber'), c('inscription'), pE), wa = A.walkAlong(alr, lt, c('chamber'), c('inscription', 0.5), pA);
    const atSlab = lt > c('inscription', 0.5);
    const cold = smooth(lt, c('steps'), c('steps', 3));
    if (lt > c('steps', 1.6)) {
      leo.root.rotation.y = A.faceYaw(leo.root.position, mal.root.position);
      emma.root.rotation.y = A.faceYaw(emma.root.position, mal.root.position);
      alr.root.rotation.y = A.faceYaw(alr.root.position, mal.root.position);
    } else if (atSlab) {
      leo.root.rotation.y = lt > c('bringback', -0.5) ? A.faceYaw(leo.root.position, emma.root.position) : PI;
      emma.root.rotation.y = lt > c('bringback') && lt < c('steps') ? A.faceYaw(emma.root.position, leo.root.position) : PI;
      alr.root.rotation.y = PI;
    }
    const rk = lt > c('bringback') && lt < c('steps', 2) ? 1.5 : 0.7;
    leo.update(lt, speak(ctx, 'LEO', lt, { walk: w.walk, ruby: rk, armR: lt > c('bringback') && lt < c('steps') ? [-1.0, 0.1, -0.05] : undefined, elbowR: lt > c('bringback') && lt < c('steps') ? 0.6 : undefined, head: atSlab && lt < c('bringback') ? [0, -0.25] : [0, 0], surprise: cold * 0.6 }));
    ruby.set(lt, rk);
    emma.update(lt, speak(ctx, 'EMMA', lt, { walk: we.walk, head: atSlab && lt < c('bringback') ? [0, -0.3] : [0, 0], armR: atSlab && lt < c('restore', 3) ? POSE.pointR : undefined, surprise: cold * 0.5 }));
    alr.update(lt, { walk: wa.walk, staffGlow: 0.9, head: [0, -0.2], brow: cold * 0.6, armR: cold > 0.5 ? POSE.staffFwd : undefined });
    pip.root.position.set(leo.root.position.x + 0.7, 1.6 + Math.sin(lt * 3) * 0.08, leo.root.position.z + 0.3);
    pip.root.rotation.y = leo.root.rotation.y;
    pip.update(lt, { fly: 1, ears: 0.4 + cold * 0.5 });
    S.insc[0].set(smooth(lt, c('inscription'), c('inscription', 1.5)));
    S.insc[1].set(smooth(lt, c('restore', -0.3), c('restore', 1.2)));
    S.darkMist.set(lt, { opacity: cold * 0.55 });
    coldL.intensity = cold * 6;
    // Malvek comes down the stairs
    mal.root.visible = lt > c('steps', 0.5);
    const wm = A.walkAlong(mal, lt, c('steps', 0.5), c('malvek', 0.3), malPath, { strideLen: 0.6 });
    mal.root.position.y = S.stairY(mal.root.position.x);
    if (lt > c('malvek', 0.3)) mal.root.rotation.y = A.faceYaw(mal.root.position, leo.root.position);
    mal.update(lt, speak(ctx, 'MALVEK', lt, { walk: wm.walk, brow: 0.6, smile: 0.35, armR: lt > c('malvek', 3) ? [-0.6, 0.2, -0.4] : undefined }));
    L.tint = [1.06 - cold * 0.12, 0.98, 0.92 + cold * 0.12];
    ctx.shots(lt, [
      [c('chamber'), { p: [0, 3.4, 8], p2: [0, 2.8, 6.4], t: [0, 1.2, -3], fov: 46 }],
      [c('inscription'), () => frameMove(emma, { side: 0.35, dist: 1.4, fov: 30, yaw: PI }, { dist: 1.15 })],
      [c('inscription', 2.8), { p: [1.0, 2.1, -6.2], p2: [1.0, 2.15, -6.6], t: [1.0, 2.1, -8.3], fov: 44 }],
      [c('restore', 1.0), { p: [1.2, 1.9, -6.4], p2: [1.1, 1.85, -6.7], t: [1.0, 1.7, -8.3], fov: 44 }],
      [c('bringback'), () => frameMove(leo, { side: 0.35, dist: 1.2, fov: 30 }, { dist: 1.0 })],
      [c('steps'), { p: [-3.6, 0.5, 3.4], p2: [-3.8, 0.55, 3.1], t: [-7.2, 2.0, 1.1], fov: 42 }],
      [c('steps', 3.0), () => ({ p: [mal.root.position.x + 2.4, 2.0, mal.root.position.z + 2.8], t: [mal.root.position.x, mal.root.position.y + 1.5, mal.root.position.z], fov: 38 })],
      [c('malvek'), () => frameMove(mal, { side: 0.35, dist: 1.6, up: -0.15, fov: 30 }, { dist: 1.3 })],
    ]);
  };
}

// ======================================================================= chapter 18: the battle for the ruby
function ch18(ctx) {
  const c = ctx.cue;
  const G = sets(ctx, ['chamber', 'cage']);
  fog(ctx, 0x0e0a0c, 8, 30);
  const S = chamberSet(G.chamber);
  const leo = A.leo(), alr = A.alaric({ eldoria: true }), emma = A.emma(), pip = new A.Pip(), mal = A.malvek(), oli = A.oliver();
  G.chamber.add(leo.root, alr.root, emma.root, pip.root, mal.root, oli.root);
  const ruby = leo.holdRuby(1, 0.07, { lightPower: 1.6 });
  const free = F.ruby(0.07, { lightPower: 2.5, lightDist: 6, haloScale: 0.7 });
  G.chamber.add(free);
  const shield = F.shield({ radius: 1.4, color: 0xffc040 });
  G.chamber.add(shield);
  const darkBeam = F.beam(0x7a20ff, 0.09);
  const pull = F.beam(0x8a30ff, 0.025);
  G.chamber.add(darkBeam, pull);
  const impact = F.particles({ count: 300, mode: 'burst', center: [-1.5, 1.4, -1.0], shape: 'sphere', radius: 0.1, color: 0xb070ff, color2: 0xffd080, size: 0.12, spread: 4, seed: 4 });
  G.chamber.add(impact);
  // the hidden cage
  stoneRoom(G.cage, { w: 3.4, d: 8, h: 2.6, wall: '#3a3630' });
  G.cage.add(new THREE.HemisphereLight(0x6a5a80, 0x0a0810, 0.45));
  const cage = new THREE.Group();
  cage.position.set(0, 0, -2.4);
  const barM = SET.std(0x1a1420, { m: 0.8, r: 0.35, e: 0x5a20a0, ei: 0.35 });
  SET.box(1.7, 0.1, 1.7, barM, 0, 0.05, 0, cage);
  SET.box(1.7, 0.1, 1.7, barM, 0, 2.05, 0, cage);
  const front = new THREE.Group();
  cage.add(front);
  for (let i = 0; i < 9; i++) {
    const x = -0.8 + i * 0.2;
    SET.cyl(0.022, 0.022, 2.0, barM, x, 1.05, 0.8, front, 6);
    SET.cyl(0.022, 0.022, 2.0, barM, x, 1.05, -0.8, cage, 6);
    SET.cyl(0.022, 0.022, 2.0, barM, -0.8, 1.05, x, cage, 6);
    SET.cyl(0.022, 0.022, 2.0, barM, 0.8, 1.05, x, cage, 6);
  }
  G.cage.add(cage);
  const cageGlow = SET.point(G.cage, 0x9a50ff, 2, 5, [0, 2.2, -2.4]);
  const lampC = SET.point(G.cage, 0xffb070, 2.5, 7, [0.8, 2.2, 1.6]);
  const oliC = A.oliver(), leoC = A.leo(), emC = A.emma(), pipC = new A.Pip();
  G.cage.add(oliC.root, leoC.root, emC.root, pipC.root);
  place(oliC, 0, 0, -2.5, 0);
  const rubyC = leoC.holdRuby(1, 0.07, { lightPower: 2 });
  const pts = (a) => a.map((p) => V(...p));
  const cL = pts([[0.2, 0, 3.6], [0.1, 0, -0.6]]), cE = pts([[-0.7, 0, 3.9], [-0.8, 0, -0.2]]);
  // positions in the chamber
  const mP = V(-4.0, 0, 0.2), aP = V(-0.2, 0, -0.6), lP = V(1.8, 0, 0.6), eP = V(2.6, 0, -0.6), oP = V(2.9, 0, 0.6);
  return (lt) => {
    const L = ctx.look;
    const inCage = lt > c('cage') && lt < c('fallen');
    G.show(inCage ? 'cage' : 'chamber');
    if (inCage) {
      setFog(ctx, 0x0a0810, 4, 20);
      L.bloom = 0.8; L.threshold = 0.6; L.tint = [1.0, 0.95, 1.05];
      const w = A.walkAlong(leoC, lt, c('cage', 0.3), c('cage', 3.0), cL), we = A.walkAlong(emC, lt, c('cage', 0.3), c('cage', 3.2), cE);
      const raise = lt > c('cage', 3.4);
      const open = ease.inOut(seg(lt, c('cage', 4.4), c('knew', -0.4)));
      leoC.update(lt, { walk: w.walk, armR: raise ? POSE.holdOutR : undefined, ruby: raise ? 1.6 : 0.6, brow: -0.3 });
      rubyC.set(lt, raise ? 1.6 : 0.6);
      emC.update(lt, { walk: we.walk, surprise: 0.4 });
      pipC.root.position.set(leoC.root.position.x + 0.7, 1.5 + Math.sin(lt * 3) * 0.08, leoC.root.position.z + 0.2);
      pipC.root.rotation.y = PI;
      pipC.update(lt, { fly: 1, ears: open > 0.5 ? 0 : 0.6 });
      front.position.y = open * 2.2;
      front.visible = open < 0.99;
      cageGlow.intensity = 2 * (1 - open);
      oliC.update(lt, speak(ctx, 'OLIVER', lt, { smile: open > 0.5 ? 1 : 0, armR: open < 0.5 ? [-1.3, 0.3, 0.1] : POSE.raiseR, armL: open < 0.5 ? [-1.3, -0.3, -0.1] : undefined, surprise: open > 0.2 ? 0.6 : 0 }));
      ctx.shots(lt, [
        [c('cage'), { p: [1.2, 1.6, 4.2], p2: [1.0, 1.5, 3.4], t: [0, 1.1, -2.4], fov: 46 }],
        [c('cage', 3.4), { p: [-1.0, 1.3, -0.3], p2: [-0.9, 1.3, -0.7], t: [0, 1.1, -2.4], fov: 44 }],
        [c('knew'), () => frameMove(oliC, { side: 0.3, dist: 1.4, fov: 30 }, { dist: 1.2 })],
      ]);
      return;
    }
    setFog(ctx, 0x0e0a0c, 8, 30);
    L.bloom = 0.8; L.threshold = 0.6; L.tint = [1.04, 0.96, 0.96];
    S.torches.forEach((t) => t.set(lt));
    S.wallSyms.forEach((s) => s.set(0.15));
    S.CH.ring.set(0.25);
    S.darkMist.set(lt, { opacity: 0.45 });
    S.insc.forEach((k) => k.set(0.3));
    const after = lt > c('fallen');
    place(mal, mP.x, 0, mP.z, A.faceYaw(mP, lt < c('fallen') ? aP : lP));
    place(alr, aP.x, 0, aP.z, A.faceYaw(aP, mP));
    place(leo, lP.x, 0, lP.z, A.faceYaw(lP, lt < c('getout', 1.5) ? aP : mP));
    place(emma, eP.x, 0, eP.z, A.faceYaw(eP, mP));
    oli.root.visible = after;
    place(oli, oP.x, 0, oP.z, A.faceYaw(oP, mP));
    leo.root.visible = after || lt < c('getout', 2.0);
    emma.root.visible = leo.root.visible;
    pip.root.visible = leo.root.visible;
    pip.root.position.set(lP.x + 0.6, 1.6 + Math.sin(lt * 3) * 0.08, lP.z + 0.5);
    pip.root.rotation.y = leo.root.rotation.y;
    // the battle: Malvek's darkness against Alaric's shield
    const atk = [c('battle', 0.4), c('getout', 0.8), c('getout', 2.6)];
    const beamK = !after ? Math.max(...atk.map((t) => bump(lt, t - 0.2, t + 1.4))) : 0;
    const mh = mal.handWorld(1, V());
    const sp = V(aP.x - 0.6, 1.35, aP.z + 0.1);
    darkBeam.set(mh, sp, beamK, lt);
    shield.position.copy(sp).add(V(0.3, 0, 0));
    shield.lookAt(mh);
    shield.rotateY(PI);
    shield.set(lt, !after ? 0.5 + beamK * 0.6 : 0, beamK * 0.2);
    impact.set(lt, { burst: atk.reduce((a, t) => (lt > t ? t : a), -9) });
    L.flash = flashAt(lt, atk, 5) * 0.4; L.flashColor = [0.9, 0.8, 1];
    if (!after) ctx.shake = beamK * 0.5;
    // the ruby is torn from Leo's hand, then answers him again
    const tear = ease.inOut(seg(lt, c('fallen', 2.0), c('fallen', 4.6)));
    const back = ease.inOut(seg(lt, c('calm', 2.0), c('protect', -0.2)));
    const held = !after || tear < 0.02 || back > 0.98;
    ruby.visible = held;
    free.visible = !held;
    const lh = leo.handWorld(1, V()), mhv = mal.handWorld(1, V()).add(V(0, 0.25, 0));
    const fp = lh.clone().lerp(mhv, tear).lerp(lh, back);
    fp.y += Math.sin(tear * PI) * 0.4 + Math.sin(back * PI) * 0.4 + (1 - back) * tear * Math.sin(lt * 9) * 0.02 * smooth(lt, c('calm'), c('calm', 2));
    free.position.copy(fp);
    const calmK = smooth(lt, c('calm', 1), c('protect'));
    const rk = after ? (back > 0.98 ? 1.6 : 0.8 + calmK * 0.8) : 0.8;
    free.set(lt, rk);
    ruby.set(lt, rk);
    pull.set(mhv, fp, after && tear > 0.02 && back < 0.6 ? (1 - back) * 0.8 : 0, lt);
    const fall = after ? 1 : 0;
    alr.update(lt, speak(ctx, 'ALARIC', lt, { fall: fall * (1 - bump(lt, c('guide', -0.2), c('calm', 0.4)) * 0.25), armR: !after ? POSE.staffUp : undefined, armL: !after ? POSE.shieldL : undefined, head: after ? [0.4, -0.5 * bump(lt, c('guide', -0.2), c('calm', 0.4))] : [0, 0], staffGlow: after ? 0.2 : 1.6, eyesClosed: after && lt < c('guide', -0.4) ? 1 : 0 }));
    const eyes = lt > c('calm', 0.4) && lt < c('protect', -0.3);
    leo.update(lt, speak(ctx, 'LEO', lt, { armR: after && !held ? POSE.reachR : held && back > 0.98 ? POSE.holdOutR : undefined, eyesClosed: eyes ? 1 : 0, brow: eyes ? 0.1 : -0.5, surprise: lt > c('fallen') && lt < c('calm') ? 0.6 : 0, ruby: rk }));
    emma.update(lt, { surprise: 0.6, brow: -0.4 });
    oli.update(lt, { surprise: 0.5, brow: -0.5 });
    pip.update(lt, { fly: 1, ears: 0.8, surprise: 0.6 });
    mal.update(lt, speak(ctx, 'MALVEK', lt, { armR: !after ? POSE.pointR : POSE.holdOutR, brow: 0.8, smile: lt > c('mine') && lt < c('calm', 2) ? 0.6 : 0, lean: after ? -bump(lt, c('calm', 2), c('protect')) * 0.2 : 0 }));
    ctx.shots(lt, [
      [0, { p: [3.6, 2.2, 5.2], p2: [3.0, 2.0, 4.4], t: [-1.6, 1.2, -0.3], fov: 46 }],
      [c('battle', 1.2), { p: [-1.6, 1.0, 2.6], p2: [-1.8, 1.1, 2.2], t: [-1.8, 1.4, -0.6], fov: 44 }],
      [c('getout'), () => frameMove(alr, { side: -0.35, dist: 1.5, fov: 30 }, { dist: 1.25 })],
      [c('fallen'), { p: [3.4, 1.8, 3.6], p2: [3.0, 1.7, 3.0], t: [-0.6, 0.8, -0.2], fov: 46 }],
      [c('fallen', 2.0), () => ({ p: [fp.x + 0.6, fp.y + 0.3, fp.z + 2.4], t: [fp.x - 0.4, fp.y, fp.z], fov: 42 })],
      [c('mine'), () => frameMove(mal, { side: 0.35, dist: 1.4, up: -0.1, fov: 30 }, { dist: 1.2 })],
      [c('guide'), { p: [0.9, 0.7, 0.4], p2: [0.8, 0.75, 0.1], t: [-0.2, 0.4, -1.2], fov: 38 }],
      [c('calm'), () => frameMove(leo, { side: 0.3, dist: 1.3, fov: 30 }, { dist: 0.95 }, { e: ease.sine })],
      [c('calm', 2.4), () => ({ p: [fp.x + 0.8, fp.y + 0.2, fp.z + 1.6], t: [fp.x, fp.y, fp.z], fov: 40 })],
      [c('protect'), () => frameMove(leo, { side: -0.3, dist: 1.2, fov: 30 }, { dist: 1.0 })],
    ]);
  };
}

// ======================================================================= chapter 19: the light that defeated the darkness
function ch19(ctx) {
  const c = ctx.cue;
  const { scene } = ctx;
  fog(ctx, 0x0e0a0c, 8, 30);
  const G = new THREE.Group();
  scene.add(G);
  const S = chamberSet(G);
  const leo = A.leo(), alr = A.alaric({ eldoria: true }), emma = A.emma(), pip = new A.Pip(), mal = A.malvek(), oli = A.oliver();
  G.add(leo.root, alr.root, emma.root, pip.root, mal.root, oli.root);
  const ruby = leo.holdRuby(1, 0.07, { lightPower: 3, lightDist: 8 });
  const mP = V(-4.0, 0, 0.2), aP = V(-0.2, 0, -0.6), lP = V(1.8, 0, 0.6), eP = V(2.6, 0, -0.6), oP = V(2.9, 0, 0.6);
  const center = V(1.4, 0, 0);
  const burst = F.particles({ count: 600, mode: 'burst', center: [lP.x, 1.3, lP.z], shape: 'sphere', radius: 0.15, color: 0xff4050, color2: 0xffe0b0, size: 0.16, spread: 10, seed: 6 });
  G.add(burst);
  const ring = F.lightWall({ radius: 2.8, height: 2.6, color: 0xff5060, open: true });
  ring.position.copy(center);
  G.add(ring);
  const ringDecal = F.decal(symbolRingTex('#ff8a8a', { size: 1024 }), 6);
  ringDecal.position.set(center.x, 0.03, center.z);
  G.add(ringDecal);
  const column = F.lightWall({ radius: 1.6, height: 16, color: 0xffd0a0, open: true });
  column.position.set(0, 0, 0);
  G.add(column);
  const shaft = F.lightShaft({ from: [0, 14, 0], to: [0, 0, 0], r0: 1.4, r1: 2.6, color: 0xffe0c0, opacity: 0.25 });
  G.add(shaft);
  const halo = symbolRingTex('#ffd27a', { size: 1024 });
  const crown = F.decal(halo, 7);
  crown.position.set(0, 5.6, 0);
  G.add(crown);
  const malMist = F.mist({ center: [mP.x, 1.2, mP.z], box: [2.6, 2.6, 2.6], count: 90, size: 1.8, opacity: 0, mode: 'orbit', swirl: 1.4, color: 0x0a0610, seed: 9 });
  G.add(malMist);
  const bright = SET.point(G, 0xffe0c0, 0, 24, [0, 5, 0]);
  return (lt) => {
    const L = ctx.look;
    S.torches.forEach((t) => t.set(lt));
    S.insc.forEach((k) => k.set(0.3));
    S.CH.ring.set(0.25 + smooth(lt, c('ring'), c('ring', 3)) * 0.5);
    const exK = smooth(lt, c('explode'), c('explode', 0.6));
    const colK = smooth(lt, c('column', 0.8), c('column', 3.5));
    const fade = 1 - smooth(lt, c('vanish', 2), c('saved', 0.5)) * 0.75;
    // the guardian symbols: lit, then travelling together into one circle
    S.wallSyms.forEach((s, i) => {
      const a = s.userData.a + colK * (lt - c('column')) * 0.25;
      const r = lerp(8.3, 3.4, colK);
      s.position.set(Math.cos(a) * r, lerp(3.6, 5.6, colK), Math.sin(a) * r);
      s.set(clamp(exK + smooth(lt, c('symbols', i * 0.2), c('symbols', 0.4 + i * 0.2))) * fade);
    });
    crown.set(colK * 0.8 * fade);
    crown.rotation.z = lt * 0.2;
    burst.set(lt, { burst: c('explode') });
    const rk = smooth(lt, c('ring'), c('ring', 2.5));
    ring.scale.set(1, Math.max(0.001, rk), 1);
    ring.set(lt, rk * 0.8 * (1 - colK * 0.5) * fade);
    ringDecal.set(rk * 0.8 * fade);
    column.set(lt, colK * 0.5 * fade);
    shaft.set(colK * fade);
    bright.intensity = colK * 12 * fade;
    S.darkMist.set(lt, { opacity: 0.55 * (1 - colK) });
    L.flash = flashAt(lt, [c('explode')], 2.5) * 0.9 + flashAt(lt, [c('column', 1)], 2) * 0.4;
    L.flashColor = [1, 0.85, 0.8];
    if (lt > c('explode') && lt < c('explode', 1.8)) ctx.shake = (1 - (lt - c('explode')) / 1.8) * 1.4;
    L.exposure = 1.12 + colK * 0.08 * fade;
    L.bloom = 0.8 + exK * 0.15;
    L.threshold = 0.6;
    setFog(ctx, colK > 0 ? new THREE.Color(0x0e0a0c).lerp(new THREE.Color(0x3a2a24), colK).getHex() : 0x0e0a0c, 8, 30 + colK * 10);
    // the people
    place(alr, aP.x, 0, aP.z, A.faceYaw(aP, lt > c('saved') ? lP : mP));
    place(leo, lP.x, 0, lP.z, A.faceYaw(lP, lt > c('saved') ? oP : mP));
    place(emma, eP.x, 0, eP.z, A.faceYaw(eP, lt > c('saved') ? lP : mP));
    place(oli, oP.x, 0, oP.z, A.faceYaw(oP, lt > c('saved', -0.5) ? lP : mP));
    pip.root.position.set(lP.x + 0.6, 1.6 + Math.sin(lt * 3) * 0.08, lP.z + 0.5);
    pip.root.rotation.y = leo.root.rotation.y;
    const rise = smooth(lt, c('column'), c('escape'));
    const gl = 2.4 * (1 - smooth(lt, c('vanish', 1), c('saved')) * 0.7);
    leo.update(lt, speak(ctx, 'LEO', lt, { armR: lt < c('saved') ? POSE.raiseR : undefined, elbowR: 0.1, ruby: gl, smile: lt > c('each') ? 0.8 : 0, brow: lt < c('vanish') ? -0.2 : 0 }));
    ruby.set(lt, gl);
    alr.update(lt, speak(ctx, 'ALARIC', lt, { fall: 1 - rise, staffGlow: 0.4 + rise, smile: lt > c('each') ? 0.6 : 0 }));
    emma.update(lt, speak(ctx, 'EMMA', lt, { armR: lt > c('symbols') && lt < c('column', 2) ? POSE.pointR : undefined, surprise: 0.4, smile: lt > c('saved') ? 0.7 : 0 }));
    oli.update(lt, speak(ctx, 'OLIVER', lt, { smile: lt > c('saved') ? 0.9 : 0, surprise: lt < c('saved') ? 0.5 : 0 }));
    pip.update(lt, { fly: 1, hop: lt > c('saved'), ears: lt > c('vanish') ? 0 : 0.6, surprise: 0.4 });
    // Malvek: dazzled, then gone
    const van = ease.in(seg(lt, c('vanish', 0.2), c('vanish', 2.2)));
    mal.root.visible = van < 0.98;
    place(mal, mP.x - smooth(lt, c('impossible'), c('symbols')) * 0.8, 0, mP.z, A.faceYaw(mP, lP));
    mal.root.scale.set(1 - van * 0.6, 1 - van * 0.9, 1 - van * 0.6);
    mal.update(lt, speak(ctx, 'MALVEK', lt, { armR: lt > c('explode') && lt < c('escape') ? [-1.9, 0.6, -0.4] : POSE.pointR, armL: lt > c('explode') && lt < c('escape') ? [-1.6, -0.5, 0.3] : undefined, lean: lt < c('escape') ? -0.15 : 0, brow: 0.9, head: lt < c('escape') ? [0.4, 0.2] : [0, 0] }));
    malMist.position.set(mal.root.position.x - mP.x, 0, 0);
    malMist.set(lt, { opacity: Math.max(smooth(lt, c('escape'), c('escape', 2)) * 0.8 * (1 - smooth(lt, c('vanish', 2), c('saved'))), bump(lt, c('vanish'), c('vanish', 2.6))) });
    ctx.shots(lt, [
      [0, { p: [3.4, 1.6, 4.4], p2: [3.2, 1.6, 4.0], t: [1.6, 1.8, 0.4], fov: 44 }],
      [c('explode', 0.4), { p: [4.4, 3.0, 2.6], p2: [4.8, 3.4, 2.8], t: [0, 2.0, 0], fov: 54 }],
      [c('ring'), { p: [1.4, 0.5, 4.6], p2: [1.4, 1.0, 4.2], t: [1.4, 1.4, 0], fov: 46 }],
      [c('impossible'), () => frameMove(mal, { side: 0.35, dist: 1.5, up: -0.1, fov: 30 }, { dist: 1.3 })],
      [c('symbols'), () => frame(emma, { side: 0.35, dist: 1.3, fov: 30 })],
      [c('symbols', 2.0), (st) => { ctx.orbit([0, 3.2, 0], 0.8 + st * 0.12, 6.2, 0.8, 52, [0, 4.0, 0]); }],
      [c('column', 2.5), { p: [3.0, 1.0, 3.6], p2: [3.3, 1.5, 3.2], t: [0, 4.6, 0], fov: 52 }],
      [c('escape'), () => frameMove(mal, { side: -0.3, dist: 1.5, up: -0.1, fov: 30 }, { dist: 1.25 })],
      [c('vanish'), { p: [-1.2, 1.4, 3.6], p2: [-1.4, 1.4, 3.2], t: [-4.4, 1.2, 0.2], fov: 40 }],
      [c('saved'), () => frameMove(oli, { side: -0.3, dist: 1.3, fov: 30 }, { dist: 1.15 })],
      [c('each'), { p: [2.35, 1.35, 2.6], p2: [2.35, 1.6, 3.8], t: [2.35, 1.2, 0.6], fov: 40 }],
    ]);
  };
}

// ======================================================================= chapter 20: the beginning of a greater adventure
function ch20(ctx) {
  const c = ctx.cue;
  const G = sets(ctx, ['study', 'window', 'void']);
  fog(ctx, 0x140c08, 8, 30);
  // the great map
  stoneRoom(G.study, { w: 6, d: 6, h: 3.4 });
  G.study.add(new THREE.HemisphereLight(0xffe0b8, 0x201410, 0.55));
  SET.point(G.study, 0xffc080, 8, 8, [0.4, 2.6, 1.0]);
  const table = new THREE.Group();
  SET.box(3.3, 0.1, 2.4, SET.std(0x3a2414), 0, 0.84, 0, table);
  for (const [x, z] of [[-1.5, -1.0], [1.5, -1.0], [-1.5, 1.0], [1.5, 1.0]]) SET.box(0.12, 0.84, 0.12, SET.std(0x2a1a10), x, 0.42, z, table);
  const map = new THREE.Mesh(new THREE.PlaneGeometry(3, 2.1), SET.std(0xffffff, { map: SET.mapTex(1024, { veils: 1 }) }));
  map.rotation.x = -PI / 2;
  map.position.y = 0.9;
  table.add(map);
  G.study.add(table);
  for (const x of [-2.4, 2.4]) { const b = SET.bookshelf(1.2, 2.4, x > 0 ? 5 : 6); b.position.set(x, 0, -2.75); G.study.add(b); }
  const alr = A.alaric({ eldoria: true }), leo = A.leo(), oli = A.oliver(), emma = A.emma(), pip = new A.Pip();
  G.study.add(alr.root, leo.root, oli.root, emma.root, pip.root);
  place(alr, 0, 0, -1.6, 0);
  place(leo, 0.4, 0, 1.6, PI);
  place(oli, 1.9, 0, 0.6, -PI / 2);
  place(emma, -1.9, 0, 0.5, PI / 2);
  place(pip, 1.0, 1.0, 0.3, PI);
  // the window and the sky beyond
  stoneRoom(G.window, { w: 5, d: 5, h: 3.2 });
  G.window.add(new THREE.HemisphereLight(0x8a9ac0, 0x201810, 0.4));
  const dawnTex = canvasTex(512, 512, (g, w) => {
    const gr = g.createLinearGradient(0, 0, 0, w);
    gr.addColorStop(0, '#16204a'); gr.addColorStop(0.55, '#7a5a8a'); gr.addColorStop(0.8, '#f0a070'); gr.addColorStop(1, '#ffd8a0');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
    const R = rng(8);
    for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(255,255,255,${(0.2 + R() * 0.6) * (1 - i / 160)})`; g.beginPath(); g.arc(R() * w, R() * w * 0.5, R() * 1.4, 0, TAU); g.fill(); }
    g.fillStyle = '#2a2a3a';
    g.beginPath(); g.moveTo(0, w); for (let x = 0; x <= w; x += 32) g.lineTo(x, w * 0.82 - Math.abs(Math.sin(x * 0.03)) * 50 - R() * 20); g.lineTo(w, w); g.fill();
  });
  const win = new THREE.Mesh(new THREE.CircleGeometry(1.2, 48), new THREE.MeshBasicMaterial({ map: dawnTex }));
  win.position.set(0, 1.9, -2.48);
  G.window.add(win);
  const wf = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.07, 8, 48), SET.std(0x4a3a2a));
  wf.position.copy(win.position);
  G.window.add(wf);
  SET.point(G.window, 0xffc0a0, 1.5, 6, [0, 2.3, -2.2]);
  const leoW = A.leo();
  G.window.add(leoW.root);
  place(leoW, 0, 0, -1.5, PI);
  const rubyW = leoW.holdRuby(1, 0.06);
  // beneath a sky without stars
  skyDome(G.void, SKIES.starless);
  const fl = new THREE.Mesh(new THREE.CircleGeometry(30, 48), SET.std(0x050407, { r: 0.25, m: 0.6 }));
  fl.rotation.x = -PI / 2;
  G.void.add(fl);
  const throne = new THREE.Group();
  throne.position.set(0, 0, -4.4);
  const tm = SET.std(0x0a0810, { m: 0.5, r: 0.4, flat: true });
  SET.box(1.8, 0.9, 1.4, tm, 0, 0.45, 0, throne);
  SET.box(1.8, 4.2, 0.3, tm, 0, 2.1, -0.6, throne);
  for (const s of [-1, 1]) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.2, 5), tm); sp.position.set(s * 0.8, 4.8, -0.6); throne.add(sp); }
  G.void.add(throne);
  const sk = A.shadowKing();
  place(sk, 0, 0, -3.6, 0);
  G.void.add(sk.root);
  const stone = new THREE.Group();
  stone.position.set(0, 0, -0.6);
  SET.box(1.0, 1.3, 0.35, SET.std(0x2a2630, { flat: true }), 0, 0.65, 0, stone);
  const carving = F.decal(symbolTex(2, '#ffcf6e', { glow: 22 }), 0.8, { flat: false });
  carving.position.set(0, 0.85, 0.18);
  stone.add(carving);
  const carvL = new THREE.PointLight(0xffc060, 0, 5, 1.6);
  carvL.position.set(0, 1.0, 0.8);
  stone.add(carvL);
  G.void.add(stone);
  G.void.add(new THREE.HemisphereLight(0x3a2a5a, 0x050308, 0.7));
  SET.point(G.void, 0x8a50ff, 8, 10, [0, 3.2, -6.4]);
  const backGlow = F.glow(0x6a30c0, 9, 0.45);
  backGlow.position.set(0, 3.0, -7.5);
  G.void.add(backGlow);
  SET.point(G.void, 0x6a4aa0, 3, 8, [2.0, 2.4, -1.4]);
  const vMist = F.mist({ center: [0, 0.4, -2], box: [16, 0.8, 16], count: 90, size: 3, opacity: 0.6, color: 0x0a0612, seed: 17 });
  G.void.add(vMist);
  return (lt) => {
    const L = ctx.look;
    const set = lt < c('window') ? 'study' : lt < c('shadowking') ? 'window' : 'void';
    G.show(set);
    if (set === 'study') {
      setFog(ctx, 0x140c08, 8, 30);
      L.bloom = 0.6; L.threshold = 0.8; L.tint = [1.06, 0.98, 0.9];
      alr.update(lt, speak(ctx, 'ALARIC', lt, { head: [0, lt < c('mystery') ? 0.45 : 0.15], armR: lt < c('mystery', 2) ? [-0.9, 0.1, -0.1] : undefined, elbowR: 0.3, staffGlow: 0.6, smile: 0.2 }));
      leo.update(lt, { head: [0, 0.45], ruby: 0.4 });
      oli.update(lt, { head: [0, 0.45], smile: 0.4 });
      emma.update(lt, { head: [0, 0.45] });
      pip.update(lt, { look: [0, 0.4] });
      ctx.shots(lt, [
        [0, { p: [0.3, 2.9, 2.6], p2: [0.2, 2.5, 1.6], t: [0, 0.9, -0.2], fov: 42 }],
        [c('map'), { p: [0.2, 2.6, 0.9], p2: [0.1, 2.1, 0.35], t: [0, 0.9, -0.15], fov: 42 }],
        [c('mystery'), () => frameMove(alr, { side: 0.35, dist: 1.6, fov: 30 }, { dist: 1.3 })],
        [c('mystery', 5.0), { p: [2.4, 1.7, 2.6], p2: [2.0, 1.6, 2.2], t: [0, 1.1, 0], fov: 44 }],
      ]);
      return;
    }
    if (set === 'window') {
      setFog(ctx, 0x0e0c10, 6, 20);
      L.bloom = 0.65; L.threshold = 0.78; L.tint = [1.02, 0.98, 1.02];
      leoW.update(lt, { head: [0, -0.05], ruby: 0.5, armR: [-0.4, 0, -0.1] });
      rubyW.set(lt, 0.5);
      ctx.shots(lt, [
        [c('window'), { p: [0.5, 1.4, 1.6], p2: [0.3, 1.45, 0.8], t: [0, 1.6, -2.4], fov: 42 }],
        [c('window', 3.6), () => frameMove(leoW, { side: 0.4, dist: 1.1, fov: 30 }, { side: 0.3, dist: 0.95 })],
      ]);
      return;
    }
    setFog(ctx, 0x020104, 6, 30);
    L.bloom = 0.9; L.threshold = 0.5; L.sat = 0.85; L.tint = [0.98, 0.94, 1.06];
    vMist.set(lt);
    const gk = smooth(lt, c('shadowking', 3.0), c('shadowking', 6.0));
    carving.set(0.1 + gk * (0.8 + 0.2 * Math.sin(lt * 3)));
    carvL.intensity = gk * 3;
    sk.update(lt, speak(ctx, 'SHADOWKING', lt, { head: [0, 0.35], armR: lt > c('time', 1) ? [-0.8, 0.1, -0.2] : undefined }));
    ctx.shots(lt, [
      [c('shadowking'), { p: [0.6, 1.6, 5.0], p2: [0.4, 1.7, 3.6], t: [0, 2.4, -3.6], fov: 40 }],
      [c('shadowking', 3.0), { p: [0.3, 1.3, 0.9], p2: [0.2, 1.1, 0.6], t: [0, 0.85, -0.42], fov: 36 }],
      [c('time'), () => frameMove(sk, { side: 0.3, dist: 2.2, up: -0.3, fov: 30 }, { dist: 1.7 })],
    ]);
  };
}

// ======================================================================= epilogue: the watch that remembered
function epilogue(ctx) {
  const c = ctx.cue;
  const G = sets(ctx, ['ext', 'room', 'bed']);
  ctx.fadeOut = 3.0;
  fog(ctx, 0x2a2a30, 30, 220);
  // the lonely tower
  skyDome(G.ext, { top: 0x2a2c36, horizon: 0x6a6a72, bottom: 0x1e1e22 });
  SET.lonelyTower(G.ext);
  G.ext.add(new THREE.HemisphereLight(0x9a9aaa, 0x202024, 0.9));
  const eSun = new THREE.DirectionalLight(0xc8c8d8, 0.7);
  eSun.position.set(-20, 30, 20);
  G.ext.add(eSun);
  // the room where the watch lies
  stoneRoom(G.room, { w: 4.6, d: 4.6, h: 3.0, wall: '#4a4650' });
  G.room.add(new THREE.HemisphereLight(0x8a8aa0, 0x100c10, 0.6));
  SET.point(G.room, 0x9aa0c0, 1.5, 6, [-1.2, 2.6, 1.2]);
  const tbl = SET.cyl(0.55, 0.45, 0.9, SET.std(0x5a5660, { flat: true }), 0, 0.45, 0, G.room, 10);
  const watch = SET.goldenWatch(0.13);
  watch.rotation.x = -PI / 2;
  watch.position.set(0, 0.93, 0);
  G.room.add(watch);
  watch.userData.lid.rotation.y = -2.3;
  const wGlowL = SET.point(G.room, 0xffc060, 0, 4, [0, 1.3, 0.2]);
  SET.candle(G.room, 0.35, 0.9, -0.25, 0.9);
  const candleL = SET.point(G.room, 0xffb060, 1.6, 5, [0.4, 1.3, -0.2]);
  const hood = A.hoodedFigure();
  place(hood, 0, 0, -0.9, 0);
  G.room.add(hood.root);
  const syms = [];
  for (let i = 0; i < 6; i++) { const s = symSprite(i, '#ffd27a', 0.18); G.room.add(s); syms.push(s); }
  const dust = F.particles({ count: 140, mode: 'float', center: [0, 1.4, 0], box: [4, 2.4, 4], color: 0xffe0b0, size: 0.025, swirl: 0.3, seed: 3 });
  G.room.add(dust);
  // Leo asleep at home
  const BR = SET.room(G.bed, { w: 4.6, d: 4.2, h: 2.7, wall: '#34405a', floor: '#5a3e28' });
  G.bed.add(new THREE.HemisphereLight(0x5060a0, 0x101010, 0.4));
  const bd = SET.bed(0x2a4a7a);
  bd.position.set(-1.0, 0, -0.9);
  G.bed.add(bd);
  const blanket = SET.box(1.06, 0.12, 1.3, SET.std(0x2a4a7a), -1.0, 0.98, -0.5, G.bed);
  const side = SET.box(0.5, 0.6, 0.45, SET.std(0x5a3a24), -0.15, 0.3, -1.7, G.bed);
  const sideRuby = F.ruby(0.05, { lightPower: 1.0, lightDist: 4, haloScale: 0.7 });
  sideRuby.position.set(-0.15, 0.68, -1.7);
  G.bed.add(sideRuby);
  const moonWin = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.2), new THREE.MeshBasicMaterial({ color: 0x1a2444 }));
  moonWin.position.set(1.0, 1.55, -2.09);
  G.bed.add(moonWin);
  const moonL = new THREE.DirectionalLight(0x8aa0d8, 0.5);
  moonL.position.set(2, 3, -4);
  moonL.target.position.set(-1, 0.5, -0.9);
  G.bed.add(moonL, moonL.target);
  const leo = A.leo();
  G.bed.add(leo.root);
  place(leo, -1.0, 0.84, -0.57, 0);
  return (lt) => {
    const L = ctx.look;
    const set = lt < c('tick') ? 'ext' : lt >= c('sleep') && lt < c('rememberw', -0.6) ? 'bed' : 'room';
    G.show(set);
    if (set === 'ext') {
      setFog(ctx, 0x4a4a52, 30, 220);
      L.bloom = 0.5; L.threshold = 0.85; L.sat = 0.6;
      ctx.shots(lt, [[0, { p: [7, 1.4, 26], p2: [5, 2.2, 19], t: [0, 10, 0], t2: [0, 12, 0], fov: 42 }]]);
      return;
    }
    if (set === 'room') {
      setFog(ctx, 0x0c0a0e, 6, 18);
      L.bloom = 0.6; L.threshold = 0.78; L.sat = 0.85; L.tint = [1.04, 0.98, 0.92];
      dust.set(lt);
      const back = smooth(lt, c('remember'), c('remember', 1.5)) * (1 - smooth(lt, c('sleep', -0.5), c('sleep')));
      const lateBack = smooth(lt, c('rememberw'), c('rememberw', 1)) * (1 - smooth(lt, c('final', 2), c('final', 5)));
      const spin = back + lateBack;
      const tick = Math.floor(lt);
      const H = watch.userData.hands;
      const rev = (lt - c('remember')) * 6 * back + (lt - c('rememberw')) * 4 * lateBack;
      H[1].rotation.z = -(tick / 60) * TAU + rev;
      H[0].rotation.z = -(tick / 720) * TAU - 0.8 + rev / 12;
      const gk = 0.35 + spin * 0.65;
      watch.userData.glow.material.opacity = gk * 0.3;
      watch.userData.face.material.emissiveIntensity = gk * 0.3;
      wGlowL.intensity = gk * 1.2;
      watch.userData.lid.rotation.y = -2.3 + smooth(lt, c('final', 2.5), c('final', 5.5)) * 2.3;
      syms.forEach((s, i) => {
        const a = (i / 6) * TAU - lt * 1.2 * spin;
        s.position.set(Math.cos(a) * 0.35, 1.05 + spin * 0.15 + Math.sin(lt * 2 + i) * 0.02, Math.sin(a) * 0.35);
        s.set(spin * 0.9);
      });
      candleL.intensity = 1.6 * (0.9 + 0.1 * Math.sin(lt * 9));
      hood.update(lt, speak(ctx, 'HOODED', lt, { head: [0, 0.55], armR: lt > c('guardian') && lt < c('remember', 1) ? [-0.9, 0.1, -0.1] : undefined }));
      L.aberr = lateBack * 0.0015;
      ctx.shots(lt, [
        [c('tick'), { p: [0.35, 1.6, 0.7], p2: [0.25, 1.4, 0.5], t: [0, 0.93, 0], fov: 36 }],
        [c('guardian'), () => frameMove(hood, { side: 0.35, dist: 1.6, up: -0.4, fov: 32, look: [0, -0.2, 0] }, { dist: 1.3 })],
        [c('remember'), { p: [0.6, 1.25, 0.6], p2: [0.4, 1.2, 0.45], t: [0, 0.96, 0], fov: 38 }],
        [c('rememberw', -0.6), { p: [0.45, 1.55, 0.8], p2: [0.35, 1.4, 0.6], t: [0, 0.93, 0], fov: 36 }],
        [c('final'), { p: [0.8, 1.6, 1.2], p2: [1.6, 2.0, 2.0], t: [0, 0.95, 0], fov: 38, e: ease.sine }],
      ]);
      return;
    }
    setFog(ctx, 0x05060a, 4, 20);
    L.bloom = 0.8; L.threshold = 0.6; L.tint = [0.94, 0.96, 1.06];
    sideRuby.set(lt, 0.45 + 0.1 * Math.sin(lt * 1.3));
    leo.update(lt, { fall: 1, eyesClosed: 1, head: [0.3, 0], y: 0.84 });
    ctx.shots(lt, [
      [c('sleep'), { p: [0.25, 2.4, 0.5], p2: [0.0, 2.25, 0.1], t: [-0.85, 0.9, -1.35], fov: 40, e: ease.sine }],
      [c('sleep', 3.6), { p: [-0.2, 1.5, -0.7], p2: [-0.3, 1.4, -0.9], t: [-0.9, 0.85, -1.55], fov: 36 }],
    ]);
  };
}

// ======================================================================= end credits
function credits(ctx) {
  const { scene } = ctx;
  fog(ctx, 0x000000, 4, 28);
  ctx.fadeIn = 1.0;
  ctx.fadeOut = 1.5;
  ctx.base = { bloom: 0.9, threshold: 0.35, radius: 0.7, vig: 0.7, grain: 0.04, exposure: 0.8 };
  scene.add(new THREE.HemisphereLight(0x402030, 0x000000, 0.4));
  const floor = new THREE.Mesh(new THREE.CircleGeometry(24, 48), SET.std(0x0b0708, { r: 0.35, m: 0.5 }));
  floor.rotation.x = -PI / 2;
  scene.add(floor);
  const ring = F.decal(symbolRingTex('#ff4a5a'), 5.2);
  ring.position.y = 0.01;
  scene.add(ring);
  const gem = F.ruby(0.2, { lightPower: 8, lightDist: 8 });
  gem.position.set(0, 0.9, 0);
  scene.add(gem);
  const embers = F.particles({ count: 200, mode: 'rise', center: [0, 0, 0], box: [9, 0.2, 9], color: 0xff5040, color2: 0xffa060, size: 0.05, life: 6, vel: [0, 0.5, 0], swirl: 0.6, seed: 4 });
  scene.add(embers);
  const roll = typeof document !== 'undefined' ? document.getElementById('roll') : null;
  return (lt) => {
    const rh = roll ? roll.offsetHeight : 900;
    gem.set(lt, 0.4);
    ring.rotation.z = lt * 0.04;
    ring.set(0.25);
    embers.set(lt);
    ctx.shots(lt, [[0, { p: [0, 3.2, 7.2], p2: [0, 3.0, 6.4], t: [0, 0.4, 0], fov: 36 }]]);
    ctx.creditsK = Math.min(smooth(lt, 0.2, 1.2), 1 - smooth(lt, 15.0, 15.9));
    ctx.creditsY = lerp(560, -rh - 30, seg(lt, 0.4, 15.2));
  };
}

export default { ch14, ch15, ch16, ch17, ch18, ch19, ch20, epilogue, credits };
