# Mooted for Windows

An Electron shell around the real Mooted web client. It always loads https://mooted.app
directly, so the app always looks and behaves exactly like the web app and is updated whenever the website is.

## Why it loads the server instead of bundling `dist/`

- The client and the API ship together from the [`Mooted` folder](../Mooted) and change several times a day. A bundled client would drift from
  the server and break whenever an API changes, so every web change would need a new desktop release.
- The client uses relative URLs well beyond `/api` and `/ws` (`/uploads`, `/community-uploads`, `/note-uploads`,
  `/docs`, `/invite/…`, `/sw.js`, OAuth redirects). Serving `dist/` from a custom scheme would mean proxying all of
  them, rewriting `Origin` for the server's origin check, and working around `SameSite` on the session cookie
  for the websocket. Loading the server directly needs none of that: the `mooted_session` cookie and origin checks
  work as they do in a browser.
- Mooted is useless offline anyway; when the server can't be reached the app shows its own offline page with
  "Try again".

## Running

```powershell
npm install
npm start
```

The server is fixed to https://mooted.app (`SERVER_ORIGIN` in `src/main.js`); no setting, argument or environment
variable changes it. An address saved by 1.0.5 or older is ignored.
`MOOTED_DEBUG=1` logs notification and push-to-talk activity to the console.

Development runs use their own profile (`%APPDATA%\mooted-desktop-dev`), so they run next to the installed app
instead of taking it over, and never share its sign-in. To try auto-update in a development run, set
`MOOTED_UPDATE_URL` to a feed and put a `dev-app-update.yml` (`provider: generic`, `url: <feed>`) in this folder
(don't commit it).

## Building the installers

```powershell
npm run dist
```

This writes these files to `dist\`:

| File | What it is |
| --- | --- |
| `Mooted-Setup-<version>.exe` | The installer (NSIS, one click, per user, no admin rights). Send this to people. |
| `Mooted-Setup-<version>.msi` | The same installer wrapped in an MSI, for people or IT departments that want an `.msi`. |
| `latest.yml` + `Mooted-Setup-<version>.exe.blockmap` | The update feed, uploaded to the server together with the `.exe` (see below). |

Both installers install to `%LOCALAPPDATA%\Programs\mooted-desktop` and register `mooted://` links. The `.msi` only
runs the `.exe` inside it, so the installed app is the same. One difference: an MSI install doesn't show up in
**Settings → Apps** until the app has updated itself once (Windows drops the uninstall entry the wrapped installer
writes). Until then it is removed with `Uninstall Mooted.exe` in the install folder. The `.exe` has no such gap,
so prefer it unless someone needs an MSI.

Neither installer is code-signed, so Windows SmartScreen warns ("Windows protected your PC" → More info → Run anyway)
until a code-signing certificate is configured (`win.signtoolOptions` / `CSC_LINK` in electron-builder).

## Desktop integration

| Feature | How |
| --- | --- |
| Title bar | A slim 22px bar (`pages/titlebar.html`, `titlebar.js`, its own `titlebar-preload.js`) with the Mooted wordmark and Mooted's own minimise/maximise/close buttons (Windows' buttons forced a taller bar). It takes the colour of the top of the page, so colour themes carry over, and dims while the window isn't focused. The page itself is a `WebContentsView` below the bar; full screen hides the bar. Snap layouts no longer appear when hovering maximise; `Win+Z` still opens them. |
| Windows settings | The web client shows **User Settings → Windows settings** and **User Settings → Rich presence** when `window.mootedDesktop.settings` exists. Windows settings: open when Windows starts, start minimised, minimise to tray on close, hardware acceleration (needs a restart, offered there), global push-to-talk and updates. Rich presence: share what you're playing, the game found now, and hidden programs. The tray toggles and these pages stay in sync. |
| Rich presence | `src/games.js` runs one hidden PowerShell that lists programs with a window every 15 seconds. A program counts as a game if its `.exe` is in a known list or it sits in a game library (Steam `steamapps\common`, using the names from the `appmanifest` files, Epic, Xbox, Riot, GOG, EA, Ubisoft). The page reports it, with the icon from the game's `.exe` (`app.getFileIcon`) and the Steam app id (for store art), with `PUT /api/me/activity` every 2 minutes (`DELETE` when it stops), and friends and community members see "Playing X". *Share what you're playing* (User Settings → Rich presence) turns it off; *Not a game? Hide it* hides a wrongly detected program. |
| Game overlay | `src/overlay.js` and `src/pages/overlay.*`: a see-through, always-on-top window over the game in front, with the people in your call and new DMs and mentions. Nothing is put into the game, so a game in exclusive full screen covers it. Clicks go through to the game until the shortcut (Shift+F1, only taken while a game is in front) unlocks it for call buttons, replies and dragging. While it is on, `src/games.js` also checks the window in front every second. The page feeds it through `window.mootedDesktop.overlay`; it is off until turned on in **User Settings → Game overlay**. |
| Hardware acceleration | On by default; when turned off in Windows settings the app calls `app.disableHardwareAcceleration()` on its next start. |
| Update button | The web client shows a button next to the inbox when `window.mootedDesktop.updates` exists: click to check for updates; it turns green once one has downloaded and restarts Mooted into it. The tray menu does the same. |
| Tray, close to tray | Closing hides the window; the tray menu has Open, Start with Windows, Close to tray, push-to-talk, Reload, Quit. |
| Start with Windows | Login item, on by default for the installed app (tray menu or Windows settings to turn off). With *Start minimised* (default) it is started with `--hidden` and stays in the tray. |
| Single instance | A second launch focuses the running window and passes on any link. |
| Unread count | The web client already titles the page `(n) Mooted | …`; the window title shows it and a red overlay badge is drawn on the taskbar icon (redrawn when the window is shown again, since Windows drops it while hidden). Muted DMs don't count. |
| Notifications | The page's `mooted-message-notification` event (DMs and mentions) becomes a Windows toast with the sender's avatar, only while Mooted isn't focused, respecting Do Not Disturb and the web settings *Desktop notifications* and *Quiet hours* (sound settings don't matter: the server sends the event with `sound: false` when no sound should play). Toasts that time out stay in the Action Center. Clicking opens the DM or channel. The taskbar button flashes. |
| External links | Anything that isn't Mooted opens in the default browser (`github.com` stays in-app for account connections). |
| `mooted://` | `mooted://invite/CODE` (opens without reloading), `mooted://gift/CODE`, `mooted://channels/...`. Mooted web links passed on the command line work too. |
| Microphone and camera | Granted to https://mooted.app only. Because the permission is already granted, the web client's device lists (Voice & video) show device names straight away, and the chosen output device is applied with `setSinkId`. |
| Screen share | `getDisplayMedia` opens a Mooted-styled picker of screens and windows (`desktopCapturer`). |
| Global push-to-talk | When the account uses push-to-talk, a low-level hook (`uiohook-napi`) watches only that key (`pushToTalkKey`, including Mouse4/Mouse5) and replays press/release to the page while Mooted is in the background. |
| Window size and position | Saved in the settings file and restored if still on a connected display. |
| Spellcheck | Chromium's Windows spellchecker, plus a right-click menu with suggestions in text fields. |

