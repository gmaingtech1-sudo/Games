/* The videos. Each has a title, captions ([start, end, text], with *words*
   in gold), the textures it needs, setup() to build the scene and
   update(t) to place the camera and objects at time t (seconds).
   Distances are in thousands of km, except in the black hole video, where
   the event horizon's radius is 1. */

const DEG = Math.PI / 180;
const lerp = (a, b, f) => a + (b - a) * f;

function orbitCam(W, target, dist, azDeg, elDeg, fov = 40, roll = 0) {
  const az = azDeg * DEG, el = elDeg * DEG;
  const p = [target[0] + dist * Math.cos(el) * Math.sin(az), target[1] + dist * Math.sin(el), target[2] + dist * Math.cos(el) * Math.cos(az)];
  W.cam(p, target, fov);
  if (roll) W.camera.rotateZ(roll * DEG);
}
// Interpolate distances in log space, so zooms feel even.
const logTrack = (W, keys, t) => Math.exp(W.track(keys.map(([k, v]) => [k, Math.log(v)]), t));
// Spin a planet so a given longitude faces the +Z axis.
const face = (p, lonDeg) => { p.userData.spin.rotation.y = -(lonDeg + 90) * DEG; };
function surfacePoint(W, p, latDeg, lonDeg) {
  const { R } = p.userData;
  const flat = p.userData.flat || 1;
  const la = latDeg * DEG, lo = lonDeg * DEG;
  const v = new W.THREE.Vector3(R * Math.cos(la) * Math.cos(lo), R * Math.sin(la) * flat, -R * Math.cos(la) * Math.sin(lo));
  p.updateMatrixWorld(true);
  return p.userData.spin.localToWorld(v);
}
const fadeIn = (W, a, b, t) => W.smooth(a, b, t);
const window01 = (W, a, b, c, d, t) => Math.min(W.smooth(a, b, t), 1 - W.smooth(c, d, t));

export const VIDEOS = {};

/* ===================== 1. The Sun ===================== */

VIDEOS.sun = {
  title: 'How big is <em>the Sun</em>, really?',
  subtitle: 'Earth and the Sun, side by side at their real sizes',
  thumb: 'Earth vs<br><em>the Sun</em>', thumbT: 19, thumbLabels: true,
  tag: 'Illustration · sizes to scale, not distance',
  duration: 42,
  music: 'drift',
  textures: ['earth', 'sun'],
  sky: { milky: 0.6 },
  captions: [
    [3.0, 8.4, 'This is *Earth*. It’s about 12,700 km wide.'],
    [8.8, 14.4, 'Now let’s put it next to *the Sun*…'],
    [14.8, 20.4, 'The Sun is *109 times* wider than Earth.'],
    [20.8, 26.2, 'About *1.3 million* Earths could fit inside it.'],
    [26.6, 32.0, 'It holds *99.8%* of all the mass in our Solar System.'],
    [32.4, 37.8, 'And it’s an ordinary star. Our galaxy has *hundreds of billions* more.'],
  ],
  setup(W) {
    this.sunObj = W.sun(695.7);
    this.earth = W.planet('earth');
    this.E = [-348, 990, 0];
    this.earth.position.set(...this.E);
    W.sunPos = [0, 0, 0];
    W.bloom.strength = 0.55;
    W.bloom.threshold = 0.85;
    W.sky.rotation.set(0.4, 0.2, 0.9);
  },
  update(t, W) {
    const E = this.E, T = [0, 557, 0];
    face(this.earth, 20 + t * 1.2);
    this.earth.userData.clouds.rotation.y = t * 0.004;
    this.sunObj.userData.mesh.rotation.y = t * 0.01;
    // Pull back from Earth to show the Sun. The aim moves with the distance,
    // so Earth stays in frame all the way out.
    const k = W.ease(W.smooth(8.6, 15.2, t));
    const d0 = 46 - Math.min(t, 8.6) * 0.6, d1 = 4248 + Math.max(0, t - 15) * 20;
    const dist = Math.exp(lerp(Math.log(d0), Math.log(d1), k));
    const f = (dist - d0) / (d1 - d0);
    const target = E.map((v, i) => lerp(v, T[i], f));
    const az = lerp(24 + t * 0.8, 0, k);
    orbitCam(W, target, dist, az, lerp(-14, 0, k), 40);
    const pin = window01(W, 14.2, 15.2, 37.8, 38.2, t);
    W.label('earth', { text: 'Earth', pos: W.V(E), dy: -175, opacity: pin, cls: 'big' });
    W.label('earthRing', { text: '', pos: W.V(E), opacity: pin, cls: 'ring' });
    W.label('sun', { text: 'The Sun', pos: W.V([0, -560, 0]), opacity: window01(W, 14.6, 15.6, 37.8, 38.2, t), cls: 'big gold' });
  },
};

/* ===================== 2. Jupiter ===================== */

