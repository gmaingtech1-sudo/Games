// The cast: stylised characters built from simple shapes, posed procedurally every frame.
import * as THREE from 'three';
import { PI, TAU, clamp, lerp, hash, smooth } from './core.js';
import { ruby as makeRuby, glow } from './fx.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: o.r ?? 0.8, metalness: o.m ?? 0, emissive: o.e ?? 0x000000, emissiveIntensity: o.ei ?? 1, flatShading: !!o.flat, transparent: !!o.opacity, opacity: o.opacity ?? 1, side: o.side ?? THREE.FrontSide });
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; return m; };
const capsule = (r, len, mat) => { const g = new THREE.CapsuleGeometry(r, len, 6, 12); g.translate(0, -len / 2 - r * 0.4, 0); return mesh(g, mat); };

const BODIES = {
  kid: { leg: 0.62, torso: 0.4, headR: 0.215, shoulder: 0.19, arm: 0.24, fore: 0.22, hip: 0.085, bodyR: 0.16, limb: 0.058, neck: 0.05 },
  adult: { leg: 0.9, torso: 0.56, headR: 0.165, shoulder: 0.23, arm: 0.31, fore: 0.29, hip: 0.1, bodyR: 0.185, limb: 0.062, neck: 0.07 },
  tall: { leg: 1.0, torso: 0.62, headR: 0.16, shoulder: 0.22, arm: 0.34, fore: 0.32, hip: 0.1, bodyR: 0.17, limb: 0.058, neck: 0.09 },
};

export class Humanoid {
  constructor(o) {
    this.o = o;
    const B = (this.B = { ...BODIES[o.body || 'kid'], ...(o.dims || {}) });
    this.seed = o.seed ?? 1;
    this.root = new THREE.Group();
    this.root.name = o.name || 'actor';
    const skin = std(o.skin ?? 0xf2c9a6, { r: 0.6 });
    const top = std(o.top ?? 0x2c3e6b);
    const bottom = std(o.bottom ?? 0x3a3a40);
    const shoe = std(o.shoes ?? 0x1e1a18, { r: 0.5 });
    this.mats = { skin, top, bottom, shoe };

    this.hips = new THREE.Group();
    this.hips.position.y = B.leg;
    this.root.add(this.hips);

    // legs
    this.legs = [];
    for (const side of [1, -1]) {
      const hip = new THREE.Group();
      hip.position.set(side * B.hip, 0, 0);
      const thigh = capsule(B.limb * 1.12, B.leg * 0.42, bottom);
      hip.add(thigh);
      const knee = new THREE.Group();
      knee.position.y = -B.leg * 0.5;
      const shin = capsule(B.limb, B.leg * 0.4, bottom);
      knee.add(shin);
      const foot = mesh(new THREE.BoxGeometry(B.limb * 2.1, B.limb * 1.3, B.limb * 3.6), shoe, 0, -B.leg * 0.47, B.limb * 0.7);
      foot.geometry.translate(0, 0, 0);
      knee.add(foot);
      hip.add(knee);
      this.hips.add(hip);
      this.legs.push({ hip, knee });
    }

    // torso
    this.torso = new THREE.Group();
    this.hips.add(this.torso);
    const tg = new THREE.CapsuleGeometry(B.bodyR, B.torso - B.bodyR, 6, 16);
    tg.translate(0, B.torso / 2, 0);
    const torsoMesh = mesh(tg, top);
    torsoMesh.scale.set(1, 1, 0.72);
    this.torso.add(torsoMesh);
    this.torsoMesh = torsoMesh;
    // pelvis / trousers top
    const pel = mesh(new THREE.SphereGeometry(B.bodyR * 0.98, 16, 10), bottom, 0, 0.02, 0);
    pel.scale.set(1.05, 0.7, 0.75);
    this.torso.add(pel);

    // head
    this.neck = new THREE.Group();
    this.neck.position.y = B.torso + B.neck * 0.4;
    this.torso.add(this.neck);
    const neckMesh = mesh(new THREE.CylinderGeometry(B.limb * 0.9, B.limb, B.neck + 0.04, 10), skin, 0, B.neck * 0.3, 0);
    this.neck.add(neckMesh);
    this.head = new THREE.Group();
    this.head.position.y = B.neck;
    this.neck.add(this.head);
    this.buildFace(skin);

    // arms
    this.arms = [];
    for (const side of [1, -1]) {
      const sh = new THREE.Group();
      sh.position.set(side * (B.shoulder + B.limb * 0.3), B.torso - B.bodyR * 0.45, 0);
      const ua = capsule(B.limb * 1.05, B.arm * 0.78, top);
      sh.add(ua);
      const el = new THREE.Group();
      el.position.y = -B.arm;
      const fa = capsule(B.limb * 0.95, B.fore * 0.72, o.sleeves === false ? skin : top);
      el.add(fa);
      const hand = mesh(new THREE.SphereGeometry(B.limb * 1.15, 12, 10), skin, 0, -B.fore - B.limb * 0.6, 0);
      hand.scale.set(0.9, 1.1, 0.75);
      el.add(hand);
      sh.add(el);
      this.torso.add(sh);
      this.arms.push({ sh, el, hand });
    }

    this.addClothes(o);
    this.holding = null;
    this.mouth = 0;
    this.root.traverse((c) => { if (c.isMesh) c.castShadow = true; });
  }

