// Visual effects: glows, particles, the ruby, beams, shields, portals, mist, chains, lightning, fire, sky.
// Everything animates as a pure function of time, so any frame can be rendered on its own.
import * as THREE from 'three';
import { TAU, PI, clamp, rng, radialTex, canvasTex, lerp } from './core.js';

const ADD = THREE.AdditiveBlending;

export function glow(color = 0xff3344, size = 1, opacity = 1, tex = null) {
  const m = new THREE.SpriteMaterial({ map: tex || radialTex(), color, transparent: true, opacity, blending: ADD, depthWrite: false });
  const s = new THREE.Sprite(m);
  s.scale.setScalar(size);
  s.userData.base = size;
  s.renderOrder = 5;
  return s;
}

// ---------------------------------------------------------------- particles
// mode: 'float' drifts and wobbles in a box, 'rise' goes up and fades, 'fall' (rain/dust), 'orbit' around centre,
// 'burst' explodes outwards from centre once at uBurst time, 'converge' flies in to centre.
const PVS = /* glsl */`
uniform float uTime, uSize, uLife, uScale, uSpread, uBurst;
uniform vec3 uVel, uBox, uCenter;
uniform float uSwirl, uMode, uGrav;
attribute vec4 aRand;
varying float vAlpha;
varying float vTw;
void main(){
  vec3 p = position;
  float life = uLife * (0.6 + 0.8 * aRand.y);
  float age = mod(uTime + aRand.x * life, life);
  float u = age / life;
  vAlpha = sin(u * 3.14159);
  if (uMode < 0.5) { // float
    p += vec3(sin(uTime * 0.6 + aRand.z * 6.28), sin(uTime * 0.8 + aRand.w * 6.28), cos(uTime * 0.5 + aRand.x * 6.28)) * uSwirl;
    p += uVel * uTime;
    p = mod(p - uCenter + uBox * 0.5, uBox) - uBox * 0.5 + uCenter;
    vAlpha = 0.6 + 0.4 * sin(uTime * 2.0 + aRand.z * 20.0);
  } else if (uMode < 1.5) { // rise
    p += uVel * age + vec3(sin(age * 2.0 + aRand.z * 6.28), 0.0, cos(age * 1.7 + aRand.w * 6.28)) * uSwirl * u;
    p.y += uGrav * age * age;
  } else if (uMode < 2.5) { // fall
    p += uVel * uTime;
    p = mod(p - uCenter + uBox * 0.5, uBox) - uBox * 0.5 + uCenter;
    vAlpha = 1.0;
  } else if (uMode < 3.5) { // orbit
    float a = uTime * uSwirl * (0.5 + aRand.y) + aRand.x * 6.28;
    float r = length(position.xz - uCenter.xz);
    p.x = uCenter.x + cos(a) * r;
    p.z = uCenter.z + sin(a) * r;
    p.y = position.y + sin(uTime + aRand.z * 6.28) * 0.1 + uVel.y * mod(uTime * 0.3 + aRand.w, 1.0);
    vAlpha = 0.7 + 0.3 * sin(uTime * 3.0 + aRand.w * 30.0);
  } else if (uMode < 4.5) { // burst
    float t = max(0.0, uTime - uBurst);
    vec3 dir = normalize(position - uCenter + 0.0001);
    float sp = uSpread * (0.4 + aRand.y);
    p = uCenter + dir * sp * (1.0 - exp(-t * 2.5)) + vec3(0.0, uGrav * t * t, 0.0);
    vAlpha = (uTime < uBurst) ? 0.0 : exp(-t * (0.8 + aRand.z));
  } else { // converge
    float k = clamp(uTime, 0.0, 1.0);
    k = k * k * (3.0 - 2.0 * k);
    float a = (1.0 - k) * 4.0 * (aRand.z - 0.5);
    vec3 d = position - uCenter;
    d = vec3(d.x * cos(a) - d.z * sin(a), d.y, d.x * sin(a) + d.z * cos(a));
    p = uCenter + d * (1.0 - k);
    vAlpha = smoothstep(0.0, 0.2, uTime) * (1.0 - smoothstep(0.85, 1.0, uTime) * 0.8);
  }
  vTw = aRand.w;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = uSize * (0.5 + aRand.y) * uScale / max(0.1, -mv.z);
  gl_Position = projectionMatrix * mv;
}`;
const PFS = /* glsl */`
uniform vec3 uColor, uColor2;
uniform float uOpacity, uSoft, uStreak;
varying float vAlpha;
varying float vTw;
void main(){
  vec2 c = gl_PointCoord - 0.5;
  if (uStreak > 0.5) c.x *= 6.0;
  float d = length(c) * 2.0;
  float a = smoothstep(1.0, uSoft, d);
  if (a <= 0.001) discard;
  vec3 col = mix(uColor, uColor2, vTw);
  gl_FragColor = vec4(col, a * vAlpha * uOpacity);
}`;

