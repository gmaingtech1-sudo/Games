/* The Magic Ruby — part three: Chapters 15 to 20 and the Epilogue. */
(() => {
  'use strict';
  const C = MR.chapters;
  const last = C[C.length - 1];
  last.scenes.push(async (E) => {
    E.bg('black', { music: 'calm' });
    await E.card('<div class="gem"></div><div class="heading">To be continued…</div><div class="rule"></div><div class="verse">Chapters 13 to 20 and the Epilogue are on their way.</div>', { min: 1200 });
  });
})();
