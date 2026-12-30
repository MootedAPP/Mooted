// Deleting messages: open windows hear which ones went, and a ban removes exactly the period that was chosen.
import {clientSource} from './source.mjs';
import {spawn} from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import WebSocket from 'ws';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'mooted-deleted-'));
const port=await new Promise(resolve=>{const probe=net.createServer().listen(0,'127.0.0.1',()=>{const {port}=probe.address();probe.close(()=>resolve(port))})});
const origin='http://127.0.0.1:'+port,sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let output='',db,socket;
const server=spawn(process.execPath,['server.js'],{cwd:root,env:{...process.env,PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:dataDir,NODE_ENV:'test',RESEND_API_KEY:''},windowsHide:true,stdio:['ignore','pipe','pipe']});
for(const stream of [server.stdout,server.stderr])stream.on('data',data=>output+=data);
const account=(name,publicId)=>{
 const id=Number(db.prepare('INSERT INTO users(email,username,display_name,password_hash,birthday,public_id) VALUES(?,?,?,?,?,?)').run(name+'@mooted.test',name,name,'x','2000-01-01',publicId).lastInsertRowid),token=crypto.randomBytes(24).toString('hex');
 db.prepare('INSERT INTO sessions(user_id,token_hash,expires_at) VALUES(?,?,?)').run(id,crypto.createHash('sha256').update(token).digest('hex'),new Date(Date.now()+864e5).toISOString());
 return {id,cookie:'mooted_session='+token};
};
const ok=async(who,method,url,body)=>{
 const response=await fetch(origin+url,{method,headers:{cookie:who.cookie,...(body&&!(body instanceof FormData)?{'Content-Type':'application/json'}:{})},body:body instanceof FormData?body:body?JSON.stringify(body):undefined}),data=await response.json().catch(()=>null);
 assert.ok(response.status<300,`${method} ${url} answered ${response.status} ${JSON.stringify(data)}`);return data;
};
try{
 for(let i=0;i<150&&!output.includes('listening');i++)await sleep(100);
 db=new Database(path.join(dataDir,'mooted.db'));
 const owner=account('owner','900000000001'),spammer=account('spammer','900000000002');
 const form=new FormData();form.append('name','Purge test');const {community}=await ok(owner,'POST','/api/communities',form);
 const channel=db.prepare("SELECT id FROM community_channels WHERE community_id=? AND kind='text'").get(community.id).id;
 const join=()=>db.prepare('INSERT OR IGNORE INTO community_members(community_id,user_id) VALUES(?,?)').run(community.id,spammer.id);
 // Stored the way the server stores it: "2026-12-30 11:29:43".
 const write=hoursAgo=>Number(db.prepare("INSERT INTO community_messages(channel_id,user_id,content,created_at) VALUES(?,?,'spam',datetime('now',?))").run(channel,spammer.id,`-${hoursAgo*60} minutes`).lastInsertRowid);
 const left=()=>db.prepare('SELECT id FROM community_messages WHERE user_id=? ORDER BY id').all(spammer.id).map(row=>row.id);
 const events=[];socket=new WebSocket(origin.replace('http','ws')+'/ws',{headers:{Cookie:owner.cookie,Origin:origin}});
 socket.on('message',data=>events.push(JSON.parse(data)));await new Promise((resolve,reject)=>{socket.once('open',resolve);socket.once('error',reject)});
 const told=async(type,id)=>{for(let i=0;i<50;i++){if(events.some(event=>event.type===type&&event.deletedIds?.includes(id)))return;await sleep(50)}assert.fail(`${type} never named message ${id}`)};

 for(const [period,kept] of [['none',4],['hour',3],['day',2],['week',1]]){
  join();db.prepare('DELETE FROM community_messages WHERE user_id=?').run(spammer.id);
  const ids=[24*8,24*3,5,.1].map(write);
  await ok(owner,'POST',`/api/communities/${community.id}/bans`,{username:'spammer',deleteMessageHistory:period});
  assert.deepEqual(left(),ids.slice(0,kept),'deleting: '+period);
  if(period!=='none')await told('community-messages-updated',ids.at(-1));
  await ok(owner,'DELETE',`/api/communities/${community.id}/bans/${spammer.id}`);
 }
 const sent=await ok(owner,'POST',`/api/channels/${channel}/messages`,{content:'one message'}),sentId=sent.id??sent.message.id;
 await ok(owner,'DELETE','/api/community-messages/'+sentId);await told('community-messages-updated',sentId);
 const dm=Number(db.prepare('INSERT INTO direct_conversations(name,owner_id,is_group) VALUES(?,?,1)').run('g',owner.id).lastInsertRowid);
 db.prepare('INSERT OR IGNORE INTO direct_conversation_members(conversation_id,user_id) VALUES(?,?)').run(dm,owner.id);
 const direct=Number(db.prepare("INSERT INTO direct_messages(conversation_id,user_id,content) VALUES(?,?,'dm')").run(dm,owner.id).lastInsertRowid);
 await ok(owner,'DELETE','/api/dm-messages/'+direct);await told('dms-updated',direct);
 assert.match(clientSource(),/for\(const id of message\.deletedIds\)window\.dispatchEvent\(new CustomEvent\('mooted-message-deleted'/);
 console.log('Deleted message checks passed');
}catch(error){console.error(output.slice(-2000));throw error}
finally{socket?.terminate();db?.close();const gone=new Promise(resolve=>server.once('exit',resolve));server.kill();await gone;fs.rmSync(dataDir,{recursive:true,force:true,maxRetries:5,retryDelay:200})}
