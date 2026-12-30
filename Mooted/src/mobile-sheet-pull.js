// Global pull-down-to-close gesture for every bottom sheet and slide-up menu on phones.
// One set of document-level touch listeners covers native sheets, converted dialogs, menus turned into
// sheets by phone-popups.js and the channel details panel. A downward pull works anywhere on a sheet while
// its content is at the top; inputs, sliders and grips keep their own gestures, and scrolling is untouched.
// On release the sheet is handed to its normal close path at the position left by the finger, so existing
// slide-out animations start from there (or the sheet springs back if the pull was too short).
import {shouldDismissSheet} from './use-sheet-drag.js';
import {prefersReducedMotion} from './motion-preference.js';

const MOBILE = '(max-width:767px), (max-width:1023px) and (pointer:coarse)';
// Open bottom panels; the nearest match wins (a menu on top of a sheet closes by itself).
const PANELS = [
  '[data-phone-popup]',
  '.mobile-profile-sheet',
  '.mobile-app-sheet',
  '.mobile-status-sheet',
  '.mobile-community-sheet',
  '.mobile-channel-action-sheet',
  '.mobile-message-action-sheet',
  '.voice-recorder',
  '.moderator-actions-page',
  '.full-profile-modal',
  '.badge-window',
  '.deco-picker',
  '[data-m3-sheet-panel]',
  '.mooted-app>.community-members',
].join(',');
const IGNORE = 'input,textarea,select,[contenteditable=""],[contenteditable="true"],[role="slider"],[data-no-swipe],[data-m3-grip],.pw-grip,.mobile-profile-grip,.mobile-status-grip,.mobile-app-sheet-grip,.mobile-community-sheet-grip,.mobile-channel-action-grip,.mobile-message-action-grip,.voice-recorder-grip,.mobile-member-grip';
const GHOSTS = '[data-m3-ghost],[data-phone-popup-ghost],[data-surface-ghost]';
// These sheets slide themselves out from their current position when their backdrop is pressed.
const SELF_ANIMATED = '.mobile-profile-backdrop,.moderator-actions-shade,.mobile-community-sheet-shade';
// The finger must move this far before a sheet starts to follow it, so light touches do not move menus.
const DEAD_ZONE = 12;
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const touchById = (list, id) => {
  for (const touch of list || []) if (touch.identifier === id) return touch;
  return null;
};

function shadeOf(panel) {
  if (panel.matches('.mooted-app>.community-members')) {
    return document.querySelector('.mooted-app>.mobile-member-sheet-backdrop') || panel.previousElementSibling;
  }
  return panel.closest('[data-m3-open]') || panel.parentElement;
}

function restoreTranslate(panel, prior) {
  panel.style.removeProperty('translate');
  if (prior?.value) panel.style.setProperty('translate', prior.value, prior.priority);
}

// Position the sheet where the finger left it without !important priority, so the close animation
// (Web Animations API) can override it and start from that position instead of jumping.
function handOver(panel, distance) {
  panel.style.removeProperty('translate');
  panel.style.setProperty('translate', `0 ${Math.round(distance)}px`);
}

function snapBack(panel, distance, prior) {
  panel.style.removeProperty('translate');
  delete panel.dataset.phonePopupPull;
  if (distance <= 0 || prefersReducedMotion()) {
    restoreTranslate(panel, prior);
    return;
  }
  let animation;
  try {
    animation = panel.animate([{translate: `0 ${distance}px`}, {translate: '0 0'}], {duration: 190, easing: 'cubic-bezier(.2,.8,.2,1)'});
  } catch {
    restoreTranslate(panel, prior);
    return;
  }
  let finished = false;
  const done = () => {
    if (finished) return;
    finished = true;
    restoreTranslate(panel, prior);
  };
  animation.finished.then(done, done);
  setTimeout(done, 300);
}

function pressMouse(element) {
  element.dispatchEvent(new MouseEvent('mousedown', {bubbles: true, cancelable: true, view: window, button: 0}));
}

function pressMouseAll(element) {
  for (const type of ['mousedown', 'mouseup', 'click']) {
    element.dispatchEvent(new MouseEvent(type, {bubbles: true, cancelable: true, view: window, button: 0}));
  }
}

// App sheets that mobile-sheet-motion.js leaves alone (emoji, pins) have no closing copy, so slide them here.
function slideAway(panel, distance, prior, close) {
  if (prefersReducedMotion()) {
    restoreTranslate(panel, prior);
    close();
    return;
  }
  const rect = panel.getBoundingClientRect();
  const to = Math.max(window.innerHeight - rect.top + distance, rect.height + distance);
  panel.style.removeProperty('translate');
  let animation;
  try {
    animation = panel.animate([{translate: `0 ${distance}px`}, {translate: `0 ${to}px`}], {duration: 200, easing: 'cubic-bezier(.32,0,.67,0)', fill: 'forwards'});
  } catch {
    restoreTranslate(panel, prior);
    close();
    return;
  }
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    close();
  };
  Promise.race([animation.finished.catch(() => {}), delay(280)]).then(finish);
  setTimeout(() => {
    if (!panel.isConnected) return;
    animation.cancel();
    snapBack(panel, distance, prior);
  }, 650);
}

