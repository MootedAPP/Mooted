// The warning after a week offline, losing verification a week later, and starting again when the bot comes back.
import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import {installBotInactivity} from '../src/bot-inactivity.js';

const day=864e5,start=Date.parse('2026-06-01T12:00:00Z'),stamp=time=>new Date(time).toISOString().slice(0,19).replace('T',' ');
const db=new Database(':memory:');
db.exec(`CREATE TABLE users(id INTEGER PRIMARY KEY,bot_verified INTEGER DEFAULT 0,deleted_at TEXT);
 CREATE TABLE developer_applications(id TEXT PRIMARY KEY,name TEXT,owner_id INTEGER,deleted_at TEXT);
 CREATE TABLE developer_bots(application_id TEXT PRIMARY KEY,user_id INTEGER,last_seen INTEGER NOT NULL DEFAULT 0);
 CREATE TABLE bot_verification_applications(application_id TEXT PRIMARY KEY,status TEXT,review_note TEXT,reviewer_id INTEGER,reviewed_at TEXT);
 INSERT INTO users(id) VALUES(1);`);
const bot=(id,seen,{verified=1,reviewed=start-90*day}={})=>{db.prepare('INSERT INTO users(id,bot_verified) VALUES(?,?)').run(id,verified);db.prepare('INSERT INTO developer_applications VALUES(?,?,1,NULL)').run('app'+id,'Bot *'+id);db.prepare('INSERT INTO developer_bots(application_id,user_id,last_seen) VALUES(?,?,?)').run('app'+id,id,seen);db.prepare("INSERT INTO bot_verification_applications VALUES(?,'approved','',1,?)").run('app'+id,stamp(reviewed))};
bot(10,start-day);bot(11,start-60*day);bot(12,start-60*day,{verified:0});bot(13,0);bot(14,start-60*day,{reviewed:start-day});bot(15,start,{verified:2});
let time=start,sent=[],updated=[];
const {check}=installBotInactivity({db,clock:()=>time,send:(to,text)=>sent.push([to,text]),notify:id=>updated.push(id)});
const at=days=>{time=start+days*day;sent=[];updated=[];check();return sent.map(([,text])=>/\*\*Bot (\d+)/.exec(text)[1]).join()},verified=id=>db.prepare('SELECT bot_verified AS v FROM users WHERE id=?').get(id).v;
assert.equal(at(0),'11','long offline: warned first, never removed straight away');assert.match(sent[0][1],/offline for a week/);assert.match(sent[0][1],/8 June/);assert.equal(sent[0][0],1);assert.equal(verified(11),1);
assert.equal(at(1),'','warned once');
db.prepare('UPDATE developer_bots SET last_seen=? WHERE user_id=10').run(start+5*day);
assert.equal(at(6.5),'14','a new verification gets its own full week');
assert.equal(at(7),'11,13','one loses verification; a bot with no token counts from when that was noticed');assert.equal(verified(11),0);assert.deepEqual(updated,[11,1]);assert.match(sent.find(([,text])=>/11/.test(text))[1],/lost its verification/);
assert.equal(db.prepare("SELECT status FROM bot_verification_applications WHERE application_id='app11'").get().status,'revoked');
db.prepare('UPDATE developer_bots SET last_seen=? WHERE user_id=13').run(start+8*day);
assert.equal(at(12),'10','ten days after it was last seen on day 5');
assert.equal(at(14.5),'14');assert.equal(verified(14),0);assert.equal(verified(13),1,'it came back in time');
assert.equal(at(15),'13','and gets a new warning only after another week away');
assert.equal(at(19),'10');assert.equal(at(40),'13');assert.equal(at(80),'');assert.equal(verified(12),0);assert.equal(verified(15),2,'the Mooted account is left alone');
console.log('Bot inactivity passed');
