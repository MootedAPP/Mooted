// Accessibility modes for the whole document, driven by Settings › Accessibility.
// html.reduce-motion is the *effective* reduced-motion state: the "Reduce motion" setting, or the
// operating system's request while "Follow system motion preference" is on (the default). Signed
// out there are no settings, so the system preference alone decides.
// html.high-contrast mirrors the "High contrast" setting. Both live on <html> so CSS reaches the
// body-level portals (menus, modals, pop-outs) as well as .mooted-app.
const SYSTEM_QUERY = '(prefers-reduced-motion: reduce)';
let forced = false, followSystem = true, highContrast = false, listening = false;

const systemReducesMotion = () => typeof window !== 'undefined' && Boolean(window.matchMedia?.(SYSTEM_QUERY).matches);

/** True when interface motion (Web Animations API, sliding panels, fades) should be skipped. */
export function prefersReducedMotion() {
  return forced || (followSystem && systemReducesMotion());
}

function apply() {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('reduce-motion', prefersReducedMotion());
  root.classList.toggle('high-contrast', highContrast);
}

// Safety net for script animations that don't ask prefersReducedMotion() themselves (new code, or
// code that only checks the operating system): while motion is reduced, every Element.animate()
// jumps straight to its end state. finish() keeps `fill: 'forwards'` end states and resolves
// `.finished` right away, so callers waiting on it (ghost removal, close callbacks) still run.
// Endless animations (pulses, spinners) can't be finished, so they are cancelled instead.
function installAnimateGuard() {
  if (typeof Element === 'undefined' || typeof Element.prototype.animate !== 'function' || Element.prototype.animate.__reducedMotionGuard) return;
  const original = Element.prototype.animate;
  const guarded = function animate(...args) {
    const animation = original.apply(this, args);
    if (prefersReducedMotion()) {
      try { animation.finish(); } catch { try { animation.cancel(); } catch {} }
    }
    return animation;
  };
  guarded.__reducedMotionGuard = true;
  Element.prototype.animate = guarded;
}

/** Called from app/mooted-app.jsx whenever the signed-in user's settings change (null when signed out). */
export function setAccessibilityModes(settings) {
  forced = settings?.reducedMotion === true;
  followSystem = settings?.followSystemMotion !== false;
  highContrast = settings?.highContrast === true;
  if (!listening && typeof window !== 'undefined') {
    listening = true;
    window.matchMedia?.(SYSTEM_QUERY).addEventListener?.('change', apply);
    installAnimateGuard();
  }
  apply();
}
