// Phone status badge (mobile batch, task 17): clients tell the server whether they run on a phone, and
// users whose every open session is a phone get a phone-shaped status badge instead of the dot.
const MOBILE_QUERY = '(pointer: coarse) and (max-width: 1023px)';

export function isMobileClient() {
  try {
    if (globalThis.matchMedia?.(MOBILE_QUERY).matches) return true;
    const nav = globalThis.navigator;
    return Boolean(nav?.maxTouchPoints > 0 && /Android|iPhone|iPod|Mobile/i.test(nav.userAgent || ''));
  } catch {
    return false;
  }
}

// Adds the platform flag to a /ws URL (read again on every reconnect).
export const withMobileFlag = (url) => `${url}${url.includes('?') ? '&' : '?'}mobile=${isMobileClient() ? 1 : 0}`;

// Reports later platform changes (rotating, resizing, attaching a mouse) on an open socket.
export function watchMobileClient(getSocket) {
  const query = globalThis.matchMedia?.(MOBILE_QUERY);
  if (!query) return () => {};
  const update = () => {
    const socket = getSocket();
    if (socket?.readyState === 1) socket.send(JSON.stringify({ type: 'client-info', mobile: isMobileClient() }));
  };
  query.addEventListener?.('change', update);
  return () => query.removeEventListener?.('change', update);
}

// Extra class for a status badge <i>: only for visible online/idle/DND users on a phone.
export const mobileBadgeClass = (user, status = user?.status || 'online') =>
  user?.mobile && user.online !== false && ['online', 'idle', 'dnd'].includes(status) ? ' status-mobile' : '';

// The signed-in user's own badge: the server's `mobile` flag isn't on the local user object, but this
// client knows whether it runs on a phone (shown unless the status is invisible).
export const ownMobileBadgeClass = (status = 'online') =>
  ['online', 'idle', 'dnd'].includes(status) && isMobileClient() ? ' status-mobile' : '';
