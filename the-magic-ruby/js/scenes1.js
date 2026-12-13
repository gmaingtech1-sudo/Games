// Scenes: opening titles, prologue, chapters 1-6.
import * as THREE from 'three';
import * as F from './fx.js';
import * as A from './actors.js';
import * as SET from './sets.js';
import { sets, fog, setFog, skyDome, SKIES, rain, speak, place, symSprite, frame, frameMove, headYaw, win } from './rig.js';
import { PI, TAU, clamp, lerp, smooth, bump, seg, ease, fbm, rng, symbolTex, symbolRingTex, textTex, canvasTex, v3 } from './core.js';

const { POSE } = A;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const flashAt = (lt, times, decay = 7) => times.reduce((a, ft) => (lt >= ft && lt < ft + 1.2 ? Math.max(a, Math.exp(-(lt - ft) * decay) * (0.7 + 0.3 * Math.sin((lt - ft) * 60))) : a), 0);
const heartbeat = (t) => { const x = t % 1.05; return Math.exp(-((x - 0.1) ** 2) / 0.004) + 0.6 * Math.exp(-((x - 0.32) ** 2) / 0.004); };

// ======================================================================= opening titles
function title(ctx) {
  const { scene } = ctx;
  fog(ctx, 0x000000, 4, 28);
  ctx.fadeIn = 1.5;
  ctx.fadeOut = 1.4;
  ctx.base = { bloom: 0.95, threshold: 0.3, radius: 0.7, vig: 0.65, grain: 0.04 };
  scene.add(new THREE.HemisphereLight(0x402030, 0x000000, 0.5));
  const floor = new THREE.Mesh(new THREE.CircleGeometry(24, 48), SET.std(0x0b0708, { r: 0.35, m: 0.5 }));
  floor.rotation.x = -PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const ring = F.decal(symbolRingTex('#ff4a5a'), 5.2);
  ring.position.y = 0.01;
  scene.add(ring);
  const gem = F.ruby(0.26, { lightPower: 14, lightDist: 10 });
  gem.position.set(0, 1.05, 0);
  scene.add(gem);
  const embers = F.particles({ count: 260, mode: 'rise', center: [0, 0, 0], box: [9, 0.2, 9], color: 0xff5040, color2: 0xffa060, size: 0.06, life: 6, vel: [0, 0.55, 0], swirl: 0.6, seed: 4 });
  const dust = F.particles({ count: 300, mode: 'float', center: [0, 2, 0], box: [14, 5, 14], color: 0xffd0c0, size: 0.03, swirl: 0.3, opacity: 0.5, seed: 5 });
  scene.add(embers, dust);
  return (lt) => {
    gem.set(lt, 0.3 + smooth(lt, 0.5, 7) * 0.8);
    gem.position.y = 1.05 + Math.sin(lt * 1.2) * 0.04;
    ring.rotation.z = lt * 0.04;
    ring.set(0.12 + 0.6 * smooth(lt, 1, 6));
    embers.set(lt);
    dust.set(lt);
    ctx.shots(lt, [[0, { p: [0, 1.5, 6.6], p2: [0, 1.3, 3.8], t: [0, 1.85, 0], t2: [0, 1.7, 0], fov: 36, e: ease.out }]]);
    ctx.titleK = Math.min(smooth(lt, 2.0, 4.0), 1 - smooth(lt, 10.2, 12.0));
    ctx.titleSubK = Math.min(smooth(lt, 4.6, 6.0), 1 - smooth(lt, 10.2, 12.0));
  };
}

