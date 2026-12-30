// Resolution, frame rate and bitrate of screen shares.


// Screen shares: keep resolution (text stays readable) and give the encoder enough bitrate to avoid stalls.
// Screen share presets: resolution and frame rate are chosen separately and can change while sharing.
const SCREEN_SIZES = { 720: [1280, 720], 1080: [1920, 1080], 1440: [2560, 1440], 2160: [3840, 2160] };
const SCREEN_BITRATES = { 720: { 30: 2.5, 60: 4, 120: 6 }, 1080: { 30: 4.5, 60: 7, 120: 10 }, 1440: { 30: 8, 60: 12, 120: 16 }, 2160: { 30: 14, 60: 20, 120: 25 } };
export const screenQualityKey = (value) => { const key = String(value || "1080").replace(/p$/i, "").replace(/^4k$/i, "2160"); return SCREEN_SIZES[key] ? key : "1080"; };
export const screenFrameRate = (value) => { const fps = Number(String(value || "30").replace(/fps$/i, "")); return [30, 60, 120].includes(fps) ? fps : 30; };
export const screenConstraints = (quality, fps) => { const [width, height] = SCREEN_SIZES[screenQualityKey(quality)]; return { width: { ideal: width, max: width }, height: { ideal: height, max: height }, frameRate: { ideal: fps, max: fps } }; };
export const tuneScreenSender = (sender, quality = "1080", fps = 30) => {
  try {
    const parameters = sender.getParameters();
    const bitrate = Math.round((SCREEN_BITRATES[screenQualityKey(quality)]?.[fps] || 4.5) * 1_000_000);
    parameters.degradationPreference = fps >= 60 ? "balanced" : "maintain-resolution";
    if (parameters.encodings?.length) parameters.encodings = parameters.encodings.map((encoding) => ({ ...encoding, maxBitrate: bitrate, maxFramerate: fps }));
    sender.setParameters(parameters).catch(() => {});
  } catch {}
};
