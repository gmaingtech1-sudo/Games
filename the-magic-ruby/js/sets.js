// The places of the story, built from simple shapes and canvas textures.
import * as THREE from 'three';
import { PI, TAU, rng, hash, fbm, clamp, lerp, stoneTex, plankTex, noiseTex, wallpaperTex, canvasTex, symbolTex, symbolRingTex, textTex, parchmentBg, speckle, drawSymbol, radialTex } from './core.js';
import * as F from './fx.js';

export const std = (color, o = {}) => new THREE.MeshStandardMaterial({
  color, roughness: o.r ?? 0.85, metalness: o.m ?? 0, map: o.map ?? null, emissive: o.e ?? 0x000000, emissiveIntensity: o.ei ?? 1,
  flatShading: o.flat ?? false, side: o.side ?? THREE.FrontSide, transparent: o.opacity != null, opacity: o.opacity ?? 1,
});
export function box(w, h, d, mat, x = 0, y = 0, z = 0, parent = null) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
export function cyl(rt, rb, h, mat, x = 0, y = 0, z = 0, parent = null, seg = 16, open = false) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg, 1, open), mat);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
export function sph(r, mat, x = 0, y = 0, z = 0, parent = null, ws = 16, hs = 12) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, ws, hs), mat);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}

// ---------------------------------------------------------------- lighting & atmosphere

export function lights(scene, { hemi = [0x8899cc, 0x332211, 0.6], sun = null, amb = 0 } = {}) {
  const out = {};
  if (hemi) { out.hemi = new THREE.HemisphereLight(hemi[0], hemi[1], hemi[2]); scene.add(out.hemi); }
  if (amb) { out.amb = new THREE.AmbientLight(0xffffff, amb); scene.add(out.amb); }
  if (sun) {
    const d = new THREE.DirectionalLight(sun.color ?? 0xffffff, sun.i ?? 2);
    d.position.set(...(sun.pos ?? [10, 20, 10]));
    if (sun.target) d.target.position.set(...sun.target);
    scene.add(d.target);
    if (sun.shadow) {
      d.castShadow = true;
      d.shadow.mapSize.set(sun.map ?? 1024, sun.map ?? 1024);
      const s = sun.area ?? 12;
      Object.assign(d.shadow.camera, { left: -s, right: s, top: s, bottom: -s, near: 0.5, far: 120 });
      d.shadow.bias = -0.0005;
      d.shadow.normalBias = 0.03;
    }
    scene.add(d);
    out.sun = d;
  }
  return out;
}

export function point(scene, color, intensity, dist, pos, parent = null) {
  const l = new THREE.PointLight(color, intensity, dist, 1.7);
  l.position.set(...pos);
  (parent || scene).add(l);
  return l;
}

// ---------------------------------------------------------------- terrain, trees, rocks

export function terrain({ size = 200, seg = 120, color = 0x4f7a3a, color2 = null, height = (x, z) => 0, flat = true, center = [0, 0, 0] } = {}) {
  const g = new THREE.PlaneGeometry(size, size, seg, seg);
  g.rotateX(-PI / 2);
  const p = g.attributes.position;
  const cols = new Float32Array(p.count * 3);
  const c1 = new THREE.Color(color), c2 = new THREE.Color(color2 ?? color), tmp = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + center[0], z = p.getZ(i) + center[2];
    const y = height(x, z);
    p.setY(i, y);
    const n = fbm(x * 0.08, z * 0.08, 3);
    tmp.copy(c1).lerp(c2, clamp(n * 1.4 - 0.2)).multiplyScalar(0.85 + n * 0.3);
    cols.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: flat }));
  m.position.set(center[0], center[1], center[2]);
  m.receiveShadow = true;
  return m;
}

const leafGeo = new Map();
export function tree(kind = 'oak', seed = 1, s = 1) {
  const R = rng(seed);
  const g = new THREE.Group();
  const trunkCol = { oak: 0x5a4030, silver: 0xdfe4ea, pine: 0x4a3626, twisted: 0x2a2224, glow: 0x6a5a6a, giant: 0x4a3a30, dead: 0x2a2420, birch: 0xd8d0c0 }[kind] ?? 0x5a4030;
  const leafCol = { oak: 0x4f7f3a, silver: 0x5aa8e0, pine: 0x2f5a3a, twisted: 0x2a3a2a, glow: 0x8a6ad0, giant: 0x3f6f3a, dead: null, birch: 0x8ab05a }[kind];
  const tm = std(trunkCol, { r: 0.9, flat: true });
  if (kind === 'pine') {
    cyl(0.12 * s, 0.18 * s, 1.6 * s, tm, 0, 0.8 * s, 0, g, 7);
    const lm = std(leafCol, { flat: true });
    for (let i = 0; i < 4; i++) {
      const c = new THREE.Mesh(new THREE.ConeGeometry((1.3 - i * 0.25) * s, 1.4 * s, 8), lm);
      c.position.y = (1.4 + i * 0.75) * s;
      c.castShadow = true;
      g.add(c);
    }
    return g;
  }
  const h = (kind === 'giant' ? 7 : kind === 'twisted' ? 2.6 : 2.4) * s * (0.85 + R() * 0.3);
  const r0 = (kind === 'giant' ? 0.9 : kind === 'silver' ? 0.12 : 0.22) * s;
  // trunk as a slightly bent tube
  const pts = [];
  const bend = kind === 'twisted' ? 0.6 : kind === 'giant' ? 0.4 : 0.2;
  for (let i = 0; i <= 5; i++) pts.push(new THREE.Vector3(Math.sin(i * 1.3 + seed) * bend * s * (i / 5), (h * i) / 5, Math.cos(i * 1.1 + seed) * bend * s * (i / 5)));
  const curve = new THREE.CatmullRomCurve3(pts);
  const tg = new THREE.TubeGeometry(curve, 10, r0, 8, false);
  // taper
  const pos = tg.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const k = 1 - (y / h) * 0.55;
    const c = curve.getPointAt(clamp(y / h));
    pos.setX(i, c.x + (pos.getX(i) - c.x) * k);
    pos.setZ(i, c.z + (pos.getZ(i) - c.z) * k);
  }
  tg.computeVertexNormals();
  const trunk = new THREE.Mesh(tg, tm);
  trunk.castShadow = true;
  g.add(trunk);
  if (kind === 'giant' || kind === 'oak') {
    // root flares
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + R();
      const rg = new THREE.ConeGeometry(r0 * 0.5, r0 * 3, 6);
      const rt = new THREE.Mesh(rg, tm);
      rt.position.set(Math.cos(a) * r0 * 0.9, r0 * 0.5, Math.sin(a) * r0 * 0.9);
      rt.rotation.set(Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2);
      g.add(rt);
    }
  }
  // branches
  const nb = kind === 'dead' || kind === 'twisted' ? 5 : 3;
  for (let i = 0; i < nb; i++) {
    const y = h * (0.5 + R() * 0.4);
    const a = R() * TAU;
    const bl = (kind === 'giant' ? 3 : 1) * s * (0.6 + R() * 0.6);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(r0 * 0.15, r0 * 0.35, bl, 6), tm);
    const c = curve.getPointAt(clamp(y / h));
    b.position.set(c.x + Math.cos(a) * bl * 0.4, y + bl * 0.3, c.z + Math.sin(a) * bl * 0.4);
    b.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9);
    b.castShadow = true;
    g.add(b);
  }
  if (leafCol != null) {
    const lm = std(leafCol, { flat: true, r: 0.8, e: kind === 'silver' ? 0x1a4a80 : kind === 'glow' ? 0x40208a : 0, ei: kind === 'silver' ? 0.35 : kind === 'glow' ? 0.5 : 1 });
    const n = kind === 'giant' ? 9 : 6;
    const top = curve.getPointAt(1);
    for (let i = 0; i < n; i++) {
      const rr = (kind === 'giant' ? 2.6 : kind === 'silver' ? 0.6 : 0.85) * s * (0.7 + R() * 0.5);
      const key = 'ico' + Math.round(rr * 10);
      if (!leafGeo.has(key)) leafGeo.set(key, null);
      const l = new THREE.Mesh(new THREE.IcosahedronGeometry(rr, 1), lm);
      const a = R() * TAU, d = (kind === 'giant' ? 2.4 : 0.6) * s * R();
      l.position.set(top.x + Math.cos(a) * d, top.y + (R() - 0.3) * rr * 1.2, top.z + Math.sin(a) * d);
      l.scale.y = 0.75;
      l.castShadow = true;
      g.add(l);
    }
    if (kind === 'glow' || kind === 'silver') {
      for (let i = 0; i < 6; i++) {
        const gl = F.glow(kind === 'glow' ? 0xd0a0ff : 0x9ad8ff, 0.5 * s, 0.6);
        gl.position.set(top.x + (R() - 0.5) * 1.6 * s, top.y + (R() - 0.5) * s, top.z + (R() - 0.5) * 1.6 * s);
        g.add(gl);
      }
    }
  }
  g.userData.top = curve.getPointAt(1);
  g.userData.height = h;
  return g;
}

