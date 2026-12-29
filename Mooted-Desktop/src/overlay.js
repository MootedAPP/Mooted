'use strict';
// Game overlay: a see-through window over the game in front, with who is in your voice call and new messages. It is an
// ordinary always-on-top window: nothing is put into the game. Games in exclusive full screen therefore cover it.
// Clicks go through to the game until the shortcut unlocks it, which adds call buttons, dragging and replies.
const path = require('node:path');
const {BrowserWindow, globalShortcut, screen} = require('electron');

const DEFAULT_KEY = 'Shift+F1';
const CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];
const NOTE_MS = 7000;

// Letters, digits and F keys only: punctuation keys sit elsewhere on other keyboard layouts.
function validKey(value) {
  const parts = String(value || '').split('+'), key = parts.pop();
  if (parts.length !== new Set(parts).size || !parts.every(part => ['Ctrl', 'Alt', 'Shift'].includes(part))) return false;
  if (/^F(?:[1-9]|1\d|2[0-4])$/.test(key)) return true;
  return /^[A-Z0-9]$/.test(key) && parts.some(part => part !== 'Shift');
}

const text = (value, max) => String(value ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max);

function cleanVoice(value, picture) {
  if (!value || typeof value !== 'object' || !Array.isArray(value.people)) return null;
  return {
    channel: text(value.channel, 80), muted: value.muted === true, deafened: value.deafened === true,
    people: value.people.slice(0, 50).filter(person => person && typeof person === 'object').map(person => ({
      id: text(person.id, 80), name: text(person.name, 60) || 'Someone', avatar: picture(person.avatar),
      speaking: person.speaking === true, muted: person.muted === true, deafened: person.deafened === true,
    })),
  };
}