  buildFace(skin) {
    const o = this.o, B = this.B, R = B.headR;
    const skull = mesh(new THREE.SphereGeometry(R, 28, 20), skin, 0, R * 0.95, 0);
    skull.scale.set(o.headW ?? 1, 1, o.headD ?? 0.98);
    this.head.add(skull);
    this.skull = skull;
    const cy = R * 0.95;
    this.faceY = cy;
    if (o.faceless) {
      const dark = mesh(new THREE.SphereGeometry(R * 0.86, 20, 14), std(0x050307, { r: 1 }), 0, cy - R * 0.05, R * 0.25);
      this.head.add(dark);
      this.eyes = [];
      if (o.glowEyes) {
        for (const s of [1, -1]) {
          const e = glow(o.glowEyes, R * 0.7, 1);
          e.position.set(s * R * 0.3, cy + R * 0.02, R * 1.05);
          this.head.add(e);
          const d = mesh(new THREE.SphereGeometry(R * 0.06, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(o.glowEyes).multiplyScalar(3) }), s * R * 0.3, cy + R * 0.02, R * 1.0);
          this.head.add(d);
          this.eyes.push({ g: d });
        }
      }
      this.brows = [];
      this.mouthMesh = null;
      return;
    }
    // eyes
    const white = std(0xffffff, { r: 0.3 });
    const iris = std(o.eyes ?? 0x3a78c8, { r: 0.3 });
    const pupil = std(0x080808, { r: 0.2 });
    const eyeR = R * (o.eyeScale ?? 0.2);
    this.eyes = [];
    for (const s of [1, -1]) {
      const g = new THREE.Group();
      g.position.set(s * R * 0.36, cy + R * 0.06, R * 0.8);
      const w = mesh(new THREE.SphereGeometry(eyeR, 16, 12), white);
      w.scale.set(1, 1.15, 0.6);
      g.add(w);
      const ir = mesh(new THREE.SphereGeometry(eyeR * 0.62, 14, 10), o.glowEyes ? new THREE.MeshBasicMaterial({ color: new THREE.Color(o.glowEyes).multiplyScalar(2.5) }) : iris, 0, 0, eyeR * 0.42);
      ir.scale.set(1, 1.1, 0.4);
      g.add(ir);
      const pu = mesh(new THREE.SphereGeometry(eyeR * 0.32, 10, 8), pupil, 0, 0, eyeR * 0.56);
      pu.scale.set(1, 1.1, 0.4);
      g.add(pu);
      const hl = mesh(new THREE.SphereGeometry(eyeR * 0.14, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), eyeR * 0.22, eyeR * 0.28, eyeR * 0.62);
      g.add(hl);
      // eyelid: skin hemisphere that drops for blinks
      const lid = mesh(new THREE.SphereGeometry(eyeR * 1.08, 16, 8, 0, TAU, 0, PI / 2), skin);
      lid.scale.set(1, 1.15, 0.66);
      lid.rotation.x = -PI * 0.55;
      g.add(lid);
      this.head.add(g);
      this.eyes.push({ g, lid, ir });
    }
    // brows
    const browMat = std(o.browColor ?? o.hairColor ?? 0x553322);
    this.brows = [];
    for (const s of [1, -1]) {
      const b = mesh(new THREE.BoxGeometry(R * 0.32, R * 0.065, R * 0.06), browMat, s * R * 0.36, cy + R * 0.36, R * 0.84);
      b.rotation.z = s * 0.08;
      this.head.add(b);
      this.brows.push(b);
    }
    // nose, ears
    const nose = mesh(new THREE.SphereGeometry(R * 0.1, 12, 8), skin, 0, cy - R * 0.1, R * 0.97);
    nose.scale.set(o.noseW ?? 0.9, o.noseL ?? 1, 0.9);
    this.head.add(nose);
    for (const s of [1, -1]) {
      const ear = mesh(new THREE.SphereGeometry(R * 0.16, 10, 8), skin, s * R * 0.97, cy, -R * 0.02);
      ear.scale.set(0.45, 1, 0.7);
      this.head.add(ear);
    }
    // mouth
    const mg = new THREE.Group();
    mg.position.set(0, cy - R * 0.42, R * 0.88);
    const mouth = mesh(new THREE.SphereGeometry(R * 0.13, 14, 8), std(0x5a1f1f, { r: 0.5 }));
    mouth.scale.set(1.25, 0.18, 0.35);
    mg.add(mouth);
    this.head.add(mg);
    this.mouthMesh = mouth;
    if (o.blush) {
      for (const s of [1, -1]) {
        const c = mesh(new THREE.SphereGeometry(R * 0.1, 10, 6), std(0xf09a8a, { opacity: 0.45 }), s * R * 0.55, cy - R * 0.22, R * 0.78);
        c.scale.set(1, 0.6, 0.3);
        this.head.add(c);
      }
    }
  }

  addClothes(o) {
    const B = this.B, R = B.headR, cy = this.faceY;
    const hair = o.hairColor != null ? std(o.hairColor, { r: 0.9 }) : null;
    const H = this.head;
    // ------------------------------------------------------------- hair
    if (hair && o.hair !== 'none') {
      const cap = mesh(new THREE.SphereGeometry(R * 1.07, 28, 16, 0, TAU, 0, o.hair === 'bald' ? PI * 0.28 : PI * 0.36), hair, 0, cy, 0);
      cap.rotation.x = -0.32;
      H.add(cap);
      const back = mesh(new THREE.SphereGeometry(R * 1.06, 24, 16, PI * 0.68, PI * 1.64, 0, PI * 0.62), hair, 0, cy, 0);
      // the gap in this shell is at the front, leaving the face clear
      H.add(back);
      const R2 = (k) => hash(this.seed * 17 + k);
      if (o.hair === 'messy' || o.hair === 'tousled') {
        const n = o.hair === 'messy' ? 16 : 9;
        for (let i = 0; i < n; i++) {
          const a = R2(i) * TAU;
          const el = 0.15 + R2(i + 40) * 0.55;
          const front = i < 5;
          const dir = front
            ? new THREE.Vector3((i - 2) * 0.22, 0.55, 0.9).normalize()
            : new THREE.Vector3(Math.cos(a) * Math.sin(el * PI * 0.7), Math.cos(el * PI * 0.6), Math.sin(a) * Math.sin(el * PI * 0.7) - 0.15).normalize();
          const len = R * (o.hair === 'messy' ? 0.55 : 0.4) * (0.7 + R2(i + 9) * 0.6);
          const g = new THREE.ConeGeometry(R * 0.2, len, 7);
          g.translate(0, len / 2, 0);
          const t = mesh(g, hair);
          t.position.set(0, cy, 0).addScaledVector(dir, R * 0.92);
          const tilt = front ? new THREE.Vector3(dir.x * 0.6, 0.35, 1).normalize() : dir.clone().add(new THREE.Vector3((R2(i + 3) - 0.5) * 0.8, 0.2, (R2(i + 5) - 0.5) * 0.8)).normalize();
          t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tilt);
          H.add(t);
        }
      }
      if (o.hair === 'neat' || o.hair === 'swept') {
        const s = mesh(new THREE.SphereGeometry(R * 0.6, 16, 10), hair, R * 0.25, cy + R * 0.72, R * 0.35);
        s.scale.set(1.5, 0.45, 1.1);
        H.add(s);
      }
      if (o.hair === 'ponytail') {
        const fr = mesh(new THREE.SphereGeometry(R * 0.7, 16, 10), hair, 0, cy + R * 0.62, R * 0.42);
        fr.scale.set(1.45, 0.45, 0.9);
        H.add(fr);
        const tie = mesh(new THREE.TorusGeometry(R * 0.12, R * 0.04, 6, 12), std(0x8a2a3a), 0, cy + R * 0.3, -R * 1.05);
        H.add(tie);
        this.pony = new THREE.Group();
        this.pony.position.set(0, cy + R * 0.3, -R * 1.08);
        for (let i = 0; i < 4; i++) {
          const p = mesh(new THREE.SphereGeometry(R * (0.24 - i * 0.03), 10, 8), hair, 0, -i * R * 0.24, -i * R * 0.1);
          p.scale.set(1, 1.3, 1);
          this.pony.add(p);
        }
        H.add(this.pony);
      }
      if (o.hair === 'long') {
        const l = mesh(new THREE.CylinderGeometry(R * 0.95, R * 1.1, R * 2.2, 16, 1, true, PI * 0.25, PI * 1.5), hair, 0, cy - R * 0.9, -R * 0.05);
        l.rotation.y = PI;
        l.material.side = THREE.DoubleSide;
        H.add(l);
      }
    }
    // ------------------------------------------------------------- beard
    if (o.beard) {
      const bm = std(o.beardColor ?? o.hairColor ?? 0xdddddd, { r: 1 });
      if (o.beard === 'short') {
        const b = mesh(new THREE.SphereGeometry(R * 0.78, 18, 12, 0, TAU, PI * 0.45, PI * 0.55), bm, 0, cy - R * 0.2, R * 0.12);
        b.scale.set(1.08, 1.15, 1.05);
        H.add(b);
      } else {
        const g = new THREE.ConeGeometry(R * 0.62, R * 2.6, 14);
        g.rotateX(PI);
        const b = mesh(g, bm, 0, cy - R * 1.55, R * 0.55);
        b.rotation.x = 0.18;
        H.add(b);
        const b2 = mesh(new THREE.SphereGeometry(R * 0.74, 16, 10, 0, TAU, PI * 0.4, PI * 0.6), bm, 0, cy - R * 0.2, R * 0.15);
        H.add(b2);
      }
      const mo = mesh(new THREE.SphereGeometry(R * 0.2, 10, 8), bm, 0, cy - R * 0.27, R * 0.92);
      mo.scale.set(1.7, 0.45, 0.6);
      H.add(mo);
      if (this.mouthMesh) this.mouthMesh.parent.position.y -= R * 0.02;
    }
    // ------------------------------------------------------------- outfit details
    const T = this.torso;
    if (o.collar) {
      const c = mesh(new THREE.CylinderGeometry(B.limb * 1.7, B.limb * 2.3, 0.06, 14, 1, true), std(o.collar), 0, B.torso + 0.0, 0.0);
      c.material.side = THREE.DoubleSide;
      T.add(c);
    }
    if (o.tie) {
      const tie = mesh(new THREE.BoxGeometry(0.045, B.torso * 0.55, 0.02), std(o.tie), 0, B.torso * 0.66, B.bodyR * 0.72);
      tie.rotation.z = o.crookedTie ? 0.18 : 0;
      T.add(tie);
    }
    if (o.backpack) {
      const bp = mesh(new THREE.BoxGeometry(B.bodyR * 1.7, B.torso * 0.62, B.bodyR * 0.8), std(o.backpack, { r: 0.7 }), 0, B.torso * 0.55, -B.bodyR * 0.95);
      T.add(bp);
      for (const s of [1, -1]) {
        const st = mesh(new THREE.TorusGeometry(B.bodyR * 0.55, 0.012, 4, 12, PI), std(0x222222), s * B.bodyR * 0.5, B.torso * 0.62, 0);
        st.rotation.y = PI / 2;
        T.add(st);
      }
    }
    if (o.satchel) {
      const sa = mesh(new THREE.BoxGeometry(0.2, 0.15, 0.07), std(o.satchel, { r: 0.6 }), B.bodyR * 1.05, 0.02, 0.05);
      T.add(sa);
      const strap = mesh(new THREE.TorusGeometry(B.torso * 0.62, 0.014, 4, 24), std(0x4a2f1a), 0, B.torso * 0.48, 0);
      strap.rotation.set(0, PI / 2, 0.75);
      strap.scale.set(1, 1, 0.9);
      T.add(strap);
    }
    if (o.waistcoat) {
      const w = mesh(new THREE.CylinderGeometry(B.bodyR * 0.75, B.bodyR * 0.9, B.torso * 0.6, 14, 1, true, -0.6, 1.2), std(o.waistcoat), 0, B.torso * 0.5, 0);
      w.position.z = 0.01;
      w.scale.set(1, 1, 0.95);
      w.material.side = THREE.DoubleSide;
      T.add(w);
    }
    // long coat / robe skirt hanging from the waist
    if (o.robe || o.coat) {
      const len = o.robe ? B.leg * 0.98 : B.leg * 0.62;
      const g = new THREE.CylinderGeometry(B.bodyR * 1.05, B.bodyR * (o.robe ? 1.9 : 1.55), len, 20, 6, true, o.coat ? PI * 0.12 : 0, o.coat ? PI * 1.76 : TAU);
      g.translate(0, -len / 2 + 0.06, 0);
      const skirt = mesh(g, std(o.robe || o.coat, { side: THREE.DoubleSide }));
      if (o.coat) skirt.rotation.y = PI;
      skirt.scale.z = 0.8;
      this.hips.add(skirt);
      this.skirt = skirt;
      this.skirtLen = len;
    }
    if (o.cloak) {
      const len = B.leg + B.torso * 0.95;
      const g = new THREE.CylinderGeometry(B.shoulder * 1.15, B.bodyR * 2.6, len, 18, 6, true, PI * 0.55, PI * 0.9);
      g.translate(0, -len / 2, 0);
      const cl = mesh(g, std(o.cloak, { side: THREE.DoubleSide, r: 0.9 }));
      cl.rotation.y = PI * 1.0;
      cl.position.set(0, B.torso * 0.98, -0.02);
      cl.scale.z = 0.75;
      T.add(cl);
      this.cloakMesh = cl;
      if (o.highCollar) {
        const hc = mesh(new THREE.CylinderGeometry(B.headR * 1.15, B.limb * 2.6, B.headR * 1.2, 16, 1, true, PI * 0.25, PI * 1.5), std(o.cloak, { side: THREE.DoubleSide }), 0, B.torso + B.headR * 0.45, -0.02);
        hc.rotation.y = PI;
        T.add(hc);
      }
    }
    if (o.hood) {
      const hd = mesh(new THREE.SphereGeometry(R * 1.32, 22, 14, PI * 0.72, PI * 1.56, 0, PI * 0.72), std(o.hood, { side: THREE.DoubleSide, r: 0.95 }), 0, this.faceY + R * 0.12, -R * 0.12);
      hd.scale.set(1, 1.08, 1.1);
      this.head.add(hd);
      this.hoodMesh = hd;
    }
    if (o.clasp) {
      const cl = mesh(new THREE.TorusGeometry(0.035, 0.012, 6, 14, PI * 1.6), std(0xd8dde6, { m: 0.9, r: 0.25 }), B.shoulder * 0.55, B.torso * 0.9, B.bodyR * 0.75);
      cl.rotation.z = 0.6;
      T.add(cl);
      const head = mesh(new THREE.SphereGeometry(0.018, 8, 6), std(0xd8dde6, { m: 0.9, r: 0.25 }), B.shoulder * 0.55 + 0.03, B.torso * 0.93, B.bodyR * 0.78);
      T.add(head);
      this.claspMesh = cl;
    }
    if (o.hat === 'wizard') {
      const hg = new THREE.ConeGeometry(R * 1.1, R * 2.6, 18);
      const h = mesh(hg, std(o.hatColor ?? 0x24305a), 0, cy + R * 1.9, -R * 0.1);
      h.rotation.x = -0.15;
      H.add(h);
      const brim = mesh(new THREE.CylinderGeometry(R * 1.9, R * 1.9, 0.02, 24), std(o.hatColor ?? 0x24305a), 0, cy + R * 0.62, 0);
      H.add(brim);
    }
    if (o.staff) {
      const st = new THREE.Group();
      const pole = mesh(new THREE.CylinderGeometry(0.022, 0.028, 1.75, 8), std(0x5a3b22, { r: 0.7 }), 0, 0.2, 0);
      st.add(pole);
      const knot = mesh(new THREE.TorusGeometry(0.06, 0.02, 6, 12), std(0x5a3b22), 0, 1.1, 0);
      st.add(knot);
      const crystal = mesh(new THREE.OctahedronGeometry(0.06, 0), std(o.staff, { e: o.staff, ei: 1.5, r: 0.2, flat: true }), 0, 1.13, 0);
      crystal.scale.y = 1.6;
      st.add(crystal);
      const gl = glow(o.staff, 0.5, 0.8);
      gl.position.y = 1.13;
      st.add(gl);
      st.position.y = -this.B.fore - this.B.limb * 0.6;
      this.arms[1].el.add(st);
      this.staff = { group: st, crystal, glow: gl };
    }
    if (o.stick) {
      const st = mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.9, 8), std(0x3b2414), 0, -this.B.fore - 0.45 + 0.05, 0.02);
      this.arms[1].el.add(st);
      const handle = mesh(new THREE.TorusGeometry(0.05, 0.016, 6, 10, PI), std(0x3b2414), 0.05, -this.B.fore + 0.02, 0.02);
      handle.rotation.z = PI;
      this.arms[1].el.add(handle);
    }
  }

  // give the actor a ruby in one hand (side 0 = left, 1 = right)
  holdRuby(side = 1, size = 0.07, opts = {}) {
    const r = makeRuby(size, { lightPower: 1.0, lightDist: 4, haloScale: 0.6, ...opts });
    r.position.set(0, -this.B.fore - this.B.limb * 1.6, this.B.limb * 0.5);
    this.arms[side].el.add(r);
    this.holding = r;
    return r;
  }

  handWorld(side = 1, v = new THREE.Vector3()) {
    return this.arms[side].hand.getWorldPosition(v);
  }

  headWorld(v = new THREE.Vector3()) {
    return this.head.localToWorld(v.set(0, this.faceY, 0));
  }

  // p: { walk (phase in cycles), stride, run, armL/armR [x,y,z], elbowL/elbowR, head [yaw,pitch], lean, crouch,
  //      fall (0..1 lying on back), kneel, mouth, brow (-1 worried .. 1 angry), surprise, eyesClosed, look [yaw,pitch] for eyes,
  //      twist, sway }
  update(t, p = {}) {
    const B = this.B;
    const s = this.seed;
    const stride = p.stride ?? (p.run ? 1.2 : 0.8);
    const walking = p.walk != null;
    const ph = walking ? p.walk * TAU : 0;
    const breathe = Math.sin(t * 1.7 + s) * 0.012;
    const crouch = p.crouch ?? 0;
    const kneel = p.kneel ?? 0;

    // legs
    const [L, Rr] = this.legs;
    if (walking) {
      const a = Math.sin(ph) * 0.55 * stride;
      L.hip.rotation.x = -a;
      Rr.hip.rotation.x = a;
      L.knee.rotation.x = Math.max(0, Math.sin(ph + 1.6)) * 0.9 * stride;
      Rr.knee.rotation.x = Math.max(0, Math.sin(ph + 1.6 + PI)) * 0.9 * stride;
    } else {
      L.hip.rotation.x = -crouch * 0.9 - kneel * 1.4;
      Rr.hip.rotation.x = -crouch * 0.9 + kneel * 0.2;
      L.knee.rotation.x = crouch * 1.6 + kneel * 1.5;
      Rr.knee.rotation.x = crouch * 1.6 + kneel * 2.2;
    }
    L.hip.rotation.z = (p.legSpread ?? 0) * 0.3;
    Rr.hip.rotation.z = -(p.legSpread ?? 0) * 0.3;
    const bob = walking ? Math.abs(Math.cos(ph)) * 0.035 * stride : 0;
    const drop = crouch * B.leg * 0.35 + kneel * B.leg * 0.42;
    this.hips.position.y = B.leg + bob - drop;
    const sit = p.sit ?? 0;
    if (sit > 0) {
      for (const l of this.legs) {
        l.hip.rotation.x = lerp(l.hip.rotation.x, -1.45, sit);
        l.knee.rotation.x = lerp(l.knee.rotation.x, 1.4, sit);
      }
      this.hips.position.y = lerp(this.hips.position.y, p.seat ?? B.leg * 0.8, sit);
    }

    // torso
    this.torso.rotation.x = (p.lean ?? 0) + (p.run ? 0.25 : 0) + crouch * 0.35 + breathe * 0.5;
    this.torso.rotation.y = (p.twist ?? 0) + (walking ? Math.sin(ph) * 0.08 : 0);
    this.torso.rotation.z = (p.sway ?? 0) + Math.sin(t * 0.9 + s) * 0.015;
    this.torsoMesh.scale.y = 1 + breathe;

    // arms
    const [AL, AR] = this.arms;
    const swing = walking ? Math.sin(ph) * 0.45 * stride : 0;
    const idleL = [swing + Math.sin(t * 1.1 + s) * 0.03, 0, 0.12];
    const idleR = [-swing + Math.sin(t * 1.2 + s + 1) * 0.03, 0, -0.12];
    const aL = p.armL ?? idleL, aR = p.armR ?? idleR;
    AL.sh.rotation.set(aL[0], aL[1], aL[2]);
    AR.sh.rotation.set(aR[0], aR[1], aR[2]);
    AL.el.rotation.x = -(p.elbowL ?? (walking ? 0.35 : 0.15));
    AR.el.rotation.x = -(p.elbowR ?? (walking ? 0.35 : 0.15));

    // head
    const hd = p.head ?? [0, 0];
    this.neck.rotation.y = hd[0] * 0.4;
    this.head.rotation.y = hd[0] * 0.6 + Math.sin(t * 0.7 + s) * 0.03;
    this.head.rotation.x = hd[1] + Math.sin(t * 0.9 + s) * 0.02 - (p.run ? 0.15 : 0);
    this.head.rotation.z = hd[2] ?? 0;

    // whole body
    const fall = p.fall ?? 0;
    this.root.rotation.x = -fall * PI * 0.5;
    this.root.position.y = (p.y ?? this.root.position.y);
    if (fall > 0) this.hips.position.y = lerp(this.hips.position.y, B.leg * 0.35, fall);

    // skirt sways a little with the legs
    if (this.skirt) {
      this.skirt.rotation.x = walking ? Math.sin(ph * 2) * 0.03 : 0;
      this.skirt.scale.x = 1 + (walking ? Math.abs(Math.sin(ph)) * 0.08 : 0) + crouch * 0.2;
    }
    if (this.cloakMesh) this.cloakMesh.rotation.x = (walking ? 0.12 + Math.sin(ph * 2) * 0.03 : 0.03) + (p.cloakLift ?? 0) + Math.sin(t * 1.3 + s) * 0.02;
    if (this.pony) this.pony.rotation.x = walking ? Math.sin(ph * 2) * 0.15 + 0.1 : Math.sin(t * 1.4) * 0.05;

    // face
    const blinkCycle = (t * 0.31 + hash(s) * 3) % 1;
    const blink = blinkCycle < 0.035 ? 1 : 0;
    const closed = Math.max(p.eyesClosed ?? 0, blink);
    const sur = p.surprise ?? 0;
    for (const e of this.eyes) {
      if (e.lid) {
        e.lid.rotation.x = -PI * (0.55 - closed * 1.05 + sur * 0.08);
        e.g.scale.setScalar(1 + sur * 0.15);
      }
      if (p.look && e.ir) {
        e.g.rotation.y = p.look[0];
        e.g.rotation.x = p.look[1];
      }
    }
    const brow = p.brow ?? 0;
    this.brows.forEach((b, i) => {
      const side = i === 0 ? 1 : -1;
      b.rotation.z = side * (0.08 - brow * 0.35);
      b.position.y = this.faceY + this.B.headR * (0.36 + sur * 0.1 - Math.abs(brow) * 0.03);
    });
    if (this.mouthMesh) {
      const m = clamp(p.mouth ?? this.mouth, 0, 1);
      this.mouthMesh.scale.set(1.25 - m * 0.25 + (p.smile ?? 0) * 0.3, 0.18 + m * 0.85 + sur * 0.3, 0.35);
    }
    if (this.staff) {
      const k = p.staffGlow ?? 0.6;
      this.staff.crystal.material.emissiveIntensity = 0.5 + k * 2.5;
      this.staff.glow.material.opacity = Math.min(1, k) * 0.6;
      this.staff.glow.scale.setScalar(0.25 + Math.min(k, 2) * 0.35);
    }
    if (this.holding) this.holding.set(t, p.ruby ?? 1);
  }
}