export function rock(size = 1, seed = 1, color = 0x6a645c) {
  const g = new THREE.DodecahedronGeometry(size, 1);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i));
    v.multiplyScalar(0.8 + hash(seed * 13 + Math.round(v.x * 50 + v.y * 70 + v.z * 90)) * 0.35);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, std(color, { flat: true, r: 0.95 }));
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

export function mountain(h = 30, r = 20, seed = 1, color = 0x5a6080, crystals = 0) {
  const g = new THREE.Group();
  const geo = new THREE.ConeGeometry(r, h, 9, 5);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const k = 1 + (hash(i * 7 + seed) - 0.5) * 0.35 * (1 - Math.abs(y) / h);
    p.setX(i, p.getX(i) * k);
    p.setZ(i, p.getZ(i) * k);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, std(color, { flat: true, r: 0.95 }));
  m.position.y = h / 2;
  g.add(m);
  const snow = new THREE.Mesh(new THREE.ConeGeometry(r * 0.28, h * 0.28, 9), std(0xeef2ff, { flat: true }));
  snow.position.y = h * 0.86;
  g.add(snow);
  if (crystals) {
    const cm = std(0xbfe0ff, { e: 0x7ab8ff, ei: 0.9, r: 0.15, m: 0.2, flat: true });
    const R = rng(seed + 5);
    for (let i = 0; i < crystals; i++) {
      const c = new THREE.Mesh(new THREE.OctahedronGeometry(r * 0.08 * (0.5 + R()), 0), cm);
      const a = R() * TAU, yy = h * (0.6 + R() * 0.38);
      const rr = r * (1 - yy / h) * 0.95;
      c.position.set(Math.cos(a) * rr, yy, Math.sin(a) * rr);
      c.scale.y = 2.2;
      c.rotation.set(R(), R(), R() * 0.5);
      g.add(c);
    }
  }
  return g;
}

// ---------------------------------------------------------------- buildings

export function house({ w = 4, h = 4, d = 4, wall = 0x9a8a78, roof = 0x5a3a30, seed = 1, lit = 0, door = true, chimney = true } = {}) {
  const g = new THREE.Group();
  const R = rng(seed);
  const wm = std(wall, { map: stoneTex('#' + new THREE.Color(wall).getHexString(), '#5a5048', { rows: 10, cols: 5, seed, repeat: [w / 2, h / 2] }) });
  box(w, h, d, wm, 0, h / 2, 0, g);
  // gable roof
  const rh = w * 0.45;
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2 - 0.2, 0); shape.lineTo(0, rh); shape.lineTo(w / 2 + 0.2, 0); shape.lineTo(-w / 2 - 0.2, 0);
  const rg = new THREE.ExtrudeGeometry(shape, { depth: d + 0.4, bevelEnabled: false });
  rg.translate(0, 0, -(d + 0.4) / 2);
  const rm = new THREE.Mesh(rg, std(roof, { flat: true }));
  rm.position.y = h;
  rm.castShadow = true;
  g.add(rm);
  if (chimney) box(0.5, 1.4, 0.5, std(0x6a5a50), w * 0.25, h + rh * 0.7, d * 0.2, g);
  // windows
  const winLit = std(0x2a2a30, { e: 0xffc070, ei: lit ? 1.4 : 0 });
  const winDark = std(0x1c1e24, { r: 0.2, m: 0.3 });
  const rows = Math.max(1, Math.floor(h / 2));
  for (let r = 0; r < rows; r++) {
    for (const x of [-w * 0.28, w * 0.28]) {
      const on = lit && R() < 0.6;
      box(0.7, 0.9, 0.08, on ? winLit : winDark, x, 1.3 + r * 1.9, d / 2 + 0.03, g);
      box(0.9, 0.08, 0.14, std(0xd8d0c0), x, 0.82 + r * 1.9, d / 2 + 0.05, g);
    }
  }
  if (door) box(0.9, 1.7, 0.1, std(0x3a2418), 0, 0.85, d / 2 + 0.04, g);
  return g;
}

export function arch(w = 2, h = 3, t = 0.4, mat) {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2 - t, 0); shape.lineTo(-w / 2 - t, h); shape.absarc(0, h, w / 2 + t, PI, 0, true); shape.lineTo(w / 2 + t, 0); shape.lineTo(w / 2, 0);
  shape.lineTo(w / 2, h); shape.absarc(0, h, w / 2, 0, PI, false); shape.lineTo(-w / 2, 0); shape.lineTo(-w / 2 - t, 0);
  const g = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false });
  g.translate(0, 0, -t / 2);
  const m = new THREE.Mesh(g, mat);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

export function towerMesh({ r = 2, h = 12, wall = 0xd8c8a0, roof = 0x3a5a9a, seed = 1, windows = 4, glowTop = 0, crenel = false } = {}) {
  const g = new THREE.Group();
  const wm = std(wall, { map: stoneTex('#' + new THREE.Color(wall).getHexString(), '#6a6050', { rows: 14, cols: 6, seed, repeat: [2, h / 3] }) });
  cyl(r, r * 1.08, h, wm, 0, h / 2, 0, g, 20);
  if (crenel) {
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; box(0.5, 0.6, 0.5, wm, Math.cos(a) * r, h + 0.3, Math.sin(a) * r, g); }
  } else {
    const c = new THREE.Mesh(new THREE.ConeGeometry(r * 1.3, r * 2.6, 20), std(roof, { flat: true, r: 0.6 }));
    c.position.y = h + r * 1.3;
    c.castShadow = true;
    g.add(c);
  }
  const wl = std(0x1a1a20, { e: 0xffc878, ei: glowTop ? 1.6 : 0.0 });
  for (let i = 0; i < windows; i++) {
    const a = (i / windows) * TAU + seed;
    const y = h * (0.35 + (i % 3) * 0.2);
    const wnd = box(0.35, 0.8, 0.1, wl, Math.cos(a) * (r + 0.02), y, Math.sin(a) * (r + 0.02), g);
    wnd.rotation.y = -a + PI / 2;
  }
  if (glowTop) {
    const gl = F.glow(0xffd27a, r * 4, 0.8);
    gl.position.y = h + r * 0.8;
    g.add(gl);
    g.userData.glow = gl;
  }
  return g;
}

// A city of towers on a hill. style: 'golden' (sunlit), 'moon' (silver dream castle), 'burning', 'ruins'
export function city(scene, { style = 'golden', center = [0, 0, 0], scale = 1, seed = 3 } = {}) {
  const g = new THREE.Group();
  g.position.set(...center);
  g.scale.setScalar(scale);
  scene.add(g);
  const R = rng(seed);
  const wall = { golden: 0xf0e4c8, moon: 0xc8d0e8, burning: 0xc8a060, ruins: 0x8a8478 }[style];
  const roof = { golden: 0x4a6ab8, moon: 0x8a9ac8, burning: 0xb08030, ruins: 0x4a4a52 }[style];
  const towers = [];
  // hill
  const hill = new THREE.Mesh(new THREE.ConeGeometry(34, 8, 24, 3), std(style === 'moon' ? 0x3a4058 : style === 'golden' ? 0x6a8a4a : 0x4a4038, { flat: true }));
  hill.position.y = 1;
  hill.receiveShadow = true;
  g.add(hill);
  // outer wall ring
  const wm = std(wall, { map: stoneTex('#' + new THREE.Color(wall).getHexString(), '#555', { rows: 6, cols: 8, seed, repeat: [12, 1] }) });
  const ringR = 16;
  for (let i = 0; i < 24; i++) {
    if (style === 'ruins' && R() < 0.35) continue;
    const a = (i / 24) * TAU;
    const seg = box(4.3, style === 'ruins' ? 1.5 + R() * 2 : 3.2, 1, wm, Math.cos(a) * ringR, 3 + 1.4, Math.sin(a) * ringR, g);
    seg.rotation.y = -a + PI / 2;
  }
  // towers
  const N = 16;
  for (let i = 0; i < N; i++) {
    const a = R() * TAU;
    const d = i === 0 ? 0 : 3 + R() * 11;
    const h = i === 0 ? 26 : 8 + R() * 12 * (1 - d / 16);
    const r = i === 0 ? 2.6 : 0.9 + R() * 1.0;
    const t = towerMesh({ r, h, wall, roof, seed: seed + i, windows: 5, glowTop: style === 'moon' && i === 0 ? 1 : 0, crenel: style === 'ruins' && R() < 0.5 });
    t.position.set(Math.cos(a) * d, 4.5, Math.sin(a) * d);
    if (style === 'ruins') {
      t.scale.y = i === 0 ? 0.9 : 0.4 + R() * 0.5;
      t.rotation.z = (R() - 0.5) * 0.25;
    }
    g.add(t);
    towers.push(t);
  }
  // bridges between some towers
  if (style === 'golden' || style === 'moon') {
    for (let i = 1; i < 6; i++) {
      const a = towers[0].position, b = towers[i].position;
      const len = a.distanceTo(b);
      const br = box(0.8, 0.4, len, std(wall), 0, 0, 0, g);
      br.position.copy(a).lerp(b, 0.5);
      br.position.y = 4.5 + 8 + i;
      br.lookAt(b.x, br.position.y, b.z);
    }
  }
  g.userData.towers = towers;
  return g;
}

