/* Shardstorm — art. Every sprite is drawn once into an offscreen canvas at
   the screen's real resolution (glow included), so a frame is just cheap
   drawImage calls. Also makes the UI icons for weapons, passives and heroes. */
(function (SS) {
  'use strict';

  const U = SS.U, TAU = U.TAU;
  const rgba = U.rgba;

  const A = (SS.art = {
    res: 0,
    enemy: {},
    enemyFlash: {},
    boss: {},
    bossFlash: {},
    hero: {},
    gem: [],
    shot: {},
    decor: [],
  });

  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w));
    c.height = Math.max(1, Math.ceil(h));
    return c;
  }

  // A sprite w x h world units big, drawn around its centre.
  function sprite(w, h, draw) {
    const res = A.res;
    const c = canvas(w * res, h * res);
    const g = c.getContext('2d');
    g.scale(res, res);
    g.translate(w / 2, h / 2);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    draw(g);
    return { c, w, h };
  }

  function glow(g, color, blur) {
    g.shadowColor = color;
    g.shadowBlur = blur * A.res;
  }

  function noGlow(g) {
    g.shadowBlur = 0;
    g.shadowColor = 'transparent';
  }

  function poly(g, n, r, rot) {
    g.beginPath();
    for (let i = 0; i < n; i++) {
      const a = rot + (i / n) * TAU;
      if (i === 0) g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.closePath();
  }

  function star(g, n, r1, r2, rot) {
    g.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = rot + (i / (n * 2)) * TAU;
      const r = i % 2 ? r2 : r1;
      if (i === 0) g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.closePath();
  }

  /* Enemy outlines, centred on 0,0 and facing +x. */
  const SHAPES = {
    tri(g, r) {
      g.beginPath();
      g.moveTo(r * 1.1, 0);
      g.lineTo(-r * 0.8, r * 0.9);
      g.lineTo(-r * 0.4, 0);
      g.lineTo(-r * 0.8, -r * 0.9);
      g.closePath();
    },
    diamond(g, r) {
      g.beginPath();
      g.moveTo(r * 1.1, 0);
      g.lineTo(0, r * 0.8);
      g.lineTo(-r, 0);
      g.lineTo(0, -r * 0.8);
      g.closePath();
    },
    hex(g, r) {
      poly(g, 6, r, 0);
    },
    arrow(g, r) {
      g.beginPath();
      g.moveTo(r * 1.3, 0);
      g.lineTo(-r * 0.9, r * 0.75);
      g.lineTo(-r * 0.5, r * 0.2);
      g.lineTo(-r * 1.1, 0);
      g.lineTo(-r * 0.5, -r * 0.2);
      g.lineTo(-r * 0.9, -r * 0.75);
      g.closePath();
    },
    eye(g, r) {
      g.beginPath();
      g.arc(0, 0, r, 0, TAU);
    },
    square(g, r) {
      const s = r * 0.85;
      g.beginPath();
      g.moveTo(-s, -s * 0.7);
      g.lineTo(-s * 0.7, -s);
      g.lineTo(s * 0.7, -s);
      g.lineTo(s, -s * 0.7);
      g.lineTo(s, s * 0.7);
      g.lineTo(s * 0.7, s);
      g.lineTo(-s * 0.7, s);
      g.lineTo(-s, s * 0.7);
      g.closePath();
    },
    spike(g, r) {
      star(g, 8, r, r * 0.62, 0);
    },
    ghost(g, r) {
      g.beginPath();
      g.arc(r * 0.25, 0, r * 0.8, -Math.PI / 2, Math.PI / 2);
      g.quadraticCurveTo(-r * 0.6, r * 0.7, -r * 1.2, r * 0.35);
      g.quadraticCurveTo(-r * 0.7, 0, -r * 1.2, -r * 0.35);
      g.quadraticCurveTo(-r * 0.6, -r * 0.7, r * 0.25, -r * 0.8);
      g.closePath();
    },
  };

  // Inner details that make each enemy read at a glance.
  const DETAILS = {
    tri(g, r, c) {
      g.beginPath();
      g.arc(r * 0.15, 0, r * 0.22, 0, TAU);
      g.fillStyle = c;
      g.fill();
    },
    diamond(g, r, c) {
      g.beginPath();
      g.moveTo(r * 0.5, 0);
      g.lineTo(0, r * 0.35);
      g.lineTo(-r * 0.45, 0);
      g.lineTo(0, -r * 0.35);
      g.closePath();
      g.fillStyle = c;
      g.fill();
    },
    hex(g, r, c) {
      poly(g, 6, r * 0.55, Math.PI / 6);
      g.lineWidth = 2;
      g.strokeStyle = c;
      g.stroke();
      g.beginPath();
      g.arc(0, 0, r * 0.22, 0, TAU);
      g.fillStyle = c;
      g.fill();
    },
    arrow(g, r, c) {
      g.beginPath();
      g.moveTo(r * 0.8, 0);
      g.lineTo(-r * 0.1, r * 0.28);
      g.lineTo(-r * 0.1, -r * 0.28);
      g.closePath();
      g.fillStyle = c;
      g.fill();
    },
    eye(g, r, c) {
      g.beginPath();
      g.arc(0, 0, r * 0.6, 0, TAU);
      g.lineWidth = 1.6;
      g.strokeStyle = c;
      g.stroke();
      g.beginPath();
      g.arc(0, 0, r * 0.28, 0, TAU);
      g.fillStyle = '#ffffff';
      g.fill();
    },
    square(g, r, c) {
      const s = r * 0.85;
      g.beginPath();
      g.moveTo(-s, 0);
      g.lineTo(s, 0);
      g.moveTo(0, -s);
      g.lineTo(0, s);
      g.lineWidth = 1.6;
      g.strokeStyle = c;
      g.stroke();
      g.fillStyle = c;
      for (let i = 0; i < 4; i++) {
        const a = Math.PI / 4 + (i * Math.PI) / 2;
        g.beginPath();
        g.arc(Math.cos(a) * s * 0.55, Math.sin(a) * s * 0.55, r * 0.14, 0, TAU);
        g.fill();
      }
    },
    spike(g, r, c) {
      g.beginPath();
      g.arc(0, 0, r * 0.36, 0, TAU);
      g.fillStyle = '#ffffff';
      g.fill();
      g.beginPath();
      g.arc(0, 0, r * 0.36, 0, TAU);
      g.lineWidth = 2;
      g.strokeStyle = c;
      g.stroke();
    },
    ghost(g, r, c) {
      g.fillStyle = c;
      g.beginPath();
      g.arc(r * 0.45, -r * 0.28, r * 0.15, 0, TAU);
      g.arc(r * 0.45, r * 0.28, r * 0.15, 0, TAU);
      g.fill();
    },
  };

  function enemySprite(def, flash) {
    const r = def.r, pad = 12;
    const s = (r * 1.35 + pad) * 2;
    return sprite(s, s, (g) => {
      const col = flash ? '#ffffff' : def.color;
      glow(g, col, 9);
      SHAPES[def.shape](g, r);
      g.fillStyle = flash ? '#ffffff' : rgba(def.color, 0.2);
      g.fill();
      g.lineWidth = 2.6;
      g.strokeStyle = col;
      g.stroke();
      noGlow(g);
      if (!flash) {
        g.lineWidth = 0.9;
        g.strokeStyle = 'rgba(255,255,255,0.75)';
        g.stroke();
        DETAILS[def.shape](g, r, col);
      }
    });
  }

  /* Bosses: a big body; spinning parts are drawn live by the game. */
  const BOSS_BODY = {
    warden(g, r, c, flash) {
      poly(g, 6, r, 0);
      g.fillStyle = flash ? '#fff' : rgba(c, 0.18);
      g.fill();
      g.lineWidth = 4;
      g.strokeStyle = flash ? '#fff' : c;
      g.stroke();
      if (flash) return;
      poly(g, 6, r * 0.72, Math.PI / 6);
      g.lineWidth = 2;
      g.stroke();
      g.beginPath();
      g.arc(0, 0, r * 0.32, 0, TAU);
      g.fillStyle = c;
      g.fill();
      g.beginPath();
      g.arc(0, 0, r * 0.14, 0, TAU);
      g.fillStyle = '#fff';
      g.fill();
    },
    hydra(g, r, c, flash) {
      g.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * TAU - Math.PI / 2;
        g.moveTo(Math.cos(a) * r * 0.45 + r * 0.55, Math.sin(a) * r * 0.45);
        g.arc(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, r * 0.55, 0, TAU);
      }
      g.fillStyle = flash ? '#fff' : rgba(c, 0.18);
      g.fill();
      g.lineWidth = 3.5;
      g.strokeStyle = flash ? '#fff' : c;
      g.stroke();
      if (flash) return;
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * TAU - Math.PI / 2;
        g.beginPath();
        g.arc(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.16, 0, TAU);
        g.fillStyle = '#fff';
        g.fill();
      }
      g.beginPath();
      g.arc(0, 0, r * 0.25, 0, TAU);
      g.fillStyle = c;
      g.fill();
    },
    eclipse(g, r, c, flash) {
      star(g, 12, r, r * 0.82, 0);
      g.fillStyle = flash ? '#fff' : rgba(c, 0.25);
      g.fill();
      g.lineWidth = 3;
      g.strokeStyle = flash ? '#fff' : c;
      g.stroke();
      if (flash) return;
      g.beginPath();
      g.arc(0, 0, r * 0.68, 0, TAU);
      g.fillStyle = '#050008';
      g.fill();
      g.lineWidth = 3;
      g.strokeStyle = '#ffd0da';
      g.stroke();
      g.beginPath();
      g.arc(r * 0.18, 0, r * 0.5, 0, TAU);
      g.fillStyle = rgba(c, 0.35);
      g.fill();
    },
  };

  function bossSprite(def, flash) {
    const r = def.r;
    const s = (r + 26) * 2;
    return sprite(s, s, (g) => {
      glow(g, flash ? '#fff' : def.color, 18);
      BOSS_BODY[def.shape](g, r, def.color, flash);
      noGlow(g);
    });
  }

  /* Heroes: a bright core and a hull pointing +x. */
  const HERO_HULL = {
    kai(g, r) {
      g.beginPath();
      g.moveTo(r * 1.5, 0);
      g.lineTo(-r * 0.9, r * 1.0);
      g.lineTo(-r * 0.45, 0);
      g.lineTo(-r * 0.9, -r * 1.0);
      g.closePath();
    },
    lyra(g, r) {
      star(g, 5, r * 1.35, r * 0.6, 0);
    },
    juno(g, r) {
      g.beginPath();
      g.moveTo(r * 1.5, 0);
      g.lineTo(0, r * 0.95);
      g.lineTo(-r * 1.0, 0);
      g.lineTo(0, -r * 0.95);
      g.closePath();
    },
    orin(g, r) {
      poly(g, 6, r * 1.25, 0);
    },
    vesper(g, r) {
      g.beginPath();
      g.moveTo(r * 1.45, 0);
      g.lineTo(r * 0.1, r * 0.5);
      g.lineTo(-r * 0.9, r * 1.15);
      g.lineTo(-r * 0.4, 0);
      g.lineTo(-r * 0.9, -r * 1.15);
      g.lineTo(r * 0.1, -r * 0.5);
      g.closePath();
    },
  };

  function drawHero(g, hero, r) {
    glow(g, hero.color, 12);
    HERO_HULL[hero.shape](g, r);
    g.fillStyle = rgba(hero.color, 0.25);
    g.fill();
    g.lineWidth = 2.6;
    g.strokeStyle = hero.color;
    g.stroke();
    noGlow(g);
    g.lineWidth = 1;
    g.strokeStyle = 'rgba(255,255,255,0.8)';
    g.stroke();
    glow(g, '#ffffff', 10);
    g.beginPath();
    g.arc(0, 0, r * 0.42, 0, TAU);
    g.fillStyle = '#ffffff';
    g.fill();
    noGlow(g);
  }

  function heroSprite(hero) {
    const r = 13;
    const s = (r * 1.6 + 14) * 2;
    return sprite(s, s, (g) => drawHero(g, hero, r));
  }

  /* Pickups. */
  const GEM_COLORS = ['#5ff4ff', '#5dff7a', '#ff5ad8', '#ffd23d'];
  function gemSprite(tier) {
    const r = 4.5 + tier * 1.6;
    const col = GEM_COLORS[tier];
    const s = (r + 9) * 2;
    return sprite(s, s, (g) => {
      glow(g, col, 7);
      g.beginPath();
      g.moveTo(0, -r * 1.3);
      g.lineTo(r * 0.8, 0);
      g.lineTo(0, r * 1.3);
      g.lineTo(-r * 0.8, 0);
      g.closePath();
      g.fillStyle = rgba(col, 0.55);
      g.fill();
      g.lineWidth = 1.6;
      g.strokeStyle = col;
      g.stroke();
      noGlow(g);
      g.beginPath();
      g.moveTo(0, -r * 1.3);
      g.lineTo(r * 0.3, -r * 0.1);
      g.lineTo(0, r * 0.4);
      g.lineTo(-r * 0.3, -r * 0.1);
      g.closePath();
      g.fillStyle = 'rgba(255,255,255,0.85)';
      g.fill();
    });
  }

  function coinSprite() {
    return sprite(24, 24, (g) => {
      glow(g, '#ffcc33', 7);
      g.beginPath();
      g.arc(0, 0, 6, 0, TAU);
      g.fillStyle = '#ffcc33';
      g.fill();
      noGlow(g);
      g.beginPath();
      g.arc(0, 0, 3.6, 0, TAU);
      g.lineWidth = 1.4;
      g.strokeStyle = '#8a5a00';
      g.stroke();
      g.beginPath();
      g.arc(-1.8, -1.8, 1.4, 0, TAU);
      g.fillStyle = '#fff6cf';
      g.fill();
    });
  }

  function heartPath(g, s) {
    g.beginPath();
    g.moveTo(0, s * 0.9);
    g.bezierCurveTo(-s * 1.3, 0, -s * 0.9, -s * 1.1, 0, -s * 0.45);
    g.bezierCurveTo(s * 0.9, -s * 1.1, s * 1.3, 0, 0, s * 0.9);
    g.closePath();
  }

  function heartSprite() {
    return sprite(34, 34, (g) => {
      glow(g, '#ff4f6d', 10);
      heartPath(g, 9);
      g.fillStyle = '#ff4f6d';
      g.fill();
      noGlow(g);
      g.beginPath();
      g.arc(-3.5, -3, 2, 0, TAU);
      g.fillStyle = '#ffd0d8';
      g.fill();
    });
  }

  function magnetPath(g, s) {
    g.beginPath();
    g.arc(0, 0, s, Math.PI, 0, true);
    g.moveTo(s, 0);
    g.lineTo(s, -s * 0.9);
    g.moveTo(-s, 0);
    g.lineTo(-s, -s * 0.9);
  }

  function magnetSprite() {
    return sprite(36, 36, (g) => {
      g.translate(0, 2);
      glow(g, '#9d8cff', 10);
      magnetPath(g, 8);
      g.lineWidth = 5;
      g.strokeStyle = '#9d8cff';
      g.stroke();
      noGlow(g);
      g.lineCap = 'butt';
      g.beginPath();
      g.moveTo(8, -7.2);
      g.lineTo(8, -4.5);
      g.moveTo(-8, -7.2);
      g.lineTo(-8, -4.5);
      g.lineWidth = 5.2;
      g.strokeStyle = '#ffffff';
      g.stroke();
    });
  }

  function bombSprite() {
    return sprite(36, 36, (g) => {
      g.translate(0, 2);
      glow(g, '#ff7a3d', 10);
      g.beginPath();
      g.arc(0, 0, 8, 0, TAU);
      g.fillStyle = '#2a1010';
      g.fill();
      g.lineWidth = 2.4;
      g.strokeStyle = '#ff7a3d';
      g.stroke();
      g.beginPath();
      g.moveTo(4, -6);
      g.quadraticCurveTo(8, -12, 12, -10);
      g.stroke();
      noGlow(g);
      glow(g, '#ffe23d', 8);
      g.beginPath();
      g.arc(12, -10, 2.2, 0, TAU);
      g.fillStyle = '#fff3a0';
      g.fill();
      noGlow(g);
    });
  }

  function chestSprite() {
    return sprite(56, 56, (g) => {
      glow(g, '#ffd23d', 16);
      poly(g, 6, 15, Math.PI / 6);
      g.fillStyle = 'rgba(255,210,61,0.3)';
      g.fill();
      g.lineWidth = 3;
      g.strokeStyle = '#ffd23d';
      g.stroke();
      noGlow(g);
      star(g, 4, 8, 3, -Math.PI / 2);
      g.fillStyle = '#ffffff';
      g.fill();
    });
  }

  /* Projectiles, facing +x. */
  function boltSprite(col, len, w) {
    return sprite(len + 18, w + 18, (g) => {
      glow(g, col, 8);
      g.beginPath();
      g.moveTo(len / 2, 0);
      g.quadraticCurveTo(0, w / 2, -len / 2, 0);
      g.quadraticCurveTo(0, -w / 2, len / 2, 0);
      g.fillStyle = col;
      g.fill();
      noGlow(g);
      g.beginPath();
      g.moveTo(len / 2, 0);
      g.quadraticCurveTo(len * 0.1, w * 0.22, -len * 0.3, 0);
      g.quadraticCurveTo(len * 0.1, -w * 0.22, len / 2, 0);
      g.fillStyle = '#ffffff';
      g.fill();
    });
  }

  function shardSprite(col, r) {
    return sprite(r * 4 + 14, r * 2 + 14, (g) => {
      glow(g, col, 7);
      g.beginPath();
      g.moveTo(r * 2, 0);
      g.lineTo(0, r * 0.8);
      g.lineTo(-r * 1.6, 0);
      g.lineTo(0, -r * 0.8);
      g.closePath();
      g.fillStyle = col;
      g.fill();
      noGlow(g);
      g.beginPath();
      g.moveTo(r * 1.5, 0);
      g.lineTo(0, r * 0.3);
      g.lineTo(-r * 0.6, 0);
      g.lineTo(0, -r * 0.3);
      g.closePath();
      g.fillStyle = '#fff';
      g.fill();
    });
  }

  function discSprite(col, r) {
    return sprite(r * 2 + 18, r * 2 + 18, (g) => {
      glow(g, col, 9);
      star(g, 6, r, r * 0.72, 0);
      g.fillStyle = rgba(col, 0.35);
      g.fill();
      g.lineWidth = 2;
      g.strokeStyle = col;
      g.stroke();
      noGlow(g);
      g.beginPath();
      g.arc(0, 0, r * 0.35, 0, TAU);
      g.fillStyle = '#fff';
      g.fill();
    });
  }

  function bladeSprite(col, r) {
    return sprite(r * 2.6 + 16, r * 2.6 + 16, (g) => {
      glow(g, col, 9);
      g.beginPath();
      g.moveTo(r * 1.2, 0);
      g.quadraticCurveTo(r * 0.2, r * 0.9, -r * 1.2, r * 0.25);
      g.quadraticCurveTo(-r * 0.1, r * 0.1, 0, 0);
      g.quadraticCurveTo(-r * 0.1, -r * 0.1, -r * 1.2, -r * 0.25);
      g.quadraticCurveTo(r * 0.2, -r * 0.9, r * 1.2, 0);
      g.fillStyle = rgba(col, 0.6);
      g.fill();
      g.lineWidth = 1.8;
      g.strokeStyle = col;
      g.stroke();
      noGlow(g);
      g.beginPath();
      g.arc(0, 0, r * 0.25, 0, TAU);
      g.fillStyle = '#fff';
      g.fill();
    });
  }

  function sawSprite(col, r) {
    return sprite(r * 2 + 22, r * 2 + 22, (g) => {
      glow(g, col, 12);
      star(g, 10, r, r * 0.7, 0);
      g.fillStyle = rgba(col, 0.45);
      g.fill();
      g.lineWidth = 2.2;
      g.strokeStyle = col;
      g.stroke();
      noGlow(g);
      g.beginPath();
      g.arc(0, 0, r * 0.4, 0, TAU);
      g.lineWidth = 2;
      g.strokeStyle = '#fff';
      g.stroke();
    });
  }

  function mineSprite(col, evo) {
    return sprite(40, 40, (g) => {
      glow(g, col, 8);
      star(g, 8, 10, 7, 0);
      g.fillStyle = evo ? '#12001c' : '#1c0d06';
      g.fill();
      g.lineWidth = 2;
      g.strokeStyle = col;
      g.stroke();
      noGlow(g);
    });
  }

  /* Soft additive glow dots for particles, cached by colour. */
  const dots = {};
  A.dot = function (color) {
    let d = dots[color];
    if (d) return d;
    const c = canvas(64, 64);
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, rgba(color, 1));
    grd.addColorStop(0.25, rgba(color, 0.75));
    grd.addColorStop(0.6, rgba(color, 0.18));
    grd.addColorStop(1, rgba(color, 0));
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
    d = dots[color] = c;
    return d;
  };

  // A hard white-cored dot for enemy bullets.
  const orbs = {};
  A.orb = function (color) {
    let d = orbs[color];
    if (d) return d;
    const c = canvas(64, 64);
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, '#ffffff');
    grd.addColorStop(0.28, '#ffffff');
    grd.addColorStop(0.36, rgba(color, 1));
    grd.addColorStop(0.6, rgba(color, 0.35));
    grd.addColorStop(1, rgba(color, 0));
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
    d = orbs[color] = c;
    return d;
  };

  function decorSprites(color) {
    const out = [];
    out.push(sprite(40, 40, (g) => {
      g.strokeStyle = rgba(color, 0.6);
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(-6, 0);
      g.lineTo(6, 0);
      g.moveTo(0, -6);
      g.lineTo(0, 6);
      g.stroke();
    }));
    out.push(sprite(50, 50, (g) => {
      g.strokeStyle = rgba(color, 0.4);
      g.lineWidth = 1.5;
      g.beginPath();
      g.arc(0, 0, 12, 0, TAU);
      g.stroke();
      g.beginPath();
      g.arc(0, 0, 2.5, 0, TAU);
      g.fillStyle = rgba(color, 0.6);
      g.fill();
    }));
    out.push(sprite(60, 60, (g) => {
      glow(g, color, 6);
      g.beginPath();
      g.moveTo(0, -16);
      g.lineTo(6, -2);
      g.lineTo(0, 12);
      g.lineTo(-6, -2);
      g.closePath();
      g.fillStyle = rgba(color, 0.18);
      g.fill();
      g.strokeStyle = rgba(color, 0.55);
      g.lineWidth = 1.4;
      g.stroke();
      noGlow(g);
    }));
    out.push(sprite(50, 50, (g) => {
      poly(g, 6, 13, 0);
      g.strokeStyle = rgba(color, 0.32);
      g.lineWidth = 1.5;
      g.stroke();
    }));
    return out;
  }

  /* (Re)builds every world sprite at res device pixels per world unit. */
  A.build = function (res, stage) {
    A.res = U.clamp(res, 1, 3.5);
    for (const id in SS.ENEMIES) {
      A.enemy[id] = enemySprite(SS.ENEMIES[id], false);
      A.enemyFlash[id] = enemySprite(SS.ENEMIES[id], true);
    }
    for (const id in SS.BOSSES) {
      A.boss[id] = bossSprite(SS.BOSSES[id], false);
      A.bossFlash[id] = bossSprite(SS.BOSSES[id], true);
    }
    for (const h of SS.HEROES) A.hero[h.id] = heroSprite(h);
    A.gem = [0, 1, 2, 3].map(gemSprite);
    A.coin = coinSprite();
    A.heart = heartSprite();
    A.magnet = magnetSprite();
    A.bomb = bombSprite();
    A.chest = chestSprite();
    const W = SS.WEAPONS;
    A.shot.bolt = boltSprite(W.bolt.color, 22, 7);
    A.shot.lance = boltSprite('#d8fbff', 40, 9);
    A.shot.shard = shardSprite(W.spray.color, 5);
    A.shot.prism = shardSprite('#e4ffb8', 6);
    A.shot.disc = discSprite(W.disc.color, 10);
    A.shot.comet = discSprite('#b8ffe9', 14);
    A.shot.blade = bladeSprite(W.orbit.color, 11);
    A.shot.saw = sawSprite('#ffb8f0', 16);
    A.mine = mineSprite(W.mine.color, false);
    A.mineEvo = mineSprite('#c06bff', true);
    A.setStage(stage || SS.STAGES[0]);
  };

  A.setStage = function (stage) {
    A.decor = decorSprites(stage.accent).concat(decorSprites(stage.grid));
  };

  /* ---------------- UI icons (data URLs) ---------------- */

  const ICONS = {
    bolt(g, c) {
      g.beginPath();
      g.moveTo(-26, 16);
      g.quadraticCurveTo(-4, 2, 22, -18);
      g.lineWidth = 7;
      g.strokeStyle = c;
      g.stroke();
      g.beginPath();
      g.moveTo(28, -23);
      g.lineTo(12, -21);
      g.lineTo(24, -8);
      g.closePath();
      g.fillStyle = c;
      g.fill();
      dotAt(g, -26, 16, 6, c);
    },
    orbit(g, c) {
      g.beginPath();
      g.arc(0, 0, 22, 0, TAU);
      g.lineWidth = 2;
      g.setLineDash([4, 6]);
      g.strokeStyle = c;
      g.stroke();
      g.setLineDash([]);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * TAU;
        g.save();
        g.translate(Math.cos(a) * 22, Math.sin(a) * 22);
        g.rotate(a + Math.PI / 2);
        g.beginPath();
        g.moveTo(12, 0);
        g.quadraticCurveTo(0, 9, -12, 2);
        g.quadraticCurveTo(0, 0, -12, -2);
        g.quadraticCurveTo(0, -9, 12, 0);
        g.fillStyle = c;
        g.fill();
        g.restore();
      }
      dotAt(g, 0, 0, 6, '#ffffff');
    },
    nova(g, c) {
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        g.arc(0, 0, 10 + i * 10, 0, TAU);
        g.lineWidth = 5 - i * 1.3;
        g.strokeStyle = c;
        g.globalAlpha = 1 - i * 0.25;
        g.stroke();
      }
      g.globalAlpha = 1;
      dotAt(g, 0, 0, 6, '#ffffff');
    },
    chain(g, c) {
      g.beginPath();
      g.moveTo(-28, -18);
      g.lineTo(-8, -4);
      g.lineTo(-14, 6);
      g.lineTo(8, 14);
      g.lineTo(2, 22);
      g.lineTo(26, 26);
      g.lineWidth = 5;
      g.strokeStyle = c;
      g.stroke();
      dotAt(g, -28, -18, 6, c);
      dotAt(g, -14, 6, 5, c);
      dotAt(g, 26, 26, 5, c);
    },
    spray(g, c) {
      for (let i = -1; i <= 1; i++) {
        g.save();
        g.rotate(-Math.PI / 4 + i * 0.42);
        g.beginPath();
        g.moveTo(32, 0);
        g.lineTo(18, 5);
        g.lineTo(6, 0);
        g.lineTo(18, -5);
        g.closePath();
        g.fillStyle = c;
        g.fill();
        g.restore();
      }
      dotAt(g, -18, 18, 7, c);
    },
    mine(g, c) {
      star(g, 8, 22, 15, 0);
      g.fillStyle = 'rgba(0,0,0,0.5)';
      g.fill();
      g.lineWidth = 3.5;
      g.strokeStyle = c;
      g.stroke();
      dotAt(g, 0, 0, 7, '#ffffff');
    },
    beam(g, c) {
      g.beginPath();
      g.moveTo(-26, 26);
      g.lineTo(28, -28);
      g.lineWidth = 11;
      g.strokeStyle = c;
      g.stroke();
      g.lineWidth = 3.5;
      g.strokeStyle = '#ffffff';
      g.stroke();
      dotAt(g, -26, 26, 8, c);
    },
    disc(g, c) {
      star(g, 6, 24, 17, 0);
      g.fillStyle = 'rgba(0,0,0,0.4)';
      g.fill();
      g.lineWidth = 4;
      g.strokeStyle = c;
      g.stroke();
      g.beginPath();
      g.arc(0, 0, 7, 0, TAU);
      g.fillStyle = '#ffffff';
      g.fill();
    },
    might(g, c) {
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        g.moveTo(-20, 14 - i * 14);
        g.lineTo(0, -4 - i * 14);
        g.lineTo(20, 14 - i * 14);
        g.lineWidth = 6;
        g.strokeStyle = c;
        g.globalAlpha = 1 - i * 0.25;
        g.stroke();
      }
      g.globalAlpha = 1;
    },
    haste(g, c) {
      g.beginPath();
      g.arc(0, 0, 24, 0, TAU);
      g.lineWidth = 4;
      g.strokeStyle = c;
      g.stroke();
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -16);
      g.moveTo(0, 0);
      g.lineTo(12, 6);
      g.lineWidth = 4.5;
      g.stroke();
      dotAt(g, 0, 0, 4, '#ffffff');
    },
    reach(g, c) {
      g.lineWidth = 5;
      g.strokeStyle = c;
      for (let i = 0; i < 4; i++) {
        g.save();
        g.rotate(Math.PI / 4 + (i * Math.PI) / 2);
        g.beginPath();
        g.moveTo(8, 0);
        g.lineTo(28, 0);
        g.moveTo(20, -7);
        g.lineTo(28, 0);
        g.lineTo(20, 7);
        g.stroke();
        g.restore();
      }
      dotAt(g, 0, 0, 5, '#ffffff');
    },
    multishot(g, c) {
      for (let i = -1; i <= 1; i++) {
        g.beginPath();
        g.moveTo(-22, i * 16);
        g.lineTo(18, i * 16);
        g.lineWidth = 4;
        g.strokeStyle = c;
        g.stroke();
        g.beginPath();
        g.moveTo(28, i * 16);
        g.lineTo(16, i * 16 + 6);
        g.lineTo(16, i * 16 - 6);
        g.closePath();
        g.fillStyle = c;
        g.fill();
      }
    },
    vitality(g, c) {
      heartPath(g, 26);
      g.fillStyle = c;
      g.fill();
      g.beginPath();
      g.moveTo(-8, 0);
      g.lineTo(8, 0);
      g.moveTo(0, -8);
      g.lineTo(0, 8);
      g.lineWidth = 4;
      g.strokeStyle = '#2a2000';
      g.stroke();
    },
    armor(g, c) {
      g.beginPath();
      g.moveTo(0, -28);
      g.lineTo(24, -18);
      g.quadraticCurveTo(22, 14, 0, 28);
      g.quadraticCurveTo(-22, 14, -24, -18);
      g.closePath();
      g.fillStyle = 'rgba(0,0,0,0.4)';
      g.fill();
      g.lineWidth = 5;
      g.strokeStyle = c;
      g.stroke();
      g.beginPath();
      g.moveTo(0, -16);
      g.lineTo(0, 16);
      g.lineWidth = 3;
      g.stroke();
    },
    swift(g, c) {
      for (let i = 0; i < 3; i++) {
        g.beginPath();
        g.moveTo(-26 + i * 6, -14 + i * 14);
        g.lineTo(10 + i * 6, -14 + i * 14);
        g.lineWidth = 5;
        g.strokeStyle = c;
        g.globalAlpha = 0.5 + i * 0.25;
        g.stroke();
      }
      g.globalAlpha = 1;
      g.beginPath();
      g.moveTo(14, -20);
      g.lineTo(30, 0);
      g.lineTo(14, 20);
      g.lineWidth = 5;
      g.stroke();
    },
    magnet(g, c) {
      g.translate(0, 6);
      magnetPath(g, 18);
      g.lineWidth = 10;
      g.strokeStyle = c;
      g.stroke();
      g.lineCap = 'butt';
      g.beginPath();
      g.moveTo(18, -16.2);
      g.lineTo(18, -10);
      g.moveTo(-18, -16.2);
      g.lineTo(-18, -10);
      g.lineWidth = 10.5;
      g.strokeStyle = '#ffffff';
      g.stroke();
    },
    heal(g) {
      ICONS.vitality(g, '#ff4f6d');
    },
    gold(g) {
      g.beginPath();
      g.arc(0, 0, 22, 0, TAU);
      g.fillStyle = '#ffcc33';
      g.fill();
      g.beginPath();
      g.arc(0, 0, 14, 0, TAU);
      g.lineWidth = 4;
      g.strokeStyle = '#8a5a00';
      g.stroke();
    },
  };

  function dotAt(g, x, y, r, c) {
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fillStyle = c;
    g.fill();
  }

  const iconCache = {};
  A.icon = function (id, opts) {
    const evo = opts && opts.evo;
    const key = id + (evo ? '*' : '');
    if (iconCache[key]) return iconCache[key];
    const def = SS.WEAPONS[id] || SS.PASSIVES[id] || {};
    const col = evo ? '#ffd23d' : def.color || '#ffffff';
    const c = canvas(96, 96);
    const g = c.getContext('2d');
    g.translate(48, 48);
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.shadowColor = col;
    g.shadowBlur = 12;
    ICONS[id](g, col);
    if (evo) {
      // A little star in the corner marks an evolved weapon.
      g.setTransform(1, 0, 0, 1, 78, 18);
      g.shadowBlur = 6;
      g.shadowColor = '#fff';
      star(g, 5, 13, 6, -Math.PI / 2);
      g.fillStyle = '#ffffff';
      g.fill();
    }
    return (iconCache[key] = c.toDataURL());
  };

  const heroCache = {};
  A.heroIcon = function (id) {
    if (heroCache[id]) return heroCache[id];
    const hero = SS.HEROES.find((h) => h.id === id);
    const c = canvas(128, 128);
    const g = c.getContext('2d');
    g.translate(64, 64);
    g.scale(2.6, 2.6);
    g.rotate(-Math.PI / 2);
    g.lineJoin = 'round';
    const saved = A.res;
    A.res = 2.6; // glow() scales blur by res
    drawHero(g, hero, 13);
    A.res = saved;
    return (heroCache[id] = c.toDataURL());
  };
})(window.SS = window.SS || {});