// ---------------------------------------------------------------- the cast

export const leo = (o = {}) => new Humanoid({
  name: 'Leo', body: 'kid', seed: 3, skin: 0xf6d2b8, hairColor: 0xc4471c, browColor: 0xa83a18, hair: 'messy', eyes: 0x2f7fe0,
  top: o.coat ? 0x5a4632 : 0x26365e, bottom: 0x3d3f46, collar: 0xf2f2f2, tie: 0x8a1c24, blush: true, eyeScale: 0.21, ...o,
});
export const oliver = (o = {}) => new Humanoid({
  name: 'Oliver', body: 'kid', seed: 8, skin: 0xe9b991, hairColor: 0x5b3a22, hair: 'tousled', eyes: 0x5a3b1e,
  top: 0x26365e, bottom: 0x3d3f46, collar: 0xf2f2f2, tie: 0x8a1c24, crookedTie: true, backpack: 0x3f6a3a, eyeScale: 0.2, headW: 1.05,
  dims: { bodyR: 0.17 }, ...o,
});
export const emma = (o = {}) => new Humanoid({
  name: 'Emma', body: 'kid', seed: 13, skin: 0xf0c7a8, hairColor: 0x3b2416, hair: 'ponytail', eyes: 0x4e7a3a,
  top: 0x2f6b56, bottom: 0x6b4a32, satchel: 0x8a5a32, blush: true, eyeScale: 0.2, dims: { bodyR: 0.15, shoulder: 0.175 }, ...o,
});
export const alaric = (o = {}) => new Humanoid({
  name: 'Alaric', body: 'adult', seed: 21, skin: 0xe8c3a4, hairColor: 0xd4d7da, hair: 'swept', beard: 'short', beardColor: 0xeeeeee,
  browColor: 0xcfd2d6, eyes: 0x4a6f8a, eyeScale: 0.17, noseL: 1.3,
  top: o.eldoria ? 0x2a3f5c : 0x2b2b33, bottom: 0x2b2b33, robe: o.eldoria ? 0x2a3f5c : null, coat: o.eldoria ? null : 0x23232b,
  waistcoat: o.eldoria ? null : 0x6a4a2c, collar: o.eldoria ? 0x3a5274 : 0xeeeeee,
  staff: o.eldoria ? 0x6fb0ff : null, stick: !o.eldoria, ...o,
});
export const malvek = (o = {}) => new Humanoid({
  name: 'Malvek', body: 'tall', seed: 31, skin: 0xdcd5d2, hairColor: 0x15141a, hair: 'swept', eyes: 0x9aa8b8, eyeScale: 0.15,
  headW: 0.9, noseL: 1.4, noseW: 0.7, top: 0x121118, bottom: 0x0e0d12, coat: 0x121118, cloak: 0x0b0a10, highCollar: true, clasp: true, ...o,
});
export const hoodedMalvek = () => new Humanoid({
  name: 'Malvek', body: 'tall', seed: 31, skin: 0x0a0a0a, faceless: true, glowEyes: 0xff2030, top: 0x0b0a10, bottom: 0x0b0a10,
  robe: 0x0b0a10, cloak: 0x07060a, hood: 0x0b0a10,
});
export const follower = (seed = 41) => new Humanoid({
  name: 'Follower', body: 'adult', seed, skin: 0x0a0a0a, faceless: true, top: 0x16131c, bottom: 0x16131c, robe: 0x16131c,
  cloak: 0x100d14, hood: 0x16131c, clasp: true,
});
export const oldWizard = () => new Humanoid({
  name: 'Guardian', body: 'adult', seed: 51, skin: 0xe2bc9c, hairColor: 0xd8dadc, hair: 'long', beard: 'long', beardColor: 0xe4e4e4,
  browColor: 0xd8dadc, eyes: 0x6a8aa8, eyeScale: 0.16, top: 0x1f3570, bottom: 0x1f3570, robe: 0x1f3570, cloak: 0x162650, staff: 0xffd27a,
});
export const youngWoman = () => new Humanoid({
  name: 'Woman', body: 'adult', seed: 61, skin: 0xf0c8a8, hairColor: 0x7a3a1e, hair: 'long', eyes: 0x3a6a4a, eyeScale: 0.19,
  top: 0xd8c8a0, bottom: 0xd8c8a0, robe: 0xc8b48a, cloak: 0x6a2a2a, dims: { bodyR: 0.16, shoulder: 0.2 }, blush: true,
});
export const hoodedFigure = () => new Humanoid({
  name: 'Hooded', body: 'adult', seed: 71, skin: 0x0a0a0a, faceless: true, top: 0x2a2236, bottom: 0x2a2236, robe: 0x2a2236, cloak: 0x1e1828, hood: 0x2a2236,
});
export const shadowKing = () => {
  const h = new Humanoid({
    name: 'ShadowKing', body: 'tall', seed: 81, skin: 0x050505, faceless: true, glowEyes: 0x9a6aff, top: 0x050408, bottom: 0x050408,
    robe: 0x050408, cloak: 0x030205, hood: null,
  });
  const crown = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU;
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.22 + (i % 2) * 0.1, 5), std(0x0a0812, { e: 0x3a1a6a, ei: 0.6 }));
    sp.position.set(Math.cos(a) * 0.15, h.faceY + 0.2, Math.sin(a) * 0.15);
    crown.add(sp);
  }
  h.head.add(crown);
  h.root.scale.setScalar(1.5);
  return h;
};

