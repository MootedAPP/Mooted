// Mobile drawer motion (mobile batch, 22 Nov): moves the drawer (server rail + channel/DM list) and the
// content view (chat, friends, You, notifications) together, for a finger-following swipe and for the
// short slide when a channel/DM is opened or the drawer comes back.
//
// Progress p: 0 = drawer fully shown (content parked off-screen right), 1 = content fully shown.
// While moving, body gets `m3-drawer-motion` (content stacked above the drawer, both visible) and
// `mobile-drawer-open` (so the drawer is laid out). Everything is put back by `cleanup()`, which every
// path reaches: animation end, a ~600ms failsafe, finish() on a new touch, cancel() or destroy().
// Only transform/opacity are animated, with the Web Animations API (CSS transitions are off app-wide).
export const DRAWER_MOTION_CLASS = 'm3-drawer-motion';
// Set while the moving content is a fullscreen view that hides the You bar, so the bar rides with the drawer.
export const DRAWER_HIDES_YOU_CLASS = 'm3-drawer-hides-you';
const CONTENT = ':scope>:is(.community-view,.dm-view,.notes-view,.friends-view,.discover-view,.mooted-forum,.voice-channel-view,.plus-reference,.mobile-you-page,.mobile-notifications-page,.mobile-navigation-toggle)';
const DRAWER = ':scope>:is(.server-rail,.dm-panel)';
const PARALLAX = 0.28, EASE = 'cubic-bezier(.22,.9,.24,1)', MIN_MS = 160, MAX_MS = 320, FAILSAFE_MS = 700;

import { prefersReducedMotion } from './motion-preference.js';
// The Settings › Accessibility choice (or the OS preference); `view` is kept for older callers.
export const reducedMotion = () => prefersReducedMotion();
const clamp = value => Math.min(1, Math.max(0, value));

