import React from 'react';

// Desktop GIF hover-to-play (Friday batch, task 3).
// On devices with a real hover pointer, GIFs show their first frame until the
// cursor is over them, unless the user switched "Automatically play GIFs" on.
// Touch devices keep the plain autoplaying <img>, exactly as before.
const DESKTOP_HOVER = '(hover: hover) and (pointer: fine)';
export const isAnimatedGifUrl = src => /(^|\.)klipy\.com\//i.test(String(src || '')) || /\.gif(?:$|[?#])/i.test(String(src || ''));
// Uploaded GIFs are re-encoded as animated WebP by the server (media-optimisation.js), so our own
// .webp uploads may be animated too. Their header says so: VP8X chunk with the animation flag.
export const isOwnWebpUrl = src => /^\/[^/]/.test(String(src || '')) && /\.webp(?:$|[?#])/i.test(String(src || ''));
const webpChecks = new Map();
export function hasWebpAnimation(buffer) {
  if (!buffer || buffer.byteLength < 21) return false;
  const bytes = new Uint8Array(buffer, 0, 21);
  const text = (from, to) => String.fromCharCode(...bytes.subarray(from, to));
  return text(0, 4) === 'RIFF' && text(8, 12) === 'WEBP' && text(12, 16) === 'VP8X' && Boolean(bytes[20] & 2);
}
export function animatedWebp(src) {
  if (!webpChecks.has(src)) {
    if (webpChecks.size > 500) webpChecks.clear();
    webpChecks.set(src, fetch(src, { headers: { Range: 'bytes=0-31' } })
      .then(response => response.ok ? response.arrayBuffer() : null)
      .then(hasWebpAnimation)
      .catch(() => false));
  }
  return webpChecks.get(src);
}
export const mayBeAnimatedImage = src => isAnimatedGifUrl(src) || isOwnWebpUrl(src);

let autoplay = false;
const listeners = new Set();
// Mirrored from the signed-in user's settings during App render, so listeners are notified a tick later.
export function setGifAutoplay(value) {
  const next = value === true;
  if (next === autoplay) return;
  autoplay = next;
  queueMicrotask(() => listeners.forEach(listener => listener()));
}
const subscribeAutoplay = listener => { listeners.add(listener); return () => listeners.delete(listener); };
// One listener for every message: separate ones each redraw on their own, which React stops as an endless loop in a long chat.
const hoverQuery = globalThis.matchMedia?.(DESKTOP_HOVER), hoverListeners = new Set();
hoverQuery?.addEventListener?.('change', () => { for (const listener of [...hoverListeners]) listener(); });
const subscribeHover = listener => { hoverListeners.add(listener); return () => hoverListeners.delete(listener); };
const desktopHover = () => Boolean(hoverQuery?.matches);

export function useGifHoverOnly() {
  const hover = React.useSyncExternalStore(subscribeHover, desktopHover, () => false);
  const plays = React.useSyncExternalStore(subscribeAutoplay, () => autoplay, () => autoplay);
  return hover && !plays;
}

// An <img> GIF that stays on its first frame (drawn to a canvas over it) until hovered.
// `hoverTarget` is a CSS selector for an ancestor whose hover should also play the GIF.
export function HoverGif({ src, hoverTarget, paused = false, style, onLoad, onError, ...props }) {
  const hoverSetting = useGifHoverOnly(), hoverOnly = paused || hoverSetting, gif = isAnimatedGifUrl(src);
  const [webp, setWebp] = React.useState(null);
  React.useEffect(() => {
    setWebp(null);
    if (!hoverOnly || gif || !isOwnWebpUrl(src)) return undefined;
    let live = true;
    animatedWebp(src).then(animated => { if (live) setWebp(src + (animated ? '#animated' : '#still')); });
    return () => { live = false; };
  }, [hoverOnly, gif, src]);
  const still = hoverOnly && (gif || webp === src + '#animated');
  if (!still) return <img src={src} style={style} onLoad={onLoad} onError={onError} {...props} />;
  return <StillGif key={src} src={src} hoverTarget={hoverTarget} style={style} onLoad={onLoad} onError={onError} {...props} />;
}

function StillGif({ src, hoverTarget, style, onLoad, onError, ...props }) {
  const image = React.useRef(null), canvas = React.useRef(null);
  const [frame, setFrame] = React.useState('pending'); // pending | ready | failed
  const [playing, setPlaying] = React.useState(false);
  const place = React.useCallback(() => {
    const img = image.current, still = canvas.current;
    if (!img || !still) return;
    const computed = getComputedStyle(img);
    // Avatars are often rounded by their (unpositioned) wrapper's overflow clip, which doesn't clip the
    // absolutely positioned still frame, so fall back to the wrapper's radius.
    const radius = computed.borderRadius !== '0px' || !img.parentElement ? computed.borderRadius : getComputedStyle(img.parentElement).borderRadius;
    Object.assign(still.style, {
      left: img.offsetLeft + img.clientLeft + 'px',
      top: img.offsetTop + img.clientTop + 'px',
      width: img.clientWidth + 'px',
      height: img.clientHeight + 'px',
      borderRadius: radius,
      objectFit: computed.objectFit,
    });
  }, []);
  const capture = React.useCallback(() => {
    const img = image.current, still = canvas.current;
    if (!img || !still || !img.naturalWidth) return;
    try {
      still.width = img.naturalWidth;
      still.height = img.naturalHeight;
      still.getContext('2d').drawImage(img, 0, 0);
      place();
      setFrame('ready');
    } catch { setFrame('failed'); }
  }, [place]);
  React.useLayoutEffect(() => { const img = image.current; if (img?.complete && img.naturalWidth) capture(); }, [capture]);
  React.useEffect(() => {
    const img = image.current;
    if (!img) return undefined;
    const host = (hoverTarget && img.closest(hoverTarget)) || img;
    const enter = event => { if (event.pointerType !== 'touch') setPlaying(true); };
    const leave = () => { place(); setPlaying(false); };
    host.addEventListener('pointerenter', enter);
    host.addEventListener('pointerleave', leave);
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(place) : null;
    observer?.observe(img);
    // The still frame is placed from this element, so follow it when it changes size too.
    if (img.offsetParent) observer?.observe(img.offsetParent);
    return () => { host.removeEventListener('pointerenter', enter); host.removeEventListener('pointerleave', leave); observer?.disconnect(); };
  }, [hoverTarget, place]);
  const hidden = frame !== 'failed' && !playing;
  return <>
    <img
      ref={image}
      src={src}
      data-gif-still={hidden ? '' : undefined}
      // Opacity, not visibility: the transparent image still receives hover, clicks and context menus.
      style={hidden ? { ...style, opacity: 0 } : style}
      onLoad={event => { capture(); onLoad?.(event); }}
      onError={event => { setFrame('failed'); onError?.(event); }}
      {...props}
    />
    {frame !== 'failed' && <canvas ref={canvas} className="gif-still-frame" aria-hidden="true" hidden={playing || frame !== 'ready'} />}
  </>;
}
