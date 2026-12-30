// Pauses for people who keep getting refused, easy passwords, two-factor guesses and bans, on a real server behind a
// pretend proxy (so each request can come from its own address).
import {nameTag} from './name-tag.mjs';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {EventEmitter} from 'node:events';
import {spawn} from 'node:child_process';
import Database from 'better-sqlite3';
import {createRefusalGuard,ownAddress,REFUSAL_LIMITS} from '../src/refusal-guard.js';
import {weakPassword} from '../src/password-rules.js';

// 1. The guard on its own, with a clock.
{
 let time=1e6;const events=[],guard=createRefusalGuard({now:()=>time,knownKey:req=>req.key===true,isStaff:user=>user?.staff,event:(name,fields)=>events.push([name,fields])});
 const send=(status,extra={})=>{const res=Object.assign(new EventEmitter(),{statusCode:200,headers:{},status(code){this.statusCode=code;return this},set(key,value){this.headers[key]=value;return this},json(){return this}});let through=false;guard({ip:'203.0.113.9',path:'/oauth2/token',headers:{},socket:{remoteAddress:'10.0.0.1'},...extra},res,()=>{through=true;res.statusCode=status;res.emit('finish')});return through?status:res.statusCode};
 const {limit}=REFUSAL_LIMITS.visitor;
 for(let i=0;i<limit;i++)assert.equal(send(401),401);
 assert.equal(send(200),429,'Paused');assert.equal(events[0][0],'refusals-paused');assert.ok(!JSON.stringify(events).includes('203.0.113.9'),'The full address is not logged');
 assert.equal(send(200,{ip:'203.0.113.10'}),200,'Others are not');assert.equal(send(200,{key:true}),200,'A working key still works');
 assert.equal(send(200,{user:{id:1}}),200,'Nor is somebody signed in on the same connection');
 for(const path of ['/login','/login/passkey','/me','/register','/account/recovery/start','/support/guest/tickets','/webhooks/abc'])assert.equal(send(200,{path}),200,path+' stays open');
 time+=10*60000;assert.equal(send(200),200,'Ten minutes later it is over');
 for(let i=0;i<limit;i++)send(404);time+=59*60000;assert.equal(send(200),429,'The second pause is an hour');time+=61000;assert.equal(send(200),200);
 for(let i=0;i<limit-1;i++)send(403,{ip:'198.51.100.1'});time+=6*60000;send(403,{ip:'198.51.100.1'});assert.equal(send(200,{ip:'198.51.100.1'}),200,'A refusal now and then is fine');
 for(let i=0;i<5000;i++)assert.equal(send(401,{ip:'127.0.0.1'}),401);
 for(let i=0;i<REFUSAL_LIMITS.account.limit;i++)send(404,{user:{id:2}});assert.equal(send(200,{user:{id:2}}),429);
 for(let i=0;i<500;i++)send(404,{user:{id:3,staff:true}});assert.equal(send(200,{user:{id:3,staff:true}}),200);
 // A proxy the app was not told about gives everybody the same address, so nobody is paused by it.
 assert.equal(ownAddress({ip:'10.0.0.1',headers:{'x-forwarded-for':'203.0.113.9'},socket:{remoteAddress:'10.0.0.1'}}),null);
 assert.equal(ownAddress({ip:'172.70.1.1',headers:{'cf-connecting-ip':'203.0.113.9','x-forwarded-for':'203.0.113.9, 172.70.1.1'},socket:{remoteAddress:'127.0.0.1'}}),null);
 assert.equal(ownAddress({ip:'203.0.113.9',headers:{'cf-connecting-ip':'203.0.113.9','x-forwarded-for':'203.0.113.9'},socket:{remoteAddress:'127.0.0.1'}}),'203.0.113.9');
}
for(const password of ['password','Password123!','12345678','87654321','qwertyuiop','aaaaaaaa','abababab','Mooted2026','morgan2026','someone@example.com','letmein!!','abcabcabc'])assert.equal(weakPassword(password,'morgan','someone@example.com'),true,password);
for(const password of ['developer-test-123','correct horse battery','Tr0ub4dor&3x','morganlikescats','test-password-123','G7#kd92!pq','passwordless-owl'])assert.equal(weakPassword(password,'morgan','someone@example.com'),false,password);

