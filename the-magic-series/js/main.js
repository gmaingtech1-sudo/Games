{
  const SITE = window.SITE;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const money = n => SITE.currency + Number(n).toFixed(2);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const WORDS = ["One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  /* ---------------- painted scenery ---------------- */
  const clouds = () => {
    let stars = "";
    for (let i = 0; i < 110; i++) {
      stars += `<circle cx="${(rnd() * 1440).toFixed(0)}" cy="${(rnd() * 330).toFixed(0)}" r="${(0.4 + rnd() * 1.1).toFixed(2)}" fill="#fff" opacity="${(0.25 + rnd() * 0.7).toFixed(2)}"/>`;
    }
    const banks = [
      [140, 40, 260, 60, "#1c2c4f", 0.85], [420, 20, 300, 50, "#1a2947", 0.8], [700, 70, 280, 46, "#22355c", 0.6],
      [60, 190, 220, 40, "#17243f", 0.7], [520, 170, 240, 34, "#1d2d50", 0.55], [900, 30, 260, 60, "#2a2f4f", 0.7],
      [1080, 120, 260, 70, "#8a3a2a", 0.55], [1280, 60, 260, 90, "#ff7a32", 0.5], [1380, 180, 200, 70, "#ff9a48", 0.45],
      [1180, 230, 240, 46, "#c4562c", 0.4], [1340, 20, 180, 50, "#ffc27a", 0.55], [980, 200, 220, 40, "#3a2f4a", 0.5],
      [1240, 330, 260, 40, "#ff8840", 0.28], [820, 260, 200, 30, "#2a3555", 0.45]
    ];
    const lit = [[1160, 100, 120, 18], [1300, 150, 150, 22], [1220, 40, 110, 16], [1390, 110, 90, 26], [1120, 210, 120, 14]];
    return `<defs><filter id="cBlur" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="16"/></filter>
      <filter id="cSoft" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="5"/></filter></defs>
      <g>${stars}</g>
      <g filter="url(#cBlur)">${banks.map(([x, y, rx, ry, c, o]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" opacity="${o}"/>`).join("")}</g>
      <g filter="url(#cSoft)">${lit.map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#ffd29a" opacity=".35"/>`).join("")}</g>`;
  };

  const landRight = () => {
    const base = 372;
    const towers = [[340, 26, 300, 46], [372, 34, 262, 62], [414, 46, 220, 80], [464, 22, 168, 92], [492, 36, 250, 64], [534, 26, 292, 48]];
    let castle = `<rect x="336" y="326" width="230" height="${base - 326}" fill="url(#lrStone)"/><rect x="336" y="326" width="70" height="${base - 326}" fill="#000" opacity=".25"/>`;
    for (let x = 336; x < 562; x += 10) castle += `<rect x="${x}" y="320" width="6" height="7" fill="#1e2b47"/>`;
    castle += towers.map(([x, w, t, h]) => {
      let win = "";
      for (let y = t + 16; y < base - 14; y += 26) {
        if (rnd() < 0.3) continue;
        const wx = x + w / 2 - 2;
        win += `<circle cx="${wx + 2}" cy="${y + 4}" r="10" fill="url(#lrWin)"/><rect x="${wx}" y="${y}" width="4" height="8" rx="2" fill="#ffd27a"/>`;
      }
      return `<rect x="${x}" y="${t}" width="${w}" height="${base - t}" fill="url(#lrStone)"/>
        <rect x="${x}" y="${t}" width="${(w * 0.38).toFixed(1)}" height="${base - t}" fill="#000" opacity=".3"/>
        <path d="M${x - 3} ${t}L${x + w / 2} ${t - h}L${x + w + 3} ${t}Z" fill="#131c31"/>
        <path d="M${x + w / 2} ${t - h}L${x + w + 3} ${t}" stroke="#ffb070" stroke-opacity=".6" stroke-width="1.5"/>${win}`;
    }).join("");
    castle += `<path d="M475 76V56" stroke="#c9a15a" stroke-width="1.5"/><path d="M475 56l14 5-14 5Z" fill="#d3141e"/>`;
    const falls = [[372, 10, 384, 650], [446, 16, 380, 700], [516, 11, 382, 640]];
    const water = falls.map(([x, w, t, b]) => `<rect x="${x}" y="${t}" width="${w}" height="${b - t}" fill="url(#lrFall)"/>
      <path class="flow" d="M${x + w / 2} ${t}V${b - 30}" stroke="#fff" stroke-opacity=".4" stroke-width="${(w * 0.3).toFixed(1)}" stroke-dasharray="14 22"/>
      <ellipse cx="${x + w / 2}" cy="${b}" rx="56" ry="18" fill="url(#lrMist)"/>`).join("");

    return `<defs>
      <linearGradient id="lrFar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3d5582"/><stop offset="1" stop-color="#15223b"/></linearGradient>
      <linearGradient id="lrCliff" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1d2e4c"/><stop offset="1" stop-color="#0a121f"/></linearGradient>
      <linearGradient id="lrStone" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1b2742"/><stop offset="1" stop-color="#3a4d74"/></linearGradient>
      <linearGradient id="lrFall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eaf5ff" stop-opacity=".6"/><stop offset="1" stop-color="#9cc8f0" stop-opacity="0"/></linearGradient>
      <linearGradient id="lrMoss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f7346"/><stop offset="1" stop-color="#132a1c"/></linearGradient>
      <radialGradient id="lrMist"><stop offset="0" stop-color="#d6ebff" stop-opacity=".5"/><stop offset="1" stop-color="#d6ebff" stop-opacity="0"/></radialGradient>
      <radialGradient id="lrWin"><stop offset="0" stop-color="#ffcf70" stop-opacity=".75"/><stop offset="1" stop-color="#ff9a40" stop-opacity="0"/></radialGradient>
    </defs>
    <path d="M0 520 60 478 120 500 190 440 255 482 330 420 400 466 470 410 540 452 600 424V800H0Z" fill="url(#lrFar)" opacity=".5"/>
    <path d="M150 800 186 612 226 528 248 440 298 404 332 374 420 366 520 370 600 384V800Z" fill="url(#lrCliff)"/>
    <path d="M150 800 186 612 226 528 248 440 298 404 302 520 262 650 252 800Z" fill="#050a14" opacity=".5"/>
    <path d="M298 404 332 374 420 366 520 370 600 384" stroke="#ffb070" stroke-opacity=".5" stroke-width="2" fill="none"/>
    ${castle}${water}
    <path d="M0 800V706l70-40 80 26 60-42 84 50 70-22 90 44 70-26 76 22V800Z" fill="#060b16"/>`;
  };

  const landLeft = () => `<defs>
      <linearGradient id="llCliff" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1b2a45"/><stop offset="1" stop-color="#070d18"/></linearGradient>
      <linearGradient id="llMoss" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a7d45"/><stop offset="1" stop-color="#15301d"/></linearGradient>
    </defs>
    <path d="M0 250 34 240 58 288 76 368 100 430 124 520 106 604 136 700 124 800H0Z" fill="url(#llCliff)"/>
    <path d="M34 240 58 288 76 368 100 430 124 520" stroke="#ffb070" stroke-opacity=".22" stroke-width="2" fill="none"/>`;

  const rocks = () => {
    const tufts = [[120, 168], [160, 186], [70, 128], [150, 282], [210, 300], [260, 352], [40, 300]].map(([x, y]) =>
      `<path d="M${x} ${y}q-4-18-14-26M${x} ${y}q2-22 10-32M${x} ${y}q-10-10-22-12M${x} ${y}q10-8 22-8" stroke="#4f8a45" stroke-width="2.2" fill="none" stroke-linecap="round"/>`).join("");
    return `<defs><linearGradient id="rkBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b3e44"/><stop offset="1" stop-color="#1d1f23"/></linearGradient>
      <radialGradient id="rkShade"><stop offset="0" stop-color="#000" stop-opacity=".6"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>
      <ellipse cx="150" cy="414" rx="190" ry="20" fill="url(#rkShade)"/>
      <path d="M0 140 70 110 150 150 190 230 170 330 0 340Z" fill="url(#rkBody)"/>
      <path d="M70 110 150 150 190 230 130 200 82 152Z" fill="#62666d"/>
      <path d="M0 140 70 110 82 152 40 262 0 272Z" fill="#17191c"/>
      <path d="M0 300 90 260 200 290 270 360 300 420H0Z" fill="url(#rkBody)"/>
      <path d="M90 260 200 290 270 360 190 330 122 300Z" fill="#6c7078"/>
      <path d="M0 300 90 260 122 300 60 380 0 392Z" fill="#17191c"/>
      <path d="M196 380 250 340 300 352 320 420H186Z" fill="url(#rkBody)"/>
      <path d="M250 340 300 352 320 420 278 380Z" fill="#5f636a"/>
      <ellipse cx="96" cy="122" rx="40" ry="8" fill="#2f5a2c"/><ellipse cx="150" cy="276" rx="56" ry="9" fill="#2f5a2c"/>${tufts}`;
  };

  $("#clouds").innerHTML = clouds();
  $("#land-r").innerHTML = landRight();
  $("#land-l").innerHTML = landLeft();
  $("#rocks-l").innerHTML = rocks();
  $("#rocks-r").innerHTML = rocks().replace(/rk(Body|Shade)/g, "rk2$1");

  /* ---------------- embers ---------------- */
  const hero = $("#home");
  const cv = $("#embers");
  const ctx = cv.getContext("2d");
  let W = 0, H = 0, running = false, onScreen = true;
  const sparks = [];
  const hues = ["255,196,110", "255,140,60", "255,80,50", "255,226,160"];
  const sizeCanvas = () => {
    const r = cv.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
  };
  const spawn = (p, fresh) => {
    p.x = Math.random() * W;
    p.y = fresh ? Math.random() * H : H + Math.random() * 40;
    p.r = 0.6 + Math.random() * 1.8;
    p.vy = 0.25 + Math.random() * 0.65;
    p.vx = (Math.random() - 0.5) * 0.25;
    p.ph = Math.random() * 100;
    p.life = fresh ? Math.random() * 300 : 0;
    p.max = 320 + Math.random() * 520;
    p.c = hues[(Math.random() * hues.length) | 0];
    return p;
  };
  const frame = () => {
    if (!running) return;
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter";
    for (const p of sparks) {
      p.life++;
      p.y -= p.vy;
      p.x += p.vx + Math.sin((p.life + p.ph) / 38) * 0.3;
      const a = Math.sin(Math.PI * Math.min(p.life / p.max, 1));
      ctx.fillStyle = `rgba(${p.c},${(a * 0.16).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 3.2, 0, 6.3); ctx.fill();
      ctx.fillStyle = `rgba(${p.c},${(a * 0.9).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.3); ctx.fill();
      if (p.life > p.max || p.y < -10) spawn(p, false);
    }
    requestAnimationFrame(frame);
  };
  const setRun = () => {
    const want = !still && onScreen && !document.hidden;
    if (want && !running) { running = true; requestAnimationFrame(frame); }
    if (!want) running = false;
  };
  if (!still) {
    sizeCanvas();
    const count = W < 700 ? 34 : 70;
    for (let i = 0; i < count; i++) sparks.push(spawn({}, true));
    const heroWatch = new IntersectionObserver(es => { onScreen = es[0].isIntersecting; setRun(); });
    heroWatch.observe(hero);
    const heroSize = new ResizeObserver(sizeCanvas);
    heroSize.observe(cv);
    document.addEventListener("visibilitychange", setRun);
    setRun();
  }

  /* ---------------- book tilt ---------------- */
  const tilt = $("#book-tilt");
  if (!still && matchMedia("(pointer: fine)").matches) {
    hero.addEventListener("pointermove", e => {
      const r = tilt.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / window.innerWidth;
      const dy = (e.clientY - (r.top + r.height / 2)) / window.innerHeight;
      tilt.style.setProperty("--ry", `${Math.max(-12, Math.min(12, dx * 24)).toFixed(2)}deg`);
      tilt.style.setProperty("--rx", `${Math.max(-6, Math.min(6, -dy * 12)).toFixed(2)}deg`);
    });
    hero.addEventListener("pointerleave", () => { tilt.style.setProperty("--ry", "0deg"); tilt.style.setProperty("--rx", "0deg"); });
  }

  /* ---------------- header & menu ---------------- */
  const top = $("#top");
  const nav = $("#nav");
  const menuBtn = $("#menu-btn");
  const onScroll = () => top.classList.toggle("solid", window.scrollY > 40);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  const setMenu = open => { nav.classList.toggle("open", open); menuBtn.setAttribute("aria-expanded", String(open)); };
  menuBtn.addEventListener("click", () => setMenu(!nav.classList.contains("open")));
  nav.addEventListener("click", e => { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("click", e => { if (!e.target.closest("#top")) setMenu(false); });

  const links = $$("#nav a");
  const sectionWatch = new IntersectionObserver(es => {
    for (const en of es) {
      if (!en.isIntersecting) continue;
      const id = en.target.id;
      links.forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + id));
    }
  }, { rootMargin: "-45% 0px -50% 0px" });
  ["home", "books", "about", "news", "contact"].forEach(id => sectionWatch.observe(document.getElementById(id)));

  /* ---------------- books shelf ---------------- */
  const books = SITE.books;
  const outCount = books.filter(b => b.out).length;
  const gemRow = books.map((b, i) => `<svg class="${b.out ? "" : "off"}" aria-hidden="true"><use href="#gem"/></svg>`).join("");
  $("#gems").innerHTML = gemRow;
  $("#out-count").textContent = outCount;
  const shelf = $("#shelf");
  shelf.innerHTML = books.map((b, i) => {
    const n = WORDS[i] || i + 1;
    const title = b.title || "Title to be revealed";
    const cover = b.cover
      ? `<div class="cv"><img src="${esc(b.cover)}" width="526" height="806" loading="lazy" alt="Cover of ${esc(title)}"></div>`
      : `<div class="cv soon" aria-hidden="true"><div><div class="n">Book ${n}</div><div class="q">?</div><svg><use href="#gem"/></svg></div></div>`;
    const acts = b.out ? `<div class="acts"><button class="btn ruby" type="button" data-buy>Buy</button><button class="btn line" type="button" data-sample>Sample</button></div>` : "";
    return `<li>${cover}<div class="meta"><span>Book ${n}</span><span class="pill${b.out ? " out" : ""}">${b.out ? "Out now" : "Coming soon"}</span></div><h3>${esc(title)}</h3>${acts}</li>`;
  }).join("");
  const step = dir => {
    const item = shelf.querySelector("li");
    const gap = parseFloat(getComputedStyle(shelf).columnGap) || 20;
    shelf.scrollBy({ left: dir * (item ? item.offsetWidth + gap : 240) * 2, behavior: still ? "auto" : "smooth" });
  };
  $("#shelf-prev").addEventListener("click", () => step(-1));
  $("#shelf-next").addEventListener("click", () => step(1));
  shelf.addEventListener("keydown", e => {
    if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
  });

  /* ---------------- news ---------------- */
  const art = a => a === "cover"
    ? `<div class="art"><img src="images/book-one-cover.webp" width="526" height="806" loading="lazy" alt=""></div>`
    : a === "sample"
      ? `<div class="art sample"><svg aria-hidden="true"><use href="#i-book"/></svg></div>`
      : `<div class="art"><div class="gems">${gemRow}</div></div>`;
  $("#news-list").innerHTML = SITE.news.map(p => `<article class="card">${art(p.art)}<div class="in">
      <span class="tag">${esc(p.tag)}</span><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p>
      <button class="btn line sm" type="button" data-go="${esc(p.go)}">${esc(p.action)}</button></div></article>`).join("");

  /* ---------------- dialogs ---------------- */
  const dialogs = $$("dialog");
  const closeAll = () => dialogs.forEach(d => d.open && d.close());
  const open = d => { closeAll(); setMenu(false); d.showModal(); };
  dialogs.forEach(d => d.addEventListener("click", e => {
    if (e.target !== d) return;
    const r = d.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
  }));

  /* reader */
  const S = SITE.sample;
  const reader = $("#reader");
  const spread = $("#spread");
  const pages = [...S.pages.map((ps, i) => ({ ps, i })), { end: true }];
  const wide = matchMedia("(min-width: 760px)");
  let pg = 0;
  $("#reader-h").textContent = S.chapter;
  const renderReader = () => {
    const c = wide.matches ? 2 : 1;
    spread.style.setProperty("--cols", c);
    pg = Math.max(0, Math.min(pg, pages.length - 1));
    pg -= pg % c;
    const view = pages.slice(pg, pg + c);
    while (view.length < c) view.push({ blank: true });
    spread.innerHTML = view.map(p => {
      if (p.blank) return `<div class="page" aria-hidden="true"></div>`;
      if (p.end) return `<div class="page end"><div><svg class="gem-sm" aria-hidden="true"><use href="#gem"/></svg>
        <p><b>End of the sample</b></p><p>Find out what happens to Leo in The Magic Ruby.</p>
        <button class="btn ruby sm" type="button" data-buy>Buy the book</button></div></div>`;
      const head = p.i === 0 ? `<h3>${esc(S.chapter)}</h3><h4>${esc(S.title)}</h4>` : "";
      const body = p.ps.map((t, j) => `<p${p.i === 0 && j === 0 ? ' class="drop"' : ""}>${esc(t)}</p>`).join("");
      return `<div class="page">${head}${body}<span class="no">${p.i + 1}</span></div>`;
    }).join("");
    const last = Math.min(pg + c, pages.length);
    $("#pg-no").textContent = c > 1 && last > pg + 1 ? `Pages ${pg + 1}–${last} of ${pages.length}` : `Page ${pg + 1} of ${pages.length}`;
    $("#pg-prev").disabled = pg === 0;
    $("#pg-next").disabled = pg + c >= pages.length;
  };
  const turn = dir => { pg += dir * (wide.matches ? 2 : 1); renderReader(); };
  $("#pg-prev").addEventListener("click", () => turn(-1));
  $("#pg-next").addEventListener("click", () => turn(1));
  reader.addEventListener("keydown", e => {
    if (e.key === "ArrowRight" && !$("#pg-next").disabled) turn(1);
    if (e.key === "ArrowLeft" && !$("#pg-prev").disabled) turn(-1);
  });
  wide.addEventListener("change", () => reader.open && renderReader());
  const openReader = () => { pg = 0; renderReader(); open(reader); };

  /* basket */
  const KEY = "magicSeries.basket";
  const fmt = id => SITE.formats.find(f => f.id === id);
  let basket = [];
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "[]");
    if (Array.isArray(saved)) basket = saved.filter(l => l && fmt(l.id) && l.qty > 0).map(l => ({ id: l.id, qty: Math.min(99, Math.round(l.qty)) }));
  } catch (e) { basket = []; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(basket)); } catch (e) { /* storage unavailable */ } };
  const countEl = $("#cart-count");
  const cartBtn = $("#cart-btn");
  const renderCart = () => {
    const n = basket.reduce((s, l) => s + l.qty, 0);
    countEl.textContent = n;
    cartBtn.setAttribute("aria-label", `Open basket, ${n} item${n === 1 ? "" : "s"}`);
    $("#lines").innerHTML = basket.length ? basket.map(l => {
      const f = fmt(l.id);
      return `<li><img src="images/book-one-cover.webp" width="526" height="806" alt="">
        <div class="t"><b>The Magic Ruby</b><small>${esc(f.name)} &middot; ${money(f.price)}</small></div>
        <div class="r"><div class="stepper"><button type="button" data-dec="${f.id}" aria-label="One fewer ${esc(f.name)}">&minus;</button><output>${l.qty}</output><button type="button" data-inc="${f.id}" aria-label="One more ${esc(f.name)}">+</button></div>
        <button class="rm" type="button" data-rm="${f.id}">Remove</button></div></li>`;
    }).join("") : `<li class="empty"><svg aria-hidden="true"><use href="#i-cart"/></svg><p>Your basket is empty.</p><button class="btn gold sm" type="button" data-buy>Choose a format</button></li>`;
    $("#subtotal").textContent = money(basket.reduce((s, l) => s + l.qty * fmt(l.id).price, 0));
    $("#checkout").disabled = !basket.length;
    $("#cart-status").textContent = "";
  };
  const bump = () => { countEl.classList.remove("bump"); void countEl.offsetWidth; countEl.classList.add("bump"); };
  const add = (id, q) => {
    const line = basket.find(l => l.id === id);
    if (line) line.qty = Math.min(99, line.qty + q); else basket.push({ id, qty: q });
    save(); renderCart(); bump();
  };
  $("#lines").addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    const id = b.dataset.inc || b.dataset.dec || b.dataset.rm;
    const line = basket.find(l => l.id === id);
    if (!line) return;
    if (b.dataset.inc) line.qty = Math.min(99, line.qty + 1);
    if (b.dataset.dec) line.qty -= 1;
    if (b.dataset.rm) line.qty = 0;
    basket = basket.filter(l => l.qty > 0);
    save(); renderCart();
  });
  const cart = $("#cart");
  cartBtn.addEventListener("click", () => open(cart));
  $("#checkout").addEventListener("click", () => {
    if (SITE.checkoutUrl) {
      const a = document.createElement("a");
      a.href = SITE.checkoutUrl; a.target = "_blank"; a.rel = "noopener";
      a.click();
    } else {
      $("#cart-status").textContent = "Checkout isn't connected yet, so no order has been placed.";
    }
  });

  /* buy */
  const buy = $("#buy");
  const buyForm = $("#buy-form");
  let qty = 1;
  $("#formats").innerHTML = SITE.formats.map((f, i) => `<label class="fmt"><input type="radio" name="fmt" value="${esc(f.id)}"${i === 0 ? " checked" : ""}>
    <span>${esc(f.name)}<small>${esc(f.note)}</small></span><b>${money(f.price)}</b></label>`).join("");
  const setQty = n => { qty = Math.max(1, Math.min(10, n)); $("#qty").textContent = qty; };
  $("#qty-up").addEventListener("click", () => setQty(qty + 1));
  $("#qty-dn").addEventListener("click", () => setQty(qty - 1));
  const openBuy = () => { setQty(1); open(buy); };
  buyForm.addEventListener("submit", e => {
    e.preventDefault();
    const id = new FormData(buyForm).get("fmt");
    const f = fmt(id);
    if (!f) return;
    add(id, qty);
    open(cart);
  });

  /* search */
  const search = $("#search");
  const q = $("#q");
  const index = [
    { k: "Book One", t: "The Magic Ruby", d: "Leo Smith, a mysterious ruby and the world of Eldoria", go: "home" },
    ...books.slice(1).map((b, i) => ({ k: `Book ${WORDS[i + 1]}`, t: b.title || "Title to be revealed", d: b.out ? "Out now" : "Coming soon", go: "books" })),
    { k: "Page", t: "About the book", d: "When Leo Smith finds a powerful ruby, his ordinary life changes forever", go: "the-book" },
    { k: "Sample", t: "Read the opening pages", d: `${S.chapter}: ${S.title}`, go: "sample" },
    { k: "Shop", t: "Buy The Magic Ruby", d: SITE.formats.map(f => f.name).join(", "), go: "buy" },
    { k: "Page", t: "About Luke Nixon", d: "The author of The Magic Series", go: "about" },
    ...SITE.news.map(p => ({ k: "News", t: p.title, d: p.text, go: p.go })),
    { k: "Page", t: "Contact", d: "Send a message about the books, events or interviews", go: "contact" },
    { k: "Page", t: "Newsletter", d: "Hear first about new books in the series", go: "newsletter" }
  ];
  const renderResults = () => {
    const words = q.value.toLowerCase().split(/\s+/).filter(Boolean);
    const hits = index.filter(r => words.every(w => `${r.k} ${r.t} ${r.d}`.toLowerCase().includes(w)));
    $("#results").innerHTML = hits.length
      ? hits.map(r => `<li><button type="button" data-go="${esc(r.go)}"><small>${esc(r.k)}</small>${esc(r.t)}</button></li>`).join("")
      : `<li class="none">Nothing found for “${esc(q.value)}”.</li>`;
  };
  q.addEventListener("input", renderResults);
  $("#search-btn").addEventListener("click", () => { q.value = ""; renderResults(); open(search); q.focus(); });

  /* one handler for every action button on the page */
  const go = where => {
    if (where === "sample") return openReader();
    if (where === "buy") return openBuy();
    closeAll();
    const el = document.getElementById(where);
    if (el) el.scrollIntoView({ behavior: still ? "auto" : "smooth" });
  };
  document.addEventListener("click", e => {
    const t = e.target.closest("[data-buy],[data-sample],[data-go],[data-close]");
    if (!t) return;
    if (t.matches("[data-close]")) t.closest("dialog").close();
    else if (t.matches("[data-buy]")) openBuy();
    else if (t.matches("[data-sample]")) openReader();
    else go(t.dataset.go);
  });

  /* ---------------- forms ---------------- */
  const contact = $("#contact-form");
  contact.addEventListener("submit", e => {
    e.preventDefault();
    const st = $("#contact-status");
    if (!contact.checkValidity()) {
      st.className = "status err";
      st.textContent = "Please add your name, a valid email address and a message.";
      return;
    }
    st.className = "status";
    const d = new FormData(contact);
    if (SITE.contactEmail) {
      const body = `${d.get("message")}\n\n${d.get("name")} (${d.get("email")})`;
      location.href = `mailto:${SITE.contactEmail}?subject=${encodeURIComponent("Message from The Magic Series website")}&body=${encodeURIComponent(body)}`;
      st.textContent = "Your email app should open with the message ready to send.";
    } else {
      st.textContent = "Thanks! This form isn't connected to an inbox yet, so your message hasn't been sent.";
    }
  });
  const letter = $("#newsletter");
  letter.addEventListener("submit", e => {
    const st = $("#news-status");
    if (!letter.checkValidity()) {
      e.preventDefault();
      st.className = "status err";
      st.textContent = "Please enter a valid email address.";
      return;
    }
    st.className = "status";
    if (SITE.newsletterUrl) {
      letter.action = SITE.newsletterUrl; letter.method = "post"; letter.target = "_blank";
      st.textContent = "Opening the sign-up page…";
    } else {
      e.preventDefault();
      st.textContent = "Sign-ups open soon. Check back here for news.";
    }
  });

  $("#year").textContent = new Date().getFullYear();
  renderCart();
}
