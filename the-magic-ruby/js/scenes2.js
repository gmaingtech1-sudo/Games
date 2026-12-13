// Scenes: chapters 7-13.
import * as THREE from 'three';
import * as F from './fx.js';
import * as A from './actors.js';
import * as SET from './sets.js';
import { sets, fog, setFog, skyDome, SKIES, speak, place, symSprite, frame, frameMove } from './rig.js';
import { PI, TAU, clamp, lerp, smooth, bump, seg, ease, fbm, rng, hash, symbolTex, symbolRingTex, textTex, canvasTex, parchmentBg } from './core.js';

const { POSE } = A;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const flashAt = (lt, times, decay = 7) => times.reduce((a, ft) => (lt >= ft && lt < ft + 1.2 ? Math.max(a, Math.exp(-(lt - ft) * decay)) : a), 0);

// ======================================================================= chapter 7: a world of wonders
function ch7(ctx) {
  const c = ctx.cue;
  const { scene } = ctx;
  fog(ctx, 0xcfe0f0, 60, 320);
  ctx.base = { bloom: 0.45, threshold: 0.92, sat: 1.12, exposure: 1.0 };
  const VAL = SET.valley(scene);
  const sky = skyDome(scene, SKIES.eldoria);
  const gx = -8, gz = 30, H = VAL.height;
  const EL = SET.lights(scene, { hemi: [0xcfe4ff, 0x6a7a4a, 1.0], sun: { color: 0xfff0c8, i: 2.6, pos: [gx - 30, 40, gz + 20], target: [gx, 0, gz], shadow: true, area: 14 } });
  const leo = A.leo(), oli = A.oliver(), alr = A.alaric({ eldoria: true }), pip = new A.Pip();
  scene.add(leo.root, oli.root, alr.root, pip.root);
  const ruby = leo.holdRuby(1, 0.07);
  // golden butterflies with sparkling dust
  const bfly = F.particles({ count: 40, mode: 'float', center: [gx + 1, H(gx, gz) + 1.4, gz - 3], box: [6, 2, 6], color: 0xffc830, size: 0.22, swirl: 1.4, seed: 4 });
  const bdust = F.particles({ count: 260, mode: 'float', center: [gx + 1, H(gx, gz) + 1.3, gz - 3], box: [7, 2.4, 7], color: 0xfff0a0, size: 0.04, swirl: 1.5, seed: 5 });
  scene.add(bfly, bdust);
  // leaping fish
  const rx = VAL.riverX(gz - 12);
  const fishM = SET.std(0xbfd8f0, { m: 0.6, r: 0.25, e: 0x4a8ac0, ei: 0.5 });
  const fish = [];
  for (let i = 0; i < 7; i++) {
    const f = new THREE.Group();
    f.scale.setScalar(2.2);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), fishM);
    b.scale.set(0.5, 0.6, 1.6);
    f.add(b);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.2, 4), fishM);
    tail.rotation.x = -PI / 2;
    tail.position.z = -0.3;
    f.add(tail);
    const gl = F.glow(0x9ad8ff, 0.6, 0.6);
    f.add(gl);
    scene.add(f);
    fish.push(f);
  }
  const splash = F.particles({ count: 200, mode: 'float', center: [rx, H(rx, gz - 12) + 0.6, gz - 12], box: [6, 0.4, 10], color: 0xcff0ff, size: 0.08, swirl: 0.5, seed: 9 });
  scene.add(splash);
  // carriages that float without horses
  const cars = [SET.carriage({ color: 0x3a5a8a, trim: 0xd8b060, scale: 0.8 }), SET.carriage({ color: 0x8a3a3a, trim: 0xd8b060, scale: 0.8 })];
  for (const k of cars) scene.add(k);
  const parked = SET.carriage({ color: 0x4a6a4a, trim: 0xd8b060, scale: 0.8 });
  const pkPos = V(gx + 3.2, H(gx + 3.2, gz - 4.5) + 0.7, gz - 4.5);
  parked.position.copy(pkPos);
  parked.rotation.y = 0.6;
  scene.add(parked);
  // the black cloud gathering far away
  const cloud = F.mist({ center: [30, 40, -150], box: [90, 24, 20], count: 120, size: 60, opacity: 0, vel: [0, 0, 0], swirl: 6, color: 0x07050a, seed: 3 });
  scene.add(cloud);
  const cloudBolt = F.lightning(9, 0xb0a0ff);
  cloudBolt.position.set(36, 50, -150);
  cloudBolt.scale.setScalar(0.8);
  scene.add(cloudBolt);

  const pL = [V(gx, 0, gz + 4), V(gx + 0.5, 0, gz - 1)], pO = [V(gx + 1.2, 0, gz + 4.6), V(gx + 1.5, 0, gz - 0.4)], pA = [V(gx - 1.2, 0, gz + 4.4), V(gx - 1.1, 0, gz - 0.6)];
  const ground = (path) => path.map((p) => V(p.x, H(p.x, p.z), p.z));
  const gL = ground(pL), gO = ground(pO), gA = ground(pA);
  const tumble0 = c('pip', 1.6), tumble1 = c('pip', 3.6);
  const pipStart = pkPos.clone().add(V(-0.2, -0.55, 0.3)), pipEnd = V(gx + 1.0, H(gx + 1.0, gz - 2.8), gz - 2.8);
  return (lt) => {
    const L = ctx.look;
    VAL.sparkle.set(lt); VAL.lanterns.set(lt); VAL.motes.set(lt); bfly.set(lt); bdust.set(lt); splash.set(lt);
    const w = A.walkAlong(leo, lt, 0, c('sandwich'), gL, { e: ease.linear });
    const wo = A.walkAlong(oli, lt, 0, c('sandwich', -0.3), gO, { e: ease.linear });
    const wa = A.walkAlong(alr, lt, 0, c('sandwich', -0.6), gA, { e: ease.linear });
    const pipSeen = lt > tumble1;
    if (lt > c('sandwich')) leo.root.rotation.y = pipSeen ? A.faceYaw(leo.root.position, pipEnd) : PI * 0.95;
    if (lt > c('sandwich', -0.3)) oli.root.rotation.y = pipSeen ? A.faceYaw(oli.root.position, pipEnd) : PI * 1.1;
    if (lt > c('sandwich', -0.6)) alr.root.rotation.y = pipSeen ? A.faceYaw(alr.root.position, pipEnd) : PI * 0.9;
    const showRuby = lt > c('stare', -0.6) && lt < c('cloud');
    leo.update(lt, speak(ctx, 'LEO', lt, { walk: w.walk, armR: showRuby ? [-1.0, 0.2, -0.05] : undefined, elbowR: showRuby ? 0.6 : undefined, surprise: lt < c('sandwich') ? 0.4 : pipSeen && lt < c('stare') ? 0.6 : 0, smile: 0.4, head: pipSeen ? [0, 0.35] : [0, -0.05], ruby: showRuby ? 0.9 : 0.4 }));
    oli.update(lt, speak(ctx, 'OLIVER', lt, { walk: wo.walk, smile: 0.7, surprise: 0.5, head: pipSeen ? [0, 0.35] : [0, 0] }));
    alr.update(lt, speak(ctx, 'ALARIC', lt, { walk: wa.walk, smile: 0.5, staffGlow: 0.8, head: pipSeen ? [0, 0.3] : [0, 0] }));
    // Pip tumbles out from under the carriage
    const u = ease.out(seg(lt, tumble0, tumble1));
    pip.root.visible = lt > tumble0 - 0.2;
    pip.root.position.copy(pipStart).lerp(pipEnd, u);
    pip.root.position.y += Math.abs(Math.sin(u * PI * 3)) * 0.25 * (1 - u);
    pip.body.rotation.x = (1 - u) * TAU * 2;
    pip.root.rotation.y = A.faceYaw(pipEnd, leo.root.position);
    const pipTalk = ctx.talk('PIP', lt);
    pip.update(lt, { mouth: pipTalk, hop: ctx.speaking('PIP', lt) && lt < c('stare'), surprise: lt > c('stare') && lt < c('stare', 3) ? 1 : 0, ears: smooth(lt, c('stare', 3.4), c('news')) * 0.8, look: lt > c('stare') && lt < c('news') ? [0.1, 0.3] : [0, -0.25], glow: lt > c('stare') && lt < c('news') ? 0.3 : 0 });
    // fish
    fish.forEach((f, i) => {
      const t0 = 1.5 + i * 0.9, period = 3.6;
      const k = ((lt - t0) % period + period) % period / 1.4;
      const z = gz - 15 + i * 1.3, x0 = VAL.riverX(z);
      const hy = H(x0, z) + 0.5;
      f.visible = k < 1 && lt > t0;
      f.position.set(x0 - 2.6 + k * 5.2, hy + Math.sin(k * PI) * 2.2, z);
      f.rotation.set(0, PI / 2, 0);
      f.rotateX(-Math.cos(k * PI) * 0.9);
    });
    cars.forEach((k, i) => {
      const z = gz - 18 - i * 6 + Math.sin(lt * 0.2 + i) * 1;
      const x = gx + 4 + ((lt * 1.6 + i * 14) % 40) - 20;
      k.position.set(x, H(x, z) + 1.4 + Math.sin(lt * 1.3 + i) * 0.12, z);
      k.rotation.y = PI / 2;
      k.rotation.z = Math.sin(lt * 0.9 + i) * 0.03;
    });
    parked.position.y = pkPos.y + Math.sin(lt * 1.2) * 0.06;
    ruby.set(lt, showRuby ? 0.9 : 0.4);
    // the cloud
    const ck = smooth(lt, c('cloud'), c('cloud', 4.5));
    cloud.set(lt, { opacity: 0.9 * ck });
    cloudBolt.set(flashAt(lt, [c('cloud', 3.0), c('cloud', 4.6)]) * ck);
    sky.u.uHorizon.value.set(0xffe8c0).lerp(new THREE.Color(0x8a6a7a), ck * 0.6);
    L.sat = 1.12 - ck * 0.3;
    EL.sun.target.position.copy(leo.root.position);
    EL.sun.position.copy(leo.root.position).add(V(-30, 40, 20));
    const lp = leo.root.position;
    ctx.shots(lt, [
      [0, { p: [gx + 3.2, H(gx, gz) + 1.0, gz - 6.5], p2: [gx + 2.6, H(gx, gz) + 1.2, gz - 5.2], t: [gx + 0.5, H(gx, gz) + 1.5, gz - 2], fov: 40 }],
      [c('wonders', 2.6), { p: [rx + 4.5, H(rx, gz - 12) + 1.5, gz - 6.5], p2: [rx + 4, H(rx, gz - 12) + 1.4, gz - 7.5], t: [rx, H(rx, gz - 12) + 1.2, gz - 12], fov: 42 }],
      [c('wonders', 5.6), { p: [gx + 1.5, H(gx, gz) + 1.6, gz + 3], p2: [gx + 2.5, H(gx, gz) + 1.8, gz + 2], t: [gx + 10, H(gx, gz) + 1.6, gz - 8], fov: 44 }],
      [c('sandwich'), () => frameMove(oli, { side: -0.35, dist: 1.3, fov: 30 }, { dist: 1.1 })],
      [c('pip', 1.0), { p: [pipEnd.x - 1.4, pipEnd.y + 0.8, pipEnd.z - 2.4], p2: [pipEnd.x - 1.2, pipEnd.y + 0.7, pipEnd.z - 2.1], t: [pipEnd.x + 0.6, pipEnd.y + 0.4, pipEnd.z - 0.3], fov: 42 }],
      [c('pipname'), () => { const p = pip.root.position; return { p: [p.x + 0.6, p.y + 0.35, p.z + 0.75], t: [p.x, p.y + 0.3, p.z], fov: 32 }; }],
      [c('stare'), () => { const p = pip.root.position; return { p: [p.x + 0.9, p.y + 0.5, p.z - 0.5], t: [p.x - 0.1, p.y + 0.55, p.z + 1.0], fov: 40 }; }],
      [c('stare', 3.0), () => frame(leo, { side: 0.4, dist: 1.2, fov: 30, look: [0, -0.15, 0] })],
      [c('news'), () => { const p = pip.root.position; return { p: [p.x - 0.5, p.y + 0.35, p.z + 0.85], p2: [p.x - 0.4, p.y + 0.33, p.z + 0.7], t: [p.x, p.y + 0.3, p.z], fov: 30 }; }],
      [c('cloud'), { p: [lp.x - 1.2, lp.y + 1.4, lp.z + 3.2], p2: [lp.x - 0.8, lp.y + 1.6, lp.z + 4.6], t: [lp.x + 6, lp.y + 8, lp.z - 60], fov: 40 }],
    ]);
  };
}