// ---------------------------------------------------------------- circular stone chamber

export function chamber(scene, { r = 9, h = 8, pillars = 10, stone = '#6e665c', mortar = '#3e3830', dome = true, shelves = true, center = [0, 0, 0], ringColor = '#ff8080', floorRing = true, ruined = 0, platform = true, seed = 7, opening = true, shelfOffset = 0 } = {}) {
  const g = new THREE.Group();
  g.position.set(...center);
  scene.add(g);
  const wallTex = stoneTex(stone, mortar, { rows: 12, cols: 6, seed, repeat: [10, 3], moss: ruined ? 0.25 : 0.05 });
  const wm = std(0xffffff, { map: wallTex, side: THREE.BackSide });
  const wall = cyl(r, r, h, wm, 0, h / 2, 0, g, 40, true);
  wall.castShadow = false;
  const floorTex = stoneTex(stone, mortar, { rows: 10, cols: 10, seed: seed + 1, repeat: [6, 6] });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(r, 48), std(0xffffff, { map: floorTex }));
  floor.rotation.x = -PI / 2;
  floor.receiveShadow = true;
  g.add(floor);
  if (dome) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 16, 0, TAU, 0, PI / 2), std(0xffffff, { map: stoneTex(stone, mortar, { rows: 10, cols: 16, seed: seed + 2, repeat: [8, 3] }), side: THREE.BackSide }));
    d.position.y = h;
    d.scale.y = 0.6;
    g.add(d);
  } else {
    const c = new THREE.Mesh(new THREE.CircleGeometry(r, 40), std(0x3a342e, { side: THREE.DoubleSide }));
    c.rotation.x = PI / 2;
    c.position.y = h;
    g.add(c);
  }
  // pillars
  const pm = std(0xffffff, { map: stoneTex(stone, mortar, { rows: 8, cols: 3, seed: seed + 3, repeat: [1, 3] }) });
  const pil = [];
  for (let i = 0; i < pillars; i++) {
    const a = (i / pillars) * TAU + 0.15;
    const pr = r * 0.78;
    const p = new THREE.Group();
    p.position.set(Math.cos(a) * pr, 0, Math.sin(a) * pr);
    cyl(0.42, 0.48, h, pm, 0, h / 2, 0, p, 12);
    box(1.2, 0.35, 1.2, pm, 0, 0.17, 0, p);
    box(1.2, 0.35, 1.2, pm, 0, h - 0.17, 0, p);
    if (ruined && hash(i + seed) < ruined) { p.rotation.z = (hash(i) - 0.5) * 0.25; p.scale.y = 0.6 + hash(i + 3) * 0.3; }
    g.add(p);
    pil.push(p);
  }
  // raised round platform + pedestal
  const out = { group: g, pillars: pil, r, h };
  if (platform) {
    cyl(2.4, 2.6, 0.4, pm, 0, 0.2, 0, g, 32);
    cyl(2.0, 2.0, 0.42, std(0x5a5248), 0, 0.21, 0, g, 32);
    const ped = new THREE.Group();
    ped.position.y = 0.42;
    cyl(0.28, 0.4, 0.95, pm, 0, 0.48, 0, ped, 12);
    cyl(0.45, 0.45, 0.1, pm, 0, 0.05, 0, ped, 16);
    cyl(0.38, 0.3, 0.1, pm, 0, 0.98, 0, ped, 16);
    g.add(ped);
    out.pedestal = ped;
    out.pedTop = new THREE.Vector3(center[0], center[1] + 0.42 + 1.12, center[2]);
  }
  if (floorRing) {
    const ring = F.decal(symbolRingTex(ringColor, { size: 1024 }), 9.5, { color: 0xffffff, opacity: 1 });
    ring.position.y = platform ? 0.43 : 0.02;
    g.add(ring);
    out.ring = ring;
  }
  if (opening) {
    const shaft = F.lightShaft({ from: [0, h + 2, 0], to: [0, 0, 0], r0: 0.4, r1: 1.4, color: 0xffd8b0, opacity: 0.08 });
    g.add(shaft);
    out.shaft = shaft;
  }
  if (shelves) {
    const sm = std(0x4a3a2a, { r: 0.9 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + shelfOffset;
      const sh = new THREE.Group();
      sh.position.set(Math.cos(a) * (r - 0.45), 0, Math.sin(a) * (r - 0.45));
      sh.rotation.y = -a - PI / 2;
      for (let k = 0; k < 3; k++) box(2, 0.12, 0.6, sm, 0, 0.8 + k * 0.9, 0, sh);
      const R = rng(seed + i * 7);
      for (let k = 0; k < 7; k++) {
        const kind = R();
        const y = 0.86 + Math.floor(R() * 3) * 0.9;
        const x = (R() - 0.5) * 1.7;
        if (kind < 0.4) box(0.25, 0.25, 0.25, std(0x6a4a2a), x, y + 0.12, 0, sh);
        else if (kind < 0.7) cyl(0.1, 0.12, 0.3, std(0x8a6a3a, { m: 0.6, r: 0.4 }), x, y + 0.15, 0, sh, 10);
        else sph(0.12, std(0x9ab0c0, { opacity: 0.6, r: 0.1 }), x, y + 0.12, 0, sh, 10, 8);
      }
      g.add(sh);
    }
  }
  return out;
}

// ---------------------------------------------------------------- Ashbourne

