export const presenceDurations=[900,3600,28800,86400,259200];
export function installPresenceTimers(db){db.exec('CREATE TABLE IF NOT EXISTS presence_timers(user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,status TEXT NOT NULL,expires_at INTEGER NOT NULL)')}
export function setPresenceTimer(db,userId,status,duration,now=Date.now()){
 if(duration!=null&&(!presenceDurations.includes(duration)||status==='online'))throw Error('Choose a valid status duration.');
 if(duration==null){db.prepare('DELETE FROM presence_timers WHERE user_id=?').run(userId);return}
 db.prepare('INSERT INTO presence_timers(user_id,status,expires_at) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET status=excluded.status,expires_at=excluded.expires_at').run(userId,status,now+duration*1000);
}
export function expirePresenceTimers(db,now=Date.now()){
 return db.transaction(()=>{const changed=[];for(const timer of db.prepare('SELECT * FROM presence_timers WHERE expires_at<=?').all(now)){const result=db.prepare("UPDATE users SET status='online' WHERE id=? AND status=?").run(timer.user_id,timer.status);if(result.changes)changed.push(timer.user_id);db.prepare('DELETE FROM presence_timers WHERE user_id=?').run(timer.user_id)}return changed})();
}