const MODES = { float: 0, rise: 1, fall: 2, orbit: 3, burst: 4, converge: 5 };

export function particles({
  count = 200, mode = 'float', center = [0, 0, 0], box = [10, 5, 10], shape = 'box', radius = 1,
  color = 0xffcc88, color2 = null, size = 0.15, opacity = 1, life = 4, vel = [0, 0.3, 0], swirl = 0.2,
  grav = 0, spread = 3, additive = true, soft = 0.0, seed = 1, streak = false, scale = 400,
} = {}) {
  const R = rng(seed);
  const pos = new Float32Array(count * 3);
  const rnd = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    let x, y, z;
    if (shape === 'sphere') {
      const u = R() * 2 - 1, a = R() * TAU, r = radius * Math.cbrt(R());
      const s = Math.sqrt(1 - u * u);
      x = center[0] + Math.cos(a) * s * r; y = center[1] + u * r; z = center[2] + Math.sin(a) * s * r;
    } else if (shape === 'disc') {
      const a = R() * TAU, r = radius * Math.sqrt(R());
      x = center[0] + Math.cos(a) * r; y = center[1] + (R() - 0.5) * box[1]; z = center[2] + Math.sin(a) * r;
    } else if (shape === 'ring') {
      const a = R() * TAU, r = radius * (0.9 + R() * 0.2);
      x = center[0] + Math.cos(a) * r; y = center[1] + (R() - 0.5) * box[1]; z = center[2] + Math.sin(a) * r;
    } else {
      x = center[0] + (R() - 0.5) * box[0]; y = center[1] + (R() - 0.5) * box[1]; z = center[2] + (R() - 0.5) * box[2];
    }
    pos.set([x, y, z], i * 3);
    rnd.set([R(), R(), R(), R()], i * 4);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aRand', new THREE.BufferAttribute(rnd, 4));
  const m = new THREE.ShaderMaterial({
    vertexShader: PVS, fragmentShader: PFS, transparent: true, depthWrite: false,
    blending: additive ? ADD : THREE.NormalBlending,
    uniforms: {
      uTime: { value: 0 }, uSize: { value: size }, uLife: { value: life }, uScale: { value: scale }, uSpread: { value: spread },
      uBurst: { value: 0 }, uVel: { value: new THREE.Vector3(...vel) }, uBox: { value: new THREE.Vector3(...box) },
      uCenter: { value: new THREE.Vector3(...center) }, uSwirl: { value: swirl }, uMode: { value: MODES[mode] }, uGrav: { value: grav },
      uColor: { value: new THREE.Color(color) }, uColor2: { value: new THREE.Color(color2 ?? color) }, uOpacity: { value: opacity },
      uSoft: { value: soft }, uStreak: { value: streak ? 1 : 0 },
    },
  });
  const p = new THREE.Points(g, m);
  p.frustumCulled = false;
  p.renderOrder = 6;
  p.set = (t, o = {}) => {
    m.uniforms.uTime.value = t;
    if (o.opacity !== undefined) m.uniforms.uOpacity.value = o.opacity;
    if (o.burst !== undefined) m.uniforms.uBurst.value = o.burst;
    p.visible = m.uniforms.uOpacity.value > 0.001;
  };
  return p;
}

// dark smoke / shadows: big soft normal-blended particles
export function mist({ center = [0, 0.5, 0], box = [4, 1.5, 4], count = 120, color = 0x0c0612, size = 2.2, opacity = 0.5, seed = 4, mode = 'float', vel = [0, 0.05, 0], swirl = 0.4, life = 5, shape = 'box', radius = 1 } = {}) {
  return particles({ count, mode, center, box, color, color2: 0x1d0b2a, size, opacity, additive: false, soft: 0.0, seed, vel, swirl, life, scale: 300, shape, radius });
}