VIDEOS.jupiter = {
  title: 'Jupiter’s storm is <em>bigger than Earth</em>',
  subtitle: 'The Great Red Spot, next to our whole planet',
  thumb: 'This storm<br>is <em>bigger<br>than Earth</em>', thumbT: 18.5,
  duration: 41.5,
  music: 'storm',
  hiRes: true,
  textures: ['jupiter', 'earth'],
  captions: [
    [3.0, 8.4, 'This is *Jupiter*, the biggest planet in our Solar System.'],
    [8.8, 14.2, 'It’s so big that about *1,300 Earths* could fit inside.'],
    [14.6, 20.4, 'See that red swirl? It’s a storm *wider than the whole Earth*.'],
    [20.8, 26.2, 'It has been raging for *at least 190 years*.'],
    [26.6, 32.0, 'Jupiter spins so fast that a day there lasts *under 10 hours*.'],
    [32.4, 37.4, 'And you couldn’t land on it. There’s *no solid surface*, just deeper and deeper gas.'],
  ],
  setup(W) {
    this.jup = W.planet('jupiter', { tilt: 0 });
    this.earth = W.planet('earth');
    W.sunPos = [6e6, 2.2e6, 7e6];
    W.bloom.strength = 0.35;
    W.bloom.threshold = 0.9;
    W.sky.rotation.set(1.1, 0.3, 0.2);
  },
  update(t, W) {
    const J = this.jup, E = this.earth;
    // Spin: slow, a time-lapse burst for the "day" caption, then slow again.
    const spin = W.track([[0, 16], [14, 30], [26.4, 40], [32, 220], [42, 240]], t, (x) => x);
    face(J, 40 + 30 - spin);
    face(E, 10 + t * 2);
    E.userData.clouds.rotation.y = t * 0.004;
    const grs = surfacePoint(W, J, -22.3, 40);
    const n = grs.clone().normalize();
    const side = new W.THREE.Vector3(0, 1, 0).cross(n).normalize(); // points west along the surface

    // Earth: beside Jupiter, then in front of the storm, then away.
    const E1 = new W.THREE.Vector3(34, -104, 46);
    const E2 = grs.clone().addScaledVector(n, 1).addScaledVector(side, -17.5);
    const away = new W.THREE.Vector3(300, -120, 200);
    const a = W.ease(W.smooth(8.6, 10.6, t)), b = W.ease(W.smooth(14.4, 17.2, t)), c = W.ease(W.smooth(26.4, 28.6, t));
    const pos = away.clone().lerp(E1, a).lerp(E2, b).lerp(away, c);
    E.position.copy(pos);
    E.visible = t > 8.4 && t < 29;

    // Camera: wide, then down to the storm, then wide again.
    const wide = { tgt: [0, 0, 0], d: logTrack(W, [[0, 560], [8.4, 440], [14.4, 400]], t) };
    const k = W.ease(W.smooth(14.4, 17.4, t)) * (1 - W.ease(W.smooth(26.2, 29.4, t)));
    const close = grs.clone().addScaledVector(side, -8.5);
    const tgt = W.V(wide.tgt).lerp(close, k);
    const dist = Math.exp(lerp(Math.log(t < 20 ? wide.d : 470 + (t - 29) * 3), Math.log(100 - (t - 17) * 0.8), k));
    const dir = W.V([Math.sin(-8 * DEG), Math.sin(4 * DEG), Math.cos(8 * DEG)]).normalize().lerp(n.clone().add(W.V([0.04, 0.02, 0])).normalize(), k).normalize();
    W.cam(tgt.clone().addScaledVector(dir, dist), tgt, 40);

    W.label('earth', { text: 'Earth', pos: E.position.clone().add(W.V([0, 7.5, 0])), dy: -110, opacity: window01(W, 10.4, 11.2, 26.2, 26.8, t) });
    W.label('grs', { text: 'Great Red Spot', pos: grs.clone().addScaledVector(n, 2), dy: 90, opacity: window01(W, 17.2, 18.0, 26.2, 26.8, t), cls: 'gold' });
  },
};

/* ===================== 3. Saturn ===================== */

VIDEOS.saturn = {
  title: 'Saturn would <em>float</em> in a bathtub',
  subtitle: 'Rings, a six-sided storm, and a planet lighter than water',
  thumb: 'Saturn<br>would <em>float</em>', thumbT: 6,
  duration: 41.5,
  music: 'rings',
  textures: ['saturn'],
  captions: [
    [3.0, 8.4, 'Saturn’s rings are about *270,000 km* across…'],
    [8.8, 14.2, '…but in most places they’re only about *10 metres* thick.'],
    [14.6, 20.0, 'They’re made of chunks of *ice*, from specks of dust to boulders as big as a house.'],
    [20.4, 25.8, 'At the north pole spins a *six-sided storm*. Each side is wider than Earth.'],
    [26.2, 31.6, 'Saturn is so light for its size, it would *float* in a big enough bathtub.'],
    [32.0, 37.4, 'And it has *more than 270 moons*, the most of any planet.'],
  ],
  setup(W) {
    this.sat = W.planet('saturn', { tilt: 0 });
    W.sunPos = W.V([-0.55, 0.42, 0.72]).normalize().multiplyScalar(1e7);
    W.bloom.strength = 0.3;
    W.bloom.threshold = 0.9;
    W.sky.rotation.set(0.2, 1.4, 0.6);
  },
  update(t, W) {
    const S = this.sat;
    S.userData.spin.rotation.y = t * 0.03;
    // Camera keyframes: [time, distance, azimuth, elevation, roll, target y]
    const keys = [
      [0, 820, 18, 24, -24, 0],
      [8.4, 700, 26, 18, -26, 0],
      [11.0, 640, 34, 0.6, -8, 0],
      [14.2, 620, 38, 0.4, -6, 0],
      [16.4, 230, 58, 5, -12, 0],
      [20.0, 205, 70, 4, -14, 0],
      [22.4, 150, 60, 70, 0, 40],
      [25.8, 135, 90, 78, 0, 45],
      [28.6, 760, 10, 22, -24, 0],
      [41.5, 720, -6, 26, -22, 0],
    ];
    const k = (i) => W.track(keys.map((r) => [r[0], r[i]]), t);
    const d = logTrack(W, keys.map((r) => [r[0], r[1]]), t);
    // Near the rings, look at a spot on the B ring instead of the planet's centre.
    const ringLook = window01(W, 14.4, 16.4, 20.0, 22.0, t);
    const tgt = [lerp(0, -95, ringLook), k(5), lerp(0, 40, ringLook)];
    orbitCam(W, tgt, d, k(2), k(3), 40, k(4));
  },
};

/* ===================== 4. Every planet between Earth and the Moon ===================== */

