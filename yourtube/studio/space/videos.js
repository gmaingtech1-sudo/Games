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
