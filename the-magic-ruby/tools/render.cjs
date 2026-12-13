#!/usr/bin/env node
// Render "The Magic Ruby" film to an MP4 with headless Chromium and ffmpeg.
//
//   NODE_PATH=$(npm root -g) node tools/render.cjs [options]
//
// Options:
//   --out FILE        output video (default dist/the-magic-ruby.mp4)
//   --workers N       browsers rendering in parallel (default: number of CPUs)
//   --from S --to S   render only part of the film, in seconds
//   --audio FILE      soundtrack to mux in (default audio/film.m4a; a .wav is encoded to AAC)
//   --size MB         size of the finished file (default 90, under GitHub's 100 MB limit)
//   --work DIR        folder for the partial videos (default dist/.parts)
//   --gpu             use the machine's GPU instead of the SwiftShader software renderer
//   --parts-only      render the parts into the work folder, then stop without encoding
//
// Every frame of the film is a pure function of its time, so the film is split into
// equal runs of frames, each rendered by its own browser into a high-quality part;
// the parts are then joined and encoded in two passes to fit the requested size.
// A part that is already complete in the work folder is kept, so an interrupted
// render can be resumed by running the same command again.
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn, spawnSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const arg = (name, def) => {
  const i = process.argv.indexOf('--' + name);
  return i < 0 ? def : process.argv[i + 1];
};
const flag = (name) => process.argv.includes('--' + name);

const tl = JSON.parse(fs.readFileSync(path.join(root, 'js/timeline.js'), 'utf8').replace(/^[\s\S]*?export default /, '').replace(/;\s*$/, ''));
const fps = tl.fps;
const out = path.resolve(root, arg('out', 'dist/the-magic-ruby.mp4'));
const work = path.resolve(root, arg('work', 'dist/.parts'));
const workers = +arg('workers', os.cpus().length);
const from = Math.round(+arg('from', 0) * fps);
const to = Math.min(Math.round(+arg('to', tl.duration) * fps), Math.round(tl.duration * fps));
const audio = path.resolve(root, arg('audio', 'audio/film.m4a'));
const sizeMB = +arg('size', 90);
fs.mkdirSync(work, { recursive: true });
fs.mkdirSync(path.dirname(out), { recursive: true });

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.m4a': 'audio/mp4', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(root)) { res.writeHead(403); res.end(); return; }
  fs.readFile(p, (e, d) => {
    if (e) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
    res.end(d);
  });
});

const x264 = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-pix_fmt', 'yuv420p', '-g', String(fps * 4), '-r', String(fps)];

function frames(file) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-count_packets', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', file], { encoding: 'utf8' });
  return parseInt(r.stdout, 10) || 0;
}

async function renderPart(i, f0, f1, port) {
  const file = path.join(work, `part${String(i).padStart(2, '0')}_${f0}_${f1}.mp4`);
  if (fs.existsSync(file) && frames(file) === f1 - f0) { console.log(`part ${i}: already done`); return file; }
  const args = flag('gpu') ? [] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  const browser = await chromium.launch({ args });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (e) => console.error(`part ${i}: page error: ${e.message}`));
  await page.goto(`http://localhost:${port}/index.html?render`);
  await page.waitForFunction(() => window.filmReady === true, null, { timeout: 120000 });
  const tmp = file + '.tmp.mp4';
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(fps), '-i', '-', ...x264, tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => ff.on('close', (code) => (code === 0 ? res() : rej(new Error(`ffmpeg exited ${code}`)))));
  const t0 = Date.now();
  for (let f = f0; f < f1; f++) {
    await page.evaluate((t) => window.renderAt(t), f / fps);
    const jpg = await page.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(jpg)) await new Promise((r) => ff.stdin.once('drain', r));
    if ((f - f0) % 240 === 0 && f > f0) {
      const rate = (f - f0) / ((Date.now() - t0) / 1000);
      console.log(`part ${i}: ${f - f0}/${f1 - f0} frames, ${rate.toFixed(2)} fps, about ${Math.round((f1 - f) / rate / 60)} min left`);
    }
  }
  ff.stdin.end();
  await done;
  await browser.close();
  fs.renameSync(tmp, file);
  console.log(`part ${i}: finished in ${Math.round((Date.now() - t0) / 1000)} s`);
  return file;
}

(async () => {
  await new Promise((r) => server.listen(0, r));
  const port = server.address().port;
  const n = to - from;
  const parts = [];
  for (let i = 0; i < workers; i++) {
    const f0 = from + Math.round((n * i) / workers), f1 = from + Math.round((n * (i + 1)) / workers);
    if (f1 > f0) parts.push([i, f0, f1]);
  }
  console.log(`rendering frames ${from}-${to} (${n} frames at ${fps} fps) with ${parts.length} workers`);
  const files = await Promise.all(parts.map(([i, f0, f1]) => renderPart(i, f0, f1, port)));
  server.close();
  const list = path.join(work, 'parts.txt');
  fs.writeFileSync(list, files.map((f) => `file '${f}'`).join('\n') + '\n');
  if (flag('parts-only')) { console.log(`parts written to ${work}`); return; }
  // the soundtrack for the rendered stretch
  const snd = path.join(work, 'sound.m4a');
  const aCodec = audio.endsWith('.wav') ? ['-c:a', 'aac', '-b:a', '112k'] : ['-c:a', 'copy'];
  const run = (a) => { const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...a], { stdio: 'inherit', cwd: work }); if (r.status !== 0) process.exit(r.status || 1); };
  run(['-ss', String(from / fps), '-t', String(n / fps), '-i', audio, '-vn', ...aCodec, snd]);
  // two-pass encode so the picture uses whatever the soundtrack leaves of the size budget
  const secs = n / fps;
  const kbps = Math.max(150, Math.floor(((sizeMB * 8e6 * 0.97) - fs.statSync(snd).size * 8) / secs / 1000));
  console.log(`encoding the picture at ${kbps} kbit/s`);
  const video = ['-f', 'concat', '-safe', '0', '-i', list];
  const venc = ['-c:v', 'libx264', '-preset', 'slow', '-b:v', `${kbps}k`, '-maxrate', `${Math.round(kbps * 1.6)}k`, '-bufsize', `${kbps * 3}k`, '-pix_fmt', 'yuv420p', '-g', String(fps * 4)];
  run([...video, ...venc, '-pass', '1', '-an', '-f', 'mp4', os.platform() === 'win32' ? 'NUL' : '/dev/null']);
  run([...video, '-i', snd, '-map', '0:v', '-map', '1:a', ...venc, '-pass', '2', '-c:a', 'copy', '-shortest', '-movflags', '+faststart', out]);
  console.log(`wrote ${out} (${(fs.statSync(out).size / 1e6).toFixed(1)} MB)`);
})().catch((e) => { console.error(e); process.exit(1); });
