// People and webhooks can share a name, in either order: a webhook's own handle is hidden and never takes a username.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'mooted-names-'));
const port=await new Promise(resolve=>{const probe=net.createServer().listen(0,'127.0.0.1',()=>{const {port}=probe.address();probe.close(()=>resolve(port))})}),origin=`http://127.0.0.1:${port}`,sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const server=spawn(process.execPath,['server.js'],{cwd:root,env:{...process.env,PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:dataDir,NODE_ENV:'',KLIPY_API_KEY:'',RESEND_API_KEY:''},stdio:['ignore','pipe','pipe'],windowsHide:true});
let log='';for(const stream of [server.stdout,server.stderr])stream.on('data',chunk=>log+=chunk);
const client=()=>{let cookie='';return async(method,url,body)=>{const response=await fetch(origin+url,{method,headers:{Origin:origin,...(cookie?{Cookie:cookie}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body&&JSON.stringify(body)});const set=response.headers.getSetCookie().find(value=>value.startsWith('mooted_session='));if(set)cookie=set.split(';')[0];return {status:response.status,body:await response.json().catch(()=>null)}}};
const passwords=new Map(),register=async(req,username)=>{const password=crypto.randomUUID();passwords.set(req,password);const made=await req('POST','/api/register',{email:username.toLowerCase()+'@example.test',username,displayName:username,password,birthday:'1990-01-01'});assert.equal(made.status,201,username+' '+JSON.stringify(made.body)+log);return made.body.user};
try{
 for(let i=0;i<150;i++){try{if((await fetch(origin+'/api/health')).ok)break}catch{}await sleep(200)}
 const owner=client(),late=client(),renamed=client();await register(owner,'taylor');
 const home=(await owner('POST','/api/communities',{name:'Home'})).body.community.id,channels=(await owner('GET','/api/communities/'+home)).body.channels,channelId=channels.find(channel=>channel.kind==='text').id;
 const hook=async name=>{const made=await owner('POST',`/api/communities/${home}/webhooks`,{name,channelId});assert.equal(made.status,201,JSON.stringify(made.body));const sent=await fetch(origin+'/api/webhooks/'+made.body.token,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({content:'hi from '+name})});assert.ok(sent.ok);return made.body};
 await hook('taylor');                       // a webhook named after a person
 await hook('Latecomer');await register(late,'Latecomer');   // a person named after a webhook that has already posted
 await hook('Taken');await register(renamed,'Somebody');
 const change=await renamed('PATCH','/api/account',{username:'Taken',email:'somebody@example.test',password:passwords.get(renamed),currentPassword:passwords.get(renamed)});assert.equal(change.status,200,JSON.stringify(change.body));assert.equal(change.body.user.username,'Taken');
 assert.equal((await client()('POST','/api/register',{email:'other@example.test',username:'Latecomer',displayName:'Other',password:crypto.randomUUID(),birthday:'1990-01-01'})).status,409,'two people still cannot');
 const messages=(await owner('GET',`/api/channels/${channelId}/messages`)).body.messages.filter(message=>message.webhook||message.author?.webhook);assert.deepEqual(messages.map(message=>(message.author||message).displayName).sort(),['Latecomer','Taken','taylor']);
 console.log('Webhook name checks passed: people and webhooks can share a name.');
}finally{const gone=new Promise(resolve=>server.once('exit',resolve));server.kill();await Promise.race([gone,sleep(5000)]);fs.rmSync(dataDir,{recursive:true,force:true,maxRetries:10,retryDelay:200})}
