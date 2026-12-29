'use strict';
const {
  app, BrowserWindow, WebContentsView, Tray, Menu, nativeImage, shell, session, ipcMain, desktopCapturer,
  Notification, screen, nativeTheme, clipboard,
} = require('electron');
const path = require('node:path');
const settings = require('./settings');
const {createPushToTalk} = require('./push-to-talk');
const {createUpdater} = require('./updater');
const {createGameDetector} = require('./games');
const {createOverlay, validKey, CORNERS} = require('./overlay');

// Development runs get their own ID: Electron makes a Start-menu shortcut to electron.exe for an ID without one
// the first time it shows a notification, and with the shared ID Windows then names and draws Mooted as "Electron".
const APP_ID = app.isPackaged ? 'app.mooted.desktop' : 'app.mooted.desktop.dev';
const PROTOCOL = 'mooted';
const ASSETS = path.join(__dirname, 'assets');
const APP_ICON = path.join(ASSETS, 'icon.ico');
const BACKGROUND = '#111017';
// Built-in title bar: pages/titlebar.html draws the bar and its own minimise/maximise/close buttons, and the Mooted page
// sits in a view below it. The bar takes the colour the page draws along its top edge, so it follows colour themes
// (which paint gradients behind translucent layers, so no single CSS colour describes them).
const TITLEBAR_HEIGHT = 22;
// Hosts that may be opened inside the app window during a sign-in or account-connection flow.
const IN_APP_HOSTS = new Set(['github.com']);
const debug = (...args) => { if (process.env.MOOTED_DEBUG) console.log('[mooted]', ...args); };

// Keep Electron's profile away from %APPDATA%\Mooted (used by an older, unrelated client). Development runs get their
// own profile: sharing it also shared the single-instance lock, so opening the installed app focused the dev window
// (signed in to a local test server) and looked like being signed out.
app.setPath('userData', path.join(app.getPath('appData'), app.isPackaged ? 'mooted-desktop' : 'mooted-desktop-dev'));
app.setAppUserModelId(APP_ID);
// Windows settings › Hardware acceleration. Takes effect on the next start.
const hardwareAccelerationActive = settings.get('hardwareAcceleration') !== false;
if (!hardwareAccelerationActive) app.disableHardwareAcceleration();
// Media keys stay with the user's music player instead of pausing Mooted's audio.
app.commandLine.appendSwitch('disable-features', 'HardwareMediaKeyHandling,MediaSessionService');
nativeTheme.themeSource = 'dark';

// A second launch hands its arguments (links, --quit) to the running instance and exits.
if (!app.requestSingleInstanceLock()) {
  app.quit();
  process.exit(0);
}
// "--quit" with nothing running: there is nothing to close.
if (process.argv.includes('--quit')) {
  app.exit(0);
  process.exit(0);
}

let mainWindow = null;
let appView = null; // the Mooted page (WebContentsView below the title bar)
const appContents = () => (appView && !appView.webContents.isDestroyed() ? appView.webContents : null);
let tray = null;
let quitting = false;
let unreadCount = 0;
let pendingLink = null;
let pageReady = false;
let lastVoiceSettings = {inputMode: null, pushToTalkKey: null};

const startHidden = process.argv.includes('--hidden');
// The app only ever talks to this server. There is deliberately no setting, argument or environment variable for it.
const SERVER_ORIGIN = 'https://mooted.app';

function originOf(url) {
  try { return new URL(url).origin; } catch { return null; }
}
const isServerUrl = url => originOf(url) === SERVER_ORIGIN;
const isLocalPage = url => typeof url === 'string' && url.startsWith('file:') && url.includes('/src/pages/');

function openExternal(url) {
  let parsed;
  try { parsed = new URL(url); } catch { return; }
  if (['http:', 'https:', 'mailto:'].includes(parsed.protocol)) shell.openExternal(parsed.href).catch(() => {});
}

