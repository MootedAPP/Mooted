// Direct message folders: kept on the account, only for the person who made them, with each chat in one folder at most.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import Database from 'better-sqlite3';
import {moveChat,moveDmFolder,normaliseDmFolders,saveDmFolder} from '../src/dm-folders.js';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'mooted-dmfold-'));
const port=await new Promise(resolve=>{const probe=net.createServer().listen(0,'127.0.0.1',()=>{const {port}=probe.address();probe.close(()=>resolve(port))})}),origin=`http://127.0.0.1:${port}`,sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const server=spawn(process.execPath,['server.js'],{cwd:root,env:{...process.env,PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:dataDir,NODE_ENV:'',KLIPY_API_KEY:'',RESEND_API_KEY:''},stdio:['ignore','pipe','pipe'],windowsHide:true});
let log='',db;for(const stream of [server.stdout,server.stderr])stream.on('data',chunk=>log+=chunk);
const person=async name=>{let cookie='';const req=async(method,url,body)=>{const response=await fetch(origin+url,{method,headers:{Origin:origin,...(cookie?{Cookie:cookie}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body&&JSON.stringify(body)});const set=response.headers.getSetCookie().find(value=>value.startsWith('mooted_session='));if(set)cookie=set.split(';')[0];return {status:response.status,body:await response.json().catch(()=>null)}};const made=await req('POST','/api/register',{email:name+'@example.test',username:name,displayName:name,password:crypto.randomUUID(),birthday:'1990-01-01'});assert.equal(made.status,201,JSON.stringify(made.body)+log);return {id:made.body.user.id,req}};
try{
 for(let i=0;i<150;i++){try{if((await fetch(origin+'/api/health')).ok)break}catch{}await sleep(200)}
 const me=await person('Middle'),others=[];for(const name of ['First','Second','Third','Fourth'])others.push(await person(name));
 db=new Database(path.join(dataDir,'mooted.db'));db.pragma('busy_timeout=5000');const ids=[];
 others.forEach((other,index)=>{const id=Number(db.prepare('INSERT INTO direct_conversations(name,is_group,owner_id,updated_at) VALUES(?,0,?,?)').run('',me.id,`2026-01-0${index+1} 10:00:00`).lastInsertRowid);for(const user of [me.id,other.id])db.prepare("INSERT INTO direct_conversation_members(conversation_id,user_id,request_state) VALUES(?,?,'accepted')").run(id,user);ids.push(id)});
 const [a,b,c,d]=ids,save=(who,folders)=>who.req('PUT','/api/me/dm-folders',{folders}),folders=async who=>(await who.req('GET','/api/dms')).body.folders;
 assert.deepEqual(await folders(me),[],'nobody starts with folders');
 const one={id:'one',name:'  Close   friends ',chats:[a,b,b]},two={id:'two',name:'',chats:[b,c,999999,'x',-1]};
 assert.equal((await save(me,[one,two,{id:'one',name:'Copy',chats:[d]},{id:'no spaces allowed',name:'Bad',chats:[]}])).status,200);
 assert.deepEqual(await folders(me),[{id:'one',name:'Close friends',chats:[a,b]},{id:'two',name:'New folder',chats:[c]}],'names are tidied, each chat is kept once, and only your own chats');
 assert.deepEqual(await folders(others[0]),[],'the other person has their own folders');
 await save(others[0],[{id:'mine',name:'Mine',chats:[a,b]}]);assert.deepEqual(await folders(others[0]),[{id:'mine',name:'Mine',chats:[a]}],'a chat you are not in cannot be added');
 assert.equal((await save(me,'nope')).status,400);assert.equal((await save(me,Array(101).fill(one))).status,400);assert.equal((await fetch(origin+'/api/me/dm-folders',{method:'PUT',headers:{Origin:origin,'Content-Type':'application/json'},body:'{"folders":[]}'})).status,401);
 assert.equal((await me.req('DELETE','/api/dms/'+a)).status,204);await others[0].req('POST',`/api/dms/${a}/messages`,{content:'back'});assert.ok((await folders(me))[0].chats.includes(a),'a closed chat comes back to its folder');
 await save(me,Array.from({length:40},(_,index)=>({id:'f'+index,name:'n'.repeat(99),chats:[]})));const many=await folders(me);assert.equal(many.length,25);assert.equal(many[0].name.length,40);
 await save(me,[]);assert.deepEqual(await folders(me),[]);assert.equal((await me.req('GET','/api/dms')).body.conversations.length,4,'removing folders keeps the chats');

 const base=normaliseDmFolders([{id:'x',name:'X',chats:[1,2]},{id:'y',name:'Y',chats:[3]}]);
 assert.deepEqual(moveChat(base,1,'y').map(item=>item.chats),[[2],[3,1]]);assert.deepEqual(moveChat(base,1,'').map(item=>item.chats),[[2],[3]]);assert.equal(moveChat(base,1,'x'),base);assert.equal(moveChat(base,9,''),base);
 assert.deepEqual(saveDmFolder(base,{id:'z',name:'Z',chats:[2,3]}).map(item=>item.chats),[[1],[],[2,3]]);assert.deepEqual(saveDmFolder(base,{id:'x',name:'New',chats:[3]}),[{id:'x',name:'New',chats:[3]},{id:'y',name:'Y',chats:[]}]);
 assert.deepEqual(moveDmFolder(base,'y',0).map(item=>item.id),['y','x']);assert.equal(moveDmFolder(base,'x',5),base);
 console.log('Direct message folders passed.');
}finally{db?.close();const gone=new Promise(resolve=>server.once('exit',resolve));server.kill();await Promise.race([gone,sleep(5000)]);fs.rmSync(dataDir,{recursive:true,force:true,maxRetries:10,retryDelay:200})}
