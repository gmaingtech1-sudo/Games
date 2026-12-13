/* The Magic Ruby — characters, creatures, the Ruby, the six symbols and props.
   Everything is drawn with canvas paths. People are drawn in a 100-unit-tall
   box with their feet at (0, 0); the caller scales that to the actor's height. */
(function (MR) {
  'use strict';

  const { TAU, clamp, lerp, rgba, shade, mix, glow, ellipse, roundRect, radGrad, linGrad } = MR.util;
  const INK = '#2a1d2e';

  /* ---------- Cast ---------- */

  // h: height relative to a child (1). Colours chosen from the book where it says.
  const SPECS = {
    leo: { name: 'Leo', skin: '#f6cfae', hair: '#c9472c', hairStyle: 'messy', eyes: '#3f7fd6', outfit: 'jumper', top: '#33508a', shirt: '#eae6dc', legs: '#4b5160', shoes: '#2b2b33', h: 1, freckles: true },
    oliver: { name: 'Oliver', skin: '#eabf98', hair: '#5a3a22', hairStyle: 'tousled', eyes: '#6b4a2b', outfit: 'blazer', top: '#2d3561', shirt: '#f3f1ea', tie: '#b8383a', legs: '#525866', shoes: '#2b2b33', h: 1.02, bag: '#8a5a2b' },
    emma: { name: 'Emma', skin: '#e8c09c', hair: '#3b2416', hairStyle: 'ponytail', eyes: '#5b3d27', outfit: 'tunic', top: '#2f7d74', belt: '#6b4428', legs: '#5a4636', shoes: '#3a2a20', h: 0.98, satchel: '#8b5a2b' },
    alaric: { name: 'Alaric', skin: '#efcfb4', hair: '#dfe3e8', hairStyle: 'combed', beard: 'short', eyes: '#4a5a6a', outfit: 'coat', top: '#2d3550', vest: '#7a5233', legs: '#2a2d3a', shoes: '#1e1e26', h: 1.24, staff: 'crystal', brows: '#c9ced6' },
    alaricTown: { name: 'Alaric', skin: '#efcfb4', hair: '#dfe3e8', hairStyle: 'combed', beard: 'short', eyes: '#4a5a6a', outfit: 'coat', top: '#3a3a44', vest: '#7a5233', legs: '#2a2d3a', shoes: '#1e1e26', h: 1.24, staff: 'cane', brows: '#c9ced6' },
    malvek: { name: 'Malvek', skin: '#e9e4df', hair: '#1d1a22', hairStyle: 'slick', eyes: '#9fc3d6', outfit: 'cloak', top: '#1a1722', legs: '#16131c', shoes: '#0f0d12', h: 1.3, clasp: true, cold: true },
    stranger: { name: 'The stranger', skin: '#e9e4df', hair: '#1d1a22', hairStyle: 'slick', eyes: '#9fc3d6', outfit: 'coat', top: '#3b3d45', vest: '#2a2b31', legs: '#1f2026', shoes: '#111', h: 1.3, cold: true },
    malvekHood: { name: 'Malvek', skin: '#2a2530', hair: '#111', hairStyle: 'hood', eyes: '#ff3b3b', outfit: 'cloak', top: '#120f18', legs: '#0d0b10', shoes: '#000', h: 1.3, hood: '#120f18', glowEyes: '#ff3030' },
    follower: { name: 'Follower', skin: '#2a2530', hair: '#111', hairStyle: 'hood', eyes: '#c9b8ff', outfit: 'cloak', top: '#221d2b', legs: '#18141f', shoes: '#0a0a0a', h: 1.2, hood: '#221d2b', clasp: true, faceless: true },
    wizard: { name: 'The old wizard', skin: '#eed2ba', hair: '#d7dbe2', hairStyle: 'longbeard', beard: 'long', eyes: '#3d5a80', outfit: 'robe', top: '#24357a', legs: '#1c2a5e', shoes: '#1c1c22', h: 1.22, staff: 'gold', brows: '#cfd4dc', torn: true },
    woman: { name: 'The young woman', skin: '#f1cfb2', hair: '#8a3b25', hairStyle: 'long', eyes: '#4d6b3a', outfit: 'dress', top: '#c9a24a', legs: '#7a5c2a', shoes: '#4a3020', h: 1.1, lips: '#b4505a' },
    mum: { name: 'Mum', skin: '#f3cdb0', hair: '#9b4a2c', hairStyle: 'bun', eyes: '#3f7fd6', outfit: 'cardigan', top: '#c76b6b', shirt: '#f2e4d2', legs: '#3f4b66', shoes: '#2b2b33', h: 1.16, lips: '#b4505a' },
    dad: { name: 'Dad', skin: '#ecc4a0', hair: '#6a4a33', hairStyle: 'short', eyes: '#5a6b7a', outfit: 'shirt', top: '#6b8fb3', legs: '#3a3f4a', shoes: '#2b2b33', h: 1.22, stubble: true },
    librarian: { name: 'Librarian', skin: '#efcfb5', hair: '#a9a9b3', hairStyle: 'bun', eyes: '#5a5a6a', outfit: 'cardigan', top: '#6b4f7a', shirt: '#ede6dc', legs: '#3b3b46', shoes: '#2b2b33', h: 1.12, glasses: '#c9ced6', lips: '#a44c58' },
    messenger: { name: 'Messenger', skin: '#2a2530', hair: '#111', hairStyle: 'hood', eyes: '#c9b8ff', outfit: 'cloak', top: '#2b2532', legs: '#18141f', shoes: '#0a0a0a', h: 1.1, hood: '#2b2532', faceless: true },
    hooded: { name: 'Hooded figure', skin: '#3a3036', hair: '#111', hairStyle: 'hood', eyes: '#e7c16a', outfit: 'cloak', top: '#3c3442', legs: '#241f28', shoes: '#0a0a0a', h: 1.15, hood: '#3c3442', faceless: true, glowEyes: '#e7c16a' },
    shadowking: { name: 'A dark figure', skin: '#0b0a10', hair: '#000', hairStyle: 'hood', eyes: '#ff2a2a', outfit: 'cloak', top: '#07060b', legs: '#000', shoes: '#000', h: 1.5, hood: '#07060b', faceless: true, glowEyes: '#ff2a2a', silhouette: true },
  };

  // Arm poses: [left shoulder, left elbow bend, right shoulder, right elbow bend].
  // Shoulder angle 0 hangs straight down; positive swings outwards. Bend folds the
  // forearm back up towards the body.
  const POSES = {
    stand: [0.12, 0.1, 0.12, 0.1],
    talk: [0.12, 0.1, 0.35, 1.0],
    hold: [0.12, 0.1, 0.25, 2.2],
    cast: [1.2, 0.55, 1.2, 0.55],
    raise: [2.5, 0.3, 2.5, 0.3],
    point: [0.12, 0.1, 1.45, 0.05],
    scared: [0.45, 2.6, 0.45, 2.6],
    think: [0.12, 0.1, 0.2, 2.75],
    shrug: [0.75, -1.1, 0.75, -1.1],
    staff: [0.12, 0.1, 0.32, 1.0],
    wave: [0.12, 0.1, 2.6, 0.6],
    box: [0.35, 1.9, 0.35, 1.9],
    reach: [0.12, 0.1, 1.05, 0.25],
    arms: [0.5, 2.1, 0.5, 2.1],
    kneel: [0.3, 0.7, 0.3, 0.7],
    tied: [0.3, 1.95, 0.3, 1.95],
  };

  function limb(g, x, y, a1, a2, l1, l2, side, color, w) {
    const d1x = Math.sin(a1) * side;
    const d1y = Math.cos(a1);
    const ex = x + d1x * l1;
    const ey = y + d1y * l1;
    const b = a1 - a2;
    const hx = ex + Math.sin(b) * side * l2;
    const hy = ey + Math.cos(b) * l2;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(ex, ey);
    g.lineTo(hx, hy);
    g.strokeStyle = INK;
    g.lineWidth = w + 2.6;
    g.stroke();
    g.strokeStyle = color;
    g.lineWidth = w;
    g.stroke();
    return { ex, ey, hx, hy };
  }

  function dot(g, x, y, r, fill) {
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fillStyle = fill;
    g.fill();
    g.lineWidth = 1.3;
    g.strokeStyle = INK;
    g.stroke();
  }

  function fillStroke(g, fill, lw) {
    g.fillStyle = fill;
    g.fill();
    g.lineWidth = lw || 1.4;
    g.strokeStyle = INK;
    g.stroke();
  }

  // The body below the head: legs, torso and clothes. Returns shoulder positions.
  function body(g, sp, st, bob) {
    const walk = st.walk;
    const kneel = st.pose === 'kneel';
    const hipY = kneel ? -30 : -40;
    const long = sp.outfit === 'cloak' || sp.outfit === 'robe';

    // Legs
    if (!long || walk != null) {
      const sw = walk != null ? Math.sin(walk) * 0.42 : 0;
      for (const side of [-1, 1]) {
        g.save();
        g.translate(side * 5, hipY);
        if (kneel) {
          g.rotate(side < 0 ? -0.2 : 0.9);
        } else {
          g.rotate(side * sw);
        }
        const len = kneel ? (side < 0 ? 30 : 22) : 40;
        roundRect(g, -4.3, -2, 8.6, len, 4);
        fillStroke(g, long ? sp.legs : sp.legs, 1.3);
        ellipse(g, 1.5, len - 1, 6.5, 3.4);
        fillStroke(g, sp.shoes, 1.3);
        g.restore();
      }
    }

    const sy = -66 + bob;
    const top = sp.top;
    switch (sp.outfit) {
      case 'coat': {
        // Long coat open over a waistcoat.
        g.beginPath();
        g.moveTo(-13, sy);
        g.quadraticCurveTo(-15, -40, -17, -12);
        g.lineTo(17, -12);
        g.quadraticCurveTo(15, -40, 13, sy);
        g.quadraticCurveTo(0, sy - 3, -13, sy);
        fillStroke(g, top);
        g.beginPath();
        g.moveTo(-5, sy + 1);
        g.lineTo(-6, -38);
        g.lineTo(6, -38);
        g.lineTo(5, sy + 1);
        g.closePath();
        fillStroke(g, sp.vest, 1.1);
        g.fillStyle = shade(sp.vest, 0.35);
        for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(0, sy + 7 + i * 6, 0.9, 0, TAU); g.fill(); }
        g.strokeStyle = shade(top, -0.35);
        g.lineWidth = 1;
        g.beginPath(); g.moveTo(-6, sy + 2); g.lineTo(-9, -14); g.moveTo(6, sy + 2); g.lineTo(9, -14); g.stroke();
        break;
      }
      case 'cloak': {
        const flare = 22 + (st.billow ? Math.sin(st.t * 2.3) * 2 : 0);
        g.beginPath();
        g.moveTo(-12, sy);
        g.quadraticCurveTo(-16, -30, -flare, 0);
        g.lineTo(flare, 0);
        g.quadraticCurveTo(16, -30, 12, sy);
        g.quadraticCurveTo(0, sy - 4, -12, sy);
        const gr = linGrad(g, 0, sy, 0, 0, [0, shade(top, 0.12), 1, shade(top, -0.3)]);
        fillStroke(g, gr);
        g.strokeStyle = rgba('#000000', 0.35);
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(-4, sy + 6); g.quadraticCurveTo(-7, -25, -9, -1);
        g.moveTo(5, sy + 6); g.quadraticCurveTo(7, -25, 10, -1);
        g.stroke();
        if (sp.clasp) {
          // A twisted silver serpent.
          g.strokeStyle = '#d8dde6';
          g.lineWidth = 1.6;
          g.beginPath();
          g.moveTo(-3, sy + 3);
          g.bezierCurveTo(4, sy + 4, -4, sy + 9, 3, sy + 10);
          g.stroke();
          dot(g, -3, sy + 3, 1.2, '#d8dde6');
        }
        break;
      }
      case 'robe': {
        g.beginPath();
        g.moveTo(-13, sy);
        g.quadraticCurveTo(-17, -30, -20, -1);
        if (sp.torn) {
          for (let i = -20; i < 20; i += 5) g.lineTo(i + 2.5, i % 10 === 0 ? -4 : 0);
        }
        g.lineTo(20, -1);
        g.quadraticCurveTo(17, -30, 13, sy);
        g.quadraticCurveTo(0, sy - 4, -13, sy);
        fillStroke(g, linGrad(g, 0, sy, 0, 0, [0, shade(top, 0.15), 1, shade(top, -0.25)]));
        roundRect(g, -14, -42, 28, 4, 2);
        fillStroke(g, '#c9a24a', 1);
        break;
      }
      case 'dress': {
        g.beginPath();
        g.moveTo(-11, sy);
        g.quadraticCurveTo(-12, -44, -10, -40);
        g.quadraticCurveTo(-18, -24, -19, -12);
        g.lineTo(19, -12);
        g.quadraticCurveTo(18, -24, 10, -40);
        g.quadraticCurveTo(12, -44, 11, sy);
        g.quadraticCurveTo(0, sy - 3, -11, sy);
        fillStroke(g, linGrad(g, 0, sy, 0, -12, [0, shade(top, 0.2), 1, shade(top, -0.2)]));
        break;
      }
      case 'tunic': {
        g.beginPath();
        g.moveTo(-11, sy);
        g.quadraticCurveTo(-13, -44, -15, -28);
        g.lineTo(15, -28);
        g.quadraticCurveTo(13, -44, 11, sy);
        g.quadraticCurveTo(0, sy - 3, -11, sy);
        fillStroke(g, top);
        roundRect(g, -12.5, -41, 25, 3.6, 1.5);
        fillStroke(g, sp.belt, 1);
        g.beginPath();
        g.moveTo(-3, sy);
        g.lineTo(0, sy + 6);
        g.lineTo(3, sy);
        g.strokeStyle = shade(top, -0.3);
        g.lineWidth = 1.2;
        g.stroke();
        break;
      }
      case 'blazer':
      case 'jumper':
      case 'cardigan':
      case 'shirt':
      default: {
        g.beginPath();
        g.moveTo(-12, sy);
        g.quadraticCurveTo(-14, -50, -11.5, hipY + 1);
        g.lineTo(11.5, hipY + 1);
        g.quadraticCurveTo(14, -50, 12, sy);
        g.quadraticCurveTo(0, sy - 3, -12, sy);
        fillStroke(g, top);
        if (sp.outfit === 'jumper') {
          g.beginPath();
          g.moveTo(-5, sy - 0.5);
          g.lineTo(0, sy + 6);
          g.lineTo(5, sy - 0.5);
          g.closePath();
          fillStroke(g, sp.shirt, 1);
          g.strokeStyle = shade(top, -0.25);
          g.lineWidth = 1.4;
          g.beginPath(); g.moveTo(-11, hipY + 3); g.lineTo(11, hipY + 3); g.stroke();
        } else if (sp.outfit === 'blazer') {
          g.beginPath();
          g.moveTo(-5.5, sy - 0.5);
          g.lineTo(0, sy + 14);
          g.lineTo(5.5, sy - 0.5);
          g.closePath();
          fillStroke(g, sp.shirt, 1);
          // The tie, crooked as always.
          g.save();
          g.translate(0, sy + 1.5);
          g.rotate(0.22);
          g.beginPath();
          g.moveTo(-1.6, 0); g.lineTo(1.6, 0); g.lineTo(2.2, 9); g.lineTo(0, 12); g.lineTo(-2.2, 9);
          g.closePath();
          fillStroke(g, sp.tie, 0.9);
          g.restore();
          g.strokeStyle = shade(top, -0.4);
          g.lineWidth = 1;
          g.beginPath(); g.moveTo(-5.5, sy); g.lineTo(-2, sy + 16); g.moveTo(5.5, sy); g.lineTo(2, sy + 16); g.stroke();
          g.fillStyle = '#d4c06a';
          g.beginPath(); g.arc(-7, sy + 6, 1.4, 0, TAU); g.fill();
        } else if (sp.outfit === 'cardigan') {
          g.beginPath();
          g.moveTo(-4, sy);
          g.lineTo(-2, hipY + 1);
          g.lineTo(2, hipY + 1);
          g.lineTo(4, sy);
          g.closePath();
          fillStroke(g, sp.shirt, 1);
        } else if (sp.outfit === 'shirt') {
          g.strokeStyle = shade(top, -0.3);
          g.lineWidth = 1;
          g.beginPath(); g.moveTo(0, sy + 2); g.lineTo(0, hipY); g.stroke();
          g.beginPath(); g.moveTo(-5, sy); g.lineTo(0, sy + 4); g.lineTo(5, sy); g.stroke();
        }
      }
    }

    // Bag straps
    if (sp.bag) {
      g.strokeStyle = sp.bag;
      g.lineWidth = 2.6;
      g.beginPath(); g.moveTo(-9, sy + 1); g.lineTo(-9.5, hipY + 6); g.moveTo(9, sy + 1); g.lineTo(9.5, hipY + 6); g.stroke();
    }
    if (sp.satchel) {
      g.strokeStyle = shade(sp.satchel, -0.2);
      g.lineWidth = 2.4;
      g.beginPath(); g.moveTo(-9, sy + 1); g.lineTo(11, hipY + 2); g.stroke();
      roundRect(g, 8, hipY - 2, 11, 10, 2);
      fillStroke(g, sp.satchel, 1.1);
      g.beginPath(); g.moveTo(8, hipY + 2); g.lineTo(19, hipY + 2); g.strokeStyle = shade(sp.satchel, -0.3); g.lineWidth = 1; g.stroke();
    }
    if (st.pendant) {
      g.strokeStyle = '#c9a24a';
      g.lineWidth = 0.8;
      g.beginPath(); g.moveTo(-4, sy); g.lineTo(0, sy + 9); g.lineTo(4, sy); g.stroke();
      drawRuby(g, 0, sy + 11, 3, { t: st.t, glow: st.rubyGlow == null ? 0.5 : st.rubyGlow });
    }
    return { l: [-12, sy + 3], r: [12, sy + 3], sy };
  }

  function hair(g, sp, layer, hy, t) {
    const c = sp.hair;
    const dk = shade(c, -0.25);
    switch (sp.hairStyle) {
      case 'messy':
        if (layer === 'back') {
          ellipse(g, 0, hy - 1, 14.2, 14);
          fillStroke(g, c, 1.3);
        } else {
          g.beginPath();
          g.moveTo(-14, hy + 1);
          g.quadraticCurveTo(-15, hy - 14, -6, hy - 16);
          const tufts = [[-9, -21], [-4, -18], [0, -23], [4, -18], [9, -21], [12, -16]];
          for (const [x, y] of tufts) g.lineTo(x, hy + y);
          g.quadraticCurveTo(16, hy - 10, 14, hy + 1);
          g.lineTo(11, hy - 4);
          g.lineTo(8, hy - 8);
          g.lineTo(5, hy - 4);
          g.lineTo(2, hy - 8);
          g.lineTo(-2, hy - 4);
          g.lineTo(-5, hy - 8);
          g.lineTo(-9, hy - 4);
          g.lineTo(-11, hy - 6);
          g.closePath();
          fillStroke(g, c, 1.3);
          g.strokeStyle = dk;
          g.lineWidth = 0.9;
          g.beginPath(); g.moveTo(-3, hy - 14); g.lineTo(-1, hy - 9); g.moveTo(5, hy - 14); g.lineTo(4, hy - 10); g.stroke();
        }
        break;
      case 'tousled':
        if (layer === 'back') {
          ellipse(g, 0, hy - 1, 14.4, 14);
          fillStroke(g, c, 1.3);
        } else {
          g.beginPath();
          g.moveTo(-14, hy + 2);
          g.bezierCurveTo(-17, hy - 12, -10, hy - 19, -2, hy - 18);
          g.bezierCurveTo(6, hy - 21, 15, hy - 15, 14.5, hy + 1);
          g.bezierCurveTo(12, hy - 6, 7, hy - 9, 3, hy - 6);
          g.bezierCurveTo(-1, hy - 10, -7, hy - 9, -9, hy - 4);
          g.quadraticCurveTo(-12, hy - 3, -14, hy + 2);
          fillStroke(g, c, 1.3);
          g.strokeStyle = shade(c, 0.2);
          g.lineWidth = 0.9;
          g.beginPath(); g.arc(-4, hy - 12, 4, 3.6, 5.2); g.arc(5, hy - 13, 4, 3.8, 5.6); g.stroke();
        }
        break;
      case 'ponytail':
        if (layer === 'back') {
          const sw = Math.sin(t * 1.6) * 2;
          g.beginPath();
          g.moveTo(9, hy - 9);
          g.bezierCurveTo(22, hy - 8, 20 + sw, hy + 10, 15 + sw, hy + 22);
          g.bezierCurveTo(13 + sw, hy + 12, 12, hy, 6, hy - 6);
          fillStroke(g, c, 1.3);
          ellipse(g, 0, hy - 1, 14, 14);
          fillStroke(g, c, 1.3);
        } else {
          g.beginPath();
          g.moveTo(-14, hy + 2);
          g.bezierCurveTo(-15, hy - 13, -6, hy - 17, 1, hy - 15.5);
          g.bezierCurveTo(9, hy - 17, 15, hy - 11, 14, hy + 2);
          g.bezierCurveTo(12, hy - 6, 6, hy - 10, 1, hy - 11);
          g.bezierCurveTo(-5, hy - 10, -11, hy - 6, -14, hy + 2);
          fillStroke(g, c, 1.3);
          roundRect(g, 9, hy - 11, 3.5, 4, 1);
          fillStroke(g, '#2f7d74', 0.8);
        }
        break;
      case 'combed':
        if (layer === 'back') {
          ellipse(g, 0, hy - 1, 14, 13.5);
          fillStroke(g, c, 1.3);
        } else {
          g.beginPath();
          g.moveTo(-13.5, hy + 1);
          g.bezierCurveTo(-15, hy - 12, -6, hy - 16, 2, hy - 15);
          g.bezierCurveTo(10, hy - 15, 15, hy - 9, 13.5, hy + 1);
          g.bezierCurveTo(12, hy - 7, 7, hy - 10, -2, hy - 10.5);
          g.bezierCurveTo(-8, hy - 10, -12, hy - 6, -13.5, hy + 1);
          fillStroke(g, c, 1.3);
          g.strokeStyle = shade(c, -0.15);
          g.lineWidth = 0.8;
          g.beginPath(); g.moveTo(-6, hy - 13.5); g.quadraticCurveTo(3, hy - 14, 10, hy - 9); g.stroke();
        }
        break;
      case 'slick':
        if (layer === 'back') {
          ellipse(g, 0, hy - 1, 13.6, 13.6);
          fillStroke(g, c, 1.3);
        } else {
          g.beginPath();
          g.moveTo(-13, hy - 1);
          g.bezierCurveTo(-14, hy - 13, -6, hy - 16, 0, hy - 16);
          g.bezierCurveTo(6, hy - 16, 14, hy - 13, 13, hy - 1);
          g.bezierCurveTo(11, hy - 8, 6, hy - 10, 0, hy - 7);
          g.bezierCurveTo(-6, hy - 10, -11, hy - 8, -13, hy - 1);
          fillStroke(g, c, 1.3);
          g.strokeStyle = shade(c, 0.25);
          g.lineWidth = 0.7;
          g.beginPath(); g.moveTo(-8, hy - 12); g.quadraticCurveTo(0, hy - 15, 9, hy - 11); g.stroke();
        }
        break;
      case 'longbeard':
      case 'long':
        if (layer === 'back') {
          g.beginPath();
          g.moveTo(-14, hy - 4);
          g.bezierCurveTo(-18, hy + 8, -16, hy + 22, -12, hy + 28);
          g.lineTo(12, hy + 28);
          g.bezierCurveTo(16, hy + 22, 18, hy + 8, 14, hy - 4);
          g.closePath();
          fillStroke(g, c, 1.3);
          ellipse(g, 0, hy - 1, 14.5, 14);
          fillStroke(g, c, 1.3);
        } else {
          g.beginPath();
          g.moveTo(-14, hy + 4);
          g.bezierCurveTo(-15, hy - 13, -5, hy - 17, 1, hy - 16);
          g.bezierCurveTo(9, hy - 16, 15, hy - 10, 14, hy + 4);
          g.bezierCurveTo(12, hy - 5, 8, hy - 9, 2, hy - 10);
          g.bezierCurveTo(-4, hy - 10, -10, hy - 7, -14, hy + 4);
          fillStroke(g, c, 1.3);
        }
        break;
      case 'bun':
        if (layer === 'back') {
          ellipse(g, 0, hy - 17, 7, 6);
          fillStroke(g, c, 1.3);
          ellipse(g, 0, hy - 1, 14, 13.8);
          fillStroke(g, c, 1.3);
        } else {
          g.beginPath();
          g.moveTo(-13.6, hy + 1);
          g.bezierCurveTo(-15, hy - 13, -5, hy - 16, 0, hy - 15);
          g.bezierCurveTo(5, hy - 16, 15, hy - 13, 13.6, hy + 1);
          g.bezierCurveTo(11, hy - 8, 5, hy - 10, 0, hy - 9);
          g.bezierCurveTo(-5, hy - 10, -11, hy - 8, -13.6, hy + 1);
          fillStroke(g, c, 1.3);
        }
        break;
      case 'short':
        if (layer === 'back') {
          ellipse(g, 0, hy - 1, 13.8, 13.6);
          fillStroke(g, c, 1.3);
        } else {
          g.beginPath();
          g.moveTo(-13.4, hy - 1);
          g.bezierCurveTo(-14, hy - 13, -6, hy - 16, 1, hy - 15.5);
          g.bezierCurveTo(9, hy - 15.5, 14, hy - 11, 13.4, hy - 1);
          g.bezierCurveTo(11, hy - 8, 6, hy - 9.5, 0, hy - 9.5);
          g.bezierCurveTo(-6, hy - 9.5, -11, hy - 8, -13.4, hy - 1);
          fillStroke(g, c, 1.3);
        }
        break;
      default:
        break;
    }
  }

  function face(g, sp, st, hy) {
    const look = clamp(st.look || 0, -1, 1) * 1.3;
    const t = st.t || 0;
    const seed = st.seed || 0;
    const blink = st.eyesClosed || ((t + seed) % 4.2) < 0.13;
    const mood = st.mood || 'calm';
    const ey = hy + 1;

    if (sp.faceless) return;

    // Eyes
    for (const side of [-1, 1]) {
      const ex = side * 5 + look;
      if (blink) {
        g.strokeStyle = INK;
        g.lineWidth = 1.2;
        g.beginPath();
        g.arc(ex, ey - 0.5, 2.4, 0.3, Math.PI - 0.3);
        g.stroke();
      } else {
        ellipse(g, ex, ey, 2.7, 3.2);
        g.fillStyle = '#ffffff';
        g.fill();
        g.lineWidth = 0.9;
        g.strokeStyle = INK;
        g.stroke();
        const wide = mood === 'surprised' || mood === 'scared';
        g.beginPath();
        g.arc(ex + look * 0.5, ey + 0.3, wide ? 1.5 : 2, 0, TAU);
        g.fillStyle = sp.eyes;
        g.fill();
        g.beginPath();
        g.arc(ex + look * 0.5, ey + 0.3, wide ? 0.8 : 1.05, 0, TAU);
        g.fillStyle = '#120d14';
        g.fill();
        g.beginPath();
        g.arc(ex + look * 0.5 + 0.7, ey - 0.7, 0.55, 0, TAU);
        g.fillStyle = '#ffffff';
        g.fill();
        if (sp.cold) {
          g.fillStyle = rgba('#000000', 0.18);
          g.fillRect(ex - 3, ey - 3.2, 6, 1.6);
        }
      }
      // Brows
      g.strokeStyle = sp.brows || shade(sp.hair, -0.2);
      g.lineWidth = 1.3;
      g.beginPath();
      const by = ey - 5;
      let inner = 0;
      let outer = 0;
      if (mood === 'worried' || mood === 'scared') inner = -1.6;
      if (mood === 'angry' || sp.cold) inner = 1.3;
      if (mood === 'surprised') { inner = -1.4; outer = -1.4; }
      if (mood === 'happy') { outer = -0.4; inner = -0.4; }
      g.moveTo(ex - side * 2.8 * -1 + (side < 0 ? 0 : 0), by + outer);
      g.moveTo(side * 7.8 + look, by + outer);
      g.lineTo(side * 2.4 + look, by + inner);
      g.stroke();
    }

    if (sp.glasses) {
      g.strokeStyle = sp.glasses;
      g.lineWidth = 0.9;
      for (const side of [-1, 1]) { ellipse(g, side * 5 + look, ey, 3.8, 3.4); g.stroke(); }
      g.beginPath(); g.moveTo(-1.2 + look, ey); g.lineTo(1.2 + look, ey); g.stroke();
    }

    // Nose
    g.strokeStyle = shade(sp.skin, -0.3);
    g.lineWidth = 1;
    g.beginPath();
    g.arc(look * 1.2, hy + 5, 1.3, 0.2, Math.PI - 0.2);
    g.stroke();

    // Cheeks and freckles
    g.fillStyle = rgba('#ff7b7b', 0.16);
    ellipse(g, -7.5 + look, hy + 6, 2.6, 1.6); g.fill();
    ellipse(g, 7.5 + look, hy + 6, 2.6, 1.6); g.fill();
    if (sp.freckles) {
      g.fillStyle = rgba('#a5512f', 0.55);
      for (const [x, y] of [[-8, 4.5], [-6.5, 5.6], [-9, 6], [8, 4.5], [6.5, 5.6], [9, 6]]) {
        g.beginPath(); g.arc(x + look, hy + y, 0.45, 0, TAU); g.fill();
      }
    }
    if (sp.stubble) {
      g.fillStyle = rgba(shade(sp.hair, -0.2), 0.25);
      ellipse(g, look, hy + 9, 8, 3.4); g.fill();
    }

    // Mouth
    const my = hy + 8.5;
    const mx = look * 1.1;
    const talk = st.talking ? Math.max(0, Math.sin(t * 17 + seed) * 0.5 + Math.sin(t * 9.3) * 0.5) : 0;
    g.lineWidth = 1.1;
    g.strokeStyle = INK;
    if (talk > 0.15 || mood === 'surprised' || mood === 'scared') {
      const open = mood === 'surprised' || mood === 'scared' ? 1.8 : 0.6 + talk * 1.6;
      ellipse(g, mx, my + 0.3, 2.3, open);
      g.fillStyle = '#6b2a33';
      g.fill();
      g.stroke();
    } else if (mood === 'happy') {
      g.beginPath();
      g.arc(mx, my - 1.2, 3, 0.25, Math.PI - 0.25);
      g.stroke();
    } else if (mood === 'worried' || mood === 'angry' || sp.cold) {
      g.beginPath();
      g.moveTo(mx - 2.4, my + 0.6);
      g.quadraticCurveTo(mx, my - (sp.cold ? -0.4 : 0.8), mx + 2.4, my + 0.6);
      g.stroke();
    } else {
      g.beginPath();
      g.arc(mx, my - 1.6, 2.6, 0.5, Math.PI - 0.5);
      g.stroke();
    }
  }

  function beard(g, sp, hy, st) {
    if (!sp.beard) return;
    const c = sp.hair;
    const look = clamp(st.look || 0, -1, 1) * 1.1;
    if (sp.beard === 'short') {
      g.beginPath();
      g.moveTo(-11, hy + 3);
      g.bezierCurveTo(-11, hy + 14, -5, hy + 17, look, hy + 17);
      g.bezierCurveTo(5, hy + 17, 11, hy + 14, 11, hy + 3);
      g.bezierCurveTo(8, hy + 9, 4, hy + 10.5, look, hy + 10.5);
      g.bezierCurveTo(-4, hy + 10.5, -8, hy + 9, -11, hy + 3);
      fillStroke(g, c, 1.1);
    } else {
      g.beginPath();
      g.moveTo(-12, hy + 2);
      g.bezierCurveTo(-13, hy + 20, -7, hy + 34, look, hy + 40);
      g.bezierCurveTo(7, hy + 34, 13, hy + 20, 12, hy + 2);
      g.bezierCurveTo(8, hy + 9, 4, hy + 10.5, look, hy + 10.5);
      g.bezierCurveTo(-4, hy + 10.5, -8, hy + 9, -12, hy + 2);
      fillStroke(g, c, 1.1);
      g.strokeStyle = shade(c, -0.15);
      g.lineWidth = 0.7;
      g.beginPath(); g.moveTo(-3, hy + 14); g.lineTo(-2, hy + 30); g.moveTo(3, hy + 14); g.lineTo(2.5, hy + 32); g.stroke();
    }
    // Moustache
    g.beginPath();
    g.moveTo(look - 5, hy + 8.3);
    g.quadraticCurveTo(look, hy + 5.6, look + 5, hy + 8.3);
    g.quadraticCurveTo(look, hy + 7.6, look - 5, hy + 8.3);
    fillStroke(g, c, 0.8);
  }

  function hood(g, sp, hy, st, front) {
    if (!front) {
      g.beginPath();
      g.moveTo(-17, hy + 16);
      g.bezierCurveTo(-20, hy - 8, -10, hy - 22, 0, hy - 22);
      g.bezierCurveTo(10, hy - 22, 20, hy - 8, 17, hy + 16);
      g.closePath();
      fillStroke(g, sp.hood, 1.3);
      return;
    }
    // Shadowed face opening
    ellipse(g, 0, hy + 2, 10, 12.5);
    g.fillStyle = radGrad(g, 0, hy + 4, 1, 13, [0, '#000000', 1, '#0b0910']);
    g.fill();
    if (sp.glowEyes) {
      const k = 0.75 + 0.25 * Math.sin((st.t || 0) * 3);
      for (const side of [-1, 1]) {
        g.fillStyle = sp.glowEyes;
        ellipse(g, side * 3.6, hy + 1, 1.5, 1);
        g.fill();
        glow(g, side * 3.6, hy + 1, 6, sp.glowEyes, 0.8 * k);
      }
    }
    g.beginPath();
    g.moveTo(-10, hy + 14);
    g.bezierCurveTo(-13, hy - 2, -7, hy - 12, 0, hy - 12.5);
    g.bezierCurveTo(7, hy - 12, 13, hy - 2, 10, hy + 14);
    g.strokeStyle = shade(sp.hood, 0.18);
    g.lineWidth = 1.6;
    g.stroke();
  }

  function staffProp(g, kind, x, y, t) {
    if (kind === 'cane') {
      g.strokeStyle = INK;
      g.lineWidth = 3.6;
      g.lineCap = 'round';
      g.beginPath(); g.moveTo(x, y - 3); g.lineTo(x, y + 52); g.stroke();
      g.strokeStyle = '#6b4a2b';
      g.lineWidth = 2.2;
      g.stroke();
      g.beginPath(); g.arc(x - 4, y - 3, 4, 0, Math.PI, true);
      g.strokeStyle = INK; g.lineWidth = 3.6; g.stroke();
      g.strokeStyle = '#6b4a2b'; g.lineWidth = 2.2; g.stroke();
      return;
    }
    const top = y - 36;
    g.lineCap = 'round';
    g.strokeStyle = INK;
    g.lineWidth = 4.2;
    g.beginPath(); g.moveTo(x, top); g.lineTo(x, y + 54); g.stroke();
    g.strokeStyle = kind === 'gold' ? '#8a6a3a' : '#7a5636';
    g.lineWidth = 2.6;
    g.stroke();
    const col = kind === 'gold' ? '#ffd36b' : '#7fd0ff';
    g.save();
    g.translate(x, top - 4);
    g.beginPath();
    g.moveTo(0, -7); g.lineTo(4, 0); g.lineTo(0, 6); g.lineTo(-4, 0); g.closePath();
    fillStroke(g, col, 1);
    g.restore();
    glow(g, x, top - 4, 14 + Math.sin(t * 3) * 2, col, 0.7);
  }

  // Draws a person with feet at (0, 0) in a 100-unit-tall box.
  function person(g, id, st) {
    const sp = SPECS[id] || SPECS.leo;
    const t = st.t || 0;
    const pose = POSES[st.pose] || (st.walk != null ? null : POSES.stand);
    const bob = st.walk != null ? -Math.abs(Math.sin(st.walk)) * 1.6 : Math.sin(t * 2 + (st.seed || 0)) * 0.6;
    g.save();
    if (st.pose === 'lie') {
      g.rotate(-Math.PI / 2);
      g.translate(40, -8);
    }
    if (sp.silhouette) g.globalAlpha *= 0.96;

    const hy = (st.pose === 'kneel' ? -70 : -80) + bob;

    // Hair and hood behind everything
    if (sp.hood) hood(g, sp, hy, st, false);
    else hair(g, sp, 'back', hy, t);

    const sh = body(g, sp, st, bob + (st.pose === 'kneel' ? 10 : 0));

    // Neck and head
    roundRect(g, -3.5, hy + 8, 7, 7, 2);
    fillStroke(g, shade(sp.skin, -0.08), 1.1);
    if (!sp.hood) {
      for (const side of [-1, 1]) { ellipse(g, side * 13.2, hy + 2, 2.6, 3.4); fillStroke(g, sp.skin, 1.1); }
    }
    ellipse(g, 0, hy, 13.2, 13.8);
    fillStroke(g, sp.skin, 1.4);
    if (sp.hood) hood(g, sp, hy, st, true);
    else {
      face(g, sp, st, hy);
      beard(g, sp, hy, st);
      hair(g, sp, 'front', hy, t);
    }

    // Arms
    let a = pose;
    if (!a) {
      const s = Math.sin(st.walk) * 0.45;
      a = [0.1 + s, 0.25, 0.1 - s, 0.25];
    }
    if (st.wobble) a = a.map((v, i) => v + Math.sin(t * 22 + i) * 0.06);
    const sleeve = sp.outfit === 'tunic' ? shade(sp.top, -0.05) : sp.top;
    const L = limb(g, sh.l[0], sh.l[1], a[0], a[1], 15, 14, -1, sleeve, 6.4);
    const R = limb(g, sh.r[0], sh.r[1], a[2], a[3], 15, 14, 1, sleeve, 6.4);
    dot(g, L.hx, L.hy, 3.3, sp.skin);
    dot(g, R.hx, R.hy, 3.3, sp.skin);

    if (sp.staff && st.staff !== false) staffProp(g, sp.staff, R.hx, R.hy, t);
    if (st.pose === 'box') {
      roundRect(g, -7, L.hy - 6, 14, 10, 2);
      fillStroke(g, '#e6b84a', 1.1);
      g.strokeStyle = '#8a6a2a'; g.lineWidth = 0.8;
      g.beginPath(); g.moveTo(-7, L.hy - 2); g.lineTo(7, L.hy - 2); g.stroke();
      glow(g, 0, L.hy - 1, 18, '#ffd36b', 0.4);
    }
    if (st.ruby) {
      const rx = st.pose === 'cast' || st.pose === 'raise' ? (L.hx + R.hx) / 2 : R.hx;
      const ry = st.pose === 'cast' || st.pose === 'raise' ? (L.hy + R.hy) / 2 - 3 : R.hy - 3;
      drawRuby(g, rx, ry, 4.2, { t, glow: st.rubyGlow == null ? 0.6 : st.rubyGlow, fear: st.fear });
      st.rubyAt = [rx, ry];
    }
    if (st.pose === 'tied') {
      // Wrists bound with a glowing black cord
      glow(g, (L.hx + R.hx) / 2, L.hy, 12, '#7a2ad0', 0.6 + 0.2 * Math.sin(t * 5));
      g.strokeStyle = '#120818'; g.lineWidth = 3.2;
      g.beginPath(); g.moveTo(L.hx - 3, L.hy); g.lineTo(R.hx + 3, R.hy); g.stroke();
      g.strokeStyle = '#a070e0'; g.lineWidth = 1; g.stroke();
    }
    if (st.leaf) drawSilverLeaf(g, L.hx, L.hy - 2, 6, t);
    if (st.branch) {
      g.strokeStyle = INK; g.lineWidth = 3.6;
      g.beginPath(); g.moveTo(R.hx, R.hy); g.lineTo(R.hx + 12, R.hy - 26); g.stroke();
      g.strokeStyle = '#6b4a2b'; g.lineWidth = 2.2; g.stroke();
    }
    g.restore();
    return { hand: [R.hx, R.hy], head: [0, hy] };
  }

  /* ---------- Pip ---------- */

  // Pip, no bigger than a house cat: green fur, round belly, long ears, tiny wings.
  function pip(g, st) {
    const t = st.t || 0;
    const fly = !!st.fly;
    const bob = fly ? Math.sin(t * 6) * 3 : Math.sin(t * 2.4) * 0.8;
    const fur = '#86b86a';
    const belly = '#d4e6b0';
    g.save();
    g.translate(0, bob);
    // Wings
    const flap = fly ? Math.sin(t * 28) * 0.6 : Math.sin(t * 1.5) * 0.1;
    for (const side of [-1, 1]) {
      g.save();
      g.translate(side * 10, -48);
      g.rotate(side * (0.5 + flap));
      ellipse(g, side * 9, -6, 11, 6, side * 0.4);
      g.fillStyle = rgba('#e6fff0', 0.55);
      g.fill();
      g.strokeStyle = rgba(INK, 0.8);
      g.lineWidth = 1.2;
      g.stroke();
      g.restore();
    }
    // Tail
    g.save();
    g.translate(13, -18);
    g.rotate(Math.sin(t * 3) * 0.2);
    ellipse(g, 6, -4, 9, 7, -0.5);
    fillStroke(g, shade(fur, -0.08), 1.4);
    g.restore();
    // Feet
    if (!fly) {
      ellipse(g, -7, -2, 6, 3.4); fillStroke(g, shade(fur, -0.15), 1.3);
      ellipse(g, 7, -2, 6, 3.4); fillStroke(g, shade(fur, -0.15), 1.3);
    }
    // Body
    ellipse(g, 0, -24, 17, 20);
    fillStroke(g, fur, 1.6);
    ellipse(g, 0, -20, 11, 13);
    g.fillStyle = belly;
    g.fill();
    // Arms
    for (const side of [-1, 1]) {
      const wave = st.talking && side === 1 ? Math.sin(t * 10) * 0.4 : 0;
      g.save();
      g.translate(side * 14, -32);
      g.rotate(side * (0.4 + wave));
      ellipse(g, 0, 6, 3.6, 7);
      fillStroke(g, fur, 1.2);
      g.restore();
    }
    // Ears
    const twitch = Math.sin(t * 7) > 0.96 ? 0.25 : 0;
    for (const side of [-1, 1]) {
      g.save();
      g.translate(side * 9, -62);
      g.rotate(side * (0.32 + (st.ears === 'down' ? 0.9 : 0)) + (side > 0 ? twitch : 0));
      ellipse(g, 0, -16, 6.5, 18);
      fillStroke(g, fur, 1.4);
      ellipse(g, 0, -15, 3.2, 13);
      g.fillStyle = '#f2b7b0';
      g.fill();
      g.restore();
    }
    // Head
    ellipse(g, 0, -56, 16, 14);
    fillStroke(g, fur, 1.6);
    const look = (st.look || 0) * 1.6;
    const blink = ((t + 1.3) % 3.6) < 0.12;
    for (const side of [-1, 1]) {
      const ex = side * 6 + look;
      if (blink) {
        g.strokeStyle = INK; g.lineWidth = 1.3;
        g.beginPath(); g.arc(ex, -57, 3, 0.3, Math.PI - 0.3); g.stroke();
      } else {
        ellipse(g, ex, -57, 4.4, 5);
        g.fillStyle = '#fff'; g.fill();
        g.strokeStyle = INK; g.lineWidth = 1.1; g.stroke();
        g.beginPath(); g.arc(ex + look * 0.4, -56.5, 3, 0, TAU); g.fillStyle = '#e0a93a'; g.fill();
        g.beginPath(); g.arc(ex + look * 0.4, -56.5, 1.6, 0, TAU); g.fillStyle = '#1b1218'; g.fill();
        g.beginPath(); g.arc(ex + look * 0.4 + 1.1, -58, 0.9, 0, TAU); g.fillStyle = '#fff'; g.fill();
      }
    }
    ellipse(g, look, -50.5, 2, 1.4);
    g.fillStyle = '#5b3a3a';
    g.fill();
    const talk = st.talking ? Math.max(0, Math.sin(t * 18)) : 0;
    g.strokeStyle = INK;
    g.lineWidth = 1.1;
    if (talk > 0.2) {
      ellipse(g, look, -47, 2.2, 0.8 + talk * 1.6);
      g.fillStyle = '#7a2a33'; g.fill(); g.stroke();
    } else {
      g.beginPath();
      g.moveTo(look - 3.5, -47.5);
      g.quadraticCurveTo(look - 1.7, -45.5, look, -47.5);
      g.quadraticCurveTo(look + 1.7, -45.5, look + 3.5, -47.5);
      g.stroke();
    }
    g.fillStyle = rgba('#ff8b8b', 0.25);
    ellipse(g, -10 + look, -50, 2.6, 1.6); g.fill();
    ellipse(g, 10 + look, -50, 2.6, 1.6); g.fill();
    if (st.glowing) glow(g, 0, -34, 50, '#9cff7a', 0.5);
    g.restore();
  }

  /* ---------- Creatures ---------- */

  // The moon deer, corrupted: a wolf-like guardian with silver fur, curved horns
  // and black eyes cracked with purple. `heal` (0..1) brings back its green eyes.
  function moonDeer(g, st) {
    const t = st.t || 0;
    const heal = st.heal || 0;
    const crouch = st.crouch || 0;
    const run = st.run;
    const fur = mix('#5b5f70', '#d9dde6', 0.35 + heal * 0.5);
    g.save();
    g.translate(0, crouch * 6);
    // Shadows curling around it
    if (heal < 1) {
      for (let i = 0; i < 7; i++) {
        const a = t * 1.3 + i * 0.9;
        const x = Math.sin(a) * 40 + (i - 3) * 6;
        const y = -30 - Math.cos(a * 1.3) * 18;
        glow(g, x, y, 26, '#3a1450', 0.45 * (1 - heal));
      }
    }
    const legSw = run != null ? Math.sin(run) * 0.5 : 0;
    const legs = [[-24, 1], [-14, -1], [18, 1], [28, -1]];
    for (const [x, s] of legs) {
      g.save();
      g.translate(x, -30);
      g.rotate(legSw * s);
      roundRect(g, -3.5, 0, 7, 32 - crouch * 4, 3.4);
      fillStroke(g, shade(fur, -0.12), 1.4);
      ellipse(g, 0.5, 31 - crouch * 4, 4.5, 2.4);
      fillStroke(g, '#2b2a33', 1.2);
      g.restore();
    }
    // Tail
    g.save();
    g.translate(-34, -44);
    g.rotate(-0.5 + Math.sin(t * 2) * 0.15);
    ellipse(g, -10, 0, 16, 6.5, 0.2);
    fillStroke(g, fur, 1.4);
    g.restore();
    // Body
    ellipse(g, 0, -42, 38, 17);
    fillStroke(g, linGrad(g, 0, -60, 0, -26, [0, shade(fur, 0.2), 1, shade(fur, -0.15)]), 1.6);
    // Fur tufts along the back
    g.strokeStyle = shade(fur, 0.3);
    g.lineWidth = 1.2;
    for (let i = -28; i < 26; i += 7) {
      g.beginPath(); g.moveTo(i, -57); g.lineTo(i + 3, -62); g.lineTo(i + 6, -57); g.stroke();
    }
    // Dark mark on the chest, pulsing like a second heart
    if (heal < 1) {
      const p = 0.6 + 0.4 * Math.sin(t * 4.2);
      ellipse(g, 26, -38, 6, 7);
      g.fillStyle = rgba('#120018', 0.9 * (1 - heal));
      g.fill();
      glow(g, 26, -38, 22 * p, '#7a2ad0', 0.6 * (1 - heal));
    }
    // Neck and head
    g.beginPath();
    g.moveTo(22, -52);
    g.quadraticCurveTo(38, -70, 44, -66);
    g.lineTo(46, -48);
    g.quadraticCurveTo(36, -38, 24, -36);
    fillStroke(g, fur, 1.5);
    g.save();
    g.translate(48, -66);
    ellipse(g, 0, 0, 13, 10);
    fillStroke(g, fur, 1.5);
    // Snout
    g.beginPath();
    g.moveTo(8, -4); g.quadraticCurveTo(24, -2, 25, 4); g.quadraticCurveTo(16, 9, 6, 6);
    fillStroke(g, shade(fur, 0.05), 1.4);
    dot(g, 24, 2.5, 1.8, '#1b1218');
    if (st.snarl) {
      g.strokeStyle = '#fff'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(12, 6); g.lineTo(13, 9); g.moveTo(16, 6.5); g.lineTo(17, 9.2); g.stroke();
    }
    // Ear
    g.beginPath(); g.moveTo(-6, -7); g.lineTo(-2, -18); g.lineTo(3, -8); g.closePath();
    fillStroke(g, shade(fur, -0.1), 1.2);
    // Horns
    g.strokeStyle = INK; g.lineWidth = 4.2; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-2, -8); g.bezierCurveTo(-10, -24, 4, -32, 10, -26); g.stroke();
    g.strokeStyle = '#e9e1cf'; g.lineWidth = 2.6; g.stroke();
    // Eye
    const eyeCol = heal > 0.5 ? '#5bea7a' : '#050207';
    ellipse(g, 5, -2, 3.2, 2.6);
    g.fillStyle = eyeCol;
    g.fill();
    g.strokeStyle = INK; g.lineWidth = 1; g.stroke();
    if (heal > 0.5) glow(g, 5, -2, 10, '#5bea7a', 0.6);
    if (heal < 1) {
      g.strokeStyle = rgba('#9a4af0', 0.9 * (1 - heal));
      g.lineWidth = 0.9;
      g.beginPath();
      g.moveTo(5, -2); g.lineTo(-4, -6); g.lineTo(-8, -3);
      g.moveTo(5, -2); g.lineTo(10, 4); g.lineTo(16, 3);
      g.moveTo(5, -2); g.lineTo(2, 6);
      g.stroke();
      glow(g, 5, -2, 9, '#9a4af0', 0.5 * (1 - heal));
    }
    g.restore();
    g.restore();
  }

  // Rock crawler: long, thin, hooked limbs, pale lamp eyes. `look` (0..1) brightens the eyes.
  function crawler(g, st) {
    const t = st.t || 0;
    const look = st.look || 0;
    g.save();
    const body = '#4a4752';
    g.strokeStyle = INK;
    g.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      for (const side of [-1, 1]) {
        const x = -22 + i * 13;
        const k = Math.sin(t * 5 + i) * 2;
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x + side * 3 - 4, side * 11 + k);
        g.lineTo(x + side * 6 - 9, side * 7 + k);
        g.lineWidth = 3.4;
        g.strokeStyle = INK;
        g.stroke();
        g.lineWidth = 1.8;
        g.strokeStyle = shade(body, 0.1);
        g.stroke();
      }
    }
    g.beginPath();
    g.moveTo(-30, 0);
    for (let i = 0; i <= 10; i++) g.lineTo(-30 + i * 6, Math.sin(i * 1.4 + t * 2) * 1.5);
    g.lineWidth = 8.5;
    g.strokeStyle = INK;
    g.stroke();
    g.lineWidth = 6;
    g.strokeStyle = body;
    g.stroke();
    ellipse(g, 32, -1, 8, 6);
    fillStroke(g, shade(body, 0.08), 1.4);
    const eye = mix('#a9b4a0', '#f4ffd8', look);
    for (const dy of [-2.4, 2]) {
      g.beginPath(); g.arc(35, dy - 1, 1.8, 0, TAU); g.fillStyle = eye; g.fill();
      glow(g, 35, dy - 1, 6 + look * 10, '#e8ffb0', 0.35 + look * 0.65);
    }
    g.restore();
  }

  // A sky fox: small, pale blue, eyes like lanterns.
  function skyFox(g, st) {
    const t = st.t || 0;
    const c = '#9fd4f5';
    g.save();
    const run = st.run != null ? Math.sin(st.run) * 0.5 : 0;
    for (const [x, s] of [[-8, 1], [-4, -1], [7, 1], [11, -1]]) {
      g.save(); g.translate(x, -9); g.rotate(run * s);
      roundRect(g, -1.6, 0, 3.2, 10, 1.5); fillStroke(g, shade(c, -0.15), 1); g.restore();
    }
    g.save(); g.translate(-13, -15); g.rotate(-0.6 + Math.sin(t * 4) * 0.2);
    ellipse(g, -6, 0, 9, 4, 0.2); fillStroke(g, c, 1.1);
    ellipse(g, -12, -1, 3, 2.4); g.fillStyle = '#fff'; g.fill();
    g.restore();
    ellipse(g, 0, -14, 14, 7); fillStroke(g, c, 1.2);
    g.save(); g.translate(14, -20);
    ellipse(g, 0, 0, 7, 6); fillStroke(g, c, 1.2);
    g.beginPath(); g.moveTo(-3, -4); g.lineTo(-1, -12); g.lineTo(2, -4); fillStroke(g, c, 1);
    g.beginPath(); g.moveTo(1, -4); g.lineTo(4, -11); g.lineTo(5, -3); fillStroke(g, c, 1);
    g.beginPath(); g.moveTo(5, -1); g.lineTo(12, 1); g.lineTo(5, 3); fillStroke(g, '#e9f6ff', 1);
    g.beginPath(); g.arc(2.5, -1, 1.3, 0, TAU); g.fillStyle = '#e8fbff'; g.fill();
    glow(g, 2.5, -1, 7, '#bff3ff', 0.9);
    g.restore();
    g.restore();
  }

  // Small wonders for the valley.
  function butterfly(g, t) {
    const f = Math.abs(Math.sin(t * 14));
    for (const side of [-1, 1]) {
      ellipse(g, side * 4 * f, -2, 4 * f + 0.5, 5, side * 0.3);
      g.fillStyle = '#ffd34d';
      g.fill();
    }
    glow(g, 0, -2, 12, '#ffd34d', 0.5);
  }
  function flyingFish(g, t) {
    ellipse(g, 0, 0, 8, 3.4, -0.3);
    g.fillStyle = '#cfe6ff'; g.fill();
    g.beginPath(); g.moveTo(-7, 2); g.lineTo(-12, -1); g.lineTo(-11, 5); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(0, -2); g.lineTo(-3, -8 - Math.sin(t * 20) * 2); g.lineTo(3, -3); g.closePath();
    g.fillStyle = rgba('#ffffff', 0.8); g.fill();
    glow(g, 0, 0, 14, '#bfe0ff', 0.4);
  }
  function lantern(g, t, hue) {
    const c = hue || '#ffe9a6';
    ellipse(g, 0, 0, 6, 7 + Math.sin(t * 3) * 0.6);
    g.fillStyle = rgba(c, 0.55); g.fill();
    g.strokeStyle = rgba('#ffffff', 0.6); g.lineWidth = 0.8; g.stroke();
    glow(g, 0, 0, 18, c, 0.7);
  }
  // A peaceful winged deer: deer body, feathered wings.
  // A four-legged animal: torso, neck, long head, legs and tail. Facing right.
  function quad(g, t, o) {
    const legH = o.legH;
    const bw = o.len;
    const bh = o.bodyH;
    const by = -legH - bh * 0.45;
    const sw = Math.sin(t * 1.5) * 0.04;
    const leg = (x, ph) => {
      g.save(); g.translate(x, -legH - 2); g.rotate(Math.sin(t * 1.2 + ph) * 0.03);
      g.beginPath(); g.moveTo(-2.6, 0); g.lineTo(2.6, 0); g.lineTo(1.6, legH - 2); g.lineTo(-1.6, legH - 2); g.closePath();
      fillStroke(g, shade(o.c, -0.18), 1);
      roundRect(g, -2, legH - 4, 4, 4, 1); g.fillStyle = o.hoof || '#3a2a20'; g.fill();
      g.restore();
    };
    leg(-bw * 0.36, 0); leg(bw * 0.3, 1);
    // Tail
    g.strokeStyle = o.tail || shade(o.c, -0.3); g.lineWidth = o.tailW || 3; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-bw * 0.48, by - bh * 0.2); g.quadraticCurveTo(-bw * 0.62, by + bh * 0.2, -bw * 0.58, by + bh * 0.7 + Math.sin(t * 2) * 1.5); g.stroke();
    ellipse(g, 0, by, bw * 0.52, bh * 0.5); fillStroke(g, o.c, 1.2);
    ellipse(g, 0, by + bh * 0.2, bw * 0.4, bh * 0.22); g.fillStyle = rgba(o.belly || '#ffffff', 0.35); g.fill();
    leg(-bw * 0.24, 2); leg(bw * 0.4, 3);
    if (o.wings) {
      const f = Math.sin(t * 6) * 0.45;
      g.save(); g.translate(-bw * 0.05, by - bh * 0.4); g.rotate(-0.7 + f);
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-bw * 0.3, -bh * 1.6, -bw * 0.75, -bh * 1.2); g.quadraticCurveTo(-bw * 0.5, -bh * 0.7, -bw * 0.55, -bh * 0.3); g.quadraticCurveTo(-bw * 0.3, -bh * 0.1, 0, 0);
      g.fillStyle = rgba('#fffaf0', 0.9); g.fill(); g.strokeStyle = INK; g.lineWidth = 1; g.stroke();
      g.strokeStyle = rgba('#c9b8a0', 0.8); g.lineWidth = 0.8;
      for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(-bw * 0.06 * i, -bh * 0.1 * i); g.lineTo(-bw * 0.2 * i, -bh * 0.4 * i); g.stroke(); }
      g.restore();
    }
    // Neck and head
    g.save(); g.translate(bw * 0.38, by - bh * 0.2); g.rotate(sw);
    g.beginPath(); g.moveTo(-bw * 0.1, bh * 0.35); g.lineTo(bw * 0.08, bh * 0.3); g.lineTo(bw * 0.2, -o.neck); g.lineTo(bw * 0.02, -o.neck + 2); g.closePath();
    fillStroke(g, o.c, 1.2);
    if (o.mane) { g.strokeStyle = o.mane; g.lineWidth = 3; g.beginPath(); g.moveTo(-bw * 0.04, bh * 0.1); g.lineTo(bw * 0.06, -o.neck + 2); g.stroke(); }
    g.save(); g.translate(bw * 0.13, -o.neck); g.rotate(0.55);
    ellipse(g, o.head * 0.55, 0, o.head * 0.75, o.head * 0.36); fillStroke(g, o.c, 1.2);
    ellipse(g, o.head * 1.15, 0.5, o.head * 0.22, o.head * 0.26); g.fillStyle = shade(o.c, -0.25); g.fill();
    g.restore();
    g.beginPath(); g.arc(bw * 0.2, -o.neck + 1, 1.3, 0, TAU); g.fillStyle = INK; g.fill();
    ellipse(g, bw * 0.06, -o.neck - 3, 1.8, 4, -0.4); fillStroke(g, o.c, 1);
    if (o.antlers) {
      g.strokeStyle = o.antlers; g.lineWidth = 2; g.lineCap = 'round';
      const ax = bw * 0.1;
      const ay = -o.neck - 3;
      g.beginPath();
      g.moveTo(ax, ay); g.lineTo(ax - 4, ay - 12); g.lineTo(ax - 10, ay - 18);
      g.moveTo(ax - 4, ay - 12); g.lineTo(ax + 2, ay - 18);
      g.moveTo(ax - 6, ay - 15); g.lineTo(ax - 12, ay - 12);
      g.moveTo(ax + 3, ay); g.lineTo(ax + 6, ay - 11); g.lineTo(ax + 4, ay - 19);
      g.moveTo(ax + 6, ay - 11); g.lineTo(ax + 12, ay - 15);
      g.stroke();
    }
    g.restore();
  }
  function wingedDeer(g, t) {
    quad(g, t, { c: '#c8a07a', belly: '#fff4e0', len: 30, bodyH: 11, legH: 18, neck: 12, head: 8, wings: true, antlers: '#8a6a4a', tail: '#fff4e0', tailW: 2.4 });
  }
  function horseStag(g, t) {
    quad(g, t, { c: '#8a6a4f', belly: '#e8d6b8', len: 46, bodyH: 17, legH: 26, neck: 17, head: 12, mane: '#4a3424', antlers: '#efe6d0', tail: '#4a3424', tailW: 4 });
  }
  function rabbit(g, t) {
    ellipse(g, 0, -4, 6, 4.5); fillStroke(g, '#e8dcc8', 1);
    ellipse(g, 5, -7, 3.2, 3); fillStroke(g, '#e8dcc8', 1);
    g.save(); g.translate(5, -9); g.rotate(-0.2 + Math.sin(t * 5) * 0.1);
    ellipse(g, 0, -5, 1.4, 4.5); fillStroke(g, '#e8dcc8', 0.9); g.restore();
  }
  function sprite(g, t) {
    ellipse(g, 0, 0, 4, 4); g.fillStyle = '#ffeec2'; g.fill();
    const f = Math.abs(Math.sin(t * 30));
    for (const s of [-1, 1]) { ellipse(g, s * 5, -2, 4, 2 * f + 0.4); g.fillStyle = rgba('#ffffff', 0.7); g.fill(); }
    glow(g, 0, 0, 10, '#ffe7a8', 0.7);
  }

  /* ---------- The Ruby ---------- */

  // An oval ruby about the size of a plum, a flame trapped beneath crystal.
  // o.glow 0..1 brightens it, o.fear makes it flicker and pale.
  function drawRuby(g, x, y, r, o) {
    o = o || {};
    const t = o.t || 0;
    const fear = o.fear || 0;
    const flick = fear > 0 ? (Math.sin(t * 31) * 0.5 + Math.sin(t * 17.3) * 0.5) * fear : 0;
    const gl = clamp((o.glow == null ? 0.5 : o.glow) + flick * 0.35, 0, 1.4);
    const pulse = 0.85 + 0.15 * Math.sin(t * 2.4);
    const halo = o.halo == null ? 1 : o.halo;
    if (halo) {
      glow(g, x, y, r * (3.6 + gl * 4) * pulse, fear > 0.5 ? '#ff8a5a' : '#ff2a3a', (0.25 + gl * 0.55) * halo);
    }
    g.save();
    g.translate(x, y);
    const pts = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + Math.PI / 8;
      pts.push([Math.cos(a) * r * 0.86, Math.sin(a) * r]);
    }
    g.beginPath();
    pts.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)));
    g.closePath();
    g.fillStyle = radGrad(g, -r * 0.2, -r * 0.3, r * 0.1, r * 1.2, [0, mix('#ff6b6b', '#ffd0c0', gl * 0.4), 0.45, '#d4142c', 1, '#5a0612']);
    g.fill();
    g.lineWidth = Math.max(0.6, r * 0.09);
    g.strokeStyle = '#3a020a';
    g.stroke();
    // Facets
    g.strokeStyle = rgba('#ffb3b3', 0.45);
    g.lineWidth = Math.max(0.4, r * 0.05);
    const tx = r * 0.42;
    const ty = r * 0.5;
    g.beginPath();
    g.moveTo(-tx, -ty * 0.2); g.lineTo(-tx * 0.4, -ty); g.lineTo(tx * 0.4, -ty); g.lineTo(tx, -ty * 0.2);
    g.lineTo(tx * 0.4, ty * 0.7); g.lineTo(-tx * 0.4, ty * 0.7); g.closePath();
    pts.forEach(([px, py], i) => {
      const k = [[-tx * 0.4, -ty], [tx * 0.4, -ty], [tx, -ty * 0.2], [tx, -ty * 0.2], [tx * 0.4, ty * 0.7], [-tx * 0.4, ty * 0.7], [-tx, -ty * 0.2], [-tx, -ty * 0.2]][i];
      g.moveTo(px, py); g.lineTo(k[0], k[1]);
    });
    g.stroke();
    // The trapped flame
    const fx = Math.sin(t * 1.7) * r * 0.2;
    const fy = Math.cos(t * 2.3) * r * 0.15;
    glow(g, fx, fy, r * (0.9 + gl * 0.8), '#ffcc66', 0.35 + gl * 0.5);
    g.fillStyle = rgba('#ffffff', 0.75);
    ellipse(g, -r * 0.35, -r * 0.45, r * 0.18, r * 0.1, -0.6);
    g.fill();
    g.restore();
  }

  /* ---------- Symbols ---------- */

  // The six artefacts and the guardians' runes, drawn as carved line marks.
  function drawSymbol(g, key, x, y, r, color, lw) {
    g.save();
    g.translate(x, y);
    g.strokeStyle = color || '#e8d6a8';
    g.fillStyle = color || '#e8d6a8';
    g.lineWidth = lw || Math.max(1.2, r * 0.09);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    const s = r;
    g.beginPath();
    switch (key) {
      case 'ruby':
        // A circle surrounded by curved lines, a narrow shape through its centre.
        g.arc(0, 0, s * 0.48, 0, TAU);
        g.moveTo(-s * 0.72, -s * 0.5); g.quadraticCurveTo(-s * 0.98, 0, -s * 0.72, s * 0.5);
        g.moveTo(s * 0.72, -s * 0.5); g.quadraticCurveTo(s * 0.98, 0, s * 0.72, s * 0.5);
        g.moveTo(-s * 0.5, -s * 0.78); g.quadraticCurveTo(0, -s * 1.0, s * 0.5, -s * 0.78);
        g.moveTo(-s * 0.5, s * 0.78); g.quadraticCurveTo(0, s * 1.0, s * 0.5, s * 0.78);
        g.moveTo(0, -s * 0.85); g.quadraticCurveTo(s * 0.16, 0, 0, s * 0.85); g.quadraticCurveTo(-s * 0.16, 0, 0, -s * 0.85);
        break;
      case 'ring':
        g.arc(0, s * 0.12, s * 0.55, 0, TAU);
        g.moveTo(-s * 0.18, -s * 0.42); g.lineTo(0, -s * 0.72); g.lineTo(s * 0.18, -s * 0.42);
        g.moveTo(-s * 0.3, -s * 0.38); g.lineTo(s * 0.3, -s * 0.38);
        break;
      case 'watch':
        g.arc(0, s * 0.08, s * 0.62, 0, TAU);
        g.moveTo(0, s * 0.08); g.lineTo(0, -s * 0.32);
        g.moveTo(0, s * 0.08); g.lineTo(s * 0.26, s * 0.2);
        g.moveTo(-s * 0.1, -s * 0.66); g.lineTo(-s * 0.1, -s * 0.84); g.lineTo(s * 0.1, -s * 0.84); g.lineTo(s * 0.1, -s * 0.66);
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU;
          g.moveTo(Math.cos(a) * s * 0.5, s * 0.08 + Math.sin(a) * s * 0.5);
          g.lineTo(Math.cos(a) * s * 0.58, s * 0.08 + Math.sin(a) * s * 0.58);
        }
        break;
      case 'sword':
        g.moveTo(0, -s * 0.9); g.lineTo(s * 0.12, -s * 0.7); g.lineTo(s * 0.12, s * 0.3); g.lineTo(-s * 0.12, s * 0.3); g.lineTo(-s * 0.12, -s * 0.7); g.closePath();
        g.moveTo(-s * 0.45, s * 0.32); g.lineTo(s * 0.45, s * 0.32);
        g.moveTo(0, s * 0.32); g.lineTo(0, s * 0.75);
        g.moveTo(s * 0.1, s * 0.82); g.arc(0, s * 0.82, s * 0.1, 0, TAU);
        break;
      case 'crown':
        g.moveTo(-s * 0.62, s * 0.45); g.lineTo(-s * 0.62, -s * 0.3); g.lineTo(-s * 0.3, s * 0.05); g.lineTo(0, -s * 0.58);
        g.lineTo(s * 0.3, s * 0.05); g.lineTo(s * 0.62, -s * 0.3); g.lineTo(s * 0.62, s * 0.45); g.closePath();
        g.moveTo(-s * 0.62, s * 0.25); g.lineTo(s * 0.62, s * 0.25);
        break;
      case 'leafcurl':
        // The sixth mark: a curled leaf no one can name.
        g.moveTo(0, s * 0.75);
        g.bezierCurveTo(-s * 0.7, s * 0.3, -s * 0.6, -s * 0.6, 0, -s * 0.75);
        g.bezierCurveTo(s * 0.6, -s * 0.6, s * 0.55, s * 0.05, s * 0.1, s * 0.12);
        g.bezierCurveTo(-s * 0.2, s * 0.15, -s * 0.15, -s * 0.25, s * 0.1, -s * 0.22);
        g.moveTo(0, s * 0.75); g.lineTo(0, s * 0.95);
        break;
      case 'protection':
        g.arc(0, 0, s * 0.62, 0, TAU);
        g.moveTo(-s * 0.32, -s * 0.2); g.quadraticCurveTo(0, -s * 0.38, s * 0.32, -s * 0.2);
        g.quadraticCurveTo(s * 0.3, s * 0.25, 0, s * 0.4); g.quadraticCurveTo(-s * 0.3, s * 0.25, -s * 0.32, -s * 0.2);
        break;
      case 'passage':
        g.moveTo(-s * 0.5, s * 0.7); g.lineTo(-s * 0.5, -s * 0.1); g.arc(0, -s * 0.1, s * 0.5, Math.PI, 0); g.lineTo(s * 0.5, s * 0.7);
        g.moveTo(0, s * 0.45); g.lineTo(0, -s * 0.3); g.moveTo(-s * 0.18, -s * 0.12); g.lineTo(0, -s * 0.32); g.lineTo(s * 0.18, -s * 0.12);
        break;
      case 'return':
        g.moveTo(-s * 0.5, s * 0.7); g.lineTo(-s * 0.5, -s * 0.1); g.arc(0, -s * 0.1, s * 0.5, Math.PI, 0); g.lineTo(s * 0.5, s * 0.7);
        g.moveTo(s * 0.2, s * 0.45); g.quadraticCurveTo(s * 0.25, -s * 0.2, -s * 0.2, -s * 0.15); g.moveTo(-s * 0.05, -s * 0.32); g.lineTo(-s * 0.22, -s * 0.15); g.lineTo(-s * 0.05, s * 0.02);
        break;
      case 'hidden':
        g.moveTo(-s * 0.5, s * 0.7); g.lineTo(-s * 0.5, -s * 0.1); g.arc(0, -s * 0.1, s * 0.5, Math.PI, 0); g.lineTo(s * 0.5, s * 0.7);
        for (let i = 0; i < 4; i++) { g.moveTo(0, s * (0.55 - i * 0.25)); g.lineTo(0, s * (0.45 - i * 0.25)); }
        break;
      case 'restraint':
        g.arc(0, 0, s * 0.45, 0, TAU);
        g.moveTo(-s * 0.8, -s * 0.2); g.lineTo(s * 0.8, -s * 0.2);
        g.moveTo(-s * 0.8, s * 0.2); g.lineTo(s * 0.8, s * 0.2);
        break;
      case 'release':
        g.arc(0, 0, s * 0.42, 0.6, TAU - 0.6);
        for (let i = 0; i < 5; i++) {
          const a = -0.9 + i * 0.45;
          g.moveTo(Math.cos(a) * s * 0.55, Math.sin(a) * s * 0.55);
          g.lineTo(Math.cos(a) * s * 0.85, Math.sin(a) * s * 0.85);
        }
        break;
      case 'leaf':
        g.moveTo(0, s * 0.7); g.bezierCurveTo(-s * 0.55, s * 0.2, -s * 0.4, -s * 0.5, 0, -s * 0.75);
        g.bezierCurveTo(s * 0.4, -s * 0.5, s * 0.55, s * 0.2, 0, s * 0.7);
        g.moveTo(0, s * 0.7); g.lineTo(0, -s * 0.5);
        g.moveTo(-s * 0.6, s * 0.5); g.lineTo(s * 0.6, -s * 0.5);
        break;
      case 'eye':
        g.moveTo(-s * 0.7, 0); g.quadraticCurveTo(0, -s * 0.6, s * 0.7, 0); g.quadraticCurveTo(0, s * 0.6, -s * 0.7, 0);
        g.moveTo(s * 0.2, 0); g.arc(0, 0, s * 0.2, 0, TAU);
        break;
      default:
        g.arc(0, 0, s * 0.5, 0, TAU);
    }
    g.stroke();
    g.restore();
  }

  const ARTEFACTS = ['ruby', 'ring', 'watch', 'sword', 'crown', 'leafcurl'];

  /* ---------- Props ---------- */

  function drawSilverLeaf(g, x, y, r, t) {
    g.save();
    g.translate(x, y);
    g.rotate(-0.4);
    glow(g, 0, 0, r * 3, '#dfe8ff', 0.5 + 0.2 * Math.sin((t || 0) * 3));
    g.beginPath();
    g.moveTo(0, r);
    g.bezierCurveTo(-r * 0.8, r * 0.3, -r * 0.6, -r * 0.6, 0, -r);
    g.bezierCurveTo(r * 0.6, -r * 0.6, r * 0.8, r * 0.3, 0, r);
    g.fillStyle = linGrad(g, -r, -r, r, r, [0, '#ffffff', 0.5, '#c9d3e6', 1, '#8a96ad']);
    g.fill();
    g.strokeStyle = '#5a647a';
    g.lineWidth = Math.max(0.5, r * 0.08);
    g.stroke();
    g.beginPath();
    g.moveTo(0, r); g.lineTo(0, -r * 0.7);
    for (let i = 0; i < 3; i++) { g.moveTo(0, r * (0.4 - i * 0.35)); g.lineTo(-r * 0.35, r * (0.1 - i * 0.35)); g.moveTo(0, r * (0.4 - i * 0.35)); g.lineTo(r * 0.35, r * (0.1 - i * 0.35)); }
    g.stroke();
    g.restore();
  }

  function drawPencil(g, x, y, len, rot) {
    g.save();
    g.translate(x, y);
    g.rotate(rot || 0);
    roundRect(g, -len / 2, -2.2, len * 0.82, 4.4, 1);
    fillStroke(g, '#f2c230', 1);
    g.beginPath();
    g.moveTo(len * 0.32, -2.2); g.lineTo(len / 2, 0); g.lineTo(len * 0.32, 2.2); g.closePath();
    fillStroke(g, '#f0d2a0', 1);
    g.beginPath(); g.moveTo(len * 0.45, -0.6); g.lineTo(len / 2, 0); g.lineTo(len * 0.45, 0.6); g.fillStyle = '#333'; g.fill();
    roundRect(g, -len / 2 - 3, -2.2, 4, 4.4, 1);
    fillStroke(g, '#e88a9a', 1);
    g.restore();
  }

  function drawBook(g, x, y, w, h, color, opts) {
    roundRect(g, x, y, w, h, Math.min(w, h) * 0.12);
    fillStroke(g, color, 1.2);
    g.strokeStyle = rgba('#000000', 0.25);
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(x + w * 0.12, y + 2); g.lineTo(x + w * 0.12, y + h - 2); g.stroke();
    if (opts && opts.mark) drawSymbol(g, 'ruby', x + w * 0.56, y + h / 2, Math.min(w, h) * 0.28, '#d9b45a', 1.3);
  }

  function drawToken(g, x, y, r, t, glowCol) {
    g.save();
    g.translate(x, y);
    g.rotate(Math.sin((t || 0) * 2) * 0.1);
    roundRect(g, -r, -r * 0.7, r * 2, r * 1.4, r * 0.25);
    fillStroke(g, '#121018', 1.2);
    drawSymbol(g, 'eye', 0, 0, r * 0.6, glowCol || '#ff4a4a', 1.2);
    glow(g, 0, 0, r * 3, glowCol || '#ff4a4a', 0.5);
    g.restore();
  }

  MR.art = {
    INK, SPECS, POSES, person, pip, moonDeer, crawler, skyFox, butterfly, flyingFish, lantern, wingedDeer, horseStag, rabbit, sprite,
    drawRuby, drawSymbol, ARTEFACTS, drawSilverLeaf, drawPencil, drawBook, drawToken, fillStroke, dot,
  };
  void lerp;
})(window.MR = window.MR || {});
