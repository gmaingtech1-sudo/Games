// The director: renderer, post-processing, scene switching, titles and subtitles.
// film.render(t) draws the frame at absolute time t (seconds). Every frame is a pure function of t.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { clamp, smooth, lerp, ease, disposeTree } from './core.js';

export const W = 1280, H = 544;

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null }, uTime: { value: 0 }, uVig: { value: 0.35 }, uGrain: { value: 0.035 }, uFlash: { value: 0 },
    uFlashColor: { value: new THREE.Color(1, 1, 1) }, uFade: { value: 0 }, uTint: { value: new THREE.Vector3(1, 1, 1) },
    uSat: { value: 1 }, uContrast: { value: 1.04 }, uLift: { value: new THREE.Vector3(0, 0, 0) }, uAspect: { value: W / H },
    uAberr: { value: 0 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform float uTime, uVig, uGrain, uFlash, uFade, uSat, uContrast, uAspect, uAberr;
    uniform vec3 uFlashColor, uTint, uLift;
    varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec2 d = vUv - 0.5;
      vec3 c;
      if (uAberr > 0.0) {
        c.r = texture2D(tDiffuse, vUv + d * uAberr).r;
        c.g = texture2D(tDiffuse, vUv).g;
        c.b = texture2D(tDiffuse, vUv - d * uAberr).b;
      } else c = texture2D(tDiffuse, vUv).rgb;
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, uSat);
      c = (c - 0.5) * uContrast + 0.5;
      c = c * uTint + uLift * (1.0 - c);
      d.x *= uAspect * 0.75;
      float v = smoothstep(0.85, 0.2, length(d));
      c *= mix(1.0, v, uVig);
      c += (h(vUv * 1000.0 + fract(uTime * 7.13)) - 0.5) * uGrain;
      c = mix(c, uFlashColor, clamp(uFlash, 0.0, 1.0));
      c *= 1.0 - clamp(uFade, 0.0, 1.0);
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`,
};

export const LOOK = () => ({
  bloom: 0.7, radius: 0.5, threshold: 0.78, exposure: 1.12, fill: 1.0, vig: 0.4, grain: 0.035, flash: 0, flashColor: [1, 1, 1],
  fade: 0, tint: [1, 1, 1], sat: 1.0, contrast: 1.04, lift: [0, 0, 0], aberr: 0,
});

// split a long line into subtitle chunks timed by their share of characters
function chunkLine(line) {
  const max = 92;
  const parts = [];
  const sentences = line.text.match(/[^.!?]+[.!?]*(\s|$)/g) || [line.text];
  let cur = '';
  for (const s0 of sentences) {
    const s = s0.trim();
    if (!s) continue;
    if ((cur + ' ' + s).trim().length <= max) cur = (cur + ' ' + s).trim();
    else {
      if (cur) parts.push(cur);
      if (s.length <= max) cur = s;
      else {
        // split long sentence at commas / colons
        const bits = s.split(/(?<=[,;:])\s+/);
        cur = '';
        for (const b of bits) {
          if ((cur + ' ' + b).trim().length <= max) cur = (cur + ' ' + b).trim();
          else { if (cur) parts.push(cur); cur = b; }
        }
      }
    }
  }
  if (cur) parts.push(cur);
  const total = parts.reduce((a, p) => a + p.length, 0);
  let t = line.start;
  const dur = line.end - line.start;
  return parts.map((p) => {
    const d = (dur * p.length) / total;
    const c = { text: p, start: t, end: t + d, who: line.who };
    t += d;
    return c;
  });
}

const WHISPER = new Set(['VOICE', 'ECHO', 'WATCH', 'WARN']);

export class Film {
  constructor({ canvas, timeline, scenes, overlay, quality = 1 }) {
    this.T = timeline;
    this.registry = scenes;
    this.overlay = overlay;
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }));
    r.setPixelRatio(1);
    r.setSize(W, H, false);
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: quality > 0 ? 4 : 0 });
    this.composer = new EffectComposer(r, rt);
    this.composer.setPixelRatio(1);
    this.composer.setSize(W, H);
    this.renderPass = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera());
    this.bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.8, 0.5, 0.75);
    this.output = new OutputPass();
    this.grade = new ShaderPass(GradeShader);
    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloom);
    this.composer.addPass(this.output);
    this.composer.addPass(this.grade);
    this.cur = null;
    this.subs = [];
    for (const s of timeline.scenes) for (const l of s.lines) for (const c of chunkLine(l)) this.subs.push({ ...c, start: c.start + s.start, end: c.end + s.start });
    this.lastSub = null;
    this.lastCard = null;
  }

  sceneAt(t) {
    const S = this.T.scenes;
    for (let i = 0; i < S.length; i++) if (t < S[i].end || i === S.length - 1) return i;
    return S.length - 1;
  }

  build(i) {
    if (this.cur) {
      disposeTree(this.cur.scene);
      this.cur = null;
    }
    const S = this.T.scenes[i];
    const scene = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(40, W / H, 0.05, 900);
    scene.add(cam);
    const fillLight = new THREE.PointLight(0xfff2e6, 1, 7, 1.4);
    fillLight.position.set(0.3, 0.4, 0);
    cam.add(fillLight);
    const ctx = makeCtx(S, scene, cam, this);
    ctx.fillLight = fillLight;
    const builder = this.registry[S.id];
    ctx.update = builder ? builder(ctx) : () => {};
    ctx.index = i;
    this.cur = ctx;
    // compile shaders now so the first frame isn't stalled mid-shot
    this.renderer.compile(scene, cam);
  }

  render(t) {
    const i = this.sceneAt(t);
    if (!this.cur || this.cur.index !== i) this.build(i);
    const ctx = this.cur;
    const S = ctx.S;
    const lt = clamp(t - S.start, 0, S.end - S.start);
    ctx.look = { ...LOOK(), ...ctx.base };
    ctx.drift = ctx.baseDrift;
    ctx.update(lt);
    for (const f of ctx.tickers) f(lt);
    // fades between scenes
    const fin = ctx.fadeIn, fout = ctx.fadeOut;
    let fade = 0;
    if (fin > 0) fade = Math.max(fade, 1 - smooth(lt, 0, fin));
    if (fout > 0) fade = Math.max(fade, smooth(lt, ctx.dur - fout, ctx.dur));
    const L = ctx.look;
    L.fade = Math.max(L.fade, fade);
    this.applyLook(L, t);
    ctx.fillLight.intensity = L.fill;
    // camera drift (handheld feel), a pure function of time
    const cam = ctx.cam;
    if (ctx.drift > 0) {
      const d = ctx.drift;
      cam.rotation.x += Math.sin(t * 0.71) * 0.004 * d + Math.sin(t * 1.93) * 0.002 * d;
      cam.rotation.y += Math.sin(t * 0.53 + 1) * 0.005 * d + Math.sin(t * 1.37) * 0.002 * d;
    }
    if (ctx.shake > 0) {
      const k = ctx.shake;
      cam.position.x += Math.sin(t * 61) * 0.03 * k;
      cam.position.y += Math.sin(t * 47 + 2) * 0.03 * k;
      cam.rotation.z += Math.sin(t * 53) * 0.01 * k;
    }
    ctx.shake = 0;
    cam.updateProjectionMatrix();
    this.renderPass.scene = ctx.scene;
    this.renderPass.camera = cam;
    this.composer.render();
    this.overlays(t, ctx, lt);
  }

  applyLook(L, t) {
    this.bloom.strength = L.bloom;
    this.bloom.radius = L.radius;
    this.bloom.threshold = L.threshold;
    this.renderer.toneMappingExposure = L.exposure;
    const u = this.grade.uniforms;
    u.uTime.value = t;
    u.uVig.value = L.vig;
    u.uGrain.value = L.grain;
    u.uFlash.value = L.flash;
    u.uFlashColor.value.setRGB(...L.flashColor);
    u.uFade.value = L.fade;
    u.uTint.value.set(...L.tint);
    u.uSat.value = L.sat;
    u.uContrast.value = L.contrast;
    u.uLift.value.set(...L.lift);
    u.uAberr.value = L.aberr;
  }

  overlays(t, ctx, lt) {
    const o = this.overlay;
    if (!o) return;
    // subtitles
    let sub = null;
    for (const s of this.subs) if (t >= s.start && t < s.end + 0.25) { sub = s; }
    const key = sub ? sub.text : '';
    if (key !== this.lastSub) {
      this.lastSub = key;
      o.subs.textContent = key;
      o.subs.classList.toggle('whisper', !!sub && WHISPER.has(sub.who));
    }
    o.subs.style.opacity = o.ccOff ? 0 : 1;
    // chapter card
    const S = ctx.S;
    if (S.title && S.id !== 'title' && S.id !== 'credits') {
      const k = Math.min(smooth(lt, 0.25, 0.95), 1 - smooth(lt, 2.4, 3.1));
      if (this.lastCard !== S.id) {
        this.lastCard = S.id;
        o.cardLabel.textContent = S.label;
        o.cardTitle.textContent = S.title;
      }
      o.card.style.opacity = k.toFixed(3);
      o.card.style.transform = `translateY(${((1 - k) * 6).toFixed(2)}px)`;
    } else o.card.style.opacity = 0;
    // main title & credits are driven by their scenes
    o.title.style.opacity = (ctx.titleK ?? 0).toFixed(3);
    o.titleSub.style.opacity = (ctx.titleSubK ?? 0).toFixed(3);
    o.credits.style.opacity = (ctx.creditsK ?? 0).toFixed(3);
    if (ctx.creditsY != null) o.creditsRoll.style.transform = `translateY(${ctx.creditsY.toFixed(1)}px)`;
  }
}

// ---------------------------------------------------------------- the toolkit each scene script gets

function makeCtx(S, scene, cam, film) {
  const dur = S.end - S.start;
  const cueMap = S.cues || {};
  const byCue = {};
  for (const l of S.lines) if (l.cue) byCue[l.cue] = l;
  const v = new THREE.Vector3();
  const tgt = new THREE.Vector3();
  const ctx = {
    S, scene, cam, film, dur, THREE,
    base: {}, look: LOOK(), tickers: [], fadeIn: 0.6, fadeOut: 0.6, baseDrift: 1, drift: 1, shake: 0,
    titleK: 0, titleSubK: 0, creditsK: 0, creditsY: null,
    cue(name, off = 0) {
      if (!(name in cueMap)) { console.warn('missing cue', S.id, name); return off; }
      return cueMap[name] + off;
    },
    cueEnd(name, off = 0) {
      const l = byCue[name];
      if (!l) { console.warn('missing cue', S.id, name); return off; }
      return l.end + off;
    },
    // mouth opening (0..1) for a speaker at local time lt
    talk(who, lt) {
      for (const l of S.lines) {
        if (l.who !== who || lt < l.start || lt > l.end) continue;
        const f = (lt - l.start) * 30;
        const i = Math.floor(f);
        const a = +(l.env[i] ?? 0), b = +(l.env[i + 1] ?? 0);
        return clamp(lerp(a, b, f - i) / 9) * 0.9;
      }
      return 0;
    },
    speaking(who, lt) { return S.lines.some((l) => l.who === who && lt >= l.start - 0.1 && lt <= l.end + 0.1); },
    add(...objs) { for (const o of objs) scene.add(o); return objs[0]; },
    tick(f) { ctx.tickers.push(f); return f; },
    aim(p, t, fov = null) {
      cam.position.set(p[0], p[1], p[2]);
      cam.lookAt(t[0], t[1], t[2]);
      if (fov) cam.fov = fov;
    },
    // shots: [[start, shot], ...] sorted by start. shot = {p, t, p2, t2, fov, fov2, e, dur} or a function(st, lt, len)
    shots(lt, list) {
      let k = 0;
      for (let i = 0; i < list.length; i++) if (lt >= list[i][0]) k = i;
      let [t0, sh] = list[k];
      const t1 = k + 1 < list.length ? list[k + 1][0] : dur;
      const st = lt - t0, len = t1 - t0;
      if (typeof sh === 'function') sh = sh(st, lt, len);
      if (sh) {
        const u = (sh.e || ease.inOut)(clamp(st / (sh.dur ?? len)));
        const p = sh.p, p2 = sh.p2 || sh.p, q = sh.t, q2 = sh.t2 || sh.t;
        v.set(lerp(p[0], p2[0], u), lerp(p[1], p2[1], u), lerp(p[2], p2[2], u));
        tgt.set(lerp(q[0], q2[0], u), lerp(q[1], q2[1], u), lerp(q[2], q2[2], u));
        cam.position.copy(v);
        cam.lookAt(tgt);
        cam.fov = lerp(sh.fov ?? 40, sh.fov2 ?? sh.fov ?? 40, u);
        if (sh.roll) cam.rotation.z += sh.roll;
      }
      return k;
    },
    // orbit a point: angle a (radians), radius r, height h
    orbit(c, a, r, h, fov = 40, look = null) {
      cam.position.set(c[0] + Math.sin(a) * r, c[1] + h, c[2] + Math.cos(a) * r);
      const l = look || c;
      cam.lookAt(l[0], l[1], l[2]);
      cam.fov = fov;
    },
  };
  return ctx;
}
