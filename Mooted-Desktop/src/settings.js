'use strict';
// Small JSON settings store in the app's userData folder.
const fs = require('node:fs');
const path = require('node:path');
const {app} = require('electron');

const defaults = {
  closeToTray: true,
  globalPushToTalk: true,
  trayHintShown: false,
  autoLaunchInitialised: false,
  // Windows settings in the web client (mootedDesktop.settings).
  startMinimised: true,
  hardwareAcceleration: true,
  shareActivity: true,
  ignoredGames: [],
  // Game overlay (overlay.js).
  overlay: false,
  overlayVoice: true,
  overlaySpeakingOnly: false,
  overlayMessages: true,
  overlayOpacity: 85,
  overlayCorner: 'top-right',
  overlayKey: 'Shift+F1',
  overlayVoicePlace: null,
  overlayGames: [],
  overlayOffGames: [],
  window: null,
};

let cache = null;
const file = () => path.join(app.getPath('userData'), 'desktop-settings.json');

function load() {
  if (cache) return cache;
  try {
    cache = {...defaults, ...JSON.parse(fs.readFileSync(file(), 'utf8'))};
    delete cache.server; // saved by versions up to 1.0.5, which let the server be changed
  } catch {
    cache = {...defaults};
  }
  return cache;
}

let saveTimer = null;
function writeNow() {
  clearTimeout(saveTimer);
  saveTimer = null;
  try {
    fs.mkdirSync(path.dirname(file()), {recursive: true});
    const tmp = file() + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(cache, null, 2));
    fs.renameSync(tmp, file());
  } catch (error) {
    console.error('Could not save desktop settings:', error.message);
  }
}

function get(key) { return load()[key]; }
function set(patch, {immediate = true} = {}) {
  Object.assign(load(), patch);
  if (immediate) writeNow();
  else if (!saveTimer) saveTimer = setTimeout(writeNow, 800);
}

module.exports = {get, set, flush: writeNow};
