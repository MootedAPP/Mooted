// Pruning: who counts as away, roles, rank, permissions, the count shown first and the audit log.
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import Database from 'better-sqlite3';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'mooted-prune-'));
const port=await new Promise(resolve=>{const probe=net.createServer().listen(0,'127.0.0.1',()=>{const {port}=probe.address();probe.close(()=>resolve(port))})});
const server=spawn(process.execPath,['server.js'],{cwd:root,env:{...process.env,PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:dataDir,NODE_ENV:'test',RESEND_API_KEY:''},windowsHide:true,stdio:['ignore','pipe','pipe']});
let log='';server.stderr.on('data',data=>log+=data);
await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('server start timed out '+log)),30000);server.stdout.on('data',data=>{if(String(data).includes('listening')){clearTimeout(timer);resolve()}})});
const db=new Database(path.join(dataDir,'mooted.db')),ago=days=>new Date(Date.now()-days*864e5).toISOString();let next=0;
const account=(name,{seen=0,joined=200}={})=>{const id=Number(db.prepare('INSERT INTO users(email,username,display_name,password_hash,birthday,public_id) VALUES(?,?,?,?,?,?)').run(name+'@mooted.test',name,name,'x','2000-01-01',String(910000000000+ ++next)).lastInsertRowid),token=crypto.randomBytes(24).toString('hex');db.prepare('INSERT INTO sessions(user_id,token_hash,expires_at) VALUES(?,?,?)').run(id,crypto.createHash('sha256').update(token).digest('hex'),ago(-1));db.prepare('INSERT INTO user_last_seen(user_id,at) VALUES(?,?)').run(id,Date.now()-seen*864e5);return {id,joined,req:async(method,url,body)=>{const response=await fetch('http://127.0.0.1:'+port+url,{method,headers:{cookie:'mooted_session='+token,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});return {status:response.status,json:response.headers.get('content-type')?.includes('json')?await response.json():null}}}};
try{
 const owner=account('owner'),mod=account('mod'),kicker=account('kicker'),here=account('here',{seen:1}),week=account('week',{seen:10}),month=account('month',{seen:40}),fresh=account('fresh',{seen:40,joined:2}),fan=account('fan',{seen:100}),boss=account('boss',{seen:100}),all=[owner,mod,kicker,here,week,month,fresh,fan,boss];
 const place=Number(db.prepare("INSERT INTO communities(public_id,name,owner_id,invite_code) VALUES('820000000001','Club',?,'prunetest')").run(owner.id).lastInsertRowid);
 for(const one of all)db.prepare('INSERT INTO community_members(community_id,user_id,role,joined_at) VALUES(?,?,?,?)').run(place,one.id,one===owner?'owner':'member',ago(one.joined));
 const role=(name,position,permissions={})=>Number(db.prepare("INSERT INTO community_roles(community_id,name,color,permissions_json,position) VALUES(?,?,'',?,?)").run(place,name,JSON.stringify(permissions),position).lastInsertRowid),give=(who,id)=>db.prepare('INSERT INTO community_member_roles(community_id,user_id,role_id) VALUES(?,?,?)').run(place,who.id,id);
 role('@everyone',0,{viewChannel:true});const fans=role('Fans',1),mods=role('Mods',5,{kickMembers:true,manageCommunity:true}),kickers=role('Kickers',4,{kickMembers:true}),bosses=role('Bosses',9);give(fan,fans);give(mod,mods);give(kicker,kickers);give(boss,bosses);
 const url=`/api/communities/${place}/prune`,count=async(who,days,roles='')=>(await who.req('GET',`${url}?days=${days}&roles=${roles}`)).json.count;
 assert.equal((await kicker.req('GET',url+'?days=30')).status,403);assert.equal((await here.req('POST',url,{days:30,expected:9})).status,403);assert.equal((await owner.req('GET',url+'?days=1')).status,400);
 assert.equal(await count(mod,7),2,'not the new member, nor anyone with a role');assert.equal(await count(mod,30),1);assert.equal(await count(mod,30,fans),2);
 assert.equal(await count(mod,30,[fans,bosses]),2,'nobody above the moderator');assert.equal(await count(owner,30,[fans,bosses]),3);
 assert.equal((await mod.req('POST',url,{days:30,roles:[fans],expected:1})).status,409,'never more than was shown');assert.equal((await mod.req('POST',url,{days:30,roles:[fans]})).status,400);
 assert.deepEqual((await mod.req('POST',url,{days:30,roles:[fans],expected:2})).json,{removed:2});
 const left=db.prepare('SELECT user_id AS id FROM community_members WHERE community_id=?').all(place).map(row=>row.id);assert.ok(!left.includes(month.id)&&!left.includes(fan.id));assert.equal(left.length,all.length-2);
 const entries=db.prepare("SELECT details FROM community_audit_log WHERE action='MEMBER_PRUNE'").all();assert.equal(entries.length,1);assert.match(entries[0].details,/^2 members/);
 await week.req('GET','/api/communities');assert.equal(await count(mod,7),0,'opening Mooted counts as being here');
 console.log('Pruning passed');
}finally{db.close();await new Promise(resolve=>{server.once('exit',resolve);server.kill()});fs.rmSync(dataDir,{recursive:true,force:true,maxRetries:5,retryDelay:100})}
