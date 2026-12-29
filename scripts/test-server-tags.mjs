// Server tags: who may set one, wearing one, and looking up many people in one request.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'mooted-server-tags-'));
const port=await new Promise(resolve=>{const probe=net.createServer().listen(0,'127.0.0.1',()=>{const {port}=probe.address();probe.close(()=>resolve(port))})}),origin=`http://127.0.0.1:${port}`,sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const server=spawn(process.execPath,['server.js'],{cwd:root,env:{...process.env,PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:dataDir,NODE_ENV:'',KLIPY_API_KEY:'',RESEND_API_KEY:''},stdio:['ignore','pipe','pipe'],windowsHide:true});
let log='';for(const stream of [server.stdout,server.stderr])stream.on('data',chunk=>log+=chunk);
const client=()=>{let cookie='';return async(method,url,body)=>{const response=await fetch(origin+url,{method,headers:{Origin:origin,...(cookie?{Cookie:cookie}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body&&JSON.stringify(body)});const set=response.headers.getSetCookie().find(value=>value.startsWith('mooted_session='));if(set)cookie=set.split(';')[0];return {status:response.status,body:await response.json().catch(()=>null)}}};
const passwords=new Map(),register=async(req,username)=>{const password=crypto.randomUUID();passwords.set(req,password);const made=await req('POST','/api/register',{email:username.toLowerCase()+'@example.test',username,displayName:username,password,birthday:'1990-01-01'});assert.equal(made.status,201,username+' '+JSON.stringify(made.body)+log);return made.body.user};
try{
 for(let i=0;i<150;i++){try{if((await fetch(origin+'/api/health')).ok)break}catch{}await sleep(200)}
 const owner=client(),friend=client(),stranger=client();for(const [who,name] of [[owner,'tagowner'],[friend,'tagfriend'],[stranger,'stranger']])await register(who,name);
 const id=async who=>(await who('GET','/api/me')).body.user.id,[a,b,c]=[await id(owner),await id(friend),await id(stranger)];
 const home=(await owner('POST','/api/communities',{name:'Home'})).body.community.id,tag='/api/communities/'+home+'/server-tag';
 assert.equal((await stranger('PUT',tag,{name:'CLAY',badge:'crown'})).status,403);assert.equal((await owner('PUT',tag,{name:'TOOLONG',badge:'crown'})).status,400);assert.equal((await owner('PUT',tag,{name:'clay',badge:'crown'})).status,200);
 assert.equal((await stranger('PUT','/api/server-tags/selected',{communityId:home})).status,403,'only members can wear it');assert.equal((await owner('PUT','/api/server-tags/selected',{communityId:home})).status,200);
 const many=(await friend('GET',`/api/server-tags/users?ids=${a},${b},${c},x,-4,${a}`)).body.tags;assert.deepEqual(Object.keys(many).map(Number),[a,b,c].sort((x,y)=>x-y));assert.equal(many[a].name,'CLAY');assert.equal(many[b],null);
 assert.deepEqual((await friend('GET','/api/server-tags/users/'+a)).body.tag,many[a],'one at a time gives the same answer');
 assert.deepEqual((await friend('GET','/api/server-tags/users')).body.tags,{});assert.equal((await client()('GET','/api/server-tags/users?ids='+a)).status,401);
 assert.equal((await owner('PUT',tag,{name:'MUGS',badge:'crown'})).status,200);assert.equal((await friend('GET','/api/server-tags/users?ids='+a)).body.tags[a],null,'renaming takes it off');
 // The card: strangers can join from it only while the server is listed in Discovery.
 assert.equal((await owner('PUT','/api/server-tags/selected',{communityId:home})).status,200);const card=async()=>(await stranger('GET','/api/server-tags/communities/'+home)).body.community,join=()=>stranger('POST','/api/discovery/'+home+'/join');
 const {default:Database}=await import('better-sqlite3'),db=new Database(path.join(dataDir,'mooted.db'));db.pragma('busy_timeout=5000');const list=(on,status)=>{db.prepare("UPDATE communities SET settings_json=json_set(settings_json,'$.discoverable',json(?)) WHERE id=?").run(String(on),home);if(status)db.prepare("INSERT INTO discovery_applications(community_id,applicant_id,community_type,description,accepted_terms,status) VALUES(?,?,'other','x',1,?)").run(home,a,status)};
 assert.equal((await card()).discoverable,false);assert.equal((await join()).status,404);
 list(true,'approved');assert.equal((await card()).discoverable,true);list(true,'denied');assert.equal((await card()).discoverable,false,'only the newest application counts');assert.equal((await join()).status,404);
 list(true,'approved');assert.equal((await card()).joined,false);assert.equal((await join()).status,200);assert.equal((await card()).joined,true);db.close();
 console.log('Server tags passed.');
}finally{const gone=new Promise(resolve=>server.once('exit',resolve));server.kill();await Promise.race([gone,sleep(5000)]);fs.rmSync(dataDir,{recursive:true,force:true,maxRetries:10,retryDelay:200})}