const LINE = ['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
const NAMES = { mercury: 'Mercury', venus: 'Venus', mars: 'Mars', jupiter: 'Jupiter', saturn: 'Saturn', uranus: 'Uranus', neptune: 'Neptune' };

VIDEOS.lineup = {
  title: 'Every planet fits <em>between Earth and the Moon</em>',
  subtitle: 'Sizes and distance both to scale',
  thumb: 'Every planet<br><em>fits in this gap</em>', thumbT: 30, thumbZoom: 0.84, thumbShift: [0, 44], thumbLabels: true,
  tag: 'Illustration · sizes and distance to scale',
  duration: 40.5,
  music: 'voyage',
  textures: ['earth', 'moon', ...LINE],
  captions: [
    [3.0, 8.4, 'When the Moon is at its farthest, it’s about *405,000 km* from Earth.'],
    [8.8, 14.0, 'That’s a big gap. How big? Let’s fill it with *every other planet*.'],
    [25.0, 30.4, 'They *all* fit, with room to spare.'],
    [30.8, 36.4, 'Space is mostly… *space*.'],
  ],
  setup(W) {
    const T = W.THREE;
    this.earth = W.planet('earth', { tilt: 0 });
    this.moon = W.planet('moon', { tilt: 0 });
    this.moon.position.set(0, 405, 0);
    this.planets = [];
    let y = 6.378;
    for (const n of LINE) {
      const p = W.planet(n, { tilt: 0 });
      const box = new T.Box3().setFromObject(p.userData.mesh);
      const h = (box.max.y - box.min.y) / 2;
      p.userData.y = y + h;
      p.userData.top = y + 2 * h;
      y += 2 * h;
      p.position.set(600, p.userData.y, 0);
      this.planets.push(p);
    }
    this.stackTop = y;
    // A dashed line showing the gap.
    const g = new T.BufferGeometry().setFromPoints([new T.Vector3(0, 6.6, 0), new T.Vector3(0, 403.1, 0)]);
    this.line = new T.Line(g, new T.LineDashedMaterial({ color: 0xffc861, dashSize: 5, gapSize: 5, transparent: true, opacity: 0 }));
    this.line.computeLineDistances();
    W.scene.add(this.line);
    W.sunPos = [9e6, 2.5e6, 6e6];
    W.bloom.strength = 0.25;
    W.bloom.threshold = 0.92;
    W.sky.rotation.set(0.5, 0.9, 0.1);
  },
  update(t, W) {
    face(this.earth, -20 + t * 2);
    this.earth.userData.clouds.rotation.y = t * 0.004;
    face(this.moon, 0);
    this.line.material.opacity = window01(W, 3.2, 4.2, 13.6, 14.4, t) * 0.9;
    const start = 14.2, gap = 1.5;
    this.planets.forEach((p, i) => {
      const t0 = start + i * gap;
      const f = W.ease(W.smooth(t0, t0 + 1.1, t));
      p.position.x = lerp(380, 0, f);
      p.position.z = lerp(-120, 0, f);
      p.visible = t > t0 - 0.05;
      p.userData.spin.rotation.y = t * 0.08;
      const name = p.userData.name;
      W.label(name, { text: NAMES[name], pos: p.position.clone().add(W.V([-p.userData.R - 4, 0, 0])), dx: -100, opacity: window01(W, t0 + 0.6, t0 + 1.0, t0 + 2.4, t0 + 2.9, t) });
    });
    // Camera: frame the whole gap, zoom in on Earth for the small planets,
    // then pull back as the stack grows.
    const tgtY = W.track([[0, 280], [14.0, 272], [15.0, 16], [17.6, 20], [19.8, 110], [24.8, 275], [40.5, 268]], t);
    const d = logTrack(W, [[0, 1040], [8.6, 1000], [14.0, 1000], [15.0, 70], [17.6, 92], [19.8, 420], [24.8, 1000], [40.5, 960]], t);
    orbitCam(W, [0, tgtY, 0], d, -18 + t * 0.4, 8, 40);
    // The thumbnail tags both ends of the gap; at this scale Earth and the Moon are only dots.
    const both = W.thumb ? 1 : window01(W, 0.4, 1.0, 13.6, 14.2, t);
    W.label('earthL', { text: 'Earth', pos: W.V([7.5, 0, 0]), dx: 12, opacity: both, cls: 'big' });
    W.label('moonL', { text: 'Moon', pos: W.V([3, 405, 0]), dx: 14, opacity: Math.max(both, window01(W, 24.6, 25.4, 36.4, 36.8, t)), cls: 'big' });
    W.label('gap', { text: '405,000 km', pos: W.V([0, 205, 0]), dx: 14, opacity: window01(W, 3.4, 4.2, 13.6, 14.2, t), cls: 'gold' });
    W.label('spare', { text: 'room to spare', pos: W.V([-6, (this.stackTop + 403) / 2, 0]), dx: -100, opacity: W.thumb ? 0 : window01(W, 25.6, 26.4, 36.4, 36.8, t), cls: 'gold' });
  },
};

/* ===================== 5. The black hole ===================== */

VIDEOS.blackhole = {
  title: 'What a <em>black hole</em> really looks like',
  subtitle: 'The giant at the centre of our galaxy',
  thumb: 'The monster<br>at the <em>centre<br>of our galaxy</em>', thumbT: 24,
  tag: 'Illustration · artist’s impression',
  duration: 41,
  music: 'horizon',
  textures: [],
  captions: [
    [3.0, 8.4, 'This is <em>Sagittarius A*</em>, the black hole at the centre of our galaxy.'],
    [8.8, 14.2, 'It’s about *4 million times* heavier than the Sun.'],
    [14.6, 20.4, 'Yet its event horizon would fit inside *Mercury’s orbit*.'],
    [20.8, 26.2, 'Its gravity bends light, so you can see the *far side* of the glowing gas too.'],
    [26.6, 32.0, 'Anything that falls past the event horizon can never get out. *Not even light.*'],
    [32.4, 37.0, 'Luckily, it’s *26,000 light-years* away.'],
  ],
  setup(W) {
    const T = W.THREE;
    W.mode = 'bh';
    W.bloom.strength = 0.6;
    W.bloom.threshold = 0.8;
    W.bloom.radius = 0.5;
    // Mercury's orbit around the Sun, drawn to the same scale: 57.9 million km
    // is 4.56 times this black hole's event horizon radius (12.7 million km).
    const pts = [];
    for (let i = 0; i <= 200; i++) { const a = i / 200 * Math.PI * 2; pts.push(new T.Vector3(Math.cos(a) * 4.56, 0, Math.sin(a) * 4.56)); }
    this.ring = new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineDashedMaterial({ color: 0x7fd6ff, dashSize: 0.25, gapSize: 0.18, transparent: true, opacity: 0, depthTest: false }));
    this.ring.computeLineDistances();
    W.scene.add(this.ring);
    W.bh.uniforms.skyRot.value.setFromMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(0.5, 0.3, 0.8)));
  },
  update(t, W) {
    // [time, distance, azimuth, elevation, roll]
    const keys = [
      [0, 110, -30, 9, -6],
      [8.4, 56, -10, 7, -5],
      [14.4, 50, 0, 9, -4],
      [16.8, 40, 12, 32, 0],
      [20.4, 38, 20, 34, 0],
      [23.2, 36, 34, 3.5, -3],
      [26.4, 34, 44, 3, -3],
      [32.0, 27, 60, 4, -4],
      [41, 24, 76, 5, -4],
    ];
    const d = logTrack(W, keys.map((r) => [r[0], r[1]]), t);
    const k = (i) => W.track(keys.map((r) => [r[0], r[i]]), t);
    orbitCam(W, [0, 0, 0], d, k(2), k(3), 40, k(4));
    W.camera.updateMatrixWorld();
    this.ring.material.opacity = window01(W, 15.2, 16.4, 20.2, 21.0, t) * 0.95;
    W.label('merc', { text: 'Mercury’s orbit<small>to the same scale</small>', pos: W.V([0, 0, 4.56]), dy: 30, opacity: window01(W, 16.4, 17.2, 20.2, 20.8, t), cls: 'gold' });
  },
};

/* ===================== Channel trailer (landscape) ===================== */

