// Mobile bottom-sheet behaviour shared by every popup on phones:
// - centred modal dialogs are turned into bottom sheets (data attributes, styled in m3-sheets.css);
// - every sheet slides up when it opens and slides down when it closes, with the backdrop fading;
// - the bottom navigation bar fades out and cannot be tapped while any popup covers it.
// Uses the Web Animations API because quiet-motion.css disables CSS animations and transitions.
// React unmounts popups instantly, so on close a non-interactive copy is put back and slid out
// (same idea as surface-fades.js).
import { ownBack, historyIgnore } from './mobile-history.js';
import {shouldDismissSheet} from './use-sheet-drag.js';

const MOBILE_QUERY = '(max-width:767px), (max-width:1023px) and (pointer:coarse)';
const mobileQuery = typeof window !== 'undefined' ? window.matchMedia?.(MOBILE_QUERY) : null;
const isMobile = () => mobileQuery?.matches ?? false;
import {prefersReducedMotion as reducedMotion} from './motion-preference.js';

// Popups that already are bottom sheets on mobile: [backdrop, panel].
const NATIVE = [
  // Keep the scrolling emoji grid out of the animated sheet layer on WebKit.
  ['.mobile-app-sheet-backdrop:not(:has(> :is(.mobile-app-sheet-emoji,.mobile-app-sheet-pins)))', '.mobile-app-sheet'],
  ['.mobile-community-sheet-shade', '.mobile-community-sheet'],
  ['.mobile-status-shade', '.mobile-status-sheet'],
  ['.mobile-profile-backdrop', '.mobile-profile-sheet'],
  ['.mobile-channel-action-backdrop', '.mobile-channel-action-sheet'],
  ['.mobile-message-action-backdrop', '.mobile-message-action-sheet'],
  ['.voice-recorder-shade', '.voice-recorder'],
  ['.moderator-actions-shade', '.moderator-actions-page'],
  ['.full-profile-shade', '.full-profile-modal'],
  ['.badge-window-shade', '.badge-window'],
  ['.deco-picker-shade', '.deco-picker'],
];
// Centred modal dialogs that become bottom sheets on mobile. Their dialog is the first child.
// Left out on purpose: viewers (images, PDFs), emoji pickers, full-screen settings pages, and popups
// other mobile work owns (create channel, events, status editor).
const CONVERT = [
  '.community-modal-shade',          // Add / create / join a community
  '.server-dialog-shade',            // report, notification + privacy settings, invites, ...
  '.invite-create-shade',
  '.delete-channel-shade',           // confirm dialogs: delete, leave, report, member actions, ...
  '.delete-message-shade',
  '.community-delete-shade',
  '.dm-modal-shade',
  '.username-modal-backdrop',        // account dialogs (username, email, password, ...)
  '.pin-message-shade',
  '.external-link-shade',
  '.embed-remove-shade',
  '.profile-block-shade',
  '.timeout-member-shade',
  '.duplicate-channel-shade',
  '.private-access-shade',
  '.private-chat-shade',             // private chat: lock, safety check and recovery code
  '.report-shade',                   // report dialog, including reports from private chats
  '.install-app-shade',
  '.add-account-popup-shade',
  '.voice-warning-shade',
  '.message-rate-limit-shade',
  '.community-forward-shade',
  '.reaction-details-shade',
  '.forum-modal-shade',
  '.community-crop-shade',
  '.staff-report-dialog-shade',
  '.staff-confirm-overlay',
  '.dev-modal-shade',
  '.manage-accounts-shade',
  '.channel-delete-confirm-shade',
  '.poll-dialog-backdrop',
  '.ts-shade',
  '.chset-picker-shade',
  '.channel-topic-shade',
  '.template-use-shade',
  '.member-mod-shade',
  '.stage-dialog-layer',
  '.bot-install-dialog-shade',
  '.act-picker-backdrop',
  'body>.discover-preview',         // Explore: community preview
  '.transfer-ownership-shade',       // members page: transfer server ownership
  '.pw-dialog-shade',                // profile editor: add and edit profile widgets
].join(',');
const NATIVE_SHADES = NATIVE.map(([shade]) => shade).join(',');
const SHADES = NATIVE_SHADES + ',' + CONVERT;
// Anything that may be a full-width layer over the bottom of the screen.
const LAYERS = '[class*="shade"],[class*="backdrop"],[class*="overlay"],[aria-modal="true"],[data-m3-sheet]';
const GHOST = '[data-m3-ghost],[data-surface-ghost],[data-phone-popup-ghost]';

