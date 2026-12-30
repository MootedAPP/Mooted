// Personal notes: a one-person conversation on the DM system. Runs a real server on a throwaway data folder.
import {nameTag} from './name-tag.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import Database from 'better-sqlite3';
import sharp from 'sharp';
import {erasePersonalNotes} from '../src/personal-notes.js';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'mooted-personal-notes-'));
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

for(let i=0;i<120;i++){try{if((await fetch(origin+'/api/me')).status)break}catch{}await sleep(250)}
try{
  const ari=await new Client('ari').register(),bo=await new Client('bo').register();
  // Notes from the old version: a picture, a reply, a pin and a reaction.
  fs.mkdirSync(path.join(dataDir,'note-uploads'),{recursive:true});fs.writeFileSync(path.join(dataDir,'note-uploads','old.png'),tinyPng);
  const first=Number(run("INSERT INTO personal_notes(user_id,content,image_url,image_expires_at,pinned,reactions_json,created_at) VALUES(?,'Old note','/note-uploads/old.png','2099-01-01',1,'[\"👍\"]','2026-01-02 03:04:05')",ari.id).lastInsertRowid);
  run("INSERT INTO personal_notes(user_id,content,reply_to_id,created_at) VALUES(?,'Old reply',?,'2026-01-02 03:05:05')",ari.id,first);

  const opened=await ari.req('POST','/api/notes');assert.equal(opened.status,201);const id=opened.json.id;
  const again=await ari.req('POST','/api/notes');assert.deepEqual([again.status,again.json.id],[200,id],'one set of notes per person');
  const other=await bo.req('POST','/api/notes');assert.notEqual(other.json.id,id);
  const list=async()=>(await ari.req('GET',`/api/dms/${id}/messages`)).json.messages;
  let messages=await list();
  assert.deepEqual(messages.map(item=>item.content),['Old note','Old reply']);
  assert.equal(messages[0].pinned,true);assert.equal(messages[0].reactions[0].emoji,'👍');assert.equal(messages[1].replyToId,messages[0].id);assert.match(messages[0].createdAt,/^2026-01-02/);
  assert.equal(query('SELECT COUNT(*) n FROM personal_notes WHERE user_id=?',ari.id)[0].n,0);
  assert.equal((await ari.req('GET','/note-uploads/old.png')).status,200,'old pictures still open');
  assert.equal((await bo.req('GET','/note-uploads/old.png')).status,404,'and only for their owner');

  const entry=(await ari.req('GET','/api/dms')).json.conversations.find(item=>item.id===id);
  assert.deepEqual([entry.notes,entry.group,entry.name,entry.members.length,entry.unreadCount],[true,false,'Personal notes',1,0]);
  assert.ok(!(await bo.req('GET','/api/dms')).json.conversations.some(item=>item.id===id));
  assert.ok((await ari.req('GET','/api/forward-destinations')).json.destinations.some(item=>item.id===id&&item.name==='Personal notes'));

  const post=async(body)=>{const result=await ari.req('POST',`/api/dms/${id}/messages`,body);assert.equal(result.status,201,JSON.stringify(result.json));return result.json.id};
  const note=await post({content:'Buy <t:1796715496:F> clay 🎨'}),reply=await post({content:'And glaze',replyToId:note});
  assert.equal((await ari.req('PATCH','/api/dm-messages/'+note,{content:'Buy more clay'})).status,204);
  assert.equal((await ari.req('PATCH','/api/dm-messages/'+note,{pinned:true})).status,204);
  assert.equal((await ari.req('PUT',`/api/dm-messages/${reply}/reactions`,{emoji:'🎉'})).status,204);
  assert.equal((await ari.req('GET',`/api/dms/${id}/pins`)).json.messages.length,2);
  const upload=await ari.req('POST',`/api/dms/${id}/messages/image`,imageForm('A picture'));assert.equal(upload.status,201);
  assert.equal((await ari.req('POST',`/api/dms/${id}/messages/gif`,{url:'https://static.klipy.com/ii/a/b/c.gif'})).status,201);
  messages=await list();
  assert.ok(messages.some(item=>item.content==='Buy more clay'&&item.pinned));assert.equal(messages.find(item=>item.id===reply).reactions[0].emoji,'🎉');assert.ok(messages.some(item=>/^\/community-uploads\//.test(item.imageUrl)));
  const found=await ari.req('GET','/api/search/messages?scope=dms&q=glaze');assert.equal(found.status,200);assert.ok(JSON.stringify(found.json).includes('And glaze'),JSON.stringify(found.json).slice(0,300));
  assert.ok(!JSON.stringify((await bo.req('GET','/api/search/messages?scope=dms&q=glaze')).json).includes('And glaze'));
  assert.equal((await ari.req('POST',`/api/dm-messages/${reply}/forward`,{conversationId:id})).status,201);
  assert.equal((await ari.req('DELETE','/api/dm-messages/'+reply)).status,204);assert.ok(!(await list()).some(item=>item.id===reply));

  // Nobody else gets in, nobody can be added, and there is no one to call.
  for(const [method,url,body] of [['GET',`/api/dms/${id}/messages`],['GET',`/api/dms/${id}/pins`],['POST',`/api/dms/${id}/messages`,{content:'hi'}],['PATCH','/api/dm-messages/'+note,{pinned:false}],['PUT',`/api/dm-messages/${note}/reactions`,{emoji:'🎉'}]])assert.equal((await bo.req(method,url,body)).status,404,method+' '+url);
  assert.equal((await ari.req('POST',`/api/dms/${id}/members`,{userId:bo.id})).status,404);
  assert.equal((await ari.req('GET',`/api/dms/${id}/call`)).status,404);
  assert.ok((await ari.req('GET','/api/navigation/unread')).json.items.every(item=>item.id!==id||item.kind!=='dm'||item.unreadCount===0));

  const db=database();db.pragma('foreign_keys=ON');erasePersonalNotes(db,ari.id);db.close();
  assert.equal(query('SELECT COUNT(*) n FROM direct_messages WHERE conversation_id=?',id)[0].n,0);assert.equal(query('SELECT COUNT(*) n FROM direct_conversations WHERE id=?',id)[0].n,0);
  assert.equal((await bo.req('POST','/api/notes')).json.id,other.json.id,'other people keep theirs');
  assert.ok((await ari.req('POST','/api/notes')).status===201);
  console.log('Personal notes work and stay private.');
}catch(error){console.error(log.slice(-1500));throw error}finally{cleanup()}
process.exit(0);
