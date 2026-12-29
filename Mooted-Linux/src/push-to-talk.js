'use strict';
// Global push-to-talk. The web client listens for keydown/keyup (event.code) and mouse side buttons on its own
// window, which only works while Mooted is focused. Here a low-level hook watches just the one configured key
// and forwards press/release to the page while Mooted is NOT focused (when it is focused the page sees the key itself).
// The hook uses X11. Wayland does not let apps see keys pressed in other apps, so there it stays off.
const {isWayland} = require('./linux');
let uiohook = null;
let UiohookKey = null;
try {
  if (!isWayland) ({uIOhook: uiohook, UiohookKey} = require('uiohook-napi'));
} catch (error) {
  console.error('Global push-to-talk unavailable:', error.message);
}

// KeyboardEvent.code -> uiohook keycode
function keycodeFor(code) {
  if (!UiohookKey || !code) return null;
  const aliases = {
    ControlLeft: 'Ctrl', ControlRight: 'CtrlRight', AltLeft: 'Alt', AltRight: 'AltRight',
    ShiftLeft: 'Shift', ShiftRight: 'ShiftRight', MetaLeft: 'Meta', MetaRight: 'MetaRight',
  };
  let name = aliases[code] || code;
  if (/^Key[A-Z]$/.test(code)) name = code.slice(3);
  else if (/^Digit[0-9]$/.test(code)) name = code.slice(5);
  return Object.prototype.hasOwnProperty.call(UiohookKey, name) ? UiohookKey[name] : null;
}

// uiohook mouse buttons: 1 left, 2 right, 3 middle, 4 back, 5 forward
const mouseButtonFor = code => (code === 'Mouse4' ? 4 : code === 'Mouse5' ? 5 : null);

function createPushToTalk({shouldForward, send, debug = () => {}}) {
  let code = null;
  let keycode = null;
  let mouseButton = null;
  let running = false;
  let held = false;

  const press = () => { debug('ptt press', {held, forward: shouldForward()}); if (!held && shouldForward()) { held = true; send({type: 'down', code}); } };
  const release = () => { if (held) { held = false; send({type: 'up', code}); } };

  if (uiohook) {
    uiohook.on('keydown', e => { if (keycode !== null && e.keycode === keycode) press(); });
    uiohook.on('keyup', e => { if (keycode !== null && e.keycode === keycode) release(); });
    uiohook.on('mousedown', e => { if (mouseButton !== null && e.button === mouseButton) press(); });
    uiohook.on('mouseup', e => { if (mouseButton !== null && e.button === mouseButton) release(); });
  }

  function start() {
    if (running || !uiohook) return;
    try { uiohook.start(); running = true; debug('ptt hook started'); } catch (error) { console.error('Could not start push-to-talk hook:', error.message); }
  }
  function stop() {
    release();
    if (!running) return;
    try { uiohook.stop(); } catch {}
    running = false;
  }

  return {
    available: Boolean(uiohook),
    // key: KeyboardEvent.code or Mouse4/Mouse5; null disables the hook entirely.
    configure(nextCode) {
      if (nextCode === code && (running || !nextCode)) return;
      release();
      code = nextCode || null;
      keycode = mouseButtonFor(code) ? null : keycodeFor(code);
      mouseButton = mouseButtonFor(code);
      debug('ptt configure', {code, keycode, mouseButton});
      if (keycode !== null || mouseButton !== null) start(); else stop();
    },
    release,
    stop,
    get active() { return running; },
    get key() { return code; },
  };
}

module.exports = {createPushToTalk, keycodeFor};
