// Channel list typing activity: "• •" dots plus overlapping avatars of whoever is typing in a channel.
// app/mooted-app.jsx re-broadcasts the socket's community-typing events as `mooted-community-typing`.
import React from 'react';

const EXPIRY = 6500;
const typers = new Map(); // channelId → Map(userId → {user, expiresAt})
const listeners = new Set();
let version = 0;
let timer = null;

const emit = () => { version += 1; listeners.forEach(listener => listener()); };
function sweep() {
  timer = null;
  const now = Date.now();
  let changed = false, next = Infinity;
  for (const [channelId, users] of typers) {
    for (const [userId, entry] of users) {
      if (entry.expiresAt <= now) { users.delete(userId); changed = true; }
      else next = Math.min(next, entry.expiresAt);
    }
    if (!users.size) typers.delete(channelId);
  }
  if (changed) emit();
  if (next !== Infinity) timer = setTimeout(sweep, next - now + 20);
}

if (typeof window !== 'undefined') {
  window.addEventListener('mooted-community-typing', event => {
    const { channelId, user, active } = event.detail || {};
    if (!user?.id || channelId == null) return;
    const key = String(channelId);
    if (active) {
      if (!typers.has(key)) typers.set(key, new Map());
      typers.get(key).set(String(user.id), { user, expiresAt: Date.now() + EXPIRY });
      if (!timer) timer = setTimeout(sweep, EXPIRY + 20);
    } else {
      typers.get(key)?.delete(String(user.id));
      if (typers.get(key)?.size === 0) typers.delete(key);
    }
    emit();
  });
  // A sent message ends that person's typing straight away.
  window.addEventListener('mooted-community-message-posted', event => {
    const { channelId, userId } = event.detail || {};
    if (typers.get(String(channelId))?.delete(String(userId))) emit();
  });
}

const subscribe = listener => { listeners.add(listener); return () => listeners.delete(listener); };
const snapshot = () => version;

export function ChannelTypingIndicator({ channelId, Avatar }) {
  React.useSyncExternalStore(subscribe, snapshot, snapshot);
  const users = [...(typers.get(String(channelId))?.values() || [])].map(entry => entry.user);
  return <ChannelTypingActivity users={users} Avatar={Avatar}/>;
}

export function ChannelTypingActivity({ users, Avatar, showAvatars = true }) {
  if (!users.length) return null;
  const names = users.map(user => user.displayName || user.username).join(', ');
  return <span className="channel-typing-activity" title={`${names} ${users.length === 1 ? 'is' : 'are'} typing…`} aria-label={`${names} ${users.length === 1 ? 'is' : 'are'} typing`}>
    <span className="channel-typing-dots" aria-hidden="true"><i /><i /><i /></span>
    {showAvatars && <span className="channel-typing-faces" aria-hidden="true">
      {users.slice(0, 3).map(user => <span className="channel-typing-face" key={user.id}>{Avatar ? <Avatar user={user} /> : user.avatarUrl ? <img src={user.avatarUrl} alt="" /> : <b>{(user.displayName || user.username || '?').slice(0, 1)}</b>}</span>)}
    </span>}
  </span>;
}