const OPEN = {duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)'};
const CLOSE = {duration: 220, easing: 'cubic-bezier(.32,0,.67,0)'};
const TRANSPARENT = 'rgba(0, 0, 0, 0)';

const skipShade = shade => !(shade instanceof Element) || shade.matches(GHOST) || Boolean(shade.parentElement?.closest('.mobile-app-sheet,[data-m3-ghost]'));

function panelOf(shade) {
  for (const [selector, panel] of NATIVE) if (shade.matches(selector)) return shade.querySelector(panel);
  for (const child of shade.children) if (!child.matches('[data-m3-grip],script,style,template')) return child;
  return null;
}

// The shade itself or one at most two levels inside a thin wrapper (portal layer), never a whole view.
function shallowShade(node) {
  if (!(node instanceof Element)) return null;
  if (node.matches(SHADES)) return node;
  for (const child of node.children) {
    if (child.matches(SHADES)) return child;
    for (const grandchild of child.children) if (grandchild.matches(SHADES)) return grandchild;
  }
  return null;
}

// ---- centred modal -> bottom sheet ------------------------------------------------------------
function convert(shade) {
  if (!shade.matches(CONVERT) || skipShade(shade)) return;
  const panel = panelOf(shade);
  // Already converted (React may swap the dialog element, e.g. between wizard steps; then redo it).
  if (!panel || panel.hasAttribute('data-m3-sheet-panel') || panel.matches('.devices-panel')) return; // Devices is its own settings page now
  shade.setAttribute('data-m3-sheet', '');
  panel.setAttribute('data-m3-sheet-panel', '');
  if (shade.hasAttribute('data-m3-open')) panel.setAttribute('data-m3-motion', '');
  const style = getComputedStyle(panel);
  const top = parseFloat(style.paddingTop) || 0, bottom = parseFloat(style.paddingBottom) || 0;
  panel.style.setProperty('padding-top', `${Math.max(top, 8) + 14}px`, 'important');
  panel.style.setProperty('padding-bottom', `calc(${Math.max(bottom, 12)}px + env(safe-area-inset-bottom, 0px))`, 'important');
  addGrip(shade, panel);
}

function addGrip(shade, panel) {
  if (panel.querySelector(':scope>[data-m3-grip]')) return;
  const grip = document.createElement('div');
  grip.setAttribute('data-m3-grip', '');
  grip.setAttribute('aria-hidden', 'true');
  grip.append(document.createElement('span'));
  panel.insertBefore(grip, panel.firstChild);
  let drag = null;
  grip.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || !isMobile()) return;
    event.preventDefault();
    event.stopPropagation();
    drag = {id: event.pointerId, y: event.clientY, time: performance.now(), height: panel.getBoundingClientRect().height};
    try { grip.setPointerCapture(event.pointerId); } catch {}
  });
  grip.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    event.preventDefault();
    panel.style.setProperty('translate', `0 ${Math.max(0, event.clientY - drag.y)}px`, 'important');
  });
  const end = (event, cancelled) => {
    if (!drag || drag.id !== event.pointerId) return;
    const distance = Math.max(0, event.clientY - drag.y);
    const dismiss = !cancelled && shouldDismissSheet(distance, performance.now() - drag.time, drag.height);
    drag = null;
    if (dismiss) dismissConverted(shade, panel, distance);
    else settle(panel, distance, 0, () => panel.style.removeProperty('translate'));
  };
  grip.addEventListener('pointerup', event => end(event, false));
  grip.addEventListener('pointercancel', event => end(event, true));
}