// ---------------------------------------------------------------- the ruby

function gemGeometry(seg = 10) {
  // crown (top) and pavilion (bottom) of a cut gem, flat shaded
  const pts = [
    new THREE.Vector2(0.0, -0.75),
    new THREE.Vector2(0.62, -0.05),
    new THREE.Vector2(0.66, 0.08),
    new THREE.Vector2(0.42, 0.38),
    new THREE.Vector2(0.0, 0.4),
  ];
  const g = new THREE.LatheGeometry(pts, seg);
  g.computeVertexNormals();
  return g.toNonIndexed();
}

export function ruby(size = 0.12, { light = true, lightPower = 6, lightDist = 6, haloScale = 1 } = {}) {
  const grp = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0x8a0014, emissive: 0xff1030, emissiveIntensity: 0.6, roughness: 0.12, metalness: 0.35, flatShading: true,
  });
  const gem = new THREE.Mesh(gemGeometry(10), mat);
  gem.scale.setScalar(size);
  grp.add(gem);
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(size * 0.35, 1), new THREE.MeshBasicMaterial({ color: 0xff6070 }));
  grp.add(core);
  const halo = glow(0xff2040, size * 8, 0.8);
  grp.add(halo);
  const halo2 = glow(0xff7050, size * 3, 0.9);
  grp.add(halo2);
  let pl = null;
  if (light) {
    pl = new THREE.PointLight(0xff2a3a, lightPower, lightDist, 1.6);
    grp.add(pl);
  }
  grp.gem = gem;
  grp.light = pl;
  // intensity 0 (dormant) .. 1 (glowing) .. 3+ (blazing)
  grp.set = (t, k = 1) => {
    const flick = 0.9 + 0.1 * Math.sin(t * 7.3) * Math.sin(t * 3.1 + 1);
    const kk = Math.max(0, k) * flick;
    mat.emissiveIntensity = 0.25 + kk * 1.6;
    core.material.color.setRGB(1, 0.25 + 0.2 * Math.min(1, kk), 0.3).multiplyScalar(0.4 + kk * 1.4);
    halo.material.opacity = clamp(kk * 0.45, 0, 0.9);
    halo.scale.setScalar(size * (3.5 + Math.min(kk, 2) * 3.5) * haloScale);
    halo2.material.opacity = clamp(kk * 0.5, 0, 0.9);
    halo2.scale.setScalar(size * (1.6 + Math.min(kk, 2) * 1.4) * haloScale);
    gem.rotation.y = t * 0.6;
    if (pl) pl.intensity = lightPower * kk;
  };
  grp.set(0, 1);
  return grp;
}

// ---------------------------------------------------------------- beams

export function beam(color = 0xff2040, width = 0.04) {
  const grp = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, 1, 8, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffd0d0, transparent: true, blending: ADD, depthWrite: false }),
  );
  const outer = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, 1, 12, 1, true),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.45, blending: ADD, depthWrite: false }),
  );
  grp.add(core, outer);
  const tip = glow(color, width * 14, 1);
  const root = glow(color, width * 10, 1);
  grp.add(tip, root);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), mid = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  grp.set = (from, to, k = 1, t = 0) => {
    grp.visible = k > 0.001;
    if (!grp.visible) return;
    a.copy(from); b.copy(to);
    const len = a.distanceTo(b);
    mid.addVectors(a, b).multiplyScalar(0.5);
    for (const m of [core, outer]) {
      m.position.copy(mid);
      m.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize());
    }
    const w = width * (0.85 + 0.15 * Math.sin(t * 40));
    core.scale.set(w * 0.35 * k, len, w * 0.35 * k);
    outer.scale.set(w * k, len, w * k);
    outer.material.opacity = 0.45 * k;
    core.material.opacity = k;
    tip.position.copy(b); root.position.copy(a);
    tip.scale.setScalar(width * 14 * k); root.scale.setScalar(width * 10 * k);
  };
  return grp;
}

// ---------------------------------------------------------------- shields, domes and rings

