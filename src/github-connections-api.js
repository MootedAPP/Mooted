import { createCipheriv, createDecipheriv, createHash, hkdfSync, randomBytes } from 'node:crypto';

const route = '/api/connections/github';
const lifetime = 10 * 60 * 1000;
const limit = 2;
// Public numbers shown under the account on a profile. They are kept and only asked for again after a while.
const statsLifetime = 6 * 60 * 60 * 1000;
const statsRetry = 10 * 60 * 1000;
const statsWait = 2500;
const validLogin = value => typeof value === 'string' && /^[a-z\d][a-z\d-]{0,38}$/i.test(value);
const wholeNumber = value => Number.isSafeInteger(value) && value >= 0;
function publicStats(identity) {
  const since = new Date(identity?.created_at ?? NaN);
  if (Number.isNaN(since.getTime()) || !wholeNumber(identity.public_repos) || !wholeNumber(identity.followers)) return null;
  return { since: since.toISOString(), repos: identity.public_repos, followers: identity.followers };
}
// Contributions and private repository counts need the account's own permission. This scope only reads the profile;
// it cannot see code or the names of private repositories.
const statsScope = 'read:user';
const calendarQuery = 'query{viewer{databaseId contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount contributionLevel}}}}}}';
const levels = ['NONE', 'FIRST_QUARTILE', 'SECOND_QUARTILE', 'THIRD_QUARTILE', 'FOURTH_QUARTILE'];
const digest = value => createHash('sha256').update(value).digest('base64url');