function settle(panel, from, to, done) {
  if (reducedMotion()) { done(); return; }
  panel.style.removeProperty('translate');
  let animation = panel.animate([{translate: `0 ${from}px`}, {translate: `0 ${to}px`}], {duration: 180, easing: 'ease-out'});
  let locked = false;
  if (getComputedStyle(panel).translate === 'none') {
    // `translate` is locked by an !important rule: use transform instead.
    locked = true;
    animation.cancel();
    animation = panel.animate([{transform: `translateY(${from}px)`}, {transform: `translateY(${to}px)`}], {duration: 180, easing: 'ease-out'});
  }
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    // A dismissed sheet keeps its final offset without !important so the closing copy starts from there.
    if (to && !locked) panel.style.setProperty('translate', `0 ${to}px`);
    done();
  };
  animation.finished.then(finish, finish);
  setTimeout(finish, 320);
}

// Swipe-down on a converted dialog: slide it away, then close it the way a backdrop tap would.
function dismissConverted(shade, panel, distance) {
  const offscreen = Math.max(window.innerHeight - panel.getBoundingClientRect().top + distance, panel.offsetHeight);
  panel.setAttribute('data-m3-dismissed', '');
  settle(panel, distance, offscreen, () => requestClose(shade, panel));
}

const tick = () => new Promise(resolve => setTimeout(resolve, 0));
async function requestClose(shade, panel) {
  const attempts = [
    () => ['mousedown', 'mouseup', 'click'].forEach(type => shade.dispatchEvent(new MouseEvent(type, {bubbles: true, cancelable: true, view: window, button: 0}))),
    () => shade.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, cancelable: true, isPrimary: true, button: 0})),
    () => (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', code: 'Escape', bubbles: true, cancelable: true})),
  ];
  for (const attempt of attempts) {
    if (!shade.isConnected) return;
    attempt();
    await tick();
  }
  setTimeout(() => {
    if (!shade.isConnected || !panel.isConnected) return; // closed
    // This dialog refused to close (e.g. busy): bring it back.
    panel.removeAttribute('data-m3-dismissed');
    const current = parseFloat(getComputedStyle(panel).translate.split(' ')[1]) || 0;
    settle(panel, current, 0, () => panel.style.removeProperty('translate'));
  }, 60);
}

// ---- open / close motion ---------------------------------------------------------------------
function fadeBackdrop(shade, opening, timing) {
  const color = getComputedStyle(shade).backgroundColor;
  if (!color || color === TRANSPARENT) return;
  const frames = [{backgroundColor: TRANSPARENT}, {backgroundColor: color}];
  let locked = shade.getAttribute('data-m3-fade') === 'opacity';
  if (!locked) {
    const animation = shade.animate(opening ? frames : frames.reverse(), {...timing, fill: opening ? 'none' : 'forwards'});
    // Backgrounds set with !important can't be animated (only detectable while opening); fade the layer instead.
    if (opening && getComputedStyle(shade).backgroundColor === color) {
      animation.cancel();
      shade.setAttribute('data-m3-fade', 'opacity');
      locked = true;
    }
  }
  if (locked) {
    shade.animate(opening ? [{opacity: 0}, {opacity: 1}] : [{opacity: 1}, {opacity: 0}], {...timing, fill: opening ? 'none' : 'forwards'});
  }
}

function slide(panel, opening, timing, from = 0) {
  const distance = Math.max(window.innerHeight - panel.getBoundingClientRect().top, 80);
  const frames = opening ? [{translate: `0 ${distance}px`}, {translate: '0 0'}] : [{translate: `0 ${from}px`}, {translate: `0 ${distance + from}px`}];
  const animation = panel.animate(frames, {...timing, fill: opening ? 'none' : 'forwards'});
  if (getComputedStyle(panel).translate === 'none') {
    // `translate` is locked by an !important rule: use transform instead.
    animation.cancel();
    const transform = frames.map(frame => ({transform: `translateY(${frame.translate.split(' ')[1]})`}));
    return panel.animate(transform, {...timing, fill: opening ? 'none' : 'forwards'});
  }
  return animation;
}