// ---------------------------------------------------------------------------------------------------------------
// mooted:// and invite/gift links
// ---------------------------------------------------------------------------------------------------------------
function linkFromArgs(argv) {
  return argv.find(arg => typeof arg === 'string' && (arg.toLowerCase().startsWith(PROTOCOL + '://') || /^https?:\/\//i.test(arg)));
}

// Turns mooted://invite/CODE, mooted://gift/CODE, mooted://channels/..., or a Mooted web link into an app path.
function appPathForLink(raw) {
  let url;
  try { url = new URL(raw); } catch { return null; }
  let pathname;
  if (url.protocol === PROTOCOL + ':') {
    pathname = '/' + [url.hostname, url.pathname.replace(/^\/+/, '')].filter(Boolean).join('/');
  } else if (['http:', 'https:'].includes(url.protocol)) {
    if (!/^(?:www\.)?mooted\.app$/i.test(url.hostname)) return null;
    pathname = url.pathname;
  } else return null;
  pathname = pathname.replace(/\/+$/, '') || '/';
  if (/^\/invite\/[A-Za-z0-9_-]{1,100}$/.test(pathname)) return {path: pathname, kind: 'invite'};
  if (/^\/gift\/[A-Za-z0-9_-]{1,64}$/.test(pathname)) return {path: pathname, kind: 'gift'};
  if (/^\/channels\/[A-Za-z0-9@_-]{1,64}(?:\/[A-Za-z0-9_-]{1,64}){0,2}$/.test(pathname)) return {path: pathname, kind: 'page'};
  return {path: '/channels/@me', kind: 'page'};
}

function handleLink(raw) {
  const target = appPathForLink(raw);
  if (!target) return;
  showWindow();
  const wc = appContents();
  if (!wc || !pageReady || !isServerUrl(wc.getURL())) {
    pendingLink = target;
    if (wc && !isServerUrl(wc.getURL())) loadServer();
    return;
  }
  // Plain "open Mooted" links, and channels, open in the running page, so a call isn't cut off by a reload.
  if (target.path === '/channels/@me') return;
  const channel = /^\/channels\/(\d{1,20})\/(\d{1,20})$/.exec(target.path);
  if (channel) {
    wc.executeJavaScript(
      `dispatchEvent(new CustomEvent('mooted-open-cross-server-channel', {detail: {communityId: ${JSON.stringify(channel[1])}, id: ${JSON.stringify(channel[2])}}}));`,
    ).catch(() => {});
    return;
  }
  if (target.kind === 'invite') {
    // The web router reacts to popstate, so an invite opens without reloading (keeps a running call alive).
    wc.executeJavaScript(
      `history.pushState({}, '', ${JSON.stringify(target.path)}); dispatchEvent(new PopStateEvent('popstate'));`,
    ).catch(() => {});
  } else {
    // Gift codes and channel routes are read when the client starts, so these need a page load.
    wc.loadURL(SERVER_ORIGIN + target.path);
  }
}

function registerProtocol() {
  // Only the installed app claims mooted:// links; a development run (electron .) leaves the registration alone
  // unless MOOTED_REGISTER_PROTOCOL is set.
  if (app.isPackaged) app.setAsDefaultProtocolClient(PROTOCOL);
  else if (process.env.MOOTED_REGISTER_PROTOCOL) app.setAsDefaultProtocolClient(PROTOCOL, process.execPath, [path.resolve(process.argv[1])]);
}

// ---------------------------------------------------------------------------------------------------------------
// Window
// ---------------------------------------------------------------------------------------------------------------
function visibleOnSomeDisplay(bounds) {
  return screen.getAllDisplays().some(({workArea: a}) =>
    bounds.x < a.x + a.width - 40 && bounds.x + bounds.width > a.x + 40 &&
    bounds.y >= a.y && bounds.y < a.y + a.height - 40);
}

function initialBounds() {
  const saved = settings.get('window');
  const fallback = {width: 1280, height: 800};
  if (!saved || !Number.isFinite(saved.width) || !Number.isFinite(saved.height)) return {bounds: fallback, maximized: false};
  const bounds = {width: Math.max(940, saved.width), height: Math.max(560, saved.height)};
  if (Number.isFinite(saved.x) && Number.isFinite(saved.y) && visibleOnSomeDisplay({...bounds, x: saved.x, y: saved.y})) {
    bounds.x = saved.x;
    bounds.y = saved.y;
  }
  return {bounds, maximized: Boolean(saved.maximized)};
}

function rememberBounds(immediate = false) {
  if (!mainWindow || mainWindow.isDestroyed() || mainWindow.isMinimized() || mainWindow.isFullScreen()) return;
  const maximized = mainWindow.isMaximized();
  const bounds = {...mainWindow.getNormalBounds(), maximized};
  settings.set({window: bounds}, {immediate});
}

// A window that starts hidden (login, --hidden) and was last maximised is maximised when it is first shown:
// maximize() would show it straight away.
let maximiseWhenShown = false;
function showWindow() {
  if (!mainWindow) return;
  if (maximiseWhenShown) { maximiseWhenShown = false; mainWindow.maximize(); }
  if (mainWindow.isMinimized()) mainWindow.restore();
  if (!mainWindow.isVisible()) mainWindow.show();
  mainWindow.focus();
  appContents()?.focus();
}

function loadServer(pathname = '/channels/@me') {
  pageReady = false;
  appContents()?.loadURL(SERVER_ORIGIN + pathname).catch(() => {});
}

function showOfflinePage(errorDescription) {
  const query = {error: errorDescription || ''};
  appContents()?.loadFile(path.join(__dirname, 'pages', 'offline.html'), {query}).catch(() => {});
}

function layoutAppView() {
  if (!mainWindow || mainWindow.isDestroyed() || !appView) return;
  const [width, height] = mainWindow.getContentSize();
  const top = mainWindow.isFullScreen() ? 0 : TITLEBAR_HEIGHT;
  appView.setBounds({x: 0, y: top, width, height: Math.max(0, height - top)});
}

let titlebarColor = BACKGROUND;
function setTitlebarColor(hex) {
  if (!mainWindow || mainWindow.isDestroyed() || hex === titlebarColor) return;
  titlebarColor = hex;
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const light = (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6;
  mainWindow.webContents.executeJavaScript(
    `document.documentElement.style.setProperty('--bar', ${JSON.stringify(hex)}); document.documentElement.classList.toggle('light', ${light});`,
  ).catch(() => {});
}

function sendWindowState() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  mainWindow.webContents.send('titlebar:state', {maximized: mainWindow.isMaximized(), focused: mainWindow.isFocused()});
}
ipcMain.on('titlebar:control', (event, action) => {
  if (!mainWindow || event.sender !== mainWindow.webContents) return;
  if (action === 'minimize') mainWindow.minimize();
  else if (action === 'maximize') { if (mainWindow.isMaximized()) mainWindow.unmaximize(); else mainWindow.maximize(); }
  else if (action === 'close') mainWindow.close();
});

function createMainWindow() {
  const {bounds, maximized} = initialBounds();
  mainWindow = new BrowserWindow({
    ...bounds,
    minWidth: 940,
    minHeight: 560,
    show: false,
    title: 'Mooted',
    icon: APP_ICON,
    backgroundColor: BACKGROUND,
    // No system title bar or caption buttons; the window keeps its resize borders, shadow and snapping.
    titleBarStyle: 'hidden',
    webPreferences: {preload: path.join(__dirname, 'titlebar-preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false},
  });
  mainWindow.setMenuBarVisibility(false);
  // The window's own page is only the title bar; it never navigates anywhere.
  mainWindow.webContents.on('will-navigate', event => event.preventDefault());
  mainWindow.webContents.setWindowOpenHandler(() => ({action: 'deny'}));
  mainWindow.loadFile(path.join(__dirname, 'pages', 'titlebar.html')).catch(() => {});
  mainWindow.on('page-title-updated', event => event.preventDefault());
  mainWindow.webContents.on('did-finish-load', sendWindowState);
  for (const event of ['maximize', 'unmaximize', 'focus', 'blur', 'restore', 'leave-full-screen']) mainWindow.on(event, sendWindowState);

  appView = new WebContentsView({
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      spellcheck: true,
      // Chromium's PDF viewer (the web client shows PDFs in an iframe).
      plugins: true,
      // Calls, push-to-talk and notifications keep working while the window is hidden in the tray.
      backgroundThrottling: false,
    },
  });
  appView.setBackgroundColor(BACKGROUND);
  mainWindow.contentView.addChildView(appView);
  layoutAppView();
  for (const event of ['resize', 'maximize', 'unmaximize', 'enter-full-screen', 'leave-full-screen', 'restore']) mainWindow.on(event, layoutAppView);
  if (maximized && startHidden) maximiseWhenShown = true;
  else if (maximized) mainWindow.maximize();

  const wc = appView.webContents;
  wc.setUserAgent(wc.getUserAgent() + ` MootedDesktop/${app.getVersion()}`);
  attachWebContentsGuards(wc);

  const reveal = () => { if (!startHidden && mainWindow && !mainWindow.isVisible()) { mainWindow.show(); wc.focus(); } };
  // Windows drops the taskbar overlay when the window is hidden to the tray; put the badge back when it returns.
  mainWindow.on('show', () => { if (unreadCount && badgeImage) mainWindow.setOverlayIcon(badgeImage, `${unreadCount} unread`); });
  wc.once('dom-ready', reveal);
  // If the page is slow, show the window anyway rather than leaving the user with nothing.
  setTimeout(reveal, 4000);

  wc.on('did-finish-load', () => setTimeout(sampleTitlebarColor, 300));
  wc.on('did-navigate-in-page', () => setTimeout(sampleTitlebarColor, 300));
  wc.on('page-title-updated', (_event, title) => { updateUnread(title); mainWindow?.setTitle(title || 'Mooted'); });
  // Keyboard focus belongs to the page, also after Alt+Tab or a click on the title bar.
  mainWindow.on('focus', () => { mainWindow.flashFrame(false); pushToTalk.release(); wc.focus(); sampleTitlebarColor(); });
  for (const event of ['resize', 'move', 'maximize', 'unmaximize']) mainWindow.on(event, () => rememberBounds(false));
  // Full screen video or screen share in the page fills the whole window, title bar included.
  wc.on('enter-html-full-screen', () => { if (!mainWindow.isFullScreen()) mainWindow.setFullScreen(true); });
  wc.on('leave-html-full-screen', () => { if (mainWindow.isFullScreen()) mainWindow.setFullScreen(false); });

  mainWindow.on('close', event => {
    rememberBounds(true);
    if (quitting || !settings.get('closeToTray')) return;
    event.preventDefault();
    mainWindow.hide();
    if (!settings.get('trayHintShown') && Notification.isSupported()) {
      settings.set({trayHintShown: true});
      new Notification({title: 'Mooted is still running', body: 'Mooted keeps running in the system tray so you still get messages and calls. Right-click the tray icon to quit.', icon: APP_ICON, silent: true}).show();
    }
  });
  mainWindow.on('closed', () => { mainWindow = null; appView = null; });

  wc.on('did-fail-load', (_event, code, description, url, isMainFrame) => {
    if (!isMainFrame || code === -3) return; // -3: aborted (for example a navigation replaced by another)
    if (isServerUrl(url) || url.startsWith(SERVER_ORIGIN)) showOfflinePage(`${description} (${code})`);
  });
  wc.on('did-finish-load', () => {
    pageReady = isServerUrl(wc.getURL());
    overlay.reset();
    // A reloaded page has to report the game again.
    if (pageReady && games.current()) setTimeout(sendActivity, 1500);
    if (pageReady && pendingLink) {
      const link = pendingLink;
      pendingLink = null;
      if (link.kind === 'invite') handleLink(SERVER_ORIGIN + link.path);
      else if (!wc.getURL().endsWith(link.path)) wc.loadURL(SERVER_ORIGIN + link.path);
    }
  });
  wc.on('did-navigate', (_event, url, httpResponseCode) => {
    if (httpResponseCode >= 500 && isServerUrl(url)) showOfflinePage(`The server answered with an error (${httpResponseCode})`);
  });
  wc.on('render-process-gone', (_event, details) => {
    console.error('Renderer gone:', details.reason);
    if (details.reason !== 'clean-exit' && mainWindow) setTimeout(() => loadServer(), 1000);
  });

  wc.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return;
    const ctrl = input.control || input.meta;
    const key = input.key.toLowerCase();
    if ((ctrl && input.shift && key === 'i') || input.key === 'F12') { if (wc.isDevToolsOpened()) wc.closeDevTools(); else wc.openDevTools({mode: 'detach'}); event.preventDefault(); }
    else if (input.key === 'F5' || (ctrl && !input.shift && key === 'r')) { wc.reload(); event.preventDefault(); }
    else if (ctrl && input.shift && key === 'r') { wc.reloadIgnoringCache(); event.preventDefault(); }
    else if (input.key === 'F11') { mainWindow.setFullScreen(!mainWindow.isFullScreen()); event.preventDefault(); }
    else if (ctrl && (key === '=' || key === '+')) { wc.setZoomLevel(Math.min(wc.getZoomLevel() + 0.5, 4)); event.preventDefault(); }
    else if (ctrl && key === '-') { wc.setZoomLevel(Math.max(wc.getZoomLevel() - 0.5, -3)); event.preventDefault(); }
    else if (ctrl && key === '0') { wc.setZoomLevel(0); event.preventDefault(); }
  });

  // A link the app was started with (mooted://invite/... from the browser) opens directly.
  const launchLink = linkFromArgs(process.argv.slice(1));
  loadServer((launchLink && appPathForLink(launchLink)?.path) || '/channels/@me');
}

// Navigation rules shared by the main window and any same-origin popups.
function attachWebContentsGuards(wc) {
  wc.setWindowOpenHandler(({url}) => {
    // Uploaded files (for example "Open in browser" on a PDF) go to the user's browser, not a bare app window.
    let pathname = '';
    try { pathname = new URL(url).pathname; } catch {}
    if (isServerUrl(url) && !/^\/(?:community-)?uploads\//.test(pathname) && !/\.pdf$/i.test(pathname)) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          icon: APP_ICON, autoHideMenuBar: true, backgroundColor: BACKGROUND,
          webPreferences: {contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: true, plugins: true},
        },
      };
    }
    openExternal(url);
    return {action: 'deny'};
  });
  wc.on('did-create-window', child => {
    child.setMenuBarVisibility(false);
    attachWebContentsGuards(child.webContents);
  });
  const guard = (event, url) => {
    if (isServerUrl(url) || isLocalPage(url)) return;
    let host = '';
    try { host = new URL(url).hostname; } catch {}
    if (IN_APP_HOSTS.has(host)) return;
    event.preventDefault();
    openExternal(url);
  };
  wc.on('will-navigate', guard);
  wc.on('will-redirect', (event, url, _inPlace, isMainFrame) => { if (isMainFrame) guard(event, url); });
  wc.on('context-menu', (_event, params) => showContextMenu(wc, params));
}

