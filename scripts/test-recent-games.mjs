// Recent games on profiles: what gets saved, who can see it, and turning it off.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import Database from 'better-sqlite3';
import {installRecentGames} from '../src/recent-games.js';

{ // Streaks, the 30-day limit and the size limit, with a clock we control.
  const db=new Database(':memory:');db.exec("CREATE TABLE users(id INTEGER PRIMARY KEY,status TEXT,settings_json TEXT);INSERT INTO users VALUES(1,'online','{}')");
  let time=Date.UTC(2026,0,10,12);const DAY=864e5,recent=installRecentGames({db,now:()=>time}),names=()=>recent.list(1).map(game=>game.name);
  recent.played(1,{name:'A'});recent.played(1,{name:'A'});assert.equal(recent.list(1)[0].streak,0);
  time+=DAY;recent.played(1,{name:'A'});time+=DAY;recent.played(1,{name:'A'});assert.equal(recent.list(1)[0].streak,3,'three days in a row');
  time+=DAY;assert.equal(recent.list(1)[0].streak,3,'still alive the day after');time+=DAY;assert.equal(recent.list(1)[0].streak,0,'then it ends');
  recent.played(1,{name:'A'});assert.equal(recent.list(1)[0].streak,0,'and starts again');
  time+=1000;recent.played(1,{name:'B',iconHash:'h',icon:Buffer.from('x')});assert.deepEqual(names(),['B','A']);assert.ok(recent.icon('h'));
  recent.played(1,{name:'B'});assert.equal(recent.list(1)[0].iconHash,'h','a report without a picture keeps the old one');
  time+=31*DAY;assert.deepEqual(names(),[]);recent.tidy();assert.equal(recent.icon('h'),null,'old games and pictures are deleted');
  for(let i=0;i<30;i++){time+=1000;recent.played(1,{name:'G'+i})}assert.equal(db.prepare('SELECT COUNT(*) n FROM recent_games').get().n,20);assert.equal(names()[0],'G29');
}

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'mooted-games-'));
const port=await new Promise(resolve=>{const probe=net.createServer().listen(0,'127.0.0.1',()=>{const {port}=probe.address();probe.close(()=>resolve(port))})}),origin=`http://127.0.0.1:${port}`,sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let log='',server,db;
const start=async()=>{server=spawn(process.execPath,['server.js'],{cwd:root,env:{...process.env,PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:dataDir,NODE_ENV:'',KLIPY_API_KEY:'',RESEND_API_KEY:''},stdio:['ignore','pipe','pipe'],windowsHide:true});for(const stream of [server.stdout,server.stderr])stream.on('data',chunk=>log+=chunk);for(let i=0;i<150;i++){try{if((await fetch(origin+'/api/health')).ok)return}catch{}await sleep(200)}throw Error(log)};
const stop=async()=>{const gone=new Promise(resolve=>server.once('exit',resolve));server.kill();await Promise.race([gone,sleep(5000)])};
const person=async name=>{let cookie='';const req=async(method,url,body)=>{const response=await fetch(origin+url,{method,headers:{Origin:origin,...(cookie?{Cookie:cookie}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body&&JSON.stringify(body)});const set=response.headers.getSetCookie().find(value=>value.startsWith('mooted_session='));if(set)cookie=set.split(';')[0];return {status:response.status,body:await response.json().catch(()=>null)}};const made=await req('POST','/api/register',{email:name+'@example.test',username:name,displayName:name,password:crypto.randomUUID(),birthday:'1990-01-01'});assert.equal(made.status,201,JSON.stringify(made.body)+log);return {id:made.body.user.id,req}};
try{
  await start();
  const me=await person('Player'),friend=await person('Friend'),peer=await person('Peer'),stranger=await person('Stranger');
  db=new Database(path.join(dataDir,'mooted.db'));db.pragma('busy_timeout=5000');
  db.prepare('INSERT INTO friendships(user_one_id,user_two_id) VALUES(?,?)').run(Math.min(me.id,friend.id),Math.max(me.id,friend.id));
  const dm=Number(db.prepare("INSERT INTO direct_conversations(name,is_group) VALUES('',0)").run().lastInsertRowid);for(const id of [me.id,peer.id])db.prepare("INSERT INTO direct_conversation_members(conversation_id,user_id,request_state) VALUES(?,?,'accepted')").run(dm,id);
  const play=name=>me.req('PUT','/api/me/activity',{name}),seen=async who=>(await who.req('GET',`/api/users/${me.id}/recent-games`)).body.games.map(game=>game.name);
  assert.equal((await play('Fallout 4')).status,200);await sleep(5);await play('Fortnite');
  assert.deepEqual(await seen(me),['Fortnite','Fallout 4']);assert.deepEqual(await seen(friend),['Fortnite','Fallout 4']);
  assert.deepEqual(await seen(stranger),[],'strangers see nothing');assert.deepEqual(await seen(peer),[],'a DM alone does not show the details of a profile');
  assert.deepEqual(Object.keys((await friend.req('GET',`/api/users/${me.id}/recent-games`)).body.games[0]).sort(),['art','icon','lastPlayed','name','streak']);
  db.prepare("UPDATE users SET status='invisible' WHERE id=?").run(me.id);await play('Secret');assert.deepEqual(await seen(me),['Fortnite','Fallout 4'],'nothing is saved while invisible');
  await me.req('DELETE','/api/me/activity');assert.ok(!(await seen(friend)).includes('Secret'));db.prepare("UPDATE users SET status='online' WHERE id=?").run(me.id);
  assert.equal((await me.req('DELETE','/api/me/recent-games',{name:'Fallout 4'})).status,204);assert.deepEqual(await seen(friend),['Fortnite']);assert.equal((await me.req('DELETE','/api/me/recent-games',{})).status,400);
  await stop();await start();assert.deepEqual(await seen(friend),['Fortnite'],'kept after a restart');
  db.prepare('INSERT INTO user_blocks(blocker_id,blocked_id) VALUES(?,?)').run(me.id,friend.id);assert.deepEqual(await seen(friend),[],'blocked people see nothing');db.prepare('DELETE FROM user_blocks').run();
  assert.equal((await me.req('PATCH','/api/settings',{showRecentGames:false})).status,200);assert.equal(db.prepare('SELECT COUNT(*) n FROM recent_games').get().n,0,'turning it off deletes the list');
  await play('Hidden');assert.deepEqual(await seen(friend),[]);assert.equal((await me.req('GET',`/api/users/${me.id}/recent-games`)).body.enabled,false);
  await me.req('PATCH','/api/settings',{showRecentGames:true});assert.deepEqual(await seen(me),[],'nothing played while off comes back');
  console.log('Recent games passed.');
}finally{db?.close();await stop();fs.rmSync(dataDir,{recursive:true,force:true,maxRetries:10,retryDelay:200})}