VIDEOS.trailer = {
  title: 'The universe, <em>to scale</em>',
  subtitle: 'Planets, stars and black holes at their real sizes',
  thumb: 'Space<br><em>To Scale</em>', thumbT: 26,
  tag: 'Illustration · sizes to scale',
  duration: 36,
  titleOut: 4.4,
  outro: 4.6,
  music: 'home',
  textures: ['earth', 'sun', 'jupiter', 'saturn'],
  captions: [
    [5.2, 10.2, 'Planets at their *real sizes*…'],
    [11.0, 16.2, '…next to each other, so you can *see the difference*.'],
    [17.0, 22.2, 'Stars that dwarf *everything* we know…'],
    [23.0, 30.4, '…and the *monsters* at the heart of the galaxy.'],
  ],
  setup(W) {
    VIDEOS.saturn.setup.call(this.sat = {}, W);
    this.jup = W.planet('jupiter', { tilt: 0 });
    this.earthJ = W.planet('earth');
    this.sunObj = W.sun(695.7);
    this.earthS = W.planet('earth');
    this.place = (g, on) => { g.visible = on; };
    VIDEOS.blackhole.setup.call(this.bh = {}, W);
    W.mode = 'space';
    const fade = document.createElement('div');
    fade.style.cssText = 'position:fixed;inset:0;background:#000;pointer-events:none;opacity:0';
    document.body.insertBefore(fade, document.getElementById('labels'));
    this.fade = fade;
  },
  update(t, W) {
    const cuts = [0, 10.6, 16.6, 22.6, 36];
    const shot = cuts.findIndex((c, i) => t >= c && t < cuts[i + 1]);
    let f = 0;
    for (const c of cuts.slice(1, -1)) f = Math.max(f, 1 - Math.min(1, Math.abs(t - c) / 0.4));
    // Saturn waits in the dark behind the title, then comes up as it leaves.
    f = Math.max(f, 0.62 * (1 - W.smooth(3.4, 5.4, t)));
    this.fade.style.opacity = f;
    const sat = this.sat.sat, jup = this.jup, eJ = this.earthJ, sun = this.sunObj, eS = this.earthS;
    for (const o of [sat, jup, eJ, sun, eS]) o.visible = false;
    W.mode = 'space';
    W.bloom.strength = 0.35; W.bloom.threshold = 0.88; W.bloom.radius = 0.45;
    if (shot === 0) {
      sat.visible = true;
      W.sunPos = W.V([-0.55, 0.42, 0.72]).normalize().multiplyScalar(1e7);
      sat.userData.spin.rotation.y = t * 0.03;
      orbitCam(W, [0, 0, 0], logTrack(W, [[0, 640], [4.4, 520], [10.6, 380]], t), 10 + t * 2.2, 20 - t * 0.6, 40, -10);
    } else if (shot === 1) {
      jup.visible = eJ.visible = true;
      W.sunPos = [6e6, 2.2e6, 7e6];
      const lt = t - 10.6;
      face(jup, 70 - 20 - lt * 1.5);
      face(eJ, 10 + lt * 3);
      eJ.position.set(84, -10, 60);
      orbitCam(W, [30, 0, 20], 220 - lt * 6, -4 + lt, 4, 40);
    } else if (shot === 2) {
      sun.visible = eS.visible = true;
      W.sunPos = [0, 0, 0];
      W.bloom.strength = 0.55; W.bloom.threshold = 0.85;
      const lt = t - 16.6;
      eS.position.set(-1150, 140, 300);
      face(eS, 20 + lt * 2);
      sun.userData.mesh.rotation.y = t * 0.01;
      orbitCam(W, [-520, 80, 0], 2100 - lt * 40, -18 + lt * 0.8, 6, 40);
    } else {
      W.mode = 'bh';
      W.bloom.strength = 0.7; W.bloom.threshold = 0.75; W.bloom.radius = 0.5;
      const lt = t - 22.6;
      orbitCam(W, [0, 0, 0], logTrack(W, [[0, 30], [13.4, 19]], lt), 10 + lt * 3, 4, 40, -3);
    }
    if (this.bh.ring) this.bh.ring.material.opacity = 0;
    W.label('eJ', { text: 'Earth', pos: eJ.position.clone().add(W.V([0, 7, 0])), dy: -110, opacity: shot === 1 ? window01(W, 11.4, 12.2, 15.8, 16.3, t) : 0 });
    const pinS = shot === 2 ? window01(W, 17.4, 18.2, 21.8, 22.3, t) : 0;
    W.label('eS', { text: 'Earth', pos: eS.position.clone(), dy: -175, opacity: pinS, cls: 'big' });
    W.label('eSr', { text: '', pos: eS.position.clone(), opacity: pinS, cls: 'ring' });
  },
};

/* ===================== 6. Earth with Saturn's rings ===================== */
// Saturn's rings shrunk in proportion to Earth: Saturn's equatorial radius is
// 60,268 km and its main rings run from 74,658 km (C ring) to 136,775 km (A ring)
// from its centre. On Earth (6,378 km) that is about 1,500 km to 8,100 km above
// the ground. The ground views are AI-generated stills and one AI clip
// (footage/earthrings/); run `python3 frames.py` once to unpack the clip.

