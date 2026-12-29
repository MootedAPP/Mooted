// Recently played games: what the desktop app reported over the last 30 days, shown on a profile's Activity tab.
// Filled by src/rich-presence-api.js. Follows the profile's own limits (who can see its details), is never written while
// someone is invisible, and the "showRecentGames" setting turns it off and clears it.
const DAYS = 30, MAX_GAMES = 20;
const DAY = 864e5;
const day = time => Math.floor(time / DAY);

export function installRecentGames({db, now = Date.now}) {
  db.exec(`CREATE TABLE IF NOT EXISTS recent_games (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    last_played INTEGER NOT NULL,
    streak INTEGER NOT NULL DEFAULT 1,
    icon_hash TEXT,
    steam_app_id TEXT,
    PRIMARY KEY(user_id,name)
  ) WITHOUT ROWID;
  CREATE INDEX IF NOT EXISTS recent_games_icon_idx ON recent_games(icon_hash);
  CREATE INDEX IF NOT EXISTS recent_games_steam_idx ON recent_games(steam_app_id);
  CREATE TABLE IF NOT EXISTS recent_game_icons (hash TEXT PRIMARY KEY, png BLOB NOT NULL) WITHOUT ROWID;`);
  const person = db.prepare('SELECT status,settings_json FROM users WHERE id=?');
  const known = db.prepare('SELECT last_played,streak FROM recent_games WHERE user_id=? AND name=?');
  const save = db.prepare(`INSERT INTO recent_games(user_id,name,last_played,streak,icon_hash,steam_app_id) VALUES(?,?,?,?,?,?)
    ON CONFLICT(user_id,name) DO UPDATE SET last_played=excluded.last_played,streak=excluded.streak,
      icon_hash=COALESCE(excluded.icon_hash,icon_hash),steam_app_id=COALESCE(excluded.steam_app_id,steam_app_id)`);
  const saveIcon = db.prepare('INSERT OR IGNORE INTO recent_game_icons(hash,png) VALUES(?,?)');
  const trim = db.prepare('DELETE FROM recent_games WHERE user_id=? AND name NOT IN (SELECT name FROM recent_games WHERE user_id=? ORDER BY last_played DESC,name LIMIT ?)');
  const enabled = row => { try { return JSON.parse(row?.settings_json || '{}').showRecentGames !== false; } catch { return false; } };

  // Called while a game is running (about every 2 minutes) and when it closes.
  const played = db.transaction((userId, {name, iconHash = null, icon = null, steamAppId = null}) => {
    const row = person.get(userId);
    if (!row || row.status === 'invisible' || !enabled(row)) return false;
    const time = now(), before = known.get(userId, name);
    const gap = before ? day(time) - day(before.last_played) : null;
    const streak = gap === 0 ? before.streak : gap === 1 ? before.streak + 1 : 1;
    if (iconHash && icon) saveIcon.run(iconHash, icon);
    save.run(userId, name, time, streak, iconHash, steamAppId);
    if (!before) trim.run(userId, userId, MAX_GAMES);
    return true;
  });

  const list = userId => {
    if (!enabled(person.get(userId))) return [];
    const time = now();
    return db.prepare('SELECT * FROM recent_games WHERE user_id=? AND last_played>? ORDER BY last_played DESC,name').all(userId, time - DAYS * DAY).map(row => ({
      name: row.name,
      lastPlayed: row.last_played,
      // A streak counts until the end of the day after the last one played.
      streak: day(time) - day(row.last_played) <= 1 && row.streak > 1 ? row.streak : 0,
      iconHash: row.icon_hash,
      steamAppId: row.steam_app_id,
    }));
  };
  const tidy = () => {
    db.prepare('DELETE FROM recent_games WHERE last_played<=?').run(now() - DAYS * DAY);
    db.prepare('DELETE FROM recent_game_icons WHERE hash NOT IN (SELECT icon_hash FROM recent_games WHERE icon_hash IS NOT NULL)').run();
  };
  tidy();
  return {
    played, list, tidy,
    enabled: userId => enabled(person.get(userId)),
    remove: (userId, name) => db.prepare('DELETE FROM recent_games WHERE user_id=? AND name=?').run(userId, name).changes > 0,
    forget: userId => { db.prepare('DELETE FROM recent_games WHERE user_id=?').run(userId); tidy(); },
    icon: hash => db.prepare('SELECT png FROM recent_game_icons WHERE hash=?').get(hash)?.png || null,
    hasSteam: id => Boolean(db.prepare('SELECT 1 FROM recent_games WHERE steam_app_id=? LIMIT 1').get(id)),
  };
}
