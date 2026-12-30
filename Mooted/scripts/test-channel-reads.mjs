// Reading a server channel on one device marks it read on the account's other devices.
// Runs a real server from this checkout on a free loopback port with a throwaway data folder.
import {nameTag} from './name-tag.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import Database from 'better-sqlite3';
import WebSocket from 'ws';
import {channelReadKey,followChannelRead} from '../src/channel-reads.js';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'mooted-channel-reads-'));
const port=await new Promise(resolve=>{const probe=net.createServer().listen(0,'127.0.0.1',()=>{const {port}=probe.address();probe.close(()=>resolve(port))})});
const origin=`http://127.0.0.1:${port}`;
const server=spawn(process.execPath,['server.js'],{cwd:root,env:{...process.env,PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:dataDir,NODE_ENV:'',KLIPY_API_KEY:''},stdio:['ignore','pipe','pipe'],windowsHide:true});
let log='';server.stdout.on('data',chunk=>log+=chunk);server.stderr.on('data',chunk=>log+=chunk);
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const cleanup=()=>{try{server.kill()}catch{}};
process.on('exit',()=>{cleanup();try{fs.rmSync(dataDir,{recursive:true,force:true})}catch{}});

class Client{
  constructor(name){this.name=name;this.cookie=''}
  async req(method,url,body,{headers={}}={}){
    const h={Origin:origin,...headers};if(this.cookie)h.Cookie=this.cookie;
    let payload;if(body instanceof FormData)payload=body;else if(body!==undefined){h['Content-Type']='application/json';payload=JSON.stringify(body)}
    const response=await fetch(origin+url,{method,headers:h,body:payload,redirect:'manual'});
    for(const cookie of response.headers.getSetCookie?.()||[]){const pair=cookie.split(';')[0];if(pair.startsWith('mooted_session='))this.cookie=pair}
    const text=await response.text();let json;try{json=JSON.parse(text)}catch{json=text}
    return {status:response.status,json,headers:response.headers};
  }
  async register(){
    const tag=this.name+nameTag();
    this.username=tag;const response=await this.req('POST','/api/register',{email:`${tag}@example.test`,username:tag,displayName:this.name,password:'audit-pass-'+tag,birthday:'1990-01-01'});
    assert.ok(response.status<300,'register '+response.status+' '+JSON.stringify(response.json));
    this.id=(await this.req('GET','/api/me')).json.user.id;return this;
  }
}
const database=()=>new Database(path.join(dataDir,'mooted.db'),{fileMustExist:true});
const query=(sql,...args)=>{const db=database();try{return db.prepare(sql).all(...args)}finally{db.close()}};
const community=async(owner,name)=>{const form=new FormData();form.append('name',name);const response=await owner.req('POST','/api/communities',form);assert.equal(response.status,201,JSON.stringify(response.json));const id=response.json.community.id;return {id,invite:response.json.community.inviteCode,channel:query("SELECT id FROM community_channels WHERE community_id=? AND kind='text' ORDER BY position,id",id)[0].id}};
const join=async(client,code)=>assert.ok((await client.req('POST','/api/communities/join',{invite:code})).status<300);


// The copy each device keeps.
{
 const map=new Map(),storage={getItem:key=>map.has(key)?map.get(key):null,setItem:(key,value)=>map.set(key,String(value)),removeItem:key=>map.delete(key)},key=channelReadKey(1,5),follow=read=>followChannelRead(storage,1,5,read);
 assert.equal(follow({messageId:10,manual:false}),true,'a new device takes the position');assert.equal(map.get(key),'10');
 assert.equal(follow({messageId:10,manual:false}),false);assert.equal(follow({messageId:8,manual:false}),false,'never moves back');assert.equal(map.get(key),'10');
 assert.equal(follow({messageId:4,manual:true}),true,'marked unread elsewhere');assert.deepEqual([map.get(key),map.get(key+':manual')],['4','1']);
 assert.equal(follow({messageId:12,manual:false}),true);assert.deepEqual([map.get(key),map.has(key+':manual')],['12',false]);
 for(const bad of [null,undefined,{},{messageId:-1},{messageId:'x'}])assert.equal(follow(bad),false);
}
const listen=client=>new Promise((resolve,reject)=>{const socket=new WebSocket(origin.replace('http','ws')+'/ws',{headers:{Cookie:client.cookie,Origin:origin}}),reads=[];socket.on('message',data=>{const event=JSON.parse(data);if(event.type==='channels-read')reads.push(...event.reads)});socket.on('open',()=>resolve({socket,reads,take:async()=>{await sleep(250);return reads.splice(0)}}));socket.on('error',reject)});

