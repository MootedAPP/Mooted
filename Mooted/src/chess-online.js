// Online chess: pairs people who are looking for a game from any call on Mooted.
// A matched game is one shared state shown in two activities, one in each player's call.
import { onlineChessGame, GAMES } from './activities/games.js';
import { ratingCategory } from './activities/chess-options.js';

const sameId = (a, b) => a != null && b != null && String(a) === String(b);
const problem = (message, status = 409) => Object.assign(new Error(message), { status });

/**
 * person(userId) -> { id, displayName, avatarUrl }, blocked(a, b) -> boolean,
 * changed(channelId, activityId) tells everyone in that call about the new state.
 */
export function createChessOnline({ store, person, blocked, changed, random = Math.random, now = () => Date.now() }) {
  const seekers = new Map(); // userId -> { userId, channelId, activityId, since }

  // Everything about a seeker is read from their activity, so a stale entry can never be matched.
  const open = entry => {
    const activity = store.find(entry.channelId, entry.activityId), state = activity?.state;
    const seated = sameId(state?.white, entry.userId) || sameId(state?.black, entry.userId);
    if (activity?.game === 'chess' && state.status === 'waiting' && seated && activity.members.some(id => sameId(id, entry.userId))) return activity;
    seekers.delete(String(entry.userId));
    return null;
  };
  const others = userId => [...seekers.values()].filter(entry => !sameId(entry.userId, userId) && open(entry) && !blocked(userId, entry.userId)).sort((a, b) => a.since - b.since);
  const rated = setup => Boolean(setup.rated && ratingCategory(setup.variant, setup.timeControl));
  const sameSetup = (a, b) => a.variant === b.variant && a.timeControl === b.timeControl && rated(a) === rated(b);

  // `host` was waiting, so the game uses the host's settings.
  const pair = (host, guest) => {
    const first = open(host), second = open(guest);
    if (!first || !second) return false;
    seekers.delete(String(host.userId));
    seekers.delete(String(guest.userId));
    const [white, black] = random() < 0.5 ? [host.userId, guest.userId] : [guest.userId, host.userId];
    const state = onlineChessGame(white, black, host.userId, first.state.setup, [person(host.userId), person(guest.userId)]);
    first.state = state;
    second.state = state;
    first.online = { channelId: guest.channelId, activityId: second.id };
    second.online = { channelId: host.channelId, activityId: first.id };
    changed(host.channelId, first.id);
    changed(guest.channelId, second.id);
    return true;
  };
  const match = entry => {
    const activity = open(entry);
    if (!activity) return false;
    const found = others(entry.userId).find(item => sameSetup(open(item).state.setup, activity.state.setup));
    return Boolean(found && pair(found, entry));
  };

  const chessActivity = (channelId, activityId) => {
    const activity = store.find(channelId, activityId);
    if (activity?.game !== 'chess') throw problem('That game has ended.', 404);
    return activity;
  };

  const seek = (channelId, activityId, userId, { matchNow = true } = {}) => {
    const activity = chessActivity(channelId, activityId);
    const act = action => { activity.state = GAMES.chess.applyAction(activity.state, userId, action); };
    const over = !['waiting', 'playing'].includes(activity.state.status);
    if (over && (activity.online || (activity.state.white ?? activity.state.black) == null || activity.state.bot)) {
      // Leave the finished game and sit down at a fresh board with the same settings.
      try { store.act(channelId, activity.id, userId, { type: 'leave' }); } catch { /* already left */ }
      act({ type: 'rematch' });
    }
    const { state } = activity;
    if (state.status === 'playing') throw problem('Finish this game first.');
    if (state.status !== 'waiting' || !(sameId(state.white, userId) || sameId(state.black, userId))) throw problem('Take a seat first.');
    const entry = { userId, channelId, activityId: activity.id, since: now() };
    seekers.set(String(userId), entry);
    if (matchNow) match(entry);
    return entry;
  };

  return {
    seek,
    cancel: userId => seekers.delete(String(userId)),
    /** Play against somebody from the list, with their settings. */
    accept(channelId, activityId, userId, rivalId) {
      const rival = others(userId).find(entry => sameId(entry.userId, rivalId));
      if (!rival) throw problem('They have just started another game.');
      if (!pair(rival, seek(channelId, activityId, userId, { matchNow: false }))) throw problem('They have just started another game.');
    },
    list: userId => others(userId).slice(0, 30).map(entry => {
      const { setup } = open(entry).state;
      return { ...person(entry.userId), variant: setup.variant, timeControl: setup.timeControl, rated: rated(setup) };
    }),
    seeking: activity => [...seekers.values()].some(entry => entry.activityId === activity.id && open(entry)),
    /** Runs after every change to a game: keeps both sides of an online game the same, and parts them when somebody leaves. */
    sync(activity) {
      const link = activity.online;
      if (!link) {
        const entry = [...seekers.values()].find(item => item.activityId === activity.id);
        if (entry) match(entry); // new settings may fit somebody who is waiting
        return;
      }
      const peer = store.find(link.channelId, link.activityId), { state } = activity;
      const stays = state.white ?? state.black;
      if (peer && state.white != null && state.black != null) peer.state = state;
      else {
        for (const side of [activity, peer]) {
          if (!side) continue;
          const here = stays != null && side.members.some(id => sameId(id, stays));
          side.online = null;
          side.state = { ...state, online: false, ...(here ? { hostId: stays } : { white: null, black: null, hostId: side.members[0] ?? null }) };
        }
      }
      if (peer) changed(link.channelId, peer.id);
    },
  };
}

export function mountChessOnline({ app, requireUser, online, ratings, activityChannel, inVoiceRoom, reply }) {
  // Who is looking for a game right now.
  app.get('/api/chess/online', requireUser, (req, res) => {
    const players = online.list(req.user.id).map(player => {
      const category = ratingCategory(player.variant, player.timeControl);
      return { ...player, rating: category ? ratings.get(player.id, category) : null };
    });
    res.json({ players });
  });
  app.post('/api/channels/:id/chess/online', requireUser, (req, res) => {
    const channel = activityChannel(req, res);
    if (!channel) return;
    if (!inVoiceRoom(channel.id, req.user.id)) return res.status(403).json({ error: 'Join the call to play.' });
    const activityId = String(req.body.activityId || '').slice(0, 64), rival = Number(req.body.userId);
    try {
      if (req.body.action === 'cancel') online.cancel(req.user.id);
      else if (req.body.action === 'seek') online.seek(channel.id, activityId, req.user.id);
      else if (req.body.action === 'accept' && Number.isSafeInteger(rival)) online.accept(channel.id, activityId, req.user.id, rival);
      else return res.status(400).json({ error: 'Invalid action.' });
    } catch (error) {
      return res.status(error.status || 400).json({ error: error.message });
    }
    reply(req, res, channel, activityId);
  });
}
