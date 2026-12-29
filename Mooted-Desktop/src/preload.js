'use strict';
// Preload for the main window (Mooted page) and for the app's own local pages (the offline page).
// Runs sandboxed and context-isolated: the page only gets the small bridge below.
const {contextBridge, ipcRenderer, webFrame} = require('electron');

if (location.protocol === 'file:') {
  contextBridge.exposeInMainWorld('mootedLocal', {
    retry: () => ipcRenderer.send('local:retry'),
  });
} else {
  let openTarget = null;

  contextBridge.exposeInMainWorld('mootedDesktop', {
    isDesktop: true,
    platform: process.platform,
    info: () => ipcRenderer.invoke('desktop:info'),
    // Called by the hook script below; the main process re-validates everything.
    notify: payload => ipcRenderer.send('desktop:notify', payload),
    voiceSettings: value => ipcRenderer.send('desktop:voice-settings', value),
    onOpenTarget: callback => { if (typeof callback === 'function') openTarget = callback; },
    // Update button: state() resolves to {enabled, status: idle|checking|downloading|ready, version, current,
    // upToDate, failed}; onState(callback) gets every change; run() checks for updates or restarts into a ready one.
    updates: {
      state: () => ipcRenderer.invoke('desktop:update-state'),
      onState: callback => {
        if (typeof callback !== 'function') return () => {};
        const listener = (_event, state) => { try { callback(state); } catch {} };
        ipcRenderer.on('desktop:update-state', listener);
        return () => ipcRenderer.removeListener('desktop:update-state', listener);
      },
      run: () => ipcRenderer.send('desktop:update-action'),
    },
    // Game overlay: voice(state) tells it who is in the call (null when not in one); onAction(callback) gets the call
    // buttons and replies pressed in it; replied(id, ok, error) reports how a reply went.
    overlay: {
      voice: value => ipcRenderer.send('desktop:overlay-voice', value),
      replied: (id, ok, error) => ipcRenderer.send('desktop:overlay-replied', id, ok, error),
      onAction: callback => {
        if (typeof callback !== 'function') return () => {};
        const listener = (_event, action) => { try { callback(action); } catch {} };
        ipcRenderer.on('desktop:overlay-action', listener);
        return () => ipcRenderer.removeListener('desktop:overlay-action', listener);
      },
    },
    // Windows settings tab: get() resolves to the app's own settings (start with Windows, close to tray, hardware
    // acceleration, game activity…); set(patch) changes them and resolves to the new state; onChange(callback) gets
    // changes made elsewhere (tray menu, detected game); relaunch() restarts the app.
    settings: {
      get: () => ipcRenderer.invoke('desktop:get-settings'),
      set: patch => ipcRenderer.invoke('desktop:set-settings', patch && typeof patch === 'object' ? {...patch} : {}),
      onChange: callback => {
        if (typeof callback !== 'function') return () => {};
        const listener = (_event, state) => { try { callback(state); } catch {} };
        ipcRenderer.on('desktop:settings', listener);
        return () => ipcRenderer.removeListener('desktop:settings', listener);
      },
      relaunch: () => ipcRenderer.send('desktop:relaunch'),
    },
  });

  // Rich presence: report the detected game to the server, and again every 2 minutes so it expires on the server if
  // the app goes away without saying so.
  let activity = null, activityTimer = null;
  const syncActivity = () => {
    const options = activity
      ? {method: 'PUT', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(activity)}
      : {method: 'DELETE'};
    fetch('/api/me/activity', {...options, credentials: 'same-origin'}).catch(() => {});
  };
  ipcRenderer.on('desktop:activity', (_event, next) => {
    const valid = next && typeof next.name === 'string' && next.name.trim();
    if (!valid && !activity) return;
    activity = valid ? {
      name: next.name.trim().slice(0, 128),
      startedAt: Number(next.startedAt) || Date.now(),
      steamAppId: /^\d{1,10}$/.test(String(next.steamAppId ?? '')) ? String(next.steamAppId) : null,
      icon: typeof next.icon === 'string' && next.icon.startsWith('data:image/png;base64,') ? next.icon : null,
    } : null;
    clearInterval(activityTimer);
    activityTimer = activity ? setInterval(syncActivity, 2 * 60 * 1000) : null;
    syncActivity();
  });

  // The web client blocks the browser's right-click menu everywhere. In text fields the desktop app shows its own
  // edit menu with spelling suggestions instead, so let that event through only there.
  window.addEventListener('contextmenu', event => {
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('input:not([type=checkbox]):not([type=radio]):not([type=range]), textarea, [contenteditable]:not([contenteditable=false])')) {
      event.stopImmediatePropagation();
    }
  }, true);

  ipcRenderer.on('desktop:open-target', (_event, target) => { try { openTarget?.(target); } catch {} });

  // Global push-to-talk: replay the configured key/button as the events the web client already listens for.
  ipcRenderer.on('desktop:push-to-talk', (_event, {type, code}) => {
    if (typeof code !== 'string') return;
    if (code === 'Mouse4' || code === 'Mouse5') {
      window.dispatchEvent(new MouseEvent(type === 'down' ? 'mousedown' : 'mouseup', {button: code === 'Mouse4' ? 3 : 4}));
    } else {
      window.dispatchEvent(new KeyboardEvent(type === 'down' ? 'keydown' : 'keyup', {code, repeat: false}));
    }
  });

  // Taskbar overlay badge, drawn here because the main process has no canvas.
  ipcRenderer.on('desktop:render-badge', (_event, count) => {
    try {
      const size = 32;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#f23f43';
      ctx.beginPath();
      ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
      ctx.fill();
      const text = count > 99 ? '99+' : String(count);
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${text.length > 2 ? 13 : text.length > 1 ? 17 : 20}px "Segoe UI", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, size / 2, size / 2 + 1);
      ipcRenderer.send('desktop:badge-image', count, canvas.toDataURL('image/png'));
    } catch {}
  });

  // Hooks that must run in the page's own JS world (CustomEvent details do not cross worlds).
  const hooks = `(() => {
    if (window.__mootedDesktopHooks || !window.mootedDesktop) return;
    window.__mootedDesktopHooks = true;
    const bridge = window.mootedDesktop;
    const json = url => fetch(url, {credentials: 'same-origin'}).then(r => r.ok ? r.json() : null).catch(() => null);

    let me = null, meAt = 0;
    const sendVoice = () => { if (me) bridge.voiceSettings({inputMode: me.settings?.inputMode || null, pushToTalkKey: me.settings?.pushToTalkKey || null}); };
    const loadMe = async force => {
      if (!force && me && Date.now() - meAt < 15000) return me;
      const data = await json('/api/me');
      me = data?.user || null; meAt = Date.now();
      sendVoice();
      return me;
    };
    // Voice settings can only change in this window, so re-read them whenever it loses focus.
    window.addEventListener('blur', () => { void loadMe(true); });
    window.addEventListener('mooted-voice-settings', event => {
      const patch = event.detail || {};
      if (me && ('inputMode' in patch || 'pushToTalkKey' in patch)) { me = {...me, settings: {...me.settings, ...patch}}; sendVoice(); }
    });
    setTimeout(() => { void loadMe(true); }, 1500);

    const communities = new Map();
    const community = async id => {
      const cached = communities.get(String(id));
      if (cached && Date.now() - cached.at < 300000) return cached.data;
      const data = await json('/api/communities/' + encodeURIComponent(id));
      if (data) communities.set(String(id), {at: Date.now(), data});
      return data;
    };

    const clean = (text, user) => String(text || '')
      .replace(/<a?:([\\w~-]+):\\d+>/g, ':$1:')
      .replace(/<@&\\d+>/g, '@role')
      .replace(/<@!?([\\w-]+)>/g, (_m, id) => user && (String(id) === String(user.id) || String(id) === String(user.publicId)) ? '@' + (user.displayName || user.username) : '@someone')
      .replace(/<#\\d+>/g, '#channel')
      .replace(/\\s+/g, ' ').trim();

    const avatar = src => new Promise(resolve => {
      if (!src) return resolve('');
      const img = new Image(), done = value => { clearTimeout(timer); resolve(value); };
      const timer = setTimeout(() => done(''), 2000);
      img.onload = () => {
        try {
          const size = 96, canvas = document.createElement('canvas');
          canvas.width = canvas.height = size;
          const ctx = canvas.getContext('2d');
          ctx.beginPath(); ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2); ctx.clip();
          ctx.drawImage(img, 0, 0, size, size);
          done(canvas.toDataURL('image/png'));
        } catch { done(''); }
      };
      img.onerror = () => done('');
      img.src = src;
    });

    const describe = async detail => {
      const user = await loadMe(false);
      if (!user || user.status === 'dnd' || user.settings?.desktopNotifications === false || user.settings?.quietHours) return null;
      if (detail.kind === 'dm') {
        const data = await json('/api/dms');
        const conversation = data?.conversations?.find(item => String(item.id) === String(detail.conversationId));
        if (!conversation || conversation.muted) return null;
        let message = conversation.lastMessage && String(conversation.lastMessage.id) === String(detail.messageId) ? conversation.lastMessage : null;
        if (!message) message = (await json('/api/dms/' + detail.conversationId + '/messages?around=' + detail.messageId))?.messages?.find(item => String(item.id) === String(detail.messageId)) || null;
        const sender = conversation.members?.find(member => String(member.id) === String(detail.senderId));
        const senderName = sender?.displayName || sender?.username || message?.displayName || 'Someone';
        const others = (conversation.members || []).filter(member => String(member.id) !== String(user.id));
        const title = conversation.group ? (conversation.name || others.map(m => m.displayName || m.username).join(', ') || 'Group') : senderName;
        const text = clean(message?.content, user) || (message?.imageUrl ? 'Sent an attachment' : 'Sent a message');
        return {
          title,
          body: conversation.group ? senderName + ': ' + text : text,
          icon: await avatar(sender?.avatarUrl || message?.avatarUrl),
          target: conversation.group ? {type: 'group-dm', conversationId: conversation.id} : {type: 'dm', userId: detail.senderId, conversationId: conversation.id},
        };
      }
      const [list, info] = await Promise.all([
        json('/api/channels/' + detail.channelId + '/messages?latest=1'),
        community(detail.communityId),
      ]);
      const message = list?.messages?.find(item => String(item.id) === String(detail.messageId)) || null;
      const channel = info?.channels?.find(item => String(item.id) === String(detail.channelId));
      const where = [channel ? '#' + channel.name : '', info?.community?.name || ''].filter(Boolean).join(', ');
      const senderName = message?.displayName || message?.username || 'Someone';
      return {
        title: senderName + (where ? ' (' + where + ')' : ''),
        body: clean(message?.content, user) || (message?.imageUrl ? 'Sent an attachment' : 'Mentioned you'),
        icon: await avatar(message?.avatarUrl),
        target: {type: 'channel', communityId: detail.communityId, channelId: detail.channelId, forum: /^forum/.test(detail.source || '')},
      };
    };

    window.addEventListener('mooted-message-notification', event => {
      const detail = event.detail;
      if (!detail || !['dm', 'mention'].includes(detail.kind) || document.hasFocus()) return;
      if (document.documentElement.classList.contains('streaming-quiet')) return; // streamer mode
      describe(detail).then(payload => { if (payload) bridge.notify(payload); }).catch(() => {});
    });

    bridge.onOpenTarget(target => {
      if (!target) return;
      if (target.type === 'dm' && target.userId) window.dispatchEvent(new CustomEvent('mooted-open-dm', {detail: target.userId}));
      else if (target.type === 'group-dm' && target.conversationId) window.dispatchEvent(new CustomEvent('mooted-open-conversation', {detail: target.conversationId}));
      else if (target.type === 'channel' && target.communityId && target.channelId) window.dispatchEvent(new CustomEvent('mooted-open-cross-server-channel', {detail: {communityId: target.communityId, id: target.channelId}}));
    });
  })();`;

  ipcRenderer.invoke('desktop:info').then(info => {
    if (info) webFrame.executeJavaScript(hooks).catch(() => {});
  }).catch(() => {});
}
