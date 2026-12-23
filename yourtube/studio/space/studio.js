/* Space To Scale studio: renders one video, one frame at a time.
   Open index.html?v=<video id>; the recorder calls studio.render(t) for
   each frame. Add &play to watch it in real time in a browser. */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { feature } from 'topojson-client';
import * as TX from './textures.js';
import { makeBlackHole } from './blackhole.js';
import { VIDEOS } from './videos.js';

const params = new URLSearchParams(location.search);
const video = VIDEOS[params.get('v') || 'sun'];
const $ = (s) => document.querySelector(s);

/* ---------- renderer ---------- */

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
$('#stage').append(renderer.domElement);

const aspect = innerWidth / innerHeight;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, aspect, 0.05, 2e6);
const bgScene = new THREE.Scene();
const bgCamera = new THREE.PerspectiveCamera(40, aspect, 0.1, 1000);

const bh = makeBlackHole(THREE, camera);

const composer = new EffectComposer(renderer);
const bgPass = new RenderPass(bgScene, bgCamera);
const bhPass = new RenderPass(bh.scene, bh.camera);
const mainPass = new RenderPass(scene, camera);
mainPass.clear = false;
mainPass.clearDepth = true;
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.5, 0.45, 0.82);
composer.addPass(bgPass);
composer.addPass(bhPass);
composer.addPass(mainPass);
composer.addPass(bloom);
composer.addPass(new OutputPass());

/* ---------- shaders ---------- */

const TONE = '#include <tonemapping_fragment>\n#include <colorspace_fragment>';
const VERT = `
varying vec3 vN; varying vec3 vP; varying vec2 vUv; varying vec3 vL;
void main() {
  vUv = uv; vL = position;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vP = wp.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const shared = { sunPos: { value: new THREE.Vector3(1e7, 0, 0) } };
const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
blank.needsUpdate = true;

function planetMaterial(o) {
  return new THREE.ShaderMaterial({
    uniforms: {
      sunPos: shared.sunPos,
      map: { value: o.map }, nightMap: { value: o.night || blank }, specMap: { value: o.spec || blank },
      hasNight: { value: o.night ? 1 : 0 }, hasSpec: { value: o.spec ? 1 : 0 },
      atmoColor: { value: new THREE.Color(o.atmoColor || '#000000') }, atmoStrength: { value: o.atmoStrength || 0 },
      ambient: { value: o.ambient ?? 0.015 }, wrap: { value: o.wrap ?? 0.04 }, gain: { value: o.gain ?? 1.15 },
      hasRing: { value: 0 }, ringCenter: { value: new THREE.Vector3() }, ringNormal: { value: new THREE.Vector3(0, 1, 0) },
      ringInner: { value: 1 }, ringOuter: { value: 2 }, ringMap: { value: blank },
    },
    vertexShader: VERT,
    fragmentShader: `
uniform sampler2D map, nightMap, specMap, ringMap;
uniform float hasNight, hasSpec, atmoStrength, ambient, wrap, gain, hasRing, ringInner, ringOuter;
uniform vec3 sunPos, atmoColor, ringCenter, ringNormal;
varying vec3 vN; varying vec3 vP; varying vec2 vUv;
void main() {
  vec3 N = normalize(vN);
  vec3 L = normalize(sunPos - vP);
  vec3 V = normalize(cameraPosition - vP);
  float ndl = dot(N, L);
  vec3 tex = texture2D(map, vUv).rgb;
  float diff = clamp((ndl + wrap) / (1.0 + wrap), 0.0, 1.0);
  float shadow = 1.0;
  if (hasRing > 0.5) {
    float den = dot(L, ringNormal);
    if (abs(den) > 1e-4) {
      float tt = dot(ringCenter - vP, ringNormal) / den;
      if (tt > 0.0) {
        float r = length(vP + L * tt - ringCenter);
        float u = (r - ringInner) / (ringOuter - ringInner);
        if (u > 0.0 && u < 1.0) shadow = 1.0 - texture2D(ringMap, vec2(u, 0.5)).a * 0.92;
      }
    }
  }
  vec3 col = tex * diff * shadow * gain + tex * ambient;
  if (hasNight > 0.5) col += texture2D(nightMap, vUv).rgb * smoothstep(0.08, -0.18, ndl) * 1.6;
  if (hasSpec > 0.5) {
    vec3 H = normalize(L + V);
    float s = pow(max(dot(N, H), 0.0), 60.0) * texture2D(specMap, vUv).r;
    col += vec3(1.0, 0.9, 0.75) * s * 0.55 * shadow * smoothstep(0.0, 0.1, ndl);
  }
  float rim = pow(1.0 - max(dot(N, V), 0.0), 2.6);
  col += atmoColor * rim * atmoStrength * smoothstep(-0.25, 0.45, ndl);
  gl_FragColor = vec4(col, 1.0);
  ${TONE}
}`,
  });
}

function cloudMaterial(map) {
  return new THREE.ShaderMaterial({
    uniforms: { sunPos: shared.sunPos, map: { value: map } },
    vertexShader: VERT,
    transparent: true,
    depthWrite: false,
    fragmentShader: `