// `drawerWanted()` says whether React currently wants `mobile-drawer-open` on body.
// `youBarHidden()` says the fullscreen view this slide opens hides the You bar; the bar is pushed out left with it.
export function createDrawerMotion(doc, { drawerWanted, youBarHidden }) {
  const view = doc.defaultView, body = doc.body;
  let run = null; // { content, drawer, width, progress, animations, timer, done } while something moves

  // The finger moves a paused animation instead of inline styles: changing a style attribute makes the browser restyle
  // everything inside the element (theme rules look at [style*=…]), which dropped frames on phones.
  const contentTransform = (p, width) => `translate3d(${Math.round((1 - p) * width)}px,0,0)`;
  const drawerTransform = (p, width) => `translate3d(${Math.round(-p * width * PARALLAX)}px,0,0)`;
  // The You bar is a body-level layer above the app, so the incoming view cannot cover it.
  // It leaves the screen fully to the left instead (its right edge stays 8px left of the content edge).
  const youBarTransform = (p, width) => `translate3d(${Math.round(-p * width)}px,0,0)`;
  const SCRUB = 1000; // length of the paused animation; progress p sits at p * SCRUB
  const scrub = (element, transform, width) => {
    const animation = element.animate([{ transform: transform(0, width) }, { transform: transform(1, width) }], { duration: SCRUB, fill: 'both' });
    animation.pause();
    return animation;
  };
  const paint = p => {
    run.progress = p;
    for (const animation of run.drag) animation.currentTime = p * SCRUB;
  };

  function cleanup() {
    const current = run;
    run = null;
    if (!current) return;
    clearTimeout(current.timer);
    for (const animation of [...current.animations, ...current.drag]) { try { animation.cancel(); } catch {} }
    for (const element of [...current.content, ...current.drawer, ...(current.youBar ? [current.youBar] : [])]) {
      element.style.removeProperty('will-change');
    }
    body.classList.remove(DRAWER_MOTION_CLASS, DRAWER_HIDES_YOU_CLASS);
    const drawerOpen = Boolean(drawerWanted?.());
    body.classList.toggle('mobile-drawer-open', drawerOpen);
    // A swipe preview adds chat mode early so the view looks final while it slides in.
    // Put it back when the drawer wins again; otherwise React keeps it on.
    if (drawerOpen) body.classList.remove('mobile-chat-mode');
  }

  // Snap whatever is moving to its end state (commits a settling gesture). Safe to call any time.
  function finish() {
    if (!run) return;
    if (run.done) run.done();
    else cleanup(); // a drag without a release: put everything back
  }

  // Start moving from progress p. Returns false when there is nothing to move (no app on screen).
  function start(p) {
    finish();
    const app = doc.querySelector('.mooted-app');
    if (!app) return false;
    const content = [...app.querySelectorAll(CONTENT)], panels = [...app.querySelectorAll(DRAWER)];
    if (!content.length || !panels.length) { body.classList.remove(DRAWER_MOTION_CLASS, DRAWER_HIDES_YOU_CLASS); body.classList.toggle('mobile-drawer-open', Boolean(drawerWanted())); return false; }
    const hidesYou = Boolean(youBarHidden?.());
    const youBar = hidesYou ? doc.querySelector('body > .mobile-you-bar') : null;
    // Everything that measures comes before the class changes. The other way round, the page is worked out twice.
    const width = app.clientWidth || view.innerWidth || 375;
    for (const element of [...content, ...panels, ...(youBar ? [youBar] : [])]) {
      for (const animation of element.getAnimations?.() || []) { try { animation.finish(); } catch {} } // e.g. a tab fade still running
    }
    body.classList.add(DRAWER_MOTION_CLASS, 'mobile-drawer-open');
    body.classList.toggle(DRAWER_HIDES_YOU_CLASS, Boolean(youBar));
    // Fullscreen chat views use chat mode: the floating pill composer, chat text sizes and the back button.
    // Add it at the start of the slide so a swipe preview shows the final look, not a restyle at the end.
    if (hidesYou) body.classList.add('mobile-chat-mode');
    const drawer = panels;
    run = { content, drawer, youBar, width, progress: p, animations: [], drag: [], timer: 0, done: null };
    for (const element of [...content, ...drawer, ...(youBar ? [youBar] : [])]) {
      element.style.setProperty('will-change', 'transform');
    }
    run.drag = [...content.map(element => scrub(element, contentTransform, run.width)), ...drawer.map(element => scrub(element, drawerTransform, run.width)), ...(youBar ? [scrub(youBar, youBarTransform, run.width)] : [])];
    paint(p);
    return true;
  }

  function move(p) { if (run && !run.done) paint(clamp(p)); }

  // Animate to `target` (0 or 1), then call `commit()` (may update React state synchronously) and clean up.
  // `velocity` (px/ms at release) shortens the slide so a flick keeps its speed.
  function settle(target, commit, velocity = 0) {
    if (!run) return; // already cleaned up (state changed underneath, e.g. Back/Escape): nothing left to commit
    const current = run, from = current.progress;
    let finished = false;
    current.done = () => {
      if (finished) return;
      finished = true;
      clearTimeout(current.timer);
      try { commit?.(); } catch (error) { console.error(error); }
      if (run === current) cleanup();
    };
    const distance = Math.abs(target - from);
    const natural = MIN_MS + (MAX_MS - MIN_MS) * distance, speed = Math.abs(velocity);
    const duration = reducedMotion(view) || distance < 0.01 ? 0 : Math.round(speed > .3 ? Math.max(MIN_MS, Math.min(natural, distance * current.width / speed * 2.4)) : natural);
    if (!duration) { current.done(); return; }
    const options = { duration, easing: EASE, fill: 'forwards' };
    try {
      current.animations = [
        ...current.content.map(element => element.animate([{ transform: contentTransform(from, current.width) }, { transform: contentTransform(target, current.width) }], options)),
        ...current.drawer.map(element => element.animate([{ transform: drawerTransform(from, current.width) }, { transform: drawerTransform(target, current.width) }], options)),
        ...(current.youBar ? [current.youBar.animate([{ transform: youBarTransform(from, current.width) }, { transform: youBarTransform(target, current.width) }], options)] : []),
      ];
    } catch (error) { console.error(error); current.done(); return; }
    // The paused drag animation sits under this one; put it at the end state so nothing jumps back.
    paint(target);
    Promise.all(current.animations.map(animation => animation.finished)).then(current.done, current.done);
    current.timer = setTimeout(current.done, Math.max(FAILSAFE_MS, duration + 200)); // never wait on a stalled timeline
  }

  return {
    start, move, settle, finish, cleanup,
    get active() { return Boolean(run); },
    get width() { return run?.width || 0; },
    get settling() { return Boolean(run?.done); },
    destroy: cleanup,
  };
}

// A short fade + lift for a view that just replaced another one (bottom navigation tabs).
export function fadeInView(elements, view = globalThis) {
  if (reducedMotion(view)) return;
  for (const element of elements) {
    if (!element?.animate) continue;
    try {
      const animation = element.animate([{ opacity: 0, transform: 'translate3d(0,10px,0)' }, { opacity: 1, transform: 'none' }], { duration: 200, easing: EASE });
      setTimeout(() => { try { if (animation.playState !== 'finished') animation.finish(); } catch {} }, FAILSAFE_MS); // a stalled timeline must not leave the view invisible
    } catch {}
  }
}