// ======================================================================= chapter 8: the wizard's tower
function ch8(ctx) {
  const c = ctx.cue;
  const G = sets(ctx, ['ext', 'hall', 'gallery', 'map']);
  fog(ctx, 0xcfe0f0, 50, 260);
  // outside
  skyDome(G.ext, SKIES.afternoon);
  const EXT = SET.towerExterior(G.ext, { center: [0, 0, 0] });
  const doorGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.4), new THREE.MeshBasicMaterial({ color: 0xffc070, transparent: true, opacity: 0 }));
  doorGlow.position.set(0, 1.2, 3.22);
  G.ext.add(doorGlow);
  const doorLight = SET.point(G.ext, 0xffc070, 0, 6, [0, 1.4, 4.2]);
  const XL = SET.lights(G.ext, { hemi: [0xcfe4ff, 0x6a7a4a, 1.1], sun: { color: 0xfff0c8, i: 2.4, pos: [20, 30, 30], target: [0, 0, 4], shadow: true, area: 10 } });
  const leo = A.leo(), oli = A.oliver(), alr = A.alaric({ eldoria: true }), pip = new A.Pip();
  G.ext.add(leo.root, oli.root, alr.root, pip.root);
  // the hall: floating lamps, flying books, a snoring book
  const HALL = SET.towerHall(G.hall);
  G.hall.add(new THREE.HemisphereLight(0xffe0b0, 0x2a1a10, 0.6));
  const bookM = [0x7a2a2a, 0x2a4a7a, 0x3a6a3a, 0x8a6a2a].map((cl) => SET.std(cl));
  const flyers = [];
  for (let i = 0; i < 9; i++) {
    const b = new THREE.Group();
    const L = SET.box(0.18, 0.025, 0.25, bookM[i % 4], -0.09, 0, 0, b), R = SET.box(0.18, 0.025, 0.25, bookM[i % 4], 0.09, 0, 0, b);
    const pg = SET.box(0.3, 0.04, 0.22, SET.std(0xf0e8d0), 0, 0.01, 0, b);
    b.userData = { L, R };
    G.hall.add(b);
    flyers.push(b);
  }
  const lectern = new THREE.Group();
  lectern.position.set(2.4, 0, -2.4);
  SET.cyl(0.1, 0.2, 1.0, SET.std(0x4a3020), 0, 0.5, 0, lectern, 8);
  SET.box(0.8, 0.06, 0.6, SET.std(0x4a3020), 0, 1.02, 0, lectern).rotation.x = -0.25;
  const bigBook = new THREE.Group();
  bigBook.position.set(0, 1.12, 0);
  bigBook.rotation.x = -0.25;
  const coverM = SET.std(0x6a2418, { r: 0.6 });
  SET.box(0.74, 0.03, 0.54, coverM, 0, -0.07, 0, bigBook);
  const cover = new THREE.Group();
  bigBook.add(cover);
  SET.box(0.7, 0.14, 0.5, SET.std(0xf0e4c8), 0, 0, 0, cover);
  SET.box(0.74, 0.03, 0.54, coverM, 0, 0.085, 0, cover);
  SET.box(0.04, 0.2, 0.54, coverM, -0.37, 0.0, 0, bigBook);
  const zz = F.particles({ count: 12, mode: 'rise', center: [0, 0.2, 0], box: [0.1, 0.05, 0.1], color: 0xfff0c0, size: 0.12, life: 2.5, vel: [0.1, 0.4, 0], swirl: 0.2, seed: 4 });
  bigBook.add(zz);
  lectern.add(bigBook);
  G.hall.add(lectern);
  const leoH = A.leo(), oliH = A.oliver(), alrH = A.alaric({ eldoria: true }), pipH = new A.Pip();
  G.hall.add(leoH.root, oliH.root, alrH.root, pipH.root);
  place(leoH, 0.3, 0, 3.6, PI);
  place(oliH, 1.2, 0, 4.0, PI - 0.3);
  place(alrH, -1.0, 0, 3.2, PI - 0.2);
  place(pipH, 0.8, 1.1, 3.5, PI);
  // the gallery of paintings
  const GR = SET.room(G.gallery, { w: 5, d: 14, h: 4.6, wall: '#5a2e2a', floor: '#4a3020', center: [0, 0, 0] });
  G.gallery.add(new THREE.HemisphereLight(0xffe0c0, 0x2a1a10, 0.5));
  const war = SET.painting('war', 3.4, 2.2);
  war.position.set(-2.44, 2.2, -1.5);
  war.rotation.y = PI / 2;
  G.gallery.add(war);
  for (const [x, z, ry, k] of [[2.44, -1.5, -PI / 2, 'kingdom'], [-2.44, 3.5, PI / 2, 'kingdom'], [2.44, 3.5, -PI / 2, 'war']]) {
    const p = SET.painting(k, 1.8, 1.2);
    p.position.set(x, 2.2, z);
    p.rotation.y = ry;
    G.gallery.add(p);
  }
  for (const z of [-4, 0, 4]) { SET.point(G.gallery, 0xffc890, 6, 8, [0, 3.6, z]); for (const x of [-2.3, 2.3]) { const cg = F.glow(0xffb060, 0.5, 0.8); cg.position.set(x, 3.4, z + 1.8); G.gallery.add(cg); } }
  const paintGlow = F.glow(0xff3048, 0.5, 0);
  paintGlow.position.set(-2.4, 2.25, -1.55);
  G.gallery.add(paintGlow);
  const leoG = A.leo(), alrG = A.alaric({ eldoria: true });
  G.gallery.add(leoG.root, alrG.root);
  place(leoG, -0.6, 0, -1.4, -PI / 2);
  place(alrG, 0.4, 0, -0.4, -PI * 0.65);
  const ruby = leoG.holdRuby(1, 0.06);
  // the map table with the dark stain in the east
  const MT = new THREE.Mesh(new THREE.PlaneGeometry(3, 2.1), SET.std(0xffffff, { map: SET.mapTex(1024) }));
  MT.rotation.x = -PI / 2;
  MT.position.y = 0.9;
  G.map.add(MT);
  SET.box(3.3, 0.1, 2.4, SET.std(0x3a2414), 0, 0.84, 0, G.map);
  const stain = F.decal(canvasTex(256, 256, (g, w) => { const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(10,0,15,0.95)'); gr.addColorStop(0.6, 'rgba(20,0,25,0.7)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); }), 1, { additive: false });
  stain.position.set(0.85, 0.905, -0.25);
  G.map.add(stain);
  G.map.add(new THREE.HemisphereLight(0xffe0b0, 0x2a1a10, 0.7));
  const mapL = SET.point(G.map, 0xffc080, 8, 6, [0, 2.6, 1]);
  const ar = SET.armillary(1.4);
  ar.position.set(-1.9, 0.9, -0.6);
  G.map.add(ar);
  const pts = (arr) => arr.map((p) => V(...p));
  const pL = pts([[0.8, 0, 12], [0.3, 0, 7], [0, 0, 4.2]]), pO = pts([[1.8, 0, 12.6], [1.4, 0, 7.5], [1.0, 0, 4.6]]), pA = pts([[-0.6, 0, 11.4], [-0.6, 0, 6.6], [-0.4, 0, 3.8]]);
  return (lt) => {
    const L = ctx.look;
    const set = lt < c('inside') ? 'ext' : lt < c('painting') ? 'hall' : lt < c('alarm', 1.4) ? 'gallery' : 'map';
    G.show(set);
    if (set === 'ext') {
      setFog(ctx, 0xcfe0f0, 50, 260);
      L.bloom = 0.45; L.threshold = 0.9; L.exposure = 1.05;
      const w = A.walkAlong(leo, lt, 0, c('door', 2.4), pL), wo = A.walkAlong(oli, lt, 0, c('door', 2.6), pO), wa = A.walkAlong(alr, lt, 0, c('door', 2.0), pA);
      if (lt > c('door', 2.4)) leo.root.rotation.y = PI;
      if (lt > c('door', 2.0)) alr.root.rotation.y = PI;
      leo.update(lt, { walk: w.walk, head: [0, -0.4], surprise: 0.5 });
      oli.update(lt, { walk: wo.walk, head: [0, -0.4] });
      alr.update(lt, { walk: wa.walk, armR: lt > c('door', 1.6) ? POSE.staffFwd : undefined, staffGlow: 1.2 });
      pip.root.position.set(leo.root.position.x + 0.5, 1.5 + Math.sin(lt * 3) * 0.1, leo.root.position.z + 0.3);
      pip.root.rotation.y = PI;
      pip.update(lt, { fly: 1, look: [0, -0.3] });
      const ok = ease.inOut(seg(lt, c('door', 1.8), c('door', 3.4)));
      EXT.doorHinge.rotation.y = -ok * 1.7;
      doorGlow.material.opacity = ok;
      doorLight.intensity = ok * 6;
      ctx.shots(lt, [
        [0, { p: [3.4, 0.6, 15], p2: [2.6, 0.7, 12.6], t: [0, 14, 0], t2: [0, 10, 0], fov: 46 }],
        [c('door', 1.2), { p: [2.0, 1.5, 9.0], p2: [1.4, 1.45, 7.6], t: [0, 1.4, 3.2], fov: 40 }],
      ]);
      return;
    }
    if (set === 'hall') {
      setFog(ctx, 0x1a120c, 10, 40);
      L.bloom = 0.8; L.threshold = 0.7; L.tint = [1.05, 1.0, 0.9];
      HALL.lamps.forEach((lp, i) => { lp.position.y = 4 + (i % 3) * 2.2 + Math.sin(lt * 0.8 + i) * 0.25; });
      flyers.forEach((b, i) => {
        const a = lt * (0.35 + (i % 3) * 0.1) + i * 0.7;
        const r = 3.2 + (i % 4) * 0.8;
        b.position.set(Math.cos(a) * r, 2.6 + (i % 5) * 1.6 + Math.sin(lt * 1.5 + i) * 0.3, Math.sin(a) * r);
        b.rotation.set(0, -a, 0.2);
        const flap = Math.sin(lt * 9 + i) * 0.7;
        b.userData.L.rotation.z = flap;
        b.userData.R.rotation.z = -flap;
      });
      const snore = 0.5 + 0.5 * Math.sin(lt * 2.2);
      cover.scale.y = 1 + snore * 0.35;
      bigBook.rotation.z = snore * 0.03;
      zz.set(lt);
      leoH.update(lt, { head: [Math.sin(lt * 0.5) * 0.5, -0.45], surprise: 0.8, smile: 0.3 });
      oliH.update(lt, { head: [-0.3, -0.3], surprise: 0.9 });
      alrH.update(lt, { smile: 0.6, staffGlow: 1 });
      pipH.update(lt, { fly: 1, look: [0.4, -0.2] });
      pipH.root.position.y = 1.1 + Math.sin(lt * 3) * 0.08;
      ctx.shots(lt, [
        [c('inside'), { p: [0.6, 1.4, 5.4], p2: [0.2, 4.6, 4.2], t: [0, 3.5, 0], t2: [0, 7, -2], fov: 50, e: ease.sine, dur: 3 }],
        [c('inside', 3.2), { p: [3.5, 1.55, -1.3], p2: [3.2, 1.5, -1.7], t: [2.4, 1.15, -2.4], fov: 34 }],
      ]);
      return;
    }
    if (set === 'gallery') {
      setFog(ctx, 0x140c08, 8, 30);
      L.bloom = 0.6; L.threshold = 0.88; L.tint = [1.05, 0.98, 0.92];
      paintGlow.material.opacity = 0.15 + 0.1 * Math.sin(lt * 2.4);
      const facing = lt > c('chosen', -0.5);
      leoG.root.rotation.y = facing ? A.faceYaw(leoG.root.position, alrG.root.position) : -PI / 2;
      alrG.root.rotation.y = facing ? A.faceYaw(alrG.root.position, leoG.root.position) : -PI * 0.65;
      const hand = lt > c('step', 1) && lt < c('alarm');
      leoG.update(lt, speak(ctx, 'LEO', lt, { head: [0, 0.05], brow: lt > c('how') && lt < c('step') ? -0.6 : 0, ruby: lt > c('chosen', 4) ? 0.7 : 0.3, armR: lt > c('chosen', 4) && lt < c('step') ? [-0.8, 0.2, 0] : undefined, elbowR: lt > c('chosen', 4) && lt < c('step') ? 0.9 : undefined }));
      alrG.update(lt, speak(ctx, 'ALARIC', lt, { armL: hand ? [-1.1, -0.5, 0.2] : undefined, smile: lt > c('step') ? 0.5 : 0.2, staffGlow: 0.9 }));
      ruby.set(lt, lt > c('chosen', 4) ? 0.7 : 0.3);
      ctx.shots(lt, [
        [c('painting'), { p: [1.6, 2.0, 1.8], p2: [1.2, 2.1, 0.8], t: [-2.4, 2.1, -1.5], fov: 40 }],
        [c('painting', 2.6), { p: [-0.6, 2.25, -1.5], p2: [-1.2, 2.25, -1.5], t: [-2.45, 2.25, -1.5], fov: 40, e: ease.out }],
        [c('chosen'), () => frameMove(alrG, { side: 0.35, dist: 1.5, fov: 30 }, { dist: 1.25 })],
        [c('chosen', 4.0), () => frame(leoG, { side: -0.4, dist: 1.2, fov: 30 })],
        [c('how'), () => frameMove(leoG, { side: 0.3, dist: 1.05, fov: 30 }, { dist: 0.9 })],
        [c('step'), { p: [1.6, 1.5, -2.6], p2: [1.4, 1.5, -2.2], t: [-0.1, 1.45, -0.9], fov: 36 }],
      ]);
      return;
    }
    // the map and the stain
    setFog(ctx, 0x140c08, 8, 30);
    L.bloom = 0.7; L.threshold = 0.75; L.tint = [1.05, 0.98, 0.9];
    const sk = smooth(lt, c('alarm', 1.6), c('alarm', 5.0));
    stain.scale.setScalar(0.05 + sk * 0.75);
    stain.set(sk);
    ar.userData.rings.forEach((r, i) => (r.rotation.y = lt * (0.6 + i * 0.4)));
    ctx.shake = bump(lt, c('alarm', 1.4), c('alarm', 3)) * 0.25;
    ctx.shots(lt, [[c('alarm', 1.4), { p: [0.3, 2.6, 1.6], p2: [0.6, 2.0, 0.6], t: [0.4, 0.9, -0.1], t2: [0.8, 0.9, -0.25], fov: 40 }]]);
  };
}

