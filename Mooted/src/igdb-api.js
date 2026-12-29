// Game search and covers for profile widgets, from IGDB (https://www.igdb.com). Keys: IGDB_CLIENT_ID and IGDB_CLIENT_SECRET.
// Browsers never talk to IGDB themselves: searches and covers go through this server.
const SEARCH_MS = 24 * 60 * 60 * 1000, GAP_MS = 260, MAX_WAITING = 40, MAX_SEARCHES = 500, MAX_GAMES = 5000, MAX_COVERS = 300, MAX_COVER_BYTES = 400 * 1024;
const FIELDS = 'fields name,cover.image_id,first_release_date,game_type,version_parent,themes,platforms;';
const EXTRAS = new Set([1, 2, 5, 6, 7, 12, 13, 14]); // DLC, expansions, mods, episodes, seasons, forks, packs and updates
const EROTIC = 42;
// IGDB platform numbers. Anything not listed is a console.
const COMPUTER = new Set([3, 6, 13, 14, 82, 162, 163, 385]), PHONE = new Set([34, 39, 42, 55, 73, 74, 405, 417]);
const PLAYING = 3; // IGDB's "Playing" popularity list
const COVER = /^[a-z0-9]{2,24}$/;
const plain = value => String(value).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const trim = (map, max) => { while (map.size > max) map.delete(map.keys().next().value); };

export function cleanGame(row) {
  if (!Number.isSafeInteger(row?.id) || row.id <= 0 || typeof row.name !== 'string' || !row.name.trim() || (row.themes || []).includes(EROTIC)) return null;
  const cover = COVER.test(row.cover?.image_id || '') ? row.cover.image_id : null;
  const year = Number.isFinite(row.first_release_date) ? new Date(row.first_release_date * 1000).getUTCFullYear() : null;
  const kinds = new Set((Array.isArray(row.platforms) ? row.platforms : []).map(id => COMPUTER.has(id) ? 'computer' : PHONE.has(id) ? 'phone' : 'console'));
  return {id: row.id, name: row.name.trim().slice(0, 100), cover, year, on: ['computer', 'phone', 'console'].filter(kind => kinds.has(kind))};
}

