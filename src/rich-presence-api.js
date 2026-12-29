// Rich presence ("Playing X"): the Windows desktop app detects the game being played and reports it here.
// What is being played now is kept in memory only (src/recent-games.js saves the last 30 days for profiles). The app refreshes it every 2 minutes; an entry expires after EXPIRE_MS without a refresh, and is
// dropped once the user has no live connection. Invisible users never show an activity.
//
// Pictures: the app sends the game's own icon (a small PNG taken from its .exe), served back from
// /api/activity-icons/<hash>.png, and for Steam games the store app id, whose artwork this server fetches from Steam's
// CDN and serves from /api/activity-art/steam/<id>.jpg (so clients never load Steam's servers themselves).
import crypto from 'node:crypto';
import {installRecentGames} from './recent-games.js';

const EXPIRE_MS = 5 * 60 * 1000;
const MAX_NAME = 96;
const MAX_ICON_BYTES = 64 * 1024;
const MAX_ICON_SIZE = 256;
const MAX_ART_BYTES = 600 * 1024;
const MAX_ART_CACHE = 300;
const ART_TTL_MS = 24 * 60 * 60 * 1000;
const ART_MISSING_TTL_MS = 60 * 60 * 1000;
// The portrait library cover first: profile cards show the art as a square, cropped from the top (the cover's title
// and key art); the wide store header is the fallback for games without one.
const STEAM_ART_URLS = id => [
  `https://cdn.cloudflare.steamstatic.com/steam/apps/${id}/library_600x900.jpg`,
  `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${id}/library_600x900.jpg`,
  `https://cdn.cloudflare.steamstatic.com/steam/apps/${id}/header.jpg`,
  `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${id}/header.jpg`,
];
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

// A PNG data URL from the app -> its bytes, or null unless it is a real, small PNG.
function parseIcon(value) {
  const prefix = 'data:image/png;base64,';
  if (typeof value !== 'string' || !value.startsWith(prefix)) return null;
  const base64 = value.slice(prefix.length);
  if (base64.length > Math.ceil(MAX_ICON_BYTES / 3) * 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) return null;
  const bytes = Buffer.from(base64, 'base64');
  if (bytes.length < 33 || bytes.length > MAX_ICON_BYTES || !bytes.subarray(0, 8).equals(PNG_SIGNATURE)) return null;
  if (bytes.toString('latin1', 12, 16) !== 'IHDR') return null;
  const width = bytes.readUInt32BE(16), height = bytes.readUInt32BE(20);
  if (!width || !height || width > MAX_ICON_SIZE || height > MAX_ICON_SIZE) return null;
  return bytes;
}
const cleanSteamAppId = value => (/^\d{1,10}$/.test(String(value ?? '')) && Number(value) > 0 ? String(Number(value)) : null);

const imageHeaders = (res, type) => {
  res.set('Content-Type', type);
  res.set('X-Content-Type-Options', 'nosniff');
  res.set('Content-Security-Policy', "default-src 'none'; sandbox");
  res.set('Cache-Control', 'private, max-age=86400');
};