VIDEOS.earthrings = {
  title: 'What if Earth had <em>Saturn’s rings</em>?',
  subtitle: 'Shrunk down to Earth’s size',
  thumb: 'Earth with<br><em>Saturn’s rings</em>', thumbT: 28.6,
  tag: 'Illustration · sky views made with AI',
  duration: 49.2,
  titleOut: 4.2,
  music: 'arch',
  textures: ['earth', 'saturn'],
  sky: { milky: 0.4 },
  captions: [
    [5.2, 10.8, 'Saturn’s rings are about *270,000 km* across. That’s *21 Earths* side by side.'],
    [11.2, 16.2, 'Shrink them to fit Earth, and they’d start about *1,500 km* up…'],
    [16.4, 21.4, '…and reach about *8,100 km* out. The Space Station flies at *400 km*.'],
    [21.8, 26.2, 'On the equator, you’d see them *edge-on*: a thin line straight overhead.'],
    [26.6, 31.0, 'Further north, they’d be a *giant band* across the southern sky.'],
    [31.4, 35.8, 'From Britain, just a *low arch* above the horizon.'],
    [36.2, 40.6, 'At night they’d shine, except where *Earth’s shadow* falls on them.'],
    [41.0, 45.4, 'And past the *Arctic Circle*, you couldn’t see them at all.'],
  ],
  cuts: [0, 5.0, 11.0, 21.6, 26.4, 31.2, 36.0, 40.8, 49.2],
  setup(W) {
    const T = W.THREE;
    this.sat = W.planet('saturn', { tilt: 0 });
    // 21 Earths in a row under Saturn, sharing one globe's geometry and material.
    this.e0 = W.planet('earth', { tilt: 0 });
    this.e0.visible = false;
    this.row = new T.Group();
    for (let i = 0; i < 21; i++) {
      const m = new T.Mesh(this.e0.userData.mesh.geometry, this.e0.userData.mesh.material);
      m.position.set((i - 10) * 12.742, -80, 0);
      m.rotation.y = -1.2 + i * 0.4;
      this.row.add(m);
    }
    W.scene.add(this.row);
    // Earth with the shrunk rings, the Space Station's orbit and the Arctic Circle.
    this.earth = W.planet('earth', { tilt: 0, saturnRings: true });
    const R = this.earth.userData.R;
    const circle = (r, y, color, opacity) => {
      const pts = [];
      for (let i = 0; i <= 256; i++) { const a = i / 256 * Math.PI * 2; pts.push(new T.Vector3(r * Math.cos(a), y, r * Math.sin(a))); }
      return new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color, transparent: true, opacity }));
    };
    this.iss = circle(R + 0.42, 0, 0x7fd6ff, 0);
    this.iss.rotation.x = 51.6 * DEG;
    this.arctic = circle(R * Math.cos(66.56 * DEG) * 1.003, R * Math.sin(66.56 * DEG) * 1.003, 0xffc861, 0);
    this.earth.userData.tilt.add(this.iss, this.arctic);
    W.sunPos = W.V([0.5, 0.26, 0.83]).normalize().multiplyScalar(1e7);
    W.bloom.strength = 0.3;
    W.bloom.threshold = 0.9;
    W.sky.rotation.set(0.3, 2.2, 0.4);
    const fade = document.createElement('div');
    fade.style.cssText = 'position:fixed;inset:0;background:#000;pointer-events:none;opacity:0';
    document.body.insertBefore(fade, document.getElementById('labels'));
    this.fade = fade;
  },
  async update(t, W) {
    const cuts = this.cuts;
    const shot = Math.max(0, cuts.findIndex((c, i) => t >= c && t < cuts[i + 1]));
    const s0 = cuts[shot], lt = t - s0, len = cuts[shot + 1] - s0;
    let f = 0;
    for (const c of cuts.slice(1, -1)) f = Math.max(f, 1 - Math.min(1, Math.abs(t - c) / 0.35));
    this.fade.style.opacity = f;

    // Ground views: the AI clip, then the AI stills, each with a slow camera move.
    const k = W.easeSine(Math.min(1, lt / len));
    const stills = { 3: ['equator', 1.0, 1.08, 0, 0, 2, -2], 4: ['band', 1.1, 1.02, 3, -3, 0, 0], 5: ['britain', 1.0, 1.07, 0, 0, 0, 2], 6: ['night', 1.08, 1.0, -2, 2, 1, -1] };
    if (shot === 0) {
      const n = Math.min(151, Math.floor(t * 30) + 1);
      await W.footage.show(`../out/frames/earthrings/desert/${String(n).padStart(4, '0')}.jpg`);
    } else if (stills[shot]) {
      const [name, a, b, x0, x1, y0, y1] = stills[shot];
      await W.footage.show(`footage/earthrings/${name}.jpg`, { scale: lerp(a, b, k), x: lerp(x0, x1, k), y: lerp(y0, y1, k) });
    } else {
      await W.footage.show(null);
    }

    const sat = this.sat, earth = this.earth;
    sat.visible = this.row.visible = shot === 1;
    earth.visible = shot === 2 || shot === 7;
    sat.userData.spin.rotation.y = t * 0.03;
    face(earth, -30 + t * 2.5);
    earth.userData.clouds.rotation.y = t * 0.004;
    const R = earth.userData.R, inner = 74.5 * R / 60.268, outer = 140.6 * R / 60.268;
    let az = 0;
    if (shot === 1) {
      az = lerp(-4, 4, k);
      orbitCam(W, [0, -18, 0], logTrack(W, [[5, 930], [11, 800]], t), az, lerp(11, 14, k), 40);
    } else if (shot === 2) {
      az = 18 + lt * 2.2;
      const d = logTrack(W, [[11, 84], [14.6, 56], [16.6, 56], [18.6, 86], [21.6, 90]], t);
      orbitCam(W, [0, W.track([[11, 0], [14.6, -4.5], [16.6, -4.5], [18.6, 0]], t), 0], d, az, W.track([[11, 24], [14.6, 16], [18.6, 22]], t), 40);
    } else if (shot === 7) {
      az = 40 + lt * 2;
      orbitCam(W, [0, 2, 0], logTrack(W, [[40.8, 58], [49.2, 70]], t), az, lerp(46, 52, k), 40);
    }
    // Earth's axis is tilted 23.4°, so the Sun is never more than 23.4° above or below the rings.
    if (shot === 2 || shot === 7) {
      const sa = (az + (shot === 2 ? 34 : 22)) * DEG, se = (shot === 2 ? 20 : 23) * DEG;
      W.sunPos = W.V([Math.cos(se) * Math.sin(sa), Math.sin(se), Math.cos(se) * Math.cos(sa)]).multiplyScalar(1e7);
    } else {
      W.sunPos = W.V([0.5, 0.26, 0.83]).normalize().multiplyScalar(1e7);
    }
    this.iss.material.opacity = shot === 2 ? window01(W, 18.6, 19.4, 21.0, 21.6, t) * 0.95 : 0;
    this.arctic.material.opacity = shot === 7 ? fadeIn(W, 41.4, 42.2, t) * 0.95 : 0;

    // Name tags, placed on the side of the rings facing the camera.
    const onRing = (r, deg, y = 0) => { const a = (az + deg) * DEG; return earth.userData.tilt.localToWorld(W.V([r * Math.sin(a), y, r * Math.cos(a)])); };
    earth.updateMatrixWorld(true);
    W.label('row', { text: '21 Earths', pos: W.V([0, -80, 0]), dy: 120, opacity: shot === 1 ? window01(W, 6.2, 7.0, 10.4, 10.9, t) : 0, cls: 'gold' });
    const innerO = shot === 2 ? window01(W, 13.8, 14.6, 16.2, 16.7, t) : 0;
    const outerO = shot === 2 ? window01(W, 17.8, 18.6, 21.0, 21.5, t) : 0;
    W.label('inner', { text: '1,500 km up', pos: onRing(inner, -72), dx: -50, dy: -150, opacity: innerO, cls: 'gold' });
    W.label('innerM', { text: '', pos: onRing(inner, -72), opacity: innerO, cls: 'ring' });
    W.label('outer', { text: '8,100 km', pos: onRing(outer * 0.973, -60), dx: -20, dy: 60, opacity: outerO, cls: 'gold' });
    W.label('outerM', { text: '', pos: onRing(outer * 0.973, -60), opacity: outerO, cls: 'ring' });
    const issP = this.iss.localToWorld(W.V([(R + 0.42) * Math.sin((az + 30) * DEG), 0, (R + 0.42) * Math.cos((az + 30) * DEG)]));
    W.label('iss', { text: 'Space Station', pos: issP, dx: 8, opacity: shot === 2 ? window01(W, 19.2, 20.0, 21.0, 21.5, t) : 0 });
    const arcticP = earth.userData.tilt.localToWorld(W.V([R * Math.cos(66.56 * DEG) * Math.sin(az * DEG), R * Math.sin(66.56 * DEG), R * Math.cos(66.56 * DEG) * Math.cos(az * DEG)]));
    W.label('arctic', { text: 'Arctic Circle', pos: arcticP, dy: -160, opacity: shot === 7 ? window01(W, 42.0, 42.8, 45.2, 45.6, t) : 0, cls: 'gold' });
  },
};