uniform sampler2D map; uniform vec3 sunPos;
varying vec3 vN; varying vec3 vP; varying vec2 vUv;
void main() {
  vec3 N = normalize(vN);
  float ndl = dot(N, normalize(sunPos - vP));
  float a = texture2D(map, vUv).a;
  vec3 col = vec3(1.0) * (clamp((ndl + 0.05) / 1.05, 0.0, 1.0) * 1.2 + 0.01);
  gl_FragColor = vec4(col, a * 0.95);
  ${TONE}
}`,
  });
}

// Atmosphere glow beyond the limb: brightness falls off with how high above
// the surface the line of sight passes.
function haloMaterial(radius, height, color, strength) {
  return new THREE.ShaderMaterial({
    uniforms: {
      sunPos: shared.sunPos, center: { value: new THREE.Vector3() }, R: { value: radius }, H: { value: height },
      color: { value: new THREE.Color(color) }, strength: { value: strength },
    },
    vertexShader: VERT,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fragmentShader: `
uniform vec3 sunPos, center, color; uniform float R, H, strength;
varying vec3 vP;
void main() {
  vec3 dir = normalize(vP - cameraPosition);
  vec3 oc = center - cameraPosition;
  vec3 closest = cameraPosition + dir * dot(oc, dir);
  float d = length(closest - center);
  float g = exp(-max(d - R, 0.0) / H);
  float sunward = smoothstep(-0.35, 0.5, dot(normalize(closest - center), normalize(sunPos - center)));
  gl_FragColor = vec4(color * g * strength * sunward, 1.0);
  ${TONE}
}`,
  });
}

function ringMaterial(map, inner, outer, planetRadius) {
  return new THREE.ShaderMaterial({
    uniforms: {
      sunPos: shared.sunPos, map: { value: map }, inner: { value: inner }, outer: { value: outer },
      center: { value: new THREE.Vector3() }, normalW: { value: new THREE.Vector3(0, 1, 0) }, R: { value: planetRadius },
    },
    vertexShader: VERT,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    fragmentShader: `
uniform sampler2D map; uniform vec3 sunPos, center, normalW; uniform float inner, outer, R;
varying vec3 vP; varying vec3 vL;
void main() {
  float r = length(vL.xy);
  float u = (r - inner) / (outer - inner);
  if (u < 0.0 || u > 1.0) discard;
  vec4 t = texture2D(map, vec2(u, 0.5));
  vec3 L = normalize(sunPos - vP);
  vec3 V = normalize(cameraPosition - vP);
  float ls = dot(normalW, L), vs = dot(normalW, V);
  float b = ls * vs > 0.0 ? 0.3 + 0.8 * sqrt(abs(ls)) : 0.12 + 0.5 * (1.0 - t.a) * sqrt(abs(ls));
  vec3 oc = vP - center;
  float bb = dot(oc, L), cc = dot(oc, oc) - R * R, disc = bb * bb - cc;
  if (disc > 0.0 && -bb - sqrt(disc) > 0.0) b *= 0.06;
  gl_FragColor = vec4(t.rgb * b, t.a);
  ${TONE}
}`,
  });
}

function sunMaterial(map) {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, power: { value: 1.5 } },
    vertexShader: VERT,
    fragmentShader: `