// Last position seen before a tap/tap-close removed a sheet. A removed element can no longer be measured.
const offsetSnapshots = new WeakMap();
const openShades = new Set();
function visibleOffset(element) {
  try {
    const style = getComputedStyle(element);
    const translate = style.translate;
    if (translate && translate !== 'none') {
      const value = parseFloat(translate.split(' ')[1]);
      if (Number.isFinite(value)) return value;
    }
    const matrix = style.transform && style.transform !== 'none' && style.transform.match(/matrix\(([^)]+)\)/);
    if (matrix) {
      const parts = matrix[1].split(',').map(parseFloat);
      if (parts.length === 6 && Number.isFinite(parts[5])) return parts[5];
    }
  } catch {}
  return null;
}
function rememberOffsets() {
  if (!isMobile()) return;
  // Called on every tap and key press: keep the open sheets in a set instead of scanning the whole page.
  if (!openShades.size) return;
  for (const shade of openShades) {
    if (!shade.isConnected || !shade.hasAttribute('data-m3-open')) { openShades.delete(shade); continue; }
    const panel = panelOf(shade);
    if (!panel) continue;
    const offset = visibleOffset(panel);
    if (offset != null) offsetSnapshots.set(shade, offset);
  }
}

// How far down a sheet currently is, including an opening or drag animation that has not finished yet.
function currentOffset(element) {
  if (!element) return 0;
  const inline = element.style.getPropertyValue('translate');
  if (inline && inline !== 'none') {
    const value = parseFloat(inline.split(' ')[1]);
    if (Number.isFinite(value)) return value;
  }
  const transform = element.style.getPropertyValue('transform');
  const moved = transform && transform.match(/translateY\((-?[\d.]+)px\)/);
  if (moved) return parseFloat(moved[1]) || 0;
  let offset = null;
  try {
    for (const animation of element.getAnimations?.() || []) {
      const frames = animation.effect?.getKeyframes?.();
      const progress = animation.effect?.getComputedTiming?.()?.progress;
      if (!frames?.length || progress == null) continue;
      const read = frame => {
        if (typeof frame.translate === 'string' && frame.translate !== 'none') {
          const value = parseFloat(frame.translate.split(' ')[1]);
          return Number.isFinite(value) ? value : null;
        }
        const match = String(frame.transform || '').match(/translateY\((-?[\d.]+)px\)/);
        return match ? parseFloat(match[1]) || 0 : null;
      };
      const first = read(frames[0]), last = read(frames[frames.length - 1]);
      if (first == null || last == null) continue;
      offset = first + (last - first) * progress;
      break;
    }
  } catch {}
  if (offset != null) return offset;
  try {
    const computed = getComputedStyle(element).translate;
    const value = computed && computed !== 'none' ? parseFloat(computed.split(' ')[1]) : NaN;
    return Number.isFinite(value) ? value : 0;
  } catch { return 0; }
}

// A popup opened from another popup sits above it, however the stylesheets order their layers.
function raiseAbove(shade) {
  if (shade.hasAttribute('data-m3-raised')) return;
  shade.setAttribute('data-m3-raised', '');
  let top = 0;
  for (const node of document.querySelectorAll(`${SHADES},.phone-popup-shade,[data-phone-popup]`)) {
    if (node === shade || node.contains(shade) || shade.contains(node)) continue;
    const value = parseFloat(getComputedStyle(node).zIndex);
    if (Number.isFinite(value) && value > top) top = value;
  }
  const own = parseFloat(getComputedStyle(shade).zIndex) || 0;
  if (top + 1 > own) shade.style.setProperty('z-index', String(Math.ceil(top + 1)), 'important');
}

