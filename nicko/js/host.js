/* What NICKO can reach on the device it runs on.
 *
 * Inside the Android app, window.AndroidHost (MainActivity.Bridge) gives
 * native speech recognition and text-to-speech, phone actions (dialer,
 * messages, alarms, calendar, maps, apps, torch, volume...), contacts and
 * real notifications for timers and reminders. The app answers async calls
 * and sends events through window.NickoHost.receive(message).
 *
 * In a browser (or installed to an iPhone home screen) the Web Speech API is
 * used where the browser has it, and phone actions are not offered.
 */
window.Host = (() => {
  'use strict';
  const A = window.AndroidHost || null;
  const native = !!A;
  const listeners = {};
  const on = (t, fn) => { (listeners[t] = listeners[t] || []).push(fn); };
  const emit = (t, m) => { for (const fn of listeners[t] || []) try { fn(m); } catch (e) { console.error(e); } };
  const pending = new Map();
  let seq = 0;

  // Native -> page. Every message has a type t.
  window.NickoHost = {
    receive(m) {
      if (!m || !m.t) return;
      if (m.t === 'reply') {
        const p = pending.get(m.id);
        if (!p) return;
        pending.delete(m.id);
        if (m.ok) p.resolve(m.data); else p.reject(new Error(m.error || 'That did not work.'));
        return;
      }
      if (m.t === 'back') return handleBack();
      emit(m.t, m);
    }
  };

  // Native calls that answer later (permission prompts): AndroidHost.name(id, ...args).
  function ask(name, ...args) {
    return new Promise((resolve, reject) => {
      const id = ++seq;
      pending.set(id, { resolve, reject });
      try { A[name](id, ...args); } catch (e) { pending.delete(id); reject(e); }
    });
  }
  // Native calls that answer at once with '' for done, or a reason it failed.
  function act(name, ...args) {
    let r;
    try { r = A[name](...args); } catch (e) { r = 'This phone could not do that.'; }
    if (r) throw new Error(r);
    return 'done';
  }

  /* ---------- back button ---------- */
  let backHandler = () => false;
  function handleBack() {
    let handled = false;
    try { handled = !!backHandler(); } catch {}
    if (!handled && A) A.exitApp();
  }

  /* ---------- speech in ---------- */
  const speech = { available: false, start() {}, stop() {} };
  if (native) {
    speech.available = !!A.speechAvailable();
    speech.start = () => A.startListening();
    speech.stop = () => A.stopListening();
  } else {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) {
      speech.available = true;
      let rec = null;
      speech.start = () => {
        if (rec) return;
        rec = new SR();
        rec.lang = navigator.language || 'en-GB';
        rec.interimResults = true;
        rec.continuous = false;
        rec.onstart = () => emit('listen', { state: 'listening' });
        rec.onresult = e => {
          let interim = '', final = '';
          for (let i = e.resultIndex; i < e.results.length; i++) {
            const r = e.results[i];
            if (r.isFinal) final += r[0].transcript; else interim += r[0].transcript;
          }
          if (final) emit('final', { text: final });
          else if (interim) emit('partial', { text: interim });
        };
        rec.onerror = e => emit('listenError', { code: e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'denied' : e.error === 'no-speech' ? 'nomatch' : 'other' });
        rec.onend = () => { rec = null; emit('listen', { state: 'idle' }); };
        try { rec.start(); } catch { rec = null; emit('listen', { state: 'idle' }); }
      };
      speech.stop = () => { try { rec && rec.stop(); } catch {} };
    }
  }

  /* ---------- speech out ---------- */
  const tts = { available: false, speak() {}, stop() {} };
  if (native) {
    // The engine starts up asynchronously; 'tts' {ready} says when it can talk.
    tts.available = !!A.ttsAvailable();
    on('tts', m => { if (m.ready) tts.available = true; });
    tts.speak = text => A.speak(String(text));
    tts.stop = () => A.stopSpeaking();
  } else if (window.speechSynthesis && window.SpeechSynthesisUtterance) {
    tts.available = true;
    tts.speak = text => {
      const u = new SpeechSynthesisUtterance(String(text));
      u.lang = navigator.language || 'en-GB';
      u.onstart = () => emit('speak', { state: 'speaking' });
      u.onend = u.onerror = () => { if (!speechSynthesis.speaking) emit('speak', { state: 'idle' }); };
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    };
    tts.stop = () => { speechSynthesis.cancel(); emit('speak', { state: 'idle' }); };
  }

  /* ---------- phone actions (Android app only) ---------- */
  const phone = native ? {
    dial: number => act('dial', String(number)),
    sms: (number, body) => act('sms', String(number), String(body || '')),
    email: (to, subject, body) => act('email', String(to || ''), String(subject || ''), String(body || '')),
    alarm: (hour, minute, label, days) => act('setAlarm', hour | 0, minute | 0, String(label || ''), JSON.stringify(days || [])),
    calendar: (title, startMs, endMs, allDay, location, notes) => act('addEvent', String(title), startMs, endMs, !!allDay, String(location || ''), String(notes || '')),
    maps: (query, navigate, mode) => act('maps', String(query), !!navigate, String(mode || '')),
    openApp: name => { const r = A.openApp(String(name)); const o = JSON.parse(r); if (!o.ok) throw new Error(o.error); return o; },
    openUrl: url => act('openUrl', String(url)),
    share: text => act('share', String(text)),
    torch: on => act('torch', !!on),
    music: query => act('playMusic', String(query)),
    volume: percent => act('setVolume', Math.round(percent)),
    settings: page => act('openSettings', String(page)),
    status: () => JSON.parse(A.phoneStatus()),
    contacts: name => ask('findContacts', String(name))
  } : null;

  /* ---------- notifications for timers and reminders ---------- */
  // In the Android app they are real alarms that ring even with NICKO closed.
  // In a browser (a PC, mostly) NICKO has to stay open, but a notification
  // pops up when its window is minimised or behind other windows.
  const webNotify = !native && 'Notification' in window;
  const alerts = {
    supported: native || webNotify,
    whenClosed: native,
    // [{id, at (ms), title, text}] - replaces everything scheduled before (Android only).
    sync(list) { if (native) try { A.syncAlerts(JSON.stringify(list)); } catch {} },
    permission() { return native ? !!A.notifyPermission() : webNotify && Notification.permission === 'granted'; },
    blocked() { return webNotify && Notification.permission === 'denied'; },
    request() {
      if (native) return ask('requestNotifyPermission');
      if (!webNotify) return Promise.resolve(false);
      try { return Promise.resolve(Notification.requestPermission()).then(p => p === 'granted', () => false); } catch { return Promise.resolve(false); }
    },
    // Shows one now; the Android app posts its own from the alarm instead.
    show(title, text) {
      if (native || !alerts.permission()) return;
      const opts = { body: text, icon: 'icons/icon-192.png', tag: 'nicko-' + Date.now(), requireInteraction: true };
      try {
        const n = new Notification(title, opts);
        n.onclick = () => { try { window.focus(); } catch {} n.close(); };
      } catch {
        // Some browsers (Chrome on Android) only allow them through a service worker.
        if (navigator.serviceWorker) navigator.serviceWorker.getRegistration().then(r => r && r.showNotification(title, opts)).catch(() => {});
      }
    }
  };

  function vibrate(pattern) {
    if (native) { try { A.vibrate(JSON.stringify(pattern)); } catch {} return; }
    try { navigator.vibrate && navigator.vibrate(pattern); } catch {}
  }

  return {
    native, on, speech, tts, phone, alerts, vibrate,
    onBack(fn) { backHandler = fn; },
    // android (the app), ios, mobile (a phone browser) or desktop (a PC or Mac)
    platform: native ? 'android' : /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) ? 'ios'
      : /Android|Mobile/.test(navigator.userAgent) ? 'mobile' : 'desktop'
  };
})();