uniform sampler2D map; uniform float power;
varying vec3 vN; varying vec3 vP; varying vec2 vUv;
void main() {
  float mu = max(dot(normalize(vN), normalize(cameraPosition - vP)), 0.0);
  vec3 tex = texture2D(map, vUv).rgb;
  gl_FragColor = vec4(tex * (0.28 + 0.72 * pow(mu, 0.6)) * power, 1.0);
  ${TONE}
}`,
  });
}

/* ---------- textures ---------- */

const tex = (canvas, srgb = true) => {
  const t = new THREE.CanvasTexture(canvas);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

const cache = {};
async function texturesFor(names) {
  for (const n of names) {
    if (cache[n]) continue;
    if (n === 'earth') {
      const topo = await (await fetch('../node_modules/world-atlas/land-50m.json')).json();
      const e = TX.earth(topo, feature, 2048);
      cache.earth = { day: tex(e.day), night: tex(e.night), spec: tex(e.spec, false), clouds: tex(e.clouds) };
    } else if (n === 'moon') cache.moon = tex(TX.rocky({ s: 5 }));
    else if (n === 'mercury') cache.mercury = tex(TX.rocky({ s: 9, base: '#8C857C', dark: '#6A645C', light: '#B3ABA0', maria: 0.25, craters: 340 }));
    else if (n === 'venus') cache.venus = tex(TX.venus());
    else if (n === 'mars') cache.mars = tex(TX.mars());
    else if (n === 'jupiter') cache.jupiter = tex(TX.jupiter(video.hiRes ? 4096 : 2048));
    else if (n === 'saturn') { cache.saturn = tex(TX.saturn(2048)); cache.rings = tex(TX.saturnRings()); }
    else if (n === 'uranus') cache.uranus = tex(TX.iceGiant('uranus'));
    else if (n === 'neptune') cache.neptune = tex(TX.iceGiant('neptune'));
    else if (n === 'sun') cache.sun = tex(TX.sun());
    else if (n === 'pluto') cache.pluto = tex(TX.pluto());
    else if (n === 'charon') cache.charon = tex(TX.rocky({ s: 13, base: '#A29D97', dark: '#7A7570', light: '#C8C3BC', maria: 0.3, craters: 180, cap: '#5E3A2C', capLat: 68 }));
    await new Promise((r) => setTimeout(r, 0));
  }
}

/* ---------- world objects ---------- */

// Radii in thousands of km (equatorial), axial tilts in degrees.
const BODY = {
  mercury: { r: 2.4397, tilt: 0.03, atmo: null },
  venus: { r: 6.0518, tilt: 177.4, atmo: ['#FFE2A8', 0.35, 0.25] },
  earth: { r: 6.3781, tilt: 23.44, atmo: ['#5FA8FF', 0.9, 0.09] },
  moon: { r: 1.7374, tilt: 6.7, atmo: null },
  mars: { r: 3.3962, tilt: 25.2, atmo: ['#E8A27A', 0.25, 0.08] },
  jupiter: { r: 71.492, flat: 0.93513, tilt: 3.13, atmo: ['#E9D9C0', 0.25, 0.8] },
  saturn: { r: 60.268, flat: 0.90196, tilt: 26.73, atmo: ['#EADCB4', 0.2, 0.8] },
  uranus: { r: 25.559, flat: 0.97707, tilt: 97.8, atmo: ['#BFF2F5', 0.35, 0.4] },
  neptune: { r: 24.764, flat: 0.98292, tilt: 28.3, atmo: ['#6F9BFF', 0.4, 0.4] },
  pluto: { r: 1.1883, tilt: 0, atmo: ['#A9C4FF', 0.12, 0.02] },   // a thin blue haze
  charon: { r: 0.606, tilt: 0, atmo: null },
};

function makePlanet(name, opts = {}) {
  const b = BODY[name];
  const R = b.r;
  const root = new THREE.Group();   // position this
  const tilt = new THREE.Group();   // axial tilt
  const spin = new THREE.Group();   // rotation about the axis
  root.add(tilt);
  tilt.add(spin);
  tilt.rotation.z = -(opts.tilt ?? b.tilt) * Math.PI / 180;
  const geo = new THREE.SphereGeometry(R, 160, 100);
  geo.scale(1, b.flat || 1, 1);
  let mat;
  if (name === 'earth') {
    const t = cache.earth;
    mat = planetMaterial({ map: t.day, night: t.night, spec: t.spec, atmoColor: '#4F9CFF', atmoStrength: 0.75, ambient: 0.006 });
    const clouds = new THREE.Mesh(new THREE.SphereGeometry(R * 1.006, 160, 100), cloudMaterial(t.clouds));
    clouds.renderOrder = 1;
    spin.add(clouds);
    root.userData.clouds = clouds;
  } else {
    mat = planetMaterial({ map: cache[name], atmoColor: b.atmo ? b.atmo[0] : '#000', atmoStrength: b.atmo ? b.atmo[1] : 0, ambient: 0.01 });
  }
  const mesh = new THREE.Mesh(geo, mat);
  spin.add(mesh);
  if (b.atmo && name !== 'moon') {
    const halo = new THREE.Mesh(new THREE.SphereGeometry(R * (1 + b.atmo[2] / R * 8 + 0.01), 96, 64), haloMaterial(R, b.atmo[2] * (name === 'earth' ? 1.4 : 1), name === 'earth' ? '#3F8CFF' : b.atmo[0], name === 'earth' ? 0.9 : 0.35));
    halo.renderOrder = 2;
    root.add(halo);
    root.userData.halo = halo;
  }
  // Saturn's rings; or, with opts.saturnRings, Saturn's rings shrunk in proportion to this planet.
  if ((name === 'saturn' && opts.rings !== false) || opts.saturnRings) {
    const k = name === 'saturn' ? 1 : R / BODY.saturn.r;
    const inner = TX.SATURN_RINGS.inner * k, outer = TX.SATURN_RINGS.outer * k;
    const ring = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 256, 4), ringMaterial(cache.rings, inner, outer, R * (name === 'saturn' ? 0.95 : 0.998)));
    ring.rotation.x = -Math.PI / 2;
    ring.renderOrder = 3;
    tilt.add(ring);
    root.userData.ring = ring;
    mat.uniforms.hasRing.value = 1;
    mat.uniforms.ringInner.value = inner;
    mat.uniforms.ringOuter.value = outer;
    mat.uniforms.ringMap.value = cache.rings;
  }
  root.userData = Object.assign(root.userData, { name, R, flat: b.flat || 1, spin, tilt, mesh, mat });
  scene.add(root);
  return root;
}

// Keep shader uniforms that depend on where things are in step with the scene.
function syncPlanet(p) {
  p.updateMatrixWorld(true);
  const c = new THREE.Vector3().setFromMatrixPosition(p.matrixWorld);
  const u = p.userData;
  if (u.halo) u.halo.material.uniforms.center.value.copy(c);
  if (u.ring) {
    const n = new THREE.Vector3(0, 1, 0).applyQuaternion(u.tilt.getWorldQuaternion(new THREE.Quaternion()));
    u.ring.material.uniforms.center.value.copy(c);
    u.ring.material.uniforms.normalW.value.copy(n);
    u.mat.uniforms.ringCenter.value.copy(c);
    u.mat.uniforms.ringNormal.value.copy(n);
  }
}

function makeSun(radius = 695.7) {
  const root = new THREE.Group();
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 128, 80), sunMaterial(cache.sun));
  root.add(mesh);
  const glowTex = tex(TX.radialGlow(512, [[0, 'rgba(255,220,160,0.9)'], [0.22, 'rgba(255,180,90,0.5)'], [0.4, 'rgba(255,140,60,0.1)'], [0.7, 'rgba(255,120,40,0.02)'], [1, 'rgba(255,120,40,0)']]));
  for (const [s, o] of [[2.5, 0.8], [4.2, 0.22]]) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: o }));
    sp.scale.setScalar(radius * s);
    root.add(sp);
  }
  root.userData = { R: radius, mesh, spin: mesh };
  scene.add(root);
  return root;
}

/* ---------- background sky ---------- */

function makeSky(opts = {}) {
  const sky = new THREE.Group();
  const mw = new THREE.Mesh(new THREE.SphereGeometry(500, 64, 40), new THREE.MeshBasicMaterial({ map: tex(TX.milkyWay()), side: THREE.BackSide, depthWrite: false, toneMapped: false }));
  mw.material.color.setScalar(opts.milky ?? 0.9);
  sky.add(mw);
  const n = 9000;
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), size = new Float32Array(n);
  let s = 7;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const tints = [[0.7, 0.8, 1.0], [1, 1, 1], [1, 0.95, 0.85], [1, 0.8, 0.6], [1, 0.65, 0.5]];
  for (let i = 0; i < n; i++) {
    let y = rnd() * 2 - 1;
    if (rnd() < 0.45) y *= 0.18; // crowd toward the Milky Way
    const a = rnd() * Math.PI * 2, c = Math.sqrt(1 - y * y);
    pos.set([Math.cos(a) * c * 450, y * 450, Math.sin(a) * c * 450], i * 3);
    const m = Math.pow(rnd(), 7);
    const tnt = tints[Math.floor(rnd() * tints.length)];
    const k = 0.25 + m * 2.4;
    col.set([tnt[0] * k, tnt[1] * k, tnt[2] * k], i * 3);
    size[i] = (1.1 + m * 3.6) * renderer.getPixelRatio();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('size', new THREE.BufferAttribute(size, 1));
  const pts = new THREE.Points(g, new THREE.ShaderMaterial({
    vertexShader: 'attribute float size; varying vec3 vC; void main(){ vC = color; gl_PointSize = size; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'varying vec3 vC; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = smoothstep(1.0, 0.0, d); gl_FragColor = vec4(vC * a * a, 1.0); }',
    vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true,
  }));
  sky.add(pts);
  bgScene.add(sky);
  return sky;
}

/* ---------- overlays: captions, labels, title and end cards ---------- */

const capEls = [];
const labelEls = {};
function setupOverlays() {
  $('#title-eyebrow').textContent = 'Space To Scale';
  $('#title-text').innerHTML = video.title;
  $('#title-sub').textContent = video.subtitle || '';
  $('#tag').textContent = video.tag || 'Illustration · sizes to scale';
  for (const [t0, t1, html] of video.captions || []) {
    const el = document.createElement('div');
    el.className = 'cap';
    el.innerHTML = html.replace(/\*(.+?)\*/g, '<em>$1</em>');
    $('#caps').append(el);
    capEls.push({ t0, t1, el });
  }
}

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function overlays(t) {
  const D = video.duration;
  const titleOut = video.titleOut ?? 2.6;
  const ti = 1 - smooth(titleOut - 0.5, titleOut, t);
  $('#title').style.opacity = ti;
  $('#title').style.transform = `translateY(${(1 - ti) * -14}px)`;
  const outroIn = D - (video.outro ?? 3.6);
  const oi = smooth(outroIn, outroIn + 0.6, t);
  $('#outro').style.opacity = oi;
  $('#outro .card').style.transform = `scale(${0.94 + 0.06 * oi})`;
  $('#tag').style.opacity = Math.min(smooth(titleOut - 0.2, titleOut + 0.3, t), 1 - smooth(outroIn - 0.3, outroIn, t)) * 0.9;
  for (const c of capEls) {
    const a = Math.min(smooth(c.t0, c.t0 + 0.35, t), 1 - smooth(c.t1 - 0.3, c.t1, t));
    c.el.style.opacity = a;
    c.el.style.transform = `translateY(${(1 - smooth(c.t0, c.t0 + 0.4, t)) * 16}px)`;
    c.el.style.display = a > 0.001 ? '' : 'none';
  }
  for (const [k, l] of Object.entries(labelEls)) {
    // Name tags stay hidden while the title or end card is up.
    const o = (l.opacity ?? 0) * (1 - ti) * (1 - oi);
    if (o <= 0.001 || !l.pos) { l.el.style.display = 'none'; continue; }
    const p = l.pos.clone().project(l.camera || camera);
    if (p.z > 1) { l.el.style.display = 'none'; continue; }
    l.el.style.display = '';
    l.el.style.opacity = o;
    const x = (p.x * 0.5 + 0.5) * innerWidth, y = (-p.y * 0.5 + 0.5) * innerHeight;
    l.el.style.transform = `translate(${x}px, ${y}px) translate(${l.dx ?? -50}%, ${l.dy ?? -50}%)`;
  }
}

function label(key, o) {
  if (!labelEls[key]) {
    const el = document.createElement('div');
    el.className = 'label';
    $('#labels').append(el);
    labelEls[key] = { el };
  }
  const l = labelEls[key];
  Object.assign(l, o);
  if (o.text !== undefined && l.el.innerHTML !== o.text) l.el.innerHTML = o.text;
  if (o.cls !== undefined) l.el.className = 'label ' + o.cls;
  return l;
}

/* ---------- helpers for the video timelines ---------- */

const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeSine = (x) => -(Math.cos(Math.PI * x) - 1) / 2;
// keys: [[time, value], ...] where value is a number or an array of numbers.
function track(keys, t, fn = ease) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, a] = keys[i], [t1, b] = keys[i + 1];
    if (t <= t1) {
      const f = fn((t - t0) / (t1 - t0));
      return Array.isArray(a) ? a.map((v, j) => v + (b[j] - v) * f) : a + (b - a) * f;
    }
  }
  return keys[keys.length - 1][1];
}
const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);
function cam(pos, target, fov) {
  camera.position.copy(Array.isArray(pos) ? V(pos) : pos);
  camera.lookAt(Array.isArray(target) ? V(target) : target);
  if (fov) camera.fov = fov;
  camera.updateProjectionMatrix();
}

const W = {
  THREE, scene, camera, bh, bloom, renderer, shared, label, track, ease, easeSine, smooth, cam, V,
  planet: makePlanet, sun: makeSun, sky: null, sync: syncPlanet, mode: 'space', tex: cache,
  set sunPos(v) { shared.sunPos.value.copy(Array.isArray(v) ? V(v) : v); },
};

/* ---------- boot ---------- */

async function boot() {
  setupOverlays();
  document.body.classList.toggle('landscape', aspect > 1);
  await texturesFor(video.textures || []);
  W.sky = makeSky(video.sky || {});
  W.footage = makeFootage();
  if (video.setup) await video.setup(W);
  studio.ready = true;
  if (params.has('play')) {
    const t0 = performance.now();
    const loop = () => { studio.render(((performance.now() - t0) / 1000) % video.duration); requestAnimationFrame(loop); };
    loop();
  } else if (params.has('t')) studio.render(Number(params.get('t')));
}

/* ---------- footage: a picture or a clip of frames behind the captions ---------- */

function makeFootage() {
  const box = document.createElement('div');
  box.id = 'footage';
  box.style.cssText = 'position:fixed;inset:0;overflow:hidden;display:none;background:#000';
  const img = new Image();
  img.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform-origin:50% 50%';
  // A soft dark fade at the top keeps the captions readable over a bright sky.
  const scrim = document.createElement('div');
  scrim.style.cssText = 'position:absolute;inset:0;background:linear-gradient(to bottom,rgba(2,4,12,0.62),rgba(2,4,12,0.28) 30%,rgba(2,4,12,0) 46%)';
  box.append(img, scrim);
  $('#stage').after(box);
  return {
    // src: an image URL, or null to show the 3D scene. scale and x, y (percent) move the picture.
    async show(src, { scale = 1, x = 0, y = 0 } = {}) {
      box.style.display = src ? '' : 'none';
      if (!src) return;
      if (img.getAttribute('src') !== src) {
        img.src = src;
        await img.decode().catch(() => {});
      }
      img.style.transform = `translate(${x}%, ${y}%) scale(${scale})`;
    },
  };
}

const studio = {
  ready: false,
  duration: video.duration,
  thumbT: video.thumbT ?? 3,
  // [dx, dy] in CSS pixels slides the picture sideways without changing the perspective (used for channel art).
  shift: null,
  async render(t) {
    if (studio.shift) camera.setViewOffset(innerWidth, innerHeight, -studio.shift[0], -studio.shift[1], innerWidth, innerHeight);
    else if (camera.view && camera.view.enabled) camera.clearViewOffset();
    await video.update(t, W);
    bgPass.enabled = W.mode !== 'bh';
    bhPass.enabled = W.mode === 'bh';
    if (W.mode === 'bh') bh.update(t);
    for (const o of scene.children) if (o.userData && o.userData.spin && o.userData.mat) syncPlanet(o);
    bgCamera.quaternion.copy(camera.quaternion);
    bgCamera.fov = camera.fov;
    bgCamera.updateProjectionMatrix();
    composer.render();
    overlays(t);
  },
  // Thumbnail mode: big words over the frame (or none, for channel art).
  thumb(on, words = video.thumb) {
    document.body.classList.toggle('thumb', on);
    W.thumb = on;
    document.body.classList.toggle('thumb-labels', on && !!video.thumbLabels);
    // Optional framing just for the thumbnail: zoom out, and slide the picture.
    camera.zoom = on ? video.thumbZoom ?? 1 : 1;
    studio.shift = on ? video.thumbShift ?? null : null;
    $('#thumb-text').innerHTML = on ? (words || '') : '';
  },
};
window.studio = studio;
boot().catch((e) => { console.error(e); document.title = 'ERROR ' + e.message; });
