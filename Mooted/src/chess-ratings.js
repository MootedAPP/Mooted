// Mooted Chess ratings: stores them, updates both players when a rated game ends, and ranks people.
import { ratedChessResult } from './activities/games.js';
import { newRating, PROVISIONAL_GAMES, RATING_CATEGORIES, START_RATING } from './activities/chess-options.js';

export function createChessRatings(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS chess_ratings(
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category TEXT NOT NULL,
    rating INTEGER NOT NULL,
    best INTEGER NOT NULL,
    wins INTEGER NOT NULL DEFAULT 0,
    draws INTEGER NOT NULL DEFAULT 0,
    losses INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL,
    PRIMARY KEY(user_id,category)
  ) WITHOUT ROWID`);
  const read = db.prepare('SELECT * FROM chess_ratings WHERE user_id=? AND category=?');
  const write = db.prepare(`INSERT INTO chess_ratings(user_id,category,rating,best,wins,draws,losses,updated_at) VALUES(@user_id,@category,@rating,@best,@wins,@draws,@losses,@updated_at)
    ON CONFLICT(user_id,category) DO UPDATE SET rating=excluded.rating,best=excluded.best,wins=excluded.wins,draws=excluded.draws,losses=excluded.losses,updated_at=excluded.updated_at`);
  const played = row => row ? row.wins + row.draws + row.losses : 0;
  const get = (userId, category) => {
    const row = typeof userId === 'number' ? read.get(userId, category) : null;
    return { rating: row?.rating ?? START_RATING, provisional: played(row) < PROVISIONAL_GAMES };
  };

  /** Call after anything that may have ended a game. Records it once and notes the change on the game itself. */
  const settle = db.transaction(state => {
    const result = ratedChessResult(state);
    if (!result) return false;
    const { category, score } = result, change = {};
    const before = { white: read.get(result.white, category), black: read.get(result.black, category) };
    for (const [side, rival, points] of [['white', 'black', score], ['black', 'white', 1 - score]]) {
      const row = before[side], rating = row?.rating ?? START_RATING;
      const next = newRating(rating, played(row), before[rival]?.rating ?? START_RATING, points);
      write.run({
        user_id: result[side], category, rating: next, best: Math.max(row?.best ?? START_RATING, next),
        wins: (row?.wins || 0) + (points === 1), draws: (row?.draws || 0) + (points === 0.5), losses: (row?.losses || 0) + (points === 0),
        updated_at: new Date().toISOString(),
      });
      change[side] = { before: rating, after: next };
    }
    state.ratingChange = change;
    return true;
  });

  /** Adds the seated players' ratings to what the board receives. */
  const decorate = (activity, view) => {
    if (activity.game !== 'chess' || !view.category || view.bot) return view;
    const rating = seat => seat ? get(seat.id, view.category) : null;
    return { ...view, ratings: { white: rating(view.seats.white), black: rating(view.seats.black) } };
  };

  const mine = userId => {
    const rows = new Map(db.prepare('SELECT * FROM chess_ratings WHERE user_id=?').all(userId).map(row => [row.category, row]));
    return RATING_CATEGORIES.map(({ id }) => {
      const row = rows.get(id);
      return { category: id, rating: row?.rating ?? null, best: row?.best ?? null, wins: row?.wins || 0, draws: row?.draws || 0, losses: row?.losses || 0, provisional: played(row) < PROVISIONAL_GAMES };
    });
  };

  // `people` is SQL giving the ids to rank, for example the members of one server.
  const rank = (category, people, params, limit = 100) => db.prepare(`SELECT u.id,u.display_name AS displayName,u.avatar_url AS avatarUrl,r.rating,r.wins,r.draws,r.losses
    FROM chess_ratings r JOIN users u ON u.id=r.user_id
    WHERE r.category=? AND u.deleted_at IS NULL AND r.user_id IN (${people})
    ORDER BY r.rating DESC,(r.wins+r.draws+r.losses) DESC,u.id LIMIT ?`).all(category, ...params, limit)
    .map((row, index) => ({ ...row, place: index + 1, provisional: played(row) < PROVISIONAL_GAMES }));

  return { get, settle, decorate, mine, rank };
}
