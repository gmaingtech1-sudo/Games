/* Renders the Space To Scale intro (3 s) or outro (6.5 s) from card.html.
   Usage: node render.js <intro|outro> <out.mp4|stills> [seconds] [still times...] */
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

(async () => {
  const [which, out, durArg, ...times] = process.argv.slice(2);
  const dur = parseFloat(durArg || (which === 'intro' ? '3.0' : '6.5'));
  const fps = 30;
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 720, height: 1280 } });
  page.on('console', m => console.log('page:', m.text()));
  page.on('pageerror', e => { console.error('pageerror', e); process.exit(1); });
  await page.goto('file://' + path.join(__dirname, 'card.html'));
  await page.evaluate(() => window.ready);

  const grab = async t => {
    const url = await page.evaluate(([w, t]) => { window.render(w, t); return document.getElementById('c').toDataURL('image/png'); }, [which, t]);
    return Buffer.from(url.split(',')[1], 'base64');
  };

  if (out === 'stills') {
    for (const ts of times) fs.writeFileSync(`still_${which}_${ts}.png`, await grab(parseFloat(ts)));
  } else {
    const n = Math.round(dur * fps);
    const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-',
      '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '14',
      '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let i = 0; i < n; i++) {
      const buf = await grab(i / fps);
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    }
    ff.stdin.end();
    await new Promise(r => ff.on('close', r));
    console.log('wrote', out, n, 'frames');
  }
  await browser.close();
})();