export function ashbourne(scene, { time = 'afternoon', manor = true } = {}) {
  const g = new THREE.Group();
  scene.add(g);
  const cobble = noiseTex('#6e6a64', '#4a4642', { repeat: [20, 60], n: 3000 });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(8, 160), std(0xffffff, { map: cobble }));
  road.rotation.x = -PI / 2;
  road.position.set(0, 0.01, -40);
  road.receiveShadow = true;
  g.add(road);
  const ground = terrain({ size: 260, seg: 40, color: 0x4f6a3a, color2: 0x3f5a2e, height: (x, z) => (Math.abs(x) > 30 ? (Math.abs(x) - 30) * 0.08 : 0) });
  ground.position.y = -0.02;
  g.add(ground);
  const pave = std(0x8a8478);
  for (const s of [1, -1]) box(2, 0.15, 160, pave, s * 5, 0.07, -40, g);
  // rows of houses
  const R = rng(5);
  const lit = time === 'night' || time === 'dusk';
  const walls = [0x9a8a78, 0xb0a08a, 0x8a7a6a, 0xa89a88, 0x7a6e62];
  const roofs = [0x5a3a30, 0x4a3a38, 0x6a4a3a, 0x3a3a44];
  for (const s of [1, -1]) {
    let z = 30;
    let i = 0;
    while (z > -110) {
      const w = 4 + R() * 2, hh = 4 + R() * 3, d = 5;
      if (!(s === 1 && z < -38 && z > -52)) {
        const hsn = house({ w, h: hh, d, wall: walls[i % walls.length], roof: roofs[i % roofs.length], seed: i * 3 + (s > 0 ? 1 : 2), lit: lit ? 1 : 0 });
        hsn.position.set(s * (6 + d / 2), 0, z - w / 2);
        hsn.rotation.y = s > 0 ? -PI / 2 : PI / 2;
        g.add(hsn);
      }
      z -= w + 0.4;
      i++;
    }
  }
  const out = { group: g };
  // school (start of the street)
  const school = house({ w: 14, h: 7, d: 8, wall: 0xa86a4a, roof: 0x4a3a38, seed: 77, chimney: false, lit: 0 });
  school.position.set(-12, 0, 18);
  school.rotation.y = PI / 2;
  g.add(school);
  const gm = std(0x1c1c20, { m: 0.6, r: 0.5 });
  for (let i = 0; i < 9; i++) cyl(0.03, 0.03, 1.6, gm, -6.2, 0.8, 12 + i * 0.25, g, 6);
  box(0.06, 0.06, 2.2, gm, -6.2, 1.5, 13, g);
  out.school = new THREE.Vector3(-5, 0, 14);
  // old railway station (right side, further down)
  const st = new THREE.Group();
  st.position.set(13, 0, -45);
  g.add(st);
  box(6, 0.8, 14, std(0x7a7268), 0, 0.4, 0, st);
  const shed = house({ w: 10, h: 4, d: 4, wall: 0x8a6a5a, roof: 0x3a3a40, seed: 91, chimney: false });
  shed.position.set(2.5, 0.8, 0);
  shed.rotation.y = -PI / 2;
  st.add(shed);
  for (let i = -6; i <= 6; i += 2) box(0.3, 2.6, 0.3, std(0x3a4a3a, { m: 0.4 }), -2.6, 2.1, i, st);
  box(0.4, 0.2, 14, std(0x3a4a3a, { m: 0.4 }), -2.6, 3.4, 0, st);
  const sign = F.card(textTex(['ASHBOURNE'], { w: 512, h: 96, font: '58px Cinzel, serif', color: '#e8e0c8', bg: '#2a3a2a' }), 2.6, 0.48, { additive: false });
  sign.position.set(-2.4, 2.9, 0);
  sign.rotation.y = -PI / 2;
  sign.rotation.z = 0.06;
  st.add(sign);
  for (const x of [-4.2, -5.6]) box(0.12, 0.1, 30, std(0x6a4030, { m: 0.5, r: 0.6 }), x, 0.08, 0, st);
  for (let i = -14; i < 15; i += 1.2) box(1.9, 0.08, 0.3, std(0x4a3a2a), -4.9, 0.04, i, st);
  out.station = new THREE.Vector3(8, 0, -45);
  // passage and Blackwood Manor
  if (manor) {
    const m = new THREE.Group();
    m.position.set(0, 0, -78);
    g.add(m);
    const pw = std(0xffffff, { map: stoneTex('#7a7268', '#4a443e', { rows: 6, cols: 8, seed: 21, repeat: [4, 1] }) });
    box(0.6, 2.6, 12, pw, -1.6, 1.3, 10, m);
    box(0.6, 2.6, 12, pw, 1.6, 1.3, 10, m);
    // the manor: big, dark, steep roof, ivy
    const man = house({ w: 14, h: 8, d: 9, wall: 0x5a5450, roof: 0x24232a, seed: 33, lit: 0, door: true });
    man.position.set(0, 0, -10);
    m.add(man);
    const ivy = std(0x2f4a28, { flat: true });
    const IR = rng(8);
    for (let i = 0; i < 60; i++) {
      const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35 + IR() * 0.4, 0), ivy);
      s.position.set(-7 + IR() * 4.5, IR() * 7, -5.4);
      s.scale.z = 0.4;
      m.add(s);
    }
    // courtyard wall + leaning gate
    const cw = std(0xffffff, { map: stoneTex('#6a625a', '#3e3a34', { rows: 4, cols: 6, seed: 4, repeat: [3, 1] }) });
    box(5.5, 2.4, 0.5, cw, -4.25, 1.2, 0, m);
    box(5.5, 2.4, 0.5, cw, 4.25, 1.2, 0, m);
    const gate = new THREE.Group();
    gate.position.set(-1.5, 0, 0);
    const gm2 = std(0x3a2a1e, { r: 0.9 });
    for (let i = 0; i < 6; i++) box(0.4, 2.4, 0.12, gm2, 0.25 + i * 0.5, 1.2, 0, gate);
    box(3, 0.2, 0.14, gm2, 1.5, 0.5, 0.05, gate);
    box(3, 0.2, 0.14, gm2, 1.5, 1.9, 0.05, gate);
    gate.rotation.y = 0.25;
    gate.rotation.z = -0.04;
    m.add(gate);
    out.gate = gate;
    const msign = F.card(textTex(['B  L  A  C  K  W  O  O  D    M A N O R'], { w: 1024, h: 96, font: '44px Cinzel, serif', color: '#8a7a60', bg: '#262420' }), 3.2, 0.3, { additive: false });
    msign.position.set(0, 2.75, 0.3);
    m.add(msign);
    // the carved symbol on the wall beside the gate
    const sym = F.decal(symbolTex(0, '#3a332c', { glow: 0 }), 0.6, { additive: false, flat: false });
    sym.position.set(-2.2, 1.15, 0.27);
    m.add(sym);
    const symGlow = F.decal(symbolTex(0, '#ff3040', { glow: 20 }), 0.6, { flat: false, opacity: 1 });
    symGlow.position.set(-2.2, 1.15, 0.28);
    symGlow.set(0);
    m.add(symGlow);
    for (let i = 0; i < 18; i++) {
      const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.15 + IR() * 0.2, 0), ivy);
      const a = IR() * TAU;
      s.position.set(-2.2 + Math.cos(a) * (0.45 + IR() * 0.4), 1.15 + Math.sin(a) * (0.45 + IR() * 0.5), 0.3);
      s.scale.z = 0.4;
      m.add(s);
    }
    // courtyard inside: dry fountain, lantern, the door
    cyl(1.2, 1.3, 0.6, cw, 0, 0.3, -3, m, 16);
    cyl(0.2, 0.25, 1.2, cw, 0, 0.9, -3, m, 8);
    out.symbol = sym;
    out.symbolGlow = symGlow;
    out.symbolPos = new THREE.Vector3(-2.2, 1.15, -78 + 0.3);
    out.manor = m;
    out.manorDoor = new THREE.Vector3(0, 0, -78 - 10 + 4.6);
  }
  // street lamps
  out.lamps = [];
  for (let i = 0; i < 6; i++) {
    const z = 20 - i * 22;
    const lp = new THREE.Group();
    lp.position.set(4.2, 0, z);
    cyl(0.06, 0.08, 3.6, std(0x1c1c22, { m: 0.6 }), 0, 1.8, 0, lp, 8);
    const bulb = sph(0.18, std(0xfff2c0, { e: 0xffc070, ei: lit ? 3 : 0.2 }), 0, 3.6, 0, lp, 10, 8);
    if (lit) { const gl = F.glow(0xffc070, 2.2, 0.7); gl.position.y = 3.6; lp.add(gl); }
    g.add(lp);
    out.lamps.push(lp);
  }
  return out;
}

// ---------------------------------------------------------------- rooms

export function room(scene, { w = 8, d = 8, h = 4, wall = '#5a4a3a', floor = '#6b4a2f', center = [0, 0, 0], window = null, stone = false, ceiling = true, wallpaper = true } = {}) {
  const g = new THREE.Group();
  g.position.set(...center);
  scene.add(g);
  const wt = stone ? stoneTex(wall, '#2e2a26', { rows: 8, cols: 6, repeat: [w / 2, h / 2] }) : wallpaper ? wallpaperTex(wall, '#' + new THREE.Color(wall).multiplyScalar(1.15).getHexString(), { repeat: [w / 2, h / 2] }) : null;
  const wm = std(wt ? 0xffffff : wall, { map: wt });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), std(0xffffff, { map: plankTex(floor, { repeat: [w / 3, d / 3] }) }));
  fl.rotation.x = -PI / 2;
  fl.receiveShadow = true;
  g.add(fl);
  if (ceiling) {
    const c = new THREE.Mesh(new THREE.PlaneGeometry(w, d), std(0x2e2824));
    c.rotation.x = PI / 2;
    c.position.y = h;
    g.add(c);
  }
  const walls = {};
  const mk = (name, ww, x, z, ry) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(ww, h), wm);
    m.position.set(x, h / 2, z);
    m.rotation.y = ry;
    m.receiveShadow = true;
    g.add(m);
    walls[name] = m;
  };
  mk('back', w, 0, -d / 2, 0);
  mk('left', d, -w / 2, 0, PI / 2);
  mk('right', d, w / 2, 0, -PI / 2);
  mk('front', w, 0, d / 2, PI);
  // skirting
  const sk = std(0x2a1e16);
  box(w, 0.15, 0.05, sk, 0, 0.075, -d / 2 + 0.03, g);
  return { group: g, walls, w, d, h };
}

export function bookshelf(w = 2, h = 2.4, seed = 1, { depth = 0.4, color = 0x4a3020 } = {}) {
  const g = new THREE.Group();
  const wm = std(color, { r: 0.8 });
  box(w, h, 0.05, wm, 0, h / 2, -depth / 2, g);
  box(0.06, h, depth, wm, -w / 2, h / 2, 0, g);
  box(0.06, h, depth, wm, w / 2, h / 2, 0, g);
  const shelves = Math.floor(h / 0.45);
  const R = rng(seed);
  const bookCols = [0x7a2a2a, 0x2a4a7a, 0x3a6a3a, 0x8a6a2a, 0x5a2a5a, 0x2a2a2a, 0x8a4a2a, 0x4a5a6a];
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const count = shelves * 14;
  const mats = bookCols.map((c) => std(c, { r: 0.7 }));
  for (let s = 0; s < shelves; s++) {
    const y = 0.05 + s * 0.45;
    box(w, 0.04, depth, wm, 0, y, 0, g);
    let x = -w / 2 + 0.06;
    while (x < w / 2 - 0.12) {
      const bw = 0.05 + R() * 0.05, bh = 0.28 + R() * 0.12;
      if (R() < 0.08) { x += bw * 2; continue; }
      const b = new THREE.Mesh(geo, mats[Math.floor(R() * mats.length)]);
      b.scale.set(bw, bh, depth * (0.7 + R() * 0.2));
      b.position.set(x + bw / 2, y + 0.02 + bh / 2, 0.02);
      b.rotation.z = R() < 0.1 ? 0.2 : 0;
      g.add(b);
      x += bw + 0.005;
    }
  }
  return g;
}

export function desk(w = 1.6, d = 0.8, h = 0.78, color = 0x5a3a24) {
  const g = new THREE.Group();
  const m = std(color, { r: 0.7, map: plankTex('#' + new THREE.Color(color).getHexString(), { repeat: [1, 1], boards: 3 }) });
  box(w, 0.06, d, m, 0, h, 0, g);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(0.07, h, 0.07, m, (x * (w - 0.1)) / 2, h / 2, (z * (d - 0.1)) / 2, g);
  return g;
}