const FRES_VS = /* glsl */`
varying vec3 vN; varying vec3 vV; varying vec2 vUv; varying vec3 vP;
void main(){ vUv = uv; vec4 wp = modelMatrix * vec4(position,1.0); vP = position;
  vN = normalize(normalMatrix * normal); vec4 mv = viewMatrix * wp; vV = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv; }`;
const FRES_FS = /* glsl */`
uniform vec3 uColor; uniform float uK, uTime, uCrack, uHex;
varying vec3 vN; varying vec3 vV; varying vec2 vUv; varying vec3 vP;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
void main(){
  float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.2);
  float ripple = 0.5 + 0.5 * sin(vUv.y * 40.0 - uTime * 6.0 + vUv.x * 12.0);
  float hex = uHex * smoothstep(0.92, 1.0, abs(sin(vUv.x * 60.0)) ) * 0.4;
  // crack lines
  vec2 g = vUv * vec2(14.0, 8.0);
  vec2 id = floor(g); vec2 fp = fract(g);
  float cr = 0.0;
  float edge = min(min(fp.x, 1.0 - fp.x), min(fp.y, 1.0 - fp.y));
  if (h(id) < uCrack) cr = smoothstep(0.06, 0.0, edge);
  float a = (0.12 + f * 0.9 + ripple * 0.08 + hex) * uK + cr * uK * 1.5;
  gl_FragColor = vec4(uColor * (1.0 + cr * 2.0), clamp(a, 0.0, 1.0));
}`;

export function shield({ radius = 1, color = 0xff3040, arc = PI, height = PI * 0.5, hex = 1 } = {}) {
  const m = new THREE.ShaderMaterial({
    vertexShader: FRES_VS, fragmentShader: FRES_FS, transparent: true, depthWrite: false, blending: ADD, side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color(color) }, uK: { value: 1 }, uTime: { value: 0 }, uCrack: { value: 0 }, uHex: { value: hex } },
  });
  const geo = new THREE.SphereGeometry(radius, 48, 24, -arc / 2 - PI / 2, arc, PI / 2 - height, height * 2);
  const mesh = new THREE.Mesh(geo, m);
  mesh.renderOrder = 7;
  mesh.set = (t, k = 1, crack = 0) => {
    m.uniforms.uTime.value = t; m.uniforms.uK.value = k; m.uniforms.uCrack.value = crack;
    mesh.visible = k > 0.001;
  };
  return mesh;
}

export function dome({ radius = 3, color = 0xffc040 } = {}) {
  return shield({ radius, color, arc: TAU, height: PI / 2, hex: 1 });
}

// vertical ring wall of light (cylinder), e.g. the protective ring and the column of light
const RING_FS = /* glsl */`
uniform vec3 uColor; uniform float uK, uTime;
varying vec2 vUv;
void main(){
  float fade = pow(1.0 - vUv.y, 1.6);
  float streak = 0.6 + 0.4 * sin(vUv.x * 80.0 + uTime * 3.0) * sin(vUv.x * 23.0 - uTime * 2.0);
  float a = fade * streak * uK;
  gl_FragColor = vec4(uColor * (1.0 + fade), a);
}`;
export function lightWall({ radius = 1, height = 1.5, color = 0xff3040, open = false } = {}) {
  const m = new THREE.ShaderMaterial({
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: RING_FS, transparent: true, depthWrite: false, blending: ADD, side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color(color) }, uK: { value: 1 }, uTime: { value: 0 } },
  });
  const g = new THREE.CylinderGeometry(radius, radius, height, 64, 1, open);
  g.translate(0, height / 2, 0);
  const mesh = new THREE.Mesh(g, m);
  mesh.renderOrder = 7;
  mesh.set = (t, k = 1) => { m.uniforms.uTime.value = t; m.uniforms.uK.value = k; mesh.visible = k > 0.001; };
  return mesh;
}

// flat decal: a texture laid on the floor or a wall, additive, with controllable brightness
export function decal(tex, size = 2, { color = 0xffffff, additive = true, opacity = 1, flat = true } = {}) {
  const m = new THREE.MeshBasicMaterial({ map: tex, color, transparent: true, opacity, depthWrite: false, blending: additive ? ADD : THREE.NormalBlending, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), m);
  if (flat) mesh.rotation.x = -PI / 2;
  mesh.renderOrder = 4;
  mesh.set = (k) => { m.opacity = opacity * k; mesh.visible = k > 0.001; };
  return mesh;
}

