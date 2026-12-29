// Twitch on a profile, and "Streaming ..." while that account is live. It uses the same Twitch app as the game search:
// TWITCH_CLIENT_ID and TWITCH_CLIENT_SECRET, or else IGDB_CLIENT_ID and IGDB_CLIENT_SECRET. The app needs the callback
// address PUBLIC_ORIGIN + /api/connections/twitch/callback.
// Signing in only proves whose channel it is: no permissions are asked for and the sign-in is not kept. Who is live is
// public, so it is checked once a minute with the app's own key, for connected people who have Mooted open.
import {createHash, randomBytes} from 'node:crypto';

const route = '/api/connections/twitch';
const ATTEMPT_MS = 10 * 60 * 1000, CHECK_MS = 60 * 1000, STALE_MS = 5 * 60 * 1000, ART_MS = 5 * 60 * 1000;
const MAX_ART_BYTES = 600 * 1024, MAX_ART = 200;
const digest = value => createHash('sha256').update(value).digest('base64url');
const isId = value => typeof value === 'string' && /^\d{1,20}$/.test(value);
const isLogin = value => typeof value === 'string' && /^[a-z0-9_]{1,25}$/i.test(value);
const clean = (value, max) => [...String(value ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim()].slice(0, max).join('');

export function registerTwitchConnections({app, db, requireUser, sessionKey, siteOrigin, audience, notifyUsers, isOnline, isInvisible, request = fetch}) {
  const clientId = (process.env.TWITCH_CLIENT_ID || process.env.IGDB_CLIENT_ID)?.trim();
  const clientSecret = (process.env.TWITCH_CLIENT_ID ? process.env.TWITCH_CLIENT_SECRET : process.env.IGDB_CLIENT_SECRET)?.trim();
  const enabled = Boolean(clientId && clientSecret);
  const redirectUri = new URL(route + '/callback', siteOrigin).href;
  db.exec(`CREATE TABLE IF NOT EXISTS twitch_connections (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    twitch_id TEXT NOT NULL UNIQUE,
    login TEXT NOT NULL,
    display_name TEXT NOT NULL,
    visible INTEGER NOT NULL DEFAULT 1,
    share_live INTEGER NOT NULL DEFAULT 1
  )`);
  const find = db.prepare('SELECT twitch_id AS id, login, display_name AS name, visible, share_live AS shareLive FROM twitch_connections WHERE user_id=?');
  const attempts = new Map(); // session key -> {userId, state, expires}
  const live = new Map(); // user id -> {id, title, game, startedAt, login, name, picture, seen}
  const art = new Map(); // user id -> {id, until, bytes, type}

  const call = (url, options = {}) => request(url, {redirect: 'error', signal: AbortSignal.timeout(10000), ...options});
  let key = null, keyJob = null;
  const signIn = () => keyJob ||= (async () => {
    const response = await call('https://id.twitch.tv/oauth2/token', {method: 'POST', body: new URLSearchParams({client_id: clientId, client_secret: clientSecret, grant_type: 'client_credentials'})});
    const data = await response.json().catch(() => null);
    if (!response.ok || typeof data?.access_token !== 'string') throw Error('sign-in failed (' + response.status + ')');
    key = {value: data.access_token, until: Date.now() + Math.max(60, Number(data.expires_in) - 300 || 0) * 1000};
  })().finally(() => { keyJob = null; });
  const helix = async path => {
    for (let attempt = 0; ; attempt++) {
      if (!key || key.until <= Date.now()) await signIn();
      const response = await call('https://api.twitch.tv/helix/' + path, {headers: {'Client-Id': clientId, Authorization: 'Bearer ' + key.value}});
      if (response.status === 401 && !attempt) { key = null; continue; }
      const data = await response.json();
      if (!response.ok || !Array.isArray(data?.data)) throw Error('request failed (' + response.status + ')');
      return data.data;
    }
  };

  // What other people see; `own` also covers a stream its owner keeps to themself, which only turns on their streamer mode.
  const streamFor = (userId, own = false) => {
    const stream = live.get(Number(userId)), row = stream && find.get(userId);
    if (!row || (!own && (!row.shareLive || isInvisible(userId)))) return null;
    return {
      title: stream.title, game: stream.game, startedAt: stream.startedAt, name: stream.name, url: 'https://www.twitch.tv/' + stream.login, shared: Boolean(row.shareLive),
      art: stream.picture ? `/api/stream-art/${userId}.jpg?v=${stream.id}-${Math.floor(Date.now() / ART_MS)}` : null,
    };
  };
  const announce = userId => {
    notifyUsers([userId], {type: 'stream-updated', userId, stream: streamFor(userId, true)});
    const others = audience(userId).filter(id => id !== userId);
    if (others.length) notifyUsers(others, {type: 'stream-updated', userId, stream: streamFor(userId)});
  };
  const end = userId => { art.delete(userId); if (live.delete(userId)) announce(userId); };

  const readStream = row => (row?.type === 'live' && isId(row.user_id) && isLogin(row.user_login) ? {
    id: clean(row.id, 40), title: clean(row.title, 140) || 'Live on Twitch', game: clean(row.game_name, 96), startedAt: Date.parse(row.started_at) || Date.now(),
    login: row.user_login.toLowerCase(), name: clean(row.user_name, 50) || row.user_login, picture: row.is_mature !== true, seen: Date.now(),
  } : null);
  async function check(rows) {
    for (let start = 0; start < rows.length; start += 100) {
      const part = rows.slice(start, start + 100);
      const query = new URLSearchParams([['first', '100'], ...part.map(row => ['user_id', row.id])]);
      const found = new Map((await helix('streams?' + query)).map(row => [String(row.user_id), readStream(row)]));
      for (const {id, userId} of part) {
        // Disconnected, or swapped for another account, while Twitch was answering.
        if (find.get(userId)?.id !== id) continue;
        const next = found.get(id), before = live.get(userId);
        if (!next) { end(userId); continue; }
        live.set(userId, next);
        if (!before || ['id', 'title', 'game', 'name', 'picture'].some(field => before[field] !== next[field])) announce(userId);
      }
    }
  }
  let checking = false, warned = false;
  async function tick() {
    if (!enabled || checking) return;
    checking = true;
    try {
      for (const userId of live.keys()) if (!isOnline(userId)) end(userId);
      const rows = db.prepare('SELECT c.user_id AS userId, c.twitch_id AS id FROM twitch_connections c JOIN users u ON u.id=c.user_id WHERE u.deleted_at IS NULL').all().filter(row => isOnline(row.userId));
      if (rows.length) await check(rows);
      warned = false;
    } catch (error) {
      if (!warned) console.warn('Could not check Twitch:', error.message);
      warned = true;
      for (const [userId, stream] of live) if (stream.seen < Date.now() - STALE_MS) end(userId);
    } finally { checking = false; }
  }
  setInterval(tick, CHECK_MS).unref?.();

  const own = userId => {
    const row = find.get(userId);
    return {enabled, connection: row ? {login: row.login, name: row.name, visible: Boolean(row.visible), shareLive: Boolean(row.shareLive), live: live.has(userId)} : null};
  };
  app.use(route, (req, res, next) => { res.set({'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer'}); next(); });
  app.get(route, requireUser, (req, res) => res.json(own(req.user.id)));
  app.post(route + '/start', requireUser, (req, res) => {
    if (!enabled) return res.status(503).json({error: 'Twitch connections are unavailable.'});
    const now = Date.now(), state = randomBytes(32).toString('base64url');
    for (const [name, attempt] of attempts) if (attempt.expires <= now) attempts.delete(name);
    attempts.set(sessionKey(req), {userId: req.user.id, state: digest(state), expires: now + ATTEMPT_MS});
    const url = new URL('https://id.twitch.tv/oauth2/authorize');
    url.search = new URLSearchParams({response_type: 'code', client_id: clientId, redirect_uri: redirectUri, scope: '', state, force_verify: 'true'});
    res.json({url: url.href});
  });
  app.get(route + '/callback', requireUser, async (req, res) => {
    const finish = result => res.redirect(303, '/channels/@me?githubConnection=twitch-' + result);
    const {state, code, error} = req.query, session = sessionKey(req), attempt = attempts.get(session);
    if (!enabled || !attempt || typeof state !== 'string' || attempt.userId !== req.user.id || attempt.expires <= Date.now() || digest(state) !== attempt.state) return finish('expired');
    attempts.delete(session);
    if (error === 'access_denied') return finish('cancelled');
    if (typeof code !== 'string' || !code || code.length > 512) return finish('failed');
    try {
      const response = await call('https://id.twitch.tv/oauth2/token', {method: 'POST', body: new URLSearchParams({client_id: clientId, client_secret: clientSecret, code, grant_type: 'authorization_code', redirect_uri: redirectUri})});
      const token = await response.json();
      if (!response.ok || typeof token?.access_token !== 'string') return finish('failed');
      let person;
      try {
        const answer = await call('https://api.twitch.tv/helix/users', {headers: {'Client-Id': clientId, Authorization: 'Bearer ' + token.access_token}});
        person = answer.ok ? (await answer.json())?.data?.[0] : null;
      } finally {
        // Not needed again.
        call('https://id.twitch.tv/oauth2/revoke', {method: 'POST', body: new URLSearchParams({client_id: clientId, token: token.access_token})}).catch(() => {});
      }
      if (!isId(person?.id) || !isLogin(person.login)) return finish('failed');
      const holder = db.prepare('SELECT user_id AS id FROM twitch_connections WHERE twitch_id=?').get(person.id);
      if (holder && holder.id !== req.user.id) return finish('in-use');
      if (!holder) end(req.user.id);
      db.prepare(`INSERT INTO twitch_connections(user_id,twitch_id,login,display_name) VALUES(?,?,?,?)
        ON CONFLICT(user_id) DO UPDATE SET twitch_id=excluded.twitch_id, login=excluded.login, display_name=excluded.display_name`).run(req.user.id, person.id, person.login.toLowerCase(), clean(person.display_name, 50) || person.login);
      check([{userId: req.user.id, id: person.id}]).catch(() => {});
      return finish('linked');
    } catch { return finish('failed'); }
  });
  app.patch(route, requireUser, (req, res) => {
    const row = find.get(req.user.id), {visible = Boolean(row?.visible), shareLive = Boolean(row?.shareLive)} = req.body || {};
    if (!row) return res.status(404).json({error: 'Twitch is not connected.'});
    if (typeof visible !== 'boolean' || typeof shareLive !== 'boolean') return res.status(400).json({error: 'Choose on or off.'});
    db.prepare('UPDATE twitch_connections SET visible=?, share_live=? WHERE user_id=?').run(Number(visible), Number(shareLive), req.user.id);
    if (live.has(req.user.id) && shareLive !== Boolean(row.shareLive)) announce(req.user.id);
    res.json(own(req.user.id));
  });
  app.delete(route, requireUser, (req, res) => {
    db.prepare('DELETE FROM twitch_connections WHERE user_id=?').run(req.user.id);
    end(req.user.id);
    res.json(own(req.user.id));
  });

  // The stream's preview picture, fetched by the server so that nobody's browser contacts Twitch just by looking.
  const artJobs = new Map();
  async function loadArt(userId, stream) {
    let entry = {id: stream.id, until: Date.now() + ART_MS, bytes: null, type: null};
    try {
      const response = await call(`https://static-cdn.jtvnw.net/previews-ttv/live_user_${stream.login}-440x248.jpg`);
      const type = String(response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
      if (response.ok && type === 'image/jpeg' && !(Number(response.headers.get('content-length')) > MAX_ART_BYTES)) {
        const bytes = Buffer.from(await response.arrayBuffer());
        if (bytes.length && bytes.length <= MAX_ART_BYTES) entry = {...entry, bytes, type};
      }
    } catch {}
    art.delete(userId); art.set(userId, entry);
    while (art.size > MAX_ART) art.delete(art.keys().next().value);
    return entry;
  }
  app.get('/api/stream-art/:file', requireUser, async (req, res) => {
    const userId = Number(/^(\d{1,15})\.jpg$/.exec(String(req.params.file))?.[1]), mine = userId === req.user.id;
    const stream = userId && live.get(userId);
    if (!stream?.picture || !streamFor(userId, mine) || (!mine && !audience(req.user.id).includes(userId))) return res.status(404).json({error: 'Not found.'});
    let entry = art.get(userId);
    if (!entry || entry.id !== stream.id || entry.until <= Date.now()) {
      if (!artJobs.has(userId)) artJobs.set(userId, loadArt(userId, stream).finally(() => artJobs.delete(userId)));
      entry = await artJobs.get(userId);
    }
    if (!entry.bytes) return res.status(404).json({error: 'Not found.'});
    res.set({'Content-Type': entry.type, 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox", 'Cache-Control': 'private, max-age=300'});
    res.send(entry.bytes);
  });

  return {
    streamFor, tick,
    profile: userId => { const row = find.get(userId); return row?.visible ? {login: row.login, name: row.name} : null; },
  };
}
