/* Riftborn: The Last War — the battlefield on a canvas.
   Draws the table (ground, terrain, objectives), every model as a little
   top-down miniature on its base, and the effects: shots, flames, claws,
   explosions. Handles pinch-zoom, panning and taps. */
(function (RB) {
  'use strict';
  const U = RB.util;
  const D = RB.data;
  const TAU = Math.PI * 2;

  const PAL = {
    dominion: { base: '#121a28', rim: '#7DB3F0', armour: '#9DBBE0', shade: '#3D5C88', dark: '#22324c', visor: '#7FE7FF', trim: '#E8C26A' },
    swarm: { base: '#151b0c', rim: '#A6E35E', armour: '#86C443', shade: '#3C5E17', dark: '#20300b', visor: '#E36BFF', trim: '#EDE6C9' },
  };
  const RIFT = '#B26BFF';

  const SKIES = {
    karrath: { ground: ['#3a3b3f', '#2b2c31'], speck: ['#4a4b50', '#24252a', '#5a4a3a'], tint: 'rgba(120,70,40,0.08)' },
    kesh: { ground: ['#3b3631', '#2a2622'], speck: ['#4d463e', '#1d1a17', '#5b3a2a'], tint: 'rgba(90,40,20,0.10)' },
    maw: { ground: ['#2a2135', '#1a1424'], speck: ['#3a2d4a', '#120d19', '#4b2f63'], tint: 'rgba(160,80,255,0.08)' },
    gearfall: { ground: ['#4a3a2c', '#33281f'], speck: ['#5e4a37', '#271e16', '#6b5a48'], tint: 'rgba(200,120,40,0.06)' },
  };

  function seeded(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  }

  // ------------------------------------------------------------ ground
  const GPX = 32; // ground texture pixels per inch
  function paintGround(G) {
    const M = RB.missions.list[G.mission];
    const sky = SKIES[M.sky] || SKIES.karrath;
    const c = document.createElement('canvas');
    c.width = c.height = 48 * GPX;
    const g = c.getContext('2d');
    g.scale(GPX, GPX);
    const grd = g.createRadialGradient(24, 24, 4, 24, 24, 40);
    grd.addColorStop(0, sky.ground[0]);
    grd.addColorStop(1, sky.ground[1]);
    g.fillStyle = grd;
    g.fillRect(0, 0, 48, 48);
    const rnd = seeded(M.name.length * 977 + 13);
    // Soft blotches and specks give the table some grain.
    for (let i = 0; i < 260; i++) {
      g.fillStyle = sky.speck[i % sky.speck.length];
      g.globalAlpha = 0.08 + rnd() * 0.12;
      g.beginPath();
      g.ellipse(rnd() * 48, rnd() * 48, 0.6 + rnd() * 3, 0.4 + rnd() * 2, rnd() * TAU, 0, TAU);
      g.fill();
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = sky.speck[i % sky.speck.length];
      g.globalAlpha = 0.25 + rnd() * 0.4;
      const s = 0.04 + rnd() * 0.12;
      g.fillRect(rnd() * 48, rnd() * 48, s, s);
    }
    g.globalAlpha = 1;
    if (M.sky === 'maw') {
      // Glowing cracks of Rift Energy.
      g.strokeStyle = 'rgba(178,107,255,0.35)';
      g.lineWidth = 0.08;
      for (let i = 0; i < 26; i++) {
        let x = rnd() * 48, y = rnd() * 48;
        g.beginPath();
        g.moveTo(x, y);
        for (let k = 0; k < 6; k++) {
          x += (rnd() - 0.5) * 4; y += (rnd() - 0.5) * 4;
          g.lineTo(x, y);
        }
        g.stroke();
      }
    }
    if (M.sky === 'karrath' || M.sky === 'kesh') {
      // Old tracks and scorch marks.
      g.strokeStyle = 'rgba(0,0,0,0.1)';
      g.lineWidth = 0.4;
      for (let i = 0; i < 5; i++) {
        g.beginPath();
        const x = rnd() * 48;
        g.moveTo(x, 0);
        g.bezierCurveTo(x + (rnd() - 0.5) * 20, 16, x + (rnd() - 0.5) * 20, 32, x + (rnd() - 0.5) * 10, 48);
        g.stroke();
      }
    }
    g.fillStyle = sky.tint;
    g.fillRect(0, 0, 48, 48);
    // Terrain: area pieces first, then solid pieces on top.
    const order = ['nest', 'chasm', 'crater', 'ruin', 'rubble', 'scrap', 'crystals', 'barricade', 'scrapheap', 'hull', 'monolith', 'bunker', 'pylon', 'wall'];
    const pieces = G.terrain.slice().sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
    for (const t of pieces) paintTerrain(g, t, rnd);
    // Table edge vignette.
    const v = g.createRadialGradient(24, 24, 22, 24, 24, 36);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,0,0.35)');
    g.fillStyle = v;
    g.fillRect(0, 0, 48, 48);
    return c;
  }

  function polyPath(g, poly) {
    g.beginPath();
    g.moveTo(poly[0][0], poly[0][1]);
    for (let i = 1; i < poly.length; i++) g.lineTo(poly[i][0], poly[i][1]);
    g.closePath();
  }

  function smoothPath(g, poly) {
    g.beginPath();
    const n = poly.length;
    const mid = (i) => [(poly[i % n][0] + poly[(i + 1) % n][0]) / 2, (poly[i % n][1] + poly[(i + 1) % n][1]) / 2];
    const m0 = mid(0);
    g.moveTo(m0[0], m0[1]);
    for (let i = 1; i <= n; i++) {
      const m = mid(i);
      g.quadraticCurveTo(poly[i % n][0], poly[i % n][1], m[0], m[1]);
    }
    g.closePath();
  }

  function paintTerrain(g, t, rnd) {
    const b = U.polyBounds(t.poly);
    const [cx, cy] = U.polyCentroid(t.poly);
    g.save();
    switch (t.kind) {
      case 'ruin': {
        polyPath(g, t.poly);
        g.fillStyle = '#4a4640';
        g.fill();
        g.clip();
        // Broken floor tiles.
        for (let x = b.x0; x < b.x1; x += 1.2) {
          for (let y = b.y0; y < b.y1; y += 1.2) {
            if (rnd() < 0.25) continue;
            g.fillStyle = rnd() < 0.5 ? '#57524a' : '#4f4a43';
            g.fillRect(x + 0.06, y + 0.06, 1.08, 1.08);
          }
        }
        for (let i = 0; i < 40; i++) {
          g.fillStyle = rnd() < 0.5 ? '#2f2c28' : '#6a645a';
          g.beginPath();
          g.arc(b.x0 + rnd() * (b.x1 - b.x0), b.y0 + rnd() * (b.y1 - b.y0), 0.1 + rnd() * 0.3, 0, TAU);
          g.fill();
        }
        g.restore();
        g.save();
        polyPath(g, t.poly);
        g.strokeStyle = 'rgba(0,0,0,0.45)';
        g.lineWidth = 0.12;
        g.setLineDash([0.6, 0.35]);
        g.stroke();
        break;
      }
      case 'wall': {
        g.shadowColor = 'rgba(0,0,0,0.6)';
        g.shadowBlur = 0.6;
        g.shadowOffsetX = 0.25;
        g.shadowOffsetY = 0.35;
        polyPath(g, t.poly);
        g.fillStyle = '#6d675d';
        g.fill();
        g.shadowColor = 'transparent';
        g.strokeStyle = '#8c857a';
        g.lineWidth = 0.1;
        g.stroke();
        break;
      }
      case 'bunker': {
        g.shadowColor = 'rgba(0,0,0,0.7)';
        g.shadowBlur = 1;
        g.shadowOffsetX = 0.4;
        g.shadowOffsetY = 0.6;
        polyPath(g, t.poly);
        g.fillStyle = '#5b5e63';
        g.fill();
        g.shadowColor = 'transparent';
        g.fillStyle = '#6c7076';
        g.fillRect(b.x0 + 0.5, b.y0 + 0.5, b.x1 - b.x0 - 1, b.y1 - b.y0 - 1);
        g.fillStyle = '#1b1d20';
        g.fillRect(b.x0 + 1, b.y0 + 0.15, b.x1 - b.x0 - 2, 0.3); // firing slit
        g.fillStyle = '#E8C26A';
        for (let x = b.x0 + 0.8; x < b.x1 - 0.5; x += 1.4) {
          g.beginPath();
          g.arc(x, b.y1 - 0.4, 0.08, 0, TAU);
          g.fill();
        }
        g.strokeStyle = 'rgba(255,255,255,0.12)';
        g.lineWidth = 0.08;
        g.strokeRect(b.x0 + 0.5, b.y0 + 0.5, b.x1 - b.x0 - 1, b.y1 - b.y0 - 1);
        break;
      }
      case 'pylon': {
        g.shadowColor = 'rgba(0,0,0,0.7)';
        g.shadowBlur = 0.8;
        g.shadowOffsetY = 0.5;
        polyPath(g, t.poly);
        g.fillStyle = '#4b5059';
        g.fill();
        g.shadowColor = 'transparent';
        g.fillStyle = '#E8C26A';
        g.beginPath();
        g.arc(cx, cy, 0.45, 0, TAU);
        g.fill();
        g.fillStyle = '#2a2d33';
        g.beginPath();
        g.arc(cx, cy, 0.25, 0, TAU);
        g.fill();
        break;
      }
      case 'barricade': {
        polyPath(g, t.poly);
        g.fillStyle = '#5c5442';
        g.fill();
        g.strokeStyle = '#2a261d';
        g.lineWidth = 0.08;
        g.stroke();
        // Sandbag seams.
        const p = t.poly;
        const len = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]);
        for (let k = 0.6; k < len; k += 0.6) {
          const f = k / len;
          const x0 = p[0][0] + (p[1][0] - p[0][0]) * f, y0 = p[0][1] + (p[1][1] - p[0][1]) * f;
          const x1 = p[3][0] + (p[2][0] - p[3][0]) * f, y1 = p[3][1] + (p[2][1] - p[3][1]) * f;
          g.beginPath();
          g.moveTo(x0, y0);
          g.lineTo(x1, y1);
          g.stroke();
        }
        break;
      }
      case 'crater': {
        smoothPath(g, t.poly);
        const rg = g.createRadialGradient(cx - 0.3, cy - 0.3, 0.2, cx, cy, (b.x1 - b.x0) / 2);
        rg.addColorStop(0, 'rgba(10,8,6,0.85)');
        rg.addColorStop(0.7, 'rgba(30,26,22,0.7)');
        rg.addColorStop(1, 'rgba(90,80,70,0.6)');
        g.fillStyle = rg;
        g.fill();
        g.strokeStyle = 'rgba(140,128,110,0.5)';
        g.lineWidth = 0.18;
        g.stroke();
        break;
      }
      case 'rubble':
      case 'scrap': {
        smoothPath(g, t.poly);
        g.fillStyle = t.kind === 'scrap' ? 'rgba(70,58,45,0.75)' : 'rgba(75,70,62,0.7)';
        g.fill();
        g.clip();
        for (let i = 0; i < 55; i++) {
          const x = b.x0 + rnd() * (b.x1 - b.x0), y = b.y0 + rnd() * (b.y1 - b.y0);
          if (t.kind === 'scrap') {
            g.fillStyle = ['#7a6a55', '#4b4036', '#8d8577', '#9c5b2e'][i % 4];
            g.save();
            g.translate(x, y);
            g.rotate(rnd() * TAU);
            g.fillRect(-0.3, -0.08, 0.3 + rnd() * 0.5, 0.16);
            g.restore();
          } else {
            g.fillStyle = ['#6e675c', '#4a453e', '#857d70'][i % 3];
            g.beginPath();
            g.arc(x, y, 0.1 + rnd() * 0.28, 0, TAU);
            g.fill();
          }
        }
        break;
      }
      case 'crystals': {
        smoothPath(g, t.poly);
        g.fillStyle = 'rgba(60,30,90,0.55)';
        g.fill();
        g.shadowColor = RIFT;
        g.shadowBlur = 0.8;
        for (let i = 0; i < 9; i++) {
          const a = rnd() * TAU, rr = rnd() * (b.x1 - b.x0) * 0.32;
          const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
          const s = 0.3 + rnd() * 0.5;
          g.save();
          g.translate(x, y);
          g.rotate(rnd() * TAU);
          g.beginPath();
          g.moveTo(0, -s * 1.6);
          g.lineTo(s * 0.5, 0);
          g.lineTo(0, s * 0.6);
          g.lineTo(-s * 0.5, 0);
          g.closePath();
          const lg = g.createLinearGradient(0, -s * 1.6, 0, s * 0.6);
          lg.addColorStop(0, '#f1dcff');
          lg.addColorStop(1, '#7a3bc4');
          g.fillStyle = lg;
          g.fill();
          g.restore();
        }
        break;
      }
      case 'chasm': {
        smoothPath(g, t.poly);
        g.fillStyle = '#07050b';
        g.fill();
        g.shadowColor = RIFT;
        g.shadowBlur = 1.2;
        g.strokeStyle = 'rgba(178,107,255,0.7)';
        g.lineWidth = 0.15;
        g.stroke();
        break;
      }
      case 'monolith': {
        g.shadowColor = 'rgba(0,0,0,0.8)';
        g.shadowBlur = 1;
        g.shadowOffsetX = 0.4;
        g.shadowOffsetY = 0.6;
        polyPath(g, t.poly);
        g.fillStyle = '#16141c';
        g.fill();
        g.shadowColor = '#d9e6ff';
        g.shadowBlur = 0.6;
        g.shadowOffsetX = 0;
        g.shadowOffsetY = 0;
        g.strokeStyle = 'rgba(214,232,255,0.75)';
        g.lineWidth = 0.08;
        polyPath(g, t.poly.map(([x, y]) => [cx + (x - cx) * 0.6, cy + (y - cy) * 0.6]));
        g.stroke();
        break;
      }
      case 'scrapheap': {
        g.shadowColor = 'rgba(0,0,0,0.7)';
        g.shadowBlur = 1;
        g.shadowOffsetY = 0.5;
        smoothPath(g, t.poly);
        g.fillStyle = '#3d342b';
        g.fill();
        g.shadowColor = 'transparent';
        g.clip();
        for (let i = 0; i < 70; i++) {
          const x = b.x0 + rnd() * (b.x1 - b.x0), y = b.y0 + rnd() * (b.y1 - b.y0);
          g.fillStyle = ['#6b5d4d', '#2a231c', '#8a7d6a', '#7d4a26', '#55606b'][i % 5];
          g.save();
          g.translate(x, y);
          g.rotate(rnd() * TAU);
          g.fillRect(-0.4, -0.15, 0.4 + rnd() * 0.9, 0.2 + rnd() * 0.3);
          g.restore();
        }
        break;
      }
      case 'hull': {
        g.shadowColor = 'rgba(0,0,0,0.75)';
        g.shadowBlur = 1;
        g.shadowOffsetX = 0.4;
        g.shadowOffsetY = 0.6;
        polyPath(g, t.poly);
        const lg = g.createLinearGradient(t.poly[0][0], t.poly[0][1], t.poly[3][0], t.poly[3][1]);
        lg.addColorStop(0, '#9aa2ad');
        lg.addColorStop(1, '#4b525c');
        g.fillStyle = lg;
        g.fill();
        g.shadowColor = 'transparent';
        g.clip();
        g.strokeStyle = 'rgba(20,22,26,0.6)';
        g.lineWidth = 0.07;
        for (let k = 1; k < 9; k++) {
          const f = k / 9;
          g.beginPath();
          g.moveTo(t.poly[0][0] + (t.poly[1][0] - t.poly[0][0]) * f, t.poly[0][1] + (t.poly[1][1] - t.poly[0][1]) * f);
          g.lineTo(t.poly[3][0] + (t.poly[2][0] - t.poly[3][0]) * f, t.poly[3][1] + (t.poly[2][1] - t.poly[3][1]) * f);
          g.stroke();
        }
        g.fillStyle = 'rgba(255,140,40,0.55)';
        g.beginPath();
        g.arc(t.poly[1][0] * 0.85 + t.poly[2][0] * 0.15, t.poly[1][1] * 0.5 + t.poly[2][1] * 0.5, 0.6, 0, TAU);
        g.fill();
        break;
      }
      case 'nest': {
        smoothPath(g, t.poly);
        const rg = g.createRadialGradient(cx, cy, 0.5, cx, cy, (b.x1 - b.x0) / 2);
        rg.addColorStop(0, 'rgba(90,30,110,0.85)');
        rg.addColorStop(1, 'rgba(40,60,20,0.55)');
        g.fillStyle = rg;
        g.fill();
        g.clip();
        for (let i = 0; i < 26; i++) {
          const a = rnd() * TAU, rr = rnd() * (b.x1 - b.x0) * 0.45;
          g.fillStyle = 'rgba(210,150,255,0.5)';
          g.beginPath();
          g.ellipse(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 0.25, 0.35, rnd() * TAU, 0, TAU);
          g.fill();
        }
        g.strokeStyle = 'rgba(160,220,90,0.35)';
        g.lineWidth = 0.1;
        for (let i = 0; i < 12; i++) {
          g.beginPath();
          g.moveTo(cx, cy);
          const a = rnd() * TAU;
          g.quadraticCurveTo(cx + Math.cos(a + 0.5) * 2, cy + Math.sin(a + 0.5) * 2, cx + Math.cos(a) * 5, cy + Math.sin(a) * 5);
          g.stroke();
        }
        break;
      }
      default:
        polyPath(g, t.poly);
        g.fillStyle = '#555';
        g.fill();
    }
    g.restore();
  }

  // ------------------------------------------------------------ miniatures
  // Each sprite is drawn facing +x inside a unit circle (the base).
  function figure(g, type, P, t) {
    switch (type) {
      case 'legionaries':
      case 'captain':
      case 'breachers':
      case 'lancers':
        soldier(g, type, P, t);
        break;
      case 'bastion':
        soldier(g, type, P, t);
        g.fillStyle = P.armour;
        g.strokeStyle = P.trim;
        g.lineWidth = 0.08;
        rr(g, 0.38, -0.82, 0.3, 1.64, 0.12);
        g.fill();
        g.stroke();
        g.strokeStyle = P.dark;
        g.lineWidth = 0.05;
        for (let k = 0; k < 3; k++) {
          g.beginPath();
          g.moveTo(0.48 + k * 0.06, -0.3);
          g.lineTo(0.48 + k * 0.06, 0.3);
          g.stroke();
        }
        break;
      case 'ironstrider':
        walker(g, P, t);
        break;
      case 'swarmers':
        swarmer(g, P, t, 1);
        break;
      case 'stalkers':
        stalker(g, P, t);
        break;
      case 'spitters':
        spitter(g, P, t);
        break;
      case 'brutes':
        brute(g, P, t);
        break;
      case 'broodmother':
        mother(g, P, t);
        break;
    }
  }

  function rr(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  function soldier(g, type, P, t) {
    if (type === 'captain') {
      g.fillStyle = '#A8343F';
      g.beginPath();
      g.ellipse(-0.25, 0, 0.55, 0.78, 0, Math.PI * 0.5, Math.PI * 1.5);
      g.fill();
    }
    if (type === 'breachers') {
      g.fillStyle = '#C96A2B';
      g.beginPath();
      g.ellipse(-0.45, 0, 0.28, 0.42, 0, 0, TAU);
      g.fill();
    }
    // Shoulders.
    g.fillStyle = P.armour;
    g.beginPath();
    g.ellipse(-0.05, 0, 0.5, 0.72, 0, 0, TAU);
    g.fill();
    g.fillStyle = P.shade;
    g.beginPath();
    g.ellipse(-0.12, 0, 0.36, 0.6, 0, Math.PI * 0.5, Math.PI * 1.5);
    g.fill();
    // Weapon.
    if (type === 'lancers') {
      g.fillStyle = '#2a2f3a';
      g.fillRect(-0.2, 0.18, 1.55, 0.22);
      g.fillStyle = RIFT;
      g.fillRect(0.3, 0.22, 0.5, 0.14);
    } else if (type === 'breachers') {
      g.fillStyle = '#2a2f3a';
      g.fillRect(0.1, 0.2, 0.85, 0.18);
      g.fillStyle = '#FF9A3C';
      g.beginPath();
      g.arc(0.98, 0.29, 0.09, 0, TAU);
      g.fill();
    } else if (type === 'captain') {
      g.strokeStyle = '#dfe9ff';
      g.lineWidth = 0.09;
      g.beginPath();
      g.moveTo(0.2, -0.45);
      g.lineTo(1.05, -0.55);
      g.stroke();
      g.fillStyle = '#2a2f3a';
      g.fillRect(0.2, 0.25, 0.5, 0.15);
    } else if (type === 'bastion') {
      g.fillStyle = '#2a2f3a';
      g.fillRect(0.0, 0.3, 0.45, 0.13);
    } else {
      g.fillStyle = '#2a2f3a';
      g.fillRect(0.0, 0.2, 1.05, 0.16);
      g.fillStyle = P.visor;
      g.fillRect(0.95, 0.22, 0.12, 0.12);
    }
    // Helmet and visor.
    g.fillStyle = P.dark;
    g.beginPath();
    g.arc(0.08, 0, 0.34, 0, TAU);
    g.fill();
    g.strokeStyle = type === 'captain' ? P.trim : P.visor;
    g.lineWidth = 0.11;
    g.beginPath();
    g.arc(0.08, 0, 0.25, -0.9, 0.9);
    g.stroke();
    if (type === 'captain') {
      g.strokeStyle = P.trim;
      g.lineWidth = 0.08;
      g.beginPath();
      g.moveTo(-0.22, 0);
      g.lineTo(0.3, 0);
      g.stroke();
    }
  }

  function walker(g, P, t) {
    // Legs, swinging as it walks.
    const sw = Math.sin(t * 6) * 0.12;
    g.fillStyle = P.dark;
    for (const s of [-1, 1]) {
      g.save();
      g.translate(-0.05 + sw * s, s * 0.62);
      rr(g, -0.32, -0.16, 0.64, 0.32, 0.12);
      g.fill();
      g.restore();
    }
    g.fillStyle = P.armour;
    rr(g, -0.55, -0.5, 1.0, 1.0, 0.28);
    g.fill();
    g.fillStyle = P.shade;
    rr(g, -0.55, -0.5, 0.4, 1.0, 0.25);
    g.fill();
    g.strokeStyle = P.trim;
    g.lineWidth = 0.06;
    rr(g, -0.55, -0.5, 1.0, 1.0, 0.28);
    g.stroke();
    // Cannon.
    g.fillStyle = '#272c36';
    g.fillRect(0.2, -0.13, 0.95, 0.26);
    g.fillStyle = '#3c4350';
    g.fillRect(0.95, -0.17, 0.2, 0.34);
    // Rift-core.
    const pulse = 0.6 + Math.sin(t * 4) * 0.2;
    g.fillStyle = 'rgba(178,107,255,' + pulse + ')';
    g.beginPath();
    g.arc(-0.12, 0, 0.18, 0, TAU);
    g.fill();
    g.fillStyle = P.visor;
    g.fillRect(0.28, -0.32, 0.12, 0.64);
  }

  function swarmer(g, P, t, k) {
    const wig = Math.sin(t * 9) * 0.08;
    g.strokeStyle = P.dark;
    g.lineWidth = 0.08;
    for (const s of [-1, 1]) {
      for (const lx of [-0.25, 0.05]) {
        g.beginPath();
        g.moveTo(lx, s * 0.2);
        g.lineTo(lx - 0.15 + wig * s, s * 0.7);
        g.stroke();
      }
    }
    g.fillStyle = P.armour;
    g.beginPath();
    g.moveTo(0.62, 0);
    g.quadraticCurveTo(0.2, -0.48, -0.6, -0.18);
    g.quadraticCurveTo(-0.75, 0, -0.6, 0.18);
    g.quadraticCurveTo(0.2, 0.48, 0.62, 0);
    g.fill();
    g.fillStyle = P.shade;
    g.beginPath();
    g.ellipse(-0.2, 0, 0.3, 0.16, 0, 0, TAU);
    g.fill();
    // Claws.
    g.strokeStyle = P.trim;
    g.lineWidth = 0.09;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(0.3, s * 0.2);
      g.quadraticCurveTo(0.75, s * 0.55, 0.95, s * (0.15 + wig));
      g.stroke();
    }
    g.fillStyle = P.visor;
    g.beginPath();
    g.arc(0.42, -0.1, 0.06, 0, TAU);
    g.arc(0.42, 0.1, 0.06, 0, TAU);
    g.fill();
  }

  function stalker(g, P, t) {
    g.globalAlpha *= 0.88;
    g.fillStyle = P.shade;
    g.beginPath();
    g.ellipse(-0.1, 0, 0.75, 0.3, 0, 0, TAU);
    g.fill();
    g.fillStyle = P.armour;
    for (let k = 0; k < 4; k++) {
      g.beginPath();
      g.arc(-0.5 + k * 0.28, (k % 2 ? 0.08 : -0.08), 0.12, 0, TAU);
      g.fill();
    }
    g.strokeStyle = P.trim;
    g.lineWidth = 0.08;
    const sw = Math.sin(t * 5) * 0.1;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(0.35, s * 0.15);
      g.lineTo(0.7, s * (0.6 + sw));
      g.lineTo(1.05, s * 0.2);
      g.stroke();
    }
    g.fillStyle = P.visor;
    g.beginPath();
    g.arc(0.6, 0, 0.08, 0, TAU);
    g.fill();
  }

  function spitter(g, P, t) {
    const pulse = 1 + Math.sin(t * 3) * 0.05;
    g.fillStyle = 'rgba(190,110,255,0.85)';
    g.beginPath();
    g.ellipse(-0.25, 0, 0.55 * pulse, 0.55 * pulse, 0, 0, TAU);
    g.fill();
    g.fillStyle = 'rgba(240,210,255,0.6)';
    g.beginPath();
    g.arc(-0.38, -0.18, 0.15, 0, TAU);
    g.fill();
    g.fillStyle = P.armour;
    g.beginPath();
    g.ellipse(0.35, 0, 0.32, 0.26, 0, 0, TAU);
    g.fill();
    g.fillStyle = P.dark;
    g.beginPath();
    g.arc(0.6, 0, 0.1, 0, TAU);
    g.fill();
  }

  function brute(g, P, t) {
    g.fillStyle = P.shade;
    g.beginPath();
    g.ellipse(-0.1, 0, 0.7, 0.78, 0, 0, TAU);
    g.fill();
    g.fillStyle = P.armour;
    for (let k = 0; k < 3; k++) {
      g.beginPath();
      g.ellipse(-0.45 + k * 0.28, 0, 0.22, 0.62 - k * 0.06, 0, 0, TAU);
      g.fill();
    }
    g.strokeStyle = P.dark;
    g.lineWidth = 0.05;
    for (let k = 0; k < 3; k++) {
      g.beginPath();
      g.ellipse(-0.45 + k * 0.28, 0, 0.22, 0.62 - k * 0.06, 0, -1.2, 1.2);
      g.stroke();
    }
    g.fillStyle = P.trim;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(0.35, s * 0.35);
      g.lineTo(0.95, s * 0.5);
      g.lineTo(0.75, s * 0.15);
      g.closePath();
      g.fill();
    }
    g.fillStyle = P.visor;
    g.beginPath();
    g.arc(0.45, -0.12, 0.06, 0, TAU);
    g.arc(0.45, 0.12, 0.06, 0, TAU);
    g.fill();
  }

  function mother(g, P, t) {
    const pulse = 1 + Math.sin(t * 2) * 0.04;
    g.fillStyle = P.dark;
    g.beginPath();
    g.ellipse(-0.1, 0, 0.82 * pulse, 0.7 * pulse, 0, 0, TAU);
    g.fill();
    // Egg sacs.
    for (let k = 0; k < 6; k++) {
      const a = Math.PI * 0.6 + (k / 5) * Math.PI * 0.8;
      g.fillStyle = 'rgba(200,120,255,' + (0.55 + Math.sin(t * 3 + k) * 0.2) + ')';
      g.beginPath();
      g.arc(-0.1 + Math.cos(a) * 0.55, Math.sin(a) * 0.5, 0.16, 0, TAU);
      g.fill();
    }
    g.fillStyle = P.armour;
    for (let k = 0; k < 4; k++) {
      g.beginPath();
      g.ellipse(-0.4 + k * 0.25, 0, 0.16, 0.45 - k * 0.04, 0, 0, TAU);
      g.fill();
    }
    // Crown of spines.
    g.strokeStyle = P.trim;
    g.lineWidth = 0.06;
    for (let k = -3; k <= 3; k++) {
      const a = k * 0.32;
      g.beginPath();
      g.moveTo(0.45 + Math.cos(a) * 0.15, Math.sin(a) * 0.15);
      g.lineTo(0.45 + Math.cos(a) * 0.5, Math.sin(a) * 0.5);
      g.stroke();
    }
    // Great talons.
    g.lineWidth = 0.1;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(0.4, s * 0.45);
      g.quadraticCurveTo(1.05, s * 0.75, 1.1, s * 0.2);
      g.stroke();
    }
    g.fillStyle = '#2a0c33';
    g.beginPath();
    g.arc(0.62, 0, 0.14, 0, TAU);
    g.fill();
  }

  // ------------------------------------------------------------ the board object
  function Board(canvas) {
    this.c = canvas;
    this.g = canvas.getContext('2d');
    this.G = null;
    this.ground = null;
    this.disp = {};       // model id -> { x, y, a, alpha, w, gone }
    this.fx = [];
    this.decals = [];
    this.overlay = null;  // { kind, ... }
    this.sel = null;      // selected unit id
    this.hiUnits = null;  // { id: 'ok' | 'no' }
    this.ghost = null;    // { pos, ok, unit }
    this.flip = false;
    this.zoom = 1;
    this.cx = 24;
    this.cy = 24;
    this.t = 0;
    this.showZones = false;
    this.onTap = null;
    this.ptrs = new Map();
    this.bindInput();
    this.resize();
    const loop = (ts) => {
      this.t = ts / 1000;
      if (this.c.offsetParent) this.draw(); // skip drawing while the battle screen is hidden
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  Board.prototype.setGame = function (G) {
    this.G = G;
    this.ground = paintGround(G);
    this.disp = {};
    this.fx = [];
    this.decals = [];
    this.syncAll();
  };

  Board.prototype.syncAll = function () {
    const G = this.G;
    if (!G) return;
    const seen = {};
    for (const u of G.units) {
      for (const m of u.models) {
        seen[m.id] = true;
        let d = this.disp[m.id];
        if (!d) {
          d = this.disp[m.id] = { x: m.x, y: m.y, a: u.side === 'dominion' ? -Math.PI / 2 : Math.PI / 2, alpha: m.dead ? 0 : 1 };
        }
        d.unit = u.id;
        d.type = u.type;
        d.side = u.side;
        d.r = m.r;
        if (!d.moving) { d.x = m.x; d.y = m.y; }
        d.w = m.w;
        if (m.dead) d.gone = true;
        else { d.gone = false; d.alpha = Math.max(d.alpha, 0.999); }
      }
    }
    for (const id in this.disp) if (!seen[id]) delete this.disp[id];
  };

  Board.prototype.resize = function () {
    const r = this.c.getBoundingClientRect();
    const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    this.dpr = dpr;
    this.w = Math.max(1, r.width);
    this.h = Math.max(1, r.height);
    this.c.width = Math.round(this.w * dpr);
    this.c.height = Math.round(this.h * dpr);
    this.clampCam();
  };

  Board.prototype.scale = function () {
    return (Math.min(this.w, this.h) / 49) * this.zoom;
  };

  Board.prototype.toScreen = function (x, y) {
    if (this.flip) { x = 48 - x; y = 48 - y; }
    const cx = this.flip ? 48 - this.cx : this.cx, cy = this.flip ? 48 - this.cy : this.cy;
    const s = this.scale();
    return [(x - cx) * s + this.w / 2, (y - cy) * s + this.h / 2];
  };

  Board.prototype.toBoard = function (sx, sy) {
    const s = this.scale();
    const cx = this.flip ? 48 - this.cx : this.cx, cy = this.flip ? 48 - this.cy : this.cy;
    let x = (sx - this.w / 2) / s + cx, y = (sy - this.h / 2) / s + cy;
    if (this.flip) { x = 48 - x; y = 48 - y; }
    return [x, y];
  };

  Board.prototype.clampCam = function () {
    const s = this.scale();
    const halfW = this.w / 2 / s, halfH = this.h / 2 / s;
    const lo = (half) => Math.min(24, half - 0.5), hi = (half) => Math.max(24, 48.5 - half);
    this.cx = U.clamp(this.cx, lo(halfW), hi(halfW));
    this.cy = U.clamp(this.cy, lo(halfH), hi(halfH));
  };

  Board.prototype.setZoom = function (z, fx, fy) {
    z = U.clamp(z, 1, 4);
    if (fx == null) { fx = this.w / 2; fy = this.h / 2; }
    const [bx, by] = this.toBoard(fx, fy);
    this.zoom = z;
    const [nx, ny] = this.toBoard(fx, fy);
    this.cx += bx - nx;
    this.cy += by - ny;
    this.clampCam();
  };

  Board.prototype.focus = function (x, y, z) {
    if (z) this.zoom = U.clamp(z, 1, 4);
    this.cx = x;
    this.cy = y;
    this.clampCam();
  };

  Board.prototype.bindInput = function () {
    const c = this.c;
    let start = null, pinch = null, moved = false;
    c.addEventListener('pointerdown', (e) => {
      c.setPointerCapture(e.pointerId);
      this.ptrs.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
      if (this.ptrs.size === 1) {
        start = { x: e.offsetX, y: e.offsetY, cx: this.cx, cy: this.cy };
        moved = false;
      } else if (this.ptrs.size === 2) {
        const [a, b] = [...this.ptrs.values()];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: this.zoom, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
        moved = true;
      }
    });
    c.addEventListener('pointermove', (e) => {
      if (!this.ptrs.has(e.pointerId)) return;
      this.ptrs.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
      if (this.ptrs.size >= 2 && pinch) {
        const [a, b] = [...this.ptrs.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        this.setZoom(pinch.z * (d / Math.max(10, pinch.d)), pinch.mx, pinch.my);
      } else if (start) {
        const dx = e.offsetX - start.x, dy = e.offsetY - start.y;
        if (Math.hypot(dx, dy) > 8) moved = true;
        if (moved && this.zoom > 1.01) {
          const s = this.scale() * (this.flip ? -1 : 1);
          this.cx = start.cx - dx / s;
          this.cy = start.cy - dy / s;
          this.clampCam();
        }
      }
    });
    const end = (e) => {
      if (!this.ptrs.has(e.pointerId)) return;
      this.ptrs.delete(e.pointerId);
      if (this.ptrs.size < 2) pinch = null;
      if (this.ptrs.size === 0) {
        if (!moved && start && this.onTap) {
          const [x, y] = this.toBoard(e.offsetX, e.offsetY);
          this.onTap(x, y, this.pickModel(x, y));
        }
        start = null;
      }
    };
    c.addEventListener('pointerup', end);
    c.addEventListener('pointercancel', (e) => { this.ptrs.delete(e.pointerId); start = null; pinch = null; });
    c.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.setZoom(this.zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e.offsetX, e.offsetY);
    }, { passive: false });
  };

  // The unit under a tap: generous on a phone, since bases are small.
  Board.prototype.pickModel = function (x, y) {
    const G = this.G;
    if (!G) return null;
    const slop = Math.max(0.5, 14 / this.scale());
    let best = null, bd = Infinity;
    for (const u of G.units) {
      for (const m of u.models) {
        if (m.dead) continue;
        const d = Math.hypot(m.x - x, m.y - y) - m.r;
        if (d < slop && d < bd) { bd = d; best = u; }
      }
    }
    return best;
  };

  // ------------------------------------------------------------ effects
  Board.prototype.addFx = function (f) {
    f.t0 = this.t;
    this.fx.push(f);
  };

  Board.prototype.addDecal = function (x, y, side, r) {
    this.decals.push({ x, y, side, r, rot: Math.random() * TAU });
    if (this.decals.length > 160) this.decals.shift();
  };

  // ------------------------------------------------------------ drawing
  Board.prototype.draw = function () {
    const g = this.g, G = this.G;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.fillStyle = '#0c0a12';
    g.fillRect(0, 0, this.w, this.h);
    if (!G) return;
    const s = this.scale();
    const [ox, oy] = this.toScreen(0, 0);
    g.save();
    // Board space: inches, with the flip applied.
    g.translate(ox, oy);
    g.scale(this.flip ? -s : s, this.flip ? -s : s);
    g.fillStyle = '#05040a';
    g.fillRect(-0.4, -0.4, 48.8, 48.8);
    g.drawImage(this.ground, 0, 0, 48, 48);
    this.drawDecals(g);
    if (this.showZones) this.drawZones(g);
    this.drawObjectives(g, s);
    this.drawOverlay(g, s);
    this.drawUnits(g, s);
    this.drawFx(g, s);
    g.restore();
    this.drawLabels(g, s);
  };

  Board.prototype.drawDecals = function (g) {
    for (const d of this.decals) {
      g.save();
      g.translate(d.x, d.y);
      g.rotate(d.rot);
      g.fillStyle = d.side === 'swarm' ? 'rgba(120,170,40,0.35)' : 'rgba(30,34,40,0.55)';
      g.beginPath();
      g.ellipse(0, 0, d.r * 1.1, d.r * 0.7, 0, 0, TAU);
      g.fill();
      g.fillStyle = d.side === 'swarm' ? 'rgba(170,90,230,0.25)' : 'rgba(120,130,140,0.4)';
      g.beginPath();
      g.arc(d.r * 0.4, 0, d.r * 0.3, 0, TAU);
      g.fill();
      g.restore();
    }
  };

  Board.prototype.drawZones = function (g) {
    const M = RB.missions.list[this.G.mission];
    for (const side of ['dominion', 'swarm']) {
      const z = M.zones[side];
      g.fillStyle = side === 'dominion' ? 'rgba(125,179,240,0.10)' : 'rgba(166,227,94,0.10)';
      g.fillRect(z[0], z[1], z[2] - z[0], z[3] - z[1]);
      g.strokeStyle = side === 'dominion' ? 'rgba(125,179,240,0.6)' : 'rgba(166,227,94,0.6)';
      g.lineWidth = 0.12;
      g.setLineDash([0.6, 0.4]);
      g.strokeRect(z[0], z[1], z[2] - z[0], z[3] - z[1]);
      g.setLineDash([]);
    }
  };

  Board.prototype.drawObjectives = function (g, s) {
    const G = this.G;
    for (const o of G.objectives) {
      const owner = o.owner;
      const col = owner ? PAL[owner].rim : '#d8c9ff';
      // Control range.
      g.strokeStyle = owner ? col : 'rgba(216,201,255,0.55)';
      g.globalAlpha = 0.6;
      g.lineWidth = 0.1;
      g.setLineDash([0.5, 0.35]);
      g.beginPath();
      g.arc(o.x, o.y, RB.engine.OBJ_RANGE, 0, TAU);
      g.stroke();
      g.setLineDash([]);
      g.globalAlpha = 0.07;
      g.fillStyle = col;
      g.fill();
      g.globalAlpha = 1;
      if (o.rift) {
        // The opening Rift: a slowly turning violet tear.
        const grow = 0.6 + Math.min(5, G.round) * 0.18;
        for (let k = 3; k >= 0; k--) {
          g.fillStyle = 'rgba(178,107,255,' + (0.12 + k * 0.08) + ')';
          g.beginPath();
          g.ellipse(o.x, o.y, (1.3 + k * 0.35) * grow, (0.45 + k * 0.15) * grow, this.t * 0.2 + k * 0.4, 0, TAU);
          g.fill();
        }
        g.fillStyle = '#f5e9ff';
        g.beginPath();
        g.ellipse(o.x, o.y, 0.9 * grow, 0.18 * grow, this.t * 0.2, 0, TAU);
        g.fill();
      }
      // The marker.
      g.save();
      g.translate(o.x, o.y);
      g.fillStyle = '#16121e';
      g.beginPath();
      g.arc(0, 0, 0.75, 0, TAU);
      g.fill();
      g.strokeStyle = col;
      g.lineWidth = 0.14;
      g.stroke();
      g.rotate(this.t * 0.6);
      g.strokeStyle = col;
      g.lineWidth = 0.08;
      for (let k = 0; k < 3; k++) {
        g.beginPath();
        g.arc(0, 0, 1.0, (k / 3) * TAU, (k / 3) * TAU + 1.2);
        g.stroke();
      }
      g.restore();
      // VP value.
      g.save();
      g.translate(o.x, o.y);
      if (this.flip) g.rotate(Math.PI);
      g.fillStyle = col;
      g.font = '700 0.8px "Barlow Semi Condensed", sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(o.vp === 'round' ? String(G.round) : String(o.vp), 0, 0.05);
      g.restore();
    }
  };

  // Masks: soft-edged shapes painted onto a small offscreen canvas, then scaled up.
  Board.prototype.buildMask = function (paint, color) {
    const c = document.createElement('canvas');
    c.width = c.height = 192;
    const m = c.getContext('2d');
    m.scale(4, 4);
    m.fillStyle = color;
    paint(m);
    return c;
  };

  Board.prototype.setOverlay = function (o) {
    this.overlay = o;
    if (!o) return;
    const color = o.color || '#9fd0ff';
    if (o.kind === 'reach') {
      const { F, ox, oy } = o.data;
      const H = RB.path.H, N = RB.path.N;
      o.mask = this.buildMask((m) => {
        for (const idx of F.reach) {
          const x = (idx % N) * H + ox, y = ((idx / N) | 0) * H + oy;
          m.fillRect(x - H / 2, y - H / 2, H, H);
        }
      }, color);
    } else if (o.kind === 'range') {
      o.mask = this.buildMask((m) => {
        for (const c of o.circles) {
          m.beginPath();
          m.arc(c.x, c.y, c.r, 0, TAU);
          m.fill();
        }
      }, color);
    }
  };

  Board.prototype.drawOverlay = function (g, s) {
    const o = this.overlay;
    if (o && o.mask) {
      g.save();
      g.globalAlpha = o.kind === 'reach' ? 0.22 : 0.11;
      g.imageSmoothingEnabled = true;
      g.drawImage(o.mask, 0, 0, 48, 48);
      g.restore();
    }
    // Ghost bases where a move would put the unit.
    const gh = this.ghost;
    if (gh && gh.pos) {
      const u = RB.engine.unitById(this.G, gh.unit);
      if (u) {
        for (const m of RB.engine.alive(u)) {
          const p = gh.pos[m.id];
          if (!p) continue;
          g.strokeStyle = gh.ok ? 'rgba(255,255,255,0.35)' : 'rgba(255,90,90,0.5)';
          g.lineWidth = 0.06;
          g.setLineDash([0.25, 0.2]);
          g.beginPath();
          g.moveTo(m.x, m.y);
          g.lineTo(p.x, p.y);
          g.stroke();
          g.setLineDash([]);
          g.fillStyle = gh.ok ? 'rgba(255,255,255,0.22)' : 'rgba(255,90,90,0.25)';
          g.strokeStyle = gh.ok ? '#ffffff' : '#ff6b6b';
          g.lineWidth = 0.08;
          g.beginPath();
          g.arc(p.x, p.y, m.r, 0, TAU);
          g.fill();
          g.stroke();
        }
      }
      if (gh.dest) {
        g.strokeStyle = gh.ok ? '#ffffff' : '#ff6b6b';
        g.lineWidth = 0.1;
        g.beginPath();
        g.moveTo(gh.dest.x - 0.5, gh.dest.y);
        g.lineTo(gh.dest.x + 0.5, gh.dest.y);
        g.moveTo(gh.dest.x, gh.dest.y - 0.5);
        g.lineTo(gh.dest.x, gh.dest.y + 0.5);
        g.stroke();
      }
    }
  };

  Board.prototype.drawUnits = function (g, s) {
    const G = this.G;
    const t = this.t;
    const pulse = 0.55 + Math.sin(t * 5) * 0.35;
    // Highlight rings under the models.
    for (const id in this.disp) {
      const d = this.disp[id];
      if (d.alpha <= 0.01) continue;
      const u = RB.engine.unitById(G, d.unit);
      if (!u) continue;
      const hi = this.hiUnits && this.hiUnits[u.id];
      if (u.id === this.sel || hi) {
        g.strokeStyle = hi === 'no' ? 'rgba(255,255,255,0.25)' : hi === 'ok' ? 'rgba(255,92,92,' + pulse + ')' : hi === 'friend' ? 'rgba(232,194,106,' + pulse + ')' : '#ffffff';
        g.lineWidth = Math.max(0.12, 2 / s);
        g.beginPath();
        g.arc(d.x, d.y, d.r + 0.28, 0, TAU);
        g.stroke();
      }
    }
    // Models, small ones last so big bases don't cover them.
    const list = Object.values(this.disp).filter((d) => d.alpha > 0.01).sort((a, b) => b.r - a.r);
    for (const d of list) {
      const u = RB.engine.unitById(G, d.unit);
      if (!u) continue;
      const P = PAL[d.side];
      const dim = u.activated && G.phase === 'activation' ? 0.55 : 1;
      g.save();
      g.globalAlpha = d.alpha * dim;
      g.translate(d.x + (d.jx || 0), d.y + (d.jy || 0));
      // Base.
      g.fillStyle = P.base;
      g.beginPath();
      g.arc(0, 0, d.r, 0, TAU);
      g.fill();
      g.lineWidth = Math.max(0.07, 1.4 / s);
      g.strokeStyle = d.flash && t - d.flash < 0.25 ? '#ffffff' : P.rim;
      g.stroke();
      g.rotate(d.a + (this.flip ? 0 : 0));
      g.scale(d.r * 0.92, d.r * 0.92);
      figure(g, d.type, P, t + (d.x * 7 + d.y * 3) % 6);
      g.restore();
      // Wounds left on multi-wound models.
      const W = D.units[d.type].W;
      if (W > 1 && d.alpha > 0.5 && d.w < W) {
        g.strokeStyle = '#ff5c5c';
        g.lineWidth = Math.max(0.1, 2 / s);
        g.beginPath();
        g.arc(d.x, d.y, d.r + 0.12, -Math.PI / 2, -Math.PI / 2 + TAU * (d.w / W));
        g.stroke();
      }
      if (d.gone && d.alpha > 0) d.alpha = Math.max(0, d.alpha - 0.04);
    }
  };

  Board.prototype.drawFx = function (g, s) {
    const t = this.t;
    const keep = [];
    for (const f of this.fx) {
      const k = (t - f.t0) / f.dur;
      if (k >= 1) continue;
      keep.push(f);
      if (k < 0) continue;
      g.save();
      switch (f.type) {
        case 'bolt': {
          const kk = U.easeOut(k * 1.4);
          const x = U.lerp(f.x0, f.x1, kk), y = U.lerp(f.y0, f.y1, kk);
          const tx = U.lerp(f.x0, f.x1, Math.max(0, kk - 0.25)), ty = U.lerp(f.y0, f.y1, Math.max(0, kk - 0.25));
          g.strokeStyle = f.color;
          g.shadowColor = f.color;
          g.shadowBlur = 8;
          g.lineWidth = f.w || 0.18;
          g.lineCap = 'round';
          g.globalAlpha = 1 - k;
          g.beginPath();
          g.moveTo(tx, ty);
          g.lineTo(x, y);
          g.stroke();
          break;
        }
        case 'beam': {
          g.strokeStyle = f.color;
          g.shadowColor = f.color;
          g.shadowBlur = 14;
          g.globalAlpha = Math.sin(k * Math.PI);
          g.lineWidth = (f.w || 0.4) * (1 - k * 0.5);
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(f.x0, f.y0);
          g.lineTo(f.x1, f.y1);
          g.stroke();
          g.strokeStyle = '#ffffff';
          g.lineWidth *= 0.35;
          g.stroke();
          break;
        }
        case 'flame': {
          const n = 14;
          for (let i = 0; i < n; i++) {
            const kk = (k * 1.6 + i / n) % 1;
            const x = U.lerp(f.x0, f.x1, kk) + Math.sin(i * 7.3 + t * 20) * 0.5 * kk;
            const y = U.lerp(f.y0, f.y1, kk) + Math.cos(i * 5.1 + t * 18) * 0.5 * kk;
            g.globalAlpha = (1 - kk) * (1 - k * 0.6);
            g.fillStyle = kk < 0.3 ? '#fff2b0' : kk < 0.6 ? '#ffae3c' : '#e0441c';
            g.beginPath();
            g.arc(x, y, 0.25 + kk * 0.7, 0, TAU);
            g.fill();
          }
          break;
        }
        case 'glob': {
          const x = U.lerp(f.x0, f.x1, k), y = U.lerp(f.y0, f.y1, k);
          const lift = Math.sin(k * Math.PI) * (f.arc || 3);
          g.fillStyle = 'rgba(0,0,0,0.3)';
          g.beginPath();
          g.arc(x, y, 0.25, 0, TAU);
          g.fill();
          g.fillStyle = f.color;
          g.shadowColor = f.color;
          g.shadowBlur = 10;
          g.beginPath();
          g.arc(x, y - lift, 0.35, 0, TAU);
          g.fill();
          break;
        }
        case 'boom': {
          const r = (f.r || 1.5) * U.easeOut(k);
          g.globalAlpha = 1 - k;
          g.fillStyle = f.color || '#ffb347';
          g.shadowColor = f.color || '#ffb347';
          g.shadowBlur = 16;
          g.beginPath();
          g.arc(f.x, f.y, r, 0, TAU);
          g.fill();
          g.globalAlpha = (1 - k) * 0.8;
          g.strokeStyle = '#fff';
          g.lineWidth = 0.1;
          g.beginPath();
          g.arc(f.x, f.y, r * 1.3, 0, TAU);
          g.stroke();
          break;
        }
        case 'slash': {
          g.strokeStyle = f.color || '#ffffff';
          g.shadowColor = f.color || '#ffffff';
          g.shadowBlur = 8;
          g.lineWidth = 0.14;
          g.lineCap = 'round';
          g.globalAlpha = 1 - k;
          g.beginPath();
          g.arc(f.x, f.y, 0.7, f.a - 0.9 + k * 0.6, f.a + 0.1 + k * 0.8);
          g.stroke();
          break;
        }
        case 'ring': {
          g.strokeStyle = f.color;
          g.shadowColor = f.color;
          g.shadowBlur = 10;
          g.lineWidth = 0.18 * (1 - k);
          g.globalAlpha = 1 - k;
          g.beginPath();
          g.arc(f.x, f.y, (f.r0 || 0.5) + (f.r1 || 3) * U.easeOut(k), 0, TAU);
          g.stroke();
          break;
        }
        case 'dust': {
          g.fillStyle = 'rgba(180,170,150,' + (0.35 * (1 - k)) + ')';
          g.beginPath();
          g.arc(f.x, f.y, 0.3 + k * 0.8, 0, TAU);
          g.fill();
          break;
        }
        case 'text': {
          g.translate(f.x, f.y - k * 1.6);
          if (this.flip) g.rotate(Math.PI);
          const fs = Math.max(0.9, 15 / s);
          g.font = '700 ' + fs + 'px "Barlow Semi Condensed", sans-serif';
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.globalAlpha = k < 0.75 ? 1 : (1 - k) * 4;
          g.lineWidth = fs * 0.22;
          g.strokeStyle = 'rgba(0,0,0,0.85)';
          g.strokeText(f.text, 0, 0);
          g.fillStyle = f.color || '#fff';
          g.fillText(f.text, 0, 0);
          break;
        }
      }
      g.restore();
    }
    this.fx = keep;
  };

  // Unit name tags, drawn in screen space so they stay readable.
  Board.prototype.drawLabels = function (g, s) {
    const G = this.G;
    if (!G) return;
    const show = this.zoom >= 1.6;
    g.font = '600 12px "Barlow Semi Condensed", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'bottom';
    for (const u of G.units) {
      if (!RB.engine.isAlive(u)) continue;
      const want = u.id === this.sel || (this.hiUnits && this.hiUnits[u.id] === 'ok') || show;
      if (!want) continue;
      let top = Infinity, x = 0, n = 0;
      for (const m of u.models) {
        if (m.dead) continue;
        const d = this.disp[m.id] || m;
        const [sx, sy] = this.toScreen(d.x, d.y);
        top = Math.min(top, sy - m.r * s);
        x += sx; n++;
      }
      x /= n;
      const text = u.name + (u.activated && G.phase === 'activation' ? ' ✓' : '');
      const w = g.measureText(text).width + 10;
      const y = Math.max(16, top - 4);
      g.fillStyle = 'rgba(10,8,16,0.78)';
      g.fillRect(x - w / 2, y - 15, w, 15);
      g.fillStyle = PAL[u.side].rim;
      g.fillText(text, x, y - 1);
    }
  };

  RB.Board = Board;
  RB.render = { PAL, RIFT, figure, paintGround };
})(window.RB = window.RB || {});
