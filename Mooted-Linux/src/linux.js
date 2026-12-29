'use strict';
// Everything that works differently on Linux: starting at login, the app-menu entry and mooted:// links for the
// AppImage, and finding out whether the desktop has a system tray at all.
const {app} = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const {execFile} = require('node:child_process');
const {desktopEntry} = require('./desktop-entry');

const DESKTOP_FILE = 'mooted.desktop'; // must match "desktopName" in package.json: desktops use it to find the icon
const home = app.getPath('home');
const configHome = process.env.XDG_CONFIG_HOME || path.join(home, '.config');
const dataHome = process.env.XDG_DATA_HOME || path.join(home, '.local', 'share');

const isWayland = process.env.XDG_SESSION_TYPE === 'wayland' || (!process.env.XDG_SESSION_TYPE && Boolean(process.env.WAYLAND_DISPLAY));
// Set by the AppImage runtime to the .AppImage file itself; process.execPath is then a temporary mount.
const appImage = process.env.APPIMAGE && path.isAbsolute(process.env.APPIMAGE) ? process.env.APPIMAGE : null;
const executable = () => appImage || process.execPath;

function writeIfChanged(file, content) {
  try { if (fs.readFileSync(file).equals(Buffer.from(content))) return false; } catch {}
  fs.mkdirSync(path.dirname(file), {recursive: true});
  fs.writeFileSync(file, content);
  return true;
}
const run = (command, args) => new Promise(resolve => {
  execFile(command, args, {timeout: 4000}, (error, stdout) => resolve(error ? null : String(stdout)));
});

// ---- Start at login: a file in ~/.config/autostart, which every desktop reads.
const autostartFile = path.join(configHome, 'autostart', DESKTOP_FILE);
function launchAtLogin() {
  try { return !/^Hidden\s*=\s*true/mi.test(fs.readFileSync(autostartFile, 'utf8')); } catch { return false; }
}
function setLaunchAtLogin(enabled, minimised) {
  try {
    if (enabled) writeIfChanged(autostartFile, desktopEntry({executable: executable(), args: minimised ? ['--hidden'] : [], autostart: true}));
    else fs.rmSync(autostartFile, {force: true});
  } catch (error) {
    console.error('Could not change start at login:', error.message);
  }
}

// ---- App menu entry, icon and mooted:// links. The .deb installs these for everyone; an AppImage has no installer, so
// it adds them for this user. TryExec hides the entry again if the AppImage is deleted.
async function integrate(iconFile) {
  if (!appImage) return;
  try {
    const icon = path.join(dataHome, 'icons', 'hicolor', '512x512', 'apps', 'mooted.png');
    writeIfChanged(icon, fs.readFileSync(iconFile));
    const applications = path.join(dataHome, 'applications');
    const changed = writeIfChanged(path.join(applications, DESKTOP_FILE), desktopEntry({executable: appImage, args: ['%U'], icon}));
    if (changed) await run('update-desktop-database', [applications]);
    if (changed) await run('xdg-mime', ['default', DESKTOP_FILE, 'x-scheme-handler/mooted']);
  } catch (error) {
    console.error('Could not add Mooted to the app menu:', error.message);
  }
}
// mooted --remove-integration: undo the above and start at login.
function removeIntegration() {
  for (const file of [autostartFile, path.join(dataHome, 'applications', DESKTOP_FILE), path.join(dataHome, 'icons', 'hicolor', '512x512', 'apps', 'mooted.png')]) {
    try { fs.rmSync(file, {force: true}); } catch {}
  }
}

// ---- Tray. Some desktops (GNOME without the AppIndicator extension) have none. Hiding the window there would leave
// no way back to it, so ask the session bus whether anything shows tray icons.
async function hasTray() {
  const name = 'org.kde.StatusNotifierWatcher';
  const answers = [
    ['dbus-send', ['--session', '--print-reply', '--dest=org.freedesktop.DBus', '/org/freedesktop/DBus', 'org.freedesktop.DBus.NameHasOwner', 'string:' + name]],
    ['gdbus', ['call', '--session', '--dest', 'org.freedesktop.DBus', '--object-path', '/org/freedesktop/DBus', '--method', 'org.freedesktop.DBus.NameHasOwner', name]],
    ['busctl', ['--user', 'call', 'org.freedesktop.DBus', '/org/freedesktop/DBus', 'org.freedesktop.DBus', 'NameHasOwner', 's', name]],
  ];
  for (const [command, args] of answers) {
    const reply = await run(command, args);
    if (reply !== null) return /\btrue\b/.test(reply);
  }
  return false;
}

module.exports = {isWayland, appImage, launchAtLogin, setLaunchAtLogin, integrate, removeIntegration, hasTray};