function animateOpen(shade) {
  if (shade.hasAttribute('data-m3-open') || skipShade(shade) || !isMobile()) return;
  shade.setAttribute('data-m3-open', '');
  openShades.add(shade);
  raiseAbove(shade);
  const panel = panelOf(shade);
  if (panel) panel.setAttribute('data-m3-motion', '');
  if (reducedMotion()) return;
  fadeBackdrop(shade, true, {duration: 220, easing: 'ease-out'});
  if (panel) slide(panel, true, OPEN);
}

// Remember scroll positions inside sheets so the closing copy doesn't jump to the top.
const scrolled = new Set();
const scrollTops = new WeakMap();
function rememberScroll(event) {
  const target = event.target;
  if (!(target instanceof Element) || !target.closest('[data-m3-open]')) return;
  scrolled.add(target);
  scrollTops.set(target, target.scrollTop);
}
function pathFrom(root, node) {
  const path = [];
  for (let current = node; current && current !== root; current = current.parentElement) {
    if (!current.parentElement) return null;
    path.unshift([...current.parentElement.children].indexOf(current));
  }
  return path;
}

function animateClose(removed, shade, parent, nextSibling) {
  if (!parent?.isConnected || shade.hasAttribute('data-m3-dismissed')) return;
  const panel = panelOf(shade);
  const ghost = removed.cloneNode(true);
  ghost.setAttribute('data-m3-ghost', '');
  ghost.setAttribute('data-surface-ghost', '');
  ghost.setAttribute('aria-hidden', 'true');
  ghost.setAttribute('inert', '');
  ghost.style.setProperty('pointer-events', 'none', 'important');
  try { parent.insertBefore(ghost, nextSibling && nextSibling.parentNode === parent ? nextSibling : null); } catch { return; }
  const remove = () => ghost.remove();
  setTimeout(remove, CLOSE.duration + 160); // never leave a copy behind if animations are paused
  const ghostShade = removed === shade ? ghost : ghost.querySelector(':scope [data-m3-open]') || ghost;
  const ghostPanel = panel && ghostShade.querySelector(':scope [data-m3-motion]');
  for (const element of [...scrolled]) {
    if (!removed.contains(element)) continue;
    scrolled.delete(element);
    const path = pathFrom(removed, element);
    let copy = path && ghost;
    for (const index of path || []) copy = copy?.children[index];
    if (copy) copy.scrollTop = scrollTops.get(element) || 0;
  }
  fadeBackdrop(ghostShade, false, {duration: CLOSE.duration, easing: 'ease-in'});
  if (!ghostPanel) return;
  if (panel.hasAttribute('data-m3-dismissed')) { ghostPanel.style.setProperty('visibility', 'hidden', 'important'); return; }
  // Start where the sheet was on screen, so a sheet closed mid-animation never jumps back up first.
  const seen = offsetSnapshots.get(shade);
  offsetSnapshots.delete(shade);
  const from = seen ?? currentOffset(panel) ?? (parseFloat(getComputedStyle(ghostPanel).translate.split(' ')[1]) || 0);
  slide(ghostPanel, false, CLOSE, from).finished.then(remove, remove);
}

