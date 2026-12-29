# FFmpeg in production

Every video upload is parsed by FFmpeg and ffprobe. The npm packages `ffmpeg-static` (FFmpeg 6.1.1) and `ffprobe-static` (ffprobe 4.0.2 from 2018) bundle old binaries, and `npm audit` cannot see CVEs in them. They stay in `package.json` only as the development and test fallback.

## Production: use a current system FFmpeg

1. Install FFmpeg 7.x or later from your distribution's security-updated repository or a trusted static build whose checksum you verify. Re-check after each FFmpeg security advisory.
2. Set both variables in the private environment (`/etc/mooted.env`, or the managed-host panel):

   ```
   MOOTED_FFMPEG_PATH=/usr/bin/ffmpeg
   MOOTED_FFPROBE_PATH=/usr/bin/ffprobe
   ```

3. Check as the service user: `sudo -u mooted /usr/bin/ffprobe -version` and `/usr/bin/ffmpeg -version` must both show version 7.0 or later. The variables replace the bundled binaries (`src/media-optimisation.js`). Run `node scripts/test-media-optimisation.mjs` on the host after changing them.
4. Run the service with `mooted.service`, which confines the process and the FFmpeg child it starts (no capabilities, restricted system calls, memory and task caps, `ProtectSystem=strict`). A separate media service is not supported by the code, which starts FFmpeg directly from the main process, so the sandbox on the one unit is the isolation.

## Installing without the download script

`ffmpeg-static` downloads its binary from a GitHub release in an install script, and the lockfile hash covers only the npm tarball, not that binary. `package.json` used to contain an `allowScripts` block; npm 10 ignores it, so it enforced nothing and was removed. To avoid the download in production:

```
npm ci --ignore-scripts
npm rebuild better-sqlite3 sharp
```

then set `MOOTED_FFMPEG_PATH` and `MOOTED_FFPROBE_PATH` as above; the bundled binary is never downloaded or used. Native modules still need their own install steps, hence the `rebuild`. If you do let `npm ci` run the scripts, verify `node_modules/ffmpeg-static/ffmpeg` against the checksum published with the matching release (`ffmpeg-static` 5.3.0, build `b6.1.1`) using `sha256sum`, and never set `FFMPEG_BINARIES_URL` to a location you do not control.
