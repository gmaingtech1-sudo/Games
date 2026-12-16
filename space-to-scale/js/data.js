/* Space To Scale — the numbers. Sizes and distances are from the NASA planetary
   fact sheets (rounded); star sizes are measured estimates, so they're "about". */
window.STS = (() => {
  const C = 299792.458;            // speed of light, km/s
  const LY = 9.4607e12;            // one light-year, km
  const SUN_D = 1391400;           // Sun's diameter, km

  // d = mean diameter (km), km = average distance from the Sun (km), the = "the Moon"
  const bodies = [
    { id: 'sun', name: 'Sun', the: 1, d: SUN_D, kind: 'star', c: ['#fff6cf', '#ff9a1f'] },
    { id: 'mercury', name: 'Mercury', d: 4879, km: 57.9e6, c: ['#ddd5cc', '#7d736b'] },
    { id: 'venus', name: 'Venus', d: 12104, km: 108.2e6, c: ['#fff0c4', '#d6ab5c'] },
    { id: 'earth', name: 'Earth', d: 12742, km: 149.6e6, c: ['#a9ddff', '#1d64c9'] },
    { id: 'moon', name: 'Moon', the: 1, d: 3475, c: ['#f1f1f1', '#8a8a8a'] },
    { id: 'mars', name: 'Mars', d: 6779, km: 228.0e6, c: ['#ffb58e', '#c2452a'] },
    { id: 'jupiter', name: 'Jupiter', d: 139822, km: 778.5e6, c: ['#f6e2c6', '#b8875c'] },
    { id: 'saturn', name: 'Saturn', d: 116464, km: 1432.0e6, c: ['#fcebbd', '#cc9f62'] },
    { id: 'uranus', name: 'Uranus', d: 50724, km: 2867.0e6, c: ['#d8f7f8', '#6fc1cf'] },
    { id: 'neptune', name: 'Neptune', d: 49244, km: 4515.0e6, c: ['#93baff', '#2d52d2'] },
    { id: 'pluto', name: 'Pluto', d: 2376, km: 5906.4e6, c: ['#f4dfca', '#a3826a'] },
    { id: 'proxima', name: 'Proxima Centauri', d: 0.154 * SUN_D, kind: 'star', c: ['#ffc09a', '#e0412a'], ly: 4.246 },
    { id: 'sirius', name: 'Sirius A', d: 1.711 * SUN_D, kind: 'star', c: ['#ffffff', '#9fc2ff'] },
    { id: 'arcturus', name: 'Arcturus', d: 25.4 * SUN_D, kind: 'star', c: ['#ffe0ab', '#ff8a36'] },
    { id: 'rigel', name: 'Rigel', d: 79 * SUN_D, kind: 'star', c: ['#eef3ff', '#7aa0ff'] },
    { id: 'betelgeuse', name: 'Betelgeuse', d: 764 * SUN_D, kind: 'star', c: ['#ffb490', '#d3341d'] },
  ];
  const B = Object.fromEntries(bodies.map((b) => [b.id, b]));
  const planets = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'].map((k) => B[k]);

  // The game: a voyage from Earth to the nearest star. Each leg runs at its own
  // warp (times the speed of light), so every leg takes about 15 to 26 seconds.
  const voyage = [
    { name: 'Earth', km: 149.6e6 },
    { name: 'Mars', km: 228.0e6, warp: 12, sprite: 'mars', side: 1,
      fact: 'Even at 12 times the speed of light, it took you about 20 seconds to get here.',
      rate: { junk: 0.55, rock: 0.45 } },
    { name: 'The asteroid belt', km: 329e6, warp: 16, sprite: 'line',
      fact: 'Millions of rocks orbit between Mars and Jupiter. Get ready to dodge.',
      rate: { rock: 0.85 } },
    { name: 'Out of the asteroid belt', at: 'the asteroid belt', km: 479e6, warp: 20, sprite: 'line',
      fact: 'The real belt is so spread out that spacecraft fly through without steering. Ours was squashed up to make it fun.',
      rate: { rock: 1.8 } },
    { name: 'Jupiter', km: 778.5e6, warp: 45, sprite: 'jupiter', side: -1,
      fact: 'The biggest planet. More than 1,300 Earths would fit inside it.',
      rate: { rock: 0.9, comet: 0.08 } },
    { name: 'Saturn', km: 1432.0e6, warp: 100, sprite: 'saturn', side: 1,
      fact: 'Saturn is so light for its size that it would float in a big enough bath.',
      rate: { rock: 0.7, ice: 0.55, comet: 0.14 } },
    { name: 'Uranus', km: 2867.0e6, warp: 200, sprite: 'uranus', side: -1,
      fact: 'The gap from Saturn to Uranus is about as long as the whole trip from the Sun to Saturn.',
      rate: { rock: 0.5, ice: 0.7, comet: 0.22 } },
    { name: 'Neptune', km: 4515.0e6, warp: 250, sprite: 'neptune', side: 1,
      fact: 'The last planet. Sunlight takes over 4 hours to get this far.',
      rate: { ice: 0.95, comet: 0.3 } },
    { name: 'Pluto and the Kuiper belt', km: 5906.4e6, warp: 260, sprite: 'pluto', side: -1,
      fact: 'A ring of icy worlds. Pluto is smaller than our Moon.',
      rate: { ice: 1.8, comet: 0.28 } },
    { name: 'The heliopause', km: 18.0e9, warp: 1800, sprite: 'line',
      fact: 'Here the wind from the Sun runs out. You are leaving the Sun\'s bubble.',
      rate: { ice: 0.6, comet: 0.5 } },
    { name: 'Voyager 1', km: 25.9e9, warp: 1800, sprite: 'probe', side: -1,
      fact: 'The farthest spacecraft. It took 49 years to get here. You took a few minutes.',
      rate: { ice: 0.5, comet: 0.55 } },
    { name: 'The Oort cloud', km: 3.0e11, warp: 40000, sprite: 'line',
      fact: 'A giant shell of icy comets around the whole Solar System. No one has seen it up close.',
      rate: { comet: 1.35, ice: 1.0 } },
    { name: 'One light-year', km: LY, warp: 1.2e6, sprite: 'line',
      fact: 'Light takes a whole year to travel this far. That\'s 9.5 trillion km.',
      rate: { comet: 1.0, ice: 0.8, rock: 0.4 } },
    { name: 'Proxima Centauri', km: 4.246 * LY, warp: 4e6, sprite: 'proxima', side: 1,
      fact: 'The nearest star to the Sun. A small red dwarf with at least one planet.',
      rate: { rock: 1.0, comet: 0.8, ice: 0.6 } },
  ];

  // Light that left these things a while ago is what you see now.
  const lookback = [
    { name: 'The Moon', t: 1.28, what: 'Moonlight is really sunlight, bounced off the Moon\'s grey rocks.' },
    { name: 'The Sun', t: 499, what: 'If the Sun switched off, the sky would stay bright until its last light arrived.' },
    { name: 'Proxima Centauri', t: 4.246 * 31557600, what: 'Our nearest star is too faint to see without a telescope.' },
    { name: 'The middle of the Milky Way', t: 26000 * 31557600, what: 'When that light set off, people were painting on cave walls.' },
    { name: 'The Andromeda galaxy', t: 2.5e6 * 31557600, what: 'It set off long before modern humans existed. You can see it without a telescope on a dark night.' },
    { name: 'The farthest galaxies seen', t: 13.5e9 * 31557600, what: 'It left not long after the Big Bang. The James Webb Space Telescope caught it.' },
  ];

  const vehicles = [
    { name: 'Walking', kmh: 5 },
    { name: 'Car on a motorway', kmh: 100 },
    { name: 'Jet airliner', kmh: 900 },
    { name: 'Apollo Moon rocket', kmh: 40000 },
    { name: 'Parker Solar Probe, the fastest thing ever built', kmh: 690000 },
    { name: 'Light', kmh: C * 3600 },
  ];
  const trips = [
    { id: 'moon', name: 'Moon', km: 384400, note: 'average distance from Earth' },
    { id: 'sun', name: 'Sun', km: 149.6e6, note: 'average distance from Earth' },
    { id: 'mars', name: 'Mars', km: 225e6, note: 'average; it swings between 55 and 400 million km' },
    { id: 'jupiter', name: 'Jupiter', km: 778e6, note: 'about; it changes as both planets orbit' },
    { id: 'neptune', name: 'Neptune', km: 4.5e9, note: 'about' },
    { id: 'proxima', name: 'Proxima Centauri', km: 4.246 * LY, note: 'the nearest star after the Sun' },
  ];

  // Everyday things for the pocket model, by size in mm.
  const things = [
    ['a speck of dust', 0.05], ['a grain of salt', 0.3], ['a poppy seed', 1], ['a sesame seed', 2.5], ['a peppercorn', 5],
    ['a pea', 8], ['a grape', 18], ['a golf ball', 43], ['a tennis ball', 67], ['a grapefruit', 130],
    ['a football', 220], ['a beach ball', 500], ['a car', 4500], ['a house', 10000], ['a stadium', 250000],
  ];
  const sunSizes = [
    { id: 'tennis', label: 'Tennis ball', name: 'a tennis ball', mm: 67 },
    { id: 'football', label: 'Football', name: 'a football', mm: 220 },
    { id: 'beach', label: 'Beach ball', name: 'a beach ball', mm: 500 },
    { id: 'house', label: 'House', name: 'a house', mm: 10000 },
  ];

  const zoom = [
    { name: 'Earth', km: 12742, text: 'Our home planet. Every person you have ever met is somewhere on this ball.' },
    { name: 'Earth and the Moon', km: 2 * 384400, text: 'The Moon is about 30 Earths away. Light makes the trip in 1.3 seconds.' },
    { name: 'The inner planets', km: 2 * 228.0e6, text: 'Mercury, Venus, Earth and Mars huddle close to the Sun. Earth and the Moon are now one dot.' },
    { name: 'All eight planets', km: 2 * 4515.0e6, text: 'The giant planets are spread far out. The whole last view fits in the little box in the middle.' },
    { name: 'The Oort cloud', km: 3 * LY, text: 'A cloud of icy comets, maybe 3 light-years across. All the planets are lost in the middle.' },
    { name: 'Our star neighbourhood', km: 20 * LY, text: 'The stars within 10 light-years. Even the nearest one is 4.2 light-years away.' },
    { name: 'The Milky Way', km: 100000 * LY, text: 'Our galaxy: hundreds of billions of stars in a spinning disc, about 100,000 light-years across.' },
    { name: 'The Local Group', km: 10e6 * LY, text: 'The Milky Way, Andromeda and Triangulum, plus dozens of small galaxies, about 10 million light-years across.' },
    { name: 'The observable universe', km: 93e9 * LY, text: 'Everything we could ever see: about 93 billion light-years across, with hundreds of billions of galaxies.' },
  ];

  const quiz = [
    { q: 'How many Earths could fit inside the Sun?', a: ['About 1,000', 'About 13,000', 'About 1.3 million', 'About 1 billion'], k: 2, f: 'The Sun is 109 times wider than Earth, so it holds about 1.3 million Earths.' },
    { q: 'How long does sunlight take to reach Earth?', a: ['8 seconds', '8 minutes', '8 hours', '8 days'], k: 1, f: 'About 8 minutes and 20 seconds. If the Sun vanished, you wouldn\'t know for 8 minutes.' },
    { q: 'Which planet is farthest from the Sun?', a: ['Neptune', 'Saturn', 'Uranus', 'Jupiter'], k: 0, f: 'Neptune, about 4.5 billion km away. That\'s 30 times farther than Earth.' },
    { q: 'If the Sun were a football, how far away would Earth be?', a: ['2 metres', '24 metres', '240 metres', '2 kilometres'], k: 1, f: 'About 24 metres, and Earth would be about the size of a sesame seed.' },
    { q: 'Which is wider: Jupiter or Proxima Centauri, the nearest star?', a: ['Jupiter', 'Proxima Centauri'], k: 1, f: 'Proxima Centauri, but only just: it\'s about one and a half Jupiters wide.' },
    { q: 'What is the nearest star to Earth?', a: ['Sirius', 'Proxima Centauri', 'The North Star', 'The Sun'], k: 3, f: 'The Sun is a star! The next nearest is Proxima Centauri, 4.2 light-years away.' },
    { q: 'Driving at 100 km/h without stopping, how long to reach the Moon?', a: ['16 hours', '16 days', '160 days', '16 years'], k: 2, f: 'About 160 days. The Apollo astronauts did it in 3 days.' },
    { q: 'The light we see from the Andromeda galaxy left it…', a: ['2.5 years ago', '2,500 years ago', '2.5 million years ago', '2.5 billion years ago'], k: 2, f: 'About 2.5 million years ago, long before modern humans existed.' },
    { q: 'Which planet would float in a big enough bath?', a: ['Saturn', 'Earth', 'Mars', 'Neptune'], k: 0, f: 'Saturn is less dense than water. Don\'t try this at home.' },
    { q: 'About how many Moons would fit across Earth, side by side?', a: ['About 2', 'About 4', 'About 10', 'About 50'], k: 1, f: 'Earth is a bit less than 4 Moons wide.' },
    { q: 'Where is the asteroid belt?', a: ['Between Earth and Mars', 'Around Saturn', 'Past Neptune', 'Between Mars and Jupiter'], k: 3, f: 'Between Mars and Jupiter. It\'s so spread out that spacecraft cross it without dodging anything.' },
    { q: 'A light-year measures…', a: ['Time', 'Brightness', 'Speed', 'Distance'], k: 3, f: 'Distance: how far light goes in a year, about 9.5 trillion km.' },
    { q: 'Neptune is about how many times farther from the Sun than Earth?', a: ['3 times', '10 times', '30 times', '100 times'], k: 2, f: 'About 30 times. Space gets emptier the farther out you go.' },
    { q: 'If the Sun were as tall as a door (2 m), Earth would be the size of…', a: ['A grain of sand', 'A marble', 'A football', 'A car'], k: 1, f: 'A marble, about 18 mm across, and it would be 215 metres away.' },
    { q: 'Roughly how far is Voyager 1, the farthest spacecraft, from Earth?', a: ['One light-second', 'One light-day', 'One light-year'], k: 1, f: 'About one light-day, which it reached in late 2026 after 49 years of flying.' },
    { q: 'Which is the biggest planet?', a: ['Jupiter', 'Saturn', 'Neptune', 'Earth'], k: 0, f: 'Jupiter, 11 times wider than Earth.' },
  ];

  // ---------- formatting ----------
  const sig = (v, n = 3) => {
    if (v === 0) return '0';
    const d = Math.max(0, n - 1 - Math.floor(Math.log10(Math.abs(v))));
    return (+v.toFixed(Math.min(d, 6))).toLocaleString('en', { maximumFractionDigits: Math.min(d, 6) });
  };
  const big = (v, n = 3) => {
    const u = [[1e18, 'quintillion'], [1e15, 'quadrillion'], [1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million']];
    for (const [m, w] of u) if (v >= m) return sig(v / m, n) + ' ' + w;
    return v >= 1000 ? Math.round(v).toLocaleString('en') : sig(v, n);
  };
  const km = (v) => (v >= 0.1 * LY ? sig(v / LY, 3) + ' light-years' : big(v) + ' km');
  const plural = (v, w) => v + ' ' + w + (v === '1' ? '' : 's');
  const time = (s) => {
    if (s < 60) return plural(sig(s, 2), 'second');
    if (s < 3600) return plural(sig(s / 60, 2), 'minute');
    if (s < 172800) return plural(sig(s / 3600, 2), 'hour');
    if (s < 31557600) return plural(sig(s / 86400, 2), 'day');
    const y = s / 31557600;
    return y >= 1e6 ? big(y, 3) + ' years' : plural(sig(y, 2), 'year');
  };
  const clock = (s) => {
    const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = Math.floor(s % 60);
    return [h, m, x].map((n) => String(n).padStart(2, '0')).join(':');
  };
  const lightTime = (s) => {
    const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = Math.round(s % 60);
    return [h && h + ' h', m && m + ' min', (x || (!h && !m)) && x + ' s'].filter(Boolean).join(' ');
  };
  const len = (mm) => {
    if (mm < 10) return sig(mm, 2) + ' mm';
    if (mm < 1000) return sig(mm / 10, 2) + ' cm';
    if (mm < 1e6) return sig(mm / 1000, 2) + ' m';
    return big(mm / 1e6, 2) + ' km';
  };
  const thing = (mm) => {
    let best = things[0];
    for (const t of things) if (Math.abs(Math.log(mm / t[1])) < Math.abs(Math.log(mm / best[1]))) best = t;
    return best[0];
  };
  const name = (b, cap) => (b.the ? (cap ? 'The ' : 'the ') : '') + b.name;

  return { C, LY, SUN_D, bodies, B, planets, voyage, lookback, vehicles, trips, sunSizes, zoom, quiz,
    sig, big, km, time, clock, lightTime, len, thing, name };
})();