Shortcuts: `F5`/`Ctrl+R` reload, `Ctrl+Shift+I` developer tools, `Ctrl +`/`Ctrl -`/`Ctrl 0` zoom, `F11` full screen.

## Auto-update

The web content updates itself (it is loaded from the server). The shell updates through `electron-updater` from a
plain folder on the Mooted server: https://mooted.app/desktop/ (`build.publish` in `package.json`).

- The installed app checks 15 seconds after starting and every 4 hours, and downloads new versions in the background.
- A downloaded update installs silently when Mooted quits, or straight away from the "update ready" notification or
  the tray item **Restart to update**. Nothing restarts by itself, so calls are never cut off.
- The tray shows **Check for updates (version x.y.z)**.
- `Mooted.exe --quit` closes the running app properly (and installs a downloaded update).
- Apps installed from the `.msi` update the same way (the update is the `.exe`).

### Server side

`../Mooted/server.js` serves `<data dir>/desktop` at `/desktop` (`MOOTED_DATA_DIR`, `data/` by default):
`latest.yml` with `Cache-Control: no-cache`, everything else cached for an hour, no directory listing,
no dotfiles. The folder doesn't exist until the first release is uploaded; until then `/desktop/latest.yml` is a 404
and the app just logs a failed check.

### Releasing a new version

```powershell
npm version 1.0.1 --no-git-tag-version   # installed apps only update to a higher version
npm run dist
```

Then publish it from the staff dashboard (https://mooted.app/mootedstaff/dashboard/account → **Apps** → **Windows**):
drop the four files from `dist\` (`Mooted-Setup-<version>.exe`, `.exe.blockmap`, `.msi` and `latest.yml`) and press
**Upload and publish**. The panel uploads them in 8 MB chunks (Cloudflare refuses bodies over 100 MB), and the server
checks the installer against `latest.yml` (size and sha512), refuses a version older than the live one, moves the
files into `<data dir>/desktop/` and writes `latest.yml` last. It keeps the live and the previous version (the old
blockmap lets apps download only what changed) and deletes older installers. Server code:
`../Mooted/src/desktop-releases-api.js`, panel: `../Mooted/src/staff-desktop-releases.jsx`.

Uploading by hand still works: put the `.exe`, `.blockmap` and `.msi` in `<data dir>/desktop/` first and `latest.yml` last.

https://mooted.app/download picks the new version up by itself: it reads `latest.yml`, and its buttons use
`/desktop/download` and `/desktop/download?format=msi`, which redirect to the current `.exe` and `.msi`. Those two
links are also the ones to send people.

Cloudflare doesn't cache `.yml` files by default and the server sends `no-cache` for `latest.yml`. If a cache rule
ever caches `/desktop/*`, purge `https://mooted.app/desktop/latest.yml` after uploading.

### Testing an update locally

`MOOTED_UPDATE_URL=<url>` points any build at another feed. For example: a second API on port 4174 with
`MOOTED_DATA_DIR` set to a folder whose `desktop\` held a 1.0.1 build; an installed 1.0.0 started with
`MOOTED_UPDATE_URL=http://localhost:4174/desktop/` downloaded it, and `Mooted.exe --quit` installed 1.0.1.

## Making your own version

Change `SERVER_ORIGIN` in `src/main.js` to your own server, and `name`, `productName`, `appId`, the icons and `build.publish` in
`package.json`. Otherwise your build keeps opening mooted.app and updates itself to the official app.

## Licence

[AGPL-3.0](LICENSE) only. The Mooted name and logo are not covered: use your own for a modified version. Report security problems
privately to contact@mooted.app.
