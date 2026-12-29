// Fade selected pop-ups in when they appear and out when they close.
// React unmounts these instantly, so on removal a non-interactive copy is put back in the same
// spot and faded out. Uses the Web Animations API (the app's CSS disables CSS animations).
const SURFACES = [
  '.note-author-card',                              // mini profiles (members, messages, notes)
  '.dm-profile-card',
  '.dm-member-profile-card',
  '.full-profile-shade',                            // full profile (e.g. DM top-bar name)
  '.community-events-shade',                        // events panel
  '.mooted-event-shade',
  '.server-dialog-shade:has(> .preference-dialog)', // notification + privacy settings
  '.delete-channel-shade:has(.report-wizard)',      // report community
  '.server-dialog-shade:has(.report-dialog)',
  '.announcement-follow-shade',                     // follow announcement channel
  '.channel-topic-shade',                           // channel description popout
  '.custom-emoji-info',                             // custom + default emoji popouts in messages
  '.timestamp-formats',                             // a timestamp in every format
  '.ts-shade',                                      // timestamp editor
].join(',');
// Small popup menus fade in with CSS (same keyframes as the server menu, see fri-menus.css);
// here they only get the fade-out copy.
const MENUS = [
  '.server-context-menu:not(.mobile-channel-action-sheet)',
  '.image-context-menu',
  '.emoji-favourite-menu',
  '.forum-card-context',
  '.forum-thread-menu',
  '.mooted-event-menu',
  '.note-message-menu',
  '.server-composer-menu',
  '.notes-plus-menu',
  '.voice-member-menu',
  '.full-profile-more',                             // ... on a big profile and the DM profile panel
  '.gw-pop',                                        // game search in a widget
  '.member-table-role-menu',
  '.mooted-select-menu',
  '.ps-badges-popout',                              // profile editor: badges, tag menu, tab order, save bar
  '.server-tag-menu',
  '.profile-tab-settings',
  '.ps-dock',
  '.deco-picker-shade',
  '.badge-window-shade',
  '.emoji-field-popout',
].join(',');
const IN = [{ opacity: 0, transform: 'translateY(4px) scale(.985)' }, { opacity: 1, transform: 'none' }];
const OUT = [{ opacity: 1 }, { opacity: 0 }];
const DURATION = 160;
// These also settle back down as they fade out.
const SETTLE = '.timestamp-formats,.ts-shade';
const SETTLE_OUT = [{ transform: 'none' }, { transform: 'translateY(6px) scale(.97)' }];

import { prefersReducedMotion as reducedMotion } from './motion-preference.js';
// Only the pop-up itself or a thin wrapper around it (portal/sheet), never a whole page view
// that happens to contain one — at most two levels deep.
const firstMatch = (node, selector = SURFACES) => {
  if (!(node instanceof Element)) return null;
  try {
    if (node.matches(selector)) return node;
    for (const child of node.children) {
      if (child.matches(selector)) return child;
      for (const grandchild of child.children) if (grandchild.matches(selector)) return grandchild;
    }
  } catch {}
  return null;
};
// Shades fade as a whole; cards fade with a small lift. The inner dialog of a shade gets the lift.
function fadeIn(element) {
  const target = element.matches('[class*="shade"]') ? element.firstElementChild || element : element;
  element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DURATION, easing: 'ease-out' });
  if (element.matches(SETTLE)) return void target.animate([...SETTLE_OUT].reverse(), { duration: 220, easing: 'cubic-bezier(.16,1,.3,1)' });
  if (target !== element) target.animate(IN, { duration: DURATION + 40, easing: 'cubic-bezier(.2,.8,.2,1)' });
  else element.animate(IN, { duration: DURATION, easing: 'cubic-bezier(.2,.8,.2,1)' });
}
function fadeOutGhost(removed, parent, nextSibling) {
  if (!parent?.isConnected) return;
  const ghost = removed.cloneNode(true);
  // Copies of canvases start out empty.
  const drawn = removed.querySelectorAll('canvas');
  if (drawn.length) ghost.querySelectorAll('canvas').forEach((canvas, i) => { try { canvas.getContext('2d').drawImage(drawn[i], 0, 0); } catch {} });
  ghost.setAttribute('aria-hidden', 'true');
  ghost.setAttribute('inert', '');
  ghost.dataset.surfaceGhost = '';
  ghost.style.pointerEvents = 'none';
  try { parent.insertBefore(ghost, nextSibling && nextSibling.parentNode === parent ? nextSibling : null); } catch { return; }
  const settling = ghost.matches(SETTLE) && (ghost.matches('[class*="shade"]') ? ghost.firstElementChild : ghost);
  settling?.animate?.(SETTLE_OUT, { duration: DURATION, easing: 'ease-in', fill: 'forwards' });
  const remove = () => ghost.remove();
  ghost.animate(OUT, { duration: DURATION, easing: 'ease-in', fill: 'forwards' }).finished.then(remove, remove);
  setTimeout(remove, DURATION + 120); // never leave a ghost behind if animations are paused
}

export function installSurfaceFades() {
  if (typeof window === 'undefined' || window.__mootedSurfaceFades) return;
  window.__mootedSurfaceFades = true;
  const observer = new MutationObserver(records => {
    if (reducedMotion()) return;
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (!(node instanceof Element) || node.dataset?.surfaceGhost !== undefined) continue;
        if (window.__mootedSheetMotion?.owns(node)) continue; // slides as a mobile sheet instead
        const match = firstMatch(node);
        if (match && match.isConnected) fadeIn(match);
      }
      for (const node of record.removedNodes) {
        if (!(node instanceof Element) || node.isConnected || node.dataset?.surfaceGhost !== undefined) continue; // moved, not closed
        if (node.classList.contains('profile-card-closing') || node.classList.contains('settings-closing')) continue;
        if (window.__mootedSheetMotion?.owns(node)) continue;
        if (firstMatch(node) || (node.matches?.(MENUS) && !window.matchMedia?.('(max-width:767px), (max-width:1023px) and (pointer:coarse)').matches)) fadeOutGhost(node, record.target, record.nextSibling);
      }
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
}