// ---------------------------------------------------------------- portal

const PORTAL_FS = /* glsl */`
uniform float uTime, uK, uView;
uniform sampler2D uScene;
varying vec2 vUv;
void main(){
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);
  float a = atan(p.y, p.x);
  float sw = sin(a * 5.0 + r * 14.0 - uTime * 4.0) * 0.5 + 0.5;
  float sw2 = sin(a * 3.0 - r * 9.0 + uTime * 2.3) * 0.5 + 0.5;
  vec3 c1 = vec3(0.35, 0.6, 1.0), c2 = vec3(1.0, 0.25, 0.35), c3 = vec3(0.9, 0.95, 1.0);
  vec3 col = mix(c1, c2, sw * 0.6) + c3 * pow(sw2, 6.0) * 0.8;
  vec2 tuv = vUv + vec2(sin(a * 4.0 + uTime) , cos(a * 4.0 - uTime)) * 0.015 * (1.0 - uView);
  vec3 view = texture2D(uScene, tuv).rgb;
  float inner = smoothstep(0.95, 0.2, r);
  col = mix(col, view * 1.3, uView * inner);
  float rim = smoothstep(0.75, 1.0, r) * smoothstep(1.02, 0.92, r);
  float alpha = smoothstep(1.0, 0.9, r) * uK;
  gl_FragColor = vec4(col * (1.0 + rim * 3.0) * (0.6 + 0.4 * uK), alpha);
}`;
export function portal({ w = 1.6, h = 2.4, view = null } = {}) {
  const m = new THREE.ShaderMaterial({
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: PORTAL_FS, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 }, uK: { value: 0 }, uView: { value: 0 }, uScene: { value: view } },
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  mesh.renderOrder = 6;
  mesh.set = (t, k, viewK = 0) => { m.uniforms.uTime.value = t; m.uniforms.uK.value = k; m.uniforms.uView.value = viewK; mesh.visible = k > 0.001; };
  return mesh;
}

// a painted view of Eldoria, for the portal and the paintings
export function eldoriaPainting(w = 512, h = 512, { dark = 0 } = {}) {
  return canvasTex(w, h, (g) => {
    const sky = g.createLinearGradient(0, 0, 0, h * 0.6);
    sky.addColorStop(0, dark ? '#20142e' : '#ffd98a');
    sky.addColorStop(1, dark ? '#4a2a30' : '#ffefc8');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    const R = rng(12);
    // crystal mountains
    for (let k = 0; k < 3; k++) {
      g.fillStyle = ['#9aa6c8', '#7f8db8', '#6a78a8'][k];
      g.beginPath();
      g.moveTo(0, h * (0.5 + k * 0.05));
      for (let x = 0; x <= w; x += w / 8) g.lineTo(x, h * (0.28 + k * 0.08) + R() * h * 0.12);
      g.lineTo(w, h); g.lineTo(0, h); g.fill();
    }
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 12; i++) { const x = R() * w, y = h * (0.3 + R() * 0.1); g.beginPath(); g.moveTo(x, y - 12); g.lineTo(x + 4, y); g.lineTo(x - 4, y); g.fill(); }
    // valley
    const val = g.createLinearGradient(0, h * 0.55, 0, h);
    val.addColorStop(0, '#6fae5a'); val.addColorStop(1, '#2f6e3a');
    g.fillStyle = val;
    g.beginPath(); g.moveTo(0, h * 0.6); g.quadraticCurveTo(w * 0.5, h * 0.5, w, h * 0.62); g.lineTo(w, h); g.lineTo(0, h); g.fill();
    // river
    g.strokeStyle = '#bfe8ff'; g.lineWidth = w * 0.03;
    g.beginPath(); g.moveTo(w * 0.45, h * 0.58); g.bezierCurveTo(w * 0.6, h * 0.7, w * 0.3, h * 0.8, w * 0.5, h); g.stroke();
    // towers
    for (let i = 0; i < 6; i++) {
      const x = w * (0.62 + i * 0.05), th = h * (0.08 + R() * 0.1), y = h * 0.56;
      g.fillStyle = '#f4ead8'; g.fillRect(x, y - th, w * 0.02, th);
      g.fillStyle = '#6a86c8'; g.beginPath(); g.moveTo(x - 3, y - th); g.lineTo(x + w * 0.01, y - th - h * 0.04); g.lineTo(x + w * 0.02 + 3, y - th); g.fill();
    }
    // trees
    for (let i = 0; i < 30; i++) {
      const x = R() * w, y = h * (0.62 + R() * 0.35), s = 6 + R() * 14;
      g.fillStyle = R() < 0.5 ? '#5aa0c8' : '#3c8a4a';
      g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill();
      g.fillStyle = '#dfe6ee'; g.fillRect(x - 1, y, 2, s);
    }
  });
}

