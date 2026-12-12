/* Shardstorm — platform bridge. The game runs in two places:
   - a browser: saves go to localStorage and vibration uses navigator.vibrate;
   - the Android app: it exposes window.AndroidHost, which saves to the app's
     own storage, drives the vibration motor and keeps the screen awake during
     a run. It calls SS.host.receive() with lifecycle messages (pause, resume,
     back). */
(function (SS) {
  'use strict';

  const SAVE_KEY = 'shardstorm-save-v1';
  const handlers = {};
  let overlay = null;
  let awake = null;

  // Map vibration lengths (ms) onto the native haptic styles.
  function hapticStyle(ms) {
    if (Array.isArray(ms)) return 'success';
    if (ms <= 8) return 'selection';
    if (ms <= 16) return 'light';
    if (ms <= 32) return 'medium';
    return 'heavy';
  }

  const bridge = window.AndroidHost || null;
  const call = (fn) => {
    try {
      return fn();
    } catch (e) {
      return null;
    }
  };

  const impl = bridge
    ? {
        load: () => call(() => bridge.loadSave()) || null,
        write: (json) => call(() => bridge.writeSave(json)),
        haptic: (ms) => call(() => bridge.haptic(hapticStyle(ms))),
        overlay: (open) => call(() => bridge.setOverlay(open)),
        awake: (on) => call(() => bridge.keepAwake(on)),
      }
    : {
        load: () => call(() => localStorage.getItem(SAVE_KEY)),
        write: (json) => call(() => localStorage.setItem(SAVE_KEY, json)),
        haptic: (ms) => {
          if (navigator.vibrate) call(() => navigator.vibrate(ms));
        },
        overlay: null,
        awake: null,
      };

  SS.host = {
    kind: bridge ? 'android' : 'browser',
    loadSave: () => impl.load(),
    writeSave: (json) => impl.write(json),
    haptic: (ms) => impl.haptic(ms),

    // Whether Android's back button belongs to the game (close a screen,
    // pause the run) rather than leaving the app.
    setOverlay(open) {
      if (!impl.overlay || open === overlay) return;
      overlay = open;
      impl.overlay(open);
    },

    // Keep the screen on while a run is being played.
    keepAwake(on) {
      if (!impl.awake || on === awake) return;
      awake = on;
      impl.awake(on);
    },

    on(name, fn) {
      handlers[name] = fn;
    },

    receive(msg) {
      const fn = msg && handlers[msg.t];
      if (fn) fn(msg);
    },
  };
})(window.SS = window.SS || {});