// ---------------------------------------------------------------------------------------------------------------
// Context menu with spellcheck (Electron has none by default; the web app shows its own menus where it has them)
// ---------------------------------------------------------------------------------------------------------------
function showContextMenu(wc, params) {
  const items = [];
  if (params.misspelledWord) {
    for (const suggestion of params.dictionarySuggestions.slice(0, 6)) {
      items.push({label: suggestion, click: () => wc.replaceMisspelling(suggestion)});
    }
    if (!params.dictionarySuggestions.length) items.push({label: 'No suggestions', enabled: false});
    items.push({label: 'Add to dictionary', click: () => wc.session.addWordToSpellCheckerDictionary(params.misspelledWord)});
    items.push({type: 'separator'});
  }
  if (params.linkURL && /^https?:|^mailto:/i.test(params.linkURL)) {
    items.push({label: 'Open link in browser', click: () => openExternal(params.linkURL)});
    items.push({label: 'Copy link', click: () => clipboard.writeText(params.linkURL)});
    items.push({type: 'separator'});
  }
  if (params.mediaType === 'image' && params.srcURL) {
    items.push({label: 'Copy image', click: () => wc.copyImageAt(params.x, params.y)});
    items.push({label: 'Save image as…', click: () => wc.downloadURL(params.srcURL)});
    items.push({type: 'separator'});
  }
  const flags = params.editFlags;
  if (params.isEditable) {
    items.push({label: 'Undo', role: 'undo', enabled: flags.canUndo}, {label: 'Redo', role: 'redo', enabled: flags.canRedo}, {type: 'separator'});
    items.push({label: 'Cut', role: 'cut', enabled: flags.canCut});
    items.push({label: 'Copy', role: 'copy', enabled: flags.canCopy});
    items.push({label: 'Paste', role: 'paste', enabled: flags.canPaste});
    items.push({label: 'Select all', role: 'selectAll'});
  } else if (params.selectionText) {
    items.push({label: 'Copy', role: 'copy'});
  }
  while (items.length && items[items.length - 1].type === 'separator') items.pop();
  if (items.length) Menu.buildFromTemplate(items).popup({window: BrowserWindow.fromWebContents(wc) || mainWindow || undefined});
}

