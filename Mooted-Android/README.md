# Mooted for Android

Opens https://mooted.app full screen in the phone's own Chrome (a [Trusted Web Activity](https://developer.chrome.com/docs/android/trusted-web-activity)),
so it always looks and behaves like the website and is updated whenever the website is. Needs Android 7 or newer and Chrome or a
similar browser. The app asks for no permissions except internet access and notifications, and adds no tracking.

Download it from [mooted.app/download](https://mooted.app/download).

## Building

Install Java 17 and the Android SDK (platform 36 and build tools 36.1.0), set `ANDROID_HOME` to the SDK's folder, then run:

```sh
./gradlew testDebugUnitTest lintRelease assembleRelease
```

On Windows use `gradlew.bat`. The APK appears in `app/build/outputs/apk/release`. Without a signing key it is unsigned, and phones
won't install it; `./gradlew assembleDebug` makes one you can try.

To sign it, put your key next to this file with a `keystore.properties` that names it:

```properties
storeFile=your-key.jks
storePassword=...
keyAlias=...
```

Git ignores both files. Keep a private backup: without them nobody can update an installed app, and anyone who has them can make
fake updates.

## The website has to trust the app

Android only hides the address bar, shows notifications as Mooted and opens web links in the app if the website names the app and
its signing certificate at `/.well-known/assetlinks.json`. The Mooted server does this in `Mooted/src/server/android-app.js`.
`website/assetlinks.json` is the same file for a website that runs something else.

## Releasing a new version

1. Raise `versionCode` and `versionName` in `app/build.gradle`, then build and sign it.
2. In Mooted, open Staff dashboard › Apps › Android and drop in the APK. It is refused unless it is signed with the key the server
   names.

Installed apps don't update themselves; people download the new APK from the download page.

## Making your own version

- Change `mooted.app` to your own address in `app/src/main`, and the names, icons and `applicationId`.
- Put your own `applicationId` and your certificate's SHA-256 fingerprint in `ANDROID_APP` in `Mooted/src/server/android-app.js`.
  `keytool -list -v -keystore your-key.jks` shows the fingerprint.

Otherwise your build keeps opening mooted.app.

## Licence

[AGPL-3.0](LICENSE) only. The Mooted name and logo are not covered: use your own for a modified version. Report security problems
privately to contact@mooted.app.
