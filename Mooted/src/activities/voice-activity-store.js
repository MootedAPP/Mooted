// Server-side store for voice channel activities (Mooted Chess / WordGuess).
// A voice channel can run several activities at once (up to MAX_VOICE_ACTIVITIES), including
// the same game twice. Each activity has its own members: the people who joined it.
// onChange(activity) runs after a game moves on (ratings hook in there), decorate adds to what players receive.
// Pure logic, no I/O, so scripts/test-activities.mjs can drive it directly.
import crypto from 'node:crypto';

export const MAX_VOICE_ACTIVITIES = 4;

export class VoiceActivityError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

export function createVoiceActivityStore({ games, max = MAX_VOICE_ACTIVITIES, random = Math.random, now = () => new Date(), newId = () => crypto.randomBytes(8).toString('hex'), onChange = () => {}, decorate = (activity, state) => state } = {}) {
  const channels = new Map(); // channelId -> activity[] (oldest first)
  const key = channelId => String(channelId);
  const list = channelId => channels.get(key(channelId)) || [];
  const find = (channelId, activityId) => {
    const all = list(channelId);
    return activityId ? all.find(activity => activity.id === String(activityId)) || null : all[0] || null;
  };
  const remove = (channelId, activityId) => {
    const all = list(channelId), next = all.filter(activity => activity.id !== activityId);
    if (next.length === all.length) return false;
    if (next.length) channels.set(key(channelId), next); else channels.delete(key(channelId));
    return true;
  };
  const sameUser = (a, b) => String(a) === String(b);
  const isMember = (activity, userId) => activity.members.some(id => sameUser(id, userId));
  const addMember = (activity, userId) => { if (!isMember(activity, userId)) activity.members.push(userId); };
  // Leaving forfeits a chess seat / ends your WordGuess round, like disconnecting from voice did.
  const leaveGame = (activity, userId) => {
    try { activity.state = games[activity.game].applyAction(activity.state, userId, { type: 'leave' }); onChange(activity); } catch {}
  };
  // Returns true when the activity ended because its last member left.
  const removeMember = (channelId, activity, userId) => {
    if (!isMember(activity, userId)) return false;
    activity.members = activity.members.filter(id => !sameUser(id, userId));
    leaveGame(activity, userId);
    if (!activity.members.length) { remove(channelId, activity.id); return true; }
    return false;
  };

  const summary = activity => {
    const game = games[activity.game];
    return { id: activity.id, game: activity.game, name: game.name, startedAt: activity.startedAt, startedBy: activity.startedBy, summary: game.summary(activity.state), members: activity.members.slice() };
  };
  const view = (activity, viewerId) => ({ ...summary(activity), joined: isMember(activity, viewerId), state: decorate(activity, games[activity.game].publicState(activity.state, viewerId)) });

  return {
    max,
    list,
    find,
    all: () => [...channels.values()].flat(),
    has: channelId => list(channelId).length > 0,
    summaries: channelId => list(channelId).map(summary),
    views: (channelId, viewerId) => list(channelId).map(activity => view(activity, viewerId)),
    view,
    summary,
    start(channelId, gameId, userId) {
      const game = games[String(gameId || '')];
      if (!game) throw new VoiceActivityError('Choose Mooted Chess or Mooted WordGuess.', 400);
      const all = list(channelId);
      if (all.length >= max) throw new VoiceActivityError(`This voice channel already has ${max} activities running. End one to start another.`, 409);
      const activity = { id: newId(), game: game.id, startedAt: now().toISOString(), startedBy: userId, members: [userId], state: game.createState({ hostId: userId, random }) };
      channels.set(key(channelId), [...all, activity]);
      return activity;
    },
    // Playing an activity counts as joining it (old clients never call join). Clock flags are sent by
    // any viewer and do not join.
    act(channelId, activityId, userId, action) {
      const activity = find(channelId, activityId);
      if (!activity) throw new VoiceActivityError(activityId ? 'That activity has ended.' : 'No activity is running.', activityId ? 409 : 404);
      activity.state = games[activity.game].applyAction(activity.state, userId, action);
      onChange(activity);
      if (action?.type !== 'flag') addMember(activity, userId);
      return activity;
    },
    join(channelId, activityId, userId) {
      const activity = find(channelId, activityId);
      if (!activity) throw new VoiceActivityError('That activity has ended.', 404);
      addMember(activity, userId);
      return activity;
    },
    leave(channelId, activityId, userId) {
      const activity = find(channelId, activityId);
      if (!activity) return { activity: null, ended: false };
      return { activity, ended: removeMember(channelId, activity, userId) };
    },
    // Ending an activity in the middle of a game counts as leaving it, so it can't be used to dodge a loss.
    end(channelId, activityId, userId = null) {
      const activity = userId == null ? null : find(channelId, activityId);
      if (activity) leaveGame(activity, userId);
      return remove(channelId, activityId);
    },
    // Someone left the voice channel: they leave every activity in it.
    dropUser(channelId, userId) {
      let changed = false;
      for (const activity of list(channelId).slice()) if (isMember(activity, userId)) { removeMember(channelId, activity, userId); changed = true; }
      return changed;
    },
    clear: channelId => channels.delete(key(channelId)),
  };
}