function closePanel(panel, distance, prior) {
  // Phone popup menus: keep the dragged distance for the closing copy (phone-popups.js reads it), then press the shade.
  if (panel.hasAttribute('data-phone-popup')) {
    const popupShade = panel.previousElementSibling?.classList.contains('phone-popup-shade') ? panel.previousElementSibling : null;
    if (!popupShade) {
      snapBack(panel, distance, prior);
      return;
    }
    panel.dataset.phonePopupPull = String(Math.round(distance));
    popupShade.click();
    setTimeout(() => {
      if (!panel.isConnected) return;
      delete panel.dataset.phonePopupPull;
      snapBack(panel, distance, prior);
    }, 600);
    return;
  }
  const shade = shadeOf(panel);
  if (!shade) {
    snapBack(panel, distance, prior);
    return;
  }
  // Channel details panel: its backdrop click closes it and slides it out itself.
  if (panel.matches('.mooted-app>.community-members')) {
    handOver(panel, distance);
    shade.click();
    setTimeout(() => { if (panel.isConnected) snapBack(panel, distance, prior); }, 700);
    return;
  }
  // Sheets that slide themselves out from their current position when their backdrop is pressed.
  if (shade.matches(SELF_ANIMATED)) {
    handOver(panel, distance);
    pressMouse(shade);
    setTimeout(() => {
      if (!panel.isConnected) return;
      if (panel.hasAttribute('data-m3-dismissed') || shade.hasAttribute('data-m3-dismissed')) return;
      snapBack(panel, distance, prior);
    }, 700);
    return;
  }
  // App sheets excluded from the shared open/close motion (emoji, pins) slide away here first.
  if (shade.matches('.mobile-app-sheet-backdrop') && !(panel.hasAttribute('data-m3-motion') && shade.hasAttribute('data-m3-open'))) {
    slideAway(panel, distance, prior, () => pressMouse(shade));
    return;
  }
  // Native sheets and converted dialogs: close them the normal way. mobile-sheet-motion.js copies the sheet
  // and slides the copy out from the position left by the finger.
  handOver(panel, distance);
  if (shade.matches('.mobile-status-shade,.mobile-app-sheet-backdrop,.mobile-channel-action-backdrop,.mobile-message-action-backdrop,.voice-recorder-shade,.full-profile-shade')) {
    pressMouse(shade);
  } else {
    // Converted dialogs: the same attempts mobile-sheet-motion.js uses (backdrop press, pointerdown, Escape).
    const connected = () => shade.isConnected && panel.isConnected;
    pressMouseAll(shade);
    setTimeout(() => {
      if (!connected()) return;
      shade.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, cancelable: true, isPrimary: true, button: 0}));
      setTimeout(() => {
        if (!connected()) return;
        (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', code: 'Escape', bubbles: true, cancelable: true}));
        setTimeout(() => { if (connected() && !panel.hasAttribute('data-m3-dismissed')) snapBack(panel, distance, prior); }, 180);
      }, 0);
    }, 0);
    return;
  }
  // If a close handler refused (for example while busy), put the sheet back.
  setTimeout(() => {
    if (!panel.isConnected) return;
    if (panel.hasAttribute('data-m3-dismissed') || shade.hasAttribute('data-m3-dismissed')) return;
    snapBack(panel, distance, prior);
  }, 600);
}

// Scrollable ancestors between the finger and the sheet (or the sheet itself), nearest first.
// When one of them is scrolled down, a downward pull scrolls it back up first; once it reaches the top,
// the rest of the same pull drags the sheet instead of leaving the sheet top behind.
function scrollablesBetween(target, panel) {
  const found = [];
  const add = node => {
    if (!(node instanceof Element) || node.scrollHeight <= node.clientHeight + 1) return;
    const overflow = getComputedStyle(node).overflowY;
    if (overflow === 'auto' || overflow === 'scroll' || overflow === 'overlay') found.push(node);
  };
  for (let node = target; node && node !== panel; node = node.parentElement) {
    if (!(node instanceof Element)) break;
    add(node);
  }
  add(panel);
  return found;
}