export function papers(n = 6, seed = 2, symbol = true) {
  const g = new THREE.Group();
  const R = rng(seed);
  for (let i = 0; i < n; i++) {
    const tex = canvasTex(128, 160, (c, w, h) => {
      c.fillStyle = '#e8dcc0';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(60,40,20,0.6)';
      for (let k = 0; k < 9; k++) { c.beginPath(); c.moveTo(12, 20 + k * 14); c.lineTo(w - 12 - R() * 40, 20 + k * 14); c.stroke(); }
      if (symbol && i % 2 === 0) drawSymbol(c, i === 0 ? 0 : Math.floor(R() * 6), w / 2, h * 0.55, 36, 'rgba(40,25,10,0.85)', 0.06);
    });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.27), std(0xffffff, { map: tex, side: THREE.DoubleSide }));
    p.rotation.x = -PI / 2;
    p.rotation.z = (R() - 0.5) * 1.2;
    p.position.set((R() - 0.5) * 1.1, 0.002 * i, (R() - 0.5) * 0.5);
    g.add(p);
  }
  return g;
}

export function armillary(scale = 1, color = 0xb08a3a) {
  const g = new THREE.Group();
  const m = std(color, { m: 0.85, r: 0.3 });
  cyl(0.04, 0.12, 0.3, m, 0, 0.15, 0, g, 10);
  const rings = [];
  for (let i = 0; i < 3; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.25 - i * 0.04, 0.008, 6, 40), m);
    r.position.y = 0.55;
    r.rotation.set(i * 0.9, i * 0.6, 0);
    g.add(r);
    rings.push(r);
  }
  sph(0.05, std(0x8a2a2a, { m: 0.3 }), 0, 0.55, 0, g, 10, 8);
  g.scale.setScalar(scale);
  g.userData.rings = rings;
  return g;
}

export function bed(color = 0x2a4a7a) {
  const g = new THREE.Group();
  const w = std(0x5a3a24);
  box(1.1, 0.35, 2.1, w, 0, 0.25, 0, g);
  box(1.1, 0.9, 0.08, w, 0, 0.45, -1.05, g);
  box(1.0, 0.18, 2.0, std(0xeae4d8), 0, 0.5, 0, g);
  box(1.04, 0.12, 1.4, std(color), 0, 0.62, 0.3, g);
  const pil = sph(0.22, std(0xf4f0e8), 0, 0.68, -0.75, g, 12, 8);
  pil.scale.set(1.8, 0.5, 1);
  return g;
}

export function fireplace() {
  const g = new THREE.Group();
  const m = std(0xffffff, { map: stoneTex('#8a8070', '#4a443c', { rows: 6, cols: 4, repeat: [1, 1] }) });
  box(1.8, 1.3, 0.5, m, 0, 0.65, 0, g);
  box(2.1, 0.14, 0.62, m, 0, 1.35, 0.02, g);
  box(1.0, 0.8, 0.52, std(0x0a0806), 0, 0.42, 0.02, g);
  return g;
}

export function lamp(on = true) {
  const g = new THREE.Group();
  cyl(0.08, 0.1, 0.04, std(0x2a2a2a, { m: 0.6 }), 0, 0.02, 0, g, 12);
  cyl(0.015, 0.015, 0.35, std(0x2a2a2a, { m: 0.6 }), 0, 0.2, 0, g, 6);
  const shade = cyl(0.08, 0.16, 0.18, std(0xf0d8a0, { e: 0xffb050, ei: on ? 1 : 0, side: THREE.DoubleSide }), 0, 0.42, 0, g, 14, true);
  const l = new THREE.PointLight(0xffb060, on ? 2.5 : 0, 7, 1.6);
  l.position.y = 0.4;
  g.add(l);
  g.userData.light = l;
  g.userData.shade = shade;
  return g;
}

export function candle(parent, x, y, z, s = 1) {
  cyl(0.025 * s, 0.025 * s, 0.14 * s, std(0xf0e8d0), x, y + 0.07 * s, z, parent, 8);
  const f = F.glow(0xffb050, 0.25 * s, 0.9);
  f.position.set(x, y + 0.17 * s, z);
  parent.add(f);
  return f;
}

// ---------------------------------------------------------------- Eldoria valley

export function valley(scene, { time = 'day', center = [0, 0, 0] } = {}) {
  const g = new THREE.Group();
  g.position.set(...center);
  scene.add(g);
  const riverX = (z) => Math.sin(z * 0.04) * 10 + 6;
  const hfn = (x, z) => {
    const r = Math.abs(x - riverX(z));
    const river = r < 4 ? -1.2 * (1 - r / 4) : 0;
    const hills = fbm(x * 0.03, z * 0.03, 3) * 9 + Math.max(0, -z - 60) * 0.12;
    return hills + river + Math.max(0, Math.abs(x) - 50) * 0.3 - 4;
  };
  const ter = terrain({ size: 240, seg: 110, color: 0x5f9a48, color2: 0x8ab84f, height: hfn });
  g.add(ter);
  // river
  const pts = [];
  for (let z = 110; z >= -120; z -= 10) pts.push(new THREE.Vector3(riverX(z), hfn(riverX(z), z) + 0.55, z));
  const rc = new THREE.CatmullRomCurve3(pts);
  const rw = new THREE.Mesh(new THREE.TubeGeometry(rc, 80, 2.6, 6, false), std(0x6ab8e0, { e: 0x2a78c0, ei: 0.5, r: 0.1, m: 0.2, opacity: 0.85 }));
  rw.scale.y = 0.06;
  rw.position.y = 0.5;
  g.add(rw);
  const sparkle = F.particles({ count: 500, mode: 'float', center: [riverX(0), hfn(riverX(0), 0) + 0.8, 0], box: [6, 0.4, 200], color: 0xcff0ff, size: 0.12, swirl: 0.3, vel: [0, 0, -0.6], seed: 3 });
  g.add(sparkle);
  // crystal mountains
  const R = rng(17);
  for (let i = 0; i < 9; i++) {
    const m = mountain(40 + R() * 40, 26 + R() * 16, i + 3, 0x7a84b0, 26);
    m.position.set(-110 + i * 28 + R() * 10, -6, -120 - R() * 30);
    g.add(m);
  }
  // trees
  const trees = [];
  for (let i = 0; i < 70; i++) {
    const x = (R() - 0.5) * 140, z = (R() - 0.5) * 150 - 10;
    if (Math.abs(x - riverX(z)) < 6) continue;
    if (Math.abs(x) < 5 && z > 5 && z < 40) continue;
    const kind = R() < 0.45 ? 'silver' : R() < 0.6 ? 'glow' : 'oak';
    const tr = tree(kind, i + 2, 1 + R() * 0.8);
    tr.position.set(x, hfn(x, z) - 0.1, z);
    tr.rotation.y = R() * TAU;
    g.add(tr);
    trees.push(tr);
  }
  // distant city of towers
  const c = city(scene, { style: 'golden', center: [center[0] + 30, center[1] - 6, center[2] - 95], scale: 0.7, seed: 9 });
  // floating lantern-creatures over the river
  const lanterns = F.particles({ count: 40, mode: 'float', center: [riverX(-10), hfn(riverX(-10), -10) + 3, -10], box: [10, 3, 60], color: 0xfff0b0, color2: 0xa0e0ff, size: 0.5, swirl: 0.8, seed: 8 });
  g.add(lanterns);
  const motes = F.particles({ count: 300, mode: 'float', center: [0, 2, 0], box: [60, 8, 60], color: 0xfff4c0, size: 0.07, swirl: 0.5, seed: 11 });
  g.add(motes);
  return { group: g, height: (x, z) => hfn(x - center[0], z - center[2]) + center[1], riverX, sparkle, lanterns, motes, city: c, trees };
}

// ---------------------------------------------------------------- Alaric's tower

export function towerExterior(scene, { center = [0, 0, 0], night = false } = {}) {
  const g = new THREE.Group();
  g.position.set(...center);
  scene.add(g);
  const t = towerMesh({ r: 3.2, h: 22, wall: 0x9a9282, roof: 0x2a3a5a, seed: 41, windows: 9, glowTop: 1 });
  g.add(t);
  // symbols around windows
  for (let i = 0; i < 6; i++) {
    const a = i * 1.1 + 0.3;
    const d = F.decal(symbolTex(i, '#ffd27a', { glow: 10 }), 0.6, { flat: false, opacity: 0.8 });
    d.position.set(Math.cos(a) * 3.24, 6 + i * 2.2, Math.sin(a) * 3.24);
    d.lookAt(Math.cos(a) * 10, 6 + i * 2.2, Math.sin(a) * 10);
    g.add(d);
  }
  // door
  const door = new THREE.Group();
  door.position.set(0, 0, 3.15);
  const dm = std(0x4a3020, { map: plankTex('#4a3020', { repeat: [1, 1], boards: 4 }) });
  const leaf = box(1.4, 2.4, 0.12, dm, 0.7, 1.2, 0, null);
  const hinge = new THREE.Group();
  hinge.position.x = -0.7;
  hinge.add(leaf);
  door.add(hinge);
  const ds = F.decal(symbolTex(0, '#d0d8e0', { glow: 8 }), 0.55, { flat: false, opacity: 0.9 });
  ds.position.set(0.7, 1.4, 0.07);
  leaf.add(ds);
  g.add(door);
  g.add(arch(1.5, 2.2, 0.3, std(0x8a8272)));
  g.children[g.children.length - 1].position.set(0, 0, 3.2);
  const ground = terrain({ size: 160, seg: 60, color: night ? 0x2a3a2a : 0x5a8a40, color2: night ? 0x1e2a20 : 0x7aa04a, height: (x, z) => fbm(x * 0.04, z * 0.04, 3) * 4 * clamp((Math.hypot(x, z) - 8) / 20) });
  g.add(ground);
  const R = rng(4);
  for (let i = 0; i < 40; i++) {
    const a = R() * TAU, d = 10 + R() * 40;
    const tr = tree(R() < 0.3 ? 'pine' : 'oak', i + 50, 1.2 + R());
    tr.position.set(Math.cos(a) * d, 0, Math.sin(a) * d);
    g.add(tr);
  }
  return { group: g, tower: t, doorHinge: hinge, doorSymbol: ds };
}

