/* Records one Space To Scale video: VIDEO=<id> node record.js scenes/space.js out.mp4 */
const video = process.env.VIDEO || 'sun';
const landscape = video === 'trailer';

module.exports = {
  name: video,
  path: 'yourtube/studio/space',
  query: `?v=${video}`,
  viewport: landscape ? [640, 360] : [360, 640],
  dpr: 2,
  touch: false,
  async prepare(r) {
    await r.page.waitForFunction(() => window.studio && window.studio.ready, null, { timeout: 600000 });
    return { seconds: await r.eval(() => window.studio.duration) };
  },
  async onFrame(r) {
    await r.eval((t) => window.studio.render(t), r.t);
  },
};