// ======================================================================= chapter 9: the prophecy of the ruby
const PROPHECY = [
  'When the sleeping light shall wake once more,', 'and ancient power rise from days of yore,', 'the darkness shall return to claim the flame,', "and seek the ruby's heart without shame.",
  'A guardian young shall stand before the night,', 'with trembling hands, yet courage burning bright.', 'The fate of Eldoria shall rest upon the choice', 'of one who must find strength within his voice.',
];
function ch9(ctx) {
  const c = ctx.cue;
  const { scene } = ctx;
  fog(ctx, 0x0a0a14, 6, 30);
  ctx.base = { bloom: 0.85, threshold: 0.6 };
  const CH = SET.chamber(scene, { r: 4.8, h: 5, pillars: 0, stone: '#7a7068', mortar: '#3e3830', dome: true, shelves: false, floorRing: true, ringColor: '#d8b060', platform: false, opening: false, seed: 13 });
  scene.add(new THREE.HemisphereLight(0x8090c0, 0x201810, 0.55));
  // the great round window with the night sky
  const nightTex = canvasTex(512, 512, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, '#24306a'); gr.addColorStop(1, '#0a0e26');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
    const R = rng(4);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + R() * 0.7})`; g.beginPath(); g.arc(R() * w, R() * w, R() * 1.6, 0, TAU); g.fill(); }
    g.fillStyle = '#e8eeff'; g.beginPath(); g.arc(w * 0.7, w * 0.3, 26, 0, TAU); g.fill();
  });
  const win = new THREE.Mesh(new THREE.CircleGeometry(1.9, 48), new THREE.MeshBasicMaterial({ map: nightTex, color: 0xaab4ff }));
  win.position.set(0, 2.7, -4.75);
  scene.add(win);
  const winFrame = new THREE.Mesh(new THREE.TorusGeometry(1.92, 0.08, 8, 48), SET.std(0x4a3a2a));
  winFrame.position.copy(win.position);
  scene.add(winFrame);
  for (const r of [0, PI / 2]) { const bar = SET.box(3.8, 0.06, 0.06, SET.std(0x4a3a2a), 0, 2.7, -4.72, scene); bar.rotation.z = r; }
  SET.point(scene, 0x9ab0ff, 5, 9, [0, 2.6, -3.6]);
  SET.point(scene, 0xffc890, 6, 9, [2.6, 3.2, 2.4]);
  // the glass case and the parchment
  const ped = SET.cyl(0.4, 0.5, 0.95, SET.std(0x5a5048), 0, 0.47, 0, scene, 12);
  const parchTex = canvasTex(768, 1024, (g, w, h) => {
    parchmentBg(g, w, h, 21);
    g.fillStyle = '#4a2a12'; g.textAlign = 'center';
    g.font = '46px Cinzel, serif'; g.fillText('The Prophecy', w / 2, 110);
    g.font = 'italic 31px "EB Garamond", serif';
    PROPHECY.forEach((ln, i) => g.fillText(ln, w / 2, 220 + i * 74 + (i > 3 ? 40 : 0)));
  });
  const goldTex = canvasTex(768, 1024, (g, w) => {
    g.shadowColor = '#ffcf6e'; g.shadowBlur = 16; g.fillStyle = '#ffe2a0'; g.textAlign = 'center';
    g.font = 'italic 31px "EB Garamond", serif';
    PROPHECY.forEach((ln, i) => g.fillText(ln, w / 2, 220 + i * 74 + (i > 3 ? 40 : 0)));
  });
  const parch = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.8), SET.std(0xffffff, { map: parchTex }));
  parch.rotation.x = -PI / 2 + 0.35;
  parch.position.set(0, 1.02, 0);
  scene.add(parch);
  const gold = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.8), new THREE.MeshBasicMaterial({ map: goldTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
  gold.rotation.copy(parch.rotation);
  gold.position.set(0, 1.024, 0.005);
  scene.add(gold);
  const glass = SET.box(0.8, 0.5, 1.0, new THREE.MeshStandardMaterial({ color: 0xdfefff, transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.2, depthWrite: false }), 0, 1.2, 0, scene);
  glass.castShadow = false;
  const leo = A.leo(), alr = A.alaric({ eldoria: true });
  scene.add(leo.root, alr.root);
  place(alr, -0.9, 0, 0.9, A.faceYaw(V(-0.9, 0, 0.9), V(0, 0, 0)));
  const ruby = leo.holdRuby(1, 0.06);
  const motes = F.particles({ count: 160, mode: 'float', center: [0, 2, 0], box: [8, 4, 8], color: 0xffe8b0, size: 0.03, swirl: 0.3, seed: 6 });
  scene.add(motes);
  const pL = [V(1.2, 0, 1.4), V(0.4, 0, -2.8), V(0.2, 0, -3.6)];
  return (lt) => {
    const L = ctx.look;
    motes.set(lt);
    CH.ring.set(0.3 + smooth(lt, c('p1'), c('p1', 3)) * 0.4);
    // golden words light up as they are read
    gold.material.opacity = smooth(lt, c('p1'), c('p1', 2)) * (0.6 + 0.4 * Math.sin(lt * 2));
    const atWindow = lt > c('p2', 0.5);
    let w = { walk: null };
    if (atWindow) w = A.walkAlong(leo, lt, c('p2', 0.5), c('p2', 4.0), pL);
    else place(leo, 1.2, 0, 1.4, A.faceYaw(V(1.2, 0, 1.4), V(0, 0, 0)));
    if (lt > c('p2', 4.0)) leo.root.rotation.y = lt > c('me', -0.4) ? A.faceYaw(leo.root.position, alr.root.position) : PI;
    const glowK = smooth(lt, c('p2', 6), c('p2', 9)) * 1.5;
    leo.update(lt, speak(ctx, 'LEO', lt, { walk: w.walk, armR: glowK > 0.1 && lt < c('me') ? [-1.2, 0.2, -0.1] : undefined, elbowR: glowK > 0.1 && lt < c('me') ? 0.5 : undefined, ruby: 0.5 + glowK, head: lt > c('p2', 4) && lt < c('me') ? [0, -0.15] : [0, 0.1] }));
    ruby.set(lt, 0.5 + glowK);
    if (lt > c('p2')) alr.root.rotation.y = A.faceYaw(alr.root.position, leo.root.position);
    alr.update(lt, speak(ctx, 'ALARIC', lt, { head: lt < c('p2') ? [0, 0.4] : [0, 0], staffGlow: 1, armL: lt > c('choose') ? [-0.8, 0.3, 0.2] : undefined }));
    ctx.shots(lt, [
      [0, { p: [0.4, 2.8, 4.2], p2: [0.3, 2.4, 3.4], t: [0, 1.2, 0], fov: 44 }],
      [c('parchment'), { p: [0.15, 1.9, 1.6], p2: [0.05, 1.55, 0.75], t: [0, 1.05, 0], fov: 36 }],
      [c('p1'), () => frameMove(alr, { side: 0.3, dist: 1.4, fov: 30, look: [0, -0.1, 0] }, { dist: 1.2 })],
      [c('p1', 3.6), { p: [0.05, 1.6, 0.55], p2: [0.0, 1.5, 0.42], t: [0, 1.05, -0.02], fov: 34 }],
      [c('p1', 7.6), () => frame(leo, { side: 0.4, dist: 1.2, fov: 30 })],
      [c('p2'), { p: [0.6, 1.6, 2.4], p2: [0.4, 1.55, 1.4], t: [0.2, 1.8, -4.4], fov: 40 }],
      [c('p2', 5.2), { p: [1.3, 1.1, -1.6], p2: [1.1, 1.15, -2.1], t: [0.2, 1.3, -3.6], fov: 38 }],
      [c('p2', 9.4), { p: [-0.4, 1.4, 1.6], p2: [-0.2, 1.6, 0.8], t: [0.2, 1.9, -4.6], fov: 40 }],
      [c('me'), () => frame(leo, { side: 0.35, dist: 1.1, fov: 30 })],
      [c('choose'), () => frameMove(alr, { side: -0.35, dist: 1.4, fov: 30 }, { dist: 1.2 })],
    ]);
  };
}

// ======================================================================= chapter 10: the first lesson
function ch10(ctx) {
  const c = ctx.cue;
  const G = sets(ctx, ['court', 'lair']);
  fog(ctx, 0xcfd8e8, 30, 200);
  // the courtyard behind the tower
  skyDome(G.court, SKIES.day);
  const CL = SET.lights(G.court, { hemi: [0xcfe0ff, 0x6a6050, 1.1], sun: { color: 0xfff0d0, i: 2.4, pos: [12, 22, 14], target: [0, 0, 0], shadow: true, area: 12 } });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(40, 48), SET.std(0xffffff, { map: courtTex() }));
  ground.rotation.x = -PI / 2;
  ground.receiveShadow = true;
  G.court.add(ground);
  const wm = SET.std(0xffffff, { map: (stoneWall()) });
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * TAU;
    const seg2 = SET.box(3.3, 3.2, 0.7, wm, Math.cos(a) * 10, 1.6, Math.sin(a) * 10, G.court);
    seg2.rotation.y = -a + PI / 2;
  }
  const tw = SET.towerMesh({ r: 3.2, h: 22, wall: 0x9a9282, roof: 0x2a3a5a, seed: 41, windows: 9 });
  tw.position.set(0, 0, 13.5);
  G.court.add(tw);
  const target = SET.rock(0.9, 5, 0x1a181c);
  target.position.set(0, 1.5, -8.2);
  G.court.add(target);
  SET.cyl(0.6, 0.8, 0.8, SET.std(0x6a6258), 0, 0.4, -8.2, G.court, 8);
  const tGlow = F.glow(0xff3048, 2.5, 0);
  tGlow.position.set(0, 1.5, -7.6);
  G.court.add(tGlow);
  const leo = A.leo(), alr = A.alaric({ eldoria: true }), oli = A.oliver(), pip = new A.Pip();
  G.court.add(leo.root, alr.root, oli.root, pip.root);
  place(leo, 0, 0, 0, PI);
  place(alr, -1.6, 0, 0.8, A.faceYaw(V(-1.6, 0, 0.8), V(0, 0, 0)));
  place(oli, 3.6, 0, 3.4, A.faceYaw(V(3.6, 0, 3.4), V(0, 0, 0)));
  place(pip, 4.2, 0, 3.0, A.faceYaw(V(4.2, 0, 3.0), V(0, 0, 0)));
  const ruby = leo.holdRuby(1, 0.07, { lightPower: 3 });
  const sparks = F.particles({ count: 400, mode: 'burst', center: [0, 1.4, -0.5], shape: 'sphere', radius: 0.1, color: 0xff5040, color2: 0xffd070, size: 0.12, spread: 9, grav: -0.6, seed: 3 });
  G.court.add(sparks);
  const fw = [];
  for (let i = 0; i < 3; i++) {
    const p = F.particles({ count: 160, mode: 'burst', center: [-6 + i * 6, 6 + i, -7 + (i % 2) * 3], shape: 'sphere', radius: 0.1, color: [0xff4060, 0xffc040, 0xff70d0][i], color2: 0xffffff, size: 0.4, spread: 6, grav: -0.8, seed: 10 + i });
    G.court.add(p);
    fw.push(p);
  }
  const blast = F.particles({ count: 500, mode: 'burst', center: [0, 1.0, -0.6], shape: 'sphere', radius: 0.2, color: 0xff3048, color2: 0xffe0b0, size: 0.2, spread: 12, seed: 7 });
  const blastDust = F.particles({ count: 120, mode: 'burst', center: [0, 0.3, -0.5], shape: 'disc', radius: 0.5, box: [1, 0.2, 1], color: 0x9a8a78, size: 2, spread: 7, additive: false, opacity: 0.6, scale: 300, seed: 8 });
  const ringW = F.decal(canvasTex(256, 256, (g, w) => { g.strokeStyle = '#ff7080'; g.lineWidth = 10; g.shadowColor = '#ff3048'; g.shadowBlur = 20; g.beginPath(); g.arc(w / 2, w / 2, w * 0.42, 0, TAU); g.stroke(); }), 1);
  ringW.position.y = 0.05;
  G.court.add(blast, blastDust, ringW);
  const beam = F.beam(0xff2040, 0.025);
  G.court.add(beam);
  // Malvek's chamber, far away
  const LR = SET.lair(G.lair);
  const mal = A.malvek();
  place(mal, 0, 0, 1.4, PI);
  G.lair.add(mal.root);
  SET.point(G.lair, 0x9a60ff, 5, 9, [1.8, 2.6, 2.8]);
  SET.point(G.lair, 0xff6a80, 2, 6, [-1.5, 1.8, 3.2]);
  G.lair.add(new THREE.HemisphereLight(0x6a5a8a, 0x100810, 0.5));
  const burstT = c('burst', 0.5), fwT = [c('burst', 1.2), c('burst', 1.9), c('burst', 2.6)], blastT = c('unstable', 0.5), beamT = c('beam', 2.0);
  return (lt) => {
    const L = ctx.look;
    const inLair = lt > c('stranger');
    G.show(inLair ? 'lair' : 'court');
    if (inLair) {
      setFog(ctx, 0x050307, 6, 26);
      L.bloom = 0.8; L.threshold = 0.65; L.tint = [1.0, 0.92, 1.02]; L.sat = 0.9; L.exposure = 1.25;
      const sk = smooth(lt, c('stranger', 2.2), c('stranger', 3.4));
      LR.signal.set(lt, sk * (0.6 + 0.25 * Math.sin(lt * 6)));
      LR.signal.visible = sk > 0.01;
      LR.rings.forEach((r, i) => (r.rotation.z = lt * (0.2 + i * 0.15)));
      LR.braziers.forEach((b) => b.set(lt));
      LR.mist.set(lt);
      mal.update(lt, speak(ctx, 'MALVEK', lt, { head: [0, lt < c('search') ? 0.5 : 0.1], armR: lt > c('search', 2) ? [-0.8, 0.2, -0.3] : undefined, brow: 0.7, smile: sk * 0.3 }));
      ctx.shots(lt, [
        [c('stranger'), { p: [3.6, 2.4, 4.4], p2: [2.6, 2.0, 3.4], t: [0, 1.2, 0.4], fov: 40 }],
        [c('stranger', 2.0), { p: [0.6, 1.6, -0.9], p2: [0.45, 1.5, -0.7], t: [0.15, 1.1, -0.1], fov: 34 }],
        [c('search'), () => frameMove(mal, { side: 0.35, dist: 1.4, up: -0.2, fov: 28, look: [0, 0.05, 0] }, { dist: 1.15 })],
      ]);
      return;
    }
    setFog(ctx, 0xcfd8e8, 30, 200);
    L.bloom = 0.6; L.threshold = 0.85;
    const holding = lt > c('gather', 1.0);
    const fall = bump(lt, blastT, blastT + 2.6) * 0.35;
    const did = lt > c('did', -0.2);
    leo.update(lt, speak(ctx, 'LEO', lt, { armR: did ? POSE.raiseR : holding ? POSE.holdOutR : undefined, armL: did ? POSE.raiseL : undefined, elbowR: holding ? 0.15 : undefined, lean: -fall, brow: lt > c('burst') && lt < c('fear', 3) ? -0.5 : 0, smile: did ? 1 : 0, surprise: lt > c('beam', 2) && lt < c('did') ? 0.6 : 0, eyesClosed: lt > c('fear', 2.6) && lt < c('beam', 0.6) ? 1 : 0 }));
    alr.update(lt, speak(ctx, 'ALARIC', lt, { armL: lt > c('gather') && lt < c('gather', 4) ? [-0.9, 0.4, 0.3] : lt > c('fear') && lt < c('beam') ? [-0.8, 0.6, 0.2] : undefined, staffGlow: 0.9, smile: did ? 0.8 : 0.2, brow: lt > c('unstable') && lt < c('fear') ? -0.5 : 0 }));
    oli.update(lt, { surprise: lt > c('burst') ? 0.8 : 0, crouch: bump(lt, blastT, blastT + 3) * 0.6, smile: did ? 0.8 : 0 });
    pip.update(lt, { surprise: lt > c('burst') ? 1 : 0, ears: bump(lt, blastT, blastT + 3), hop: did });
    const rk = 0.6 + (holding ? 0.4 : 0) + bump(lt, burstT - 0.3, burstT + 0.8) * 2 + bump(lt, blastT - 0.3, blastT + 1.2) * 3 + bump(lt, beamT - 0.5, beamT + 2.5) * 1.2;
    ruby.set(lt, rk);
    sparks.set(lt, { burst: burstT });
    fw.forEach((p, i) => p.set(lt, { burst: fwT[i] }));
    blast.set(lt, { burst: blastT });
    blastDust.set(lt, { burst: blastT });
    const rk2 = lt - blastT;
    ringW.scale.setScalar(rk2 > 0 ? 1 + rk2 * 14 : 0.01);
    ringW.set(rk2 > 0 ? Math.exp(-rk2 * 1.5) : 0);
    L.flash = flashAt(lt, [blastT], 3) * 0.8;
    L.flashColor = [1, 0.75, 0.75];
    if (rk2 > 0 && rk2 < 2) ctx.shake = (1 - rk2 / 2) * 1.6;
    const rp = ruby.getWorldPosition(V());
    const bk = smooth(lt, beamT, beamT + 0.3) * (1 - smooth(lt, beamT + 2.0, beamT + 2.5));
    beam.set(rp, V(0, 1.5, -7.5), bk, lt);
    tGlow.material.opacity = smooth(lt, beamT + 0.2, beamT + 0.6) * (0.6 + 0.2 * Math.sin(lt * 5));
    target.material.emissive.set(0x901020);
    target.material.emissiveIntensity = tGlow.material.opacity * 0.4;
    ctx.shots(lt, [
      [0, { p: [7, 5, 8], p2: [6, 4, 6], t: [0, 1, -2], fov: 44 }],
      [c('court'), { p: [5.4, 2.2, 4.6], p2: [4.4, 1.9, 3.8], t: [-0.6, 1.1, -0.4], fov: 42 }],
      [c('gather'), () => frameMove(alr, { side: 0.3, dist: 1.5, fov: 30 }, { dist: 1.25 })],
      [c('gather', 3.0), () => frame(leo, { side: -0.4, dist: 1.4, fov: 32, look: [0, -0.1, 0] })],
      [c('burst'), { p: [2.6, 0.7, 4.6], p2: [2.2, 0.8, 4.2], t: [-1.0, 4.4, -5], fov: 50 }],
      [c('unstable'), { p: [5.4, 2.4, 5.0], p2: [6.2, 2.7, 5.8], t: [0, 1, -0.5], fov: 44 }],
      [c('fear'), () => frameMove(alr, { side: -0.3, dist: 1.3, fov: 30 }, { dist: 1.1 })],
      [c('fear', 2.6), () => frame(leo, { side: 0.35, dist: 1.0, fov: 30 })],
      [c('beam'), { p: [2.8, 1.5, 2.6], p2: [2.4, 1.4, 1.8], t: [0, 1.3, -4], fov: 44 }],
      [c('beam', 2.6), { p: [1.2, 1.6, -5.4], p2: [1.0, 1.55, -5.8], t: [0, 1.5, -8.2], fov: 38 }],
      [c('did'), () => frameMove(leo, { side: 0.4, dist: 1.6, fov: 32 }, { dist: 1.3 })],
    ]);
  };
}
// small texture helpers for the courtyard
function courtTex() { return canvasTex(256, 256, (g, w) => { g.fillStyle = '#8a8478'; g.fillRect(0, 0, w, w); const R = rng(3); for (let i = 0; i < 2600; i++) { g.fillStyle = R() < 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.08)'; g.fillRect(R() * w, R() * w, 2 + R() * 4, 2 + R() * 4); } g.strokeStyle = 'rgba(40,36,30,0.5)'; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, w); g.stroke(); g.beginPath(); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); } }, { repeat: [16, 16] }); }
function stoneWall() { return canvasTex(256, 256, (g, w) => { g.fillStyle = '#5a5248'; g.fillRect(0, 0, w, w); const R = rng(7); for (let r = 0; r < 8; r++) for (let k = -1; k < 5; k++) { const sh = 0.8 + R() * 0.3; g.fillStyle = `rgb(${Math.round(150 * sh)},${Math.round(140 * sh)},${Math.round(126 * sh)})`; g.fillRect(k * 64 + (r % 2) * 32 + 2, r * 32 + 2, 60, 28); } }, { repeat: [1, 1] }); }

// ======================================================================= chapter 11: the forbidden forest
function ch11(ctx) {
  const c = ctx.cue;
  const G = sets(ctx, ['forest', 'deep']);
  fog(ctx, 0x2a3a30, 8, 60);
  // the path through the Enchanted Forest
  skyDome(G.forest, { top: 0x5a8ab0, horizon: 0xbfd8c0, bottom: 0x2a3a2a });
  const FL = SET.lights(G.forest, { hemi: [0xbfe0c8, 0x2a3a20, 0.95], sun: { color: 0xfff0c0, i: 1.8, pos: [10, 30, 12], target: [0, 0, 0], shadow: true, area: 12 } });
  const FO = SET.forest(G.forest, { radius: 36, density: 70, seed: 5, clear: 6.5 });
  for (let i = 0; i < 4; i++) G.forest.add(F.lightShaft({ from: [-6 + i * 4, 14, -4 + i * 2], to: [-4 + i * 4, 0, i * 2], r0: 0.6, r1: 1.6, color: 0xfff4c0, opacity: 0.1 }));
  const stone = new THREE.Group();
  stone.position.set(0, 0, -2);
  const sm = SET.std(0x8a867a, { flat: true });
  SET.box(0.9, 1.7, 0.4, sm, 0, 0.85, 0, stone);
  for (let i = 0; i < 2; i++) {
    const d = F.decal(symbolTex(i === 0 ? 1 : 5, '#d8e8ff', { glow: 10 }), 0.38, { flat: false });
    d.position.set(-0.2 + i * 0.4, 1.15 - i * 0.35, 0.21);
    stone.add(d);
  }
  G.forest.add(stone);
  const vines = [];
  const vm = SET.std(0x2f5a2a, { flat: true });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU, r = 2.2 + hash(i) * 2.5;
    const pts = [V(0, 0, 0), V(Math.sin(i) * 0.3, 1.2, Math.cos(i) * 0.3), V(Math.sin(i * 2) * 0.4, 2.4, Math.cos(i * 3) * 0.4), V(0, 3.4, 0)];
    const v = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.08, 6), vm);
    v.position.set(Math.cos(a) * r, 0, Math.sin(a) * r - 2);
    G.forest.add(v);
    vines.push(v);
  }
  const crack = new THREE.Mesh(new THREE.PlaneGeometry(1, 12), new THREE.MeshBasicMaterial({ color: 0x000000 }));
  crack.rotation.x = -PI / 2;
  crack.rotation.z = 0.4;
  crack.position.set(0.6, 0.06, 0.6);
  G.forest.add(crack);
  const leo = A.leo(), oli = A.oliver(), emma = A.emma(), pip = new A.Pip();
  G.forest.add(leo.root, oli.root, emma.root, pip.root);
  const ruby = leo.holdRuby(1, 0.07);
  // the deep forest: symbols in the bark, the pool and the pillar
  skyDome(G.deep, { top: 0x101828, horizon: 0x2a3a40, bottom: 0x0a0e10 });
  G.deep.add(new THREE.HemisphereLight(0x5a7aa0, 0x101810, 0.55));
  const DF = SET.forest(G.deep, { radius: 30, density: 60, seed: 9, clear: 5, night: true });
  const trailTrees = [];
  for (let i = 0; i < 5; i++) {
    const t = SET.tree('giant', 80 + i, 0.6);
    const z = 8 - i * 4.2, x = (i % 2 ? 1.6 : -1.6);
    t.position.set(x, 0, z);
    G.deep.add(t);
    const d = F.decal(symbolTex(i % 6, '#ff6a6a', { glow: 16 }), 0.45, { flat: false });
    d.position.set(x + (x > 0 ? -0.5 : 0.5), 1.4, z);
    d.rotation.y = x > 0 ? -PI / 2 : PI / 2;
    G.deep.add(d);
    trailTrees.push(d);
  }
  const pool = new THREE.Mesh(new THREE.CircleGeometry(2.6, 48), new THREE.MeshStandardMaterial({ color: 0x0a1a2a, roughness: 0.05, metalness: 0.9, emissive: 0x0a2a4a, emissiveIntensity: 0.6 }));
  pool.rotation.x = -PI / 2;
  pool.position.set(0, 0.03, -14);
  G.deep.add(pool);
  const pillar = SET.pillarStone(1.5, true);
  pillar.position.set(0, 0, -17);
  G.deep.add(pillar);
  const leaf = SET.silverLeaf(0.3);
  leaf.position.set(0, 1.75, -17);
  G.deep.add(leaf);
  const poolGlow = F.particles({ count: 120, mode: 'float', center: [0, 0.4, -14], box: [5, 0.6, 5], color: 0x9ad8ff, size: 0.06, swirl: 0.4, seed: 4 });
  G.deep.add(poolGlow);
  SET.point(G.deep, 0x9ad0ff, 3, 10, [0, 3, -13]);
  const leo2 = A.leo();
  G.deep.add(leo2.root);
  const ruby2 = leo2.holdRuby(1, 0.07, { lightPower: 2.2, lightDist: 7 });
  const pts = (a) => a.map((p) => V(...p));
  const pL = pts([[0.6, 0, 12], [0.4, 0, 5], [0.5, 0, 0.6]]), pO = pts([[1.6, 0, 13], [1.4, 0, 6], [1.6, 0, 1.4]]), pE = pts([[-0.6, 0, 12.4], [-0.8, 0, 5.5], [-0.8, 0, 0.0]]);
  const pDeep = pts([[0, 0, 12], [0.6, 0, 4], [-0.6, 0, -4], [0, 0, -10.2]]);
  return (lt) => {
    const L = ctx.look;
    const deep = lt > c('trail');
    G.show(deep ? 'deep' : 'forest');
    if (deep) {
      setFog(ctx, 0x0a1218, 6, 40);
      L.bloom = 0.65; L.threshold = 0.72; L.tint = [0.92, 1.0, 1.08];
      DF.flowers.set(lt); DF.motes.set(lt); poolGlow.set(lt);
      const w = A.walkAlong(leo2, lt, c('trail'), c('leaf', 1.2), pDeep);
      if (lt > c('leaf', 1.2)) leo2.root.rotation.y = lt > c('help', 0.2) ? PI * 0.3 : PI;
      const lit = lt < c('leaf', 1);
      leo2.update(lt, speak(ctx, 'LEO', lt, { walk: w.walk, armR: lit ? [-1.9, 0.1, -0.1] : [-0.7, 0, -0.1], elbowR: 0.2, head: lt > c('help') ? [0.6, 0] : [0, 0.05], surprise: lt > c('help') ? 0.9 : 0.3, ruby: lit ? 1.1 : 0.6 }));
      const lp = leo2.root.position;
      trailTrees.forEach((d, i) => d.set(smooth(-Math.abs(lp.z - d.position.z) + 6, 0, 3)));
      const lk = smooth(lt, c('leaf', 1.5), c('leaf', 3));
      pillar.userData.leafMark.set(0.5 + lk * 0.5);
      leaf.userData.glow.material.opacity = 0.4 + lk * 0.5;
      leaf.rotation.y = lt * 0.6;
      leaf.position.y = 1.75 + Math.sin(lt * 1.4) * 0.03;
      ctx.shots(lt, [
        [c('trail'), () => ({ p: [lp.x + 1.4, 1.5, lp.z - 2.8], t: [lp.x, 1.3, lp.z + 0.5], fov: 40 })],
        [c('trail', 2.8), () => ({ p: [lp.x - 1.6, 1.6, lp.z + 2.2], t: [lp.x + 0.5, 1.4, lp.z - 3], fov: 40 })],
        [c('leaf'), { p: [0.7, 1.7, -8.4], p2: [0.6, 1.65, -9.0], t: [0, 1.1, -16.5], fov: 40 }],
        [c('leaf', 2.4), { p: [0.4, 1.8, -15.6], p2: [0.3, 1.78, -16.0], t: [0, 1.6, -17], fov: 34 }],
        [c('help'), () => frame(leo2, { side: 0.45, dist: 1.2, fov: 30 })],
      ]);
      return;
    }
    setFog(ctx, 0x6a8a70, 10, 70);
    L.bloom = 0.6; L.threshold = 0.85; L.tint = [0.98, 1.04, 0.98];
    FO.flowers.set(lt); FO.motes.set(lt);
    const w = A.walkAlong(leo, lt, 0, c('stone', -0.4), pL), wo = A.walkAlong(oli, lt, 0, c('stone', -0.2), pO), we = A.walkAlong(emma, lt, 0, c('stone', -0.8), pE);
    const sh = smooth(lt, c('shift'), c('shift', 6));
    if (lt > c('stone', -0.8)) emma.root.rotation.y = A.faceYaw(emma.root.position, V(0, 0, -2));
    if (lt > c('stone', -0.4)) leo.root.rotation.y = A.faceYaw(leo.root.position, V(0, 0, -2));
    if (lt > c('stone', -0.2)) oli.root.rotation.y = A.faceYaw(oli.root.position, V(0, 0, -2));
    // the ground opens and Leo slides away
    const slide = ease.in(seg(lt, c('shift', 4.6), c('shift', 7.4)));
    if (slide > 0) { leo.root.position.x = 0.5 + slide * 3; leo.root.position.y = -slide * 2.5; }
    leo.update(lt, speak(ctx, 'LEO', lt, { walk: w.walk, surprise: sh, armR: sh > 0.5 ? [-2.2, 0, -0.6] : undefined, armL: sh > 0.5 ? [-2.2, 0, 0.6] : undefined, ruby: 0.6 }));
    oli.update(lt, speak(ctx, 'OLIVER', lt, { walk: wo.walk, surprise: sh, armR: sh > 0.6 ? POSE.reachR : undefined }));
    emma.update(lt, speak(ctx, 'EMMA', lt, { walk: we.walk, armR: lt > c('stone', -0.2) && lt < c('shift') ? POSE.pointR : undefined, surprise: sh * 0.8, smile: lt < c('shift') ? 0.3 : 0 }));
    pip.root.position.set(oli.root.position.x + 0.5, 1.6 + Math.sin(lt * 3) * 0.1, oli.root.position.z + 0.2);
    pip.root.rotation.y = PI;
    pip.update(lt, { fly: 1, surprise: sh, ears: sh });
    vines.forEach((v, i) => { const k = smooth(lt, c('shift', 1 + i * 0.12), c('shift', 2.6 + i * 0.12)); v.scale.set(1, Math.max(0.001, k), 1); v.visible = k > 0.01; });
    FO.trees.forEach((t, i) => { t.rotation.y = sh * (hash(i) - 0.5) * 0.8; t.position.x += 0; });
    G.forest.rotation.y = 0;
    crack.scale.set(Math.max(0.001, smooth(lt, c('shift', 3.6), c('shift', 5.4)) * 1.6), 1, 1);
    crack.visible = lt > c('shift', 3.6);
    if (lt > c('shift', 1) && lt < c('shift', 7)) ctx.shake = 0.4;
    ctx.shots(lt, [
      [0, { p: [2.4, 3.0, 18], p2: [2.0, 2.4, 15.5], t: [0, 1.5, 6], fov: 44 }],
      [c('forest', 2.6), () => { const p = leo.root.position; return { p: [p.x + 0.6, 1.4, p.z - 3.4], t: [p.x, 1.2, p.z + 0.5], fov: 42 }; }],
      [c('forest', 6.2), () => frameMove(emma, { side: 0.4, dist: 1.5, fov: 30 }, { dist: 1.2 })],
      [c('stone'), { p: [-0.9, 1.3, -0.3], p2: [-0.7, 1.25, -0.6], t: [0, 1.0, -2], fov: 38 }],
      [c('shift'), { p: [-3.2, 3.2, 4.2], p2: [-3.6, 3.6, 4.8], t: [0.4, 0.8, -0.6], fov: 48 }],
      [c('shift', 4.2), () => frame(leo, { side: 0.4, dist: 1.4, fov: 34 })],
    ]);
  };
}

// ======================================================================= chapter 12: the creature in the shadows
function ch12(ctx) {
  const c = ctx.cue;
  const { scene } = ctx;
  fog(ctx, 0x0c1418, 6, 45);
  ctx.base = { bloom: 0.9, threshold: 0.55, tint: [0.92, 1.0, 1.08] };
  skyDome(scene, { top: 0x0a1020, horizon: 0x24304a, bottom: 0x05080a, stars: 0.6 });
  scene.add(new THREE.HemisphereLight(0x6a8ab0, 0x101810, 0.7));
  const moonL = new THREE.DirectionalLight(0xa0b8e0, 1.2);
  moonL.position.set(-8, 20, 10);
  scene.add(moonL);
  const FO = SET.forest(scene, { radius: 30, density: 50, seed: 12, clear: 8, night: true });
  // the lightning-split tree
  const split = new THREE.Group();
  split.position.set(0, 0, -6);
  const bm = SET.std(0x2a2220, { flat: true });
  for (const s of [1, -1]) {
    const t = SET.cyl(0.25, 0.5, 4, bm, s * 0.45, 2, 0, split, 7);
    t.rotation.z = -s * 0.25;
  }
  scene.add(split);
  const leo = A.leo(), oli = A.oliver(), emma = A.emma(), pip = new A.Pip(), deer = new A.MoonDeer();
  scene.add(leo.root, oli.root, emma.root, pip.root, deer.root);
  const ruby = leo.holdRuby(1, 0.07, { lightPower: 3 });
  const shield = F.shield({ radius: 1.2, color: 0xff3048 });
  scene.add(shield);
  const syms = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.3;
    const s = F.decal(symbolTex(i, '#d8ecff', { glow: 18 }), 0.5, { flat: false });
    s.position.set(Math.cos(a) * 8.6, 1.5, Math.sin(a) * 8.6 - 1);
    s.lookAt(0, 1.5, -1);
    scene.add(s);
    syms.push(s);
    const t = SET.tree('silver', 200 + i, 1.4);
    t.position.set(Math.cos(a) * 9.1, 0, Math.sin(a) * 9.1 - 1);
    scene.add(t);
  }
  const ring = F.decal(symbolRingTex('#cfe6ff', { size: 1024 }), 1);
  ring.position.set(0, 0.05, -1);
  scene.add(ring);
  const wall = F.lightWall({ radius: 8.2, height: 2.2, color: 0xbfe0ff, open: true });
  wall.position.set(0, 0, -1);
  scene.add(wall);
  const shadowMist = F.mist({ center: [0, 1, -7], box: [8, 2, 4], count: 60, size: 3, opacity: 0.7, seed: 5 });
  scene.add(shadowMist);
  const pDeer = [V(0.4, 0, -7.4), V(0.3, 0, -4.6)], pFlee = [V(0.3, 0, -3.4), V(-3, 0, -8), V(-8, 0, -18)];
  const lungeT = c('shield', 0.6);
  return (lt) => {
    const L = ctx.look;
    FO.flowers.set(lt); FO.motes.set(lt);
    place(leo, 0.2, 0, 0.6, PI);
    place(oli, -2.0, 0, 1.4, A.faceYaw(V(-2.0, 0, 1.4), V(0, 0, -4)));
    place(emma, 1.9, 0, 1.6, A.faceYaw(V(1.9, 0, 1.6), V(0, 0, -4)));
    const pipP = V(1.3, 1.6 + Math.sin(lt * 3) * 0.08, 1.9);
    pip.root.position.copy(pipP);
    pip.root.rotation.y = A.faceYaw(pipP, V(0, 0, -4));
    // the deer
    let dw = { walk: null };
    const fleeing = lt > c('flee', 0.6);
    if (!fleeing) dw = A.walkAlong(deer, lt, c('beast', 1.0), c('beast', 5.0), pDeer, { strideLen: 1.4 });
    else dw = A.walkAlong(deer, lt, c('flee', 0.6), c('flee', 3.6), pFlee, { strideLen: 1.4 });
    if (!fleeing && lt > c('beast', 5.0)) deer.root.rotation.y = 0;
    const lunge = bump(lt, lungeT, lungeT + 0.9);
    const rear = bump(lt, lungeT + 0.5, lungeT + 2.2);
    const corrupt = 1 - smooth(lt, c('eyes'), c('eyes', 2)) * 0.8 + smooth(lt, c('flee'), c('flee', 1)) * 0.5;
    deer.update(lt, { run: dw.walk != null ? dw.walk * (fleeing ? 1 : 0.5) : null, corrupt, lunge, rear, growl: lt > c('easy') && lt < c('circle') ? 0.8 : 0, crouch: lt > c('easy') && lt < lungeT ? 0.6 : 0 });
    if (lunge > 0) deer.root.position.z = -4.6 + lunge * 2.2;
    // Leo's shield
    const sk = smooth(lt, lungeT + 0.25, lungeT + 0.5) * (1 - smooth(lt, c('moondeer'), c('moondeer', 1)));
    shield.position.set(0.2, 1.0, -0.2);
    shield.rotation.set(0, 0, 0);
    shield.set(lt, sk, 0.06 * sk);
    if (lunge > 0.6) ctx.shake = 1.2;
    const guard = lt > c('easy') && lt < c('moondeer', 1);
    leo.update(lt, speak(ctx, 'LEO', lt, { armR: guard ? POSE.holdOutR : lt > c('inthere') ? [-0.9, 0, -0.3] : undefined, armL: lt > c('easy') && lt < lungeT ? [-1.2, -0.2, 0.2] : undefined, elbowR: guard ? 0.15 : undefined, brow: -0.4, surprise: lt > c('eyes') ? 0.7 : 0.3, ruby: 0.7 + sk * 2 }));
    oli.update(lt, speak(ctx, 'OLIVER', lt, { crouch: lt < c('moondeer') ? 0.4 : 0, brow: -0.6, surprise: 0.7 }));
    const waking = lt > c('circle') && lt < c('eyes', 2);
    emma.update(lt, speak(ctx, 'EMMA', lt, { armR: waking ? POSE.raiseR : undefined, armL: waking ? POSE.raiseL : undefined, brow: -0.3 }));
    pip.update(lt, { fly: 1, mouth: ctx.talk('PIP', lt), ears: lt < c('moondeer') ? 0.8 : 0.3, surprise: 0.6 });
    // the circle of silver light
    syms.forEach((s, i) => s.set(smooth(lt, c('circle', 0.4 + i * 0.25), c('circle', 0.9 + i * 0.25))));
    const ck = smooth(lt, c('circle', 1.6), c('circle', 4.2));
    ring.scale.setScalar(0.1 + ck * 17);
    ring.set(ck * (1 - smooth(lt, c('flee', 1), c('flee', 4)) * 0.7));
    wall.set(lt, ck * 0.6 * (1 - smooth(lt, c('flee', 1), c('flee', 4))));
    shadowMist.set(lt, { opacity: 0.7 * (1 - ck * 0.7) + smooth(lt, c('flee'), c('flee', 2)) * 0.4 });
    shadowMist.position.set(deer.root.position.x, 0, deer.root.position.z + 6);
    ruby.set(lt, 0.7 + sk * 2);
    const dh = () => { const h = deer.head.getWorldPosition(V()); return h; };
    ctx.shots(lt, [
      [0, { p: [3.6, 1.2, 4.8], p2: [3.0, 1.3, 4.0], t: [0, 1.5, -5], fov: 44 }],
      [c('beast'), { p: [2.6, 1.1, 1.6], p2: [2.3, 1.15, 1.1], t: [0.3, 1.3, -6], fov: 40 }],
      [c('beast', 4.6), () => { const h = dh(); return { p: [h.x + 1.0, h.y + 0.1, h.z + 1.8], t: [h.x, h.y, h.z], fov: 34 }; }],
      [c('easy'), () => frame(leo, { side: 0.4, dist: 1.3, fov: 30 })],
      [c('shield'), { p: [3.6, 1.4, -1.8], p2: [3.2, 1.3, -1.6], t: [0.2, 1.1, -2.2], fov: 44 }],
      [c('moondeer'), () => { const p = pip.root.position; return { p: [p.x - 0.2, p.y + 0.3, p.z - 1.0], t: [p.x, p.y + 0.3, p.z], fov: 32 }; }],
      [c('circle'), () => frame(emma, { side: 0.4, dist: 1.4, fov: 32, look: [0, 0.1, 0] })],
      [c('circle', 1.6), { p: [0, 4.6, 7.0], p2: [0, 5.6, 8.6], t: [0, 0.6, -1.5], fov: 50 }],
      [c('eyes'), () => { const h = dh(); return { p: [h.x + 0.3, h.y + 0.05, h.z + 0.9], p2: [h.x + 0.25, h.y + 0.05, h.z + 0.7], t: [h.x, h.y, h.z + 0.25], fov: 30 }; }],
      [c('inthere'), () => frame(leo, { side: -0.35, dist: 1.1, fov: 30 })],
      [c('flee'), { p: [2.8, 1.8, 3.6], p2: [2.4, 1.9, 3.2], t: [-3, 1, -9], fov: 44 }],
    ]);
  };
}

// ======================================================================= chapter 13: the secret of the ancient war
function ch13(ctx) {
  const c = ctx.cue;
  const G = sets(ctx, ['pool', 'archive']);
  fog(ctx, 0x0a1218, 6, 40);
  skyDome(G.pool, { top: 0x101828, horizon: 0x2a3a40, bottom: 0x0a0e10 });
  G.pool.add(new THREE.HemisphereLight(0x5a7aa0, 0x101810, 0.7));
  SET.forest(G.pool, { radius: 26, density: 40, seed: 9, clear: 6, night: true });
  const pool = new THREE.Mesh(new THREE.CircleGeometry(2.6, 48), new THREE.MeshStandardMaterial({ color: 0x0a1a2a, roughness: 0.05, metalness: 0.9, emissive: 0x0a2a4a, emissiveIntensity: 0.6 }));
  pool.rotation.x = -PI / 2;
  pool.position.set(0, 0.03, 3);
  G.pool.add(pool);
  const pillar = SET.pillarStone(1.5, true);
  G.pool.add(pillar);
  SET.point(G.pool, 0x9ad0ff, 6, 10, [0, 2.5, 2]);
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.6), new THREE.MeshBasicMaterial({ color: 0x000000 }));
  hole.rotation.x = -PI / 2;
  hole.position.set(0, 0.02, 0);
  G.pool.add(hole);
  const stepGlow = F.glow(0xffd8a0, 1.4, 0);
  stepGlow.position.set(0, 0.1, 0);
  G.pool.add(stepGlow);
  const emma = A.emma(), leo = A.leo(), oli = A.oliver(), pip = new A.Pip();
  G.pool.add(emma.root, leo.root, oli.root, pip.root);
  place(emma, 0, 0, 1.0, PI);
  place(leo, 1.0, 0, 1.6, PI * 1.1);
  place(oli, -1.1, 0, 1.7, PI * 0.9);
  const leafE = SET.silverLeaf(0.25);
  emma.arms[1].el.add(leafE);
  leafE.position.set(0, -0.3, 0.08);
  const leafP = SET.silverLeaf(0.3);
  leafP.position.set(0, 1.75, 0);
  G.pool.add(leafP);
  // the hidden archive
  const AR = SET.chamber(G.archive, { r: 8, h: 6, pillars: 8, stone: '#7a6a58', mortar: '#3e3428', ringColor: '#ffd27a', platform: false, opening: false, ruined: 0.3, seed: 17 });
  AR.pillars[6].visible = false; // it would stand in front of the name above the door
  G.archive.add(new THREE.HemisphereLight(0xffd8a0, 0x201810, 0.55));
  SET.point(G.archive, 0xffc880, 10, 16, [0, 4, 2]);
  const table = new THREE.Group();
  SET.cyl(1.6, 1.6, 0.18, SET.std(0x5a4632), 0, 0.95, 0, table, 40);
  SET.cyl(0.4, 0.6, 0.9, SET.std(0x4a3a2a), 0, 0.45, 0, table, 12);
  const tdec = F.decal(symbolRingTex('#d8a860', { size: 512 }), 3);
  tdec.position.y = 1.05;
  table.add(tdec);
  G.archive.add(table);
  const syms = [];
  for (let i = 0; i < 6; i++) { const s = symSprite(i, i === 5 ? '#c8a0ff' : '#ffd27a', 0.6); G.archive.add(s); syms.push(s); }
  // the crumbling doorway and the one name that survived
  const door = new THREE.Group();
  door.position.set(0, 0, -7.6);
  const dm = SET.std(0x6a5e50, { flat: true });
  door.add(SET.arch(1.6, 2.3, 0.4, dm));
  const dark = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 3.2), new THREE.MeshBasicMaterial({ color: 0x08040e }));
  dark.position.set(0, 1.6, -0.25);
  door.add(dark);
  const name = F.card(textTex(['THE SHADOW KING'], { w: 1024, h: 160, font: '96px Cinzel, serif', color: '#2a2018', bg: null }), 2.6, 0.4, { additive: false });
  name.position.set(0, 3.55, 0.22);
  door.add(name);
  const nameGlow = F.card(textTex(['THE SHADOW KING'], { w: 1024, h: 160, font: '96px Cinzel, serif', color: '#b08aff', glow: 24 }), 2.6, 0.4);
  nameGlow.position.set(0, 3.55, 0.23);
  door.add(nameGlow);
  const purple = F.glow(0x8a4aff, 3, 0);
  purple.position.set(0, 1.4, 0.1);
  door.add(purple);
  const falling = F.particles({ count: 60, mode: 'fall', center: [0, 3, 0.3], box: [2.4, 2, 0.4], color: 0x8a7a68, size: 0.04, vel: [0, -0.6, 0], additive: false, seed: 3 });
  door.add(falling);
  G.archive.add(door);
  const emma2 = A.emma(), leo2 = A.leo(), oli2 = A.oliver(), pip2 = new A.Pip();
  G.archive.add(emma2.root, leo2.root, oli2.root, pip2.root);
  place(emma2, 0.2, 0, 2.2, PI);
  place(leo2, 1.5, 0, 1.8, A.faceYaw(V(1.5, 0, 1.8), V(0, 1, 0)));
  place(oli2, -1.4, 0, 2.0, A.faceYaw(V(-1.4, 0, 2.0), V(0, 1, 0)));
  const dust = F.particles({ count: 200, mode: 'float', center: [0, 2, 0], box: [12, 4, 12], color: 0xffe0b0, size: 0.03, swirl: 0.3, seed: 2 });
  G.archive.add(dust);
  const liftT = c('archive', 1.2), splitT = c('archive', 2.6);
  return (lt) => {
    const L = ctx.look;
    const inArchive = lt > c('archive', 5.6);
    G.show(inArchive ? 'archive' : 'pool');
    if (!inArchive) {
      setFog(ctx, 0x0a1218, 6, 40);
      L.bloom = 0.9; L.threshold = 0.55; L.tint = [0.92, 1.0, 1.08];
      const lifted = lt > liftT;
      leafP.visible = !lifted;
      leafE.visible = lifted;
      emma.update(lt, { armR: lifted ? POSE.raiseR : POSE.reachR, elbowR: 0.2, surprise: 0.4 });
      leo.update(lt, { surprise: lt > splitT ? 0.8 : 0.2 });
      oli.update(lt, { surprise: lt > splitT ? 0.9 : 0.2 });
      pip.root.position.set(0.6, 1.7, 1.8);
      pip.update(lt, { fly: 1, surprise: 0.8 });
      const sk = ease.inOut(seg(lt, splitT, splitT + 1.8));
      pillar.userData.halves[0].position.x = -0.18 - sk * 0.9;
      pillar.userData.halves[1].position.x = 0.18 + sk * 0.9;
      pillar.userData.leafMark.set(1 - sk);
      hole.visible = sk > 0.05;
      hole.scale.set(sk, 1, 1);
      stepGlow.material.opacity = sk * 0.6;
      if (lt > splitT && lt < splitT + 1.8) ctx.shake = 0.35;
      ctx.shots(lt, [
        [0, { p: [1.6, 1.6, 4.8], p2: [1.2, 1.5, 4.2], t: [0, 1.3, 0], fov: 40 }],
        [c('archive', 0.6), { p: [1.5, 1.5, -0.3], p2: [1.4, 1.5, -0.1], t: [0, 1.5, 0.6], fov: 38 }],
        [splitT, { p: [0.4, 2.8, 3.6], p2: [0.3, 3.2, 3.0], t: [0, 0.6, 0], fov: 44 }],
      ]);
      return;
    }
    setFog(ctx, 0x0e0a08, 8, 30);
    L.bloom = 0.85; L.threshold = 0.6; L.tint = [1.06, 0.98, 0.9];
    dust.set(lt);
    const rise = smooth(lt, c('six'), c('six', 3));
    const apart = smooth(lt, c('apart', 3), c('apart', 7)) * (1 - smooth(lt, c('name', -1), c('name')));
    syms.forEach((s, i) => {
      const a = (i / 6) * TAU + lt * 0.15;
      const r = 0.9 + apart * 2.6;
      s.position.set(Math.cos(a) * r, 1.2 + rise * 1.1 + Math.sin(lt + i) * 0.05, Math.sin(a) * r);
      s.set(rise * (lt > c('name') ? 0.4 : 1));
    });
    tdec.set(0.3 + rise * 0.6);
    const atDoor = lt > c('name', 0.4);
    if (atDoor) { place(emma2, 0.3, 0, -5.4, PI); place(leo2, 1.3, 0, -4.8, PI * 1.1); place(oli2, -0.9, 0, -4.7, PI * 0.95); }
    emma2.update(lt, speak(ctx, 'EMMA', lt, { head: atDoor ? [0, -0.35] : [0, -0.2], armR: lt > c('apart') && lt < c('apart', 5) ? [-1.0, 0.3, -0.2] : undefined, brow: lt > c('shadowking') ? -0.5 : 0 }));
    leo2.update(lt, { head: [0, -0.3], surprise: 0.5 });
    oli2.update(lt, { head: [0, -0.3], surprise: 0.6 });
    pip2.root.position.set(atDoor ? -1.4 : -1.0, atDoor ? 2.0 : 1.9, atDoor ? -4.9 : 2.6);
    pip2.root.rotation.y = PI;
    pip2.update(lt, { fly: 1, ears: atDoor ? 0.9 : 0.2 });
    const nk = smooth(lt, c('shadowking'), c('shadowking', 2));
    nameGlow.set(nk * (0.6 + 0.4 * Math.sin(lt * 3)));
    purple.material.opacity = nk * 0.6;
    falling.set(lt);
    L.aberr = nk * 0.002;
    ctx.shots(lt, [
      [c('archive', 5.6), { p: [0, 2.2, 6.6], p2: [0, 1.9, 5.4], t: [0, 0.8, -1], fov: 44 }],
      [c('six'), { p: [2.6, 1.3, 3.2], p2: [2.0, 1.4, 2.6], t: [0, 2.0, 0], fov: 42 }],
      [c('six', 4), (st) => ctx.orbit([0, 2.2, 0], 0.3 + st * 0.12, 3.2, 0.2, 40)],
      [c('apart'), () => frameMove(emma2, { side: 0.35, dist: 1.4, fov: 30 }, { dist: 1.15 })],
      [c('apart', 4.4), { p: [0, 5, 4], p2: [0, 5.6, 5], t: [0, 1.6, 0], fov: 46 }],
      [c('name'), { p: [0.4, 1.4, -2.2], p2: [0.2, 1.8, -3.6], t: [0, 2.6, -7.6], t2: [0, 3.4, -7.6], fov: 40 }],
      [c('shadowking'), () => frame(emma2, { side: 0.35, dist: 1.3, fov: 30, look: [0, 0.1, 0] })],
      [c('shadowking', 2.2), { p: [0, 3.2, -4.4], p2: [0, 3.4, -5.4], t: [0, 3.5, -7.6], fov: 34 }],
    ]);
  };
}

export default { ch7, ch8, ch9, ch10, ch11, ch12, ch13 };