// ---------------------------------------------------------------- Pip

export class Pip {
  constructor() {
    this.root = new THREE.Group();
    const fur = std(0x6dbb4e, { r: 1 });
    const belly = std(0xc4e8a0, { r: 1 });
    this.body = new THREE.Group();
    this.root.add(this.body);
    const b = mesh(new THREE.SphereGeometry(0.16, 20, 16), fur, 0, 0.17, 0);
    b.scale.set(1, 0.95, 0.9);
    this.body.add(b);
    const bl = mesh(new THREE.SphereGeometry(0.12, 16, 12), belly, 0, 0.15, 0.07);
    bl.scale.set(1, 1, 0.7);
    this.body.add(bl);
    this.head = new THREE.Group();
    this.head.position.set(0, 0.33, 0.02);
    this.body.add(this.head);
    const h = mesh(new THREE.SphereGeometry(0.13, 20, 16), fur, 0, 0, 0);
    this.head.add(h);
    const muzzle = mesh(new THREE.SphereGeometry(0.07, 14, 10), belly, 0, -0.035, 0.095);
    muzzle.scale.set(1.2, 0.8, 0.7);
    this.head.add(muzzle);
    const nose = mesh(new THREE.SphereGeometry(0.022, 10, 8), std(0xe0708a, { r: 0.4 }), 0, -0.01, 0.15);
    this.head.add(nose);
    this.eyes = [];
    for (const s of [1, -1]) {
      const eg = new THREE.Group();
      eg.position.set(s * 0.055, 0.03, 0.105);
      const w = mesh(new THREE.SphereGeometry(0.038, 14, 10), std(0xffffff, { r: 0.3 }));
      eg.add(w);
      const ir = mesh(new THREE.SphereGeometry(0.027, 12, 8), std(0x3a2a10, { r: 0.3 }), 0, 0, 0.02);
      ir.scale.z = 0.5;
      eg.add(ir);
      const hl = mesh(new THREE.SphereGeometry(0.009, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), 0.01, 0.012, 0.035);
      eg.add(hl);
      this.head.add(eg);
      this.eyes.push(eg);
    }
    this.mouth = mesh(new THREE.SphereGeometry(0.02, 10, 6), std(0x5a1f1f), 0, -0.07, 0.13);
    this.mouth.scale.set(1.4, 0.3, 0.5);
    this.head.add(this.mouth);
    this.ears = [];
    for (const s of [1, -1]) {
      const eg = new THREE.Group();
      eg.position.set(s * 0.07, 0.09, -0.01);
      const g = new THREE.ConeGeometry(0.045, 0.26, 10);
      g.translate(0, 0.13, 0);
      const e = mesh(g, fur);
      e.scale.z = 0.5;
      eg.add(e);
      const gi = new THREE.ConeGeometry(0.028, 0.2, 8);
      gi.translate(0, 0.12, 0.012);
      const ei = mesh(gi, std(0xf0a0b0));
      ei.scale.z = 0.3;
      eg.add(ei);
      eg.rotation.z = -s * 0.35;
      this.head.add(eg);
      this.ears.push(eg);
    }
    this.wings = [];
    const wm = new THREE.MeshStandardMaterial({ color: 0xe8fff0, emissive: 0x88ffaa, emissiveIntensity: 0.35, transparent: true, opacity: 0.75, side: THREE.DoubleSide, roughness: 0.3 });
    for (const s of [1, -1]) {
      const wg = new THREE.Group();
      wg.position.set(s * 0.06, 0.25, -0.12);
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.quadraticCurveTo(0.12, 0.1, 0.18, 0.02);
      shape.quadraticCurveTo(0.12, -0.04, 0, 0);
      const w = new THREE.Mesh(new THREE.ShapeGeometry(shape), wm);
      w.scale.x = s;
      wg.add(w);
      this.body.add(wg);
      this.wings.push(wg);
    }
    this.tail = new THREE.Group();
    this.tail.position.set(0, 0.1, -0.14);
    for (let i = 0; i < 4; i++) {
      const tp = mesh(new THREE.SphereGeometry(0.06 - i * 0.006, 10, 8), fur, 0, i * 0.05, -i * 0.04);
      this.tail.add(tp);
    }
    this.body.add(this.tail);
    this.limbs = [];
    for (const [x, y, z] of [[0.11, 0.2, 0.06], [-0.11, 0.2, 0.06], [0.07, 0.03, 0.04], [-0.07, 0.03, 0.04]]) {
      const l = mesh(new THREE.CapsuleGeometry(0.025, 0.05, 4, 8), fur, x, y, z);
      this.body.add(l);
      this.limbs.push(l);
    }
    this.glow = glow(0x7aff9a, 0.6, 0);
    this.glow.position.y = 0.2;
    this.root.add(this.glow);
    this.mouthOpen = 0;
  }

