// Checks /api/search/messages (scopes, permissions, filters, dates, sorting, pages) and loading a channel around one message.
// Starts a real server on a free loopback port with a throwaway data folder and removes everything again.
import {nameTag} from './name-tag.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import Database from 'better-sqlite3';
import {findMessageMatches,parseMessageSearch,searchDateRange} from '../src/message-search.js';

// Matcher
{
 const base={content:'',displayName:'Ann',username:'ann',channelName:'general',createdAt:'2026-12-08 12:00:00',updatedAt:'2026-12-08 12:00:00'};
 const list=[{...base,id:1,content:'hello'},{...base,id:2,username:'ann2',content:'hello there',poll:true},{...base,id:3,channelName:'general-two',content:'bye',createdAt:'2026-11-01 12:00:00'}];
 const ids=query=>findMessageMatches(list,parseMessageSearch(query),{members:[],user:{id:1,username:'ann'}}).map(message=>message.id).sort();
 assert.deepEqual(ids('from: ann'),[1,3],'a full username is that person only');
 assert.deepEqual(ids('from: an'),[1,2,3]);
 assert.deepEqual(ids('in: general'),[1,2],'a full channel name is that channel only');
 assert.deepEqual(ids('from: ann from: ann2'),[1,2,3],'several people mean any of them');
 assert.deepEqual(ids('has: poll'),[2]);
 assert.deepEqual(ids('during: 2026-12'),[1,2]);assert.deepEqual(ids('during: 2026-11-01..2026-11-30'),[3]);assert.deepEqual(ids('before: 2026-12-08'),[3]);assert.deepEqual(ids('after: 2026-11-01'),[1,2]);
 assert.deepEqual(ids('on: 2026-13-01'),[]);assert.equal(searchDateRange({on:'2026-02-30'}),null);
 const today=searchDateRange({on:'today'});assert.ok(today.since<=Date.now()&&today.until>Date.now());
}

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'mooted-search-scopes-'));
const port=await new Promise(resolve=>{const probe=net.createServer().listen(0,'127.0.0.1',()=>{const {port}=probe.address();probe.close(()=>resolve(port))})}),origin=`http://127.0.0.1:${port}`;
const server=spawn(process.execPath,['server.js'],{cwd:root,env:{...process.env,PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:dataDir,NODE_ENV:'',KLIPY_API_KEY:''},stdio:['ignore','pipe','pipe'],windowsHide:true});
let log='';server.stdout.on('data',chunk=>log+=chunk);server.stderr.on('data',chunk=>log+=chunk);
process.on('exit',()=>{try{server.kill()}catch{}try{fs.rmSync(dataDir,{recursive:true,force:true})}catch{}});
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
class Client{
 constructor(name){this.name=name;this.cookie=''}
 async req(method,url,body){
  const headers={Origin:origin};if(this.cookie)headers.Cookie=this.cookie;let payload=body;if(body!==undefined&&!(body instanceof FormData)){headers['Content-Type']='application/json';payload=JSON.stringify(body)}
  const response=await fetch(origin+url,{method,headers,body:payload});for(const cookie of response.headers.getSetCookie())if(cookie.startsWith('mooted_session='))this.cookie=cookie.split(';')[0];
  const text=await response.text();let json;try{json=JSON.parse(text)}catch{json=text}return {status:response.status,json};
 }
 async register(){this.username=this.name+nameTag();const made=await this.req('POST','/api/register',{email:this.username+'@example.test',username:this.username,displayName:this.name,password:'audit-pass-'+this.username,birthday:'1990-01-01'});assert.ok(made.status<300,JSON.stringify(made.json));this.id=(await this.req('GET','/api/me')).json.user.id;return this}
 async search(params){const result=await this.req('GET','/api/search/messages?'+new URLSearchParams(params));return {status:result.status,...result.json,texts:(result.json.messages||[]).map(message=>message.content)}}
}
try{
 for(let i=0;i<150;i++){try{if((await fetch(origin+'/api/health')).ok)break}catch{}await sleep(200)}
 const ann=await new Client('ann').register(),bob=await new Client('bob').register(),cat=await new Client('cat').register();
 const db=new Database(path.join(dataDir,'mooted.db'),{fileMustExist:true});
 const make=async(owner,name)=>{const form=new FormData();form.append('name',name);const id=(await owner.req('POST','/api/communities',form)).json.community.id;return {id,channel:db.prepare("SELECT id FROM community_channels WHERE community_id=? AND kind='text'").get(id).id}};
 const one=await make(ann,'One'),two=await make(ann,'Two'),other=await make(cat,'Private');
 const code=(await ann.req('POST',`/api/communities/${one.id}/invite`,{expiresDays:0})).json.code;assert.ok((await bob.req('POST','/api/communities/join',{invite:code})).status<300);
 const say=(channel,user,content,at='2026-12-01 10:00:00')=>Number(db.prepare('INSERT INTO community_messages(channel_id,user_id,content,created_at,updated_at) VALUES(?,?,?,?,?)').run(channel,user.id,content,at,at).lastInsertRowid);
 const first=say(one.channel,ann,'Needle one','2026-11-01 10:00:00');for(let i=0;i<60;i++)say(one.channel,bob,'filler '+i);
 say(one.channel,bob,'needle needle needle','2026-12-02 10:00:00');say(two.channel,ann,'needle in two','2026-12-03 10:00:00');say(other.channel,cat,'needle secret','2026-12-04 10:00:00');
 const hiddenChannel=Number(db.prepare("INSERT INTO community_channels(public_id,community_id,name,kind,position) VALUES('991',?,'staff','text',9)").run(one.id).lastInsertRowid);say(hiddenChannel,ann,'needle for staff','2026-12-05 10:00:00');
 const everyone=db.prepare("SELECT id FROM community_roles WHERE community_id=? AND name='@everyone'").get(one.id).id;
 db.prepare('INSERT INTO community_channel_overrides(channel_id,role_id,deny_json) VALUES(?,?,?)').run(hiddenChannel,everyone,JSON.stringify({viewChannel:true}));
 const dm=(user,peer,hidden)=>{const id=Number(db.prepare('INSERT INTO direct_conversations(name) VALUES(?)').run('').lastInsertRowid);for(const person of [user,peer])db.prepare('INSERT INTO direct_conversation_members(conversation_id,user_id,hidden) VALUES(?,?,?)').run(id,person.id,person===user&&hidden?1:0);return id};
 const open=dm(ann,bob,false),closed=dm(ann,cat,true),foreign=dm(bob,cat,false);
 const whisper=(conversation,user,content,at)=>db.prepare('INSERT INTO direct_messages(conversation_id,user_id,content,created_at) VALUES(?,?,?,?)').run(conversation,user.id,content,at);
 whisper(open,bob,'needle open','2026-12-06 10:00:00');whisper(closed,cat,'needle closed','2026-12-07 10:00:00');whisper(foreign,cat,'needle foreign','2026-12-08 10:00:00');

 const here={q:'needle',communityId:one.id};
 assert.deepEqual((await ann.search(here)).texts,['needle for staff','needle needle needle','Needle one']);
 assert.deepEqual((await bob.search(here)).texts,['needle needle needle','Needle one'],'hidden channels stay hidden');
 assert.equal((await cat.search(here)).status,404,'outsiders cannot search a server');
 assert.deepEqual((await ann.search({...here,sort:'oldest'})).texts.at(0),'Needle one');
 assert.equal((await ann.search({...here,sort:'relevance'})).texts[0],'needle needle needle');
 assert.deepEqual((await ann.search({...here,scope:'communities'})).texts,['needle for staff','needle in two','needle needle needle','Needle one']);
 assert.deepEqual((await ann.search({...here,scope:'open-dms'})).texts,['needle open']);
 const chat={q:'needle',scope:'conversation'};
 assert.deepEqual((await ann.search({...chat,conversationId:open})).texts,['needle open'],'one conversation only');
 assert.deepEqual((await ann.search({...chat,conversationId:closed})).texts,['needle closed']);
 assert.equal((await ann.search({...chat,conversationId:foreign})).status,404,'other people\'s conversations cannot be searched');
 assert.equal((await ann.search(chat)).status,404);
 assert.deepEqual((await ann.search({...here,scope:'dms'})).texts,['needle closed','needle open']);
 assert.equal((await ann.search({...here,scope:'everything'})).total,6);assert.equal((await ann.search({...here,scope:'open-everything'})).total,5);
 assert.ok(!(await ann.search({...here,scope:'everything'})).texts.some(text=>/secret|foreign/.test(text)),'other people’s messages never appear');
 const range=await ann.search({q:'needle after: 2026-12-01',communityId:one.id,since:Date.UTC(2026,11,2),until:Date.UTC(2026,11,3)});assert.deepEqual(range.texts,['needle needle needle'],'the browser’s dates decide');
 assert.deepEqual((await ann.search({q:`from: ${bob.username} needle`,communityId:one.id})).texts,['needle needle needle']);
 const pageOne=await ann.search({q:'filler',communityId:one.id}),pageThree=await ann.search({q:'filler',communityId:one.id,page:3});
 assert.equal(pageOne.total,60);assert.equal(pageOne.pages,3);assert.equal(pageOne.messages.length,25);assert.equal(pageThree.messages.length,10);
 assert.equal((await ann.search({q:' ',communityId:one.id})).status,400);
 const around=(await ann.req('GET',`/api/channels/${one.channel}/messages?around=${first}`)).json;
 assert.ok(around.messages.some(message=>message.id===first));assert.equal(around.hasMoreAfter,true);
 let limited=0;for(let i=0;i<32;i++)if((await cat.search({q:'x',scope:'dms'})).status===429)limited++;assert.ok(limited>0,'rapid searches are slowed down');
 db.close();console.log('Message search: scopes, hidden channels, dates, sorting, pages and jumping passed');
}catch(error){console.error(error,log.slice(-1500));process.exitCode=1}
server.kill();await sleep(200);process.exit();
