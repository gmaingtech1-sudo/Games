/* Nicko Pay — platform bridge. The game runs in two places:
   - a browser: the save goes to localStorage and vibration uses navigator.vibrate;
   - the Android app: it exposes window.AndroidHost, which saves to the app's
     own storage and drives the vibration motor. The app calls
     NP.host.receive() with lifecycle messages (pause, resume, back). */
(function (NP) {
  'use strict';

  const SAVE_KEY = 'nicko-pay-save-v1';
  const handlers = {};

  function hapticStyle(ms) {
    if (Array.isArray(ms)) return 'success';
    if (ms <= 6) return 'selection';
    if (ms <= 12) return 'light';
    if (ms <= 30) return 'medium';
    return 'heavy';
  }

  function androidHost(bridge) {
    const call = (fn) => { try { return fn(); } catch (e) { return null; } };
    return {
      native: true,
      load: () => call(() => bridge.loadSave()) || null,
      write: (json) => call(() => bridge.writeSave(json)),
      clear: () => call(() => bridge.clearSave()),
      haptic: (ms) => call(() => bridge.haptic(hapticStyle(ms))),
      overlay: (open) => call(() => bridge.setOverlay(!!open)),
    };
  }

  function browserHost() {
    return {
      native: false,
      load: () => { try { return localStorage.getItem(SAVE_KEY); } catch (e) { return null; } },
      write: (json) => { try { localStorage.setItem(SAVE_KEY, json); } catch (e) { /* storage may be blocked */ } },
      clear: () => { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ } },
      haptic: (ms) => {
        if (!navigator.vibrate) return;
        try { navigator.vibrate(ms); } catch (e) { /* ignore */ }
      },
      overlay: () => {},
    };
  }

  const impl = window.AndroidHost ? androidHost(window.AndroidHost) : browserHost();

  NP.host = {
    native: impl.native,
    load() {
      const raw = impl.load();
      if (!raw) return null;
      try { return JSON.parse(raw); } catch (e) { return null; }
    },
    save(data) { impl.write(JSON.stringify(data)); },
    clear() { impl.clear(); },
    haptic(ms) { if (NP.settings && NP.settings.haptics === false) return; impl.haptic(ms); },
    // Tells Android whether the back button belongs to the game right now.
    overlay(open) { impl.overlay(open); },
    on(type, fn) { (handlers[type] = handlers[type] || []).push(fn); },
    receive(msg) {
      (handlers[msg && msg.t] || []).forEach((fn) => { try { fn(msg); } catch (e) { console.error(e); } });
    },
  };

  // A browser tab gets the same lifecycle messages from the page itself.
  if (!impl.native) {
    document.addEventListener('visibilitychange', () => {
      NP.host.receive({ t: document.hidden ? 'pause' : 'resume' });
    });
  }
})(window.NP = window.NP || {});