  // p: { fly (0..1), mouth, look [yaw,pitch], ears (droop 0..1), glow, flap speed, surprise }
  update(t, p = {}) {
    const fly = p.fly ?? 0;
    const flap = Math.sin(t * (fly > 0 ? 38 : 4)) * (fly > 0 ? 0.9 : 0.15);
    this.wings[0].rotation.y = -0.4 + flap;
    this.wings[1].rotation.y = 0.4 - flap;
    this.body.position.y = fly * (0.05 + Math.sin(t * 5) * 0.04) + (p.hop ? Math.abs(Math.sin(t * 6)) * 0.08 : 0);
    const lk = p.look ?? [0, 0];
    this.head.rotation.y = lk[0] + Math.sin(t * 0.8) * 0.05;
    this.head.rotation.x = lk[1];
    this.head.rotation.z = Math.sin(t * 1.3) * 0.06;
    const droop = p.ears ?? 0;
    this.ears[0].rotation.z = -0.35 - droop * 0.9 + Math.sin(t * 3) * 0.04;
    this.ears[1].rotation.z = 0.35 + droop * 0.9 - Math.sin(t * 3.2) * 0.04;
    this.tail.rotation.x = Math.sin(t * 3) * 0.2;
    const m = clamp(p.mouth ?? this.mouthOpen, 0, 1);
    this.mouth.scale.set(1.4, 0.3 + m * 1.6, 0.5);
    const blink = ((t * 0.37) % 1) < 0.04;
    for (const e of this.eyes) e.scale.set(1 + (p.surprise ?? 0) * 0.2, blink ? 0.15 : 1 + (p.surprise ?? 0) * 0.2, 1);
    const g = p.glow ?? 0;
    this.glow.material.opacity = g;
    this.glow.scale.setScalar(0.4 + g * 0.6);
  }
}

