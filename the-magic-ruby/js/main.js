// Player for the film: plays the soundtrack and draws the picture in time with it.
// ?render puts the page in render mode for tools/render.js (window.renderAt(t) draws one frame).
import timeline from './timeline.js';
import { Film } from './film.js';
import scenesA from './scenes1.js';
import scenesB from './scenes2.js';
import scenesC from './scenes3.js';

const q = new URLSearchParams(location.search);
const renderMode = q.has('render');
const $ = (id) => document.getElementById(id);

const overlay = {
  subs: $('subs'), card: $('card'), cardLabel: document.querySelector('#card .label'), cardTitle: document.querySelector('#card .title'),
  title: $('maintitle'), titleSub: $('titlesub'), credits: $('credits'), creditsRoll: $('roll'), ccOff: q.get('cc') === '0',
};

// end credits
$('roll').innerHTML = `
  <h2>The Magic Ruby</h2>
  <div class="s">The Magic Series &middot; Book One</div>
  <div class="r">Based on the book by</div><div class="n">Luke Nixon</div>
  <div class="r">Starring</div>
  <div class="n">Leo Smith</div><div class="n">Oliver Grant</div><div class="n">Emma Wilson</div><div class="n">Professor Alaric</div><div class="n">Pip</div>
  <div class="n">and Lord Malvek</div>
  <div class="r">Voices</div><div class="s">Kokoro text-to-speech</div>
  <div class="r">Picture</div><div class="s">Rendered in real time with three.js</div>
  <div class="r">Music and sound</div><div class="s">Synthesised for this film</div>
  <div class="r">Type</div><div class="s">Cinzel and EB Garamond</div>
  <div class="r" style="margin-top:70px">What has been lost in time shall not remain forgotten.</div>
`;

const fit = () => {
  const s = Math.min(innerWidth / 1280, innerHeight / 720);
  $('stage').style.transform = `scale(${s})`;
};

const scenes = { ...scenesA, ...scenesB, ...scenesC };
const film = new Film({ canvas: $('view'), timeline, scenes, overlay, quality: q.get('q') === '0' ? 0 : 1 });
window.film = film;
window.timeline = timeline;

async function fontsReady() {
  await Promise.all([
    document.fonts.load('50px Cinzel'), document.fonts.load('25px "EB Garamond"'), document.fonts.load('italic 25px "EB Garamond"'),
  ]).catch(() => {});
  await document.fonts.ready;
}

if (renderMode) {
  document.body.classList.add('render');
  window.renderAt = (t) => { film.render(t); return true; };
  fontsReady().then(() => { window.filmReady = true; });
} else {
  addEventListener('resize', fit);
  fit();
  const audio = $('audio');
  const seek = $('seek');
  const sel = $('chapters');
  const D = timeline.duration;
  for (const s of timeline.scenes) {
    const o = document.createElement('option');
    o.value = s.start;
    o.textContent = s.id === 'title' ? 'Opening titles' : s.id === 'credits' ? 'End credits' : `${s.label}: ${s.title}`;
    sel.appendChild(o);
  }
  const fmt = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  let t = +(q.get('t') || 0), dirty = true, started = false;
  const go = (nt) => { t = Math.max(0, Math.min(D - 0.01, nt)); audio.currentTime = t; dirty = true; };
  const play = () => {
    started = true; $('play').style.display = 'none';
    audio.play().catch(() => { started = false; $('play').style.display = ''; });
  };
  $('play').onclick = () => { go(t); play(); };
  $('pp').onclick = () => (audio.paused ? play() : audio.pause());
  seek.oninput = () => go((seek.value / 1000) * D);
  sel.onchange = () => go(+sel.value + 0.01);
  $('cc').onclick = () => { overlay.ccOff = !overlay.ccOff; $('cc').classList.toggle('off', overlay.ccOff); dirty = true; };
  $('fs').onclick = () => {
    const p = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
    p?.catch(() => {});
  };
  addEventListener('keydown', (e) => {
    if (e.key === ' ') { e.preventDefault(); if (!started) $('play').click(); else $('pp').click(); }
    if (e.key === 'ArrowRight') go(t + 10);
    if (e.key === 'ArrowLeft') go(t - 10);
    if (e.key === 'c') $('cc').click();
    if (e.key === 'f') $('fs').click();
  });
  audio.onended = () => { $('play').style.display = ''; $('play').textContent = '↻  Watch again'; t = 0; };
  const loop = () => {
    requestAnimationFrame(loop);
    if (!audio.paused) { t = audio.currentTime; dirty = true; }
    if (!dirty) return;
    dirty = false;
    film.render(t);
    seek.value = Math.round((t / D) * 1000);
    $('time').textContent = `${fmt(t)} / ${fmt(D)}`;
    let ci = 0;
    timeline.scenes.forEach((s, i) => { if (t >= s.start) ci = i; });
    if (sel.selectedIndex !== ci && document.activeElement !== sel) sel.selectedIndex = ci;
    $('pp').innerHTML = audio.paused ? '&#9654;' : '&#10074;&#10074;';
  };
  fontsReady().then(() => { dirty = true; loop(); });
}