// ---- bottom navigation bar -------------------------------------------------------------------
// The You bar dock replaced the old bottom tab bar; keep the old class too for safety.
const NAV_SELECTOR = 'body>.mobile-bottom-navigation,body>.mobile-you-bar';
const navBars = () => [...document.querySelectorAll(NAV_SELECTOR)];
let popupOpen = false, navPoll = null;
function coversNavigation(element) {
  if (element.closest(GHOST) || element.closest('.mobile-bottom-navigation,.mobile-you-bar')) return false;
  const style = getComputedStyle(element);
  if ((style.position !== 'fixed' && style.position !== 'absolute') || style.display === 'none' || style.visibility === 'hidden') return false;
  const rect = element.getBoundingClientRect();
  return rect.width >= window.innerWidth * .9 && rect.height >= 120 && rect.bottom > window.innerHeight - 56 && rect.top < window.innerHeight - 60;
}
// Any other menu or dialog that reaches down to where the bar is, however it was made.
const POPUPS = '[role=dialog],[role=alertdialog],[role=menu],[role=listbox],dialog[open],.server-context-menu,[data-phone-popup]';
function popupUnderBar() {
  if (document.querySelector('[data-phone-popup]:not([data-phone-popup-ghost])')) return true;
  if (!document.querySelector(POPUPS)) return false;
  return [.2, .5, .8].some(x => document.elementsFromPoint(window.innerWidth * x, window.innerHeight - 30)
    .some(node => { const popup = node.closest(POPUPS); return popup && !popup.closest(GHOST) && !popup.closest('.mobile-bottom-navigation,.mobile-you-bar'); }));
}
function updateNavigation() {
  const open = isMobile() && ([...document.querySelectorAll(LAYERS)].some(coversNavigation) || popupUnderBar());
  if (open === popupOpen) {
    // Keep a re-mounted bar in step.
    for (const nav of navBars()) if (nav.inert !== open) { nav.inert = open; nav.style.opacity = open ? '0' : ''; }
    return;
  }
  popupOpen = open;
  // Some popups (e.g. the member sheet) open and close by class changes deep in the app, which the
  // observer doesn't watch; re-check now and then while one is open.
  clearInterval(navPoll);
  navPoll = open ? setInterval(scheduleNavigation, 400) : null;
  document.body.classList.toggle('m3-popup-open', open);
  for (const nav of navBars()) {
    nav.inert = open;
    for (const animation of nav.getAnimations?.() || []) { try { animation.cancel(); } catch {} }
    nav.style.opacity = open ? '0' : '';
    if (reducedMotion()) continue;
    try { nav.animate(open ? [{opacity: 1}, {opacity: 0}] : [{opacity: 0}, {opacity: 1}], {duration: open ? 160 : 210, easing: 'ease-out'}); } catch {}
  }
}
// Several body classes can change in one frame (keyboard, dock handoff, drawer motion): check once per frame.
let navFrame = 0;
function scheduleNavigation() {
  if (navFrame) return;
  const schedule = window.requestAnimationFrame || (callback => setTimeout(callback, 0));
  navFrame = schedule(() => { navFrame = 0; updateNavigation(); });
}

const relevant = node => node instanceof Element && (node.matches(`${LAYERS},${POPUPS},.mobile-bottom-navigation,.mobile-you-bar`) || Boolean(node.querySelector(`${LAYERS},${POPUPS}`)));

// surface-fades.js asks this so it doesn't also fade popups that slide here.
function owns(node) {
  if (!isMobile() || reducedMotion()) return false;
  const shade = shallowShade(node);
  return Boolean(shade && !skipShade(shade));
}

// ---- Back button and Escape ------------------------------------------------------------------
// The popup on top: the last open sheet in the DOM (portals are appended in the order they open).
function topShade() {
  return [...document.querySelectorAll('[data-m3-open]')].filter(shade => shade.isConnected && !skipShade(shade)).at(-1) || null;
}

// Android Back (popstate) while a popup covers the screen closes that popup instead of changing the
// screen underneath it: the history step is undone with history.forward(), and no other popstate
// listener (router, mobile navigation) sees either step. Settings keeps its own Back handling.
let undoingBack = false, undoTimer = 0;
function quietHistoryPop(event) {
  if (historyIgnore.count <= 0) return;
  historyIgnore.count--;
  undoingBack = false;
  clearTimeout(undoTimer);
  event.stopImmediatePropagation();
}
function backClosesPopup(event) {
  if (ownBack.pending) return; // Mooted itself is stepping back, not the person
  if (undoingBack) { undoingBack = false; clearTimeout(undoTimer); event.stopImmediatePropagation(); return; }
  // The image viewer sits above everything else but is not a sheet, so it is closed with its own button.
  const image = [...document.querySelectorAll('body>.image-lightbox')].at(-1);
  if (!isMobile() || (!popupOpen && !image)) return;
  const shade = topShade();
  if (!image && (!shade || shade.querySelector('.mobile-app-sheet-settings'))) return;
  event.stopImmediatePropagation();
  undoingBack = true;
  undoTimer = setTimeout(() => { undoingBack = false; }, 1000);
  history.forward();
  if (image) image.querySelector('.image-lightbox-close')?.click();
  else requestClose(shade, panelOf(shade));
}

