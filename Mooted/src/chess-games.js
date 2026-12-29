// Finished chess games: each player's history, favourites and reviewed accuracy, plus the leaderboard.
import { ratingCategory, RATING_CATEGORIES } from './activities/chess-options.js';

const ENDED = new Set(['checkmate', 'stalemate', 'draw', 'variant', 'resigned', 'abandoned', 'timeout']);
const PAGE = 15;
const DAY = 86_400_000;

export function createChessGames(db, { now = () => Date.now() } = {}) {
  db.exec(`CREATE TABLE IF NOT EXISTS chess_games(
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    white_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    black_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    bot_side TEXT, bot_level INTEGER,
    variant TEXT NOT NULL, time_control TEXT NOT NULL, category TEXT, rated INTEGER NOT NULL DEFAULT 0,
    winner TEXT, status TEXT NOT NULL,
    white_rating INTEGER, black_rating INTEGER, white_change INTEGER, black_change INTEGER,
    start_fen TEXT NOT NULL, codes_json TEXT NOT NULL, moves_json TEXT NOT NULL, move_count INTEGER NOT NULL,
    ended_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS chess_games_white ON chess_games(white_id,id);
  CREATE INDEX IF NOT EXISTS chess_games_black ON chess_games(black_id,id);
  CREATE INDEX IF NOT EXISTS chess_games_ended ON chess_games(ended_at);
  CREATE TABLE IF NOT EXISTS chess_game_notes(
    game_id INTEGER NOT NULL REFERENCES chess_games(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    favourite INTEGER NOT NULL DEFAULT 0, white_accuracy INTEGER, black_accuracy INTEGER,
    PRIMARY KEY(game_id,user_id)
  ) WITHOUT ROWID`);
  const insert = db.prepare(`INSERT INTO chess_games(white_id,black_id,bot_side,bot_level,variant,time_control,category,rated,winner,status,white_rating,black_rating,white_change,black_change,start_fen,codes_json,moves_json,move_count,ended_at)
    VALUES(@white,@black,@botSide,@botLevel,@variant,@timeControl,@category,@rated,@winner,@status,@whiteRating,@blackRating,@whiteChange,@blackChange,@startFen,@codes,@moves,@moveCount,@endedAt)`);

  /** Call after ratings.settle(). Saves a finished game once; games with fewer than two moves are left out. */
  const record = state => {
    if (state?.game !== 'chess' || state.gameId || !ENDED.has(state.status) || !state.players || state.codes.length < 2) return null;
    const { white, black } = state.players, person = id => typeof id === 'number' ? id : null;
    if (white == null || black == null || (person(white) == null && person(black) == null)) return null;
    const change = state.ratingChange, delta = side => change ? change[side].after - change[side].before : null;
    state.gameId = Number(insert.run({
      white: person(white), black: person(black),
      botSide: person(white) == null ? 'white' : person(black) == null ? 'black' : null, botLevel: state.bot?.level ?? null,
      variant: state.variant, timeControl: state.timeControl, category: ratingCategory(state.variant, state.timeControl), rated: change ? 1 : 0,
      winner: state.winner || null, status: state.status,
      whiteRating: change?.white.after ?? null, blackRating: change?.black.after ?? null, whiteChange: delta('white'), blackChange: delta('black'),
      startFen: state.startFen, codes: JSON.stringify(state.codes), moves: JSON.stringify(state.moves), moveCount: Math.ceil(state.codes.length / 2),
      endedAt: new Date(now()).toISOString(),
    }).lastInsertRowid);
    return state.gameId;
  };

  const SELECT = `SELECT g.*,w.display_name AS whiteName,w.avatar_url AS whiteAvatar,w.deleted_at AS whiteGone,b.display_name AS blackName,b.avatar_url AS blackAvatar,b.deleted_at AS blackGone,
    n.favourite,n.white_accuracy,n.black_accuracy
    FROM chess_games g LEFT JOIN users w ON w.id=g.white_id LEFT JOIN users b ON b.id=g.black_id LEFT JOIN chess_game_notes n ON n.game_id=g.id AND n.user_id=@me
    WHERE (g.white_id=@me OR g.black_id=@me)`;
  const shape = (row, me) => {
    const player = side => {
      const gone = row[side + 'Name'] == null || row[side + 'Gone'];
      return {
        ...(row.bot_side === side ? { bot: true, level: row.bot_level } : { id: row[side + '_id'], displayName: gone ? 'Deleted user' : row[side + 'Name'], avatarUrl: gone ? '' : row[side + 'Avatar'] }),
        rating: row[side + '_rating'], change: row[side + '_change'], accuracy: row[side + '_accuracy'] ?? null,
      };
    };
    const side = row.white_id === me ? 'white' : 'black';
    return { id: row.id, side, variant: row.variant, timeControl: row.time_control, category: row.category, rated: Boolean(row.rated), winner: row.winner, status: row.status, result: !row.winner ? 'draw' : row.winner === side ? 'win' : 'loss', moveCount: row.move_count, endedAt: row.ended_at, favourite: Boolean(row.favourite), white: player('white'), black: player('black') };
  };

  const RESULTS = {
    win: " AND ((g.winner='white' AND g.white_id=@me) OR (g.winner='black' AND g.black_id=@me))",
    loss: " AND g.winner IS NOT NULL AND NOT ((g.winner='white' AND g.white_id=@me) OR (g.winner='black' AND g.black_id=@me))",
    draw: ' AND g.winner IS NULL',
  };
  const list = (me, { before = null, favourites = false, result = null } = {}) => {
    const rows = db.prepare(`${SELECT}${favourites ? ' AND n.favourite=1' : ''}${RESULTS[result] || ''}${before ? ' AND g.id<@before' : ''} ORDER BY g.id DESC LIMIT ${PAGE + 1}`).all({ me, ...(before && { before }) });
    return { games: rows.slice(0, PAGE).map(row => shape(row, me)), more: rows.length > PAGE };
  };
  const tally = me => {
    const row = db.prepare('SELECT COUNT(*) AS n,SUM(winner IS NULL) AS draws,SUM((winner=\'white\' AND white_id=@me) OR (winner=\'black\' AND black_id=@me)) AS wins FROM chess_games WHERE white_id=@me OR black_id=@me').get({ me });
    return { win: row.wins || 0, draw: row.draws || 0, loss: row.n - (row.wins || 0) - (row.draws || 0) };
  };
  const total = me => db.prepare('SELECT COUNT(*) AS n FROM chess_games WHERE white_id=@me OR black_id=@me').get({ me }).n;
  const get = (me, id) => {
    const row = db.prepare(`${SELECT} AND g.id=@id`).get({ me, id });
    return row ? { ...shape(row, me), startFen: row.start_fen, codes: JSON.parse(row.codes_json), moves: JSON.parse(row.moves_json) } : null;
  };
  /** Saves a favourite or the accuracy your own review found. Only you ever see these. */
  const note = (me, id, { favourite, accuracy }) => {
    if (!get(me, id)) return false;
    db.prepare('INSERT OR IGNORE INTO chess_game_notes(game_id,user_id) VALUES(?,?)').run(id, me);
    if (typeof favourite === 'boolean') db.prepare('UPDATE chess_game_notes SET favourite=? WHERE game_id=? AND user_id=?').run(favourite ? 1 : 0, id, me);
    if (accuracy) {
      const value = n => Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : null;
      db.prepare('UPDATE chess_game_notes SET white_accuracy=?,black_accuracy=? WHERE game_id=? AND user_id=?').run(value(accuracy.white), value(accuracy.black), id, me);
    }
    return true;
  };

  /** Rating after each of the last 60 rated games, oldest first, and the change over the last 30 days, for every category played. */
  const progress = me => {
    const since = new Date(now() - 30 * DAY).toISOString(), out = {};
    for (const { id } of RATING_CATEGORIES) {
      const own = `SELECT id,ended_at,CASE WHEN white_id=@me THEN white_rating ELSE black_rating END AS rating,CASE WHEN white_id=@me THEN white_change ELSE black_change END AS change FROM chess_games WHERE (white_id=@me OR black_id=@me) AND rated=1 AND category=@id`;
      const rows = db.prepare(`${own} ORDER BY id DESC LIMIT 60`).all({ me, id }).reverse();
      if (!rows.length) continue;
      out[id] = {
        points: [{ rating: rows[0].rating - rows[0].change, at: null }, ...rows.map(row => ({ rating: row.rating, at: row.ended_at }))],
        change: db.prepare(`SELECT COALESCE(SUM(change),0) AS n FROM (${own} AND ended_at>=@since)`).get({ me, id, since }).n,
      };
    }
    return out;
  };

  const player = db.prepare('SELECT id,display_name AS displayName,avatar_url AS avatarUrl FROM users WHERE id=?');

  return { player: id => player.get(id), record, list, total, tally, get, note, progress };
}

