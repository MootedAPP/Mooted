// Webhook messages can reply to another message in their channel, so relays keep the reply link.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'mooted-webhook-replies-'));
const port=await new Promise(resolve=>{const probe=net.createServer().listen(0,'127.0.0.1',()=>{const {port}=probe.address();probe.close(()=>resolve(port))})}),origin=`http://127.0.0.1:${port}`,sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const server=spawn(process.execPath,['server.js'],{cwd:root,env:{...process.env,PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:dataDir,NODE_ENV:'',KLIPY_API_KEY:'',RESEND_API_KEY:''},stdio:['ignore','pipe','pipe'],windowsHide:true});
let log='';for(const stream of [server.stdout,server.stderr])stream.on('data',chunk=>log+=chunk);
const client=()=>{let cookie='';return async(method,url,body)=>{const response=await fetch(origin+url,{method,headers:{Origin:origin,...(cookie?{Cookie:cookie}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body&&JSON.stringify(body)});const set=response.headers.getSetCookie().find(value=>value.startsWith('mooted_session='));if(set)cookie=set.split(';')[0];return {status:response.status,body:await response.json().catch(()=>null)}}};
const passwords=new Map(),register=async(req,username)=>{const password=crypto.randomUUID();passwords.set(req,password);const made=await req('POST','/api/register',{email:username.toLowerCase()+'@example.test',username,displayName:username,password,birthday:'1990-01-01'});assert.equal(made.status,201,username+' '+JSON.stringify(made.body)+log);return made.body.user};
try{
 for(let i=0;i<150;i++){try{if((await fetch(origin+'/api/health')).ok)break}catch{}await sleep(200)}
 const owner=client();await register(owner,'relayowner');
 const home=(await owner('POST','/api/communities',{name:'Home'})).body.community.id,channelId=(await owner('GET','/api/communities/'+home)).body.channels.find(channel=>channel.kind==='text').id;
 const second=await owner('POST',`/api/communities/${home}/channels`,{name:'elsewhere',kind:'text'});assert.ok(second.status<300,JSON.stringify(second.body));
 const other=(await owner('GET','/api/communities/'+home)).body.channels.find(channel=>channel.name==='elsewhere').id;
 const url=async id=>{const made=await owner('POST',`/api/communities/${home}/webhooks`,{name:'Relay',channelId:id});assert.equal(made.status,201,JSON.stringify(made.body));return origin+'/api/webhooks/'+made.body.token+'?wait=true'};
 const relay=await url(channelId),away=await url(other),send=async(to,body)=>{const response=await fetch(to,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});return {status:response.status,body:await response.json()}};
 const first=await send(relay,{content:'Hello from Discord',username:'Ana'});assert.equal(first.status,200);assert.equal(first.body.replyToId,null);
 const reply=await send(relay,{content:'Hi Ana',username:'Ben',replyToId:first.body.id});assert.equal(reply.status,200);assert.equal(reply.body.replyToId,first.body.id);
 const discord=await send(relay,{content:'Hi again',message_reference:{message_id:String(first.body.id)}});assert.equal(discord.body.replyToId,first.body.id);
 const seen=(await owner('GET',`/api/channels/${channelId}/messages`)).body.messages.find(message=>message.id===reply.body.id);assert.equal(seen.replyToId,first.body.id);assert.match(seen.replyContent,/Hello from Discord/);
 const hidden=await send(away,{content:'secret plans'});
 for(const bad of [{replyToId:hidden.body.id},{replyToId:999999},{replyToId:'abc'},{replyToId:-1},{replyToId:[1]},{message_reference:'x'},{message_reference:{message_id:hidden.body.id}}])assert.equal((await send(relay,{content:'x',...bad})).status,400,JSON.stringify(bad));
 const gone=await send(relay,{content:'Late reply',message_reference:{message_id:999999,fail_if_not_exists:false}});assert.equal(gone.status,200);assert.equal(gone.body.replyToId,null);
 console.log('Webhook replies passed.');
}finally{const gone=new Promise(resolve=>server.once('exit',resolve));server.kill();await Promise.race([gone,sleep(5000)]);fs.rmSync(dataDir,{recursive:true,force:true,maxRetries:10,retryDelay:200})}