// ======================================================================= prologue
function prologue(ctx) {
  const c = ctx.cue;
  const G = sets(ctx, ['city', 'chamber', 'spark', 'town']);
  fog(ctx, 0x2a0e08, 60, 320);
  ctx.fadeIn = 1.2;
  ctx.fadeOut = 1.5;

  // ---- the burning city
  skyDome(G.city, SKIES.burning);
  SET.lights(G.city, { hemi: [0xff9060, 0x1a0a08, 0.6], sun: { color: 0xff6a3a, i: 1.6, pos: [-60, 40, -80] } });
  const C = SET.city(G.city, { style: 'burning', seed: 5 });
  G.city.add(SET.terrain({ size: 700, seg: 70, color: 0x2a1c14, color2: 0x1a120c, height: (x, z) => (fbm(x * 0.012, z * 0.012, 3) * 16 - 6) * smooth(Math.hypot(x, z), 30, 90) - 2.5 }));
  const towers = C.userData.towers;
  const fires = [], smokes = [];
  towers.slice(1, 10).forEach((tw, i) => {
    const y = 5 + (i % 3) * 3;
    const f = F.fire({ center: [tw.position.x, y, tw.position.z], radius: 1.6, height: 3.5, count: 50, seed: i + 3, light: i < 3, power: 60 });
    G.city.add(f);
    fires.push(f);
    const gl = F.glow(0xff6a20, 14, 0.55);
    gl.position.set(tw.position.x, y + 1.5, tw.position.z);
    G.city.add(gl);
    if (i % 2 === 0) {
      const sm = F.mist({ mode: 'rise', center: [tw.position.x, y + 3, tw.position.z], box: [4, 1, 4], count: 26, size: 16, opacity: 0.5, vel: [2, 4, 0.5], life: 8, swirl: 1, color: 0x140a08, seed: i + 30 });
      G.city.add(sm);
      smokes.push(sm);
    }
  });
  const embers = F.particles({ count: 600, mode: 'rise', center: [0, 4, 0], box: [70, 2, 70], color: 0xff8a30, color2: 0xffd070, size: 0.35, life: 7, vel: [1.5, 3.5, 0], swirl: 1.5, seed: 9 });
  G.city.add(embers);
  const bolts = [F.lightning(3, 0xffd8ff), F.lightning(8, 0xffd8ff)];
  bolts[0].position.set(-30, 80, -60);
  bolts[1].position.set(40, 85, -40);
  G.city.add(...bolts);
  const falling = towers[1];
  const fallPos = falling.position.clone();
  const dustBurst = F.particles({ count: 300, mode: 'burst', center: [fallPos.x - 8, 6, fallPos.z], shape: 'sphere', radius: 1, color: 0x6a4a3a, size: 3, spread: 14, grav: -1, additive: false, opacity: 0.7, scale: 300, seed: 12 });
  G.city.add(dustBurst);

  // ---- the hidden chamber, in its days of glory
  const CH = SET.chamber(G.chamber, { r: 10, h: 9, pillars: 10, stone: '#a89272', mortar: '#5a4a38', ringColor: '#ffd27a', seed: 3, shelfOffset: 0 });
  SET.point(G.chamber, 0x9a6aff, 6, 8, [0, 2.6, 6.4]);
  SET.lights(G.chamber, { hemi: [0xffd8a0, 0x302010, 0.45] });
  SET.point(G.chamber, 0xffb060, 30, 22, [-5, 6, -3]);
  SET.point(G.chamber, 0xffb060, 22, 22, [5, 6, 4]);
  const doorArch = SET.arch(1.8, 2.6, 0.5, SET.std(0x8a7a60));
  doorArch.position.set(0, 0, 9.7);
  G.chamber.add(doorArch);
  const doorDark = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 3.5), new THREE.MeshBasicMaterial({ color: 0x000000 }));
  doorDark.position.set(0, 1.75, 9.9);
  doorDark.rotation.y = PI;
  G.chamber.add(doorDark);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.4;
    const fl = F.glow(0xffa040, 1.2, 0.9);
    fl.position.set(Math.cos(a) * 9.5, 3.2, Math.sin(a) * 9.5);
    G.chamber.add(fl);
  }
  const wiz = A.oldWizard();
  const wom = A.youngWoman();
  const mal = A.malvek();
  G.chamber.add(wiz.root, wom.root, mal.root);
  const womRuby = wom.holdRuby(1, 0.1, { lightPower: 5 });
  const gem = F.ruby(0.11, { lightPower: 10, lightDist: 14 });
  gem.position.copy(CH.pedTop);
  G.chamber.add(gem);
  const shield = F.shield({ radius: 1.4, color: 0xffc040 });
  G.chamber.add(shield);
  const darkBeam = F.beam(0x9a3aff, 0.09);
  G.chamber.add(darkBeam);
  const malMist = F.mist({ center: [0, 0.8, 8.4], box: [3, 1.6, 2], count: 70, size: 3, opacity: 0.6, seed: 7 });
  G.chamber.add(malMist);
  const syms = [];
  for (let i = 0; i < 6; i++) {
    const s = symSprite(i, '#ffd27a', 0.75);
    G.chamber.add(s);
    syms.push(s);
  }
  const wizPos = V(-0.9, 0.42, 0.9), malPos = V(0, 0, 8.0);
  const womPath1 = [V(0, 0, 9.6), V(0.7, 0, 6.2), V(1.7, 0, 3.6), V(2.0, 0, 3.0)];
  const womPath2 = [V(2.0, 0, 3.0), V(1.4, 0.42, 1.6), V(0.75, 0.42, 0.8)];
  const malPath = [V(0, 0, 10.2), V(0, 0, 8.0)];
  const flashT = c('flash', 0.7);

  // ---- the spark crossing between worlds
  skyDome(G.spark, { top: 0x01020a, horizon: 0x0c1430, bottom: 0x010103, stars: 1.4 });
  G.spark.add(new THREE.HemisphereLight(0x6070a0, 0x000000, 0.3));
  const sheet = F.particles({ count: 1200, mode: 'float', center: [0, 2, 0], box: [0.5, 44, 80], color: 0x7ab0ff, color2: 0xd0a0ff, size: 0.22, swirl: 0.3, seed: 21 });
  G.spark.add(sheet);
  const ripple = F.decal(canvasTex(256, 256, (g, w) => { g.strokeStyle = '#bfe0ff'; g.lineWidth = 6; g.shadowColor = '#9ad0ff'; g.shadowBlur = 18; g.beginPath(); g.arc(w / 2, w / 2, w * 0.4, 0, TAU); g.stroke(); }), 1, { flat: false });
  ripple.rotation.y = PI / 2;
  G.spark.add(ripple);
  const spark = F.glow(0xff3048, 2.2, 1), sparkCore = F.glow(0xffe0e0, 0.5, 1);
  G.spark.add(spark, sparkCore);
  const trail = [];
  for (let i = 0; i < 16; i++) { const g = F.glow(0xff3048, 1.4 - i * 0.07, 0.55 - i * 0.03); G.spark.add(g); trail.push(g); }
  const sPath = new THREE.CatmullRomCurve3([V(-40, 10, -6), V(-14, 6, -2), V(0, 4, 0), V(16, 0, 3), V(32, -8, 6), V(44, -17, 9)]);
  let uCross = 0.4;
  for (let u = 0; u < 1; u += 0.002) if (sPath.getPointAt(u).x >= 0) { uCross = u; break; }
  const s0 = c('spark', 0.2), s1 = c('spark', 6.2);
  const tCross = s0 + (s1 - s0) * uCross;
  const world = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), SET.std(0x0a0c14));
  world.rotation.x = -PI / 2;
  world.position.set(44, -20, 9);
  G.spark.add(world);
  const townLights = F.particles({ count: 400, mode: 'float', center: [48, -19.8, 12], box: [70, 0.1, 70], color: 0xffc070, color2: 0xfff0c0, size: 0.35, swirl: 0, vel: [0, 0, 0], seed: 3 });
  G.spark.add(townLights);

  // ---- Ashbourne, centuries later
  const town = SET.ashbourne(G.town, { time: 'afternoon' });
  skyDome(G.town, SKIES.afternoon);
  const TL = SET.lights(G.town, { hemi: [0xbcd4ff, 0x6a5a4a, 1.5], sun: { color: 0xffd8a8, i: 2.4, pos: [22, 30, 14], target: [0, 0, -2], shadow: true, area: 26 } });
  const leo = place(A.leo(), 0, 0, 6, PI);
  G.town.add(leo.root);
  const birds = F.particles({ count: 14, mode: 'orbit', center: [0, 22, -20], shape: 'ring', radius: 12, box: [1, 3, 1], color: 0x2a2a30, size: 1.2, swirl: 0.25, additive: false, seed: 6 });
  G.town.add(birds);

  return (lt) => {
    const L = ctx.look;
    // which set is on screen
    const set = lt < c('chamber') ? 'city' : lt < c('spark') ? 'chamber' : lt < c('ashbourne') ? 'spark' : 'town';
    G.show(set);

    if (set === 'city') {
      setFog(ctx, 0x2a0e08, 60, 320);
      L.bloom = 1.0; L.threshold = 0.55; L.tint = [1.08, 0.95, 0.88];
      for (const f of fires) f.set(lt, 1);
      for (const s of smokes) s.set(lt);
      embers.set(lt);
      const fl = flashAt(lt, [1.4, 5.0, 9.6, 12.4]);
      bolts[0].set(lt > 4 && lt < 6.5 ? fl : 0);
      bolts[1].set(lt < 4 || lt > 9 ? fl : 0);
      L.flash = fl * 0.22;
      L.flashColor = [0.9, 0.8, 1];
      const fk = ease.in(seg(lt, 8.4, 12.6));
      falling.rotation.z = fk * 1.35;
      dustBurst.set(lt, { burst: 12.6 });
      if (lt > 12.4 && lt < 14) ctx.shake = (1 - seg(lt, 12.4, 14)) * 1.5;
      ctx.shots(lt, [
        [0, { p: [-70, 42, 92], p2: [-48, 32, 66], t: [0, 12, 0], t2: [0, 10, 0], fov: 40 }],
        [c('towers'), { p: [fallPos.x + 36, 14, fallPos.z + 40], p2: [fallPos.x + 26, 11, fallPos.z + 30], t: [fallPos.x, 12, fallPos.z], t2: [fallPos.x - 4, 8, fallPos.z], fov: 38 }],
      ]);
      return;
    }

    if (set === 'chamber') {
      setFog(ctx, 0x140a06, 10, 34);
      L.bloom = 0.9; L.threshold = 0.6; L.tint = [1.05, 0.98, 0.9];
      const flashK = smooth(lt, flashT - 0.15, flashT) * (1 - smooth(lt, flashT + 0.3, flashT + 2.4));
      const gone = lt > flashT + 0.1;
      // the woman runs in, then takes the ruby
      let wW = { walk: null };
      const t1 = c('woman', -0.8), t2 = c('take', 2.6);
      if (lt < t2) { wW = A.walkAlong(wom, lt, t1, t1 + 2.6, womPath1, { strideLen: 1.1 }); }
      else wW = A.walkAlong(wom, lt, t2, t2 + 1.2, womPath2);
      if (lt < t1) wom.root.position.set(0, -10, 0);
      const takeT = t2 + 1.4;
      const holding = lt > takeT;
      if (!wW.moving && lt > t1 + 2.6) wom.root.rotation.y = holding ? A.faceYaw(wom.root.position, V(0, 0, 9)) - 0.6 : A.faceYaw(wom.root.position, wizPos);
      const womArmR = lt > takeT - 0.7 && lt < takeT + 0.3 ? POSE.reachR : holding ? (lt > flashT - 1.2 ? POSE.raiseR : POSE.chestR) : undefined;
      wom.update(lt, speak(ctx, 'WOMAN', lt, { walk: wW.walk, run: lt < t1 + 2.6, stride: 1.1, armR: womArmR, elbowR: holding && lt < flashT - 1.2 ? 1.2 : 0.2, brow: -0.6, ruby: 1.2 + flashK * 3 }));
      womRuby.visible = holding && !gone;
      wom.root.visible = !gone && lt > t1;
      gem.visible = !holding;
      gem.set(lt, 1.1 + smooth(lt, c('symbols'), c('symbols', 3)) * 0.6);
      gem.position.y = CH.pedTop.y + Math.sin(lt * 1.5) * 0.02;
      // the guardian
      place(wiz, wizPos.x, wizPos.y, wizPos.z, 0);
      const facingMal = lt > c('malvek', -0.5);
      wiz.root.rotation.y = facingMal ? A.faceYaw(wizPos, malPos) : lt > c('woman') ? A.faceYaw(wizPos, wom.root.position) : A.faceYaw(wizPos, V(0, 0, 0));
      const staffUp = lt > c('symbols', 0.4) && lt < c('malvek');
      const fighting = lt > c('fight', 0.4) && lt < c('threat', -0.4);
      const lookWom = lt > c('take') && lt < c('take', 5);
      wiz.update(lt, speak(ctx, 'WIZARD', lt, {
        armR: staffUp ? POSE.staffUp : fighting ? POSE.staffFwd : [-0.3, 0, -0.1], elbowR: staffUp ? 0.2 : 0.5,
        armL: fighting ? POSE.shieldL : undefined, staffGlow: staffUp ? 1.6 : fighting ? 2 : 0.7,
        head: lookWom ? [0.9, 0] : [0, 0], brow: lt > c('malvek') ? 0.4 : 0, smile: lt > c('nottoday') ? 0.6 : 0,
      }));
      // Malvek
      const mIn = c('malvek', -1.4);
      mal.root.visible = lt > mIn - 0.2;
      const mw = A.walkAlong(mal, lt, mIn, mIn + 1.6, malPath);
      mal.root.rotation.y = PI;
      const casting = lt > c('fight', 0.3) && lt < c('threat', -0.5);
      mal.update(lt, speak(ctx, 'MALVEK', lt, { walk: mw.walk, armR: casting ? POSE.pointR : undefined, brow: 0.8, smile: lt < c('name') ? 0.4 : 0 }));
      malMist.set(lt, { opacity: 0.6 * smooth(lt, mIn - 0.5, mIn + 0.5) });
      // the six symbols
      const sk = smooth(lt, c('symbols', 0.6), c('symbols', 2.6)) * (1 - smooth(lt, flashT, flashT + 0.6));
      syms.forEach((s, i) => {
        const a = (i / 6) * TAU + lt * 0.12;
        s.position.set(Math.cos(a) * 1.8, 0.5 + sk * 1.6 + Math.sin(lt * 1.3 + i) * 0.05, Math.sin(a) * 1.8);
        s.set(sk * (fighting ? 0.7 : 1));
      });
      CH.ring.set(0.25 + 0.75 * sk);
      CH.shaft.set(1);
      // battle
      const fk = smooth(lt, c('fight', 0.4), c('fight', 1.0)) * (1 - smooth(lt, c('threat', -0.6), c('threat')));
      const shieldPos = V(-0.75, 1.7, 1.9);
      shield.position.copy(shieldPos);
      shield.lookAt(0, 1.7, 8);
      shield.rotateY(PI);
      shield.set(lt, fk * (0.9 + 0.1 * Math.sin(lt * 23)), 0.05 * fk);
      const hand = mal.handWorld(1, V());
      G.chamber.worldToLocal(hand);
      darkBeam.set(hand, shieldPos.clone().add(V(0.05, 0, 1.38)), fk, lt);
      if (fk > 0.1) ctx.shake = 0.35 * fk;
      L.flash = flashK;
      L.flashColor = [1, 0.85, 0.85];
      const wm = (o) => frame(wiz, o), wo = (o) => frame(wom, o), mm = (o) => frame(mal, o);
      ctx.shots(lt, [
        [c('chamber'), { p: [0.4, 3.3, 8.6], p2: [0.2, 2.1, 3.9], t: [0, 1.8, 0], t2: [0, 1.55, 0], fov: 40 }],
        [c('woman', -0.8), { p: [-2.4, 2.0, -0.6], t: [0.8, 1.4, 5.2], t2: [1.5, 1.4, 3.6], fov: 42 }],
        [c('woman', 1.6), () => wo({ side: 0.35, dist: 1.4, fov: 30 })],
        [c('calm'), () => frameMove(wiz, { side: -0.45, dist: 1.5, fov: 30 }, { dist: 1.25 })],
        [c('symbols'), { p: [3.9, 0.8, -3.7], p2: [3.2, 1.0, -3.0], t: [0, 1.6, 0.4], fov: 42 }],
        [c('keys'), (st) => ctx.orbit([0, 1.5, 0], 0.6 + st * 0.07, 4.6, 0.6, 38, [0, 1.8, 0])],
        [c('keys', 4.2), () => frameMove(wiz, { side: 0.4, dist: 1.2, up: -0.05, fov: 30 }, { dist: 1.0 })],
        [c('malvek', -1.2), { p: [-1.9, 2.4, -0.9], p2: [-1.7, 2.3, -0.5], t: [0, 1.9, 8], fov: 34 }],
        [c('malvek', 1.4), () => frameMove(mal, { side: -0.3, dist: 1.5, fov: 28 }, { dist: 1.25 })],
        [c('name'), () => frame(wiz, { side: 0.3, dist: 1.0, fov: 28 })],
        [c('fight'), { p: [6.4, 1.7, 4.4], p2: [5.8, 1.9, 4.8], t: [0, 1.6, 4.4], fov: 40 }],
        [c('take'), () => wm({ side: 0.35, dist: 1.3, fov: 30, yaw: wiz.root.rotation.y + 0.9 })],
        [c('take', 2.4), { p: [2.6, 1.9, -0.9], p2: [2.2, 1.8, -0.5], t: [0.2, 1.5, 0.3], fov: 34 }],
        [c('take', 5.4), () => frameMove(wiz, { side: 0.2, dist: 0.8, fov: 32 }, { dist: 0.7 })],
        [c('threat'), () => frameMove(mal, { side: 0.25, dist: 1.2, fov: 28 }, { dist: 1.0 })],
        [c('nottoday'), { p: [-0.5, 1.6, 2.05], p2: [-0.55, 1.62, 1.95], t: [-0.9, 2.08, 0.9], fov: 30 }],
        [c('flash'), { p: [0.3, 2.4, 6.6], p2: [0.2, 2.2, 5.8], t: [0.4, 1.5, 0.6], fov: 40 }],
      ]);
      return;
    }

    if (set === 'spark') {
      setFog(ctx, 0x02030a, 80, 400);
      L.bloom = 1.4; L.threshold = 0.3; L.radius = 0.8;
      const u = ease.inOut(seg(lt, s0, s1));
      const p = sPath.getPointAt(u);
      spark.position.copy(p);
      sparkCore.position.copy(p);
      spark.material.opacity = 1 - smooth(u, 0.9, 1);
      sparkCore.material.opacity = spark.material.opacity;
      trail.forEach((g, i) => { sPath.getPointAt(clamp(u - i * 0.007), g.position); g.material.opacity = (0.55 - i * 0.03) * spark.material.opacity * smooth(lt, s0, s0 + 0.5); });
      const rk = lt - tCross;
      ripple.position.set(0, sPath.getPointAt(uCross).y, sPath.getPointAt(uCross).z);
      ripple.scale.setScalar(rk > 0 ? 1 + rk * 16 : 0.01);
      ripple.set(rk > 0 ? Math.exp(-rk * 1.4) : 0);
      sheet.set(lt, { opacity: 0.8 + (rk > 0 ? Math.exp(-rk * 2) : 0) });
      townLights.set(lt);
      L.flash = rk > 0 ? Math.exp(-rk * 6) * 0.35 : 0;
      L.flashColor = [0.7, 0.85, 1];
      const pc = sPath.getPointAt(clamp(u - 0.06));
      ctx.aim([pc.x - 2, pc.y + 2.6, pc.z + 11], [p.x, p.y, p.z], 42);
      return;
    }

    // Ashbourne
    setFog(ctx, 0xd8c8b0, 40, 220);
    L.bloom = 0.65; L.threshold = 0.8; L.tint = [1.04, 1.0, 0.94];
    birds.set(lt);
    leo.update(lt, { head: [0.1, -0.42], look: [0, -0.15] });
    ctx.shots(lt, [
      [c('ashbourne'), { p: [28, 34, 44], p2: [12, 16, 24], t: [0, 0, -34], t2: [0, 2, -8], fov: 45, e: ease.sine }],
      [c('ashbourne', 5.4), { p: [3.2, 3.4, 12.4], p2: [1.5, 1.6, 8.8], t: [0, 1.9, 4], t2: [0, 1.4, 6], fov: 36 }],
      [c('ashbourne', 8.8), () => frameMove(leo, { side: 0.25, dist: 1.0, up: -0.1, fov: 28, look: [0, 0.1, 0] }, { dist: 0.85 })],
    ]);
    TL.sun.target.position.set(0, 0, 0);
  };
}