/* ===================== 7. Olympus Mons ===================== */
// The tallest volcano we know, at its real shape. The ground views are AI
// pictures and clips made with Higgsfield (footage/olympus/; run
// `python3 frames.py` once to unpack the clips), the narration is an
// ElevenLabs voice made through Higgsfield (footage/olympus/voice/), and the
// side view and the map are drawn in code to scale (olympus.js). Facts and
// sources are in olympus.js. The channel intro and outro are added by
// produce.py (see brand/).

// [start (s), narration file, its length (s), caption (null: said over the title)]
const OLYMPUS_VOICE = [
  [0.50, 'line00.mp3', 4.05, null],
  [5.05, 'line01.mp3', 3.71, 'It’s called *Olympus Mons*, and it’s on *Mars*.'],
  [9.20, 'line02.mp3', 4.13, 'Its edge alone is a cliff up to *8 km* high.'],
  [13.95, 'line03.mp3', 5.80, '*Everest* is 8.8 km tall. Airliners fly at about *11 km*.'],
  [20.15, 'line04.mp3', 3.87, 'Olympus Mons stands about *22 km* high.'],
  [24.45, 'line05.mp3', 6.92, 'But it’s *600 km* wide. Drawn to scale, it’s a vast, *gentle dome*.'],
  [31.95, 'line06.mp3', 3.40, 'It covers about as much ground as *all of Italy*.'],
  [35.95, 'line07.mp3', 5.25, 'The crater on top is about *80 km* long and *3 km* deep.'],
  [41.75, 'line08.mp3', 5.07, 'Up there, the air is only about *an eighth* as thick as on the rest of Mars.'],
  [47.25, 'line09.mp3', 6.03, 'The slopes are so gentle that on top, you *wouldn’t even know* you were on a mountain.'],
  [53.85, 'line10.mp3', 5.72, 'Some of its lava is only about *2 million years* old. It may not be finished.'],
];

VIDEOS.olympus = {
  title: 'The volcano <em>2½ times</em> taller than Everest',
  subtitle: 'Olympus Mons, on Mars, at its real size',
  thumb: '2½ times<br><em>taller than Everest</em>', thumbT: 3.2,
  tag: 'Illustration · ground views made with AI',
  duration: 61.0,
  titleOut: 4.4,
  outro: -1,          // no studio end card: the channel outro follows (brand/)
  branded: true,
  music: 'summit',
  voice: OLYMPUS_VOICE.map(([t, file, len]) => [t, `footage/olympus/voice/${file}`, len]),
  captions: OLYMPUS_VOICE.filter((v) => v[3]).map(([t, , len, text]) => [t - 0.1, t + len + 0.3, text]),
  textures: [],
  sky: { milky: 0.35 },
  cuts: [0, 4.85, 9.0, 13.65, 31.65, 35.65, 41.5, 53.6, 61.0],
  // Shots: an AI clip (frames under out/frames), an AI still with a slow move, or a drawing.
  shots: [
    { clip: 'cliff', frames: 180 },
    { clip: 'orbit', frames: 150 },
    { still: 'scarp', scale: [1.0, 1.08], y: [1, -1] },
    { draw: 'profile' },
    { draw: 'map' },
    { clip: 'caldera', frames: 180 },
    { clip: 'summit', frames: 361, scale: [1.0, 1.1] },
    { still: 'lava', scale: [1.09, 1.0], y: [-2, 1] },
  ],
  async setup(W) {
    W.bloom.strength = 0.25;
    W.bloom.threshold = 0.9;
    W.sky.rotation.set(0.5, 1.3, 0.2);
    W.cam([0, 0, 0], [0, 0, -1], 50);
    const [{ feature }, topo] = await Promise.all([
      import('topojson-client'),
      fetch('../node_modules/world-atlas/countries-50m.json').then((r) => r.json()),
    ]);
    const { makeMap } = await import('./olympus.js');
    this.map = makeMap(topo, feature);
    this.draw = await import('./olympus.js');
    const cv = document.createElement('canvas');
    cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none';
    cv.width = Math.round(innerWidth * devicePixelRatio);
    cv.height = Math.round(innerHeight * devicePixelRatio);
    document.body.insertBefore(cv, document.getElementById('labels'));
    this.cv = cv;
    this.ctx = cv.getContext('2d');
    const fade = document.createElement('div');
    fade.style.cssText = 'position:fixed;inset:0;background:#000;pointer-events:none;opacity:0';
    document.body.insertBefore(fade, document.getElementById('labels'));
    this.fade = fade;
    await document.fonts.load('700 12px Inter');
  },
  async update(t, W) {
    const cuts = this.cuts;
    const shot = Math.max(0, cuts.findIndex((c, i) => t >= c && t < cuts[i + 1]));
    const s0 = cuts[shot], lt = t - s0, len = cuts[shot + 1] - s0;
    let f = 0;
    for (const c of cuts.slice(1, -1)) f = Math.max(f, 1 - Math.min(1, Math.abs(t - c) / 0.3));
    this.fade.style.opacity = f;

    const k = W.easeSine(Math.min(1, lt / len));
    const sh = this.shots[shot];
    if (sh.clip) {
      const n = Math.min(sh.frames, Math.floor(lt * 30) + 1);
      const scale = sh.scale ? lerp(...sh.scale, k) : 1;
      await W.footage.show(`../out/frames/olympus/${sh.clip}/${String(n).padStart(4, '0')}.jpg`, { scale });
    } else if (sh.still) {
      await W.footage.show(`footage/olympus/${sh.still}.jpg`, { scale: lerp(...sh.scale, k), y: lerp(...sh.y, k) });
    } else {
      await W.footage.show(null);
    }
    W.cam([0, 0, 0], [Math.sin(t * 0.01), 0.05, -1], 50);

    const ctx = this.ctx, dpr = this.cv.width / innerWidth;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.cv.width, this.cv.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (W.thumb) return;
    const w = innerWidth, h = innerHeight;
    if (sh.draw === 'profile') {
      // Times follow the narration: Everest, airliners, then Olympus Mons, its width, its real shape.
      this.draw.drawProfile(ctx, w, h, t, { everest: 14.1, plane: 17.5, zoom: 19.7, rise: 20.2, width: 24.6, flat: 27.35 }, 1);
    } else if (sh.draw === 'map') {
      this.draw.drawMap(ctx, w, h, t, { start: 31.65, disc: 32.7 }, this.map, 1);
    }
  },
};

