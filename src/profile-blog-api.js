// The Blog tab on a profile: short posts, with likes. Seen by whoever may see the profile's details.
export const POST_LENGTH = 500;
const PAGE = 20, HOURLY = 30;
const clean = value => String(value ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\n{3,}/g, '\n\n').trim();

export function registerProfileBlog({app, db, requireUser, requireStaff, isStaff, mayView, denyRestricted}) {
  db.exec(`CREATE TABLE IF NOT EXISTS profile_posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      edited_at TEXT
    );
    CREATE INDEX IF NOT EXISTS profile_posts_user ON profile_posts(user_id,id);
    CREATE TABLE IF NOT EXISTS profile_post_likes (
      post_id INTEGER NOT NULL REFERENCES profile_posts(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      PRIMARY KEY(post_id,user_id)
    ) WITHOUT ROWID;
    CREATE INDEX IF NOT EXISTS profile_post_likes_user ON profile_post_likes(user_id);`);
  const fields = `p.id,p.content,p.created_at AS createdAt,p.edited_at AS editedAt,(SELECT COUNT(*) FROM profile_post_likes l WHERE l.post_id=p.id) AS likes,EXISTS(SELECT 1 FROM profile_post_likes l WHERE l.post_id=p.id AND l.user_id=?) AS liked`;
  const list = db.prepare(`SELECT ${fields} FROM profile_posts p WHERE p.user_id=? AND p.id<? ORDER BY p.id DESC LIMIT ?`);
  const one = db.prepare(`SELECT ${fields},p.user_id AS userId FROM profile_posts p WHERE p.id=?`);
  const shape = ({userId, ...post}) => ({...post, liked: Boolean(post.liked)});
  const visible = (req, res) => {
    const post = one.get(req.user.id, Number(req.params.id) || 0);
    if (post && (post.userId === req.user.id || mayView(req.user.id, post.userId))) return post;
    res.status(404).json({error: 'That post is no longer there.'});
    return null;
  };
  const mine = (req, res) => {
    const post = one.get(req.user.id, Number(req.params.id) || 0);
    if (post?.userId === req.user.id) return post;
    res.status(404).json({error: 'That post is no longer there.'});
    return null;
  };
  const content = (req, res) => {
    const text = clean(req.body?.content);
    if (text && text.length <= POST_LENGTH) return text;
    res.status(400).json({error: text ? `Posts can be up to ${POST_LENGTH} characters.` : 'Write something first.'});
    return null;
  };
  app.get('/api/users/:id/posts', requireUser, (req, res) => {
    const id = Number(req.params.id), before = Number(req.query.before) || Number.MAX_SAFE_INTEGER;
    if (!Number.isSafeInteger(id) || id <= 0) return res.status(400).json({error: 'Invalid user.'});
    res.set('Cache-Control', 'no-store');
    if (id !== req.user.id && !mayView(req.user.id, id)) return res.json({posts: [], more: false});
    const rows = list.all(req.user.id, id, before, PAGE + 1);
    res.json({posts: rows.slice(0, PAGE).map(shape), more: rows.length > PAGE, ...(id !== req.user.id && isStaff(req.user) ? {staff: true} : {})});
  });
  app.post('/api/me/posts', requireUser, (req, res) => {
    if (denyRestricted(req, res, 'messaging')) return;
    const text = content(req, res); if (text === null) return;
    if (db.prepare("SELECT COUNT(*) AS n FROM profile_posts WHERE user_id=? AND created_at>=datetime('now','-1 hour')").get(req.user.id).n >= HOURLY) return res.status(429).json({error: 'You have posted a lot in the last hour. Try again later.'});
    const id = Number(db.prepare('INSERT INTO profile_posts(user_id,content) VALUES(?,?)').run(req.user.id, text).lastInsertRowid);
    res.status(201).json({post: shape(one.get(req.user.id, id))});
  });
  app.patch('/api/me/posts/:id', requireUser, (req, res) => {
    if (denyRestricted(req, res, 'messaging')) return;
    const post = mine(req, res); if (!post) return;
    const text = content(req, res); if (text === null) return;
    if (text !== post.content) db.prepare('UPDATE profile_posts SET content=?,edited_at=CURRENT_TIMESTAMP WHERE id=?').run(text, post.id);
    res.json({post: shape(one.get(req.user.id, post.id))});
  });
  app.delete('/api/me/posts/:id', requireUser, (req, res) => {
    const post = mine(req, res); if (!post) return;
    db.prepare('DELETE FROM profile_posts WHERE id=?').run(post.id);
    res.status(204).end();
  });
  // Under /api/staff so the removal is written to the staff log.
  app.delete('/api/staff/posts/:id', requireUser, requireStaff, (req, res) => {
    if (!db.prepare('DELETE FROM profile_posts WHERE id=?').run(Number(req.params.id) || 0).changes) return res.status(404).json({error: 'That post is no longer there.'});
    res.status(204).end();
  });
  app.put('/api/posts/:id/like', requireUser, (req, res) => {
    const post = visible(req, res); if (!post) return;
    db.prepare('INSERT OR IGNORE INTO profile_post_likes(post_id,user_id) VALUES(?,?)').run(post.id, req.user.id);
    res.json({post: shape(one.get(req.user.id, post.id))});
  });
  app.delete('/api/posts/:id/like', requireUser, (req, res) => {
    const post = visible(req, res); if (!post) return;
    db.prepare('DELETE FROM profile_post_likes WHERE post_id=? AND user_id=?').run(post.id, req.user.id);
    res.json({post: shape(one.get(req.user.id, post.id))});
  });
  // What a report keeps about a post, so staff can still read it after it is deleted.
  return {reportable: (viewerId, id) => { const post = one.get(viewerId, id); return post && post.userId !== viewerId && mayView(viewerId, post.userId) ? {userId: post.userId, content: post.content} : null; }};
}
