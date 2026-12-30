// Mobile drawer swipe (Friday batch, task 2): a horizontal swipe may start anywhere on the screen, not
// just the edge. After a few pixels the gesture is locked to one axis; vertical drags stay native scrolls.
// Mobile batch (22 Nov): the swipe follows the finger. Once locked to 'x' the caller gets a drag handle
// that receives every move and is always ended or cancelled exactly once (touchend, touchcancel, a second
// finger, a new touch, blur/hidden page or uninstall), so a gesture can never stay half-way.
export const SWIPE_LOCK_DISTANCE = 8, SWIPE_AXIS_RATIO = 1.2, SWIPE_DISTANCE = 56, SWIPE_FLICK_DISTANCE = 32, SWIPE_FLICK_MS = 280;
export const SWIPE_FLICK_VELOCITY = 0.22; // px per ms at release

// Places that own horizontal drags themselves: text editing, dialogs/sheets, sliders and activity boards.
const BLOCKED = [
  'input', 'textarea', 'select', '[contenteditable=""]', '[contenteditable="true"]',
  '[role=dialog]', '[aria-modal=true]', 'dialog', '[role=slider]', '[role=menu]', '[data-no-swipe]',
  '.mobile-member-sheet-backdrop', '.mobile-profile-backdrop', '.mobile-status-shade', '.settings-overlay',
  // Backdrops of open sheets/popups (mobile-sheet-motion.js marks them): a swipe there must not move the view underneath.
  '[data-m3-open]', '[data-m3-sheet]', '.mobile-app-sheet-backdrop', '.mobile-community-sheet-shade',
  '.mobile-channel-action-backdrop', '.mobile-message-action-backdrop', '.moderator-actions-shade', '.full-profile-shade',
  '.act-stage', '.act-board', '.act-chess-boardwrap', '.act-chess-board', '.act-keyboard', '.activity-panel',
].join(',');

export function swipeBlocked(target, view = globalThis) {
  if (!target || typeof target.closest !== 'function') return true;
  if (target.closest(BLOCKED)) return true;
  const selection = view.getSelection?.();
  if (selection && !selection.isCollapsed && selection.containsNode?.(target, true)) return true;
  const root = target.ownerDocument;
  for (let element = target; element && element !== root.body && element !== root.documentElement; element = element.parentElement) {
    const style = view.getComputedStyle(element);
    // Horizontally scrollable strips: emoji/GIF pickers, code blocks, tab bars, carousels.
    if (element.scrollWidth > element.clientWidth + 1 && /^(auto|scroll)$/.test(style.overflowX)) return true;
    // Elements that handle their own drags (grips, sort handles, crop stages, colour pickers).
    const action = style.touchAction;
    if (action === 'none' || (action.includes('pan-x') && !action.includes('pan-y'))) return true;
  }
  return false;
}

// null until the finger has moved SWIPE_LOCK_DISTANCE, then 'x' or 'y' for the rest of the gesture.
export function swipeAxis(dx, dy) {
  if (Math.hypot(dx, dy) < SWIPE_LOCK_DISTANCE) return null;
  return Math.abs(dx) > Math.abs(dy) * SWIPE_AXIS_RATIO ? 'x' : 'y';
}

export function swipeCompleted(dx, dy, elapsed) {
  const distance = Math.abs(dx);
  if (Math.abs(dy) > distance * 0.75) return false;
  return distance >= SWIPE_DISTANCE || (distance >= SWIPE_FLICK_DISTANCE && elapsed <= SWIPE_FLICK_MS);
}

// Whether a released drag should finish. `direction` is the locked direction (-1 left, 1 right),
// `velocity` the finger speed along x at release (px/ms, signed), `elapsed` the gesture length in ms.
export function dragCompleted(dx, direction, velocity, width, elapsed = Infinity) {
  const travel = dx * direction;
  if (velocity * direction <= -SWIPE_FLICK_VELOCITY) return false; // flung back
  if (velocity * direction >= SWIPE_FLICK_VELOCITY && travel >= SWIPE_FLICK_DISTANCE / 2) return true;
  if (travel >= SWIPE_FLICK_DISTANCE && elapsed <= SWIPE_FLICK_MS) return true; // a short quick swipe
  return travel >= Math.min(SWIPE_DISTANCE * 1.4, width * 0.26);
}

