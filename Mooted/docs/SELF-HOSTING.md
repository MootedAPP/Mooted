# Host your own Mooted

Mooted is one Node.js process with one SQLite file. Run a single copy of it: two processes on the same data are not supported.

## What you need

- A Linux server with storage that survives restarts
- Node.js 22.12 or later (24 recommended)
- A domain with HTTPS
- FFmpeg 7 or later, see [deploy/FFMPEG.md](../deploy/FFMPEG.md)
- A [Resend](https://resend.com) account, for sign-up codes and password resets

## Set it up

1. Copy the `Mooted` folder of this repository to `/opt/mooted`. In it, run `npm ci`, then `npm run build`.
2. Copy `.env.example` to `/etc/mooted.env` and make it readable only by the service. Every setting is explained in it. At least set `PUBLIC_ORIGIN`, `MOOTED_DATA_DIR`, `TRUST_PROXY`, `RESEND_API_KEY` and `RESEND_FROM`.
3. Create a `mooted` user and the data folder, then install [deploy/mooted.service](../deploy/mooted.service).
4. Put a reverse proxy with HTTPS in front. [deploy/Caddyfile](../deploy/Caddyfile) is a starting point: change `chat.example.com` to your domain.
5. Open the site and create your account.

If you start it with `npm start` instead, the site is built first and a `.env` file in the project folder is read.

## Staff and administrators

Nobody is staff until you say so. Usernames, badges and the database never give access.

1. On the server, run `node scripts/admin-account-id.mjs you@example.com` with the same `MOOTED_DATA_DIR`.
2. Put the ID it prints in the settings, then restart.

| Setting | What it gives |
| --- | --- |
| `MOOTED_PURPLE` | The staff dashboard. Separate several IDs with commas. |
| `MOOTED_ADMIN_IDS` | Also setting passwords and acting on other staff. The ID must be in `MOOTED_PURPLE` too. |
| `MOOTED_BACKUP_OWNER_ID` | Downloading the whole data folder. One ID, which must be in `MOOTED_PURPLE` too. |

## Optional

- **Calls:** people connect to each other directly. Add a TURN relay (`MOOTED_TURN_URLS` or the Cloudflare settings) for networks where that fails.
- **A starting server:** set `MOOTED_HOME_INVITE` to an invite code and every new account joins that server.
- **Bug reports as GitHub issues:** set `GITHUB_ISSUES_REPO` and `GITHUB_ISSUES_TOKEN`. The issue follows the report: edits, status changes and removals are copied, but not names, comments or files. Closing or reopening the issue on GitHub changes the report within a minute: closed becomes Fixed, closed as not planned or as a duplicate becomes Won’t fix, and reopened becomes Confirmed.
- **GitHub, Twitch, game search, GIFs, support by email and Ko-fi** each need their own keys.

## Before you invite people

- Use your own name and logo. The Mooted name and logo are not part of the licence.
- Rewrite the terms, privacy policy and contact details in `content/`. They describe mooted.app, not your service.
- Point **Source code** in `content/footer.json` and **Open source** in `src/landing-header.jsx` at your repository. The AGPL asks you to offer the source of the version you run.
- Set up backups and test restoring one: [deploy/BACKUPS.md](../deploy/BACKUPS.md).
- Never set `TRUST_PROXY=true`. Anyone could then fake their address and get around the rate limits.

## Updating

Make a backup, copy the new `Mooted` folder over the old one, run `npm ci` and `npm run build`, then restart. The database updates itself when the server starts.
