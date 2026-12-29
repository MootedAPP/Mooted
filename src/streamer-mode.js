// Streamer mode: hides private details, invite links, sounds and notifications while someone streams. It is on when they
// turn it on, and by itself while they are live on Twitch or have streaming software open (Windows app).
import React from 'react';
import {useStream} from './rich-presence.jsx';

let current = {on: false, why: '', hideDetails: false, hideInvites: false, muteSounds: false, quiet: false};
export const streamerMode = () => current;

// manual: the setting. live, software: what is going on. dismissed: turned off by hand while one of those lasts.
export function readStreamerMode(settings, {live = false, software = false, dismissed = false} = {}) {
  // Nobody is signed in, or their account is still loading. The Windows app can report streaming software before that.
  if (!settings) return {on: false, why: '', hideDetails: false, hideInvites: false, muteSounds: false, quiet: false};
  const manual = settings.streamingPrivacy === true, auto = settings.streamingAuto !== false && !dismissed && (live || software), on = manual || auto;
  return {
    on, why: manual ? 'manual' : !auto ? '' : live ? 'live' : 'software',
    hideDetails: on && settings.streamingHideDetails !== false, hideInvites: on && settings.streamingHideInvites !== false,
    muteSounds: on && settings.streamingMuteSounds !== false, quiet: on && settings.streamingQuiet !== false,
  };
}

let dismissed = false;
const watchers = new Set();
const setDismissed = value => { if (dismissed !== value) { dismissed = value; for (const watcher of watchers) watcher(); } };
const watch = watcher => { watchers.add(watcher); return () => watchers.delete(watcher); };
export const dismissStreamerMode = () => setDismissed(true);

// Streaming software, from the Windows app; older versions and browsers never report any.
function useStreamingSoftware() {
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => {
    const bridge = window.mootedDesktop?.settings;
    if (!bridge) return;
    let here = true;
    const read = state => { if (here && state) setOpen(state.streamingSoftware === true); };
    bridge.get().then(read).catch(() => {});
    const stop = bridge.onChange(read);
    return () => { here = false; if (typeof stop === 'function') stop(); };
  }, []);
  return open;
}

export function useStreamerMode(user) {
  const live = Boolean(useStream(user?.id)), software = useStreamingSoftware(), off = React.useSyncExternalStore(watch, () => dismissed, () => false);
  return readStreamerMode(user?.settings, {live, software, dismissed: off});
}

// Once, at the top of the app: marks the page for the styles in streamer-mode.css and says when the mode turns itself on.
export function useStreamerModeRoot(user) {
  const live = Boolean(useStream(user?.id)), software = useStreamingSoftware(), mode = useStreamerMode(user), {on, why, hideDetails, hideInvites, quiet} = mode;
  current = mode;
  // The next stream turns it on again.
  React.useEffect(() => { if (!live && !software) setDismissed(false); }, [live, software]);
  React.useEffect(() => {
    const root = document.documentElement.classList;
    root.toggle('streaming-hide-details', hideDetails); root.toggle('streaming-hide-invites', hideInvites); root.toggle('streaming-quiet', quiet);
  }, [hideDetails, hideInvites, quiet]);
  React.useEffect(() => {
    if (on && why !== 'manual') window.dispatchEvent(new CustomEvent('mooted-toast', {detail: {title: 'Streamer mode is on', message: why === 'live' ? 'You’re live on Twitch, so private details are hidden.' : 'Your streaming software is open, so private details are hidden.'}}));
  }, [on, why]);
  return mode;
}