// ---------------------------------------------------------------- the moon deer (corrupted)

export class MoonDeer {
  constructor() {
    this.root = new THREE.Group();
    const fur = std(0xc8ccd6, { r: 0.7 });
    const dark = std(0x1a1024, { r: 0.9 });
    this.body = new THREE.Group();
    this.body.position.y = 1.0;
    this.root.add(this.body);
    const torso = mesh(new THREE.SphereGeometry(0.42, 20, 14), fur);
    torso.scale.set(0.85, 0.8, 1.6);
    this.body.add(torso);
    this.furMat = fur;
    // neck & head
    this.neck = new THREE.Group();
    this.neck.position.set(0, 0.22, 0.55);
    this.body.add(this.neck);
    const nk = mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.5, 12), fur, 0, 0.18, 0.08);
    nk.rotation.x = 0.6;
    this.neck.add(nk);
    this.head = new THREE.Group();
    this.head.position.set(0, 0.42, 0.25);
    this.neck.add(this.head);
    const sk = mesh(new THREE.SphereGeometry(0.19, 16, 12), fur);
    sk.scale.set(0.9, 0.85, 1.1);
    this.head.add(sk);
    const snout = mesh(new THREE.ConeGeometry(0.12, 0.34, 12), fur, 0, -0.05, 0.27);
    snout.rotation.x = PI / 2;
    this.head.add(snout);
    const nose = mesh(new THREE.SphereGeometry(0.04, 8, 6), dark, 0, -0.04, 0.44);
    this.head.add(nose);
    this.jaw = mesh(new THREE.ConeGeometry(0.08, 0.26, 10), fur, 0, -0.12, 0.22);
    this.jaw.rotation.x = PI / 2 + 0.1;
    this.head.add(this.jaw);
    // horns: two curved arcs
    for (const s of [1, -1]) {
      const hg = new THREE.TorusGeometry(0.22, 0.03, 6, 16, PI * 0.9);
      const h = mesh(hg, std(0xe8e0c8, { r: 0.4 }), s * 0.12, 0.2, -0.05);
      h.rotation.set(0, PI / 2, PI * 0.15);
      h.scale.set(1, 1.2, 1);
      this.head.add(h);
    }
    for (const s of [1, -1]) {
      const ear = mesh(new THREE.ConeGeometry(0.05, 0.16, 8), fur, s * 0.12, 0.15, -0.08);
      ear.rotation.z = -s * 0.4;
      this.head.add(ear);
    }
    // eyes: black when corrupted, green when free
    this.eyeMat = new THREE.MeshBasicMaterial({ color: 0x050008 });
    this.eyes = [];
    for (const s of [1, -1]) {
      const e = mesh(new THREE.SphereGeometry(0.045, 12, 8), this.eyeMat, s * 0.1, 0.04, 0.15);
      e.scale.set(1, 0.8, 0.6);
      this.head.add(e);
      const g = glow(0x40ff80, 0.25, 0);
      g.position.set(s * 0.1, 0.04, 0.19);
      this.head.add(g);
      this.eyes.push(g);
    }
    // purple cracks over the face and body
    this.crackMat = new THREE.MeshBasicMaterial({ color: 0xb040ff, transparent: true, opacity: 1 });
    const crack = (parent, x, y, z, rz, len) => {
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.012, len, 0.012), this.crackMat);
      c.position.set(x, y, z);
      c.rotation.z = rz;
      parent.add(c);
    };
    crack(this.head, 0.14, 0.02, 0.15, 0.6, 0.14);
    crack(this.head, -0.14, 0.02, 0.15, -0.6, 0.14);
    crack(this.head, 0.06, 0.12, 0.13, -0.3, 0.12);
    crack(this.head, -0.07, -0.06, 0.2, 0.4, 0.1);
    for (let i = 0; i < 8; i++) crack(this.body, (hash(i) - 0.5) * 0.6, (hash(i + 5) - 0.3) * 0.4, (hash(i + 9) - 0.5) * 1.1 + 0.2, hash(i + 2) * 3, 0.18);
    // the dark mark on its chest, pulsing like a second heart
    this.mark = glow(0x6a10a0, 0.6, 0.9);
    this.mark.position.set(0, -0.05, 0.6);
    this.body.add(this.mark);
    const markCore = mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: 0x0a0010 }), 0, -0.05, 0.62);
    this.body.add(markCore);
    this.markCore = markCore;
    // legs
    this.legs = [];
    for (const [x, z] of [[0.22, 0.45], [-0.22, 0.45], [0.2, -0.45], [-0.2, -0.45]]) {
      const hip = new THREE.Group();
      hip.position.set(x, -0.1, z);
      const up = mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.55, 8), fur, 0, -0.28, 0);
      hip.add(up);
      const kn = new THREE.Group();
      kn.position.y = -0.55;
      const lo = mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.45, 8), fur, 0, -0.22, 0);
      kn.add(lo);
      const paw = mesh(new THREE.SphereGeometry(0.06, 8, 6), dark, 0, -0.45, 0.03);
      kn.add(paw);
      hip.add(kn);
      this.body.add(hip);
      this.legs.push({ hip, kn });
    }
    // tail
    const tail = mesh(new THREE.ConeGeometry(0.08, 0.5, 8), fur, 0, 0.1, -0.75);
    tail.rotation.x = -2.2;
    this.body.add(tail);
  }

  // p: { run phase (cycles) or null, corrupt 0..1, lunge 0..1, crouch 0..1, growl 0..1, rear 0..1 }
  update(t, p = {}) {
    const run = p.run;
    const ph = run != null ? run * TAU : 0;
    const L = this.legs;
    if (run != null) {
      const a = Math.sin(ph) * 0.7;
      L[0].hip.rotation.x = a; L[1].hip.rotation.x = a * 0.8;
      L[2].hip.rotation.x = -a; L[3].hip.rotation.x = -a * 0.8;
      for (const l of L) l.kn.rotation.x = -Math.max(0, Math.sin(ph + 1)) * 0.6;
      this.body.position.y = 1.0 + Math.abs(Math.sin(ph)) * 0.12;
      this.body.rotation.x = Math.sin(ph) * 0.06;
    } else {
      const c = p.crouch ?? 0;
      for (const l of L) { l.hip.rotation.x = c * 0.3; l.kn.rotation.x = -c * 0.5; }
      L[0].hip.rotation.x = c * 0.6; L[1].hip.rotation.x = c * 0.6;
      this.body.position.y = 1.0 - c * 0.25 + Math.sin(t * 1.6) * 0.01;
      this.body.rotation.x = c * 0.15 - (p.rear ?? 0) * 0.6;
    }
    const lunge = p.lunge ?? 0;
    this.body.position.z = lunge * 0.4;
    this.neck.rotation.x = 0.25 + (p.crouch ?? 0) * 0.4 - lunge * 0.2 + (p.headDown ?? 0);
    this.jaw.rotation.x = PI / 2 + 0.1 + (p.growl ?? 0) * (0.25 + 0.1 * Math.sin(t * 30));
    const k = clamp(p.corrupt ?? 1);
    this.crackMat.opacity = k;
    this.crackMat.color.setRGB(0.7, 0.25, 1).multiplyScalar(1 + 1.5 * k * (0.6 + 0.4 * Math.sin(t * 5)));
    this.eyeMat.color.setRGB(0.02 * k + (1 - k) * 0.25, (1 - k) * 1.0, (1 - k) * 0.5);
    for (const g of this.eyes) g.material.opacity = (1 - k) * 0.9;
    const pulse = 0.5 + 0.5 * Math.sin(t * 6);
    this.mark.material.opacity = k * (0.5 + pulse * 0.5);
    this.mark.scale.setScalar(0.4 + pulse * 0.4 * k);
    this.markCore.visible = k > 0.2;
    this.furMat.color.setRGB(0.78, 0.8, 0.84).lerp(new THREE.Color(0.45, 0.42, 0.52), k * 0.5);
  }
}

