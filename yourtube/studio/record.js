/* Records a page as a smooth 30 fps clip, one frame at a time.
   Usage: node record.js scenes/<name>.js out.mp4
   Needs the repository served on http://localhost:8123 (see README). */
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const BASE = process.env.BASE_URL || 'http://localhost:8123';

async function main() {
  const [scenePath, out] = process.argv.slice(2);
  const scene = require(path.resolve(scenePath));
  const fps = scene.fps || 30;
  const [vw, vh] = scene.viewport || [360, 640];
  const dpr = scene.dpr || 2;

  const browser = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
      '--autoplay-policy=no-user-gesture-required', '--mute-audio', '--hide-scrollbars'],
  });
  const context = await browser.newContext({
    viewport: { width: vw, height: vh }, deviceScaleFactor: dpr,
    hasTouch: scene.touch !== false, isMobile: scene.touch !== false,
    permissions: scene.permissions || [],
    geolocation: scene.geolocation,
  });
  await context.addInitScript({ path: path.join(__dirname, 'vtime.js') });
  if (scene.storage) {
    await context.addInitScript((items) => {
      if (sessionStorage.getItem('__seeded')) return;
      sessionStorage.setItem('__seeded', '1');
      for (const [k, v] of Object.entries(items)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
    }, scene.storage);
  }
  if (scene.initScript) await context.addInitScript(scene.initScript);
  const page = await context.newPage();
  page.on('pageerror', (e) => console.log('[page error]', e.message));
  page.on('console', (m) => { if (m.type() === 'error') console.log('[console]', m.text()); });
  const cdp = await context.newCDPSession(page);

  let touching = false;
  const r = {
    page, cdp, fps, t: 0, frame: 0,
    eval: (fn, arg) => page.evaluate(fn, arg),
    async touchDown(x, y) { touching = true; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] }); },
    async touchMove(x, y) { if (touching) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y, id: 1 }] }); },
    async touchUp() { if (touching) { touching = false; await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); } },
    async tap(x, y) { await r.touchDown(x, y); await r.touchUp(); },
    async box(sel) { return page.locator(sel).first().boundingBox({ timeout: 1500 }).catch(() => null); },
    async tapEl(sel, dx = 0.5, dy = 0.5) {
      const b = await r.box(sel);
      if (!b) { console.log('[scene] missing', sel); return false; }
      await r.tap(b.x + b.width * dx, b.y + b.height * dy);
      return true;
    },
    // Run fn once, on the first frame at or after time t (seconds).
    at(t, fn) { return r.t >= t && r.t - t < 1 / fps - 1e-9 ? fn() : null; },
    // Progress 0..1 between t0 and t1, or null outside.
    span(t0, t1) { return r.t >= t0 && r.t <= t1 ? (r.t - t0) / (t1 - t0) : null; },
  };

  await page.goto(`${BASE}/${scene.path}/${scene.query || ""}`, { waitUntil: "load" });
  const info = scene.prepare ? await scene.prepare(r) : null;
  const seconds = Number(process.env.SECS) || (info && info.seconds) || scene.seconds;
  await page.evaluate(() => window.__vt.freeze());

  const frames = Math.round(seconds * fps);
  let ffDone = false;
  const ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '15', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  ff.on('close', () => { ffDone = true; });
  const started = Date.now();
  for (let f = 0; f < frames; f++) {
    if (ffDone) throw new Error('ffmpeg stopped early');
    r.frame = f;
    r.t = f / fps;
    if (scene.onFrame) await scene.onFrame(r);
    await page.evaluate((ms) => window.__vt.step(ms), 1000 / fps);
    const shot = await page.screenshot({ type: 'jpeg', quality: 93, animations: 'allow', caret: 'initial' });
    if (!ff.stdin.write(shot)) await new Promise((res) => ff.stdin.once('drain', res));
    if (f % (fps * 5) === 0) process.stdout.write(`  ${scene.name || scene.path}: ${(f / fps).toFixed(0)}s / ${seconds}s\n`);
  }
  ff.stdin.end();
  if (!ffDone) await new Promise((res) => ff.on('close', res));
  console.log(`  wrote ${out} (${frames} frames in ${((Date.now() - started) / 1000).toFixed(0)}s)`);
  await browser.close();
}

main().catch((e) => { console.error(e); process.exit(1); });
