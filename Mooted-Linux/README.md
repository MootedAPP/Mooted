# Mooted for Linux

The Linux version of the Mooted desktop app: an Electron shell around https://mooted.app, so it always looks and behaves
like the web app and is updated whenever the website is. It is a sibling of Mooted for Windows and shares most of its code;
the Linux-only parts are `src/linux.js`, `src/desktop-entry.js` and `src/games.js`.

## Building

Packages have to be built on Linux. The easy way is GitHub: every change to this folder on `main` runs `.github/workflows/linux.yml`, which
builds both packages, installs them and opens them. Open the repository's **Actions** tab, pick the latest run and download
**Mooted-Linux** at the bottom. On a Linux computer: `npm ci`, then `npm run dist`.

| File | What it is |
| --- | --- |
| `Mooted-Linux-<version>.AppImage` | Runs on nearly every 64-bit distro (Fedora, Arch, openSUSE, Ubuntu…). Nothing to install. |
| `Mooted-Linux-<version>.deb` | Installs on Debian, Ubuntu, Mint, Pop!_OS and similar. |
| `latest-linux.yml` | The update feed installed apps check. |

## Releasing a new version

1. Raise `version` in `package.json` and `package-lock.json`, and push.
2. Download and unzip **Mooted-Linux** from the Actions run.
3. In Mooted, open Staff dashboard › Desktop app › Linux and drop in all three files.

Installed apps check for updates 15 seconds after starting and every 4 hours. The AppImage replaces its own file. The .deb
installs only when the user asks for it, because the system asks for their password.

## What differs from Windows

- **Tray:** GNOME has no tray without the AppIndicator extension (Ubuntu includes it). Without a tray, closing the window quits
  Mooted instead of hiding it.
- **Wayland:** apps can't see keys pressed in other apps, so push-to-talk only works while Mooted is in front. Screen sharing uses
  the desktop's own picker.
- **Computer audio** can't be shared with a screen; Electron doesn't support it on Linux.
- **Game overlay:** Windows only. Wayland, which most distros now use, doesn't let an app see which window is in front or place
  one over a game.
- **Start at login** is `~/.config/autostart/mooted.desktop`.
- **AppImage:** adds itself to the app menu for the current user. `./Mooted-Linux-<version>.AppImage --remove-integration` undoes it.

Development: `npm install`, `npm start` (own profile, `~/.config/mooted-desktop-dev`), `npm test`. `MOOTED_DEBUG=1` prints what the
app is doing.

## Making your own version

Change `SERVER_ORIGIN` in `src/main.js` to your own server, and the names, `appId`, icons and `build.publish` in `package.json`.
Otherwise your build keeps opening mooted.app and updates itself to the official app.

## Licence

[AGPL-3.0](LICENSE) only. The Mooted name and logo are not covered: use your own for a modified version. Report security problems
privately to contact@mooted.app.
