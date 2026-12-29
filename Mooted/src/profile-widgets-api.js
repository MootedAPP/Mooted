// Widgets on a profile's Board: a favourite game, lists of games, GitHub stats, a countdown, recent games, and ones people write themselves.
import crypto from 'node:crypto';

export const WIDGET_LIMIT = 8; // one of each kind, and one of each game list
const TYPES = ['favourite', 'gamelist', 'github', 'games', 'countdown', 'custom'];
export const GAMES_LIMIT = 20;
const LISTS = ['like', 'rotation', 'want'], LEVELS = ['casual', 'regular', 'competitive', 'completionist'], FEELINGS = ['love', 'like', 'mixed'];
const category = widget => widget.type + ':' + (widget.list || '');
// Two lists with the same name become one, keeping every game.
const mergeLists = widgets => {
  const lists = new Map();
  return widgets.filter(widget => {
    if (widget.type !== 'gamelist') return true;
    const first = lists.get(widget.list);
    if (!first) { lists.set(widget.list, widget); return true; }
    first.games = [...first.games, ...widget.games.filter(game => !first.games.some(item => item.id === game.id))].slice(0, GAMES_LIMIT);
    return false;
  });
};
const line = (value, max) => String(value ?? '').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]+/g, ' ').trim().slice(0, max);
const fail = message => { throw Object.assign(Error(message), {status: 400}); };
const webLink = value => {
  let url;
  try { url = new URL(String(value || '').trim()); } catch { fail('Links must start with https://'); }
  if (url.protocol !== 'https:' || url.username || url.password || url.href.length > 500) fail('Links must start with https://');
  return url.href;
};