// ---------------------------------------------------------------------------------------------------------------
// Unread count: the web client already prefixes the title with "(n) "; mirror it on the taskbar and tray.
// ---------------------------------------------------------------------------------------------------------------
function updateUnread(title) {
  const match = /^\((\d+)\)\s/.exec(title || '');
  const count = match ? Number(match[1]) : 0;
  if (count === unreadCount) return;
  unreadCount = count;
  tray?.setToolTip(count ? `Mooted — ${count} unread` : 'Mooted');
  if (!count) { badgeImage = null; mainWindow?.setOverlayIcon(null, ''); }
  else appContents()?.send('desktop:render-badge', count);
}
let badgeImage = null;

ipcMain.on('desktop:badge-image', (event, count, dataUrl) => {
  if (!trustedSender(event) || count !== unreadCount || !count || typeof dataUrl !== 'string') return;
  const image = nativeImage.createFromDataURL(dataUrl);
  if (image.isEmpty()) return;
  badgeImage = image;
  mainWindow?.setOverlayIcon(image, `${count} unread`);
});

// ---------------------------------------------------------------------------------------------------------------
// Notifications for DMs and mentions (the page sends the details it fetched for a message-notification event)
// ---------------------------------------------------------------------------------------------------------------
const activeNotifications = new Set();
ipcMain.on('desktop:notify', (event, payload) => {
  debug('notify', trustedSender(event), payload && {...payload, icon: payload.icon ? payload.icon.length : 0});
  if (!trustedSender(event) || !payload || typeof payload !== 'object') return;
  if (mainWindow?.isFocused()) return; // the page already plays its sound; no toast while the user is looking
  const title = String(payload.title || 'Mooted').slice(0, 120);
  const body = String(payload.body || '').slice(0, 300);
  let icon = APP_ICON;
  if (typeof payload.icon === 'string' && payload.icon.startsWith('data:image/png;base64,')) {
    const image = nativeImage.createFromDataURL(payload.icon);
    if (!image.isEmpty()) icon = image;
  }
  if (overlay.note({title, body, icon: payload.icon, target: payload.target && typeof payload.target === 'object' ? payload.target : null})) return;
  if (Notification.isSupported()) {
    const notification = new Notification({title, body, icon, silent: true});
    activeNotifications.add(notification);
    const target = payload.target && typeof payload.target === 'object' ? payload.target : null;
    notification.on('click', () => {
      showWindow();
      if (target) appContents()?.send('desktop:open-target', target);
    });
    // "timedOut" means it moved to Action Center, where it can still be clicked; keep it until the 10-minute cleanup.
    notification.on('close', details => { if (details?.reason !== 'timedOut') activeNotifications.delete(notification); });
    notification.show();
    setTimeout(() => activeNotifications.delete(notification), 10 * 60 * 1000);
  }
  if (mainWindow && !mainWindow.isFocused()) mainWindow.flashFrame(true);
});