export function mountChessGames({ app, requireUser, games, ratings, activityChannel }) {
  const gameId = req => /^\d{1,15}$/.test(req.params.gameId) ? Number(req.params.gameId) : 0;
  app.get('/api/chess/profile', requireUser, (req, res) => {
    const progress = games.progress(req.user.id);
    res.json({ ratings: ratings.mine(req.user.id).map(row => ({ ...row, points: [], change: 0, ...progress[row.category] })), total: games.total(req.user.id), tally: games.tally(req.user.id), me: games.player(req.user.id), ...games.list(req.user.id) });
  });
  app.get('/api/chess/games', requireUser, (req, res) => {
    const before = /^\d{1,15}$/.test(String(req.query.before || '')) ? Number(req.query.before) : null;
    res.json(games.list(req.user.id, { before, favourites: req.query.show === 'favourites', result: ['win', 'loss', 'draw'].includes(req.query.show) ? req.query.show : null }));
  });
  app.get('/api/chess/games/:gameId', requireUser, (req, res) => {
    const game = games.get(req.user.id, gameId(req));
    if (!game) return res.status(404).json({ error: 'Game not found.' });
    res.json({ game });
  });
  app.patch('/api/chess/games/:gameId', requireUser, (req, res) => {
    const { favourite, accuracy } = req.body || {};
    if (!games.note(req.user.id, gameId(req), { favourite, accuracy: accuracy && typeof accuracy === 'object' ? accuracy : null })) return res.status(404).json({ error: 'Game not found.' });
    res.status(204).end();
  });
  // category=all lists the top five of every rating; scope is server, friends or everyone.
  app.get('/api/channels/:id/chess/leaderboard', requireUser, (req, res) => {
    const channel = activityChannel(req, res);
    if (!channel) return;
    const me = req.user.id, one = RATING_CATEGORIES.find(item => item.id === req.query.category);
    const scope = req.query.scope === 'server' && channel.community_id ? 'server' : req.query.scope === 'friends' ? 'friends' : 'everyone';
    const people = scope === 'server'
      ? ['SELECT user_id FROM community_members WHERE community_id=?', [channel.community_id]]
      : scope === 'friends'
        // In a DM call the people in the conversation are listed too, friends or not.
        ? [`SELECT ? UNION SELECT CASE WHEN user_one_id=? THEN user_two_id ELSE user_one_id END FROM friendships WHERE user_one_id=? OR user_two_id=?
          UNION SELECT user_id FROM direct_conversation_members WHERE conversation_id=?`, [me, me, me, me, Number(/^dm:(\d+)$/.exec(channel.id)?.[1]) || 0]]
        : [`SELECT user_id FROM chess_ratings EXCEPT SELECT user_id FROM user_moderation WHERE status IN ('banned','suspended')
          EXCEPT SELECT blocked_id FROM user_blocks WHERE blocker_id=? EXCEPT SELECT blocker_id FROM user_blocks WHERE blocked_id=?`, [me, me]];
    const boards = (one ? [one] : RATING_CATEGORIES)
      .map(({ id }) => ({ category: id, rows: ratings.rank(id, ...people, one ? 100 : 6) }))
      .map(board => one ? board : { ...board, more: board.rows.length > 5, rows: board.rows.slice(0, 5) });
    res.json({ scope, hasServer: Boolean(channel.community_id), boards });
  });
}