export function installMobileSheetPull() {
  if (typeof window === 'undefined' || window.__mootedSheetPull) return;
  window.__mootedSheetPull = true;
  let drag = null;
  let suppressClick = false;
  let suppressTimer = 0;
  let moveListening = false;
  // A non-passive touchmove listener anywhere on the document makes every scroll wait for JavaScript.
  // Attach it only for a touch that starts on a pullable sheet, and remove it as soon as that gesture scrolls or ends.
  const listenForMove = () => {
    if (moveListening) return;
    moveListening = true;
    document.addEventListener('touchmove', move, {passive: false, capture: true});
  };
  const stopListeningForMove = () => {
    if (!moveListening) return;
    moveListening = false;
    document.removeEventListener('touchmove', move, {passive: false, capture: true});
  };

  const suppressNextClick = () => {
    suppressClick = true;
    clearTimeout(suppressTimer);
    suppressTimer = setTimeout(() => { suppressClick = false; }, 400);
  };
  const onClick = event => {
    if (!suppressClick || !event.isTrusted) return;
    suppressClick = false;
    clearTimeout(suppressTimer);
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
  };

  const cancelDrag = restore => {
    const current = drag;
    drag = null;
    stopListeningForMove();
    if (!current) return;
    current.panel.removeAttribute('data-sheet-dragging');
    if (current.axis !== 'y') return;
    if (restore) snapBack(current.panel, current.offset, current.prior);
    else restoreTranslate(current.panel, current.prior);
  };

  const start = event => {
    if (!window.matchMedia(MOBILE).matches) return;
    if (drag) {
      if (event.touches.length > 1) cancelDrag(true);
      return;
    }
    if (event.touches.length !== 1) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.closest(IGNORE)) return;
    const panel = target.closest(PANELS);
    if (!panel || panel.closest(GHOSTS) || panel.hasAttribute('data-m3-dismissed')) return;
    // Settings is a fullscreen page on phones, not a pull-down sheet.
    if (panel.matches('.mobile-app-sheet-settings')) return;
    const rect = panel.getBoundingClientRect();
    if (rect.height <= 1 || rect.width <= 1) return;
    const scrollables = scrollablesBetween(target, panel);
    const deferred = scrollables.some(node => node.scrollTop > 0);
    const touch = event.touches[0];
    drag = {
      id: touch.identifier,
      panel,
      target,
      x: touch.clientX,
      y: touch.clientY,
      time: performance.now(),
      height: rect.height,
      axis: null,
      offset: 0,
      scrollables,
      deferred,
      prior: {value: panel.style.getPropertyValue('translate'), priority: panel.style.getPropertyPriority('translate')},
    };
    listenForMove();
  };

  const move = event => {
    if (!drag) return;
    const touch = touchById(event.touches, drag.id);
    if (event.touches.length !== 1 || !touch) {
      cancelDrag(true);
      return;
    }
    // Scrolled content scrolls back up first. When it reaches the top, this same pull continues as a sheet drag.
    if (drag.deferred) {
      if (drag.scrollables.some(node => node.isConnected && node.scrollTop > 0)) return;
      drag.deferred = false;
      drag.x = touch.clientX;
      drag.y = touch.clientY;
      drag.time = performance.now();
      if (event.cancelable) event.preventDefault();
      return;
    }
    const dx = touch.clientX - drag.x;
    const dy = touch.clientY - drag.y;
    if (!drag.axis) {
      const scrolled = scrollablesBetween(drag.target, drag.panel);
      if (scrolled.some(node => node.scrollTop > 0)) {
        // Content became scrollable after the start: let it scroll first.
        drag.deferred = true;
        drag.scrollables = scrolled;
        return;
      }
      // A downward pull on content already at the top waits in the dead zone instead of bouncing the content.
      if (dy > 0 && dy >= Math.abs(dx) * 0.85 && event.cancelable) event.preventDefault();
      if (Math.hypot(dx, dy) <= DEAD_ZONE) return;
      // Upward or sideways movement stays with the page.
      if (dy <= DEAD_ZONE || Math.abs(dx) * 1.15 > dy || !drag.panel.isConnected) {
        drag = null;
        stopListeningForMove();
        return;
      }
      drag.axis = 'y';
      drag.time = performance.now();
      drag.panel.setAttribute('data-sheet-dragging', '');
    }
    if (event.cancelable) event.preventDefault();
    if (!drag.panel.isConnected) {
      cancelDrag(false);
      return;
    }
    drag.offset = Math.max(0, dy - DEAD_ZONE);
    drag.panel.style.setProperty('translate', `0 ${drag.offset}px`, 'important');
  };

  const finish = event => {
    if (!drag) return;
    const current = drag;
    const touch = touchById(event.changedTouches, current.id);
    if (!touch) return;
    drag = null;
    stopListeningForMove();
    current.panel.removeAttribute('data-sheet-dragging');
    if (current.axis !== 'y') return;
    const distance = Math.max(0, touch.clientY - current.y - DEAD_ZONE);
    const dismiss = event.type === 'touchend' && shouldDismissSheet(distance, performance.now() - current.time, current.height);
    suppressNextClick();
    if (prefersReducedMotion()) {
      current.panel.style.removeProperty('translate');
      delete current.panel.dataset.phonePopupPull;
      if (dismiss) {
        handOver(current.panel, distance);
        closePanel(current.panel, distance, current.prior);
      } else {
        restoreTranslate(current.panel, current.prior);
      }
      return;
    }
    if (dismiss) closePanel(current.panel, distance, current.prior);
    else snapBack(current.panel, distance, current.prior);
  };

  const cancel = event => {
    if (!drag) return;
    if (touchById(event.changedTouches, drag.id) || event.touches.length === 0) cancelDrag(true);
  };

  document.addEventListener('touchstart', start, {passive: true, capture: true});
  document.addEventListener('touchend', finish, {passive: true, capture: true});
  document.addEventListener('touchcancel', cancel, {passive: true, capture: true});
  document.addEventListener('click', onClick, true);
  window.addEventListener('blur', () => cancelDrag(true));
}