// ======================================================================= chapter 1: the boy who felt different
function ch1(ctx) {
  const c = ctx.cue;
  const G = sets(ctx, ['town', 'dream']);
  fog(ctx, 0xd8c8b0, 40, 220);
  const town = SET.ashbourne(G.town, { time: 'afternoon' });
  skyDome(G.town, SKIES.afternoon);
  const TL = SET.lights(G.town, { hemi: [0xbcd4ff, 0x6a5a4a, 1.5], sun: { color: 0xffd8a8, i: 2.4, pos: [22, 30, 14], target: [0, 0, 0], shadow: true, area: 16 } });
  const sunOff = V(22, 30, 14);
  const leo = A.leo(), oli = A.oliver();
  G.town.add(leo.root, oli.root);
  const leaves = F.particles({ count: 120, mode: 'fall', center: [-1.5, 2, -76], box: [10, 5, 8], color: 0x8a7a3a, color2: 0x5a6a2a, size: 0.12, vel: [3, -0.6, 0.6], additive: false, seed: 8 });
  G.town.add(leaves);

  // the dream: a castle of moonlight and silver, a red light in the dark
  skyDome(G.dream, SKIES.moon);
  G.dream.add(F.moon(36, [90, 110, -280]));
  SET.lights(G.dream, { hemi: [0x8090d0, 0x101020, 0.55], sun: { color: 0xa0b8ff, i: 1.3, pos: [40, 60, -120] } });
  const castle = SET.city(G.dream, { style: 'moon', seed: 11 });
  G.dream.add(SET.terrain({ size: 600, seg: 60, color: 0x2a3050, color2: 0x1a2038, height: (x, z) => (fbm(x * 0.01, z * 0.01, 3) * 18 - 8) * smooth(Math.hypot(x, z), 30, 100) - 3 }));
  const dreamMist = F.particles({ count: 220, mode: 'float', center: [0, 3, 0], box: [140, 4, 140], color: 0x8090c0, size: 9, opacity: 0.07, swirl: 2, seed: 9, scale: 300 });
  G.dream.add(dreamMist);
  const redLight = F.glow(0xff2030, 4, 1), redCore = F.glow(0xffc0c0, 0.8, 1);
  redLight.position.set(0, 25.2, 2.8);
  redCore.position.copy(redLight.position);
  G.dream.add(redLight, redCore);
  const motes = F.particles({ count: 200, mode: 'float', center: [0, 20, 10], box: [40, 20, 40], color: 0xc8d8ff, size: 0.2, swirl: 0.8, seed: 2 });
  G.dream.add(motes);

  const pA = [V(-0.8, 0, 10), V(-0.8, 0, -2.5)], pAo = [V(0.6, 0, 10.4), V(0.6, 0, -2.1)];
  const pB = [V(-0.7, 0, -38), V(-0.7, 0, -49)], pBo = [V(0.7, 0, -37.6), V(0.7, 0, -48.6)];
  const pC = [V(-0.7, 0, -66.5), V(-0.7, 0, -73.0)], pCo = [V(0.8, 0, -66), V(0.8, 0, -72.8)];
  const pD = [V(-0.7, 0, -73.0), V(-1.2, 0, -74.8), V(-1.5, 0, -75.9)];
  const pE = [V(-1.5, 0, -75.9), V(-2.05, 0, -77.15)];
  const carving = V(-2.2, 1.15, -77.72);

  return (lt) => {
    const L = ctx.look;
    const dreamIns = lt > c('symbol', 7.0) && lt < c('warm');
    const set = (lt > c('castle') && lt < c('oliver')) || dreamIns ? 'dream' : 'town';
    G.show(set);
    if (set === 'dream') {
      setFog(ctx, 0x101830, 60, 360);
      L.bloom = 1.35; L.threshold = 0.38; L.radius = 0.8; L.tint = dreamIns ? [1.15, 0.85, 0.9] : [0.86, 0.94, 1.12]; L.sat = 0.8;
      dreamMist.set(lt);
      motes.set(lt);
      const pulse = 0.75 + 0.25 * Math.sin(lt * 3) + bump(lt, c('voice'), c('voice', 1.4)) * 0.8;
      redLight.scale.setScalar(4 * pulse);
      redCore.scale.setScalar(0.8 * pulse);
      if (dreamIns) { ctx.aim([-1.4, 25.6, 8.6 - seg(lt, c('symbol', 7), c('warm')) * 1.2], [0, 25.3, 2.8], 30); L.aberr = 0.004; return; }
      ctx.shots(lt, [
        [c('castle'), { p: [-64, 16, 84], p2: [-36, 19, 50], t: [0, 15, 0], t2: [0, 16, 0], fov: 40 }],
        [c('castle', 3.8), { p: [-16, 23, 32], p2: [-6, 25, 14], t: [0, 24, 2.8], fov: 36 }],
        [c('voice', -0.4), { p: [-2.2, 25.6, 10], p2: [-1.0, 25.4, 6.4], t: [0, 25.3, 2.8], fov: 30 }],
      ]);
      L.aberr = bump(lt, c('voice'), c('voice', 1.6)) * 0.006;
      return;
    }
    setFog(ctx, 0xd8c8b0, 40, 220);
    L.bloom = 0.6; L.threshold = 0.82; L.tint = [1.04, 1.0, 0.94];
    // where the boys are
    let w = { walk: null }, wo = { walk: null };
    if (lt < c('oliver')) {
      place(leo, -5.4, 0, 13.4, PI / 2);
      oli.root.visible = false;
    } else if (lt < c('walk')) {
      oli.root.visible = true;
      w = A.walkAlong(leo, lt, c('oliver', -0.3), c('walk'), pA, { e: ease.linear });
      wo = A.walkAlong(oli, lt, c('oliver', -0.3), c('walk'), pAo, { e: ease.linear });
    } else if (lt < c('manor', -0.6)) {
      w = A.walkAlong(leo, lt, c('walk'), c('manor', -0.6), pB, { e: ease.linear });
      wo = A.walkAlong(oli, lt, c('walk'), c('manor', -0.6), pBo, { e: ease.linear });
    } else if (lt < c('symbol', 0.4)) {
      w = A.walkAlong(leo, lt, c('manor', -0.6), c('manor', 2.4), pC);
      wo = A.walkAlong(oli, lt, c('manor', -0.6), c('manor', 2.6), pCo);
    } else if (lt < c('warm', -1.2)) {
      w = A.walkAlong(leo, lt, c('symbol', 0.4), c('symbol', 3.0), pD);
      place(oli, 0.8, 0, -72.8, PI);
    } else {
      w = A.walkAlong(leo, lt, c('warm', -1.2), c('warm', 0.2), pE);
      place(oli, 0.8, 0, -72.8, PI);
    }
    if ((lt > c('symbol', 3.0) && lt < c('warm', -1.2)) || lt > c('warm', 0.2)) leo.root.rotation.y = PI;
    const turnToOli = smooth(lt, c('heard', -0.4), c('heard', 0.3));
    if (lt > c('voice2')) leo.root.rotation.y = PI - turnToOli * 2.4;
    const reaching = lt > c('warm', -0.6) && lt < c('voice2', 0.3);
    const lookUp = lt < c('oliver');
    leo.update(lt, speak(ctx, 'LEO', lt, {
      walk: w.walk, armR: reaching ? [-1.9, 0.05, -0.05] : undefined, elbowR: reaching ? 0.05 : undefined,
      head: lookUp ? [0.3, -0.35] : lt > c('voice2') && lt < c('heard') ? [-0.5, -0.05] : lt > c('symbol') && lt < c('voice2') ? [0, 0.12] : [lt > c('oliver') && lt < c('walk') ? -0.3 : 0, 0],
      surprise: lt > c('voice2') ? 0.6 : 0, brow: lt > c('voice2') ? -0.4 : 0,
    }));
    const oliTalk = ctx.speaking('OLIVER', lt);
    oli.update(lt, speak(ctx, 'OLIVER', lt, { walk: wo.walk, head: oliTalk && lt < c('walk') ? [0.55, 0] : [0, 0], smile: oliTalk ? 0.5 : 0.2 }));
    town.symbolGlow.set(smooth(lt, c('warm', 0.8), c('warm', 2.6)) * 0.8 * (1 - smooth(lt, c('heard'), c('heard', 2))));
    leaves.set(lt, { opacity: smooth(lt, c('voice2', -0.5), c('voice2', 0.5)) });
    // keep the sun's shadows around the boys
    const lp = leo.root.position;
    TL.sun.target.position.copy(lp);
    TL.sun.position.copy(lp).add(sunOff);
    const lf = (o) => frame(leo, o), of = (o) => frame(oli, o);
    ctx.shots(lt, [
      [0, { p: [5.5, 4.2, 4.5], p2: [3.6, 3.0, 7.4], t: [-6.5, 2.6, 15.5], t2: [-5.8, 1.6, 13.6], fov: 40 }],
      [c('dream'), () => frameMove(leo, { side: 0.6, dist: 1.8, up: -0.15, fov: 30, look: [0, 0.15, 0] }, { dist: 1.15, side: 0.4 })],
      [c('oliver'), () => { const z = leo.root.position.z; return { p: [0.3, 1.45, z - 3.6], t: [-0.1, 1.15, z + 0.4], fov: 34 }; }],
      [c('explode'), () => of({ side: -0.45, dist: 1.45, fov: 28, look: [-0.1, -0.05, 0] })],
      [c('walk'), { p: [3.4, 4.2, -30], p2: [3.1, 3.4, -35], t: [0, 1, -42], t2: [0, 1.2, -48], fov: 44 }],
      [c('manor', -0.6), { p: [0.5, 1.0, -62.5], p2: [0.3, 1.35, -65.0], t: [0, 2.8, -80], t2: [-0.5, 2.6, -80], fov: 44 }],
      [c('symbol'), { p: [0.9, 1.7, -70.0], p2: [0.6, 1.6, -71.4], t: [-1.9, 1.2, -77.4], fov: 38 }],
      [c('symbol', 3.0), { p: [-1.7, 1.3, -76.5], p2: [-1.95, 1.22, -77.0], t: [carving.x, carving.y, carving.z], fov: 28 }],
      [c('warm'), { p: [-0.85, 1.35, -76.85], p2: [-1.0, 1.3, -77.0], t: [-2.1, 1.12, -77.6], fov: 32 }],
      [c('voice2'), () => lf({ side: -0.4, dist: 1.3, fov: 30, yaw: PI / 2 })],
      [c('heard'), () => frame(leo, { side: -0.4, dist: 1.5, fov: 32, yaw: PI - 2.4 })],
    ]);
  };
}