// ---------------------------------------------------------------------------------------------------------------
// Push-to-talk
// ---------------------------------------------------------------------------------------------------------------
const pushToTalk = createPushToTalk({
  shouldForward: () => Boolean(mainWindow && pageReady && !mainWindow.isFocused()),
  send: message => appContents()?.send('desktop:push-to-talk', message),
  debug,
});

function applyPushToTalk() {
  const {inputMode, pushToTalkKey} = lastVoiceSettings;
  const wanted = settings.get('globalPushToTalk') && inputMode === 'push-to-talk' ? (pushToTalkKey || 'Backquote') : null;
  pushToTalk.configure(wanted);
}

ipcMain.on('desktop:voice-settings', (event, value) => {
  debug('voice-settings', trustedSender(event), value);
  if (!trustedSender(event) || !value || typeof value !== 'object') return;
  lastVoiceSettings = {
    inputMode: typeof value.inputMode === 'string' ? value.inputMode : null,
    pushToTalkKey: typeof value.pushToTalkKey === 'string' && /^[A-Za-z0-9]{1,24}$/.test(value.pushToTalkKey) ? value.pushToTalkKey : null,
  };
  applyPushToTalk();
});

// ---------------------------------------------------------------------------------------------------------------
// Screen share picker (getDisplayMedia)
// ---------------------------------------------------------------------------------------------------------------
let pickerWindow = null;
let pickerState = null;
let pickerRequest = 0;

function finishPicker(choice) {
  const state = pickerState;
  const window = pickerWindow;
  pickerState = null;
  pickerWindow = null;
  if (window && !window.isDestroyed()) window.destroy();
  if (!state) return;
  const source = choice && state.sources.find(item => item.id === choice.id);
  if (!source) { state.callback(null); return; }
  const streams = {video: source};
  if (choice.audio && state.audioRequested && process.platform === 'win32') streams.audio = 'loopback';
  state.callback(streams);
}