/* ===================== 8. Pluto isn't as wide as the USA ===================== */
// Made entirely in the studio: 3D planets, maps and an orbit diagram (pluto.js),
// with free narration from voice.py (Kokoro, an open-source voice model).
// Sizes: NASA (Pluto 2,377 km, Charon 1,212 km, the Moon 3,474 km, Earth 12,742 km).
// Charon and Pluto are 19,596 km apart and circle a point about 2,100 km from
// Pluto's centre, so above its surface. Sunlight takes about 5.5 hours to reach
// Pluto (NASA); a lap of the Sun takes 248 years; found 1930, first lap done 2178.

// [start (s), narration file, its length (s), caption (null: said over the title)]
const PLUTO_VOICE = [
  [0.50, 'line00.mp3', 2.86, null],
  [3.95, 'line01.mp3', 4.25, 'It’s only *2,377 km* across.'],
  [8.75, 'line02.mp3', 1.64, 'That’s smaller than *our own Moon*.'],
  [10.95, 'line03.mp3', 2.52, 'Here they both are next to *Earth*, all to scale.'],
  [14.75, 'line04.mp3', 4.07, 'Drop Pluto onto a map of the USA, and it doesn’t reach *coast to coast*.'],
  [19.40, 'line05.mp3', 6.08, 'The lower 48 states are about *4,500 km* wide. Almost *twice as wide*.'],
  [26.65, 'line06.mp3', 3.52, 'But flatten out its whole surface, and it’s a little *bigger than Russia*.'],
  [31.85, 'line07.mp3', 2.73, 'Its biggest moon, *Charon*, is about *half its size*.'],
  [35.15, 'line08.mp3', 4.03, 'The two circle a point *in the space between them*, always facing each other.'],
  [40.45, 'line09.mp3', 2.86, 'Sunlight takes about *5½ hours* to get there.'],
  [43.90, 'line10.mp3', 3.31, 'One trip around the Sun takes *248 years*.'],
  [47.80, 'line11.mp3', 5.57, 'It was found in *1930*, and it won’t finish its first lap until *2178*.'],
  [54.65, 'line12.mp3', 4.80, 'In 2006 it was renamed a *dwarf planet*. Should it be a planet again?'],
];

const PLUTO_CHARON = { d: 19.596, bary: 2.126 };   // thousands of km

