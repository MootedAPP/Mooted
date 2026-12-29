'use strict';
// Text of a .desktop file (freedesktop.org Desktop Entry Specification).

// Exec= has two layers of escaping: the argument is quoted for the shell-like Exec syntax, then the whole value is a
// desktop-entry string, where a backslash is doubled. % starts a field code.
function execArg(value) {
  if (/^%[uUfF]$/.test(value) || /^[A-Za-z0-9_\-./:=@+,]+$/.test(value)) return value;
  return '"' + value.replace(/[\\"`$]/g, '\\$&').replace(/%/g, '%%').replace(/\\/g, '\\\\') + '"';
}
const text = value => String(value).replace(/\\/g, '\\\\').replace(/[\r\n]+/g, ' ');

function desktopEntry({executable, args = [], icon = 'mooted', autostart = false}) {
  return [
    '[Desktop Entry]',
    'Type=Application',
    'Name=Mooted',
    'GenericName=Chat',
    'Comment=Chat, call and hang out with friends and communities',
    `Exec=${[executable, ...args].map(execArg).join(' ')}`,
    `TryExec=${text(executable)}`,
    `Icon=${text(icon)}`,
    'Terminal=false',
    'StartupWMClass=mooted',
    ...(autostart
      ? ['X-GNOME-Autostart-enabled=true']
      : ['Categories=Network;InstantMessaging;Chat;', 'MimeType=x-scheme-handler/mooted;']),
    '',
  ].join('\n');
}

module.exports = {desktopEntry, execArg};
