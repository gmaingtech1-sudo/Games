/* Thumbnails and channel art, rendered by the same studio as the videos.
   Usage: node art.js            (needs the repository served on :8123)
   Writes ../thumbs/<id>.jpg and ../img/avatar.png, ../img/banner.jpg. */
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

const BASE = process.env.BASE_URL || 'http://localhost:8123';
const ROOT = path.join(__dirname, '..');
const IDS = ['sun', 'jupiter', 'saturn', 'lineup', 'blackhole', 'trailer', 'earthrings', 'olympus', 'pluto'];

async function studioPage(browser, id, w, h, dpr) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/yourtube/studio/space/?v=${id}`);
  await page.waitForFunction(() => window.studio && window.studio.ready, null, { timeout: 600000 });
  return { ctx, page };
}

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  fs.mkdirSync(path.join(ROOT, 'thumbs'), { recursive: true });
  fs.mkdirSync(path.join(ROOT, 'img'), { recursive: true });
  const only = process.argv.slice(2);

  for (const id of IDS) {
    if (only.length && !only.includes(id)) continue;
    const land = id === 'trailer';
    const { ctx, page } = await studioPage(browser, id, land ? 640 : 360, land ? 360 : 640, 2);
    await page.evaluate(() => { const v = window.studio; v.thumb(true); });
    const t = await page.evaluate(() => {
      // the video's chosen thumbnail moment
      return window.studio.thumbT;
    });
    await page.evaluate((tt) => window.studio.render(tt), t);
    await page.screenshot({ path: path.join(ROOT, 'thumbs', `${id}.jpg`), type: 'jpeg', quality: 86 });
    console.log(`  thumbs/${id}.jpg`);
    await ctx.close();
  }

  if (!only.length || only.includes('art')) {
    // YouTube banner: 2560 x 1440, with the important part in the middle 1546 x 423.
    const { ctx, page } = await studioPage(browser, 'saturn', 1280, 720, 2);
    // Website header: Saturn up and to the right, clear of the channel name.
    await page.evaluate(() => { window.studio.thumb(true, ''); window.studio.shift = [330, -60]; window.studio.render(30.5); });
    await page.screenshot({ path: path.join(ROOT, 'img', 'hero.jpg'), type: 'jpeg', quality: 84 });
    console.log('  img/hero.jpg');
    // Banner: the name on the left and Saturn on the right, both inside the part every device shows
    // (x 253-1027, y 254-466 in this 1280 x 720 page).
    await page.addStyleTag({ content: `
      #brand { position: fixed; left: 286px; top: 50%; transform: translateY(-50%); color: #fff; font-family: 'Inter Display', Inter, sans-serif; text-shadow: 0 4px 30px rgba(0,0,0,0.9); }
      #brand i { display: block; font: 700 13px Inter, sans-serif; font-style: normal; letter-spacing: 0.32em; text-transform: uppercase; color: #FFC861; }
      #brand b { display: block; margin-top: 8px; font-size: 60px; line-height: 1; font-weight: 900; letter-spacing: -0.025em; }
      #brand span { display: block; margin-top: 12px; font: 500 21px/1.35 Inter, sans-serif; color: rgba(255,255,255,0.85); }` });
    await page.evaluate(() => {
      const d = document.createElement('div');
      d.id = 'brand';
      d.innerHTML = '<i>New every week</i><b>Space To Scale</b><span>The universe at its real size</span>';
      document.body.append(d);
      window.studio.shift = [212, 0];
      window.studio.render(30.5);
    });
    await page.screenshot({ path: path.join(ROOT, 'img', 'banner.jpg'), type: 'jpeg', quality: 88 });
    console.log('  img/banner.jpg');
    await ctx.close();

    // Avatar: the logo, 800 x 800.
    const actx = await browser.newContext({ viewport: { width: 400, height: 400 }, deviceScaleFactor: 2 });
    const ap = await actx.newPage();
    const svg = fs.readFileSync(path.join(ROOT, 'img', 'logo.svg'), 'utf8');
    await ap.setContent(`<body style="margin:0;background:#0B1230">${svg.replace('<svg ', '<svg width="400" height="400" ')}</body>`);
    await ap.screenshot({ path: path.join(ROOT, 'img', 'avatar.png') });
    console.log('  img/avatar.png');
    await actx.close();
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