// Keeps only what each kind of widget uses, so nothing else can be stored or shown.
export function cleanWidget(input) {
  if (!input || typeof input !== 'object' || !TYPES.includes(input.type)) fail('Choose a widget.');
  const base = {id: /^[\w-]{8,40}$/.test(input.id || '') ? input.id : crypto.randomUUID(), type: input.type};
  if (input.type === 'github') {
    if (!/^\d{1,20}$/.test(String(input.githubId || ''))) fail('Choose a GitHub account.');
    return {...base, githubId: String(input.githubId), showPrivate: input.showPrivate === true, showContributions: input.showContributions !== false};
  }
  if (input.type === 'games') return base;
  if (input.type === 'favourite' || input.type === 'gamelist') {
    // Only the ids are taken from the browser; names and covers are filled in from IGDB when saving.
    const ids = [...new Set((Array.isArray(input.games) ? input.games : []).map(game => Number(game?.id)))];
    if (!ids.length || !ids.every(id => Number.isSafeInteger(id) && id > 0 && id < 1e10)) fail(input.type === 'favourite' ? 'Choose a game.' : 'Choose at least one game.');
    if (ids.length > (input.type === 'favourite' ? 1 : GAMES_LIMIT)) fail(`You can add up to ${GAMES_LIMIT} games to a list.`);
    const games = ids.map(id => ({id}));
    if (input.type === 'gamelist') return {...base, list: LISTS.includes(input.list) ? input.list : 'like', games};
    return {...base, games, note: line(input.note, 80), level: LEVELS.includes(input.level) ? input.level : '', feeling: FEELINGS.includes(input.feeling) ? input.feeling : ''};
  }
  const title = line(input.title, 40);
  if (!title && input.type !== 'custom') fail('Give the widget a title.');
  if (input.type === 'countdown') {
    const date = String(input.date || ''), day = new Date(date + 'T00:00:00Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== date) fail('Choose a date.');
    return {...base, title, date};
  }
  const text = String(input.text ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, 300);
  const rows = (Array.isArray(input.rows) ? input.rows : []).slice(0, 6).map(row => ({label: line(row?.label, 24), value: line(row?.value, 40)})).filter(row => row.label && row.value);
  const links = (Array.isArray(input.links) ? input.links : []).slice(0, 3).filter(link => link && (link.label || link.url)).map(link => { const url = webLink(link.url); return {label: line(link.label, 30) || new URL(url).hostname, url}; });
  // "new" stands for the picture sent along with the request; anything else must be the picture already saved.
  const image = /^(?:new|\/community-uploads\/[\w.-]+)$/.test(input.image || '') ? input.image : '';
  if (!text && !rows.length && !links.length && !image) fail('Add some text, a picture, a stat or a link.');
  return {...base, title, text, rows, links, ...(image ? {image} : {})};
}

export function registerProfileWidgets({app, db, requireUser, mayView, github, games, upload, compress, discard, purge}) {
  db.exec(`CREATE TABLE IF NOT EXISTS profile_widgets(user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, widgets_json TEXT NOT NULL, image_url TEXT NOT NULL DEFAULT '')`);
  // The custom widget's picture has its own column, so the file goes when the picture, widget or account does.
  if (!db.prepare('PRAGMA table_info(profile_widgets)').all().some(column => column.name === 'image_url')) db.exec("ALTER TABLE profile_widgets ADD COLUMN image_url TEXT NOT NULL DEFAULT ''");
  const find = db.prepare('SELECT widgets_json FROM profile_widgets WHERE user_id=?');
  const save = db.prepare('INSERT INTO profile_widgets(user_id,widgets_json,image_url) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET widgets_json=excluded.widgets_json,image_url=excluded.image_url');
  const picture = db.prepare('SELECT image_url FROM profile_widgets WHERE user_id=?').pluck();
  const stored = id => { try { return mergeLists(JSON.parse(find.get(id)?.widgets_json || '[]')); } catch { return []; } };
  const payload = async (id, own) => {
    const widgets = stored(id);
    if (widgets.some(widget => widget.type === 'github')) await github.refresh(id);
    const list = widgets.map(widget => {
      if (widget.type !== 'github') return widget;
      const data = github.widget(id, widget);
      // A disconnected or hidden account shows nothing to others; its owner sees why.
      if (!data && !own) return null;
      return own ? {...widget, data} : {id: widget.id, type: widget.type, data};
    }).filter(Boolean);
    return {widgets: list, ...(own ? {limit: WIDGET_LIMIT, github: github.accounts(id), games: games.enabled} : {})};
  };
  app.get('/api/users/:id/widgets', requireUser, async (req, res) => {
    const id = Number(req.params.id), own = id === req.user.id;
    if (!Number.isSafeInteger(id) || id <= 0) return res.status(400).json({error: 'Invalid user.'});
    res.set('Cache-Control', 'no-store');
    if (!own && !mayView(req.user.id, id)) return res.json({widgets: []});
    res.json(await payload(id, own));
  });
  // A picture arrives in the same request as the widgets, so one that is never saved is never kept.
  app.put('/api/me/widgets', requireUser, (req, res, next) => upload.single('image')(req, res, error => {
    if (error) return res.status(error.code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({error: 'Choose an image up to 8 MB.'});
    if (req.file) res.once('close', () => { if (!req.kept) discard(req.file); });
    if (typeof req.body?.widgets === 'string') { try { req.body.widgets = JSON.parse(req.body.widgets); } catch { req.body.widgets = null; } }
    next();
  }), async (req, res) => {
    if (!Array.isArray(req.body?.widgets)) return res.status(400).json({error: 'Choose a widget.'});
    if (req.body.widgets.length > WIDGET_LIMIT) return res.status(400).json({error: `You can have up to ${WIDGET_LIMIT} widgets.`});
    let widgets;
    try { widgets = req.body.widgets.map(cleanWidget); } catch (error) { if (!error.status) throw error; return res.status(400).json({error: error.message}); }
    if (new Set(widgets.map(widget => widget.id)).size !== widgets.length) return res.status(400).json({error: 'A widget was sent twice.'});
    // Doubles saved before this rule can still be moved or deleted, but no new ones can be made.
    const saved = new Map(stored(req.user.id).map(widget => [widget.id, category(widget)]));
    if (widgets.some((widget, index) => saved.get(widget.id) !== category(widget) && widgets.some((other, place) => place !== index && category(other) === category(widget)))) return res.status(400).json({error: 'You already have one of those. Edit that one instead.'});
    const mine = new Set(github.accounts(req.user.id).accounts.map(account => account.id)), before = new Set(stored(req.user.id).map(widget => widget.id));
    // An old widget may point at an account that has since been disconnected; a new one may not.
    if (widgets.some(widget => widget.type === 'github' && !mine.has(widget.githubId) && !before.has(widget.id))) return res.status(400).json({error: 'Connect that GitHub account first.'});
    const known = new Map(stored(req.user.id).flatMap(widget => widget.games || []).map(game => [game.id, game]));
    try {
      for (const widget of widgets) if (widget.games) {
        const wanted = widget.games.length;
        widget.games = await games.resolve(widget.games.map(game => game.id), known);
        if (widget.games.length !== wanted) return res.status(400).json({error: 'One of those games could not be found.'});
      }
    } catch { return res.status(502).json({error: 'Game search is not available right now. Try again in a moment.'}); }
    const withImage = widgets.filter(widget => widget.image);
    if (withImage.length > 1) return res.status(400).json({error: 'You can have one picture.'});
    const widget = withImage[0];
    if (widget?.image === 'new') {
      if (!req.file) return res.status(400).json({error: 'Choose a JPG, PNG, WebP or GIF image.'});
      try { widget.image = `/community-uploads/${(await compress(req.file)).filename}`; } catch { return res.status(400).json({error: 'That picture could not be read. Try another one.'}); }
      req.kept = true;
    } else if (widget && widget.image !== picture.get(req.user.id)) return res.status(409).json({error: 'That picture is no longer there. Choose it again.'});
    save.run(req.user.id, JSON.stringify(widgets), widget?.image || '');
    purge();
    res.set('Cache-Control', 'no-store').json(await payload(req.user.id, true));
  });
}
