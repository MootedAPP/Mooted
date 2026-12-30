// Regression checks for the messages part of the security audit.
// Starts a real server from this checkout on a free loopback port with a throwaway data folder, talks to it over HTTP
// with ordinary signed-in sessions, and removes everything again. Exits non-zero on the first failed check.
import {nameTag} from './name-tag.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import Database from 'better-sqlite3';
import vm from 'node:vm';
import sharp from 'sharp';
import WebSocket from 'ws';
import {soundMessageKind} from '../src/message-sound-events.js';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'mooted-audit-messages-'));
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
const run=(sql,...args)=>{const db=database();try{return db.prepare(sql).run(...args)}finally{db.close()}};
const tinyPng=await sharp({create:{width:8,height:8,channels:3,background:'#c03'}}).png().toBuffer();
const imageForm=(caption='',name='picture.png')=>{const form=new FormData();form.append('image',new Blob([tinyPng],{type:'image/png'}),name);if(caption)form.append('caption',caption);return form};
const fileOnDisk=url=>path.join(dataDir,url.startsWith('/note-uploads/')?'note-uploads':'community-uploads',...decodeURIComponent(url.replace(/^\/(community|note)-uploads\//,'')).split('/'));
const fetchStatus=async(url,client)=>(await fetch(origin+url,{headers:client?{Cookie:client.cookie}:{}})).status;
const community=async(owner,name)=>{const form=new FormData();form.append('name',name);const response=await owner.req('POST','/api/communities',form);assert.equal(response.status,201,JSON.stringify(response.json));const id=response.json.community.id;return {id,invite:response.json.community.inviteCode,channel:query("SELECT id FROM community_channels WHERE community_id=? AND kind='text' ORDER BY position,id",id)[0].id}};
const join=async(client,code)=>assert.ok((await client.req('POST','/api/communities/join',{invite:code})).status<300);
const befriend=async(a,b)=>{await a.req('POST','/api/friends/request',{username:b.username});assert.ok((await b.req('POST','/api/friends/request',{username:a.username})).status<300)};
const dmWith=async(a,b)=>{const response=await a.req('POST','/api/dms',{userId:b.id});assert.ok([200,201].includes(response.status),JSON.stringify(response.json));return response.json.id};

try{
 for(let i=0;i<150;i++){try{if((await fetch(origin+'/api/health')).ok)break}catch{}await sleep(200)}
 const alice=await new Client('forumAlice').register(),bob=await new Client('forumBob').register();const info=await community(alice,'Unread forum');await join(bob,info.invite);
 const created=await alice.req('POST',`/api/communities/${info.id}/channels`,{name:'Forum unread',kind:'forum'});assert.equal(created.status,201,JSON.stringify(created.json));
 const channel=query("SELECT id FROM community_channels WHERE community_id=? AND kind='forum'",info.id)[0].id;
 const unread=async client=>{const result=await client.req('GET','/api/communities');assert.equal(result.status,200,JSON.stringify(result.json));return result.json.communities.find(c=>c.id===info.id).unreadChannelIds.includes(channel)};
 assert.equal(await unread(bob),false);
 const post=await alice.req('POST',`/api/channels/${channel}/forum-posts`,{title:'New post',content:'Testing unread forums',tags:[]});assert.equal(post.status,201,JSON.stringify(post.json));
 assert.equal(await unread(bob),true,'new post lights up forum');assert.equal(await unread(alice),false,'own post does not light up');
 const snapshot=await bob.req('GET',`/api/channels/${channel}/forum-posts`);assert.ok(snapshot.json.readMessageId>0);
 assert.equal((await bob.req('PUT',`/api/channels/${channel}/read`,{messageId:snapshot.json.readMessageId})).status,200);assert.equal(await unread(bob),false);
 const postId=query('SELECT id FROM community_forum_posts WHERE channel_id=?',channel)[0].id;
 assert.equal((await alice.req('POST',`/api/forum-posts/${postId}/replies`,{content:'New reply'})).status,201);
 assert.equal(await unread(bob),true,'new reply lights up forum');
 await bob.req('PUT',`/api/channels/${channel}/read`,{messageId:snapshot.json.readMessageId});assert.equal(await unread(bob),true,'old watermark does not clear unseen reply');
 assert.equal((await bob.req('PUT',`/api/communities/${info.id}/read`,{})).status,200);assert.equal(await unread(bob),false,'mark server read clears forum');
 console.log('Forum unread: posts, replies, own activity, snapshot reads and mark-server-read passed');
}catch(error){console.error(error);console.error(log.slice(-4000));process.exitCode=1}finally{cleanup()}