// Listens with passive touch listeners (they keep firing while the browser scrolls, unlike pointer
// events, and never delay scrolling). `canStart(target, x)` filters where the gesture may begin;
// `begin(direction)` is called once the gesture locks to 'x' (-1 leftward, 1 rightward) and returns a
// handle { move(dx), end(completed), cancel() } or nothing when that swipe is not allowed there.
export function installHorizontalSwipe(doc, { canStart, begin }) {
  const view = doc.defaultView;
  let start = null, handle = null, suppressClick = false, suppressTimer = 0;
  const touchOf = (list, id) => Array.prototype.find.call(list, touch => touch.identifier === id);
  const width = () => view.innerWidth || doc.documentElement.clientWidth || 375;
  const drop = () => {
    const current = handle;
    start = null; handle = null;
    try { current?.cancel(); } catch (error) { console.error(error); }
  };
  const down = event => {
    drop(); // a new touch always ends whatever was going on
    if (event.touches.length !== 1) return;
    const touch = event.touches[0];
    if (!canStart(event.target, touch.clientX) || swipeBlocked(event.target, view)) return;
    start = { id: touch.identifier, x: touch.clientX, y: touch.clientY, time: event.timeStamp, axis: null, direction: 0, samples: [] };
  };
  const move = event => {
    if (!start) return;
    if (event.touches.length !== 1) { drop(); return; }
    const touch = touchOf(event.touches, start.id);
    if (!touch) return;
    const dx = touch.clientX - start.x, dy = touch.clientY - start.y;
    if (!start.axis) {
      start.axis = swipeAxis(dx, dy);
      if (!start.axis) return;
      if (start.axis === 'y') { start = null; return; } // a vertical scroll: leave it to the browser
      start.direction = dx < 0 ? -1 : 1;
      start.slack = Math.abs(dx);
      let next = null;
      try { next = begin(start.direction) || null; } catch (error) { console.error(error); }
      if (!next) { start = null; return; } // not allowed here: the swipe does nothing at all
      handle = next;
    }
    start.samples.push([event.timeStamp, touch.clientX]);
    if (start.samples.length > 6) start.samples.shift();
    // Count from where the swipe was recognised, so the page does not jump the first few pixels.
    try { handle?.move(dx * start.direction > start.slack ? dx - start.slack * start.direction : 0); } catch (error) { console.error(error); drop(); }
  };
  const up = event => {
    const gesture = start, current = handle;
    if (!gesture) return;
    const touch = touchOf(event.changedTouches, gesture.id);
    if (!touch) return;
    start = null; handle = null;
    if (!current) return;
    const dx = touch.clientX - gesture.x;
    // Speed over the last ~100ms; a finger that stopped before lifting has (almost) no speed.
    const reference = gesture.samples.find(([time]) => event.timeStamp - time <= 100) || gesture.samples[gesture.samples.length - 1] || [gesture.time, gesture.x];
    const velocity = (touch.clientX - reference[1]) / Math.max(16, event.timeStamp - reference[0]);
    const completed = dragCompleted(dx, gesture.direction, velocity, width(), event.timeStamp - gesture.time);
    try { current.end(completed, velocity); } catch (error) { console.error(error); }
    if (!completed) return;
    suppressClick = true;
    clearTimeout(suppressTimer);
    suppressTimer = setTimeout(() => { suppressClick = false; }, 400);
  };
  const click = event => {
    if (!suppressClick) return;
    suppressClick = false;
    event.preventDefault();
    event.stopPropagation();
  };
  const hidden = () => { if (doc.visibilityState === 'hidden') drop(); };
  const passive = { passive: true };
  doc.addEventListener('touchstart', down, passive);
  doc.addEventListener('touchmove', move, passive);
  doc.addEventListener('touchend', up, passive);
  doc.addEventListener('touchcancel', drop, passive);
  doc.addEventListener('click', click, true);
  doc.addEventListener('visibilitychange', hidden);
  view.addEventListener('blur', drop);
  return () => {
    drop();
    clearTimeout(suppressTimer);
    doc.removeEventListener('touchstart', down, passive);
    doc.removeEventListener('touchmove', move, passive);
    doc.removeEventListener('touchend', up, passive);
    doc.removeEventListener('touchcancel', drop, passive);
    doc.removeEventListener('click', click, true);
    doc.removeEventListener('visibilitychange', hidden);
    view.removeEventListener('blur', drop);
  };
}
