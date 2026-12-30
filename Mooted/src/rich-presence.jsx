// Rich presence ("Playing X"), reported by the Windows desktop app (server: src/rich-presence-api.js).
// One shared store: loaded from /api/activities on first use and after every reconnect, then kept current by
// "activity-updated" socket messages (app/mooted-app.jsx forwards them as the mooted-activity-updated window event).
import React from 'react';
import {Gamepad2} from 'lucide-react';
import {LIVE_UPDATE_EVENT} from './live-updates.js';
import './rich-presence.css';

const activities = new Map(), streams = new Map();
const listeners = new Set();
let started = false, version = 0;
const emit = () => { version++; for (const listener of listeners) listener(); };

function load() {
  fetch('/api/activities', {credentials: 'same-origin'})
    .then(response => (response.ok ? response.json() : null))
    .then(data => {
      if (!data) return;
      activities.clear();
      for (const [id, activity] of Object.entries(data.activities || {})) activities.set(String(id), activity);
      streams.clear();
      for (const [id, stream] of Object.entries(data.streams || {})) streams.set(String(id), stream);
      emit();
    })
    .catch(() => {});
}

function start() {
  if (started || typeof window === 'undefined') return;
  started = true;
  load();
  window.addEventListener(LIVE_UPDATE_EVENT, load);
  window.addEventListener('mooted-activity-updated', event => {
    const {userId, activity} = event.detail || {};
    if (userId == null) return;
    if (activity?.name) activities.set(String(userId), activity); else activities.delete(String(userId));
    emit();
  });
  window.addEventListener('mooted-stream-updated', event => {
    const {userId, stream} = event.detail || {};
    if (userId == null) return;
    if (stream?.title) streams.set(String(userId), stream); else streams.delete(String(userId));
    emit();
  });
}

const subscribe = listener => { start(); listeners.add(listener); return () => listeners.delete(listener); };
export function useActivity(userId) {
  React.useSyncExternalStore(subscribe, () => version, () => 0);
  return userId == null ? null : activities.get(String(userId)) || null;
}

// Their Twitch stream while they are live (server: src/twitch-connections-api.js).
export function useStream(userId) {
  React.useSyncExternalStore(subscribe, () => version, () => 0);
  return userId == null ? null : streams.get(String(userId)) || null;
}

// "12 minutes", "1 hour 5 minutes"; re-rendered every minute.
function useElapsed(startedAt) {
  const [, tick] = React.useState(0);
  React.useEffect(() => { if (!startedAt) return; const timer = setInterval(() => tick(value => value + 1), 60000); return () => clearInterval(timer); }, [startedAt]);
  if (!startedAt) return '';
  const minutes = Math.max(0, Math.floor((Date.now() - startedAt) / 60000));
  if (minutes < 1) return 'Just started';
  const hours = Math.floor(minutes / 60), rest = minutes % 60;
  const part = (count, unit) => `${count} ${unit}${count === 1 ? '' : 's'}`;
  return 'for ' + (hours ? part(hours, 'hour') + (rest ? ' ' + part(rest, 'minute') : '') : part(minutes, 'minute'));
}

// Member lists, DM list, friends: "Playing X" in place of the status line while a game is running.
export function ActivityLine({userId, visible = true, className = '', customStatus = '', children = null}) {
  const activity = useActivity(userId), stream = useStream(userId);
  if (visible && stream?.shared) return <small className={'rich-presence-line is-streaming ' + className} title={`Streaming: ${stream.title}`}><TwitchIcon/><span>Streaming <b>{stream.game || 'on Twitch'}</b></span></small>;
  if (!visible || String(customStatus || '').trim() || !activity) return children;
  return <small className={'rich-presence-line ' + className} title={`Playing ${activity.name}`}><span>Playing <b>{activity.name}</b></span></small>;
}

// The game's own icon (from its .exe, sent by the desktop app); Steam store art when there is none; otherwise a gamepad.
export function GamePicture({activity}) {
  const [failed, setFailed] = React.useState([]), [small, setSmall] = React.useState(false);
  const usable = src => src && !failed.includes(src) ? src : '';
  const icon = usable(activity.icon), src = icon || usable(activity.art);
  return <span className={'rich-presence-icon' + (icon ? ' has-icon' + (small ? ' is-small' : '') : src ? ' has-art' : '')}>
    {src ? <img key={src} className={icon ? 'rich-presence-game-icon' : 'rich-presence-art'} src={src} alt="" draggable="false" onLoad={event => setSmall(event.currentTarget.naturalWidth < 64)} onError={() => setFailed(list => [...list, src])}/> : <Gamepad2 aria-hidden="true"/>}
  </span>;
}

export function TwitchIcon() {
  return <svg className="twitch-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d="M5.2 1 1.5 4.7v14.6h5V23l3.8-3.7h3l7.2-7.2V1H5.200Zm13.600 10.300-3 3h-3L10.200 16.900v-2.600H6.500V2.700h12.300v8.600Zm-2.800-5.400h-1.700v4.700H16V5.900Zm-4.600 0H9.700v4.700h1.700V5.900Z"/></svg>;
}

function StreamCard({stream}) {
  const [failed, setFailed] = React.useState(''), elapsed = useElapsed(stream.startedAt);
  return <section className="rich-presence-card stream-card" aria-label="Streaming on Twitch">
    <header><b>Streaming on Twitch</b><TwitchIcon/></header>
    <div><span className={'rich-presence-icon' + (stream.art && failed !== stream.art ? ' has-art' : '')}>{stream.art && failed !== stream.art ? <img className="rich-presence-art" src={stream.art} alt="" draggable="false" onError={() => setFailed(stream.art)}/> : <TwitchIcon/>}</span>
      <span><strong title={stream.title}>{stream.title}</strong>{stream.game && <span className="stream-card-game">{stream.game}</span>}<small>{elapsed === 'Just started' ? elapsed : 'Live ' + elapsed}</small></span></div>
    <a className="stream-card-watch" href={stream.url} target="_blank" rel="noopener noreferrer" aria-label={`Watch ${stream.name} on Twitch`}>Watch</a>
  </section>;
}

// Profile popouts and the full profile.
export function ActivityCard({userId, visible = true}) {
  const activity = useActivity(userId), stream = useStream(userId);
  const elapsed = useElapsed(activity?.startedAt);
  if (!visible) return null;
  const streaming = stream?.shared ? <StreamCard stream={stream}/> : null;
  // The stream card already names the game.
  if (!activity || (streaming && stream.game.toLowerCase() === activity.name.toLowerCase())) return streaming;
  return <>{streaming}<section className="rich-presence-card" aria-label="Activity">
    <h3>PLAYING</h3>
    <div><GamePicture activity={activity}/><span><b>{activity.name}</b><small>{elapsed}</small></span></div>
  </section></>;
}
