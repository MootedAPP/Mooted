// Two people who both ask are friends, and nobody gets requests they turned off. Real server, throwaway data folder.
import {nameTag} from './name-tag.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import Database from 'better-sqlite3';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'mooted-friends-'));
const port=await new Promise(resolve=>{const probe=net.createServer().listen(0,'127.0.0.1',()=>{const {port}=probe.address();probe.close(()=>resolve(port))})}),origin=`http://127.0.0.1:${port}`;
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let server,log='';
const start=async()=>{log='';server=spawn(process.execPath,['server.js'],{cwd:root,env:{...process.env,PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:dataDir,NODE_ENV:'',KLIPY_API_KEY:'',RESEND_API_KEY:''},stdio:['ignore','pipe','pipe'],windowsHide:true});for(const stream of [server.stdout,server.stderr])stream.on('data',chunk=>log+=chunk);for(let i=0;i<150;i++){try{if((await fetch(origin+'/api/health')).ok)return}catch{}await sleep(200)}throw new Error('No start: '+log)};
const stop=async()=>{if(!server)return;const gone=new Promise(resolve=>server.once('exit',resolve));server.kill();await Promise.race([gone,sleep(5000)]);server=null};
class Client{
 constructor(name){this.name=name;this.cookie=''}
 async req(method,url,body){const response=await fetch(origin+url,{method,headers:{Origin:origin,...(this.cookie?{Cookie:this.cookie}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body&&JSON.stringify(body)});const set=response.headers.getSetCookie().find(value=>value.startsWith('mooted_session='));if(set)this.cookie=set.split(';')[0];return {status:response.status,body:await response.json().catch(()=>null)}}
 async register(){this.username=this.name+nameTag();const made=await this.req('POST','/api/register',{email:this.username+'@example.test',username:this.username,displayName:this.name,password:crypto.randomUUID(),birthday:'1990-01-01'});assert.equal(made.status,201,JSON.stringify(made.body)+log);this.id=made.body.user.id;return this}
}
const person=name=>new Client(name).register();
let db;
try{
 await start();
 const ask=(from,to)=>from.req('POST','/api/friends/request',{username:to.username}),lists=async who=>{const {friends,incoming,outgoing}=(await who.req('GET','/api/friends')).body;return [friends.length,incoming.length,outgoing.length]};
 const owner=await person('Owner'),ann=await person('Ann'),ben=await person('Ben'),cat=await person('Cat'),dan=await person('Dan'),eve=await person('Eve');
 db=new Database(path.join(dataDir,'mooted.db'));db.pragma('busy_timeout=5000');
 const id=who=>db.prepare('SELECT id FROM users WHERE username=?').get(who.username).id;

 // Both ask: friends at once, with nothing left waiting on either side.
 assert.equal((await ask(ann,ben)).status,201);assert.deepEqual(await lists(ben),[0,1,0]);
 const back=await ask(ben,ann);assert.equal(back.status,201);assert.equal(back.body.accepted,true);
 assert.deepEqual(await lists(ann),[1,0,0]);assert.deepEqual(await lists(ben),[1,0,0]);

 // Turned off: refused, unless they asked first.
 const allow=async(who,friendRequests)=>assert.ok((await who.req('PATCH','/api/settings',{friendRequests})).status<300);
 await allow(cat,'nobody');assert.equal((await ask(dan,cat)).status,403);assert.deepEqual(await lists(cat),[0,0,0]);
 assert.equal((await ask(cat,dan)).status,201);assert.equal((await ask(dan,cat)).body.accepted,true);

 // Sharing only the server everyone joins is not enough for "Community members"; sharing another one is.
 const home=(await owner.req('POST','/api/communities',{name:'Home'})).body.community.id,club=(await owner.req('POST','/api/communities',{name:'Club'})).body.community.id;
 const join=(community,...people)=>people.forEach(who=>db.prepare("INSERT INTO community_members(community_id,user_id,role) VALUES(?,?,'member')").run(community,id(who)));
 db.prepare('INSERT INTO home_server(id,community_id,everyone_added_at,added_count) VALUES(1,?,CURRENT_TIMESTAMP,0)').run(home);
 join(home,ann,eve);await allow(eve,'friends of friends and community members');
 assert.equal((await ask(ann,eve)).status,403);assert.deepEqual(await lists(eve),[0,0,0]);
 join(club,ann,eve);assert.equal((await ask(ann,eve)).status,201);

 // A pair already stuck waiting on each other is sorted out when Mooted starts; a one-sided request stays.
 db.prepare('INSERT INTO friend_requests(sender_id,receiver_id) VALUES(?,?),(?,?),(?,?)').run(id(ben),id(dan),id(dan),id(ben),id(ann),id(ben));
 await stop();await start();
 assert.deepEqual(await lists(dan),[2,0,0]);assert.deepEqual(await lists(ben),[2,0,0]);assert.deepEqual(await lists(eve),[0,1,0]);
 console.log('Friend requests: both asking, turned off, the shared home server and stuck pairs passed.');
}finally{db?.close();await stop();fs.rmSync(dataDir,{recursive:true,force:true,maxRetries:10,retryDelay:200})}