// Escape on a converted dialog that has no Escape handling of its own closes it like a backdrop tap.
function escapeClosesDialog(event) {
  if (event.key !== 'Escape' || !event.isTrusted || event.defaultPrevented || !isMobile()) return;
  const shade = topShade();
  if (!shade?.matches(CONVERT)) return;
  setTimeout(() => { if (shade.isConnected && topShade() === shade) requestClose(shade, panelOf(shade)); }, 0);
}

export function installMobileSheetMotion() {
  if (typeof window === 'undefined' || window.__mootedSheetMotion) return;
  window.__mootedSheetMotion = {owns};
  // Registered before any React effect, so it runs before the router's popstate listener.
  window.addEventListener('popstate', quietHistoryPop, true);
  window.addEventListener('popstate', backClosesPopup, true);
  for (const type of ['pointerdown', 'mousedown', 'click', 'keydown']) window.addEventListener(type, rememberOffsets, true);
  window.addEventListener('keydown', escapeClosesDialog);
  document.addEventListener('scroll', rememberScroll, true);
  const scan = root => {
    if (!isMobile()) return;
    const shades = root.matches?.(SHADES) ? [root] : [];
    shades.push(...root.querySelectorAll(SHADES));
    for (const shade of shades) {
      if (skipShade(shade)) continue;
      if (shade.hasAttribute('data-m3-open')) openShades.add(shade);
      convert(shade);
      animateOpen(shade);
    }
  };
  scan(document.body);
  // Elements of closed sheets must not stay in `scrolled` (it would keep their detached DOM alive).
  const forgetDetached = () => { for (const element of scrolled) if (!element.isConnected) scrolled.delete(element); };
  const observer = new MutationObserver(records => {
    // Desktop: nothing here converts or animates, so skip the per-node selector work on every DOM change
    // (a switch back to mobile re-checks the navigation through the media query listener below).
    if (!isMobile()) { if (scrolled.size) forgetDetached(); return; }
    let check = false;
    for (const record of records) {
      if (record.type === 'attributes') { check = true; continue; }
      for (const node of record.addedNodes) {
        if (!(node instanceof Element) || node.matches(GHOST)) continue;
        if (node.parentElement?.hasAttribute('data-m3-sheet')) convert(node.parentElement);
        scan(node);
        check ||= relevant(node);
      }
      for (const node of record.removedNodes) {
        if (!(node instanceof Element) || node.isConnected || node.matches(GHOST)) continue;
        check ||= relevant(node);
        const shade = shallowShade(node);
        if (shade?.hasAttribute('data-m3-open') && !reducedMotion()) animateClose(node, shade, record.target, record.nextSibling);
      }
    }
    if (scrolled.size) forgetDetached(); // after animateClose has copied their scroll positions
    for (const shade of openShades) if (!shade.isConnected) openShades.delete(shade);
    if (check) scheduleNavigation();
  });
  observer.observe(document.body, {childList: true, subtree: true});
  // Body classes (chat mode, keyboard, drawer) change which layers are visible.
  new MutationObserver(scheduleNavigation).observe(document.body, {attributes: true, attributeFilter: ['class']});
  mobileQuery?.addEventListener?.('change', scheduleNavigation);
  // Taps open most popups; catch the ones that appear through a class change.
  document.addEventListener('click', () => { if (isMobile()) { setTimeout(scheduleNavigation, 0); setTimeout(scheduleNavigation, 300); } }, true);
  window.addEventListener('resize', scheduleNavigation);
}
