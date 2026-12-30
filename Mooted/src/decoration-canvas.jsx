// Shows the painted decorations of decoration-scenes.js. One shared clock moves whatever is on screen;
// things in lists stay still until their row is hovered, and reduced motion keeps everything still.
import React from 'react';
import {AVATAR_BOX} from './decoration-size.js';
import {prefersReducedMotion} from './motion-preference.js';

// The drawing code is large, so it downloads when the first decoration is shown.
let paint = null, loading = null;
const loadPaint = () => loading ||= import('./decoration-scenes.js').then(module => { paint = module.paint; }, () => { loading = null; });

const STILL = 8.2, MAX_PIXELS = 900000;
// Frames per second and sharpness, best first. Drawing drops a step while the computer can't keep up.
const PACES = [[40, 1], [30, .8], [20, .6]];
const ROW = 'button,a,article,li,[role=button],[role=listitem],.community-member-list-item,.has-mdec-np,.account-strip';
const running = new Set();
// The most of each second that drawing may use, so taps and scrolling always have room, even on a slow phone.
const SHARE = .2, SLOWEST = 125;
let frame = 0, last = 0, before = 0, pace = 0, gaps = 0, counted = 0, cost = 0;
function tick(now) {
  frame = running.size ? requestAnimationFrame(tick) : 0;
  const gap = now - before;
  before = now;
  // Long pauses come from hidden tabs or a page that is loading, not from slow drawing.
  if (gap < 250) { gaps += gap; counted += 1; }
  if (gaps > 1200) {
    if (gaps / counted > 26 && pace < PACES.length - 1) pace += 1;
    gaps = counted = 0;
  }
  if (now - last < Math.max(1000 / PACES[pace][0], Math.min(SLOWEST, cost / SHARE)) - 4) return;
  // Nothing is drawn while the phone's screens slide; the picture carries on when they stop.
  if (document.body.classList.contains('m3-drawer-motion')) return;
  last = now;
  const began = performance.now();
  for (const draw of running) draw(now);
  // A single slow drawing (the first one prepares its pieces) counts for little; steady slow drawing counts in full.
  cost += (Math.min(performance.now() - began, 60) - cost) * .2;
}
export const run = draw => {
  if (!running.size) pace = gaps = counted = cost = 0; // everything was closed, so the next profile starts at full quality
  running.add(draw); frame ||= requestAnimationFrame(tick); return () => running.delete(draw);
};

export function Painting({kind, id, live, className, corner}) {
  const ref = React.useRef(null);
  const [ready, setReady] = React.useState(Boolean(paint));
  React.useEffect(() => { if (ready) return; let shown = true; loadPaint().then(() => { if (shown && paint) setReady(true); }); return () => { shown = false; }; }, [ready]);
  React.useLayoutEffect(() => {
    if (!ready) return;
    const canvas = ref.current;
    canvas.corner = corner; // how round the card inside a frame is
    const full = Boolean(canvas.closest('.fpb')), rest = full ? .78 : .5, settle = full ? 2.4 : 3.5;
    let width = 0, height = 0, time = STILL, stop = null, seen = true, hovered = false, start = 0;
    const draw = () => {
      if (!width || !height) return;
      const scale = Math.min(window.devicePixelRatio || 1, kind === 'effect' || kind === 'frame' ? 1.5 : 2, Math.sqrt(MAX_PIXELS / (width * height))) * PACES[pace][1];
      paint(kind, id, canvas, width, height, time, scale);
      // A profile opens on the full scene, which then settles back so the text over it is easy to read.
      // The full profile is mostly text, so it settles further there.
      if (live && kind === 'effect') canvas.style.opacity = (1 - rest * Math.min(1, Math.max(0, (time - settle) / 1.4))).toFixed(3);
    };
    const update = () => {
      const go = seen && (live || hovered) && !prefersReducedMotion();
      if (go && !stop) { start = performance.now() - (live && time === STILL && kind === 'effect' ? 0 : time * 1000); stop = run(now => { time = Math.max(0, now - start) / 1000; draw(); }); }
      if (!go && stop) { stop(); stop = null; }
      if (!go && prefersReducedMotion()) { time = STILL; draw(); }
    };
    // offsetWidth ignores zoom and entrance animations, so the picture never starts out squashed.
    const size = () => { const next = [canvas.offsetWidth, canvas.offsetHeight]; if (next[0] === width && next[1] === height) return; [width, height] = next; draw(); };
    // The observer reports the first size before anything is shown, without measuring the page a second time.
    if (typeof ResizeObserver === 'undefined') size();
    update();
    const sizes = new ResizeObserver(size), view = new IntersectionObserver(entries => { seen = entries.at(-1).isIntersecting; update(); });
    sizes.observe(canvas); view.observe(canvas);
    const mode = new MutationObserver(update); mode.observe(document.documentElement, {attributes: true, attributeFilter: ['class']});
    const row = live ? null : canvas.closest(ROW), enter = () => { hovered = true; update(); }, leave = () => { hovered = false; update(); };
    row?.addEventListener('pointerenter', enter); row?.addEventListener('pointerleave', leave);
    return () => { stop?.(); sizes.disconnect(); view.disconnect(); mode.disconnect(); row?.removeEventListener('pointerenter', enter); row?.removeEventListener('pointerleave', leave); };
  }, [kind, id, live, corner, ready]);
  return <canvas ref={ref} className={className} aria-hidden="true" style={kind === 'avatar' ? {'--paint-out': `${-(AVATAR_BOX - 1) * 50}%`, '--paint-size': `${AVATAR_BOX * 100}%`} : undefined}/>;
}
