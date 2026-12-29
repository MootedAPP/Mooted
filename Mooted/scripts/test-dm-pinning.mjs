// Pinned conversations stay on top, in the order they were pinned, for the person who pinned them only.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import Database from 'better-sqlite3';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'mooted-dmpin-'));
const port=await new Promise(resolve=>{const probe=net.createServer().listen(0,'127.0.0.1',()=>{const {port}=probe.address();probe.close(()=>resolve(port))})}),origin=`http://127.0.0.1:${port}`,sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const server=spawn(process.execPath,['server.js'],{cwd:root,env:{...process.env,PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:dataDir,NODE_ENV:'',KLIPY_API_KEY:'',RESEND_API_KEY:''},stdio:['ignore','pipe','pipe'],windowsHide:true});
let log='',db;for(const stream of [server.stdout,server.stderr])stream.on('data',chunk=>log+=chunk);
const person=async name=>{let cookie='';const req=async(method,url,body)=>{const response=await fetch(origin+url,{method,headers:{Origin:origin,...(cookie?{Cookie:cookie}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body&&JSON.stringify(body)});const set=response.headers.getSetCookie().find(value=>value.startsWith('mooted_session='));if(set)cookie=set.split(';')[0];return {status:response.status,body:await response.json().catch(()=>null)}};const made=await req('POST','/api/register',{email:name+'@example.test',username:name,displayName:name,password:crypto.randomUUID(),birthday:'1990-01-01'});assert.equal(made.status,201,JSON.stringify(made.body)+log);return {id:made.body.user.id,req}};
try{
 for(let i=0;i<150;i++){try{if((await fetch(origin+'/api/health')).ok)break}catch{}await sleep(200)}
 const me=await person('Middle'),others=[];for(const name of ['First','Second','Third','Fourth'])others.push(await person(name));
 db=new Database(path.join(dataDir,'mooted.db'));db.pragma('busy_timeout=5000');const ids=[];
 others.forEach((other,index)=>{const id=Number(db.prepare('INSERT INTO direct_conversations(name,is_group,owner_id,updated_at) VALUES(?,0,?,?)').run('',me.id,`2026-01-0${index+1} 10:00:00`).lastInsertRowid);for(const user of [me.id,other.id])db.prepare("INSERT INTO direct_conversation_members(conversation_id,user_id,request_state) VALUES(?,?,'accepted')").run(id,user);ids.push(id)});
 const [a,b,c,d]=ids,order=async who=>(await who.req('GET','/api/dms')).body.conversations.map(item=>item.id),pin=(who,id,pinned)=>who.req('PATCH','/api/dms/'+id,{pinned});
 assert.deepEqual(await order(me),[d,c,b,a]);
 assert.equal((await pin(me,b,true)).status,204);await sleep(5);assert.equal((await pin(me,a,true)).status,204);assert.deepEqual(await order(me),[b,a,d,c],'pinned first, in the order they were pinned');
 await pin(me,b,true);assert.deepEqual(await order(me),[b,a,d,c],'pinning again changes nothing');
 assert.ok((await others[2].req('POST',`/api/dms/${c}/messages`,{content:'hello'})).status<300);assert.deepEqual(await order(me),[b,a,c,d],'a new message does not pass the pins');
 assert.equal((await others[1].req('GET','/api/dms')).body.conversations[0].pinnedAt,'','the other person has their own pins');
 assert.equal((await pin(others[0],b,true)).status,404);assert.equal((await pin(me,a,'yes')).status,400);
 await pin(me,b,false);assert.deepEqual(await order(me),[a,c,d,b]);
 assert.equal((await me.req('DELETE','/api/dms/'+a)).status,204);assert.deepEqual(await order(me),[c,d,b]);await others[0].req('POST',`/api/dms/${a}/messages`,{content:'back'});assert.equal((await me.req('GET','/api/dms')).body.conversations.find(item=>item.id===a).pinnedAt,'','closing a chat unpins it');
 console.log('Pinned conversations passed.');
}finally{db?.close();const gone=new Promise(resolve=>server.once('exit',resolve));server.kill();await Promise.race([gone,sleep(5000)]);fs.rmSync(dataDir,{recursive:true,force:true,maxRetries:10,retryDelay:200})}