VIDEOS.pluto = {
  title: 'Pluto isn’t even <em>as wide as the USA</em>',
  subtitle: 'The dwarf planet at its real size',
  thumb: 'Pluto vs<br><em>the USA</em>', thumbT: 22.5,
  duration: 60.8,
  titleOut: 3.6,
  outro: -1,          // no studio end card: the channel outro follows (brand/)
  branded: true,
  music: 'frost',
  voice: PLUTO_VOICE.map(([t, file, len]) => [t, `footage/pluto/voice/${file}`, len]),
  captions: PLUTO_VOICE.filter((v) => v[3]).map(([t, , len, text]) => [t - 0.1, t + len + 0.3, text]),
  textures: ['pluto', 'charon', 'moon', 'earth'],
  sky: { milky: 0.35 },
  cuts: [0, 14.2, 26.1, 31.3, 39.9, 54.1, 60.8],
  shots: ['sizes', 'usa', 'russia', 'charon', 'orbit', 'close'],
  async setup(W) {
    this.P = W.planet('pluto');
    this.C = W.planet('charon');
    this.M = W.planet('moon');
    this.E = W.planet('earth');
    W.sunPos = [-2.4e5, 1.4e5, 3.4e5];
    W.bloom.strength = 0.25;
    W.bloom.threshold = 0.9;
    W.sky.rotation.set(0.4, 2.1, 0.3);
    // Charon's orbit and Pluto's, round the point between them.
    const ring = (r, color, opacity) => {
      const pts = [];
      for (let i = 0; i <= 256; i++) pts.push(new W.THREE.Vector3(r * Math.sin(i / 256 * 2 * Math.PI), 0, r * Math.cos(i / 256 * 2 * Math.PI)));
      const line = new W.THREE.Line(new W.THREE.BufferGeometry().setFromPoints(pts), new W.THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
      W.scene.add(line);
      return line;
    };
    this.orbitC = ring(PLUTO_CHARON.d - PLUTO_CHARON.bary, 0xffffff, 0.3);
    this.orbitP = ring(PLUTO_CHARON.bary, 0xffc861, 0.8);

    const [{ feature }, topo] = await Promise.all([
      import('topojson-client'),
      fetch('../node_modules/world-atlas/countries-50m.json').then((r) => r.json()),
    ]);
    this.draw = await import('./pluto.js');
    this.maps = this.draw.makeMaps(topo, feature);
    this.globe = this.draw.globeImage(W.tex.pluto.image);
    this.flat = this.draw.flatImage(W.tex.pluto.image);
    const cv = document.createElement('canvas');
    cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none';
    cv.width = Math.round(innerWidth * devicePixelRatio);
    cv.height = Math.round(innerHeight * devicePixelRatio);
    document.body.insertBefore(cv, document.getElementById('labels'));
    this.cv = cv;
    this.ctx = cv.getContext('2d');
    const fade = document.createElement('div');
    fade.style.cssText = 'position:fixed;inset:0;background:#000;pointer-events:none;opacity:0';
    document.body.insertBefore(fade, document.getElementById('labels'));
    this.fade = fade;
    await document.fonts.load('700 12px Inter');
  },
  update(t, W) {
    const { P, C, M, E } = this;
    const cuts = this.cuts;
    const shot = Math.max(0, cuts.findIndex((c, i) => t >= c && t < cuts[i + 1]));
    const name = this.shots[shot];
    let f = 0;
    for (const c of cuts.slice(1, -1)) f = Math.max(f, 1 - Math.min(1, Math.abs(t - c) / 0.3));
    this.fade.style.opacity = f;

    for (const o of [P, C, M, E]) { o.visible = false; o.position.set(0, 0, 0); }
    this.orbitC.visible = this.orbitP.visible = false;
    const hide = ['pluto', 'charon', 'moon', 'earth', 'bary'];
    for (const k of hide) W.label(k, { opacity: 0, pos: W.V([0, 0, 0]) });

    W.sunPos = [-2.4e5, 1.4e5, 3.4e5];
    if (name === 'sizes') {
      // Pluto close up, then the Moon beside it, then Earth: all in a row, to scale.
      P.visible = M.visible = E.visible = true;
      M.position.set(-4.6, 0, 0);
      E.position.set(-15.1, 0, 0);
      face(P, 172 + t * 0.9);
      face(M, 10);
      face(E, -100 + t * 0.6);
      E.userData.clouds.rotation.y = t * 0.004;
      const tgt = W.track([[0, [0, 0.95, 0]], [8.2, [0, 0.95, 0]], [9.6, [-2.6, 2.6, 0]], [10.8, [-2.6, 2.6, 0]], [13.0, [-7.6, 7.4, 0]]], t);
      const dist = logTrack(W, [[0, 9.6], [8.2, 8.2], [9.6, 23], [10.8, 23.5], [13.0, 64], [14.2, 65]], t);
      orbitCam(W, tgt, dist, W.track([[0, -12], [14, 6]], t, (x) => x), 9, 40);
      // Pluto's label sits under it close up, and above it in the wide shot, clear of the Moon's.
      const wide = t > 9;
      W.label('pluto', { text: wide ? 'Pluto' : 'Pluto · 2,377 km', pos: P.position.clone().add(W.V([0, wide ? 1.35 : -1.35, 0])), dy: wide ? -140 : 40, cls: 'gold', opacity: Math.min(window01(W, 4.3, 5.0, 13.8, 14.1, t), 1 - window01(W, 8.6, 8.8, 9.4, 9.7, t)) });
      W.label('moon', { text: 'Moon · 3,474 km', pos: M.position.clone().add(W.V([0, -1.9, 0])), dy: 40, opacity: window01(W, 9.4, 10.0, 13.8, 14.1, t) });
      W.label('earth', { text: 'Earth · 12,742 km', pos: E.position.clone().add(W.V([0, -6.6, 0])), dy: 40, opacity: window01(W, 12.0, 12.6, 13.8, 14.1, t) });
    } else if (name === 'charon') {
      // Both always show each other the same face: Pluto's heart looks away from Charon.
      P.visible = C.visible = true;
      this.orbitC.visible = this.orbitP.visible = true;
      const th = 2.3 + (t - 31.3) * 0.12;
      const dir = W.V([Math.sin(th), 0, Math.cos(th)]);
      P.position.copy(dir.clone().multiplyScalar(-PLUTO_CHARON.bary));
      C.position.copy(dir.clone().multiplyScalar(PLUTO_CHARON.d - PLUTO_CHARON.bary));
      P.userData.spin.rotation.y = -90 * DEG + th;
      C.userData.spin.rotation.y = 90 * DEG + th;
      const up = W.ease(W.smooth(34.9, 37.4, t));
      const ln = W.smooth(35.3, 36.3, t);
      this.orbitC.material.opacity = 0.3 * ln;
      this.orbitP.material.opacity = 0.85 * ln;
      // From the side, with the pair across the frame; then from above and behind Pluto,
      // so Charon swings across the top of the picture round the point they circle.
      const th0 = 2.3 + (35.0 - 31.3) * 0.12;
      const back = W.V([-Math.sin(th0), 0, -Math.cos(th0)]);
      const side = P.position.clone().lerp(C.position, 0.5).add(W.V([0, 0.6, 0]));
      const above = back.clone().multiplyScalar(-6);   // towards Charon, so its orbit stays below the captions
      const az = lerp(th * 180 / Math.PI + 90, th0 * 180 / Math.PI + 180, up);
      // The side view is turned 50 degrees, so the pair lies across the frame diagonally.
      orbitCam(W, side.lerp(above, up).toArray(), lerp(53 - (t - 31.3) * 0.5, 66, up), az, lerp(8, 45, up), 40, lerp(50, 0, up));
      // Light from behind the camera's left shoulder, wherever it has moved to.
      const cp = W.camera.position.clone().normalize();
      const left = W.V([0, 1, 0]).cross(cp).normalize();
      W.sunPos = cp.multiplyScalar(3e5).addScaledVector(left, 1.8e5).add(W.V([0, 1.4e5, 0]));
      W.label('pluto', { text: 'Pluto · 2,377 km', pos: P.position.clone().add(W.V([0, up < 0.5 ? 1.5 : -1.5, 0])), dy: up < 0.5 ? -140 : 40, opacity: window01(W, 31.9, 32.5, 39.4, 39.7, t) * (1 - window01(W, 35.6, 35.9, 36.3, 36.6, t)) });
      W.label('charon', { text: 'Charon · 1,212 km', pos: C.position.clone().add(W.V([0, -0.9, 0])), dx: up < 0.5 ? -12 : -50, dy: 40, cls: 'gold', opacity: window01(W, 32.4, 33.0, 39.4, 39.7, t) });
      W.label('bary', { text: '', cls: 'ring', pos: W.V([0, 0, 0]), dx: -50, dy: -50, opacity: window01(W, 35.6, 36.2, 39.4, 39.7, t) });
    } else if (name === 'close') {
      P.visible = true;
      face(P, 168 + (t - 54.1) * 2.2);
      const dist = logTrack(W, [[54.1, 8.8], [60.8, 7.2]], t);
      orbitCam(W, [0, 0.95, 0], dist, -6 + (t - 54.1) * 0.8, 9, 40);
    } else {
      // Maps and the orbit diagram are drawn flat, over the stars.
      W.cam([0, 0, 0], [Math.sin(t * 0.01), 0.05, -1], 50);
    }

    const ctx = this.ctx, dpr = this.cv.width / innerWidth;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.cv.width, this.cv.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const w = innerWidth, h = innerHeight;
    // Times follow the narration.
    if (name === 'usa') this.draw.drawUSA(ctx, w, h, t, { start: 14.2, drop: 15.3, width: 19.6, twice: 23.6 }, this.maps, this.globe, 1, { thumb: !!W.thumb });
    else if (name === 'russia') this.draw.drawRussia(ctx, w, h, t, { start: 26.1, globe: 26.4, flat: 27.2 }, this.maps, this.globe, this.flat, 1);
    else if (name === 'orbit') this.draw.drawOrbit(ctx, w, h, t, { start: 39.9, light: 40.6, lap: 44.1, since: 48.0 }, 1);
  },
};