export function registerIgdb({app, requireUser, recentNames = () => []}) {
  const clientId = process.env.IGDB_CLIENT_ID?.trim(), clientSecret = process.env.IGDB_CLIENT_SECRET?.trim();
  const enabled = Boolean(clientId && clientSecret);
  const searches = new Map(), games = new Map(), covers = new Map(), running = new Map();
  let token = null, tokenJob = null, line = Promise.resolve(), waiting = 0;
  const login = () => tokenJob ||= (async () => {
    const response = await fetch('https://id.twitch.tv/oauth2/token', {method: 'POST', redirect: 'error', signal: AbortSignal.timeout(8000), body: new URLSearchParams({client_id: clientId, client_secret: clientSecret, grant_type: 'client_credentials'})});
    const data = await response.json().catch(() => null);
    if (!response.ok || typeof data?.access_token !== 'string') { console.warn(`IGDB sign-in failed (${response.status}). Check IGDB_CLIENT_ID and IGDB_CLIENT_SECRET.`); throw Error('unavailable'); }
    token = {value: data.access_token, until: Date.now() + Math.max(60, Number(data.expires_in) - 300 || 0) * 1000};
  })().finally(() => { tokenJob = null; });
  // IGDB allows four requests a second for the whole site, so requests wait their turn.
  const turn = () => { const mine = line; line = line.then(() => new Promise(resolve => setTimeout(resolve, GAP_MS))); return mine; };
  const ask = async (body, path = 'games') => {
    if (!enabled || waiting >= MAX_WAITING) throw Error('unavailable');
    waiting++;
    try {
      for (let attempt = 0; attempt < 2; attempt++) {
        if (!token || token.until <= Date.now()) await login();
        await turn();
        const response = await fetch('https://api.igdb.com/v4/' + path, {method: 'POST', redirect: 'error', signal: AbortSignal.timeout(8000), headers: {'Client-ID': clientId, Authorization: 'Bearer ' + token.value, Accept: 'application/json'}, body});
        if (response.status === 401 && !attempt) { token = null; continue; }
        const rows = await response.json();
        if (!response.ok || !Array.isArray(rows)) throw Error('unavailable');
        return rows;
      }
    } finally { waiting--; }
  };
  const remember = game => { games.delete(game.id); games.set(game.id, game); trim(games, MAX_GAMES); };
  const once = (key, job) => { if (!running.has(key)) running.set(key, job().finally(() => running.delete(key))); return running.get(key); };
  const search = query => {
    const key = plain(query), kept = searches.get(key);
    if (kept && kept.until > Date.now()) return Promise.resolve(kept.games);
    return once('search:' + key, async () => {
      const rows = await ask(`search "${key}"; ${FIELDS} limit 50;`);
      const rank = game => { const name = plain(game.name); return name === key ? 0 : name.startsWith(key) ? 1 : 2; };
      const found = rows.filter(row => !row.version_parent && !EXTRAS.has(row.game_type)).map(cleanGame).filter(Boolean).sort((a, b) => rank(a) - rank(b) || Boolean(b.cover) - Boolean(a.cover)).slice(0, 20);
      found.forEach(remember);
      searches.delete(key); searches.set(key, {games: found, until: Date.now() + SEARCH_MS}); trim(searches, MAX_SEARCHES);
      return found;
    });
  };
  let popular = null;
  const popularGames = () => popular?.until > Date.now() ? Promise.resolve(popular.games) : once('popular', async () => {
    const ids = [...new Set((await ask(`fields game_id; where popularity_type = ${PLAYING}; sort value desc; limit 60;`, 'popularity_primitives')).map(row => row.game_id))].filter(id => Number.isSafeInteger(id) && id > 0);
    const rows = ids.length ? await ask(`${FIELDS} where id = (${ids.join(',')}); limit ${ids.length};`) : [];
    const list = ids.map(id => rows.find(row => row.id === id)).filter(Boolean).map(cleanGame).filter(game => game?.cover).slice(0, 40);
    list.forEach(remember);
    popular = {games: list, until: Date.now() + SEARCH_MS};
    return list;
  });
  // Games the person played lately, matched by exact name so a wrong game is never suggested.
  const playedGames = async id => {
    const found = await Promise.all(recentNames(id).slice(0, 5).map(async name => {
      const key = plain(name.replace(/[™®©]/g, ''));
      return key.length < 2 ? null : (await search(key).catch(() => [])).find(game => plain(game.name) === key);
    }));
    return found.filter(Boolean);
  };
  // Names and covers always come from IGDB, never from the browser. `known` is what the person already saved.
  const resolve = async (ids, known = new Map()) => {
    const missing = ids.filter(id => !games.has(id) && !known.has(id));
    if (missing.length) (await ask(`${FIELDS} where id = (${missing.join(',')}); limit ${missing.length};`)).map(cleanGame).filter(Boolean).forEach(remember);
    return ids.map(id => games.get(id) || known.get(id)).filter(Boolean).map(({id, name, cover}) => ({id, name, cover}));
  };
  app.get('/api/games/search', requireUser, async (req, res) => {
    const query = String(req.query.q || '').slice(0, 80);
    if (!enabled) return res.status(503).json({error: "Game search isn't set up on this server."});
    if (plain(query).length < 2) return res.json({games: []});
    try { res.set('Cache-Control', 'private, max-age=3600').json({games: await search(query)}); }
    catch { res.status(502).set('Cache-Control', 'no-store').json({error: 'Game search is not available right now. Try again in a moment.'}); }
  });
  app.get('/api/games/suggested', requireUser, async (req, res) => {
    if (!enabled) return res.status(503).json({error: "Game search isn't set up on this server."});
    const [played, list] = await Promise.all([playedGames(req.user.id), popularGames().catch(() => [])]);
    res.set('Cache-Control', 'no-store').json({games: [...new Map([...played, ...list].map(game => [game.id, game])).values()].slice(0, 40)});
  });
  app.get('/api/game-covers/:file', requireUser, async (req, res) => {
    const id = /^([a-z0-9]{2,24})\.jpg$/.exec(req.params.file)?.[1];
    if (!id) return res.status(404).end();
    try {
      const bytes = covers.get(id) || await once('cover:' + id, async () => {
        const response = await fetch(`https://images.igdb.com/igdb/image/upload/t_cover_big/${id}.jpg`, {redirect: 'error', signal: AbortSignal.timeout(8000)});
        if (!response.ok || !/^image\/jpeg\b/.test(response.headers.get('content-type') || '') || Number(response.headers.get('content-length')) > MAX_COVER_BYTES) throw Error('unavailable');
        const body = Buffer.from(await response.arrayBuffer());
        if (!body.length || body.length > MAX_COVER_BYTES) throw Error('unavailable');
        covers.set(id, body); trim(covers, MAX_COVERS);
        return body;
      });
      res.set({'Content-Type': 'image/jpeg', 'Cache-Control': 'private, max-age=2592000, immutable', 'X-Content-Type-Options': 'nosniff'}).send(bytes);
    } catch { res.status(404).set('Cache-Control', 'no-store').end(); }
  });
  return {enabled, resolve};
}