// interior: a tall circular hall with stairs, floating lamps, shelves, paintings
export function towerHall(scene, { center = [0, 0, 0], r = 7, h = 14 } = {}) {
  const ch = chamber(scene, { r, h, pillars: 0, stone: '#8a7e6e', mortar: '#4e463e', dome: true, shelves: false, center, floorRing: false, platform: false, opening: false, seed: 31 });
  const g = ch.group;
  // spiral stairs
  const sm = std(0x6a5a48, { map: plankTex('#6a5a48', { repeat: [1, 1] }) });
  for (let i = 0; i < 46; i++) {
    const a = i * 0.28;
    const s = box(1.4, 0.12, 0.6, sm, Math.cos(a) * (r - 1), 0.3 + i * 0.27, Math.sin(a) * (r - 1), g);
    s.rotation.y = -a;
  }
  // shelves along the wall
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.2;
    const b = bookshelf(2.2, 3.2, i + 3);
    b.position.set(Math.cos(a) * (r - 0.35), 0, Math.sin(a) * (r - 0.35));
    b.rotation.y = -a - PI / 2;
    g.add(b);
  }
  // floating lamps
  const lamps = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    const L = new THREE.Group();
    L.position.set(Math.cos(a) * r * 0.5, 4 + (i % 3) * 2.2, Math.sin(a) * r * 0.5);
    sph(0.18, std(0xfff2c8, { e: 0xffc060, ei: 2.5 }), 0, 0, 0, L, 12, 10);
    const gl = F.glow(0xffc870, 1.6, 0.7);
    L.add(gl);
    g.add(L);
    lamps.push(L);
  }
  const pl1 = point(scene, 0xffc070, 12, 20, [0, 6, 0], g);
  const pl2 = point(scene, 0xffc070, 6, 14, [0, 11, 0], g);
  // round window
  const win = new THREE.Mesh(new THREE.CircleGeometry(1.4, 32), std(0x9ac8ff, { e: 0xbfe0ff, ei: 1.2 }));
  win.position.set(0, 7, -r + 0.05);
  g.add(win);
  // rug
  const rug = new THREE.Mesh(new THREE.CircleGeometry(2.6, 32), std(0x6a2a2a, { map: symbolRingTex('#d8b060', { size: 512, bg: '#5a1e22' }) }));
  rug.rotation.x = -PI / 2;
  rug.position.y = 0.01;
  g.add(rug);
  return { ...ch, lamps, lights: [pl1, pl2] };
}

// paintings drawn on canvas: 'kingdom' or 'war'
export function painting(kind = 'kingdom', w = 2.4, h = 1.6) {
  const tex = kind === 'kingdom' ? F.eldoriaPainting(512, 340) : canvasTex(512, 340, (g, W, H) => {
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#1a1020'); sky.addColorStop(0.6, '#4a2030'); sky.addColorStop(1, '#2a1a18');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    const R = rng(3);
    // dark army
    g.fillStyle = '#0a0608';
    for (let i = 0; i < 200; i++) { const x = W * 0.55 + R() * W * 0.45, y = H * 0.6 + R() * H * 0.35; g.fillRect(x, y - 10, 3, 12); }
    // wall of light
    const wl = g.createLinearGradient(W * 0.45, 0, W * 0.55, 0);
    wl.addColorStop(0, 'rgba(255,220,150,0)'); wl.addColorStop(0.5, 'rgba(255,230,180,0.9)'); wl.addColorStop(1, 'rgba(255,220,150,0)');
    g.fillStyle = wl; g.fillRect(W * 0.42, H * 0.1, W * 0.16, H * 0.9);
    // the figure holding up the ruby, and a circle of light
    g.fillStyle = '#1a1420';
    g.fillRect(W * 0.3, H * 0.55, 10, 40);
    g.beginPath(); g.arc(W * 0.3 + 5, H * 0.52, 7, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,90,90,0.9)'; g.lineWidth = 3;
    g.beginPath(); g.ellipse(W * 0.3 + 5, H * 0.92, W * 0.2, H * 0.05, 0, 0, TAU); g.stroke();
    const rg = g.createRadialGradient(W * 0.3 + 5, H * 0.43, 0, W * 0.3 + 5, H * 0.43, 40);
    rg.addColorStop(0, 'rgba(255,60,80,1)'); rg.addColorStop(1, 'rgba(255,60,80,0)');
    g.fillStyle = rg; g.beginPath(); g.arc(W * 0.3 + 5, H * 0.43, 40, 0, TAU); g.fill();
    // guardians
    g.fillStyle = '#2a2030';
    for (let i = 0; i < 9; i++) { const x = W * 0.08 + i * 18; g.fillRect(x, H * 0.66, 8, 30); g.beginPath(); g.arc(x + 4, H * 0.64, 5, 0, TAU); g.fill(); }
  });
  const g = new THREE.Group();
  const frame = std(0x8a6a2a, { m: 0.7, r: 0.35 });
  box(w + 0.2, h + 0.2, 0.08, frame, 0, 0, -0.04, g);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), std(0xffffff, { map: tex, r: 0.7 }));
  p.position.z = 0.01;
  g.add(p);
  return g;
}

// ---------------------------------------------------------------- the Enchanted Forest

export function forest(scene, { center = [0, 0, 0], night = false, radius = 40, density = 60, seed = 5, clear = 9, giant = true } = {}) {
  const g = new THREE.Group();
  g.position.set(...center);
  scene.add(g);
  const ground = terrain({ size: radius * 3, seg: 60, color: night ? 0x1e2a1e : 0x3a5a2e, color2: night ? 0x152015 : 0x4a6a32, height: (x, z) => fbm(x * 0.1, z * 0.1, 3) * 0.8 });
  g.add(ground);
  const R = rng(seed);
  const trees = [];
  for (let i = 0; i < density; i++) {
    const a = R() * TAU, d = clear + R() * (radius - clear);
    const kind = giant && R() < 0.4 ? 'giant' : R() < 0.3 ? 'silver' : R() < 0.5 ? 'twisted' : 'oak';
    const t = tree(kind, i + seed * 10, kind === 'giant' ? 0.8 + R() * 0.5 : 1.3 + R() * 0.8);
    t.position.set(Math.cos(a) * d, 0, Math.sin(a) * d);
    t.rotation.y = R() * TAU;
    g.add(t);
    trees.push(t);
  }
  // undergrowth: ferns and glowing flowers
  const fern = std(night ? 0x1e3a24 : 0x3f7a3a, { flat: true });
  for (let i = 0; i < 80; i++) {
    const a = R() * TAU, d = 2 + R() * radius;
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.4 + R() * 0.4, 0.5 + R() * 0.5, 5), fern);
    f.position.set(Math.cos(a) * d, 0.2, Math.sin(a) * d);
    g.add(f);
  }
  const flowers = F.particles({ count: 160, mode: 'float', center: [0, 0.25, 0], box: [radius * 1.6, 0.3, radius * 1.6], color: 0x9ad8ff, color2: 0xffa0e0, size: 0.18, swirl: 0.05, seed: seed + 3 });
  g.add(flowers);
  const motes = F.particles({ count: 260, mode: 'float', center: [0, 2.5, 0], box: [radius * 1.4, 5, radius * 1.4], color: night ? 0x80ffb0 : 0xfff0b0, size: 0.08, swirl: 0.6, seed: seed + 4 });
  g.add(motes);
  return { group: g, trees, flowers, motes };
}

// glowing mushrooms
export function mushroom(s = 1, color = 0x9a6ad0) {
  const g = new THREE.Group();
  cyl(0.08 * s, 0.12 * s, 0.6 * s, std(0xe8e0d0), 0, 0.3 * s, 0, g, 8);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.4 * s, 16, 8, 0, TAU, 0, PI / 2), std(color, { e: color, ei: 0.6 }));
  cap.position.y = 0.55 * s;
  cap.scale.y = 0.6;
  g.add(cap);
  return g;
}