// ======================================================================= chapter 2: the secret of Blackwood Manor
function ch2(ctx) {
  const c = ctx.cue;
  const { scene } = ctx;
  fog(ctx, 0x0c0a08, 6, 40);
  ctx.base = { bloom: 0.85, threshold: 0.65, tint: [1.04, 0.98, 0.9] };
  // ground floor: hall and study
  const R1 = SET.room(scene, { w: 10, d: 9, h: 4.4, wall: '#38422f', floor: '#4a3524' });
  scene.add(new THREE.HemisphereLight(0xc8b090, 0x201810, 0.55));
  const doorway = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.3), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff0d8).multiplyScalar(1.25) }));
  doorway.position.set(0, 1.15, 4.48);
  doorway.rotation.y = PI;
  scene.add(doorway);
  const broken = SET.box(0.7, 2.2, 0.08, SET.std(0x3a2418), 0.95, 1.05, 4.2, scene);
  broken.rotation.set(0, 0.5, 0.12);
  const win1 = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.0), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffe8c0).multiplyScalar(1.8) }));
  win1.position.set(-4.98, 2.2, -0.5);
  win1.rotation.y = PI / 2;
  scene.add(win1);
  const shaft = F.lightShaft({ from: [-4.9, 2.4, -0.5], to: [-1.2, 0, 0.8], r0: 0.6, r1: 1.6, color: 0xffe0b0, opacity: 0.18 });
  scene.add(shaft);
  const shaft2 = F.lightShaft({ from: [0, 1.4, 4.4], to: [0.4, 0, 1.5], r0: 0.5, r1: 1.4, color: 0xfff0d0, opacity: 0.12 });
  scene.add(shaft2);
  SET.point(scene, 0xffd8a0, 7, 12, [-3.8, 2.4, -0.2]);
  SET.point(scene, 0xfff0d8, 5, 9, [0, 1.8, 3.6]);
  SET.point(scene, 0xffc890, 3, 8, [2.5, 3, -2]);
  for (let i = 0; i < 4; i++) { const b = SET.bookshelf(2.2, 3.4, i + 2); b.position.set(-3.6 + i * 2.3, 0, -4.25); scene.add(b); }
  for (let i = 0; i < 2; i++) { const b = SET.bookshelf(2.2, 3.4, i + 9); b.position.set(4.75, 0, -2.2 + i * 2.4); b.rotation.y = -PI / 2; scene.add(b); }
  const dk = SET.desk(1.7, 0.85);
  dk.position.set(2.2, 0, -1.5);
  scene.add(dk);
  const pp = SET.papers(7, 3);
  pp.position.set(2.2, 0.815, -1.5);
  scene.add(pp);
  const arm = SET.armillary(1.1);
  arm.position.set(2.85, 0.81, -1.75);
  scene.add(arm);
  const globe = SET.sph(0.28, SET.std(0x6a5a3a, { map: F.eldoriaPainting(256, 128) }), -2.6, 1.15, 1.8, scene);
  SET.cyl(0.04, 0.12, 0.85, SET.std(0x3a2a1a), -2.6, 0.43, 1.8, scene);
  for (const [x, z, w, h] of [[-3, -1.5, 1.6, 1], [3.4, 2.4, 1.3, 1.2]]) {
    const sheet = SET.box(w, h, 0.9, SET.std(0xd8d2c4, { r: 1 }), x, h / 2, z, scene);
    sheet.rotation.y = 0.3;
  }
  const dust = F.particles({ count: 380, mode: 'float', center: [-1, 1.8, 0.5], box: [8, 3.6, 7], color: 0xffeccc, size: 0.025, swirl: 0.25, opacity: 0.7, seed: 4 });
  scene.add(dust);

  // upstairs: fireplace and the six symbols, then the hidden stair
  const X = 40;
  const R2 = SET.room(scene, { w: 7, d: 6, h: 3.6, wall: '#4a3a30', floor: '#3e2a1c', center: [X, 0, 0] });
  R2.walls.back.visible = false;
  const wpM = SET.std(0xffffff, { map: (R2.walls.left.material.map) });
  SET.box(2.4, 3.6, 0.12, wpM, X - 2.3, 1.8, -3.06, scene);
  SET.box(2.4, 3.6, 0.12, wpM, X + 2.3, 1.8, -3.06, scene);
  SET.box(2.2, 1.0, 0.12, wpM, X, 3.1, -3.06, scene);
  const panel = new THREE.Group();
  panel.position.set(X, 0, -3.0);
  scene.add(panel);
  SET.box(2.2, 2.6, 0.1, wpM, 0, 1.3, -0.04, panel);
  const fp = SET.fireplace();
  fp.position.set(0, 0, 0.2);
  fp.scale.set(1, 1, 0.7);
  panel.add(fp);
  const symDim = F.decal(symbolRingTex('#5a4434', { size: 512, inner: 0.25, outer: 0.46 }), 1.5, { additive: false, flat: false });
  symDim.position.set(0, 2.35, 0.03);
  panel.add(symDim);
  const symLit = F.decal(symbolRingTex('#ff5a4a', { size: 512, inner: 0.25, outer: 0.46 }), 1.5, { flat: false });
  symLit.position.set(0, 2.35, 0.04);
  panel.add(symLit);
  for (let i = 0; i < 3; i++) SET.candle(panel, -0.6 + i * 0.6, 1.42, 0.25, 1);
  SET.point(scene, 0xffb070, 9, 9, [X, 2.4, -1.2]);
  SET.point(scene, 0xffc890, 7, 9, [X + 2, 2.8, 2]);
  SET.point(scene, 0xffc890, 4, 9, [X - 2.5, 2.6, 1.5]);
  // the stair behind the wall
  const stoneM = SET.std(0x5a544c, { r: 0.95 });
  for (let i = 0; i < 16; i++) SET.box(1.6, 0.25, 0.42, stoneM, X, -0.12 - i * 0.26, -3.4 - i * 0.4, scene);
  SET.box(0.2, 7, 8, stoneM, X - 0.9, -1.5, -6.5, scene);
  SET.box(0.2, 7, 8, stoneM, X + 0.9, -1.5, -6.5, scene);
  SET.box(2, 0.2, 8, stoneM, X, 2.4, -6.5, scene);
  const redGlow = F.glow(0xff2a3a, 2.2, 0.9);
  redGlow.position.set(X, -4.2, -10);
  scene.add(redGlow);
  const redL = SET.point(scene, 0xff2a3a, 10, 12, [X, -3.8, -9.6]);
  SET.point(scene, 0xffc890, 2, 6, [X, 1.8, -3.6]);
  const slideDust = F.particles({ count: 160, mode: 'burst', center: [X + 1.1, 1.4, -2.9], shape: 'box', box: [0.4, 2.6, 0.2], color: 0xbfae94, size: 0.25, spread: 1.6, grav: -0.25, additive: false, opacity: 0.6, seed: 5 });
  scene.add(slideDust);
  const dust2 = F.particles({ count: 200, mode: 'float', center: [X, 1.8, 0], box: [6, 3.4, 5.5], color: 0xffeccc, size: 0.025, swirl: 0.25, opacity: 0.6, seed: 6 });
  scene.add(dust2);

  const leo = A.leo(), oli = A.oliver();
  scene.add(leo.root, oli.root);
  const biscuits = SET.box(0.12, 0.2, 0.05, SET.std(0xc8402a), 0, -0.3, 0.06, oli.arms[0].el);
  const pL = [V(0, 0, 5.0), V(0.2, 0, 2.8), V(0.7, 0, 1.4)], pO = [V(0, 0, 5.0), V(-0.4, 0, 3.0), V(-0.9, 0, 1.9)];
  const pL2 = [V(0.7, 0, 1.4), V(1.6, 0, 0.2), V(2.15, 0, -0.78)];
  const slideT0 = c('wall', 1.2), slideT1 = c('wall', 3.8);
  return (lt) => {
    const L = ctx.look;
    const up = lt >= c('six');
    dust.set(lt);
    dust2.set(lt);
    arm.userData.rings.forEach((r, i) => (r.rotation.y = lt * 0.1 * (i + 1)));
    if (!up) {
      setFog(ctx, 0x0c0a08, 6, 40);
      let w = { walk: null }, wo = { walk: null };
      if (lt < c('study', 0.6)) {
        w = A.walkAlong(leo, lt, c('enter', 0.4), c('enter', 3.6), pL);
        wo = A.walkAlong(oli, lt, c('enter', 1.8), c('enter', 5.0), pO);
        if (!w.moving && lt > c('enter', 3.6)) leo.root.rotation.y = PI - 0.4;
        if (!wo.moving && lt > c('enter', 5)) oli.root.rotation.y = A.faceYaw(oli.root.position, leo.root.position);
      } else {
        w = A.walkAlong(leo, lt, c('study', 0.6), c('study', 2.6), pL2);
        if (!w.moving) leo.root.rotation.y = PI;
      }
      const reading = lt > c('study', 2.6);
      leo.update(lt, speak(ctx, 'LEO', lt, { walk: w.walk, head: reading ? [0, 0.5] : [0.2, -0.1], armR: reading ? [-0.7, 0, -0.15] : undefined, armL: reading ? [-0.7, 0, 0.15] : undefined, elbowR: reading ? 0.9 : undefined, elbowL: reading ? 0.9 : undefined }));
      const holdB = lt > c('biscuits', -0.5) && lt < c('study');
      oli.update(lt, speak(ctx, 'OLIVER', lt, { walk: wo.walk, armL: holdB ? [-1.3, 0.3, 0.1] : undefined, elbowL: holdB ? 0.6 : undefined, smile: 0.6, head: [0, holdB ? -0.05 : 0] }));
      biscuits.visible = lt < c('study');
      ctx.shots(lt, [
        [0, { p: [-3.2, 2.6, -2.6], p2: [-2.6, 2.4, -2.0], t: [1.0, 1.0, 2.5], fov: 44 }],
        [c('enter'), { p: [1.6, 1.6, -2.6], p2: [1.3, 1.55, -2.0], t: [0.1, 1.25, 3.8], t2: [0, 1.2, 2.6], fov: 40 }],
        [c('biscuits'), () => frameMove(oli, { side: -0.35, dist: 1.4, fov: 30, look: [0, -0.1, 0] }, { dist: 1.2 })],
        [c('study'), { p: [3.6, 2.2, 1.2], p2: [3.2, 2.0, 0.6], t: [2.2, 0.9, -1.3], fov: 36 }],
        [c('study', 2.8), { p: [2.3, 1.75, -0.95], p2: [2.25, 1.55, -1.1], t: [2.15, 0.8, -1.55], fov: 30 }],
      ]);
      return;
    }
    setFog(ctx, 0x0c0806, 5, 30);
    place(leo, X - 0.4, 0, 0.4, PI);
    place(oli, X + 0.75, 0, 0.9, PI - 0.2);
    const raise = lt > c('wall', 0.2) && lt < c('stairs', 1);
    const symK = smooth(lt, c('wall', 0.4), c('wall', 1.4));
    leo.update(lt, speak(ctx, 'LEO', lt, { armR: raise ? [-1.85, 0.05, -0.1] : undefined, elbowR: raise ? 0.1 : undefined, head: [0, -0.2], surprise: lt > slideT0 ? 0.5 : 0 }));
    oli.update(lt, speak(ctx, 'OLIVER', lt, { surprise: lt > slideT0 ? 0.9 : 0, head: [0, -0.1], brow: lt > slideT0 ? -0.6 : 0, armL: lt > c('happening') ? [-0.4, 0, 0.5] : undefined }));
    symLit.set(symK * (0.8 + 0.2 * Math.sin(lt * 6)));
    const sk = ease.inOut(seg(lt, slideT0, slideT1));
    panel.position.x = X + sk * 2.3;
    slideDust.set(lt, { burst: slideT0 });
    if (lt > slideT0 && lt < slideT1) ctx.shake = 0.3;
    const fl = 0.75 + 0.25 * Math.sin(lt * 9.3) * Math.sin(lt * 5.1);
    redGlow.material.opacity = 0.9 * fl * smooth(lt, slideT0, slideT1);
    redL.intensity = 6 * fl * smooth(lt, slideT0, slideT1);
    L.tint = [1.06, 0.96, 0.9];
    ctx.shots(lt, [
      [c('six'), { p: [X + 1.4, 1.65, 2.7], p2: [X + 1.0, 1.75, 1.9], t: [X, 2.1, -3], fov: 40 }],
      [c('six', 2.4), { p: [X, 2.3, -1.2], p2: [X, 2.33, -1.5], t: [X, 2.35, -3], fov: 34 }],
      [c('wall'), { p: [X + 3.0, 1.8, 1.6], p2: [X + 2.6, 1.7, 1.2], t: [X - 0.2, 1.6, -2.9], fov: 42 }],
      [c('happening'), () => frame(oli, { side: -0.3, dist: 1.1, fov: 28 })],
      [c('stairs'), { p: [X, 1.5, -1.4], p2: [X, -1.4, -6.6], t: [X, 0.6, -5.2], t2: [X, -3.6, -9.8], fov: 46, e: ease.sine }],
    ]);
  };
}

