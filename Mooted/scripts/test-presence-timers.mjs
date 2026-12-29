import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import {installPresenceTimers,setPresenceTimer,expirePresenceTimers} from '../src/presence-timers.js';
const db=new Database(':memory:');db.exec("CREATE TABLE users(id INTEGER PRIMARY KEY,status TEXT);INSERT INTO users VALUES(1,'idle'),(2,'dnd'),(3,'invisible')");installPresenceTimers(db);
setPresenceTimer(db,1,'idle',900,1000);assert.deepEqual(expirePresenceTimers(db,900999),[]);assert.deepEqual(expirePresenceTimers(db,901000),[1]);assert.equal(db.prepare('SELECT status FROM users WHERE id=1').get().status,'online');
setPresenceTimer(db,2,'dnd',3600,0);setPresenceTimer(db,2,'dnd',null);assert.deepEqual(expirePresenceTimers(db,99999999),[]);
setPresenceTimer(db,3,'invisible',900,0);installPresenceTimers(db);assert.equal(db.prepare('SELECT COUNT(*) AS count FROM presence_timers').get().count,1);setPresenceTimer(db,3,'invisible',86400,1000);assert.deepEqual(expirePresenceTimers(db,900000),[]);assert.deepEqual(expirePresenceTimers(db,86401000),[3]);
assert.throws(()=>setPresenceTimer(db,1,'idle',123));assert.throws(()=>setPresenceTimer(db,1,'online',900));db.close();console.log('Status expiry, replacement, Forever and persisted timer checks passed.');
