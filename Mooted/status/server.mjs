import { WebSocket } from 'ws';

const services = [
  { id: 'web', name: 'Website', description: 'Public pages and the web client' },
  { id: 'api', name: 'API & database', description: 'Application API and database connectivity' },
  { id: 'gateway', name: 'Realtime gateway', description: 'WebSocket connection handshake' },
];
const stages = ['investigating', 'identified', 'monitoring', 'resolved', 'scheduled', 'maintenance'];
const impacts = ['degraded', 'outage', 'maintenance'];
const interval = 60_000;
const outageThreshold = 5 * 60_000;
const maxCheckGap = interval * 2.5;

async function checkHttp(url, verify) {
  const response = await fetch(url, { signal: AbortSignal.timeout(5000), redirect: 'error' });
  return response.ok && await verify(response);
}

function checkGateway(url) {
  return new Promise(resolve => {
    const socket = new WebSocket(url, { handshakeTimeout: 4000 });
    const timeout = setTimeout(() => { socket.terminate(); resolve(false); }, 5000);
    socket.on('error', () => { clearTimeout(timeout); resolve(false); });
    socket.once('close', (code, reason) => {
      clearTimeout(timeout);
      resolve(code === 1008 && reason.toString() === 'Authentication required');
    });
  });
}

export function registerStatus({ app, db, requireUser, requireStaff, host, port, production }) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS status_checks (
      service TEXT NOT NULL, checked_at INTEGER NOT NULL, ok INTEGER NOT NULL,
      PRIMARY KEY (service, checked_at)
    );
    CREATE INDEX IF NOT EXISTS status_checks_time ON status_checks(checked_at);
    CREATE TABLE IF NOT EXISTS status_incidents (
      id INTEGER PRIMARY KEY, title TEXT NOT NULL, impact TEXT NOT NULL, service TEXT NOT NULL,
      stage TEXT NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS status_updates (
      id INTEGER PRIMARY KEY, incident_id INTEGER NOT NULL REFERENCES status_incidents(id) ON DELETE CASCADE,
      stage TEXT NOT NULL, message TEXT NOT NULL, created_at INTEGER NOT NULL
    );
  `);

  const writeCheck = db.prepare('INSERT OR IGNORE INTO status_checks VALUES (?, ?, ?)');
  const prune = db.prepare('DELETE FROM status_checks WHERE checked_at < ?');
  let historyCache;
  const saveChecks = db.transaction((time, checks) => {
    for (const [id, ok] of checks) writeCheck.run(id, time, Number(ok));
    prune.run(time - 90 * 86400_000);
  });
  const localHost = host === '0.0.0.0' ? '127.0.0.1' : host.includes(':') ? '[::1]' : host;
  const local = 'http://' + localHost + ':' + port;
  const web = process.env.MOOTED_STATUS_WEB_ORIGIN || (production ? local : 'http://localhost:5173');
  let timer;
  const sample = async () => {
    try {
      const checks = [
        ['web', () => checkHttp(new URL('/', web), async response => (await response.text()).includes('id="root"'))],
        ['api', () => checkHttp(local + '/api/health', async response => (await response.json()).ok === true)],
        ['gateway', () => checkGateway(local.replace(/^http/, 'ws') + '/ws?probe=status')],
      ];
      const results = await Promise.all(checks.map(async ([id, probe]) => [id, await Promise.resolve().then(probe).catch(() => false)]));
      saveChecks(Date.now(), results);
      historyCache = undefined;
    } catch (error) {
      console.error('Status sampling failed:', error.message);
    }
  };

  const latestCheck = db.prepare('SELECT checked_at FROM status_checks WHERE service=? ORDER BY checked_at DESC LIMIT 1');
  // A successful check or a gap in monitoring ends a failure streak.
  const dailyChecks = db.prepare(`
    WITH ordered AS (
      SELECT checked_at, ok, LAG(checked_at) OVER timeline AS previous_at,
             LAG(ok) OVER timeline AS previous_ok
      FROM status_checks WHERE service=?
      WINDOW timeline AS (ORDER BY checked_at)
    ), streaks AS (
      SELECT checked_at, ok, SUM(CASE WHEN ok=1 OR previous_ok IS NOT 0
                                      OR checked_at - previous_at > ? THEN 1 ELSE 0 END)
                               OVER (ORDER BY checked_at) AS streak
      FROM ordered
    ), classified AS (
      SELECT checked_at, ok=0 AND
             MAX(checked_at) OVER run - MIN(checked_at) OVER run >= ? AS down
      FROM streaks WINDOW run AS (PARTITION BY streak, ok)
    )
    SELECT strftime('%Y-%m-%d', checked_at / 1000, 'unixepoch') AS day,
           COUNT(*) AS samples, SUM(1 - down) AS passed,
           MAX(CASE WHEN down THEN checked_at END) AS lastOutage
    FROM classified WHERE checked_at>=? GROUP BY day ORDER BY day
  `);
  function readHistory(today) {
    if (historyCache?.today === today) return historyCache.components;
    const components = services.map(service => {
      const latest = latestCheck.get(service.id);
      const days = dailyChecks.all(service.id, maxCheckGap, outageThreshold, today - 89 * 86400_000);
      const down = latest && days.at(-1)?.lastOutage === latest.checked_at;
      const history = days.map(({ day, samples, passed }) => ({ day, samples, passed }));
      return { ...service, down, checkedAt: latest?.checked_at ?? null, history };
    });
    historyCache = { today, components };
    return components;
  }

  const listIncidents = db.prepare("SELECT * FROM status_incidents ORDER BY (stage <> 'resolved') DESC, updated_at DESC LIMIT 40");
  const listUpdates = db.prepare('SELECT stage, message, created_at FROM status_updates WHERE incident_id=? ORDER BY id DESC');
  const incidentById = db.prepare('SELECT * FROM status_incidents WHERE id=?');
  const insertIncident = db.prepare('INSERT INTO status_incidents (title,impact,service,stage,created_at,updated_at) VALUES (?,?,?,?,?,?)');
  const insertUpdate = db.prepare('INSERT INTO status_updates (incident_id,stage,message,created_at) VALUES (?,?,?,?)');
  const updateIncident = db.prepare('UPDATE status_incidents SET stage=?,updated_at=? WHERE id=?');

  app.get('/api/status', (_req, res) => {
    res.set('Cache-Control', 'no-store');
    const now = Date.now();
    const incidents = listIncidents.all().map(incident => ({ ...incident, updates: listUpdates.all(incident.id) }));
    const today = now - now % 86400_000;
    const components = readHistory(today).map(({ down, ...component }) => ({
      ...component,
      status: component.checkedAt === null || now - component.checkedAt > maxCheckGap
        ? 'unknown'
        : down ? 'outage' : 'operational',
    }));
    res.json({ components, incidents, generatedAt: now });
  });

  // Outside production these routes are registered before the platform audit middleware in server.js, so they
  // write their own platform_audit_log rows in the same format.
  const audited = (req, res, next) => {
    res.once('finish', () => {
      try {
        const details = { target: req.params?.id || null };
        for (const key of ['title', 'impact', 'service', 'stage']) if (typeof req.body?.[key] === 'string') details[key] = req.body[key].slice(0, 500);
        db.prepare('INSERT INTO platform_audit_log(actor_id,method,route,status,details) VALUES(?,?,?,?,?)').run(req.user?.id ?? null, req.method, req.route?.path || '/api/unmatched', res.statusCode, JSON.stringify(details));
      } catch (error) { console.error('Status audit failed:', error.message); }
    });
    next();
  };

  app.post('/api/staff/status/incidents', audited, requireUser, requireStaff, (req, res) => {
    const { title, impact, service, stage, message } = req.body || {};
    if (typeof title !== 'string' || !title.trim() || title.length > 120 ||
        typeof message !== 'string' || !message.trim() || message.length > 2000 ||
        !impacts.includes(impact) || !stages.includes(stage) || stage === 'resolved' ||
        (service !== 'all' && !services.some(item => item.id === service))) {
      return res.status(400).json({ error: 'Enter a title, affected service, impact, stage and update.' });
    }
    const id = db.transaction(() => {
      const now = Date.now();
      const { lastInsertRowid } = insertIncident.run(title.trim(), impact, service, stage, now, now);
      insertUpdate.run(lastInsertRowid, stage, message.trim(), now);
      return Number(lastInsertRowid);
    })();
    res.status(201).json({ id });
  });

  app.post('/api/staff/status/incidents/:id/updates', audited, requireUser, requireStaff, (req, res) => {
    const id = Number(req.params.id);
    const { stage, message } = req.body || {};
    if (!Number.isSafeInteger(id) || !incidentById.get(id)) return res.status(404).json({ error: 'Incident not found.' });
    if (!stages.includes(stage) || typeof message !== 'string' || !message.trim() || message.length > 2000) {
      return res.status(400).json({ error: 'Choose a stage and enter an update.' });
    }
    db.transaction(() => {
      const now = Date.now();
      updateIncident.run(stage, now, id);
      insertUpdate.run(id, stage, message.trim(), now);
    })();
    res.status(201).json({ id });
  });

  return server => {
    const start = () => {
      void sample();
      timer = setInterval(sample, interval);
      timer.unref();
    };
    if (server.listening) start();
    else server.once('listening', start);
    server.once('close', () => { server.removeListener('listening', start); clearInterval(timer); });
  };
}