// ---------------------------------------------------------------- rock crawler

export class RockCrawler {
  constructor(seed = 1) {
    this.seed = seed;
    this.root = new THREE.Group();
    const shell = std(0x3a3632, { r: 0.95, flat: true });
    this.body = new THREE.Group();
    this.root.add(this.body);
    for (let i = 0; i < 4; i++) {
      const s = mesh(new THREE.DodecahedronGeometry(0.16 - i * 0.025, 0), shell, 0, 0.12, -i * 0.2);
      s.scale.set(1.2, 0.6, 1);
      this.body.add(s);
    }
    for (const s of [1, -1]) {
      const e = glow(0xd8f0ff, 0.14, 1);
      e.position.set(s * 0.06, 0.17, 0.14);
      this.body.add(e);
      const d = mesh(new THREE.SphereGeometry(0.02, 6, 6), new THREE.MeshBasicMaterial({ color: 0xeaf6ff }), s * 0.06, 0.17, 0.13);
      this.body.add(d);
    }
    this.legs = [];
    for (let i = 0; i < 6; i++) {
      const side = i % 2 ? 1 : -1;
      const g = new THREE.Group();
      g.position.set(side * 0.12, 0.12, -Math.floor(i / 2) * 0.18 + 0.05);
      const a = mesh(new THREE.CylinderGeometry(0.014, 0.01, 0.3, 5), shell, side * 0.13, 0.06, 0);
      a.rotation.z = side * 1.1;
      g.add(a);
      const b = mesh(new THREE.ConeGeometry(0.014, 0.3, 5), shell, side * 0.27, -0.06, 0);
      b.rotation.z = side * 2.6;
      g.add(b);
      this.body.add(g);
      this.legs.push(g);
    }
  }
  update(t, p = {}) {
    const c = p.crawl != null ? p.crawl * TAU : t * 2;
    this.legs.forEach((l, i) => { l.rotation.y = Math.sin(c + i * 1.3) * 0.35; l.rotation.z = Math.max(0, Math.sin(c + i * 1.3)) * 0.2 * (i % 2 ? 1 : -1); });
    this.body.rotation.x = -(p.rear ?? 0) * 0.8;
    this.body.position.y = (p.rear ?? 0) * 0.1;
  }
}