// 2. A real server.
const root=path.resolve(import.meta.dirname,'..'),port=Number(process.env.ABUSE_TEST_PORT||4440),origin=`http://127.0.0.1:${port}`,data=await fs.mkdtemp(path.join(os.tmpdir(),'mooted-abuse-'));
const env={...process.env,MOOTED_PURPLE:'900000000001',TRUST_PROXY:'loopback',PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:data,NODE_ENV:'test',MOOTED_ADMIN_IDS:'',RESEND_API_KEY:''};
let server,diagnostics='';
const sql=(statement,...values)=>{const db=new Database(path.join(data,'mooted.db'));try{db.pragma('busy_timeout=5000');const prepared=db.prepare(statement);return prepared.reader?prepared.all(...values):prepared.run(...values)}finally{db.close()}};
const request=(ip,cookie,method,url,body)=>new Promise((resolve,reject)=>{
 const text=body===undefined?null:JSON.stringify(body),call=http.request({host:'127.0.0.1',port,path:url,method,agent:false,headers:{Origin:origin,'X-Forwarded-For':ip,...(cookie?{Cookie:cookie}:{}),...(text?{'Content-Type':'application/json','Content-Length':Buffer.byteLength(text)}:{})}},response=>{let raw='';response.on('data',chunk=>raw+=chunk);response.on('end',()=>{let data=null;try{data=JSON.parse(raw)}catch{}resolve({status:response.statusCode,data,raw,cookie:(response.headers['set-cookie']||[]).map(value=>value.split(';')[0]).join('; '),headers:response.headers})})});
 call.on('error',reject);call.end(text||undefined);
});
let counter=0;const make=(ip,password='a-fine-long-pass-1')=>{const username='abuse'+(++counter)+nameTag();return request(ip,'','POST','/api/register',{email:username+'@example.test',username,displayName:'Abuse '+counter,password,birthday:'1990-01-01'}).then(response=>({...response,username,password}))};
const signIn=(ip,account,password=account.password)=>request(ip,'','POST','/api/login',{identifier:account.username,password});
const idOf=account=>sql('SELECT id FROM users WHERE username=?',account.username)[0].id;
const totp=secret=>{const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let bits='';for(const letter of secret)bits+=alphabet.indexOf(letter).toString(2).padStart(5,'0');const bytes=Buffer.from(bits.match(/.{8}/g).map(byte=>parseInt(byte,2))),counterBytes=Buffer.alloc(8);counterBytes.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));const mac=crypto.createHmac('sha1',bytes).update(counterBytes).digest(),at=mac[19]&15;return String((mac.readUInt32BE(at)&0x7fffffff)%1e6).padStart(6,'0')};
try{
 server=spawn(process.execPath,['server.js'],{cwd:root,env,windowsHide:true,stdio:['ignore','pipe','pipe']});server.stderr.on('data',chunk=>diagnostics+=chunk);
 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Startup timeout: '+diagnostics)),30000);server.once('exit',code=>reject(Error('Exited '+code+': '+diagnostics)));server.stdout.on('data',chunk=>{if(String(chunk).includes('server listening')){clearTimeout(timer);resolve()}})});
 const staff=await make('198.51.100.10');assert.equal(staff.status,201,staff.raw);sql('UPDATE users SET public_id=? WHERE id=?','900000000001',idOf(staff));
 assert.equal((await make('198.51.100.10','Password123')).status,400,'Easy passwords are turned down');

 // Somebody poking at the bot sign-in, as in the activity log.
 const {limit}=REFUSAL_LIMITS.visitor,statuses=[];for(let i=0;i<limit+3;i++)statuses.push((await request('203.0.113.50','','GET','/api/oauth2/users/@me')).status);
 assert.deepEqual([statuses[0],statuses[limit-1],statuses[limit]],[401,401,429]);
 const logged=sql("SELECT COUNT(*) AS n FROM platform_audit_log WHERE status=429")[0].n;assert.equal(logged,0,'Paused requests do not fill the activity log');
 assert.equal((await request('203.0.113.51','','GET','/api/oauth2/users/@me')).status,401);

 // Two-factor codes cannot be guessed when deleting or handing over a server.
 const owner=await make('198.51.100.20'),secret='JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP';const community=(await request('198.51.100.20',owner.cookie,'POST','/api/communities',{name:'Guess me'})).data.community;
 sql('UPDATE users SET totp_enabled=1,totp_secret=? WHERE id=?',secret,idOf(owner));const remove=totpCode=>request('198.51.100.20',owner.cookie,'DELETE','/api/communities/'+community.id,totpCode?{totpCode}:{});
 for(let i=0;i<4;i++)assert.equal((await remove()).status,401,'Asking without a code is not a guess');
 const right=totp(secret),wrong=right==='000000'?'000001':'000000';for(let i=0;i<5;i++)assert.equal((await remove(wrong)).status,401);
 assert.equal((await remove(totp(secret))).status,429,'Five wrong codes lock it, even for the right one');sql("DELETE FROM auth_failures");assert.equal((await remove(totp(secret))).status,204);

 // One connection, a few passwords on many accounts.
 const spray=name=>request('203.0.113.60','','POST','/api/login',{identifier:name,password:'x'});
 for(let i=0;i<3;i++)assert.equal((await spray('nobody'+i)).status,401);
 assert.equal(sql("UPDATE auth_failures SET count=39 WHERE key LIKE 'login-address:%' AND count=3").changes,1,'Counted per connection, whatever the account');
 assert.equal((await spray('nobody4')).status,401);const paused=await spray('nobody5');assert.equal(paused.status,429);assert.match(paused.data.error,/failed sign-in attempts. Try again in 60 minutes/);
 assert.equal((await signIn('203.0.113.60',staff)).status,429,'From there, even for a real account');assert.equal((await signIn('203.0.113.61',staff)).status,200,'but not from anywhere else');

 // Checking a list of usernames by signing up with them.
 const probe=(ip,username)=>request(ip,'','POST','/api/register',{email:'probe'+(++counter)+'@example.test',username,displayName:'Probe',password:'a-fine-long-pass-1',birthday:'1990-01-01'});
 for(let i=0;i<20;i++){const taken=await probe('203.0.113.70',staff.username);assert.equal(taken.status,409);assert.match(taken.data.error,/username is already in use/)}
 const free='probefree'+crypto.randomInt(1e6);assert.equal((await probe('203.0.113.70',staff.username)).status,429);assert.equal((await probe('203.0.113.70',free)).status,429,'A free name gets the same answer while paused');
 assert.equal((await probe('203.0.113.71',free)).status,201,'Nobody else is held up');

 // Banning concerns the account only: others on the same connection carry on, and new accounts can be made there.
 const home='192.0.2.10',family=await make(home),bad=await make(home);
 assert.equal((await request('198.51.100.10',staff.cookie,'POST',`/api/staff/users/${idOf(bad)}/moderation`,{action:'ban',reason:'Test'})).status,200);
 assert.equal((await request(home,bad.cookie,'GET','/api/dms')).status,401,'The banned account is signed out');const back=await signIn(home,bad);assert.equal((await request(home,back.cookie,'GET','/api/dms')).status,403);
 assert.equal((await signIn(home,family)).status,200);assert.equal((await make(home)).status,201);
 console.log('Abuse limits passed: refusal pauses, easy passwords, two-factor guesses, password spraying, username checking and bans.');
}finally{
 if(server&&server.exitCode===null){const exited=new Promise(resolve=>server.once('exit',resolve));server.kill();await exited}
 await fs.rm(data,{recursive:true,force:true,maxRetries:10,retryDelay:200});
}