try{
 for(let i=0;i<150;i++){try{if((await fetch(origin+'/api/health')).ok)break}catch{}await sleep(200)}
 const alice=await new Client('readAlice').register(),pc=await new Client('readBob').register(),phone=new Client('phone');
 assert.equal((await phone.req('POST','/api/login',{email:pc.username+'@example.test',password:'audit-pass-'+pc.username})).status,200,'second device signs in');
 const info=await community(alice,'Read sync');await join(pc,info.invite);await join(await new Client('other').register(),info.invite);
 const send=async content=>{const sent=await alice.req('POST',`/api/channels/${info.channel}/messages`,{content});assert.ok(sent.status<300,JSON.stringify(sent.json));return query('SELECT MAX(id) AS id FROM community_messages WHERE channel_id=?',info.channel)[0].id};
 const open=client=>client.req('GET',`/api/channels/${info.channel}/messages`).then(result=>result.json);
 const unread=async client=>(await client.req('GET','/api/communities')).json.communities.find(c=>c.id===info.id).unreadChannelIds.includes(info.channel);
 const read=(client,body)=>client.req('PUT',`/api/channels/${info.channel}/read`,body);
 const first=await send('one');await send('two');const third=await send('three');
 const live=await listen(phone),stranger=await listen(alice);
 assert.equal(await unread(phone),true);
 assert.equal((await read(pc,{messageId:third,manual:false})).status,200);
 assert.deepEqual(await live.take(),[{channelId:info.channel,messageId:third,manual:false,caughtUp:true}],'the other device hears about it');
 assert.deepEqual(await stranger.take(),[],'nobody else does');
 assert.equal(await unread(phone),false);assert.deepEqual((await open(phone)).read,{messageId:third,manual:false},'opening the channel gives the position');
 await read(pc,{messageId:third});assert.deepEqual(await live.take(),[],'nothing new to say');
 assert.equal((await read(phone,{messageId:first})).json.messageId,third,'a device that was behind cannot undo it');assert.equal(await unread(pc),false);
 await read(pc,{messageId:first,manual:true});assert.deepEqual(await live.take(),[{channelId:info.channel,messageId:first,manual:true,caughtUp:false}],'marked unread');
 assert.deepEqual((await open(phone)).read,{messageId:first,manual:true});assert.equal(await unread(phone),true);
 const fourth=await send('four');await read(pc,{messageId:third});assert.equal((await live.take())[0].caughtUp,false,'a newer message is still unread');assert.equal(await unread(phone),true);
 assert.equal((await pc.req('PUT',`/api/communities/${info.id}/read`,{})).status,200);
 assert.ok((await live.take()).some(item=>item.channelId===info.channel&&item.messageId===fourth&&item.caughtUp),'mark server as read');
 const fifth=await send('five');assert.equal((await pc.req('POST','/api/inbox/read',{all:true})).status,204);
 assert.ok((await live.take()).some(item=>item.channelId===info.channel&&item.messageId===fifth),'inbox mark all as read');assert.equal(await unread(phone),false);
 // Somebody who joins later starts with everything read, in forums too, and only hears about what comes next.
 {
  const db=database();try{
   const forum=Number(db.prepare("INSERT INTO community_channels(community_id,name,kind,position) VALUES(?,'bugs','forum',9)").run(info.id).lastInsertRowid);
   db.prepare("INSERT INTO community_forum_posts(channel_id,user_id,title,content) VALUES(?,?,'Old','Old post')").run(forum,alice.id);
   await send('@everyone an old ping');
   const late=await new Client('late').register();await join(late,info.invite);
   const state=async()=>(await late.req('GET','/api/communities')).json.communities.find(c=>c.id===info.id);
   let now=await state();assert.deepEqual([now.unreadChannelIds,now.mentionCount,now.unreadCount],[[],0,0],'nothing old is new');
   await send('@everyone a new ping');db.prepare("INSERT INTO community_forum_posts(channel_id,user_id,title,content) VALUES(?,?,'New','New post')").run(forum,alice.id);
   now=await state();assert.deepEqual([now.unreadChannelIds.toSorted((a,b)=>a-b),now.mentionCount],[[info.channel,forum].toSorted((a,b)=>a-b),1],'new messages still count');
   await late.req('DELETE',`/api/communities/${info.id}/members/me`);db.prepare('DELETE FROM community_members WHERE community_id=? AND user_id=?').run(info.id,late.id);
   await send('@everyone while away');await join(late,info.invite);now=await state();assert.deepEqual([now.unreadChannelIds,now.mentionCount],[[],0],'joining again starts from now');
  }finally{db.close()}
 }
 live.socket.close();stranger.socket.close();
 console.log('Channel reads: both devices, marked unread, server and inbox reads passed');
}catch(error){console.error(error);console.error(log.slice(-4000));process.exitCode=1}finally{cleanup()}