async function handleDisplayMediaRequest(request, callback) {
  const origin = request.securityOrigin || originOf(request.frame?.url || '');
  debug('display-media', origin, {audioRequested: request.audioRequested, videoRequested: request.videoRequested});
  if (!isServerUrl(origin + '/') || !mainWindow) { callback(null); return; }
  finishPicker(null); // a new request replaces a picker that is still open
  const requestId = ++pickerRequest;
  let sources;
  try {
    sources = await desktopCapturer.getSources({types: ['screen', 'window'], thumbnailSize: {width: 320, height: 180}, fetchWindowIcons: true});
  } catch (error) {
    console.error('Could not list screens:', error.message);
    callback(null);
    return;
  }
  // Listing sources takes a moment; if the user clicked "share" again meanwhile, only the newest request gets a picker.
  if (requestId !== pickerRequest || !mainWindow) { callback(null); return; }
  const window = new BrowserWindow({
    parent: mainWindow, modal: true, width: 760, height: 560, resizable: false, minimizable: false, maximizable: false,
    show: false, title: 'Share your screen', backgroundColor: BACKGROUND, icon: APP_ICON, autoHideMenuBar: true,
    webPreferences: {preload: path.join(__dirname, 'picker-preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false},
  });
  pickerState = {callback, sources, audioRequested: Boolean(request.audioRequested)};
  pickerWindow = window;
  window.setMenuBarVisibility(false);
  window.once('ready-to-show', () => { if (!window.isDestroyed()) window.show(); });
  window.on('closed', () => { if (pickerWindow === window) { pickerWindow = null; finishPicker(null); } });
  window.loadFile(path.join(__dirname, 'pages', 'picker.html'));
}

ipcMain.handle('picker:sources', event => {
  if (!pickerWindow || event.sender !== pickerWindow.webContents || !pickerState) return null;
  return {
    audioRequested: pickerState.audioRequested,
    sources: pickerState.sources.map(source => ({
      id: source.id,
      name: source.name,
      kind: source.id.startsWith('screen:') ? 'screen' : 'window',
      thumbnail: source.thumbnail.isEmpty() ? '' : source.thumbnail.toDataURL(),
      icon: source.appIcon && !source.appIcon.isEmpty() ? source.appIcon.toDataURL() : '',
    })),
  };
});
ipcMain.on('picker:choose', (event, choice) => {
  if (!pickerWindow || event.sender !== pickerWindow.webContents) return;
  finishPicker(choice && typeof choice.id === 'string' ? {id: choice.id, audio: Boolean(choice.audio)} : null);
});

// ---------------------------------------------------------------------------------------------------------------
// Offline page actions
// ---------------------------------------------------------------------------------------------------------------
const fromLocalPage = event => isLocalPage(event.senderFrame?.url || '');
ipcMain.on('local:retry', event => { if (fromLocalPage(event) && mainWindow) loadServer(); });

// IPC from the Mooted page itself is only accepted from Mooted's main frame.
function trustedSender(event) {
  return Boolean(appContents() && event.sender === appContents() && isServerUrl(event.senderFrame?.url || ''));
}
// Average colour of the page's top two pixel rows (BGRA bitmap). Cheap: a full-width strip two pixels high.
let sampling = false;
async function sampleTitlebarColor() {
  const wc = appContents();
  if (sampling || !wc || !mainWindow || !mainWindow.isVisible() || mainWindow.isMinimized() || mainWindow.isFullScreen()) return;
  const width = appView.getBounds().width;
  if (width < 10) return;
  sampling = true;
  try {
    const image = await wc.capturePage({x: 0, y: 0, width, height: 2});
    const {width: w, height: h} = image.getSize();
    const bitmap = image.toBitmap();
    if (!w || !h || bitmap.length < w * h * 4) return;
    let r = 0, g = 0, b = 0;
    const pixels = w * h;
    for (let i = 0; i < pixels * 4; i += 4) { b += bitmap[i]; g += bitmap[i + 1]; r += bitmap[i + 2]; }
    const hex = '#' + [r, g, b].map(total => Math.round(total / pixels).toString(16).padStart(2, '0')).join('');
    setTitlebarColor(hex);
  } catch {} finally { sampling = false; }
}
// Themes can change at any time without a page load.
setInterval(sampleTitlebarColor, 2000).unref?.();
ipcMain.handle('desktop:info', event => trustedSender(event) ? {version: app.getVersion(), platform: process.platform, globalPushToTalk: Boolean(settings.get('globalPushToTalk') && pushToTalk.available)} : null);

// Update button in the web client (next to the inbox). The page gets the state on every change and has one action:
// check for updates, or restart into one that has downloaded.
function publicUpdateState() {
  const state = updater?.state || {};
  return {enabled: Boolean(state.enabled), status: state.status || 'idle', version: state.version || null, current: app.getVersion(), upToDate: Boolean(state.upToDate), failed: Boolean(state.error)};
}
function sendUpdateState() {
  try { appContents()?.send('desktop:update-state', publicUpdateState()); } catch {}
}
ipcMain.handle('desktop:update-state', event => trustedSender(event) ? publicUpdateState() : null);
ipcMain.on('desktop:update-action', event => {
  if (!trustedSender(event) || !updater?.state?.enabled) return;
  if (updater.state.status === 'ready') updater.install();
  else updater.check({userInitiated: true, quiet: true});
});

// ---------------------------------------------------------------------------------------------------------------
// Permissions: microphone/camera, notifications, clipboard, fullscreen — only for Mooted
// ---------------------------------------------------------------------------------------------------------------
const ALLOWED_PERMISSIONS = new Set([
  'media', 'notifications', 'clipboard-read', 'clipboard-sanitized-write', 'fullscreen', 'display-capture',
  'speaker-selection', 'pointerLock', 'keyboardLock', 'window-management',
]);
function configureSession() {
  const ses = session.defaultSession;
  ses.setPermissionRequestHandler((wc, permission, callback, details) => {
    const url = details?.requestingUrl || wc?.getURL() || '';
    callback(isServerUrl(url) && ALLOWED_PERMISSIONS.has(permission));
  });
  ses.setPermissionCheckHandler((_wc, permission, requestingOrigin) => {
    return isServerUrl((requestingOrigin || '') + '/') && ALLOWED_PERMISSIONS.has(permission);
  });
  ses.setDisplayMediaRequestHandler((request, callback) => { handleDisplayMediaRequest(request, callback); });
  // Write sign-in cookies to disk straight away, so a crash or forced shutdown never signs the user out.
  let flushTimer = null;
  ses.cookies.on('changed', (_event, cookie) => {
    if (!cookie.name.startsWith('mooted_') || flushTimer) return;
    flushTimer = setTimeout(() => { flushTimer = null; ses.cookies.flushStore().catch(() => {}); }, 1000);
  });
  try {
    const languages = new Set([app.getLocale(), 'en-US'].filter(locale => ses.availableSpellCheckerLanguages.includes(locale)));
    if (languages.size) ses.setSpellCheckerLanguages([...languages]);
  } catch {}
}

// ---------------------------------------------------------------------------------------------------------------
// Rich presence: the game being played is reported to the server by the page (preload) while sharing is on
// ---------------------------------------------------------------------------------------------------------------
const ignoredGames = () => (Array.isArray(settings.get('ignoredGames')) ? settings.get('ignoredGames') : []);
const games = createGameDetector({
  debug,
  isIgnored: name => ignoredGames().some(item => item.toLowerCase() === name.toLowerCase()),
  onChange: () => { sendActivity(); sendDesktopSettings(); },
  onStreaming: () => sendDesktopSettings(),
  onFront: game => {
    const seen = settings.get('overlayGames') || [];
    if (game && !seen.includes(game.name)) { settings.set({overlayGames: [...seen, game.name].slice(-50)}); sendDesktopSettings(); }
    overlay.setFront(game);
  },
});
const watchGames = () => games.setEnabled(settings.get('shareActivity') !== false || Boolean(settings.get('overlay')), {watchFront: Boolean(settings.get('overlay'))});

// ---------------------------------------------------------------------------------------------------------------
// Game overlay
// ---------------------------------------------------------------------------------------------------------------
const overlay = createOverlay({
  settings,
  debug,
  // Only pictures from Mooted itself are shown.
  picture: value => {
    try { const url = new URL(String(value || ''), SERVER_ORIGIN); return value && url.origin === SERVER_ORIGIN ? url.href : ''; } catch { return ''; }
  },
  onChange: () => sendDesktopSettings(),
  onAction: action => {
    if (action.type === 'open') { showWindow(); appContents()?.send('desktop:open-target', action.target); return; }
    appContents()?.send('desktop:overlay-action', action);
  },
});
ipcMain.on('overlay:action', (event, value) => overlay.action(event, value));
ipcMain.on('desktop:overlay-voice', (event, value) => { if (trustedSender(event)) overlay.setVoice(value); });
ipcMain.on('desktop:overlay-replied', (event, id, ok, error) => { if (trustedSender(event)) overlay.replied(id, ok, error); });
// The game's own icon (from its .exe, 32×32 PNG data URL), looked up once per file. '' while loading or when there is none.
const gameIcons = new Map();
const gameIcon = game => (game?.file && gameIcons.get(game.file)) || null;
function sendActivity() {
  const game = settings.get('shareActivity') !== false ? games.current() : null;
  if (game?.file && !gameIcons.has(game.file)) {
    gameIcons.set(game.file, '');
    app.getFileIcon(game.file, {size: 'large'})
      .then(image => {
        const png = image.isEmpty() ? null : image.toPNG();
        if (png && png.length <= 12 * 1024) gameIcons.set(game.file, 'data:image/png;base64,' + png.toString('base64'));
      })
      .catch(() => {})
      .finally(() => { if (games.current()?.file === game.file) { sendActivity(); sendDesktopSettings(); } });
    return;
  }
  const activity = game ? {name: game.name, startedAt: game.startedAt, steamAppId: game.steamAppId || null, icon: gameIcon(game)} : null;
  try { appContents()?.send('desktop:activity', activity); } catch {}
}

// ---------------------------------------------------------------------------------------------------------------
// Windows settings (User Settings › Windows settings in the web client)
// ---------------------------------------------------------------------------------------------------------------
function desktopSettings() {
  const game = games.current();
  return {
    packaged: app.isPackaged,
    version: app.getVersion(),
    launchAtLogin: launchAtLogin(),
    startMinimised: settings.get('startMinimised') !== false,
    closeToTray: Boolean(settings.get('closeToTray')),
    hardwareAcceleration: settings.get('hardwareAcceleration') !== false,
    hardwareAccelerationActive,
    globalPushToTalk: Boolean(settings.get('globalPushToTalk')),
    pushToTalkAvailable: pushToTalk.available,
    shareActivity: settings.get('shareActivity') !== false,
    gameDetection: games.available,
    game: game ? {name: game.name, startedAt: game.startedAt, icon: gameIcon(game)} : null,
    ignoredGames: ignoredGames(),
    streamingSoftware: games.streaming(),
    overlayAvailable: games.available,
    overlay: Boolean(settings.get('overlay')),
    overlayVoice: settings.get('overlayVoice') !== false,
    overlaySpeakingOnly: Boolean(settings.get('overlaySpeakingOnly')),
    overlayMessages: settings.get('overlayMessages') !== false,
    overlayOpacity: settings.get('overlayOpacity'),
    overlayCorner: settings.get('overlayCorner'),
    overlayKey: overlay.state().key,
    overlayKeyTaken: overlay.state().keyTaken,
    overlayGames: (settings.get('overlayGames') || []).map(name => ({name, on: !(settings.get('overlayOffGames') || []).includes(name)})),
  };
}
function sendDesktopSettings() {
  try { appContents()?.send('desktop:settings', desktopSettings()); } catch {}
}
ipcMain.handle('desktop:get-settings', event => (trustedSender(event) ? desktopSettings() : null));
ipcMain.handle('desktop:set-settings', (event, patch) => {
  if (!trustedSender(event) || !patch || typeof patch !== 'object') return null;
  const flag = key => typeof patch[key] === 'boolean';
  if (flag('launchAtLogin') && app.isPackaged) setLaunchAtLogin(patch.launchAtLogin);
  if (flag('startMinimised')) {
    const wasOn = launchAtLogin();
    if (wasOn) app.setLoginItemSettings({openAtLogin: false, path: process.execPath, args: loginItemArgs()});
    settings.set({startMinimised: patch.startMinimised});
    if (wasOn && app.isPackaged) setLaunchAtLogin(true);
  }
  if (flag('closeToTray')) settings.set({closeToTray: patch.closeToTray});
  if (flag('hardwareAcceleration')) settings.set({hardwareAcceleration: patch.hardwareAcceleration});
  if (flag('globalPushToTalk')) { settings.set({globalPushToTalk: patch.globalPushToTalk}); applyPushToTalk(); }
  if (flag('shareActivity')) { settings.set({shareActivity: patch.shareActivity}); watchGames(); sendActivity(); }
  for (const key of ['overlay', 'overlayVoice', 'overlaySpeakingOnly', 'overlayMessages']) if (flag(key)) settings.set({[key]: patch[key]});
  if (flag('overlay')) watchGames();
  if (Number.isFinite(patch.overlayOpacity)) settings.set({overlayOpacity: Math.round(Math.min(100, Math.max(20, patch.overlayOpacity)))});
  if (CORNERS.includes(patch.overlayCorner)) settings.set({overlayCorner: patch.overlayCorner});
  if (validKey(patch.overlayKey)) settings.set({overlayKey: patch.overlayKey});
  if (patch.overlayGame && typeof patch.overlayGame.name === 'string' && (settings.get('overlayGames') || []).includes(patch.overlayGame.name)) {
    const others = (settings.get('overlayOffGames') || []).filter(name => name !== patch.overlayGame.name);
    settings.set({overlayOffGames: patch.overlayGame.on === false ? [...others, patch.overlayGame.name] : others});
  }
  overlay.refresh();
  const gameName = value => (typeof value === 'string' ? value.trim().slice(0, 128) : '');
  if (gameName(patch.ignoreGame)) {
    const name = gameName(patch.ignoreGame);
    if (!ignoredGames().some(item => item.toLowerCase() === name.toLowerCase())) settings.set({ignoredGames: [...ignoredGames(), name].slice(-200)});
    games.refresh();
  }
  if (gameName(patch.unignoreGame)) {
    const name = gameName(patch.unignoreGame).toLowerCase();
    settings.set({ignoredGames: ignoredGames().filter(item => item.toLowerCase() !== name)});
    games.refresh();
  }
  buildTrayMenu();
  const state = desktopSettings();
  sendDesktopSettings();
  return state;
});
// "Restart now" after changing hardware acceleration.
ipcMain.on('desktop:relaunch', event => {
  if (!trustedSender(event)) return;
  quitting = true;
  app.relaunch({args: process.argv.slice(1).filter(arg => arg !== '--hidden')});
  app.quit();
});

// ---------------------------------------------------------------------------------------------------------------
// Tray, start with Windows
// ---------------------------------------------------------------------------------------------------------------
// "Start minimised" adds --hidden to the login entry. Both forms are checked, since the entry may predate the setting.
const loginItemArgs = () => (settings.get('startMinimised') !== false ? ['--hidden'] : []);
function launchAtLogin() {
  return [['--hidden'], []].some(args => app.getLoginItemSettings({args}).openAtLogin);
}
function setLaunchAtLogin(enabled) {
  app.setLoginItemSettings({openAtLogin: enabled, path: process.execPath, args: loginItemArgs()});
}

let updater = null;
function updateMenuItem() {
  const state = updater?.state;
  if (!state?.enabled) return {label: `Mooted ${app.getVersion()}`, enabled: false};
  if (state.status === 'ready') return {label: `Restart to update to ${state.version}`, click: () => updater.install()};
  if (state.status === 'downloading') return {label: `Downloading update ${state.version || ''}…`.replace('  ', ' '), enabled: false};
  if (state.status === 'checking') return {label: 'Checking for updates…', enabled: false};
  return {label: `Check for updates (version ${app.getVersion()})`, click: () => updater.check({userInitiated: true})};
}

function buildTrayMenu() {
  if (!tray) return;
  tray.setContextMenu(Menu.buildFromTemplate([
    {label: 'Open Mooted', click: showWindow},
    {type: 'separator'},
    {label: 'Start with Windows', type: 'checkbox', checked: launchAtLogin(), enabled: app.isPackaged, click: item => { setLaunchAtLogin(item.checked); sendDesktopSettings(); }},
    {label: 'Close to tray', type: 'checkbox', checked: Boolean(settings.get('closeToTray')), click: item => { settings.set({closeToTray: item.checked}); sendDesktopSettings(); }},
    {label: 'Push-to-talk works in other apps', type: 'checkbox', checked: Boolean(settings.get('globalPushToTalk')), enabled: pushToTalk.available, click: item => { settings.set({globalPushToTalk: item.checked}); applyPushToTalk(); sendDesktopSettings(); }},
    {type: 'separator'},
    {label: 'Reload', click: () => { if (mainWindow) { showWindow(); loadServer(); } }},
    {type: 'separator'},
    updateMenuItem(),
    {type: 'separator'},
    {label: 'Quit Mooted', click: () => { quitting = true; app.quit(); }},
  ]));
}

function createTray() {
  tray = new Tray(nativeImage.createFromPath(APP_ICON));
  tray.setToolTip('Mooted');
  tray.on('click', () => showWindow());
  buildTrayMenu();
}

// ---------------------------------------------------------------------------------------------------------------
// App lifecycle
// ---------------------------------------------------------------------------------------------------------------
app.on('second-instance', (_event, argv) => {
  // "Mooted.exe --quit" closes the running app properly (cookies saved, a downloaded update installs).
  if (argv.includes('--quit')) { quitting = true; app.quit(); return; }
  const link = linkFromArgs(argv.slice(1));
  if (link) handleLink(link);
  else showWindow();
});

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  registerProtocol();
  configureSession();
  if (app.isPackaged && !settings.get('autoLaunchInitialised')) {
    setLaunchAtLogin(true);
    settings.set({autoLaunchInitialised: true});
  }
  createTray();
  updater = createUpdater({
    icon: APP_ICON,
    debug,
    onChange: () => { buildTrayMenu(); sendUpdateState(); },
    beforeInstall: () => { quitting = true; rememberBounds(true); pushToTalk.stop(); settings.flush(); },
  });
  buildTrayMenu();
  createMainWindow();
  watchGames();
});

app.on('before-quit', () => {
  quitting = true;
  games.stop();
  overlay.stop();
  rememberBounds(true);
  pushToTalk.stop();
  settings.flush();
  session.defaultSession.cookies.flushStore().catch(() => {});
});

app.on('window-all-closed', () => {
  if (quitting || !settings.get('closeToTray')) app.quit();
});