// ---------------------------------------------------------------- chains, lightning, fire

export function chain(color = 0x2a0f3a, glowColor = 0x9a3aff) {
  const grp = new THREE.Group();
  const links = [];
  const geo = new THREE.TorusGeometry(0.06, 0.016, 6, 12);
  const mat = new THREE.MeshStandardMaterial({ color, emissive: glowColor, emissiveIntensity: 0.9, metalness: 0.6, roughness: 0.4 });
  for (let i = 0; i < 60; i++) {
    const l = new THREE.Mesh(geo, mat);
    grp.add(l);
    links.push(l);
  }
  const tmp = new THREE.Vector3();
  // pts: curve points; k: 0..1 how far the chain has extended along the curve
  grp.set = (curve, k = 1, t = 0) => {
    const len = curve.getLength();
    const n = Math.min(links.length, Math.floor(len / 0.1));
    links.forEach((l, i) => {
      const u = i / Math.max(1, n);
      l.visible = i < n && u <= k;
      if (!l.visible) return;
      curve.getPointAt(u, l.position);
      curve.getTangentAt(u, tmp);
      l.lookAt(tmp.add(l.position));
      l.rotateZ(i % 2 ? PI / 2 : 0);
    });
    mat.emissiveIntensity = 0.7 + 0.3 * Math.sin(t * 9);
  };
  return grp;
}

export function lightning(seed = 1, color = 0xd8e0ff) {
  const R = rng(seed);
  const grp = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, blending: ADD, depthWrite: false });
  const build = (a, b, depth, width) => {
    const pts = [a.clone()];
    const n = 8;
    for (let i = 1; i < n; i++) {
      const p = a.clone().lerp(b, i / n);
      p.x += (R() - 0.5) * a.distanceTo(b) * 0.15;
      p.z += (R() - 0.5) * a.distanceTo(b) * 0.15;
      pts.push(p);
    }
    pts.push(b.clone());
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i], p1 = pts[i + 1];
      const m = new THREE.Mesh(new THREE.CylinderGeometry(width, width, p0.distanceTo(p1), 4), mat);
      m.position.copy(p0).lerp(p1, 0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize());
      grp.add(m);
      if (depth > 0 && R() < 0.3) {
        const end = p0.clone().add(new THREE.Vector3((R() - 0.5) * 6, -R() * 6, (R() - 0.5) * 6));
        build(p0, end, depth - 1, width * 0.6);
      }
    }
  };
  build(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -30, 0), 2, 0.15);
  grp.set = (k) => { mat.opacity = k; grp.visible = k > 0.01; };
  return grp;
}

export function fire({ center = [0, 0, 0], radius = 0.4, height = 1.2, count = 90, seed = 2, light = true, power = 8 } = {}) {
  const grp = new THREE.Group();
  const p = particles({ count, mode: 'rise', center, box: [radius * 2, 0.1, radius * 2], color: 0xffa030, color2: 0xff4010, size: 0.5 * height, life: 1.2, vel: [0, height, 0], swirl: 0.2, seed, scale: 300 });
  const s = particles({ count: Math.floor(count / 2), mode: 'rise', center: [center[0], center[1] + height * 0.6, center[2]], box: [radius, 0.1, radius], color: 0x1a1010, size: 0.9 * height, life: 2.5, vel: [0, height * 0.9, 0], swirl: 0.5, seed: seed + 9, additive: false, opacity: 0.35, scale: 300 });
  grp.add(p, s);
  let pl = null;
  if (light) { pl = new THREE.PointLight(0xff7a2a, power, 8, 1.6); pl.position.set(center[0], center[1] + height * 0.5, center[2]); grp.add(pl); }
  grp.set = (t, k = 1) => {
    p.set(t, { opacity: k }); s.set(t, { opacity: 0.35 * k });
    if (pl) pl.intensity = power * k * (0.8 + 0.2 * Math.sin(t * 13) * Math.sin(t * 7.7));
  };
  return grp;
}

