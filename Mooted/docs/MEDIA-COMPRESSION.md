# Upload compression

New uploads use the shared optimiser in `src/media-optimisation.js`. Chat, DMs,
notes, forum posts, avatars, banners, community/channel icons, emojis and developer
app/bot images all pass through it. Existing uploads are not rewritten.

- PNG, GIF and WebP use lossless WebP. Screenshots retain their dimensions and
  readable text. Animated images must retain their frame count, timing and loop.
- JPEG photographs can use quality-95 WebP. No upload is enlarged or downscaled.
- Supported SDR videos use high-quality H.264, or AV1 when the original already
  uses AV1. Resolution and average frame rate must match; duration must remain
  within 100 ms. Audio is copied, never recompressed. A full-video SSIM comparison
  must reach 0.995. This is a conservative visual check, not a mathematical
  guarantee of identical pixels or readable text in every frame.
- HDR, rotated videos, subtitle/data tracks, unsupported audio and clips longer
  than five minutes keep their originals. Encoder failure or timeout also keeps
  the original. Unsupported formats are not converted into new accepted types.
- PDFs retain their exact bytes, including text, forms and signatures. HTTP
  Brotli/gzip transfer compression reduces delivery size when supported by the
  client. Range requests bypass transfer compression.

Every replacement must be at least 8% smaller. At most two jobs run at once, with
a bounded waiting queue; busy servers retain originals rather than dropping
uploads. Video subprocesses have a 90-second timeout each. Existing upload limits
still apply to the incoming file.

FFmpeg and ffprobe binaries are installed with `ffmpeg-static` and
`ffprobe-static`. Operators can set `MOOTED_FFMPEG_PATH` and
`MOOTED_FFPROBE_PATH` before starting Node to use their own compatible builds.
Their upstream licences and binary notices apply when distributing these tools;
see the installed packages and the FFmpeg project's licensing information.

Checks:

```
node scripts/test-media-optimisation.mjs
node scripts/test-image-upload.mjs
node scripts/test-chat-media.mjs
npm run build
```