// ======================================================================= chapter 3: the hidden chamber
function ch3(ctx) {
  const c = ctx.cue;
  const G = sets(ctx, ['chamber', 'vision', 'void']);
  fog(ctx, 0x050404, 8, 36);
  // the chamber beneath the manor
  const CH = SET.chamber(G.chamber, { r: 11, h: 8, pillars: 10, stone: '#6a6258', mortar: '#38322c', ringColor: '#ff6070', ruined: 0.2, opening: false, seed: 9, shelfOffset: 0 });
  G.chamber.add(new THREE.HemisphereLight(0x7080b0, 0x181010, 0.55));
  SET.point(G.chamber, 0x8090c0, 6, 24, [-6, 6, 4]);
  const stoneM = SET.std(0x5e564c, { r: 0.95 });
  for (let i = 0; i < 12; i++) SET.box(1.5, 0.26, 0.4, stoneM, 0, 3.0 - i * 0.26, 10.5 - i * 0.32, G.chamber);
  const topArch = SET.arch(1.3, 2.0, 0.35, stoneM);
  topArch.position.set(0, 3.1, 10.75);
  G.chamber.add(topArch);
  const stairLight = SET.point(G.chamber, 0xffc890, 3, 7, [0, 4.6, 10.5]);
  const gem = F.ruby(0.11, { lightPower: 14, lightDist: 24 });
  gem.position.copy(CH.pedTop);
  G.chamber.add(gem);
  const wallSyms = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.5;
    const s = symSprite(i, '#ff6a6a', 1.2);
    s.position.set(Math.cos(a) * 10.4, 3.6, Math.sin(a) * 10.4);
    G.chamber.add(s);
    wallSyms.push(s);
  }
  const burst = F.particles({ count: 500, mode: 'burst', center: CH.pedTop.toArray(), shape: 'sphere', radius: 0.2, color: 0xff6070, color2: 0xffd0a0, size: 0.12, spread: 9, seed: 3 });
  G.chamber.add(burst);
  const leo = A.leo(), oli = A.oliver();
  G.chamber.add(leo.root, oli.root);
  const handRuby = leo.holdRuby(1, 0.08, { lightPower: 5, lightDist: 6 });
  // the vision: the kingdom in sunlight, then darkness
  const vSky = skyDome(G.vision, SKIES.eldoria);
  const VL = SET.lights(G.vision, { hemi: [0xfff0d0, 0x6a5a3a, 1.0], sun: { color: 0xffe0a0, i: 2.6, pos: [-60, 50, -40] } });
  SET.city(G.vision, { style: 'golden', seed: 21 });
  G.vision.add(SET.terrain({ size: 700, seg: 60, color: 0x6a9a4a, color2: 0x8ab85a, height: (x, z) => (fbm(x * 0.012, z * 0.012, 3) * 16 - 6) * smooth(Math.hypot(x, z), 30, 90) - 2.5 }));
  const darkness = F.mist({ center: [20, 12, 0], box: [160, 30, 180], count: 260, size: 40, opacity: 0.0, vel: [-16, 0, 0], swirl: 3, color: 0x050208, seed: 9 });
  G.vision.add(darkness);
  const visBolt = F.lightning(5, 0xc0a0ff);
  visBolt.position.set(10, 70, -30);
  G.vision.add(visBolt);
  // the voice in the dark
  const bigGem = F.ruby(0.9, { lightPower: 0 });
  G.void.add(bigGem);
  G.void.add(F.mist({ center: [0, 0, 0], box: [14, 8, 8], count: 90, size: 6, opacity: 0.7, swirl: 2, color: 0x060308, seed: 4 }));
  const voidEmbers = F.particles({ count: 200, mode: 'orbit', center: [0, 0, 0], shape: 'ring', radius: 3, box: [1, 2, 1], color: 0xff3048, size: 0.1, swirl: 0.4, seed: 2 });
  G.void.add(voidEmbers);

  const pL = [V(0, 3.0, 10.4), V(0, 1.6, 8.8), V(0, 0, 6.6)], pO = [V(0, 3.0, 10.4), V(0.3, 1.6, 8.8), V(0.8, 0, 6.9)];
  const pL2 = [V(0, 0, 6.6), V(0.2, 0, 3.4), V(0.35, 0.42, 1.0)], pO2 = [V(0.8, 0, 6.9), V(1.3, 0, 3.8), V(1.5, 0, 2.9)];
  const touchT = c('touch', 1.2);
  return (lt) => {
    const L = ctx.look;
    const set = lt < c('vision') || lt >= c('wake') ? 'chamber' : lt < c('warning', -0.3) ? 'vision' : 'void';
    G.show(set);
    if (set === 'vision') {
      setFog(ctx, 0xffe8c8, 80, 420);
      const dk = smooth(lt, c('dark', -0.2), c('dark', 2.4));
      vSky.u.uTop.value.set(0x4a8ae0).lerp(new THREE.Color(0x05020a), dk);
      vSky.u.uHorizon.value.set(0xffe8c0).lerp(new THREE.Color(0x1a0a1a), dk);
      vSky.u.uSun.value = 1 - dk;
      VL.hemi.intensity = 1 - dk * 0.9;
      VL.sun.intensity = 2.6 * (1 - dk * 0.9);
      setFog(ctx, new THREE.Color(0xffe8c8).lerp(new THREE.Color(0x040206), dk), 80 - dk * 50, 420 - dk * 260);
      darkness.set(lt - c('dark'), { opacity: 0.85 * dk });
      visBolt.set(flashAt(lt, [c('dark', 2.2)]));
      L.bloom = 0.7; L.threshold = 0.85; L.tint = [1.08, 1.0, 0.88]; L.sat = 1.08 - dk * 0.4;
      L.flash = smooth(lt, c('vision') - 0.01, c('vision')) * (1 - smooth(lt, c('vision'), c('vision', 0.8))) * 0.8;
      ctx.shots(lt, [[c('vision'), { p: [-92, 34, 76], p2: [-40, 22, 36], t: [0, 14, 0], t2: [0, 12, 0], fov: 40, e: ease.sine }]]);
      return;
    }
    if (set === 'void') {
      setFog(ctx, 0x000000, 5, 30);
      L.bloom = 1.4; L.threshold = 0.25; L.vig = 0.7;
      bigGem.set(lt, 1.2 + 0.3 * Math.sin(lt * 2));
      bigGem.rotation.y = lt * 0.2;
      voidEmbers.set(lt);
      L.aberr = 0.003;
      ctx.shots(lt, [[c('warning', -0.3), { p: [0, 0.4, 7.5], p2: [0, 0.2, 4.6], t: [0, 0, 0], fov: 36 }]]);
      return;
    }
    // the chamber
    setFog(ctx, 0x050404, 8, 36);
    L.bloom = 1.0; L.threshold = 0.55; L.tint = [1.0, 0.95, 0.98]; L.lift = [0.01, 0.01, 0.025];
    const awake = lt >= c('wake');
    const tk = smooth(lt, touchT, touchT + 0.15);
    const gk = 0.35 + smooth(lt, c('glow'), c('glow', 1.5)) * 0.55 + tk * 3 * (1 - smooth(lt, touchT + 1, touchT + 4));
    gem.set(lt, gk);
    gem.visible = !awake;
    handRuby.visible = awake;
    CH.ring.set(0.1 + smooth(lt, c('glow'), c('glow', 1.5)) * 0.25 + tk * 0.7);
    wallSyms.forEach((s, i) => s.set(tk * smooth(lt, touchT + i * 0.12, touchT + 0.4 + i * 0.12) * (awake ? 0.12 : 1)));
    burst.set(lt, { burst: touchT });
    L.flash = (smooth(lt, touchT - 0.05, touchT) * (1 - smooth(lt, touchT, touchT + 1.4))) * 0.9;
    L.flashColor = [1, 0.7, 0.72];
    if (lt > touchT && lt < touchT + 2.5) ctx.shake = (1 - seg(lt, touchT, touchT + 2.5)) * 1.2;
    stairLight.intensity = 3;
    if (!awake) {
      let w, wo;
      if (lt < c('chamber', 3.4)) {
        w = A.walkAlong(leo, lt, c('descend', 0.3), c('descend', 5.6), pL, { e: ease.linear });
        wo = A.walkAlong(oli, lt, c('descend', 1.4), c('descend', 6.7), pO, { e: ease.linear });
      } else {
        w = A.walkAlong(leo, lt, c('chamber', 3.4), c('chamber', 7.2), pL2);
        wo = A.walkAlong(oli, lt, c('chamber', 3.8), c('chamber', 7.4), pO2);
      }
      if (lt > c('chamber', 7.2)) leo.root.rotation.y = PI;
      if (lt > c('chamber', 7.4)) oli.root.rotation.y = A.faceYaw(oli.root.position, leo.root.position) + 0.4;
      const reach = lt > c('touch', 0.2) && lt < touchT + 0.6;
      leo.update(lt, speak(ctx, 'LEO', lt, { walk: w.walk, armR: reach ? [-1.15, 0.1, -0.1] : undefined, elbowR: reach ? 0.4 : undefined, head: lt > c('chamber', 6) ? [0, 0.45] : [0, 0.1], surprise: lt > c('glow') ? 0.4 : 0 }));
      oli.update(lt, speak(ctx, 'OLIVER', lt, { walk: wo.walk, armR: lt > c('donttouch') && lt < touchT ? POSE.reachR : undefined, surprise: lt > c('glow') ? 0.7 : 0, brow: -0.6 }));
    } else {
      // Leo wakes on the floor with the ruby in his hand
      place(leo, 1.2, 0, 3.6, PI * 0.85);
      const sitUp = smooth(lt, c('wake', 3.6), c('wake', 6.2));
      leo.update(lt, { fall: 1 - sitUp * 0.45, eyesClosed: 1 - smooth(lt, c('wake', 0.8), c('wake', 1.6)), armR: [-0.6 - sitUp * 0.6, 0, -0.5], elbowR: 0.6 + sitUp * 0.6, head: [0, 0.2 * sitUp], ruby: 0.6 + heartbeat(lt) * 0.9 });
      place(oli, 2.05, 0, 3.0, -PI * 0.3);
      oli.update(lt, { kneel: 1, head: [0, 0.4], brow: -0.7, armL: [-0.6, 0, 0.1] });
      gem.visible = false;
    }
    const lf = (o) => frame(leo, o);
    const handPos = () => { const h = leo.handWorld(1, V()); return [h.x, h.y, h.z]; };
    ctx.shots(lt, [
      [0, { p: [0.6, 3.6, 7.8], p2: [0.4, 3.4, 8.4], t: [0, 2.2, 11], fov: 42 }],
      [c('descend'), () => { const p = leo.root.position; return { p: [p.x + 0.9, p.y + 1.1, p.z - 2.8], t: [p.x, p.y + 1.2, p.z + 0.6], fov: 40 }; }],
      [c('chamber'), { p: [-6.8, 4.6, 8.4], p2: [-4.4, 3.2, 6.6], t: [0, 1.3, 0], fov: 42, e: ease.sine }],
      [c('chamber', 3.6), { p: [2.0, 1.7, 8.0], p2: [1.4, 1.6, 4.8], t: [0, 1.3, 0], fov: 38 }],
      [c('glow'), { p: [0.55, 1.75, 0.75], p2: [0.4, 1.7, 0.55], t: [0, 1.56, 0], fov: 28 }],
      [c('donttouch'), () => frame(oli, { side: -0.35, dist: 1.2, fov: 30 })],
      [c('touch'), { p: [2.7, 1.6, 2.3], p2: [2.4, 1.55, 2.0], t: [0.1, 1.45, 0.4], fov: 34 }],
      [touchT - 0.05, { p: [0, 6.2, 7.6], p2: [0, 7.0, 8.4], t: [0, 0.9, 0], fov: 46 }],
      [c('wake'), { p: [1.35, 3.6, 4.2], p2: [1.4, 2.8, 4.4], t: [1.1, 0.2, 3.3], fov: 40 }],
      [c('wake', 4.2), () => { const h = leo.headWorld(V()); return { p: [h.x + 1.1, h.y + 0.55, h.z + 1.2], t: [h.x, h.y - 0.25, h.z], fov: 34 }; }],
      [c('wake', 7.2), () => { const h = handPos(); return { p: [h[0] - 0.3, h[1] + 0.9, h[2] + 0.75], t: h, fov: 32 }; }],
    ]);
  };
}