// ---------------------------------------------------------------- sky

const SKY_VS = `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z = gl_Position.w; }`;
const SKY_FS = /* glsl */`
uniform vec3 uTop, uHorizon, uBottom, uSunDir, uSunColor; uniform float uSun, uStars, uTime;
varying vec3 vW;
float h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
void main(){
  vec3 d = normalize(vW - cameraPosition);
  float y = d.y;
  vec3 c = y > 0.0 ? mix(uHorizon, uTop, pow(clamp(y, 0.0, 1.0), 0.55)) : mix(uHorizon, uBottom, pow(clamp(-y, 0.0, 1.0), 0.4));
  float s = max(0.0, dot(d, normalize(uSunDir)));
  c += uSunColor * (pow(s, 600.0) * 4.0 + pow(s, 12.0) * 0.35) * uSun;
  if (uStars > 0.0 && y > 0.0) {
    vec3 q = floor(d * 380.0);
    float st = step(0.9965, h(q));
    float tw = 0.6 + 0.4 * sin(uTime * 2.0 + h(q + 1.0) * 30.0);
    c += vec3(st * tw * uStars) * smoothstep(0.0, 0.25, y);
  }
  gl_FragColor = vec4(c, 1.0);
}`;
export function sky({ top = 0x0b1030, horizon = 0x3a3060, bottom = 0x0a0a12, sun = 0, sunDir = [0.3, 0.2, -1], sunColor = 0xffe0a0, stars = 0 } = {}) {
  const m = new THREE.ShaderMaterial({
    vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false,
    uniforms: {
      uTop: { value: new THREE.Color(top) }, uHorizon: { value: new THREE.Color(horizon) }, uBottom: { value: new THREE.Color(bottom) },
      uSunDir: { value: new THREE.Vector3(...sunDir) }, uSunColor: { value: new THREE.Color(sunColor) }, uSun: { value: sun },
      uStars: { value: stars }, uTime: { value: 0 },
    },
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), m);
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;
  mesh.u = m.uniforms;
  mesh.set = (t) => { m.uniforms.uTime.value = t; };
  return mesh;
}

export function moon(size = 12, pos = [60, 70, -200], color = 0xeef0ff) {
  const grp = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CircleGeometry(size / 2, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.6), fog: false }));
  grp.add(disc);
  const h = glow(color, size * 4, 0.35);
  grp.add(h);
  grp.position.set(...pos);
  grp.lookAt(0, 0, 0);
  return grp;
}

// soft volumetric shafts of light (additive cones)
export function lightShaft({ from = [0, 6, 0], to = [0, 0, 0], r0 = 0.3, r1 = 1.4, color = 0xffe6b0, opacity = 0.12 } = {}) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
  const len = a.distanceTo(b);
  const m = new THREE.ShaderMaterial({
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 uC; uniform float uO; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float e = pow(abs(dot(vN, vV)), 1.5); float f = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.6, vUv.y); gl_FragColor = vec4(uC, e * f * uO); }`,
    uniforms: { uC: { value: new THREE.Color(color) }, uO: { value: opacity } },
    transparent: true, depthWrite: false, blending: ADD, side: THREE.DoubleSide,
  });
  const g = new THREE.CylinderGeometry(r0, r1, len, 24, 1, true);
  const mesh = new THREE.Mesh(g, m);
  mesh.position.copy(a).lerp(b, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), a.clone().sub(b).normalize());
  mesh.renderOrder = 3;
  mesh.set = (k) => { m.uniforms.uO.value = opacity * k; mesh.visible = k > 0.001; };
  return mesh;
}

// floating glowing text or image card in the air (e.g. Malvek's message)
export function card(tex, w = 2, h = 1, { additive = true, opacity = 1 } = {}) {
  const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, blending: additive ? ADD : THREE.NormalBlending });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  mesh.renderOrder = 8;
  mesh.set = (k) => { m.opacity = opacity * k; mesh.visible = k > 0.001; };
  return mesh;
}

export { lerp };
