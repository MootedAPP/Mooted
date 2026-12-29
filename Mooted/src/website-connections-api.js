import { randomBytes } from 'node:crypto';
import { Resolver } from 'node:dns/promises';
import { domainToASCII } from 'node:url';

const route = '/api/connections/website';
const hour = 60 * 60 * 1000;
const cooldown = 30 * 1000;
const verificationLifetime = 90 * 24 * hour;
const limit = 4;

function normaliseDomain(value) {
  if (typeof value !== 'string' || value.length > 300 || /^[0-9.]+$/.test(value.trim())) return null;
  const input = value.trim();
  if (/[\s:/\\?#@%]/u.test(input)) return null;
  const domain = domainToASCII(input.replace(/\.$/, '')).toLowerCase();
  const labels = domain.split('.');
  const suffix = labels.at(-1);
  if (domain.length > 243 || labels.length < 2 ||
      !/^(?:[a-z]{2,63}|xn--[a-z0-9-]+)$/.test(suffix) ||
      ['localhost', 'local', 'internal', 'invalid', 'test', 'example', 'onion', 'alt', 'lan', 'home', 'arpa'].includes(suffix) ||
      labels.some(label => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label))) return null;
  return domain;
}

export function registerWebsiteConnections({ app, db, requireUser, sessionKey, resolveTxt }) {
  const resolver = new Resolver({ timeout: 2500, tries: 1 });
  const readTxt = resolveTxt || (name => resolver.resolveTxt(name));
  db.transaction(() => {
    const legacy = db.pragma('table_info(website_connections)').some(column => column.name === 'user_id' && column.pk === 1) &&
      !db.pragma('table_info(website_connections)').some(column => column.name === 'domain' && column.pk);
    if (legacy) db.exec('ALTER TABLE website_connections RENAME TO website_connections_legacy');
    db.exec(`CREATE TABLE IF NOT EXISTS website_connections (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      domain TEXT NOT NULL,
      expires INTEGER NOT NULL,
      visible INTEGER NOT NULL DEFAULT 1,
      PRIMARY KEY (user_id, domain)
    );`);
    if (legacy) db.exec('INSERT INTO website_connections SELECT * FROM website_connections_legacy; DROP TABLE website_connections_legacy;');
  }).immediate();
  db.exec(`
    CREATE TABLE IF NOT EXISTS website_connection_attempts (
      user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      domain TEXT NOT NULL,
      token TEXT NOT NULL,
      expires INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS website_connection_limits (
      user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      next_verify INTEGER NOT NULL
    );
  `);
  const lookup = db.prepare('SELECT domain, expires, visible FROM website_connections WHERE user_id=? ORDER BY rowid');
  const linked = db.prepare('SELECT 1 FROM website_connections WHERE user_id=? AND domain=?');
  const count = db.prepare('SELECT count(*) AS count FROM website_connections WHERE user_id=?');
  const atLimit = (userId, domain) => count.get(userId).count >= limit && !linked.get(userId, domain);
  const pending = db.prepare('SELECT domain, token, expires FROM website_connection_attempts WHERE user_id=? AND expires>?');
  const removePending = db.prepare('DELETE FROM website_connection_attempts WHERE user_id=?');
  const profile = (userId, own = false) => lookup.all(userId)
    .filter(row => own || (row.visible && row.expires > Date.now()))
    .map(row => ({ ...row, visible: Boolean(row.visible) }));
  const payload = userId => {
    const attempt = pending.get(userId, Date.now());
    return {
      limit, connections: profile(userId, true),
      challenge: attempt ? {
        domain: attempt.domain, host: '_mooted.' + attempt.domain,
        value: attempt.token, expires: attempt.expires,
      } : null,
    };
  };
  const claim = db.prepare(`INSERT INTO website_connection_limits VALUES (?, ?)
    ON CONFLICT(user_id) DO UPDATE SET next_verify=excluded.next_verify WHERE next_verify<=?`);
  const save = db.transaction((userId, attempt, key) => {
    const now = Date.now();
    if (pending.get(userId, now)?.token !== attempt.token ||
        !db.prepare('SELECT 1 FROM sessions WHERE token_hash=? AND user_id=? AND expires_at>?')
          .get(key, userId, new Date(now).toISOString())) return 'changed';
    if (atLimit(userId, attempt.domain)) return 'limit';
    db.prepare(`INSERT INTO website_connections(user_id, domain, expires) VALUES (?, ?, ?)
      ON CONFLICT(user_id, domain) DO UPDATE SET expires=excluded.expires`)
      .run(userId, attempt.domain, now + verificationLifetime);
    removePending.run(userId);
    return 'saved';
  });

  app.get(route, requireUser, (req, res) => res.json(payload(req.user.id)));
  app.post(route + '/start', requireUser, (req, res) => {
    const domain = normaliseDomain(req.body?.domain);
    if (!domain) return res.status(400).json({ error: 'Enter a domain like example.com, without a path or port.' });
    if (atLimit(req.user.id, domain)) return res.status(409).json({ error: 'You can connect up to four websites.' });
    const now = Date.now();
    if (pending.get(req.user.id, now)?.domain !== domain) {
      db.prepare('INSERT OR REPLACE INTO website_connection_attempts VALUES (?, ?, ?, ?)')
        .run(req.user.id, domain, 'mooted-verification=' + randomBytes(32).toString('hex'), now + 24 * hour);
    }
    res.json(payload(req.user.id));
  });
  app.post(route + '/verify', requireUser, async (req, res) => {
    const now = Date.now();
    const attempt = pending.get(req.user.id, now);
    if (!attempt) return res.status(400).json({ error: 'Start a new verification to get a TXT record.' });
    if (!claim.run(req.user.id, now + cooldown, now).changes) {
      return res.status(429).json({ error: 'Wait 30 seconds between DNS checks.' });
    }
    let matches;
    try {
      const records = await readTxt('_mooted.' + attempt.domain + '.');
      matches = records.some(record => record.join('') === attempt.token);
    } catch (error) {
      if (!['ENOTFOUND', 'ENODATA'].includes(error?.code)) {
        return res.status(503).json({ error: 'The DNS check failed. Try again in 30 seconds.' });
      }
    }
    if (!matches) return res.status(422).json({ error: 'The TXT record was not found. Check the host and value, then give DNS time to update.' });
    const result = save.immediate(req.user.id, attempt, sessionKey(req));
    if (result !== 'saved') return res.status(409).json({
      error: result === 'limit' ? 'You can connect up to four websites.' : 'This verification changed. Start again.',
    });
    res.json(payload(req.user.id));
  });
  app.patch(route + '/:domain', requireUser, (req, res) => {
    if (typeof req.body?.visible !== 'boolean') return res.status(400).json({ error: 'Choose whether to show the website.' });
    const updated = db.prepare('UPDATE website_connections SET visible=? WHERE user_id=? AND domain=? AND expires>?')
      .run(Number(req.body.visible), req.user.id, req.params.domain, Date.now());
    if (!updated.changes) return res.status(404).json({ error: 'No website is connected.' });
    res.json(payload(req.user.id));
  });
  app.delete(route + '/:domain', requireUser, (req, res) => {
    db.transaction((userId, domain) => {
      db.prepare('DELETE FROM website_connection_attempts WHERE user_id=? AND domain=?').run(userId, domain);
      db.prepare('DELETE FROM website_connections WHERE user_id=? AND domain=?').run(userId, domain);
    }).immediate(req.user.id, req.params.domain);
    res.json(payload(req.user.id));
  });
  return profile;
}
