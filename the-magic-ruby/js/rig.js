// Shared helpers for the scene scripts.
import * as THREE from 'three';
import * as F from './fx.js';
import { clamp, smooth, lerp, symbolTex } from './core.js';

// Several sets in one scene, far apart; only the one on screen is visible (its lights too).
export function sets(ctx, names) {
  const groups = {};
  for (const n of names) {
    const g = new THREE.Group();
    g.name = n;
    ctx.scene.add(g);
    groups[n] = g;
  }
  groups.show = (name) => { for (const n of names) groups[n].visible = n === name; };
  return groups;
}

export function fog(ctx, color, near, far) {
  if (!ctx.scene.fog) ctx.scene.fog = new THREE.Fog(color, near, far);
  ctx.scene.fog.color.set(color);
  ctx.scene.fog.near = near;
  ctx.scene.fog.far = far;
  ctx.scene.background = new THREE.Color(color);
}

export function setFog(ctx, color, near, far) {
  const f = ctx.scene.fog;
  f.color.set(color);
  f.near = near;
  f.far = far;
  if (ctx.scene.background?.isColor) ctx.scene.background.set(color);
}

export function skyDome(parent, o) {
  const s = F.sky(o);
  parent.add(s);
  return s;
}

// presets for skies
export const SKIES = {
  day: { top: 0x3f7fd0, horizon: 0xcfe4f4, bottom: 0x6a7a6a, sun: 1, sunDir: [0.5, 0.45, -0.7], sunColor: 0xfff0d0 },
  afternoon: { top: 0x4a7ec0, horizon: 0xf2dcb8, bottom: 0x5a5a50, sun: 1, sunDir: [-0.6, 0.3, -0.6], sunColor: 0xffd8a0 },
  dusk: { top: 0x1c2450, horizon: 0xe08a5a, bottom: 0x2a2220, sun: 1, sunDir: [-0.7, 0.08, -0.6], sunColor: 0xffa060 },
  night: { top: 0x050818, horizon: 0x1a2040, bottom: 0x05060a, stars: 1 },
  storm: { top: 0x0a0c14, horizon: 0x262a38, bottom: 0x08090c },
  burning: { top: 0x12060a, horizon: 0x8a2a10, bottom: 0x1a0806, stars: 0 },
  eldoria: { top: 0x4a8ae0, horizon: 0xffe8c0, bottom: 0x6a8a5a, sun: 1, sunDir: [0.3, 0.35, -0.9], sunColor: 0xfff0c0 },
  moon: { top: 0x0a1030, horizon: 0x3a4a7a, bottom: 0x080a14, stars: 1 },
  void: { top: 0x000000, horizon: 0x0a0406, bottom: 0x000000 },
  starless: { top: 0x020104, horizon: 0x140a1e, bottom: 0x020104 },
};

export function rain(center = [0, 6, 0], box = [30, 14, 30], count = 1400, opacity = 0.35) {
  return F.particles({ count, mode: 'fall', center, box, color: 0xa8b8d0, size: 0.09, vel: [0.6, -14, 0], opacity, streak: true, seed: 77, scale: 500 });
}

// a speaking character's mouth plus a little head motion while talking
export function speak(ctx, who, lt, p = {}) {
  const m = ctx.talk(who, lt);
  const h = p.head ?? [0, 0, 0];
  const nod = ctx.speaking(who, lt) ? Math.sin(lt * 5.1) * 0.03 * (0.5 + m) : 0;
  return { ...p, mouth: m, head: [h[0] + nod * 0.6, (h[1] ?? 0) + nod, h[2] ?? 0] };
}

// look direction helper: yaw for the head of an actor standing at a (facing yawA) to look at point b
export function headYaw(a, yawA, b) {
  const y = Math.atan2(b.x - a.x, b.z - a.z) - yawA;
  return Math.atan2(Math.sin(y), Math.cos(y));
}

// place an actor
export function place(actor, x, y, z, yaw = 0) {
  actor.root.position.set(x, y, z);
  actor.root.rotation.y = yaw;
  return actor;
}

// an array-vector helper: point at actor head height
export const headOf = (a, dy = 0) => {
  const v = a.headWorld(new THREE.Vector3());
  return [v.x, v.y + dy, v.z];
};

export const k01 = (lt, a, b) => smooth(lt, a, b);
export const win = (lt, a, b, r = 0.4) => Math.min(smooth(lt, a - r, a), 1 - smooth(lt, b, b + r));
export { clamp, lerp };

// a glowing symbol that always faces the camera
export function symSprite(i, color = '#ffd27a', size = 0.6, glowAmt = 22) {
  const m = new THREE.SpriteMaterial({ map: symbolTex(i, color, { glow: glowAmt }), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const s = new THREE.Sprite(m);
  s.scale.setScalar(size);
  s.renderOrder = 6;
  s.set = (k) => { m.opacity = clamp(k, 0, 1); s.visible = k > 0.001; };
  return s;
}

// camera framing relative to an actor's head and facing.
// side > 0 puts the camera on the actor's left; dist is how far in front; up raises the camera.
const _h = new THREE.Vector3();
export function frame(actor, { side = 0.3, dist = 1.6, up = 0.05, fov = 30, look = [0, 0, 0], yaw = null } = {}) {
  actor.root.updateWorldMatrix(true, true);
  actor.headWorld(_h);
  const a = yaw ?? actor.root.rotation.y;
  const c = Math.cos(a), s = Math.sin(a);
  return {
    p: [_h.x + side * c + dist * s, _h.y + up, _h.z - side * s + dist * c],
    t: [_h.x + look[0], _h.y + look[1], _h.z + look[2]],
    fov,
  };
}
// the same framing, moving from one set of parameters to another over the shot
export function frameMove(actor, a, b, extra = {}) {
  const A = frame(actor, a), B = frame(actor, { ...a, ...b });
  return { p: A.p, p2: B.p, t: A.t, t2: B.t, fov: A.fov, fov2: B.fov, ...extra };
}