export function pillarStone(h = 2.2, leaf = true) {
  const g = new THREE.Group();
  const m = std(0xffffff, { map: stoneTex('#9a968a', '#5a564e', { rows: 6, cols: 2, repeat: [1, 2] }), flat: true });
  const L = cyl(0.35, 0.42, h, m, -0.18, h / 2, 0, g, 7);
  const Rr = cyl(0.35, 0.42, h, m, 0.18, h / 2, 0, g, 7);
  L.scale.x = 0.55; Rr.scale.x = 0.55;
  if (leaf) {
    const d = F.decal(canvasTex(128, 128, (c, w) => { c.strokeStyle = '#d8e8ff'; c.shadowColor = '#bfe0ff'; c.shadowBlur = 10; c.lineWidth = 6; c.beginPath(); c.moveTo(w / 2, 14); c.quadraticCurveTo(w - 20, w / 2, w / 2, w - 14); c.quadraticCurveTo(20, w / 2, w / 2, 14); c.moveTo(w / 2, 14); c.lineTo(w / 2, w - 14); c.stroke(); }), 0.45, { flat: false, opacity: 1 });
    d.position.set(0, h * 0.7, 0.42);
    g.add(d);
    g.userData.leafMark = d;
  }
  g.userData.halves = [L, Rr];
  return g;
}

export function silverLeaf(s = 0.25) {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.5);
  shape.quadraticCurveTo(0.42, 0, 0, 0.5);
  shape.quadraticCurveTo(-0.42, 0, 0, -0.5);
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.03, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 });
  g.center();
  const m = new THREE.Mesh(g, std(0xdfe8f0, { m: 0.95, r: 0.18, e: 0x8ab8ff, ei: 0.4 }));
  m.scale.setScalar(s);
  const grp = new THREE.Group();
  grp.add(m);
  const gl = F.glow(0xbfe0ff, s * 3, 0.6);
  grp.add(gl);
  grp.userData.glow = gl;
  return grp;
}

// ---------------------------------------------------------------- dark fortress, canyon, ruins, lonely tower

export function fortress(scene, { center = [0, 0, 0], color = 0x15131a, flames = false, scale = 1 } = {}) {
  const g = new THREE.Group();
  g.position.set(...center);
  g.scale.setScalar(scale);
  scene.add(g);
  const m = std(color, { flat: true, r: 0.9 });
  const R = rng(66);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU;
    const d = i === 0 ? 0 : 6 + R() * 4;
    const h = i === 0 ? 34 : 14 + R() * 12;
    const t = new THREE.Group();
    t.position.set(Math.cos(a) * d, 0, Math.sin(a) * d);
    cyl(i === 0 ? 2.6 : 1.4, i === 0 ? 3.4 : 1.8, h, m, 0, h / 2, 0, t, 8);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(i === 0 ? 3 : 1.8, h * 0.35, 8), m);
    sp.position.y = h + h * 0.17;
    t.add(sp);
    for (let k = 0; k < 4; k++) {
      const wnd = box(0.3, 1.0, 0.1, std(0x1a0a10, { e: 0xff3a4a, ei: 0.6 + R() }), 0, h * (0.4 + k * 0.12), (i === 0 ? 2.65 : 1.45), t);
      wnd.rotation.y = 0;
    }
    g.add(t);
  }
  box(22, 8, 2, m, 0, 4, 9, g);
  for (let i = 0; i < 9; i++) {
    const mtn = mountain(30 + R() * 30, 14 + R() * 8, i + 70, 0x1e1c24);
    const a = (i / 9) * TAU;
    mtn.position.set(Math.cos(a) * (28 + R() * 10), -2, Math.sin(a) * (28 + R() * 10) - 10);
    if (Math.sin(a) > 0.3) mtn.visible = false; // keep the view from the front open
    g.add(mtn);
  }
  const out = { group: g, flames: [] };
  if (flames) {
    for (let i = 0; i < 6; i++) {
      const bowl = new THREE.Group();
      bowl.position.set(-10 + i * 4, 8.2, 9.8);
      cyl(0.5, 0.25, 0.4, std(0x2a2a2e, { m: 0.7 }), 0, 0, 0, bowl, 10);
      const f = F.particles({ count: 30, mode: 'rise', center: [0, 0.2, 0], box: [0.5, 0.1, 0.5], color: 0xd8e8ff, color2: 0x8ab0ff, size: 0.5, life: 1, vel: [0, 1.2, 0], seed: i + 3 });
      bowl.add(f);
      g.add(bowl);
      out.flames.push(f);
    }
  }
  return out;
}

export function canyon(scene, { center = [0, 0, 0], length = 60 } = {}) {
  const g = new THREE.Group();
  g.position.set(...center);
  scene.add(g);
  const floor = terrain({ size: 80, seg: 40, color: 0x4a443e, color2: 0x3a3630, height: (x, z) => fbm(x * 0.2, z * 0.2, 2) * 0.4 });
  g.add(floor);
  const R = rng(12);
  for (let i = 0; i < 40; i++) {
    for (const s of [1, -1]) {
      const r = rock(2 + R() * 2.5, i * 2 + (s > 0 ? 1 : 0), 0x5a544c);
      r.position.set(s * (3.2 + R() * 1.5), 1 + R() * 6, -length / 2 + (i / 40) * length);
      r.scale.y = 1.6 + R();
      g.add(r);
    }
  }
  return { group: g };
}

export function lonelyTower(scene, { center = [0, 0, 0] } = {}) {
  const g = new THREE.Group();
  g.position.set(...center);
  scene.add(g);
  const t = towerMesh({ r: 2.4, h: 18, wall: 0x3a3842, roof: 0x1a1820, seed: 99, windows: 5 });
  g.add(t);
  const ground = terrain({ size: 200, seg: 50, color: 0x2a2a2e, color2: 0x1e1e22, height: (x, z) => fbm(x * 0.05, z * 0.05, 3) * 3 * clamp((Math.hypot(x, z) - 6) / 15) });
  g.add(ground);
  // two worn statues
  for (const s of [1, -1]) {
    const st = new THREE.Group();
    st.position.set(s * 2.4, 0, 4.5);
    const sm = std(0x5a5858, { flat: true });
    box(0.9, 0.5, 0.9, sm, 0, 0.25, 0, st);
    cyl(0.32, 0.45, 2.0, sm, 0, 1.5, 0, st, 8);
    sph(0.32, sm, 0, 2.75, 0, st, 8, 6);
    g.add(st);
  }
  for (let i = 0; i < 12; i++) {
    const tr = tree('dead', i + 300, 1.4);
    const a = (i / 12) * TAU;
    tr.position.set(Math.cos(a) * (18 + hash(i) * 20), 0, Math.sin(a) * (18 + hash(i) * 20));
    g.add(tr);
  }
  return { group: g, tower: t };
}

// the golden watch
export function goldenWatch(s = 0.3) {
  const g = new THREE.Group();
  const gold = std(0xd8a838, { m: 1, r: 0.25, e: 0x6a4a10, ei: 0.3 });
  const caseM = new THREE.Mesh(new THREE.CylinderGeometry(s, s, s * 0.22, 48), gold);
  caseM.rotation.x = PI / 2;
  g.add(caseM);
  const face = new THREE.Mesh(new THREE.CircleGeometry(s * 0.9, 48), new THREE.MeshStandardMaterial({
    map: canvasTex(256, 256, (c, w) => {
      c.fillStyle = '#f4ead2'; c.beginPath(); c.arc(w / 2, w / 2, w / 2, 0, TAU); c.fill();
      c.strokeStyle = '#6a4a1a'; c.lineWidth = 3;
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * w * 0.4, w / 2 + Math.sin(a) * w * 0.4); c.lineTo(w / 2 + Math.cos(a) * w * 0.46, w / 2 + Math.sin(a) * w * 0.46); c.stroke(); }
      for (let i = 0; i < 6; i++) { const a = -PI / 2 + (i / 6) * TAU; drawSymbol(c, i, w / 2 + Math.cos(a) * w * 0.28, w / 2 + Math.sin(a) * w * 0.28, 16, '#8a6a2a', 0.1); }
    }), roughness: 0.4, emissive: 0xffc060, emissiveIntensity: 0,
  }));
  face.position.z = s * 0.115;
  g.add(face);
  const handM = std(0x2a1a0a, { m: 0.6 });
  const hands = [];
  for (const [len, w] of [[0.55, 0.05], [0.75, 0.035]]) {
    const hg = new THREE.Group();
    hg.position.z = s * 0.13;
    const hm = new THREE.Mesh(new THREE.BoxGeometry(s * w, s * len, s * 0.02), handM);
    hm.position.y = (s * len) / 2;
    hg.add(hm);
    g.add(hg);
    hands.push(hg);
  }
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(s * 0.1, s * 0.1, s * 0.15, 16), gold);
  knob.position.y = s * 1.05;
  g.add(knob);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(s * 0.12, s * 0.025, 8, 20), gold);
  ring.position.y = s * 1.2;
  g.add(ring);
  // lid (hinged at the left)
  const lid = new THREE.Group();
  lid.position.set(-s, 0, s * 0.12);
  const lm = new THREE.Mesh(new THREE.CylinderGeometry(s, s, s * 0.05, 48), gold);
  lm.rotation.x = PI / 2;
  lm.position.x = s;
  lid.add(lm);
  g.add(lid);
  const gl = F.glow(0xffc860, s * 5, 0);
  g.add(gl);
  g.userData = { hands, face, lid, glow: gl, gold };
  return g;
}

