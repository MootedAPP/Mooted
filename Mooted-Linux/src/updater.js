'use strict';
// Auto-update for the installed app (electron-updater, generic feed at https://mooted.app/desktop/; see "publish" in package.json).
// Updates download in the background and install when Mooted quits, or straight away from the tray or the
// "update ready" notification. Nothing restarts on its own, so a running call is never cut off.
// The AppImage replaces its own file. The .deb is installed with the system's password prompt, so it only installs when
// the user asks for it, never while quitting.
const {app, Notification} = require('electron');

const CHECK_EVERY_MS = 4 * 60 * 60 * 1000;
const FIRST_CHECK_DELAY_MS = 15 * 1000;

function createUpdater({icon, debug = () => {}, onChange = () => {}, beforeInstall = () => {}}) {
  // upToDate: the last check found nothing newer (the in-app update button shows a tick for a moment).
  const state = {status: 'idle', version: null, error: null, enabled: false, upToDate: false, current: app.getVersion()};
  const set = patch => { Object.assign(state, patch); onChange({...state}); };

  // Development runs have no app-update.yml; MOOTED_UPDATE_URL points any build at a generic feed (used for testing).
  const feedOverride = process.env.MOOTED_UPDATE_URL;
  if (!app.isPackaged && !feedOverride) return {state, check() {}, install() {}};

  const isAppImage = Boolean(process.env.APPIMAGE);
  let autoUpdater;
  try {
    // Chosen by how this copy was started, not by the package-type file inside it: both packages are built from one folder,
    // so an AppImage can carry the .deb's.
    const updaters = require('electron-updater');
    autoUpdater = isAppImage ? new updaters.AppImageUpdater() : updaters.autoUpdater;
  } catch (error) {
    console.error('Auto-update unavailable:', error.message);
    return {state, check() {}, install() {}};
  }

  if (feedOverride) {
    autoUpdater.setFeedURL({provider: 'generic', url: feedOverride});
    if (!app.isPackaged) autoUpdater.forceDevUpdateConfig = true;
  }
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = isAppImage;
  autoUpdater.logger = {info: m => debug('update', m), warn: m => debug('update warn', m), error: m => console.error('[update]', m), debug: () => {}};

  let manual = false, quiet = false;
  let readyNotification = null;
  let notified = null;

  autoUpdater.on('checking-for-update', () => set({status: 'checking', error: null, upToDate: false}));
  autoUpdater.on('update-not-available', () => {
    set({status: 'idle', upToDate: true});
    if (manual && !quiet && Notification.isSupported()) new Notification({title: 'Mooted is up to date', body: `You have the latest version (${app.getVersion()}).`, icon, silent: true}).show();
    manual = false;
  });
  autoUpdater.on('update-available', info => set({status: 'downloading', version: info.version}));
  autoUpdater.on('download-progress', progress => debug('update progress', Math.round(progress.percent) + '%'));
  autoUpdater.on('update-downloaded', info => {
    set({status: 'ready', version: info.version});
    manual = false;
    if (notified === info.version || !Notification.isSupported()) return;
    notified = info.version;
    // Kept in a variable: a notification nobody references can be garbage-collected, and its click lost.
    const notification = readyNotification = new Notification({
      title: 'Mooted update ready',
      body: isAppImage ? `Version ${info.version} installs when you quit Mooted. Click to restart now.` : `Click to install version ${info.version} and restart. Your computer will ask for your password.`,
      icon, silent: true,
    });
    notification.on('click', () => install());
    notification.show();
  });
  autoUpdater.on('error', error => {
    console.error('[update] failed:', error?.message || error);
    set({status: state.status === 'ready' ? 'ready' : 'idle', error: String(error?.message || error)});
    if (manual && !quiet && Notification.isSupported()) new Notification({title: 'Could not check for updates', body: 'Mooted will try again later.', icon, silent: true}).show();
    manual = false;
  });

  // quiet: the request came from the in-app update button, which shows the result itself (no notification).
  function check({userInitiated = false, quiet: silent = false} = {}) {
    if (state.status === 'checking' || state.status === 'downloading') return;
    if (state.status === 'ready') { if (userInitiated) install(); return; }
    manual = userInitiated;
    quiet = silent;
    autoUpdater.checkForUpdates().catch(() => {});
  }

  function install() {
    if (state.status !== 'ready') return;
    beforeInstall();
    setImmediate(() => autoUpdater.quitAndInstall(true, true));
  }

  set({enabled: true});
  setTimeout(() => check(), FIRST_CHECK_DELAY_MS);
  setInterval(() => check(), CHECK_EVERY_MS).unref?.();
  return {state, check, install};
}

module.exports = {createUpdater};