export function registerGitHubConnections({ app, db, requireUser, sessionKey, siteOrigin }) {
  const clientId = process.env.GITHUB_CONNECTION_CLIENT_ID?.trim();
  const clientSecret = process.env.GITHUB_CONNECTION_CLIENT_SECRET?.trim();
  const redirectUri = new URL(route + '/callback', siteOrigin).href;
  const enabled = Boolean(clientId && clientSecret && redirectUri);
  // Tokens are encrypted with a key made from the app's secret, so a copy of the database alone cannot use them.
  const tokenKey = enabled ? Buffer.from(hkdfSync('sha256', clientSecret, '', 'mooted-github-token-v1', 32)) : null;
  const seal = token => {
    const iv = randomBytes(12), cipher = createCipheriv('aes-256-gcm', tokenKey, iv);
    const body = Buffer.concat([cipher.update(token, 'utf8'), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64url');
  };
  const unseal = value => {
    try {
      const raw = Buffer.from(value, 'base64url'), decipher = createDecipheriv('aes-256-gcm', tokenKey, raw.subarray(0, 12));
      decipher.setAuthTag(raw.subarray(12, 28));
      return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString('utf8');
    } catch { return ''; }
  };
  const basic = () => 'Basic ' + Buffer.from(clientId + ':' + clientSecret).toString('base64');

  db.transaction(() => {
    const legacy = db.pragma('table_info(github_connections)').some(column => column.name === 'user_id' && column.pk);
    if (legacy) db.exec('ALTER TABLE github_connections RENAME TO github_connections_legacy');
    db.exec(`CREATE TABLE IF NOT EXISTS github_connections (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      github_id TEXT PRIMARY KEY NOT NULL,
      login TEXT NOT NULL,
      visible INTEGER NOT NULL DEFAULT 1
    );`);
    if (legacy) db.exec('INSERT INTO github_connections SELECT * FROM github_connections_legacy; DROP TABLE github_connections_legacy;');
    db.exec('CREATE INDEX IF NOT EXISTS github_connections_user ON github_connections(user_id)');
  }).immediate();
  const columns = new Set(db.pragma('table_info(github_connections)').map(column => column.name));
  if (!columns.has('stats_json')) db.exec('ALTER TABLE github_connections ADD COLUMN stats_json TEXT');
  if (!columns.has('stats_at')) db.exec('ALTER TABLE github_connections ADD COLUMN stats_at INTEGER NOT NULL DEFAULT 0');
  if (!columns.has('token_sealed')) db.exec('ALTER TABLE github_connections ADD COLUMN token_sealed TEXT');
  if (!columns.has('detail_json')) db.exec('ALTER TABLE github_connections ADD COLUMN detail_json TEXT');
  if (!columns.has('detail_at')) db.exec('ALTER TABLE github_connections ADD COLUMN detail_at INTEGER NOT NULL DEFAULT 0');
  db.exec(`
    CREATE TABLE IF NOT EXISTS github_connection_attempts (
      session_key TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      state_hash TEXT NOT NULL,
      verifier TEXT NOT NULL,
      expires INTEGER NOT NULL
    );
  `);
  if (!db.pragma('table_info(github_connection_attempts)').some(column => column.name === 'detailed')) db.exec('ALTER TABLE github_connection_attempts ADD COLUMN detailed INTEGER NOT NULL DEFAULT 0');
  const lookup = db.prepare('SELECT github_id AS id, login, visible, stats_json AS stats, stats_at AS statsAt, token_sealed AS token, detail_json AS detail, detail_at AS detailAt FROM github_connections WHERE user_id=? ORDER BY rowid');
  const profile = (userId, own = false) => lookup.all(userId).filter(row => own || row.visible)
    .map(({id, login, visible, stats}) => ({ ...(own ? {id} : {}), login, visible: Boolean(visible), stats: stats ? JSON.parse(stats) : null }));
  const storeStats = db.prepare('UPDATE github_connections SET login=?, stats_json=?, stats_at=? WHERE github_id=?');
  const pending = new Map(), retryAt = new Map();
  const storeDetail = db.prepare('UPDATE github_connections SET detail_json=?, detail_at=? WHERE github_id=? AND token_sealed=?');
  const dropToken = db.prepare('UPDATE github_connections SET token_sealed=NULL, detail_json=NULL, detail_at=0 WHERE github_id=? AND token_sealed=?');
  const readDetail = async (id, token) => {
    const ask = (url, options = {}) => fetch(url, {
      redirect: 'error', signal: AbortSignal.timeout(10000), ...options,
      headers: { Accept: 'application/vnd.github+json', 'Content-Type': 'application/json', 'User-Agent': 'Mooted', Authorization: 'Bearer ' + token },
    });
    const [userResponse, calendarResponse] = await Promise.all([
      ask('https://api.github.com/user'),
      ask('https://api.github.com/graphql', { method: 'POST', body: JSON.stringify({ query: calendarQuery }) }),
    ]);
    if (userResponse.status === 401 || calendarResponse.status === 401) return null;
    const user = await userResponse.json(), viewer = (await calendarResponse.json())?.data?.viewer;
    const calendar = viewer?.contributionsCollection?.contributionCalendar;
    if (!userResponse.ok || !calendarResponse.ok || String(user.id) !== id || String(viewer?.databaseId) !== id || !wholeNumber(calendar?.totalContributions)) throw Error('unavailable');
    const days = calendar.weeks.flatMap(week => week.contributionDays).slice(-378);
    if (!days.length || !days.every(day => /^\d{4}-\d{2}-\d{2}$/.test(day.date) && wholeNumber(day.contributionCount))) throw Error('unavailable');
    return {
      privateRepos: wholeNumber(user.owned_private_repos) ? user.owned_private_repos : null,
      contributions: calendar.totalContributions, start: days[0].date,
      counts: days.map(day => day.contributionCount), levels: days.map(day => Math.max(0, levels.indexOf(day.contributionLevel))).join(''),
    };
  };
  const loadDetail = (id, sealed) => {
    const key = 'detail:' + id;
    if (pending.has(key)) return pending.get(key);
    if ((retryAt.get(key) || 0) > Date.now()) return Promise.resolve();
    const job = (async () => {
      try {
        const token = unseal(sealed), detail = token ? await readDetail(id, token) : null;
        // Access was taken back on GitHub, or the app's secret changed: ask the person again.
        if (!detail) dropToken.run(id, sealed);
        else storeDetail.run(JSON.stringify(detail), Date.now(), id, sealed);
        retryAt.delete(key);
      } catch { retryAt.set(key, Date.now() + statsRetry); }
      finally { pending.delete(key); }
    })();
    pending.set(key, job);
    return job;
  };
  const revoke = sealed => {
    const token = sealed && enabled ? unseal(sealed) : '';
    if (token) fetch('https://api.github.com/applications/' + encodeURIComponent(clientId) + '/token', {
      method: 'DELETE', redirect: 'error', signal: AbortSignal.timeout(10000),
      headers: { Accept: 'application/vnd.github+json', 'Content-Type': 'application/json', 'User-Agent': 'Mooted', Authorization: basic() },
      body: JSON.stringify({ access_token: token }),
    }).catch(() => {});
  };
  // Read by the account's permanent GitHub ID, so a renamed account keeps working. Never throws.
  const loadStats = id => {
    if (pending.has(id)) return pending.get(id);
    if ((retryAt.get(id) || 0) > Date.now()) return Promise.resolve();
    const job = (async () => {
      try {
        const response = await fetch('https://api.github.com/user/' + encodeURIComponent(id), {
          redirect: 'error', signal: AbortSignal.timeout(10000),
          headers: {
            Accept: 'application/vnd.github+json', 'User-Agent': 'Mooted',
            Authorization: 'Basic ' + Buffer.from(clientId + ':' + clientSecret).toString('base64'),
          },
        });
        const identity = await response.json();
        const stats = publicStats(identity);
        if (!response.ok || String(identity.id) !== id || !validLogin(identity.login) || !stats) throw Error('unavailable');
        storeStats.run(identity.login, JSON.stringify(stats), Date.now(), id);
        retryAt.delete(id);
      } catch {
        retryAt.set(id, Date.now() + statsRetry);
      } finally {
        pending.delete(id);
      }
    })();
    pending.set(id, job);
    return job;
  };
  // Old numbers refresh in the background; only an account that has none yet is waited for, and briefly.
  profile.refresh = async userId => {
    if (!enabled) return;
    const missing = [];
    for (const row of lookup.all(userId)) {
      if (!row.visible) continue;
      if (row.token && Date.now() - row.detailAt >= statsLifetime) { const job = loadDetail(row.id, row.token); if (!row.detail) missing.push(job); }
      if (row.stats && Date.now() - row.statsAt < statsLifetime) continue;
      const job = loadStats(row.id);
      if (!row.stats) missing.push(job);
    }
    if (!missing.length) return;
    let timer;
    await Promise.race([Promise.all(missing), new Promise(resolve => { timer = setTimeout(resolve, statsWait); })]);
    clearTimeout(timer);
  };
  // What a GitHub widget may show. Private counts only appear when its owner chose to show them.
  profile.widget = (userId, { githubId, showPrivate, showContributions }) => {
    const row = lookup.all(userId).find(item => item.id === githubId);
    if (!row?.visible) return null;
    const stats = row.stats ? JSON.parse(row.stats) : null, detail = row.detail ? JSON.parse(row.detail) : null;
    return {
      login: row.login, repos: stats?.repos ?? null, followers: stats?.followers ?? null,
      ...(showPrivate && detail?.privateRepos != null ? { privateRepos: detail.privateRepos } : {}),
      ...(showContributions && detail ? { contributions: detail.contributions, start: detail.start, counts: detail.counts, levels: detail.levels } : {}),
    };
  };
  profile.accounts = userId => ({ enabled, accounts: lookup.all(userId).map(row => ({ id: row.id, login: row.login, visible: Boolean(row.visible), detailed: Boolean(row.token) })) });
  const payload = userId => ({ enabled, limit, connections: profile(userId, true) });
  const count = db.prepare('SELECT count(*) AS count FROM github_connections WHERE user_id=?');
  const activeAttempt = db.prepare(`SELECT verifier, detailed FROM github_connection_attempts
    WHERE session_key=? AND user_id=? AND state_hash=? AND expires>?`);
  const finishAttempt = db.prepare('DELETE FROM github_connection_attempts WHERE session_key=? AND state_hash=?');
  const save = db.transaction((userId, key, stateHash, identity, token) => {
    const now = Date.now();
    if (!activeAttempt.get(key, userId, stateHash, now) ||
        !db.prepare('SELECT 1 FROM sessions WHERE token_hash=? AND user_id=? AND expires_at>?')
          .get(key, userId, new Date(now).toISOString())) return 'expired';
    const id = String(identity.id);
    const existing = db.prepare('SELECT user_id FROM github_connections WHERE github_id=?').get(id);
    if (existing && existing.user_id !== userId) return 'in-use';
    if (!existing && count.get(userId).count >= limit) return 'limit';
    db.prepare(`INSERT INTO github_connections(user_id, github_id, login) VALUES (?, ?, ?)
      ON CONFLICT(github_id) DO UPDATE SET login=excluded.login`).run(userId, id, identity.login);
    const stats = publicStats(identity);
    if (stats) storeStats.run(identity.login, JSON.stringify(stats), now, id);
    if (!token) return 'linked';
    db.prepare('UPDATE github_connections SET token_sealed=?, detail_json=NULL, detail_at=0 WHERE github_id=?').run(seal(token), id);
    retryAt.delete('detail:' + id);
    return 'stats';
  });

  app.use(route, (req, res, next) => {
    res.set({ 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' });
    next();
  });
  app.get(route, requireUser, (req, res) => {
    res.json(payload(req.user.id));
  });
  app.post(route + '/start', requireUser, (req, res) => {
    if (!enabled) return res.status(503).json({ error: 'GitHub connections are unavailable.' });
    const detailed = req.body?.stats === true;
    if (!detailed && count.get(req.user.id).count >= limit) return res.status(409).json({ error: 'You can connect up to two GitHub accounts.' });
    const state = randomBytes(32).toString('base64url');
    const verifier = randomBytes(32).toString('base64url');
    const now = Date.now();
    db.prepare('DELETE FROM github_connection_attempts WHERE expires<=?').run(now);
    db.prepare('INSERT OR REPLACE INTO github_connection_attempts(session_key,user_id,state_hash,verifier,expires,detailed) VALUES (?, ?, ?, ?, ?, ?)')
      .run(sessionKey(req), req.user.id, digest(state), verifier, now + lifetime, Number(detailed));

    const url = new URL('https://github.com/login/oauth/authorize');
    url.search = new URLSearchParams({
      client_id: clientId, redirect_uri: redirectUri, state, scope: detailed ? statsScope : '', prompt: 'select_account',
      code_challenge: digest(verifier), code_challenge_method: 'S256',
    });
    res.json({ url: url.href });
  });
  app.get(route + '/callback', requireUser, async (req, res) => {
    const finish = result => res.redirect(303, '/channels/@me?githubConnection=' + result);
    const { state, code, error } = req.query;
    if (!enabled || typeof state !== 'string' || !/^[\w-]{43}$/.test(state)) return finish('expired');
    const key = sessionKey(req);
    const stateHash = digest(state);
    const attempt = activeAttempt.get(key, req.user.id, stateHash, Date.now());
    if (!attempt?.verifier) return finish('expired');
    const claimed = db.prepare("UPDATE github_connection_attempts SET verifier='' WHERE session_key=? AND state_hash=? AND verifier=?")
      .run(key, stateHash, attempt.verifier);
    if (!claimed.changes) return finish('expired');

    try {
      if (error === 'access_denied') return finish('cancelled');
      if (typeof code !== 'string' || !code || code.length > 512) return finish('failed');
      const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10000),
        headers: { Accept: 'application/json' },
        body: new URLSearchParams({
          client_id: clientId, client_secret: clientSecret, redirect_uri: redirectUri,
          code, code_verifier: attempt.verifier,
        }),
      });
      const token = await tokenResponse.json();
      if (!tokenResponse.ok || typeof token.access_token !== 'string' || !token.access_token ||
          // GitHub also returns a permission that was given earlier, even when it was not asked for this time.
          !(token.scope === statsScope || token.scope === '' && !attempt.detailed)) return finish('failed');

      const identityResponse = await fetch('https://api.github.com/user', {
        redirect: 'error', signal: AbortSignal.timeout(10000),
        headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token.access_token },
      });
      const identity = await identityResponse.json();
      if (!identityResponse.ok || !Number.isSafeInteger(identity.id) || identity.id <= 0 ||
          !validLogin(identity.login)) return finish('failed');
      return finish(save.immediate(req.user.id, key, stateHash, identity, attempt.detailed ? token.access_token : null));
    } catch {
      return finish('failed');
    } finally {
      finishAttempt.run(key, stateHash);
    }
  });
  app.patch(route + '/:id', requireUser, (req, res) => {
    if (typeof req.body?.visible !== 'boolean') return res.status(400).json({ error: 'Choose whether to show the connection.' });
    const result = db.prepare('UPDATE github_connections SET visible=? WHERE user_id=? AND github_id=?')
      .run(Number(req.body.visible), req.user.id, req.params.id);
    if (!result.changes) return res.status(404).json({ error: 'GitHub is not connected.' });
    res.json(payload(req.user.id));
  });
  const sealedToken = db.prepare('SELECT token_sealed AS token FROM github_connections WHERE user_id=? AND github_id=?');
  app.delete(route + '/:id/stats', requireUser, (req, res) => {
    const token = sealedToken.get(req.user.id, req.params.id)?.token;
    if (token) { dropToken.run(req.params.id, token); revoke(token); }
    res.json(payload(req.user.id));
  });
  app.delete(route + '/:id', requireUser, (req, res) => {
    revoke(sealedToken.get(req.user.id, req.params.id)?.token);
    db.prepare('DELETE FROM github_connections WHERE user_id=? AND github_id=?').run(req.user.id, req.params.id);
    res.json(payload(req.user.id));
  });
  return profile;
}
