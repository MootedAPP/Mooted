import React from 'react';

// Shared client state for the activities (Mooted Chess / WordGuess) running in a voice channel.
// A channel can run several at once. The server pushes per-viewer state as `voice-activity` socket
// messages ({channelId, activities, activity}); app/mooted-app.jsx re-dispatches them as the
// `mooted-voice-activity` window event. Each activity has its own members: you join and leave each
// one separately, and the voice stage shows the one you have focused, or the call itself ('call').
const FOCUS_EVENT = 'mooted-voice-activity-focus';
const focusedByChannel = new Map();
const recentKey = 'mooted:recent-activities';

export function recentActivities() {
  try { return JSON.parse(localStorage.getItem(recentKey) || '[]').filter(id => typeof id === 'string').slice(0, 6); } catch { return []; }
}
function rememberActivity(game) {
  try { localStorage.setItem(recentKey, JSON.stringify([game, ...recentActivities().filter(id => id !== game)].slice(0, 6))); } catch {}
}

async function request(url, options = {}) {
  const response = await fetch(url, { ...options, headers: options.body ? { 'Content-Type': 'application/json' } : undefined });
  const data = response.status === 204 ? {} : await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Something went wrong.');
  return data;
}

// Older servers only send `activity`.
const listFrom = data => Array.isArray(data?.activities) ? data.activities : data?.activity ? [data.activity] : [];

function setFocus(channelId, activityId) {
  focusedByChannel.set(String(channelId), activityId || null);
  window.dispatchEvent(new CustomEvent(FOCUS_EVENT, { detail: { channelId } }));
}

// Leaving the activity on screen goes back to the call, even when you are in others.
function backToCall(channelId, activityId) {
  const shown = focusedByChannel.get(String(channelId));
  if (!shown || shown === activityId) setFocus(channelId, 'call');
}

export function useVoiceActivities(channelId) {
  const [activities, setActivities] = React.useState([]);
  const [max, setMax] = React.useState(4);
  const [, setFocusTick] = React.useState(0);
  // Joining a call fetches the games in the background, so opening one doesn't have to wait.
  React.useEffect(() => { if (channelId) import('./activities/ActivityViews.jsx').catch(() => {}); }, [Boolean(channelId)]);
  const publish = React.useCallback(data => {
    const list = listFrom(data);
    setActivities(list);
    if (data?.maxActivities) setMax(data.maxActivities);
    window.dispatchEvent(new CustomEvent('mooted-voice-activity', { detail: { channelId, activities: list, activity: list[0] || null, maxActivities: data?.maxActivities } }));
    return list;
  }, [channelId]);
  React.useEffect(() => {
    if (!channelId) { setActivities([]); return; }
    let alive = true;
    request(`/api/channels/${channelId}/activity`).then(data => { if (!alive) return; setActivities(listFrom(data)); if (data.maxActivities) setMax(data.maxActivities); }).catch(() => {});
    const update = event => {
      if (String(event.detail?.channelId) !== String(channelId)) return;
      setActivities(listFrom(event.detail));
      if (event.detail.maxActivities) setMax(event.detail.maxActivities);
    };
    const focus = event => { if (String(event.detail?.channelId) === String(channelId)) setFocusTick(value => value + 1); };
    window.addEventListener('mooted-voice-activity', update);
    window.addEventListener(FOCUS_EVENT, focus);
    return () => { alive = false; window.removeEventListener('mooted-voice-activity', update); window.removeEventListener(FOCUS_EVENT, focus); };
  }, [channelId]);

  const joined = activities.filter(activity => activity.joined);
  const wanted = channelId ? focusedByChannel.get(String(channelId)) : null;
  // The stage shows what you picked last. When that activity ends you are back at the call, not in another activity.
  const focused = (wanted ? joined.find(activity => activity.id === wanted) : joined[0]) || null;
  const focus = React.useCallback(activityId => setFocus(channelId, activityId), [channelId]);

  const start = React.useCallback(async game => {
    const data = await request(`/api/channels/${channelId}/activity`, { method: 'POST', body: JSON.stringify({ game }) });
    rememberActivity(game);
    publish(data);
    if (data.activity) setFocus(channelId, data.activity.id);
    return data.activity;
  }, [channelId, publish]);
  const join = React.useCallback(async activityId => {
    const data = await request(`/api/channels/${channelId}/activity/join`, { method: 'POST', body: JSON.stringify({ activityId }) });
    publish(data);
    setFocus(channelId, activityId);
    return data.activity;
  }, [channelId, publish]);
  const leave = React.useCallback(async activityId => {
    const data = await request(`/api/channels/${channelId}/activity/leave`, { method: 'POST', body: JSON.stringify({ activityId }) });
    backToCall(channelId, activityId);
    publish(data);
  }, [channelId, publish]);
  const act = React.useCallback(async (activityId, action) => {
    const data = await request(`/api/channels/${channelId}/activity/action`, { method: 'POST', body: JSON.stringify({ action, activityId }) });
    publish(data);
    return listFrom(data).find(activity => activity.id === activityId) || data.activity;
  }, [channelId, publish]);
  const end = React.useCallback(async activityId => {
    await request(`/api/channels/${channelId}/activity?activityId=${encodeURIComponent(activityId)}`, { method: 'DELETE' });
    const data = await request(`/api/channels/${channelId}/activity`).catch(() => null);
    publish(data || { activities: activities.filter(activity => activity.id !== activityId) });
  }, [channelId, publish, activities]);

  return { activities, joined, focused, focus, max, full: activities.length >= max, start, join, leave, act, end };
}

export function formatElapsed(startedAt, now = Date.now()) {
  const seconds = Math.max(0, Math.floor((now - new Date(startedAt).getTime()) / 1000));
  const hours = Math.floor(seconds / 3600), minutes = Math.floor((seconds % 3600) / 60), rest = seconds % 60;
  return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}` : `${minutes}:${String(rest).padStart(2, '0')}`;
}

export function useTicker(active, interval = 1000) {
  const [now, setNow] = React.useState(Date.now());
  React.useEffect(() => { if (!active) return; const timer = setInterval(() => setNow(Date.now()), interval); return () => clearInterval(timer); }, [active, interval]);
  return now;
}
