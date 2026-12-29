export const USERNAME_GRACE_MS=3*24*60*60*1000;
export function installUsernameReservations(db){
 db.exec(`CREATE TABLE IF NOT EXISTS username_reservations (
  username TEXT PRIMARY KEY COLLATE NOCASE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
 );
 CREATE INDEX IF NOT EXISTS username_reservations_expiry ON username_reservations(expires_at);
 CREATE TRIGGER IF NOT EXISTS username_reserved_insert BEFORE INSERT ON users
 WHEN EXISTS(SELECT 1 FROM username_reservations WHERE username=NEW.username AND user_id<>NEW.id AND expires_at>unixepoch('now')*1000)
 BEGIN SELECT RAISE(ABORT,'Username is temporarily reserved'); END;
 CREATE TRIGGER IF NOT EXISTS username_reserved_update BEFORE UPDATE OF username ON users
 WHEN EXISTS(SELECT 1 FROM username_reservations WHERE username=NEW.username AND user_id<>NEW.id AND expires_at>unixepoch('now')*1000)
 BEGIN SELECT RAISE(ABORT,'Username is temporarily reserved'); END;`);
 return {
  reservedForOther(username,userId=0,now=Date.now()){
   return !!db.prepare('SELECT 1 FROM username_reservations WHERE username=? AND user_id<>? AND expires_at>?').get(username,userId,now);
  },
  change:db.transaction((userId,username,email,now=Date.now())=>{
   const previous=db.prepare('SELECT username FROM users WHERE id=?').get(userId);
   if(!previous)throw Error('Account not found');
   db.prepare('DELETE FROM username_reservations WHERE expires_at<=?').run(now);
   if(previous.username.toLowerCase()!==username.toLowerCase()){
    db.prepare('INSERT INTO username_reservations(username,user_id,expires_at) VALUES(?,?,?) ON CONFLICT(username) DO UPDATE SET user_id=excluded.user_id,expires_at=excluded.expires_at').run(previous.username,userId,now+USERNAME_GRACE_MS);
   }
   db.prepare('UPDATE users SET email=?,username=? WHERE id=?').run(email,username,userId);
   db.prepare('DELETE FROM username_reservations WHERE username=? AND user_id=?').run(username,userId);
  })
 };
}
