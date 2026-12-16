/* Virtual time for frame-perfect recording.
   Injected into a page before any of its scripts run. Until
   __vt.freeze() is called, time runs normally so the page can load. After
   that, time only moves when the recorder calls __vt.step(ms): timers,
   requestAnimationFrame, performance.now(), Date and CSS/Web animations all
   advance by exactly one video frame, however long the screenshot takes. */
(() => {
  const W = window;
  const RAF = W.requestAnimationFrame.bind(W);
  const SI = W.setInterval.bind(W);
  const perfNow = performance.now.bind(performance);
  const RealDate = Date;
  const dateOffset = RealDate.now() - perfNow();

  let frozen = false;
  let vt = 0;
  const now = () => (frozen ? vt : perfNow());

  performance.now = now;
  const vDateNow = () => Math.floor(dateOffset + now());
  function VDate(...a) {
    if (!new.target) return new RealDate(vDateNow()).toString();
    return a.length ? new RealDate(...a) : new RealDate(vDateNow());
  }
  VDate.prototype = RealDate.prototype;
  VDate.now = vDateNow;
  VDate.UTC = RealDate.UTC;
  VDate.parse = RealDate.parse;
  W.Date = VDate;

  /* requestAnimationFrame */
  let rafs = new Map();
  let rafSeq = 0;
  let batch = null;
  W.requestAnimationFrame = (cb) => { const id = ++rafSeq; rafs.set(id, cb); return id; };
  W.cancelAnimationFrame = (id) => { rafs.delete(id); if (batch) batch.delete(id); };
  function runRafs() {
    batch = rafs;
    rafs = new Map();
    const t = now();
    for (const [id, cb] of batch) {
      if (!batch.has(id)) continue;
      try { cb(t); } catch (e) { console.error(e); }
    }
    batch = null;
  }
  (function pump() { if (!frozen) runRafs(); RAF(pump); })();

  /* setTimeout / setInterval */
  const timers = new Map();
  let tSeq = 0;
  let inTimer = false;
  function addTimer(cb, ms, args, repeat) {
    const id = ++tSeq;
    ms = Math.max(0, Number(ms) || 0);
    if (repeat) ms = Math.max(ms, 4);
    timers.set(id, { cb, ms, args, repeat, due: now() + Math.max(ms, inTimer ? 1 : 0), seq: id });
    return id;
  }
  W.setTimeout = (cb, ms, ...args) => addTimer(cb, ms, args, false);
  W.setInterval = (cb, ms, ...args) => addTimer(cb, ms, args, true);
  W.clearTimeout = W.clearInterval = (id) => { timers.delete(id); };
  function runTimers(upTo) {
    for (let guard = 0; guard < 20000; guard++) {
      let best = null;
      let bestId = 0;
      for (const [id, t] of timers) {
        if (t.due <= upTo && (!best || t.due < best.due || (t.due === best.due && t.seq < best.seq))) { best = t; bestId = id; }
      }
      if (!best) return;
      if (frozen) vt = Math.max(vt, best.due);
      if (best.repeat) { best.due += best.ms; best.seq = ++tSeq; } else timers.delete(bestId);
      inTimer = true;
      try {
        if (typeof best.cb === 'function') best.cb(...best.args);
        else (0, eval)(String(best.cb));
      } catch (e) { console.error(e); }
      inTimer = false;
    }
  }
  SI(() => { if (!frozen) runTimers(perfNow()); }, 4);

  /* CSS transitions/animations and element.animate() */
  const owned = new WeakSet();
  function advanceAnimations(ms) {
    for (const a of document.getAnimations()) {
      if (!owned.has(a)) {
        if (a.playState !== 'running') continue;
        owned.add(a);
        a.pause();
        a.currentTime = 0;
      }
      if (a.playState !== 'paused') continue;
      const next = (a.currentTime || 0) + ms * (a.playbackRate || 1);
      let end = Infinity;
      try { end = a.effect ? a.effect.getComputedTiming().endTime : Infinity; } catch (e) { /* ignore */ }
      if (isFinite(end) && next >= end) {
        owned.delete(a);
        try { a.finish(); } catch (e) { a.currentTime = end; }
      } else {
        a.currentTime = next;
      }
    }
  }

  W.__vt = {
    freeze() { if (!frozen) { vt = perfNow(); frozen = true; } },
    step(ms) {
      const target = vt + ms;
      runTimers(target);
      vt = target;
      advanceAnimations(ms);
      runRafs();
    },
    get time() { return now(); },
  };
})();