export function registerRichPresence({app, db, requireUser, notifyUsers, friendIds, communityPeerIds, socketClients, mayView = () => true, streamFor = () => null}) {
  const recent = installRecentGames({db});
  const activities = new Map(); // userId -> {name, startedAt, expiresAt, iconHash, steamAppId}
  const icons = new Map(); // hash -> PNG bytes, only while an activity uses it
  const art = new Map(); // steam app id -> {bytes, type, expiresAt} (bytes null: Steam has none)
  const artRequests = new Map(); // steam app id -> pending fetch
  const invisible = userId => db.prepare('SELECT status FROM users WHERE id=?').get(userId)?.status === 'invisible';
  const audience = userId => [...new Set([userId, ...friendIds(userId), ...communityPeerIds(userId)])];
  const publicActivity = entry => (entry ? {
    type: 'playing',
    name: entry.name,
    startedAt: entry.startedAt,
    icon: entry.iconHash ? `/api/activity-icons/${entry.iconHash}.png` : null,
    // ?v=2: the portrait cover replaced the wide header, so pictures cached by browsers under the old address are skipped.
    art: entry.steamAppId ? `/api/activity-art/steam/${entry.steamAppId}.jpg?v=2` : null,
  } : null);
  const announce = (userId, entry) => {
    if (invisible(userId)) return;
    notifyUsers(audience(userId), {type: 'activity-updated', userId, activity: publicActivity(entry)});
  };
  const remember = (userId, entry) => { if (entry) recent.played(userId, {...entry, icon: entry.iconHash ? icons.get(entry.iconHash) : null}); };
  const clear = userId => {
    if (!activities.delete(userId)) return;
    announce(userId, null);
  };

  const cleanName = value => String(value ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim();

  app.put('/api/me/activity', requireUser, (req, res) => {
    const name = cleanName(req.body?.name);
    if (!name || name.length > MAX_NAME) return res.status(400).json({error: `Activity name must be 1–${MAX_NAME} characters.`});
    const now = Date.now();
    const requested = Number(req.body?.startedAt);
    const userId = req.user.id;
    const previous = activities.get(userId);
    const sameGame = previous && previous.name === name;
    // A start time from the last 24 hours is kept, so "for 2h" survives a page reload; anything else means "now".
    const startedAt = sameGame ? previous.startedAt : Number.isFinite(requested) && requested <= now && now - requested < 864e5 ? Math.floor(requested) : now;
    const icon = parseIcon(req.body?.icon);
    const iconHash = icon ? crypto.createHash('sha256').update(icon).digest('hex').slice(0, 32) : null;
    if (iconHash) icons.set(iconHash, icon);
    const steamAppId = cleanSteamAppId(req.body?.steamAppId);
    activities.set(userId, {name, startedAt, expiresAt: now + EXPIRE_MS, iconHash, steamAppId});
    if (!sameGame || previous.iconHash !== iconHash || previous.steamAppId !== steamAppId) announce(userId, activities.get(userId));
    remember(userId, activities.get(userId));
    if (previous?.iconHash && previous.iconHash !== iconHash) dropUnusedIcons();
    res.json({activity: publicActivity(activities.get(userId))});
  });

  app.delete('/api/me/activity', requireUser, (req, res) => {
    const entry = activities.get(req.user.id);
    if (entry && entry.expiresAt > Date.now()) remember(req.user.id, entry);
    clear(req.user.id);
    res.json({activity: null});
  });

  // Activities of everyone whose presence this user can see (friends and people in shared communities).
  app.get('/api/activities', requireUser, (req, res) => {
    res.set('Cache-Control', 'no-store');
    const now = Date.now();
    const result = {}, streams = {};
    for (const id of audience(req.user.id)) {
      const stream = streamFor(id, id === req.user.id);
      if (stream) streams[id] = stream;
      const entry = activities.get(id);
      if (entry && entry.expiresAt > now && !invisible(id)) result[id] = publicActivity(entry);
    }
    res.json({activities: result, streams});
  });

  // Someone's games from the last 30 days, for people who can see the details on their profile.
  app.get('/api/users/:id/recent-games', requireUser, (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isSafeInteger(id) || id <= 0) return res.status(400).json({error: 'Invalid user.'});
    res.set('Cache-Control', 'no-store');
    const own = id === req.user.id;
    const games = own || mayView(req.user.id, id) ? recent.list(id).map(({iconHash, steamAppId, ...game}) => {
      const {icon, art} = publicActivity({...game, iconHash, steamAppId});
      return {...game, icon, art};
    }) : [];
    res.json({games, ...(own ? {enabled: recent.enabled(id)} : {})});
  });
  app.delete('/api/me/recent-games', requireUser, (req, res) => {
    if (typeof req.body?.name !== 'string' || !req.body.name) return res.status(400).json({error: 'Choose a game to remove.'});
    recent.remove(req.user.id, req.body.name);
    res.status(204).end();
  });

  app.get('/api/activity-icons/:file', requireUser, (req, res) => {
    const hash = /^([a-f0-9]{32})\.png$/.exec(String(req.params.file))?.[1];
    const bytes = hash && (icons.get(hash) || recent.icon(hash));
    if (!bytes) return res.status(404).json({error: 'Not found.'});
    imageHeaders(res, 'image/png');
    res.send(bytes);
  });

  // Steam art, fetched once per game and kept for a day. Only for games someone is playing or played recently, so this
  // can't be used to fetch arbitrary pictures through the server.
  async function fetchSteamArt(id) {
    for (const url of STEAM_ART_URLS(id)) {
      try {
        const response = await fetch(url, {signal: AbortSignal.timeout(8000), headers: {Accept: 'image/jpeg,image/png'}});
        const type = String(response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
        const host = new URL(response.url || url).hostname;
        if (!response.ok || !['image/jpeg', 'image/png'].includes(type) || !/(^|\.)steamstatic\.com$/.test(host)) continue;
        if (Number(response.headers.get('content-length')) > MAX_ART_BYTES) continue;
        const bytes = Buffer.from(await response.arrayBuffer());
        if (!bytes.length || bytes.length > MAX_ART_BYTES) continue;
        return {bytes, type, expiresAt: Date.now() + ART_TTL_MS};
      } catch {}
    }
    return {bytes: null, type: null, expiresAt: Date.now() + ART_MISSING_TTL_MS};
  }
  const playing = id => [...activities.values()].some(entry => entry.steamAppId === id) || recent.hasSteam(id);
  app.get('/api/activity-art/steam/:file', requireUser, async (req, res) => {
    const id = cleanSteamAppId(/^(\d{1,10})\.jpg$/.exec(String(req.params.file))?.[1]);
    let entry = id && art.get(id);
    if (entry && entry.expiresAt <= Date.now()) { art.delete(id); entry = null; }
    if (!entry && id && playing(id)) {
      if (!artRequests.has(id)) artRequests.set(id, fetchSteamArt(id).finally(() => artRequests.delete(id)));
      entry = await artRequests.get(id);
      art.delete(id);
      art.set(id, entry);
      while (art.size > MAX_ART_CACHE) art.delete(art.keys().next().value);
    }
    if (!entry?.bytes) return res.status(404).json({error: 'Not found.'});
    imageHeaders(res, entry.type);
    res.send(entry.bytes);
  });

  function dropUnusedIcons() {
    const used = new Set([...activities.values()].map(entry => entry.iconHash).filter(Boolean));
    for (const hash of icons.keys()) if (!used.has(hash)) icons.delete(hash);
  }

  setInterval(() => {
    const now = Date.now();
    for (const [userId, entry] of activities) if (entry.expiresAt <= now || !socketClients.has(userId)) clear(userId);
    dropUnusedIcons();
  }, 60 * 1000).unref?.();

  setInterval(recent.tidy, 60 * 60 * 1000).unref?.();

  return {forgetRecentGames: recent.forget, activityFor: userId => publicActivity(activities.get(Number(userId))), clear};
}