// ---------------------------------------------------------------- helpers to move actors

const _tmp = new THREE.Vector3();
// Move an actor along a path between t0 and t1. Returns {pos, walk phase, moving}.
export function walkAlong(actor, t, t0, t1, pts, { strideLen = 0.75, e = null, face = true, yawOffset = 0 } = {}) {
  const curve = actor.__curves?.get(pts) || new THREE.CatmullRomCurve3(pts.map((p) => (p.isVector3 ? p : new THREE.Vector3(...p))));
  if (!actor.__curves) actor.__curves = new Map();
  actor.__curves.set(pts, curve);
  let u = clamp((t - t0) / (t1 - t0));
  u = e ? e(u) : u * u * (3 - 2 * u) * 0.25 + u * 0.75; // gentle start/stop
  curve.getPointAt(u, actor.root.position);
  const len = curve.getLength();
  if (face && u < 0.999) {
    curve.getTangentAt(Math.min(0.999, u + 0.001), _tmp);
    actor.root.rotation.y = Math.atan2(_tmp.x, _tmp.z) + yawOffset;
  }
  const moving = t > t0 && t < t1;
  return { walk: moving ? (u * len) / strideLen : null, moving, u };
}

// yaw angle (root.rotation.y) for an actor at `from` to face `to`
export const faceYaw = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);

// arm pose that points the (right) hand roughly forward and up, holding something out
export const POSE = {
  holdOutR: [-1.35, 0, -0.1],
  holdOutL: [-1.35, 0, 0.1],
  raiseR: [-2.6, 0, -0.2],
  raiseL: [-2.6, 0, 0.2],
  pointR: [-1.5, 0.2, -0.15],
  reachR: [-1.1, 0, -0.1],
  shieldR: [-1.4, 0.35, -0.2],
  shieldL: [-1.4, -0.35, 0.2],
  wideL: [-0.3, 0, 1.2],
  wideR: [-0.3, 0, -1.2],
  chestR: [-0.9, -0.6, 0.2],
  chestL: [-0.9, 0.6, -0.2],
  hipL: [0.15, 0, 0.35],
  hipR: [0.15, 0, -0.35],
  staffUp: [-2.4, 0.1, -0.25],
  staffFwd: [-1.4, 0.1, -0.1],
  shrugL: [-0.2, 0, 0.6],
  shrugR: [-0.2, 0, -0.6],
};

export { smooth };
