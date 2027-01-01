<p align="center">
  <a href="https://mooted.app">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="images/logo-white.png">
      <img alt="Mooted" src="images/logo-purple.png" width="320">
    </picture>
  </a>
</p>

<h3 align="center">Free chat for your friends, groups and communities</h3>

<p align="center">
  <a href="https://mooted.app/invite/mooted"><img alt="Mooted Central" src="https://img.shields.io/badge/Mooted%20Central-5247E6?style=for-the-badge"></a>
  <a href="https://mooted.app/docs/"><img alt="Docs" src="https://img.shields.io/badge/Docs-5247E6?style=for-the-badge"></a>
  <a href="https://mooted.app/support"><img alt="Support" src="https://img.shields.io/badge/Support-5247E6?style=for-the-badge"></a>
  <a href="https://www.tiktok.com/@mootedapp"><img alt="TikTok" src="https://img.shields.io/badge/TikTok-5247E6?style=for-the-badge&logo=tiktok&logoColor=white"></a>
  <a href="https://ko-fi.com/moot"><img alt="Donate" src="https://img.shields.io/badge/Donate-5247E6?style=for-the-badge&logo=kofi&logoColor=white"></a>
</p>

<p align="center">
  <img alt="Mooted on a computer and a phone" src="images/app.png" width="800">
</p>

<p align="center"><sub>Found a bug or have an idea? Tell us at <a href="https://mooted.app/bugs">mooted.app/bugs</a>.</sub></p>

## Download

<p>
  <a href="https://mooted.app/download?platform=windows"><img alt="Windows" src="https://img.shields.io/badge/Windows-5247E6?style=for-the-badge&logo=data:image/svg%2bxml%3Bbase64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI+PHBhdGggZmlsbD0id2hpdGUiIGQ9Ik0wIDBoMTF2MTFIMHpNMTMgMGgxMXYxMUgxM3pNMCAxM2gxMXYxMUgwek0xMyAxM2gxMXYxMUgxM3oiLz48L3N2Zz4=" height="40"></a>
  <a href="https://mooted.app/download?platform=linux"><img alt="Linux" src="https://img.shields.io/badge/Linux-5247E6?style=for-the-badge&logo=linux&logoColor=white" height="40"></a>
  <a href="https://mooted.app/download?platform=android"><img alt="Android" src="https://img.shields.io/badge/Android-5247E6?style=for-the-badge&logo=android&logoColor=white" height="40"></a>
  <a href="https://mooted.app/login"><img alt="Open in your browser" src="https://img.shields.io/badge/Browser-5247E6?style=for-the-badge" height="40"></a>
</p>

On an iPhone or iPad, open [mooted.app](https://mooted.app) and add it to your home screen.

## What you get

- **Servers** with text, voice, stage and forum channels, roles, permissions, moderation tools, events and polls
- **Direct messages** and group chats, with folders to keep them tidy
- **Voice and video calls** with screen sharing
- **Profiles that feel like yours**, with themes, decorations, name styles, widgets and a board
- **Personal notes**, a private place for reminders, links and files

## Build a bot

Download [mooted-bot.mjs](https://mooted.app/developers/mooted-bot.mjs) and run this with Node.js 20 or newer.

```js
import { MootedBot } from './mooted-bot.mjs';

const bot = new MootedBot({ token: process.env.TOKEN, baseUrl: 'https://mooted.app' });
bot.command('ping', 'Check the bot is online', interaction => interaction.reply('Pong!'));
await bot.start();
```

- [Getting started](https://mooted.app/docs/quickstart/) and [all endpoints](https://mooted.app/docs/reference/)
- [Webhooks](https://mooted.app/docs/webhooks/) and [OAuth2](https://mooted.app/docs/oauth2/)
- [Mooted Go](https://github.com/nebuff/mooted-go), a Go library made by the community

## Run it locally

Install Node.js 22.12 or later, then run the following commands.

```sh
git clone https://github.com/MootedAPP/Mooted.git
cd Mooted/Mooted
npm ci
npm run dev
```

Open <http://localhost:5173> and create an account. Local sign-up skips the email code, and no API keys are needed. Data goes into `data/`, which Git ignores.

To enable staff tools, look up your account’s public ID using the email you registered with.

```sh
node scripts/admin-account-id.mjs you@example.com
```

Copy the `MOOTED_PURPLE=...` line the command prints into `.env` in the `Mooted` folder, then restart the server.

## How it fits together

| Folder | What it is |
| --- | --- |
| [`Mooted`](Mooted) | The web client and server |
| [`Mooted-Desktop`](Mooted-Desktop) | The Windows app |
| [`Mooted-Linux`](Mooted-Linux) | The Linux app |
| [`Mooted-Android`](Mooted-Android) | The Android app |

The desktop apps open the website in their own window and add things like the tray, notifications and push-to-talk. The Android app opens it full screen through Chrome. Inside `Mooted`:

| Path | What it is |
| --- | --- |
| `server.js` | Starts the Express server: settings, shared helpers, the WebSocket gateway and the order of the routes |
| `src/server/` | The routes by subject (`roles.js`, `friends.js`, `channel-messages.js`, …) and the database tables (`schema.js`) |
| `src/main.jsx` | Starts the React client |
| `src/app/` | The main parts of the client: the app itself, the server view, settings, sign-in and the website. `router.jsx` picks the page |
| `src/` | Smaller client parts, plus server modules (`*-api.js` and similar) that `server.js` imports. New client files that are not needed at once go through `lazy-parts.jsx`; new stylesheets go in `stylesheets.js` |
| `content/` | Text of the public pages, as Markdown and JSON (see `content/README.md`) |
| `scripts/` | Build scripts and tests |
| `status/` | Service status checks and page |
| `deploy/` | Production templates and operations notes |
| `public/docs/` | Generated API documentation; edit `scripts/public-api-docs.mjs` instead |

Voice and video go peer to peer over WebRTC, or through a TURN relay if you configure one. Everything else runs in one Node.js process with one SQLite file.

## Host your own

Run a single instance on a Linux server with persistent storage for SQLite and uploads. You’ll need Node.js 22.12 or later (24 recommended), a domain with HTTPS, FFmpeg and a Resend account for sign-up codes.

Follow [the self-hosting guide](Mooted/docs/SELF-HOSTING.md). Before inviting people, set `PUBLIC_ORIGIN` to your own HTTPS address, update the branding, terms, privacy policy and contact details, and point the source code links in `Mooted/content/footer.json` and `Mooted/src/landing-header.jsx` to your repository.

## Contribute

Report bugs and suggest features at [mooted.app/bugs](https://mooted.app/bugs). Read the [contribution guide](CONTRIBUTING.md) and [code of conduct](CODE_OF_CONDUCT.md) before opening a pull request.

## Safety

- Report security problems privately to [contact@mooted.app](mailto:contact@mooted.app) with the subject “Security report”. See our [security policy](SECURITY.md) for what to include.
- Visit the [safety library](https://mooted.app/safety) to learn how we keep people safe.

## Licence

Copyright © 2026 Mooted contributors. Mooted is licensed under the [GNU Affero General Public License, version 3](LICENSE) only. If you let people use a modified version over a network, you must offer them its source code.

The Mooted name and logo are not covered by that permission: use your own name and branding for a modified or self-hosted service.

Bundled and downloaded components keep their own licences. See [Third-party notices](THIRD-PARTY-NOTICES.md).
