# Third-party notices

## Loaded or bundled assets

- **Twemoji** graphics, © X Corp. and other contributors, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Source: <https://github.com/jdecked/twemoji>. The parser is MIT licensed. See `Mooted/public/twemoji-attribution.txt`.
- **Noto Sans** (`@fontsource/noto-sans`), SIL Open Font License 1.1.
- **Google Fonts** families are loaded from Google at runtime and are not stored in this repository.
- **Lucide** icons (`lucide-react`), ISC.

## npm packages

The `package-lock.json` in each folder records every dependency and its licence. Most are MIT, ISC, BSD or Apache-2.0. These need more attention if you redistribute an installed or built copy:

- **ffmpeg-static** (GPL-3.0-or-later) downloads an FFmpeg binary, and **ffprobe-static** includes ffprobe binaries. The server runs them as separate programs. You can use a system FFmpeg instead: see `Mooted/deploy/FFMPEG.md`.
- **sharp** uses prebuilt libvips binaries (LGPL-3.0-or-later).
- **web-push** and **lightningcss** are MPL-2.0.
- **@matrix-org/matrix-sdk-crypto-wasm** (Apache-2.0) does the encryption for private chats. It includes a WebAssembly file that is sent to browsers.

## Android app

- **Android Browser Helper** (`com.google.androidbrowserhelper`) and the AndroidX libraries it uses, Apache-2.0. They are downloaded when the app is built and are part of the APK.
- **Gradle Wrapper** (`Mooted-Android/gradle/wrapper`), Apache-2.0.

## External services

KLIPY, Resend, IGDB, Twitch, Cloudflare, GitHub and Ko-fi are optional integrations with their own terms. Each needs your own credentials.