// ======================================================================= chapter 4: the first sign of magic
function ch4(ctx) {
  const c = ctx.cue;
  const G = sets(ctx, ['room', 'street']);
  fog(ctx, 0x05060a, 4, 30);
  // Leo's bedroom
  const R = SET.room(G.room, { w: 4.6, d: 4.2, h: 2.7, wall: '#34405a', floor: '#5a3e28' });
  G.room.add(new THREE.HemisphereLight(0x5060a0, 0x101010, 0.35));
  const bd = SET.bed(0x2a4a7a);
  bd.position.set(-1.65, 0, -0.9);
  G.room.add(bd);
  const dk = SET.desk(1.2, 0.6);
  dk.position.set(1.95, 0, -1.2);
  dk.rotation.y = PI / 2;
  G.room.add(dk);
  const lamp = SET.lamp(true);
  lamp.position.set(2.0, 0.81, -1.55);
  G.room.add(lamp);
  const pencil = new THREE.Group();
  const pm = SET.cyl(0.008, 0.008, 0.17, SET.std(0xe0b020), 0, 0, 0, pencil, 6);
  pm.rotation.x = PI / 2;
  pencil.position.set(1.78, 0.818, -1.2);
  pencil.rotation.y = PI / 2;
  G.room.add(pencil);
  const books = SET.bookshelf(1.0, 1.4, 4);
  books.position.set(2.0, 0.81, -0.6);
  books.scale.setScalar(0.4);
  books.rotation.y = -PI / 2;
  G.room.add(books);
  const winTex = canvasTex(128, 256, (g, w, h) => { for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(200,215,240,${0.1 + Math.random() * 0.25})`; g.lineWidth = 1; const x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 1, y + 10 + Math.random() * 20); g.stroke(); } }, { repeat: [1, 1] });
  winTex.wrapT = THREE.RepeatWrapping;
  const winM = new THREE.MeshBasicMaterial({ color: 0x1a2a4a });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.25), winM);
  win.position.set(0.3, 1.55, -2.09);
  G.room.add(win);
  const drops = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.25), new THREE.MeshBasicMaterial({ map: winTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  drops.position.set(0.3, 1.55, -2.085);
  G.room.add(drops);
  const frameM = SET.std(0xd8d0c0);
  SET.box(1.2, 0.06, 0.08, frameM, 0.3, 2.2, -2.07, G.room);
  SET.box(1.2, 0.06, 0.12, frameM, 0.3, 0.9, -2.05, G.room);
  SET.box(0.05, 1.3, 0.08, frameM, 0.3, 1.55, -2.07, G.room);
  SET.box(1.2, 0.05, 0.08, frameM, 0.3, 1.55, -2.07, G.room);
  const thunderL = new THREE.DirectionalLight(0xc8d8ff, 0);
  thunderL.position.set(0.3, 2, -6);
  thunderL.target.position.set(0, 0, 1);
  G.room.add(thunderL, thunderL.target);
  const door = new THREE.Group();
  door.position.set(2.28, 0, 0.6);
  SET.box(0.06, 2.0, 0.9, SET.std(0x6a4a30), 0, 1.0, 0.45, door);
  G.room.add(door);
  const leo = A.leo({ top: 0x3a5a8a, tie: null, collar: null });
  G.room.add(leo.root);
  const ruby = leo.holdRuby(1, 0.07);
  // the street at night: the black carriage
  const town = SET.ashbourne(G.street, { time: 'night', manor: true });
  skyDome(G.street, SKIES.storm);
  SET.lights(G.street, { hemi: [0x3a4a6a, 0x0a0a10, 0.4] });
  town.lamps.forEach((lp, i) => { if (i < 3) SET.point(G.street, 0xffc070, 8, 14, [4.2, 3.4, 20 - i * 22]); });
  SET.point(G.street, 0xffd0a0, 5, 7, [3.6, 2.6, -0.6]);
  const streetRain = rain([0, 6, 0], [24, 14, 40], 1600, 0.45);
  G.street.add(streetRain);
  const car = SET.carriage();
  car.rotation.y = PI;
  G.street.add(car);
  const mal = A.malvek();
  G.street.add(mal.root);
  const streetBolt = F.lightning(4);
  streetBolt.position.set(-20, 60, -60);
  G.street.add(streetBolt);
  const storms = [c('storm', 0.1), c('storm', 1.4)];
  return (lt) => {
    const L = ctx.look;
    const set = lt < c('carriage') ? 'room' : 'street';
    G.show(set);
    if (set === 'room') {
      setFog(ctx, 0x05060a, 4, 30);
      L.bloom = 1.0; L.threshold = 0.5; L.tint = [0.92, 0.95, 1.08]; L.lift = [0, 0.005, 0.02];
      winTex.offset.y = lt * 0.9;
      const fl = flashAt(lt, storms, 5);
      winM.color.set(0x1a2a4a).lerp(new THREE.Color(0xdde8ff), fl);
      thunderL.intensity = fl * 5;
      L.flash = fl * 0.25;
      const flick = lt > c('flicker') && lt < c('flicker', 2.6) ? (Math.sin(lt * 37) > 0.2 ? 1 : 0.25) : 1;
      const stopK = smooth(lt, c('stop', 0.3), c('stop', 0.6));
      const lampSpike = flashAt(lt, [c('storm', 0.5)], 4) * 3 * (1 - stopK);
      lamp.userData.light.intensity = 2.5 * flick + lampSpike;
      lamp.userData.shade.material.emissiveIntensity = flick + lampSpike * 0.5;
      // the pencil rolls by itself
      const roll = ease.inOut(seg(lt, c('flicker', 1.6), c('flicker', 3.8))) * 0.25 + ease.out(seg(lt, c('move', 0.4), c('move', 1.2))) * 0.3;
      pencil.position.z = -1.2 + roll;
      pencil.rotation.z = roll / 0.008;
      door.rotation.y = lt > c('storm', 0.3) && lt < c('stop', 0.3) ? Math.sin(lt * 31) * 0.03 * (Math.sin(lt * 3) > 0 ? 1 : 0.3) : 0;
      if (lt > c('storm') && lt < c('stop', 0.3)) ctx.shake = 0.15;
      place(leo, -1.05, 0, -0.45, PI / 2);
      const point = lt > c('move', -0.2) && lt < c('move', 1.6);
      const shout = lt > c('stop', -0.2) && lt < c('stop', 1.6);
      const rk = 0.55 + 0.15 * Math.sin(lt * 2) + smooth(lt, c('glow', 2), c('glow', 4)) * 0.4 + (point ? 0.8 : 0) + bump(lt, c('stop'), c('stop', 2.5)) * 2.2;
      leo.update(lt, speak(ctx, 'LEO', lt, {
        sit: 1, seat: 0.66, armR: point || shout ? [-1.45, 0.25, -0.1] : [-0.75, 0.35, 0.05], elbowR: point || shout ? 0.15 : 1.1,
        armL: shout ? [-1.2, -0.2, 0.3] : [-0.6, -0.45, -0.1], elbowL: shout ? 0.3 : 1.2, head: point ? [0.2, 0.05] : [0, 0.35],
        ruby: rk, brow: shout ? 0.6 : -0.3, surprise: lt > c('storm') && lt < c('stop') ? 0.6 : 0,
      }));
      ruby.light.intensity = 1.2 * rk;
      ctx.shots(lt, [
        [0, { p: [1.6, 1.9, 1.7], p2: [1.4, 1.8, 1.5], t: [-0.6, 0.9, -0.9], fov: 44 }],
        [c('glow'), () => frameMove(leo, { side: 0.45, dist: 1.25, up: -0.12, fov: 32, look: [0, -0.3, 0] }, { dist: 0.95 })],
        [c('glow', 3.6), () => { const h = leo.handWorld(1, V()); return { p: [h.x + 0.35, h.y + 0.32, h.z + 0.25], t: [h.x, h.y, h.z], fov: 30 }; }],
        [c('flicker'), { p: [1.0, 1.25, -0.25], p2: [1.05, 1.15, -0.4], t: [1.8, 0.85, -1.1], fov: 34 }],
        [c('move'), () => frame(leo, { side: -0.4, dist: 1.2, fov: 30 })],
        [c('storm'), { p: [1.8, 1.95, 1.75], p2: [1.6, 1.85, 1.55], t: [-0.6, 1.0, -1.0], fov: 44 }],
        [c('stop'), () => frameMove(leo, { side: 0.3, dist: 1.0, fov: 30 }, { dist: 0.85 })],
      ]);
      return;
    }
    // the street
    setFog(ctx, 0x080a10, 8, 70);
    L.bloom = 0.9; L.threshold = 0.6; L.tint = [0.9, 0.95, 1.08]; L.sat = 0.75;
    streetRain.set(lt);
    streetBolt.set(flashAt(lt, [c('carriage', 1.0)]));
    L.flash = flashAt(lt, [c('carriage', 1.0)]) * 0.2;
    const cz = lerp(24, -1.5, ease.out(seg(lt, c('carriage', -0.5), c('carriage', 4.4))));
    car.position.set(0.6, 0, cz);
    car.roll(24 - cz);
    const mOut = c('carriage', 4.4);
    mal.root.visible = lt > mOut;
    const mw = A.walkAlong(mal, lt, mOut, mOut + 1.6, [V(1.6, 0, -1.2), V(2.2, 0, -2.4)]);
    if (lt > mOut + 1.6) mal.root.rotation.y = lerp(PI * 0.75, PI, smooth(lt, mOut + 1.8, mOut + 3.2));
    mal.update(lt, speak(ctx, 'MALVEK', lt, { walk: mw.walk, head: [0, 0.05], brow: 0.5 }));
    ctx.shots(lt, [
      [c('carriage'), { p: [3.8, 0.6, -9], p2: [3.6, 0.8, -7.6], t: [0.6, 1.2, 10], t2: [0.6, 1.4, 0], fov: 38 }],
      [mOut - 0.4, { p: [4.2, 1.7, 2.6], p2: [4.0, 1.75, 1.8], t: [1.8, 1.8, -1.8], fov: 36 }],
      [c('awakened', -0.6), () => frameMove(mal, { side: -0.3, dist: 1.4, fov: 28 }, { dist: 1.1 })],
    ]);
  };
}

// ======================================================================= chapter 5: the stranger at the library
function ch5(ctx) {
  const c = ctx.cue;
  const G = sets(ctx, ['lib', 'out']);
  fog(ctx, 0x100c08, 10, 50);
  const R = SET.room(G.lib, { w: 16, d: 12, h: 6.5, wall: '#4a3626', floor: '#5a3a22', wallpaper: false });
  G.lib.add(new THREE.HemisphereLight(0xd8c8a8, 0x2a1a10, 0.4));
  for (let i = 0; i < 3; i++) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 4.0), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xe8eef8).multiplyScalar(1.5) }));
    w.position.set(-7.98, 3.2, -3.5 + i * 3.6);
    w.rotation.y = PI / 2;
    G.lib.add(w);
    G.lib.add(F.lightShaft({ from: [-7.9, 3.6, -3.5 + i * 3.6], to: [-3.6, 0, -2.6 + i * 3.6], r0: 0.8, r1: 1.8, color: 0xe8f0ff, opacity: 0.11 }));
  }
  SET.point(G.lib, 0xe8f0ff, 10, 14, [-6, 3.5, 0]);
  SET.point(G.lib, 0xffc080, 14, 12, [4, 3.4, -3.4]);
  SET.point(G.lib, 0xffd8b0, 6, 10, [8.5, 3, -3]);
  for (let i = 0; i < 6; i++) { const b = SET.bookshelf(2.3, 4.2, i + 20); b.position.set(-6.5 + i * 2.4, 0, -5.75); if (i !== 4) G.lib.add(b); }
  for (const z of [-1.2, 2.4]) for (let i = 0; i < 3; i++) {
    for (const f of [1, -1]) { const b = SET.bookshelf(2.3, 3.2, i * 7 + z * 3 + (f > 0 ? 1 : 2)); b.position.set(0.6 + i * 2.35, 0, z + f * 0.21); b.rotation.y = f > 0 ? 0 : PI; G.lib.add(b); }
  }
  const table = SET.desk(2.6, 1.2, 0.8, 0x4a2e1c);
  table.position.set(-3.6, 0, 1.5);
  G.lib.add(table);
  const tl = SET.lamp(true);
  tl.userData.shade.material.emissiveIntensity = 0.5;
  tl.position.set(-3.2, 0.83, 1.4);
  G.lib.add(tl);
  // the forgotten cabinet and the book
  const cab = new THREE.Group();
  cab.position.set(3.1, 0, -5.6);
  SET.box(1.6, 1.9, 0.5, SET.std(0x2e1e14), 0, 0.95, 0, cab);
  SET.box(1.4, 1.6, 0.06, SET.std(0x140c08), 0, 1.0, 0.24, cab);
  const cdoor = new THREE.Group();
  cdoor.position.set(-0.75, 0, 0.27);
  SET.box(0.72, 1.7, 0.05, SET.std(0x3a2618), 0.36, 1.0, 0, cdoor);
  cdoor.rotation.y = -1.9;
  cab.add(cdoor);
  G.lib.add(cab);
  SET.point(G.lib, 0xffc890, 6, 4, [2.6, 1.9, -4.4]);
  const bookMesh = () => {
    const g = new THREE.Group();
    SET.box(0.24, 0.32, 0.06, SET.std(0x5a2e1a, { r: 0.6 }), 0, 0, 0, g);
    const s = F.decal(symbolTex(0, '#d8b060', { glow: 6 }), 0.17, { flat: false, opacity: 0.95 });
    s.position.z = 0.032;
    g.add(s);
    return g;
  };
  const book1 = bookMesh();
  book1.position.set(3.1, 1.05, -5.29);
  G.lib.add(book1);
  const leo = A.leo(), oli = A.oliver(), alr = A.alaric();
  G.lib.add(leo.root, oli.root, alr.root);
  const book2 = bookMesh();
  book2.position.set(0, -0.28, 0.1);
  book2.rotation.x = -0.4;
  leo.arms[1].el.add(book2);
  const dust = F.particles({ count: 400, mode: 'float', center: [-2, 2.5, 0], box: [12, 5, 10], color: 0xfff0d8, size: 0.025, swirl: 0.25, opacity: 0.6, seed: 8 });
  G.lib.add(dust);
  // outside: the watcher across the street
  fog(ctx, 0x100c08, 10, 50);
  skyDome(G.out, { top: 0x5a6a80, horizon: 0xb8b8b0, bottom: 0x3a3a3a });
  SET.lights(G.out, { hemi: [0xb0b8c8, 0x3a3a3a, 1.0], sun: { color: 0xd8d8e0, i: 0.8, pos: [10, 20, 10] } });
  const facade = SET.house({ w: 18, h: 9, d: 6, wall: 0x8a7a68, roof: 0x3a3a40, seed: 51, lit: 1, chimney: false });
  facade.position.set(0, 0, -4);
  G.out.add(facade);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), SET.std(0x4a4846));
  road.rotation.x = -PI / 2;
  G.out.add(road);
  const watcher = A.malvek();
  place(watcher, 1.2, 0, 7.5, PI);
  G.out.add(watcher.root);
  const pL = [V(4.4, 0, -2.2), V(3.4, 0, -4.4)];
  const pA = [V(9.2, 0, 0.6), V(7.8, 0, -2.0), V(5.0, 0, -3.6)];
  return (lt) => {
    const L = ctx.look;
    const outside = lt > c('watcher', 1.4) && lt < c('leave');
    G.show(outside ? 'out' : 'lib');
    if (outside) {
      setFog(ctx, 0x9a9a98, 12, 80);
      L.bloom = 0.6; L.threshold = 0.8; L.sat = 0.7; L.tint = [0.95, 0.98, 1.02];
      watcher.update(lt, { head: [0, -0.1], brow: 0.6 });
      ctx.shots(lt, [[c('watcher', 1.4), { p: [2.6, 1.9, 11.2], p2: [2.2, 1.95, 10.2], t: [0.4, 2.6, -2], fov: 36 }]]);
      return;
    }
    setFog(ctx, 0x100c08, 10, 50);
    L.bloom = 0.75; L.threshold = 0.7; L.tint = [1.05, 0.98, 0.9];
    dust.set(lt);
    const w = A.walkAlong(leo, lt, c('library', 0.5), c('library', 2.8), pL);
    if (lt > c('library', 2.8)) leo.root.rotation.y = lt > c('alaric', 0.4) ? A.faceYaw(leo.root.position, alr.root.position) : PI;
    const hasBook = lt > c('book', 1.6);
    book1.visible = !hasBook;
    book2.visible = hasBook;
    leo.update(lt, speak(ctx, 'LEO', lt, {
      walk: w.walk, armR: hasBook ? [-0.9, 0.2, -0.05] : lt > c('book', 0.8) ? POSE.reachR : undefined, elbowR: hasBook ? 1.0 : undefined,
      head: lt > c('watcher') && lt < c('watcher', 1.6) ? [1.0, 0] : [0, 0], surprise: lt > c('alaric') && lt < c('intro') ? 0.6 : 0,
    }));
    place(oli, 1.3, 0, -4.4, lt > c('alaric', 0.6) ? A.faceYaw(V(1.3, 0, -4.4), alr.root.position) : PI);
    oli.update(lt, speak(ctx, 'OLIVER', lt, { armR: lt < c('alaric') ? [-1.6, 0.1, -0.1] : undefined, head: [0, -0.1], surprise: lt > c('alaric') && lt < c('intro') ? 0.7 : 0 }));
    const aw = A.walkAlong(alr, lt, c('alaric', -1.0), c('alaric', 1.6), pA);
    alr.root.visible = lt > c('alaric', -1.0);
    if (lt > c('alaric', 1.6)) alr.root.rotation.y = A.faceYaw(alr.root.position, V(2.4, 0, -4.4));
    const pale = smooth(lt, c('tell', 2), c('tell', 4.5));
    alr.mats.skin.color.set(0xe8c3a4).lerp(new THREE.Color(0xe2dcd6), pale);
    alr.update(lt, speak(ctx, 'ALARIC', lt, { walk: aw.walk, brow: -0.5 * pale + (lt > c('leave') ? 0.3 : 0), surprise: pale * 0.3, armL: lt > c('leave', 2.5) ? [-0.9, 0.5, 0.2] : undefined }));
    ctx.shots(lt, [
      [0, { p: [-6.2, 3.6, 4.6], p2: [-5.0, 3.0, 3.4], t: [2, 1.5, -4], fov: 44 }],
      [c('library'), { p: [-1.6, 2.1, -2.8], p2: [-1.0, 1.9, -3.0], t: [3.6, 1.1, -4.6], fov: 42 }],
      [c('book'), { p: [2.0, 1.6, -3.9], p2: [2.15, 1.55, -4.1], t: [3.1, 1.05, -5.3], fov: 34 }],
      [c('alaric', -0.6), { p: [2.6, 1.4, -5.3], p2: [2.4, 1.45, -5.2], t: [7.2, 1.6, -1.8], t2: [5.6, 1.6, -3.3], fov: 40 }],
      [c('intro'), { p: [8.6, 1.75, -2.9], p2: [8.2, 1.7, -3.1], t: [3.6, 1.3, -4.4], fov: 42 }],
      [c('tell'), () => frameMove(alr, { side: 0.35, dist: 1.6, fov: 30 }, { dist: 1.3 })],
      [c('serious'), () => frameMove(alr, { side: -0.3, dist: 1.2, fov: 28 }, { dist: 1.0 })],
      [c('watcher'), () => frame(leo, { side: 0.5, dist: 1.3, fov: 30 })],
      [c('leave'), () => frame(alr, { side: 0.35, dist: 1.4, fov: 30 })],
      [c('leave', 3.2), { p: [-1.6, 2.2, -2.6], p2: [-1.2, 2.1, -2.8], t: [3.5, 1.3, -4.2], fov: 42 }],
    ]);
  };
}

// ======================================================================= chapter 6: the gateway to Eldoria
function ch6(ctx) {
  const c = ctx.cue;
  const G = sets(ctx, ['oak', 'eld']);
  fog(ctx, 0x4a3a40, 20, 140);
  // the ancient oak at dusk
  skyDome(G.oak, { ...SKIES.dusk, sunDir: [0.8, 0.1, 0.5] });
  const OL = SET.lights(G.oak, { hemi: [0x9a8ab0, 0x3a3020, 0.8], sun: { color: 0xffa070, i: 2.2, pos: [40, 10, 22], target: [0, 0, -4], shadow: true, area: 12 } });
  G.oak.add(SET.terrain({ size: 260, seg: 60, color: 0x4a5a30, color2: 0x3a4a28, height: (x, z) => fbm(x * 0.03, z * 0.03, 3) * 2.5 * smooth(Math.hypot(x, z + 4), 8, 30) }));
  const oak = SET.tree('giant', 7, 1.25);
  oak.position.set(0, 0, -6.2);
  G.oak.add(oak);
  const rootM = SET.std(0x4a3a30, { flat: true });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.3;
    const pts = [V(Math.cos(a) * 0.7, 1.6, Math.sin(a) * 0.7), V(Math.cos(a) * 1.6, 0.6, Math.sin(a) * 1.6), V(Math.cos(a + 0.3) * 2.8, 0.15, Math.sin(a + 0.3) * 2.8), V(Math.cos(a + 0.5) * 3.8, -0.2, Math.sin(a + 0.5) * 3.8)];
    const r = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.26, 7), rootM);
    r.position.set(0, 0, -6.2);
    r.castShadow = true;
    G.oak.add(r);
  }
  const carve = F.decal(symbolTex(0, '#2a1c12', { glow: 0 }), 0.55, { additive: false, flat: false });
  carve.position.set(0, 1.75, -6.2 + 1.13);
  G.oak.add(carve);
  const carveGlow = F.decal(symbolTex(0, '#ff3a4a', { glow: 18 }), 0.55, { flat: false });
  carveGlow.position.set(0, 1.75, -6.2 + 1.135);
  G.oak.add(carveGlow);
  for (const x of [5.5, 7]) SET.box(0.1, 0.1, 80, SET.std(0x5a3a2a, { m: 0.5 }), x, 0.05, 0, G.oak);
  for (let z = -40; z < 40; z += 1.1) SET.box(2.0, 0.08, 0.3, SET.std(0x3a2c20), 6.25, 0.02, z, G.oak);
  const portal = F.portal({ w: 1.9, h: 2.7, view: F.eldoriaPainting(512, 512) });
  portal.position.set(0, 1.4, -4.7);
  G.oak.add(portal);
  const portalGlow = F.glow(0x8ab8ff, 4, 0);
  portalGlow.position.set(0, 1.4, -4.6);
  G.oak.add(portalGlow);
  const portalL = SET.point(G.oak, 0x9ab8ff, 0, 10, [0, 1.5, -3.8]);
  const swirl = F.particles({ count: 300, mode: 'orbit', center: [0, 1.4, -4.7], shape: 'ring', radius: 1.3, box: [1, 2.6, 1], color: 0xa0c8ff, color2: 0xff8090, size: 0.08, swirl: 1.4, seed: 5 });
  G.oak.add(swirl);
  const beam = F.beam(0xff2040, 0.05);
  G.oak.add(beam);
  const fireflies = F.particles({ count: 80, mode: 'float', center: [0, 1.5, -2], box: [16, 3, 16], color: 0xffe080, size: 0.08, swirl: 0.8, seed: 3 });
  G.oak.add(fireflies);
  const leo = A.leo(), oli = A.oliver(), alr = A.alaric();
  G.oak.add(leo.root, oli.root, alr.root);
  const ruby = leo.holdRuby(1, 0.07, { lightPower: 4 });
  // Eldoria
  const VAL = SET.valley(G.eld);
  skyDome(G.eld, SKIES.eldoria);
  const gx = -8, gz = 34, gy = VAL.height(gx, gz);
  const EL = SET.lights(G.eld, { hemi: [0xcfe4ff, 0x6a7a4a, 1.0], sun: { color: 0xfff0c8, i: 2.6, pos: [gx - 30, gy + 40, gz + 20], target: [gx, gy, gz], shadow: true, area: 14 } });
  const leo2 = A.leo(), oli2 = A.oliver(), alr2 = A.alaric({ eldoria: true });
  G.eld.add(leo2.root, oli2.root, alr2.root);
  place(leo2, gx, gy, gz, PI * 0.95);
  place(oli2, gx + 1.1, VAL.height(gx + 1.1, gz + 0.5), gz + 0.5, PI * 1.05);
  place(alr2, gx - 1.3, VAL.height(gx - 1.3, gz + 0.9), gz + 0.9, PI * 0.85);
  const exitPortal = F.portal({ w: 1.9, h: 2.7, view: null });
  exitPortal.position.set(gx, gy + 1.4, gz + 3.2);
  G.eld.add(exitPortal);
  const butter = F.particles({ count: 60, mode: 'float', center: [gx, gy + 1.8, gz - 4], box: [14, 3, 14], color: 0xffd040, size: 0.18, swirl: 1.2, seed: 4 });
  G.eld.add(butter);

  const pL = [V(2.5, 0, 6), V(1.2, 0, 2), V(0, 0, -2.3)], pO = [V(3.6, 0, 6.5), V(2.4, 0, 2.6), V(1.1, 0, -1.7)], pA = [V(1.5, 0, 5.5), V(0.2, 0, 1.4), V(-1.4, 0, -3.2)];
  const pStep = [V(0, 0, -2.3), V(0, 0, -3.6), V(0, 0, -4.8)];
  const beamT = c('open', 1.4), openT = c('open', 2.2), stepIn = c('step', 0.4), whiteT = c('step', 2.2);
  return (lt) => {
    const L = ctx.look;
    const inEld = lt > whiteT + 0.4;
    G.show(inEld ? 'eld' : 'oak');
    if (inEld) {
      setFog(ctx, 0xcfe0f0, 60, 320);
      L.bloom = 0.45; L.threshold = 0.92; L.tint = [1.02, 1.02, 0.98]; L.sat = 1.12; L.exposure = 1.0;
      L.flash = 1 - smooth(lt, whiteT + 0.4, whiteT + 2.2);
      VAL.sparkle.set(lt); VAL.lanterns.set(lt); VAL.motes.set(lt); butter.set(lt);
      exitPortal.set(lt, 1 - smooth(lt, c('eldoria', 1), c('eldoria', 3)), 0);
      leo2.update(lt, { head: [0.2 * Math.sin(lt * 0.4), -0.08], surprise: 0.7, smile: 0.4 });
      oli2.update(lt, speak(ctx, 'OLIVER', lt, { head: [-0.3, -0.05], surprise: 0.9 }));
      const wel = lt > c('welcome', -0.4);
      alr2.update(lt, speak(ctx, 'ALARIC', lt, { armL: wel ? POSE.wideL : undefined, armR: wel ? [-0.6, 0, -0.9] : undefined, smile: 0.8, staffGlow: 1 }));
      ctx.shots(lt, [
        [0, { p: [gx + 0.8, gy + 1.45, gz + 2.2], p2: [gx - 4, gy + 9, gz + 12], t: [gx + 2, gy + 1.6, gz - 30], t2: [gx + 14, gy + 4, gz - 80], fov: 44, e: ease.sine, dur: 7.5 }],
        [c('eldoria', 4.4), { p: [gx + 28, gy + 6, gz - 22], p2: [gx + 22, gy + 8, gz - 34], t: [gx + 12, gy + 2, gz - 90], fov: 46 }],
        [c('welcome', -0.4), () => frameMove(alr2, { side: 0.4, dist: 1.8, fov: 32 }, { dist: 1.4 })],
      ]);
      return;
    }
    setFog(ctx, 0x4a3a40, 20, 140);
    const talkK = smooth(lt, openT + 2.6, openT + 4) * (1 - smooth(lt, c('step'), c('step', 1.2)));
    L.bloom = 0.95 - 0.35 * talkK; L.threshold = 0.55 + 0.25 * talkK; L.tint = [1.06, 0.96, 0.92];
    fireflies.set(lt);
    const w = A.walkAlong(leo, lt, c('oak', -1.6), c('oak', 4.2), pL);
    const wo = A.walkAlong(oli, lt, c('oak', -1.2), c('oak', 4.6), pO);
    const wa = A.walkAlong(alr, lt, c('oak', -2.0), c('oak', 3.8), pA);
    let ws = { walk: w.walk };
    if (lt > stepIn) ws = A.walkAlong(leo, lt, stepIn, whiteT + 0.4, pStep);
    else if (lt > c('oak', 4.2)) leo.root.rotation.y = lt > c('brave') && lt < c('step') ? A.faceYaw(leo.root.position, alr.root.position) : PI;
    if (lt > c('oak', 4.6)) oli.root.rotation.y = PI + 0.3;
    if (lt > c('oak', 3.8)) alr.root.rotation.y = lt > c('carving') && lt < c('carving', 3) ? PI * 0.85 : A.faceYaw(alr.root.position, leo.root.position);
    const hold = lt > c('open', 0.2) && lt < stepIn;
    const pk = smooth(lt, openT, openT + 2.2);
    leo.update(lt, speak(ctx, 'LEO', lt, { walk: ws.walk, armR: hold ? POSE.holdOutR : undefined, elbowR: hold ? 0.1 : undefined, ruby: 0.7 + (hold ? 0.8 * (1 - 0.7 * talkK) : 0), surprise: pk * 0.5 }));
    oli.update(lt, speak(ctx, 'OLIVER', lt, { walk: wo.walk, surprise: pk, armL: lt > c('blimey') && lt < c('brave') ? [-1.0, 0, 0.6] : undefined }));
    alr.update(lt, speak(ctx, 'ALARIC', lt, { walk: wa.walk, armL: lt > c('carving') && lt < c('carving', 3.4) ? [-1.5, -0.4, 0.1] : undefined, smile: lt > c('brave') ? 0.4 : 0 }));
    carveGlow.set(smooth(lt, c('carving', 2), c('carving', 4)) * 0.5 + smooth(lt, beamT, beamT + 0.4) * 0.5);
    const rp = ruby.getWorldPosition(V());
    G.oak.worldToLocal(rp);
    const bk = smooth(lt, beamT, beamT + 0.3) * (1 - smooth(lt, openT + 1.0, openT + 1.8));
    beam.set(rp, V(0, 0.9, -4.9), bk, lt);
    portal.set(lt, pk, smooth(lt, openT + 1.2, openT + 3.2) * 0.85);
    portalGlow.material.opacity = pk * 0.45 * (1 - 0.6 * talkK);
    portalL.intensity = pk * 6 * (1 - 0.4 * talkK);
    swirl.set(lt, { opacity: pk });
    L.flash = smooth(lt, whiteT - 0.8, whiteT) * 1.0 + bk * 0.08;
    L.flashColor = [1, 0.97, 0.95];
    const lp = leo.root.position;
    OL.sun.target.position.copy(lp);
    OL.sun.position.set(lp.x + 40, 10, lp.z + 22);
    ctx.shots(lt, [
      [0, { p: [8, 2.4, 9], p2: [6.6, 2.6, 6], t: [0, 3.4, -6], fov: 42 }],
      [c('oak'), { p: [7.2, 1.8, 3.6], p2: [5.4, 2.2, 2.0], t: [0.5, 2.6, -4], fov: 44 }],
      [c('carving'), () => frame(alr, { side: -0.5, dist: 1.7, fov: 32, look: [0.1, -0.05, 0] })],
      [c('carving', 3.0), { p: [0.35, 1.8, -3.5], p2: [0.25, 1.77, -3.85], t: [0, 1.75, -5.07], fov: 30 }],
      [c('open'), { p: [0.9, 1.55, -0.6], p2: [0.75, 1.5, -1.0], t: [0, 1.3, -4.8], fov: 38 }],
      [openT + 0.4, { p: [-3.6, 1.6, 1.6], p2: [-3.0, 1.5, 0.9], t: [0, 1.5, -4.6], fov: 42 }],
      [c('blimey'), () => frame(oli, { side: 0.35, dist: 1.15, fov: 30 })],
      [c('brave'), { p: [-2.8, 1.65, -0.4], p2: [-2.6, 1.6, -0.8], t: [-0.6, 1.4, -2.8], fov: 36 }],
      [c('brave', 4.2), () => frame(leo, { side: 0.3, dist: 1.1, fov: 30 })],
      [c('step'), { p: [0.5, 1.45, 0.6], p2: [0.25, 1.4, -1.0], t: [0, 1.35, -4.8], fov: 40 }],
    ]);
  };
}

export default { title, prologue, ch1, ch2, ch3, ch4, ch5, ch6 };