// a black (or painted) carriage with four wheels
export function carriage({ color = 0x0c0b10, trim = 0x6a5a3a, scale = 1 } = {}) {
  const g = new THREE.Group();
  const body = std(color, { r: 0.4, m: 0.3 });
  const tm = std(trim, { m: 0.7, r: 0.35 });
  box(1.5, 1.3, 2.4, body, 0, 1.35, 0, g);
  box(1.6, 0.1, 2.5, tm, 0, 2.05, 0, g);
  box(1.3, 0.2, 2.2, body, 0, 2.15, 0, g);
  for (const s of [1, -1]) {
    box(0.04, 0.55, 0.8, std(0x2a2a3a, { e: 0x3a2a1a, ei: 0.2, r: 0.2 }), s * 0.76, 1.55, 0, g);
    box(0.06, 0.06, 2.5, tm, s * 0.78, 1.0, 0, g);
  }
  const wheels = [];
  const wm = std(0x1a1410, { r: 0.6 });
  for (const [x, z, r] of [[0.85, 0.85, 0.55], [-0.85, 0.85, 0.55], [0.85, -0.85, 0.65], [-0.85, -0.85, 0.65]]) {
    const w = new THREE.Group();
    w.position.set(x, r, z);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.04, 6, 24), wm);
    rim.rotation.y = PI / 2;
    w.add(rim);
    for (let i = 0; i < 6; i++) {
      const sp = box(0.03, r * 2, 0.03, wm, 0, 0, 0, w);
      sp.rotation.x = (i / 6) * PI;
    }
    g.add(w);
    wheels.push(w);
  }
  const lampL = F.glow(0xffc070, 0.5, 0.8);
  lampL.position.set(0.85, 1.9, 1.25);
  g.add(lampL);
  const lampR = F.glow(0xffc070, 0.5, 0.8);
  lampR.position.set(-0.85, 1.9, 1.25);
  g.add(lampR);
  g.scale.setScalar(scale);
  g.userData.wheels = wheels;
  g.roll = (dist) => { for (const w of wheels) w.rotation.x = dist / 0.6; };
  return g;
}

// a painted map of Eldoria on parchment (for Alaric's instruments and the great map)
export function mapTex(size = 1024, { veils = 0 } = {}) {
  return canvasTex(size, Math.round(size * 0.7), (g, w, h) => {
    parchmentBg(g, w, h, 11);
    const R = rng(5);
    g.strokeStyle = 'rgba(70,45,20,0.9)';
    g.lineWidth = 3;
    // coastline
    g.beginPath();
    for (let a = 0; a <= TAU + 0.01; a += 0.15) {
      const r = 0.38 + 0.06 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(a * 7);
      const x = w / 2 + Math.cos(a) * r * w * 0.95, y = h / 2 + Math.sin(a) * r * h * 1.05;
      a === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
    }
    g.stroke();
    // mountains
    g.fillStyle = 'rgba(90,70,50,0.75)';
    for (let i = 0; i < 26; i++) {
      const x = w * (0.25 + R() * 0.2), y = h * (0.2 + R() * 0.25);
      g.beginPath(); g.moveTo(x - 9, y + 8); g.lineTo(x, y - 10); g.lineTo(x + 9, y + 8); g.fill();
    }
    // forests
    g.fillStyle = 'rgba(50,80,40,0.7)';
    for (let i = 0; i < 60; i++) { const x = w * (0.55 + R() * 0.18), y = h * (0.55 + R() * 0.2); g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill(); }
    // river
    g.strokeStyle = 'rgba(40,80,140,0.8)';
    g.lineWidth = 4;
    g.beginPath(); g.moveTo(w * 0.35, h * 0.4); g.bezierCurveTo(w * 0.45, h * 0.6, w * 0.4, h * 0.7, w * 0.52, h * 0.85); g.stroke();
    // towers and labels
    g.fillStyle = 'rgba(60,35,15,0.95)';
    g.font = `italic ${Math.round(w * 0.022)}px "EB Garamond", serif`;
    g.textAlign = 'center';
    for (const [x, y, n] of [[0.42, 0.52, 'Valley of Light'], [0.63, 0.6, 'Enchanted Forest'], [0.33, 0.3, 'Crystal Mountains'], [0.78, 0.38, 'The East'], [0.22, 0.66, 'Western Passage'], [0.5, 0.22, 'Forgotten Kingdom']]) {
      g.fillText(n, x * w, y * h);
      g.fillRect(x * w - 3, y * h + 6, 6, 6);
    }
    g.font = `${Math.round(w * 0.045)}px Cinzel, serif`;
    g.fillText('ELDORIA', w / 2, h * 0.1);
    // compass
    g.strokeStyle = 'rgba(70,45,20,0.9)';
    g.lineWidth = 2;
    g.beginPath(); g.arc(w * 0.88, h * 0.82, w * 0.04, 0, TAU); g.stroke();
    g.beginPath(); g.moveTo(w * 0.88, h * 0.82 - w * 0.06); g.lineTo(w * 0.88, h * 0.82 + w * 0.06); g.moveTo(w * 0.82, h * 0.82); g.lineTo(w * 0.94, h * 0.82); g.stroke();
    // scraps of parchment hiding places
    for (let i = 0; i < veils; i++) {
      const x = w * (0.15 + R() * 0.65), y = h * (0.15 + R() * 0.6), s = w * (0.07 + R() * 0.05);
      g.save(); g.translate(x, y); g.rotate((R() - 0.5) * 0.8);
      g.fillStyle = '#cdb88a'; g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 8;
      g.fillRect(-s / 2, -s / 2.6, s, s / 1.3);
      g.restore();
    }
  });
}

// Malvek's dark chamber: black stone, a black instrument, red light
export function lair(parent) {
  const g = new THREE.Group();
  parent.add(g);
  const st = std(0xffffff, { map: stoneTex('#2a2630', '#100e14', { rows: 10, cols: 6, seed: 61, repeat: [6, 2] }) });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 8, 32, 1, true), std(0xffffff, { map: st.map, side: THREE.BackSide }));
  wall.position.y = 4;
  g.add(wall);
  const fl = new THREE.Mesh(new THREE.CircleGeometry(7, 32), std(0x18161c, { r: 0.5, m: 0.3 }));
  fl.rotation.x = -PI / 2;
  g.add(fl);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    const p = cyl(0.3, 0.45, 8, std(0x141218), Math.cos(a) * 6.2, 4, Math.sin(a) * 6.2, g, 6);
    p.castShadow = false;
  }
  // the instrument: a black disc on a stand with rings
  const inst = new THREE.Group();
  inst.position.set(0, 0, 0);
  cyl(0.15, 0.4, 1.0, std(0x0e0c12, { m: 0.6, r: 0.3 }), 0, 0.5, 0, inst, 8);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.06, 48), std(0x050407, { m: 0.9, r: 0.15 }));
  disc.position.y = 1.05;
  inst.add(disc);
  const ringM = std(0x3a2a3a, { m: 0.8, r: 0.3, e: 0x4a1020, ei: 0.4 });
  const rings = [];
  for (let i = 0; i < 2; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.85 + i * 0.12, 0.015, 6, 48), ringM);
    r.position.y = 1.08;
    r.rotation.x = PI / 2;
    inst.add(r);
    rings.push(r);
  }
  const mapDisc = new THREE.Mesh(new THREE.CircleGeometry(0.72, 48), new THREE.MeshBasicMaterial({ map: mapTex(512), transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false }));
  mapDisc.rotation.x = -PI / 2;
  mapDisc.position.y = 1.085;
  inst.add(mapDisc);
  const signal = F.ruby(0.05, { lightPower: 6, lightDist: 6, haloScale: 1 });
  signal.position.set(0.18, 1.12, -0.12);
  inst.add(signal);
  g.add(inst);
  const braziers = [];
  for (const x of [-3, 3]) {
    const b = new THREE.Group();
    b.position.set(x, 0, -3);
    cyl(0.08, 0.1, 1.2, std(0x1a1a1e, { m: 0.6 }), 0, 0.6, 0, b, 6);
    cyl(0.4, 0.2, 0.25, std(0x1a1a1e, { m: 0.6 }), 0, 1.25, 0, b, 10);
    const f = F.particles({ count: 40, mode: 'rise', center: [0, 1.35, 0], box: [0.5, 0.1, 0.5], color: 0xff3a50, color2: 0x8a10ff, size: 0.4, life: 1, vel: [0, 1.0, 0], seed: x > 0 ? 3 : 4 });
    b.add(f);
    const l = new THREE.PointLight(0xff3050, 5, 9, 1.5);
    l.position.y = 1.8;
    b.add(l);
    g.add(b);
    braziers.push(f);
  }
  const mist = F.mist({ center: [0, 0.4, 0], box: [12, 0.8, 12], count: 80, size: 3, opacity: 0.5, seed: 8 });
  g.add(mist);
  g.add(new THREE.HemisphereLight(0x402040, 0x050305, 0.35));
  return { group: g, signal, rings, braziers, mist, inst };
}