function createOverlay({settings, picture, onAction, onChange = () => {}, debug = () => {}}) {
  let window = null, ready = false, voice = null, front = null, unlocked = false, keyTaken = false, registered = '', notes = [], noteTimer = null, leftGame = false, backTimer = null;
  const get = key => settings.get(key);
  const key = () => (validKey(get('overlayKey')) ? get('overlayKey') : DEFAULT_KEY);
  const offFor = name => (Array.isArray(get('overlayOffGames')) ? get('overlayOffGames') : []).includes(name);
  // front: {name, rect} while a game is the window in front.
  const inGame = () => Boolean(get('overlay') && front && !offFor(front.name));
  const freshNotes = () => notes.filter(note => note.until > Date.now());
  const shownPeople = () => (!voice || get('overlayVoice') === false ? [] : voice.people.filter(person => !get('overlaySpeakingOnly') || (person.speaking && !person.muted)));

  function state() {
    const place = get('overlayVoicePlace');
    return {
      unlocked, key: key(), voice, people: unlocked ? voice?.people || [] : shownPeople(), notes: unlocked ? notes.slice(-10) : freshNotes().slice(-4),
      opacity: Math.min(100, Math.max(20, Number(get('overlayOpacity')) || 85)), corner: CORNERS.includes(get('overlayCorner')) ? get('overlayCorner') : 'top-right',
      place: place && [place.x, place.y].every(value => value >= 0 && value <= 1) ? place : {x: 0.01, y: 0.3},
    };
  }

  function create() {
    window = new BrowserWindow({
      show: false, frame: false, transparent: true, hasShadow: false, resizable: false, movable: false, minimizable: false, maximizable: false,
      fullscreenable: false, skipTaskbar: true, focusable: false, title: 'Mooted overlay', backgroundColor: '#00000000',
      webPreferences: {preload: path.join(__dirname, 'overlay-preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false},
    });
    ready = false;
    window.setAlwaysOnTop(true, 'screen-saver');
    window.setIgnoreMouseEvents(true);
    window.webContents.on('will-navigate', event => event.preventDefault());
    window.webContents.setWindowOpenHandler(() => ({action: 'deny'}));
    window.webContents.on('did-finish-load', () => { ready = true; update(); });
    // Alt+Tab or a click elsewhere while it is unlocked locks it again.
    window.on('blur', () => { if (unlocked) lock(); });
    window.on('closed', () => { window = null; ready = false; unlocked = false; });
    window.loadFile(path.join(__dirname, 'pages', 'overlay.html')).catch(() => {});
  }

  function place() {
    if (!front?.rect || !window) return;
    let bounds = front.rect;
    try { bounds = screen.screenToDipRect(null, front.rect); } catch {}
    const now = window.getBounds();
    if (['x', 'y', 'width', 'height'].some(side => Math.abs(now[side] - bounds[side]) > 1)) window.setBounds(bounds);
  }

  function shortcut() {
    const wanted = inGame() || unlocked ? key() : '';
    if (wanted === registered) return;
    if (registered) globalShortcut.unregister(registered);
    registered = '';
    if (!wanted) return;
    // Only taken while a game is in front, so the keys keep working in every other program.
    let ok = false;
    try { ok = globalShortcut.register(wanted, toggle); } catch {}
    if (ok) registered = wanted;
    if (keyTaken !== !ok) { keyTaken = !ok; onChange(); }
  }

  function update() {
    shortcut();
    clearTimeout(noteTimer);
    const fresh = freshNotes();
    if (fresh.length) noteTimer = setTimeout(update, Math.max(50, Math.min(...fresh.map(note => note.until)) - Date.now() + 20));
    const wanted = unlocked || (inGame() && (shownPeople().length > 0 || fresh.length > 0));
    if (!wanted) { if (window?.isVisible()) window.hide(); return; }
    if (!window) create();
    if (!ready) return;
    window.webContents.send('overlay:state', state());
    place();
    if (!window.isVisible()) { window.showInactive(); window.setAlwaysOnTop(true, 'screen-saver'); }
  }

  function unlock() {
    if (unlocked || !inGame()) return;
    unlocked = true;
    leftGame = false;
    clearTimeout(backTimer);
    update();
    if (!window) return;
    const open = () => {
      if (!window || !unlocked) return;
      window.setFocusable(true);
      window.setSkipTaskbar(true);
      window.setIgnoreMouseEvents(false);
      window.focus();
      window.webContents.focus();
    };
    if (ready) open(); else window.webContents.once('did-finish-load', open);
    debug('overlay unlocked');
  }
  function lock() {
    if (!unlocked) return;
    unlocked = false;
    if (window) {
      window.setIgnoreMouseEvents(true);
      // Gives the keyboard to the window behind it, the game. Hiding alone does not.
      if (window.isFocused()) window.blur();
      window.hide();
      window.setFocusable(false);
      window.setAlwaysOnTop(true, 'screen-saver');
    }
    debug('overlay locked');
    setTimeout(update, 60);
    // The game normally comes back to the front within a second. If it closed meanwhile, there is nothing to draw over.
    if (leftGame) backTimer = setTimeout(() => { front = null; update(); }, 3000);
  }
  const toggle = () => (unlocked ? lock() : unlock());

  function action(event, value) {
    if (!window || event.sender !== window.webContents || !unlocked || !value || typeof value !== 'object') return;
    if (value.type === 'close') lock();
    else if (['mute', 'deafen', 'leave'].includes(value.type)) { if (voice) onAction({type: value.type}); }
    else if (value.type === 'place') {
      const [x, y] = [Number(value.x), Number(value.y)];
      if ([x, y].every(number => number >= 0 && number <= 1)) settings.set({overlayVoicePlace: {x, y}});
    } else if (value.type === 'open' || value.type === 'reply') {
      const note = notes.find(item => item.id === value.id);
      if (!note?.target) return;
      if (value.type === 'open') { lock(); onAction({type: 'open', target: note.target}); return; }
      const content = String(value.text || '').trim().slice(0, 2000);
      if (content) onAction({type: 'reply', id: note.id, target: note.target, text: content});
    }
  }

  return {
    action,
    setVoice(value) { voice = cleanVoice(value, picture); update(); },
    // While it is unlocked the overlay itself is in front; the game underneath stays the one it belongs to.
    setFront(value) {
      if (unlocked) { leftGame = !value; return; }
      clearTimeout(backTimer);
      front = value;
      update();
    },
    // True when a message will be shown here, so it does not need a Windows notification too.
    note({title, body, icon, target}) {
      if (!inGame() || get('overlayMessages') === false) return false;
      notes = [...notes, {id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), title: text(title, 120), body: text(body, 300), icon: typeof icon === 'string' && icon.startsWith('data:image/png;base64,') ? icon : '', target, until: Date.now() + NOTE_MS}].slice(-20);
      update();
      return true;
    },
    replied(id, ok, error) { if (ready && window) window.webContents.send('overlay:replied', {id: text(id, 40), ok: ok === true, error: text(error, 200)}); },
    // A new account or a reloaded page starts empty.
    reset() { voice = null; notes = []; update(); },
    refresh() { if (unlocked && !inGame()) lock(); else update(); },
    state: () => ({key: key(), keyTaken, unlocked}),
    stop() { clearTimeout(noteTimer); clearTimeout(backTimer); if (registered) globalShortcut.unregister(registered); registered = ''; if (window && !window.isDestroyed()) window.destroy(); window = null; },
  };
}

module.exports = {createOverlay, validKey, cleanVoice, CORNERS, DEFAULT_KEY};
