// Private chats: both people agree, only their devices can read, and nothing readable reaches the server. Real server, real encryption.
import {eraseAccountData} from '../src/account-data.js';
import {nameTag} from './name-tag.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import Database from 'better-sqlite3';
import {createPrivateChatEngine} from '../src/private-chat-engine.js';
import {PRIVATE_PLACEHOLDER} from '../src/private-chat-format.js';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'mooted-private-'));
const port=await new Promise(resolve=>{const probe=net.createServer().listen(0,'127.0.0.1',()=>{const {port}=probe.address();probe.close(()=>resolve(port))})}),origin=`http://127.0.0.1:${port}`;
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let server,log='';
const start=async flag=>{log='';server=spawn(process.execPath,['server.js'],{cwd:root,env:{...process.env,PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:dataDir,NODE_ENV:'',MOOTED_PRIVATE_CHATS:flag,KLIPY_API_KEY:'',RESEND_API_KEY:''},stdio:['ignore','pipe','pipe'],windowsHide:true});for(const stream of [server.stdout,server.stderr])stream.on('data',chunk=>log+=chunk);for(let i=0;i<150&&server.exitCode===null;i++){try{if((await fetch(origin+'/api/health')).ok)return}catch{}await sleep(200)}throw new Error('No start: '+log)};
const stop=async()=>{if(!server)return;const gone=new Promise(resolve=>server.once('exit',resolve));server.kill();await Promise.race([gone,sleep(5000)]);server=null};
class Device{
 constructor(person,cookie){this.person=person;this.cookie=cookie;const saved=new Map();this.sent=[];
  let turn=Promise.resolve();this.engine=createPrivateChatEngine({account:person.id,inMemory:true,exclusive:task=>turn=turn.catch(()=>{}).then(task),
   storage:{getItem:key=>saved.get(key)??null,setItem:(key,value)=>saved.set(key,String(value)),removeItem:key=>saved.delete(key)},
   request:async(url,body)=>{this.sent.push(JSON.stringify(body));const answer=await this.req('POST',url,body);if(answer.status>=400)throw Object.assign(Error(answer.body?.error||'status '+answer.status),{code:answer.body?.code});return answer.body}})}
 async req(method,url,body){const response=await this.ask(method,url,body),wait=Number(response.headers.get('x-mooted-message-rate-limit')||response.headers.get('retry-after'));if(response.status===429&&wait&&wait<=20){await sleep(wait*1000+100);return this.req(method,url,body)}const set=response.headers.getSetCookie().find(value=>value.startsWith('mooted_session='));if(set)this.cookie=set.split(';')[0];return {status:response.status,headers:response.headers,body:await response.json().catch(()=>null)}}
 async ask(method,url,body){return await fetch(origin+url,{method,headers:{Origin:origin,...(this.cookie?{Cookie:this.cookie}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body&&JSON.stringify(body)})}
 async say(id,peer,text,extra={}){const clientMessageId=crypto.randomUUID(),encrypted=await this.engine.lock(id,peer,clientMessageId,text);const made=await this.req('POST',`/api/dms/${id}/messages`,{encrypted,clientMessageId,...extra});assert.equal(made.status,201,JSON.stringify(made.body));return {...made.body,clientMessageId,locked:encrypted}}
 async read(id){const {messages}=(await this.req('GET',`/api/dms/${id}/messages`)).body,locked=messages.filter(message=>message.encrypted);return (await this.engine.unlockAll(locked)).map(result=>result.text??'!'+result.error)}
}
class Person{
 constructor(name){this.name=name}
 async register(){this.username=this.name+nameTag();this.password=crypto.randomUUID();const device=new Device({id:0},'');const made=await device.req('POST','/api/register',{email:this.username+'@example.test',username:this.username,displayName:this.name,password:this.password,birthday:'1990-01-01'});assert.equal(made.status,201,JSON.stringify(made.body)+log);this.id=made.body.user.id;this.first=new Device(this,device.cookie);return this}
 async signIn(){const device=new Device(this,'');const made=await device.req('POST','/api/login',{login:this.username,email:this.username,identifier:this.username,password:this.password});assert.equal(made.status,200,JSON.stringify(made.body));return device}
}
const person=name=>new Person(name).register();
let db;
try{
 await start('1');
 const ann=await person('Ann'),ben=await person('Ben'),cat=await person('Cat'),a=ann.first,b=ben.first,c=cat.first;
 db=new Database(path.join(dataDir,'mooted.db'));db.pragma('busy_timeout=5000');
 const befriend=db.prepare('INSERT INTO friendships(user_one_id,user_two_id) VALUES(?,?)');befriend.run(ann.id,ben.id);befriend.run(ann.id,cat.id);befriend.run(ben.id,cat.id);
 const open=async(from,to)=>(await from.req('POST','/api/dms',{userIds:[to.id]})).body.id,id=await open(a,ben);
 const privacy=async who=>(await who.req('GET','/api/dms')).body.conversations.find(item=>item.id===id).private;
 const turn=async(who,on)=>who.req('POST',`/api/dms/${id}/private`,{action:on?'on':'off',deviceId:on?await who.engine.prepare():undefined});

 // Normal messages work as before, and one person alone cannot make the chat private.
 assert.equal((await a.req('POST',`/api/dms/${id}/messages`,{content:'before we were private'})).status,201);
 assert.equal((await privacy(a)).state,'off');
 assert.equal((await turn(a,true)).body.state,'asked');assert.equal((await turn(a,true)).body.state,'asked');
 assert.deepEqual(await privacy(b),{state:'asked',by:ann.id});
 assert.equal((await a.req('POST',`/api/dms/${id}/messages`,{content:'still readable'})).status,201);
 assert.equal((await turn(b,true)).body.state,'on');

 // Both can read, in both directions, and so can the person who wrote it.
 const secret='the spare key is under the blue pot',answer='brilliant, see you at eight';
 const first=await a.say(id,ben.id,secret);await b.say(id,ann.id,answer,{replyToId:first.id});
 assert.deepEqual(await b.read(id),[secret,answer]);assert.deepEqual(await a.read(id),[secret,answer]);
 assert.equal((await a.req('GET',`/api/dms/${id}/messages`)).body.messages.at(-1).replyEncrypted,JSON.stringify(first.locked));

 // Edits are locked too, and a locked message never becomes a readable one.
 const newer='the spare key is under the red pot now',edited=await a.engine.lock(id,ben.id,first.clientMessageId,newer);
 assert.equal((await a.req('PATCH','/api/dm-messages/'+first.id,{content:'readable'})).status,400);
 assert.equal((await b.req('PATCH','/api/dm-messages/'+first.id,{encrypted:edited})).status,403);
 assert.equal((await a.req('PATCH','/api/dm-messages/'+first.id,{encrypted:edited})).status,204);
 assert.deepEqual(await b.read(id),[newer,answer]);

 // Every way of putting readable text into the chat is refused.
 const plain=async(url,body,who=b)=>{const made=await who.req('POST',url,body);assert.equal(made.status,409,url+' '+JSON.stringify(made.body));assert.equal(made.body.code,'PRIVATE_CHAT')};
 await plain(`/api/dms/${id}/messages`,{content:'oops'});await plain(`/api/dms/${id}/messages/gif`,{url:'https://static.klipy.com/x.gif'});await plain(`/api/dms/${id}/messages/sticker`,{stickerId:1});
 await plain(`/api/dms/${id}/interactions`,{applicationId:'x',name:'y'});await plain(`/api/dm-messages/${first.id}/forward`,{conversationId:id});
 const other=await open(a,cat),normal=(await a.req('POST',`/api/dms/${other}/messages`,{content:'normal'})).body.id;await plain(`/api/dm-messages/${normal}/forward`,{conversationId:id},a);
 assert.throws(()=>db.prepare('INSERT INTO direct_messages(conversation_id,user_id,content) VALUES(?,?,?)').run(id,ann.id,'straight in'),/private/);
 for(const encrypted of ['text',{algorithm:'m.megolm.v1.aes-sha2',ciphertext:'plain words here',session_id:'x'.repeat(43)},{algorithm:'none',ciphertext:'abc',session_id:'x'.repeat(43)}])assert.equal((await b.req('POST',`/api/dms/${id}/messages`,{encrypted,clientMessageId:crypto.randomUUID()})).status,400);
 assert.equal((await a.req('POST',`/api/dms/${other}/messages`,{encrypted:first.locked,clientMessageId:crypto.randomUUID()})).status,409);

 // Someone else gets no keys, cannot send envelopes, and cannot read the messages.
 await c.engine.prepare();
 const theirs=(await c.req('POST','/api/private/keys/query',{device_keys:{[`@${ann.id}:mooted`]:[],[`@${cat.id}:mooted`]:[]}})).body.device_keys;assert.deepEqual(Object.keys(theirs),[`@${cat.id}:mooted`]);
 assert.equal((await c.req('GET',`/api/dms/${id}/messages`)).status,404);assert.equal((await c.req('POST',`/api/dms/${id}/private`,{action:'off'})).status,404);
 const row=db.prepare('SELECT conversation_id AS conversationId,user_id AS userId,client_message_id AS clientMessageId,encrypted_json AS encrypted FROM direct_messages WHERE id=?').get(first.id);
 assert.deepEqual(await c.engine.unlockAll([row]),[{error:'missing'}]);
 const annDevice=db.prepare('SELECT device_id AS id FROM private_devices WHERE user_id=?').get(ann.id).id;
 assert.equal((await c.req('POST','/api/private/sync',{deviceId:annDevice})).body.code,'UNKNOWN_DEVICE');
 await c.req('POST','/api/private/envelopes',{deviceId:db.prepare('SELECT device_id AS id FROM private_devices WHERE user_id=?').get(cat.id).id,type:'m.room.encrypted',messages:{[`@${ann.id}:mooted`]:{[annDevice]:{a:1}}}});
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM private_envelopes WHERE sender_id=?').get(cat.id).n,0);

 // The server cannot pass a message off as someone else's, move it, or show it twice as a new one.
 const seen=await b.engine.unlockAll([{...row,userId:ben.id},{...row,conversationId:id+1},{...row,clientMessageId:crypto.randomUUID()},row]);
 assert.ok(seen.slice(0,3).every(result=>result.error),JSON.stringify(seen));assert.equal(seen[3].text,newer);

 // A second device reads what is sent after it signs in, on both sides, but not what came before.
 const b2=await ben.signIn();await b2.engine.prepare();
 const third=await a.say(id,ben.id,'hello both of you');assert.deepEqual(await b2.read(id),['!missing','!missing','hello both of you']);assert.equal((await b.read(id)).at(-1),'hello both of you');
 await b2.say(id,ann.id,'from my phone');assert.equal((await a.read(id)).at(-1),'from my phone');assert.equal((await b.read(id)).at(-1),'from my phone');
 // Signed out: that device is left out of new messages. The other one still works.
 await b2.req('POST','/api/logout');await a.say(id,ben.id,'only your computer now');assert.equal((await b.read(id)).at(-1),'only your computer now');
 const last=db.prepare('SELECT conversation_id AS conversationId,user_id AS userId,client_message_id AS clientMessageId,encrypted_json AS encrypted FROM direct_messages ORDER BY id DESC LIMIT 1').get();
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM private_devices d JOIN sessions s ON s.id=d.session_id WHERE d.user_id=?').get(ben.id).n,1);assert.ok(last.encrypted);
 // A device the server forgot starts again and keeps what it could already read.
 db.prepare('DELETE FROM private_devices WHERE user_id=?').run(ben.id);
 assert.deepEqual(await b.read(id),[newer,answer,'hello both of you','from my phone','only your computer now']);
 await a.say(id,ben.id,'welcome back');assert.equal((await b.read(id)).at(-1),'welcome back');

 // Photos and other files: locked before they leave, listed inside the message, and gone when it is deleted.
 const picture=crypto.randomBytes(70_000),send=async(who,where,data)=>{const made=await fetch(origin+'/api/private/files/'+where,{method:'POST',headers:{Origin:origin,Cookie:who.cookie,'Content-Type':'application/octet-stream'},body:data});return {status:made.status,body:await made.json()}};
 const sealed=await a.engine.lockFile(picture),stored=await send(a,id,sealed.data);assert.equal(stored.status,201,JSON.stringify(stored.body));
 assert.equal((await send(c,id,sealed.data)).status,404);assert.equal((await send(a,other,sealed.data)).status,409);assert.equal((await send(a,id,Buffer.alloc(11*1024*1024))).status,413);
 const photo={url:stored.body.url,info:sealed.info,type:'image/png',name:'holiday-secret-name.png',width:40,height:30},cid=crypto.randomUUID();
 const withPhoto=await a.engine.lock(id,ben.id,cid,{body:'look at this caption',files:[photo,{...photo,type:'text/html',name:'page.html'},{...photo,url:'https://example.com/x'}],gif:'https://evil.example/x.gif'});
 assert.equal((await b.req('POST',`/api/dms/${id}/messages`,{encrypted:withPhoto,clientMessageId:cid,files:[photo.url]})).status,400,'Someone else’s file');
 const posted=await a.req('POST',`/api/dms/${id}/messages`,{encrypted:withPhoto,clientMessageId:cid,files:[photo.url]});assert.equal(posted.status,201,JSON.stringify(posted.body));
 const got=(await b.req('GET',`/api/dms/${id}/messages`)).body.messages.at(-1),[inside]=await b.engine.unlockAll([got]);
 assert.equal(inside.text,'look at this caption');assert.deepEqual(inside.files,[photo],'Web pages and outside addresses are dropped');assert.equal(inside.gif,undefined);
 const download=async()=>fetch(origin+photo.url,{headers:{Cookie:b.cookie}}),bytes=new Uint8Array(await (await download()).arrayBuffer());
 assert.ok(!Buffer.from(bytes).equals(picture));assert.ok(Buffer.from(await b.engine.unlockFile(bytes,inside.files[0].info)).equals(picture));
 bytes[9]^=1;await assert.rejects(b.engine.unlockFile(bytes,inside.files[0].info));
 assert.equal((await a.req('DELETE','/api/dm-messages/'+got.id)).status,204);assert.equal(db.prepare('SELECT COUNT(*) AS n FROM discarded_uploads WHERE url=?').get(photo.url).n,1);
 assert.equal((await send(a,id,sealed.data)).status,201);assert.equal(db.prepare('SELECT COUNT(*) AS n FROM private_unsent_files').get().n,1);

 // Searching happens on the device, from the full history. The server's own search has nothing to say about these.
 const history=(await b.req('GET',`/api/dms/${id}/private-history`)).body;assert.equal(history.more,false);assert.ok((await b.engine.unlockAll(history.messages.filter(item=>item.encrypted))).some(item=>item.text==='from my phone'));
 assert.equal((await c.req('GET',`/api/dms/${id}/private-history`)).status,404);
 assert.equal((await b.req('GET','/api/search/messages?q=Private%20message&scope=conversation&conversationId='+id)).body.total,0);

 // Recovery: a new device cannot read the past until it has the code. A wrong code, and the server's copies alone, open nothing.
 assert.equal(await b.engine.recovery(),'none');const code=await b.engine.makeRecovery();assert.match(code,/^([0-9A-Z]{5} ){10}[0-9A-Z]{5}$/);assert.equal(await b.engine.recovery(),'on');
 await a.say(id,ben.id,'sent after the code was made');await b.read(id);
 const b3=await ben.signIn();assert.equal(await b3.engine.recovery(),'elsewhere');assert.ok((await b3.read(id)).every(text=>text==='!missing'));
 await assert.rejects(b3.engine.recover(code.slice(0,-1)+(code.endsWith('0')?'1':'0')),{code:'WRONG_CODE'});await assert.rejects(b3.engine.recover('hello'),{code:'WRONG_CODE'});
 assert.ok(await b3.engine.recover(code.toLowerCase().replaceAll(' ','-'))>0);
 assert.deepEqual(await b3.read(id),await b.read(id));assert.ok((await b3.read(id)).every(text=>!text.startsWith('!')));assert.equal(await b3.engine.recovery(),'on');
 // A new code replaces the old one everywhere.
 const second=await b3.engine.makeRecovery();assert.equal(await b.engine.recovery(),'elsewhere');await assert.rejects(b.engine.recover(code),{code:'WRONG_CODE'});await b.engine.recover(second);assert.equal(await b.engine.recovery(),'on');

 // Safety check: both people see the same numbers. After comparing, a device nobody mentioned stops messages until it is looked at.
 const [mine,yours]=[await a.engine.safety(ben.id),await b.engine.safety(ann.id)];assert.match(mine.code,/^(\d{5} ){11}\d{5}$/);assert.equal(mine.code,yours.code);
 assert.equal(mine.changed,true,'New devices are pointed out');await a.engine.acceptDevices(ben.id,true,mine.code);assert.deepEqual(await a.engine.safety(ben.id),{code:mine.code,checked:true,changed:false,mine:false,theirs:false});
 const b4=await ben.signIn();await b4.engine.prepare();await assert.rejects(a.say(id,ben.id,'who else is here'),{code:'NEW_DEVICE'});
 const after=await a.engine.safety(ben.id);assert.equal(after.theirs,true);assert.notEqual(after.code,mine.code);await assert.rejects(a.engine.acceptDevices(ben.id,true,mine.code),{code:'CODE_CHANGED'});
 await a.engine.acceptDevices(ben.id,false,after.code);await a.say(id,ben.id,'all of us now');assert.equal((await b4.read(id)).at(-1),'all of us now');

 // A report carries what the reporter's app showed, clearly marked, for that chat only.
 const reported=(await b.req('GET',`/api/dms/${id}/messages`)).body.messages.at(-1),report=await b.req('POST','/api/reports',{directMessageId:reported.id,category:'harassment',includeContext:false,revealed:[{id:reported.id,text:'REPORTED words'},{id:normal,text:'someone else’s chat'}]});
 assert.equal(report.status,201,JSON.stringify(report.body));const kept=db.prepare('SELECT message_snapshot AS text,context_json AS around FROM reports WHERE id=?').get(report.body.id);
 assert.match(kept.text,/^\[Private message as shown by.*\] REPORTED words$/);assert.ok(!kept.around.includes('someone else'));

 // Notifications, the message list, reports and downloads only have the placeholder.
 assert.equal((await b.req('GET','/api/dms')).body.conversations.find(item=>item.id===id).lastMessage.content,PRIVATE_PLACEHOLDER);
 // Nothing that was locked can be found in what was sent to the server, in its database files, or in its log.
 const words=['blue pot','red pot','see you at eight','both of you','from my phone','only your computer','welcome back','secret-name','this caption','code was made','all of us now',code,code.replaceAll(' ',''),second];
 db.pragma('wal_checkpoint(FULL)');
 const everything=[a,b,b2,c].flatMap(device=>device.sent).join('\n')+log+fs.readdirSync(dataDir).filter(name=>name.startsWith('mooted.db')).map(name=>fs.readFileSync(path.join(dataDir,name)).toString('latin1')).join('');
 for(const word of words)assert.ok(!everything.includes(word),'Readable on the server: '+word);
 assert.ok(everything.includes('still readable'),'The search itself must work');

 // Asking sends the other person one official Mooted message. Saying no takes it away, asking again straight after does not send another,
 // and someone who muted the chat gets none.
 const fay=await person('Fay'),gus=await person('Gus');befriend.run(fay.id,gus.id);const asked=await open(fay.first,gus),ask=async(who,on)=>who.req('POST',`/api/dms/${asked}/private`,{action:on?'on':'off',deviceId:await who.engine.prepare()});
 const notices=user=>db.prepare("SELECT dm.content FROM direct_messages dm JOIN direct_conversation_members m ON m.conversation_id=dm.conversation_id WHERE m.user_id=? AND dm.user_id=(SELECT id FROM users WHERE bot_verified=2)").all(user.id).map(row=>row.content),unread=async()=>(await gus.first.req('GET','/api/dms')).body.conversations.reduce((total,item)=>total+item.unreadCount,0);
 await gus.first.req('PATCH',`/api/dms/${asked}`,{muted:true});await ask(fay.first,true);assert.deepEqual(notices(gus),[]);await ask(fay.first,false);await gus.first.req('PATCH',`/api/dms/${asked}`,{muted:false});
 await ask(fay.first,true);await ask(fay.first,true);assert.equal(notices(gus).length,1);assert.match(notices(gus)[0],new RegExp(`^\\*\\*@\\w+\\*\\* wants to make your chat private.*pushDm=${asked}\\)`,'s'));assert.equal(await unread(),1);assert.deepEqual(notices(fay),[]);
 await ask(gus.first,false);assert.deepEqual(notices(gus),[]);assert.equal(await unread(),0);
 assert.equal((await ask(fay.first,true)).body.state,'asked');assert.deepEqual(notices(gus),[]);assert.equal((await ask(gus.first,true)).body.state,'on');
 // Once it is on, both get one official message with a link for an hour, and no code. Turning it on again replaces it.
 const linkFor=new RegExp(`now private.*pushDm=${asked}&recovery=(\\d+)\\)`,'s'),told=()=>{for(const [user,other] of [[fay,gus],[gus,fay]]){const [text,...more]=notices(user);assert.deepEqual(more,[]);const until=Number(text.match(linkFor)?.[1]);assert.ok(until>Date.now()+59*60000&&until<=Date.now()+60*60000+1000,text);assert.ok(text.includes('@'+db.prepare('SELECT username FROM users WHERE id=?').get(other.id).username))}};
 told();await ask(fay.first,false);await ask(gus.first,true);assert.equal((await ask(fay.first,true)).body.state,'on');told();
 // Someone whose code is older than an hour is told it still works, without a link.
 const fayCode=await fay.first.engine.makeRecovery();db.prepare("UPDATE private_backups SET created_at=datetime('now','-2 hours') WHERE user_id=?").run(fay.id);await ask(fay.first,false);await ask(fay.first,true);await ask(gus.first,true);
 assert.match(notices(fay)[0],/already have works/);assert.doesNotMatch(notices(fay)[0],/recovery=/);assert.match(notices(gus)[0],linkFor);assert.ok(!db.prepare('SELECT group_concat(content) AS text FROM direct_messages').get().text.includes(fayCode.slice(0,11)));

 // Harder days. Both write their very first messages at the same moment, and everything still opens on both sides.
 const dan=await person('Dan'),eve=await person('Eve'),x=dan.first,y=eve.first;befriend.run(dan.id,eve.id);const pair=await open(x,eve),make=async(who,on)=>who.req('POST',`/api/dms/${pair}/private`,{action:on?'on':'off',deviceId:await who.engine.prepare()});
 await make(x,true);assert.equal((await make(y,true)).body.state,'on');
 const lines=name=>[1,2,3,4].map(number=>`${name} line ${number}`);await Promise.all([...lines('dan').map(line=>x.say(pair,eve.id,line)),...lines('eve').map(line=>y.say(pair,dan.id,line))]);
 for(const device of [x,y])assert.deepEqual((await device.read(pair)).sort(),[...lines('dan'),...lines('eve')].sort());
 // The answer got lost, so the app sends the same message again: it appears once.
 const twice=crypto.randomUUID(),again={encrypted:await x.engine.lock(pair,eve.id,twice,'only once'),clientMessageId:twice},ids=[];for(let round=0;round<2;round++)ids.push((await x.req('POST',`/api/dms/${pair}/messages`,again)).body.id);
 assert.equal(ids[0],ids[1]);assert.equal((await y.read(pair)).filter(text=>text==='only once').length,1);
 // The longest message, all emoji. A file cannot be used by two messages, and too many files are refused.
 const long='😀'.repeat(2000);await x.say(pair,eve.id,long);assert.equal((await y.read(pair)).at(-1),long);
 const once=(await send(x,pair,sealed.data)).body.url;await x.say(pair,eve.id,{body:'',files:[{...photo,url:once}]},{files:[once]});
 for(const files of [[once],Array.from({length:31},(_,index)=>'/x'+index)]){const clientMessageId=crypto.randomUUID();assert.equal((await x.req('POST',`/api/dms/${pair}/messages`,{encrypted:await x.engine.lock(pair,eve.id,clientMessageId,'x'),clientMessageId,files})).status,400)}
 // All of Eve's one-time keys are used up: a new device can still reach her with her spare key.
 db.prepare('DELETE FROM private_one_time_keys WHERE user_id=?').run(eve.id);const x2=await dan.signIn();await x2.engine.prepare();await x2.say(pair,eve.id,'with the spare key');assert.equal((await y.read(pair)).at(-1),'with the spare key');
 // A damaged envelope closes the messages it was for, and nothing else.
 const y2=await eve.signIn();await y2.engine.prepare();await x.say(pair,eve.id,'the key to this got damaged');db.prepare("UPDATE private_envelopes SET content_json=replace(content_json,'\"body\":\"','\"body\":\"AAAA') WHERE user_id=?").run(eve.id);
 assert.equal((await y2.read(pair)).at(-1),'!missing');assert.equal((await y.read(pair)).at(-1),'the key to this got damaged');
 // The server restarts in the middle. Turning it off and on again keeps old private messages readable.
 const beforeStop=await y.read(pair);await stop();await start('1');assert.deepEqual(await y.read(pair),beforeStop);
 assert.equal((await make(y,false)).body.state,'off');assert.equal((await y.req('POST',`/api/dms/${pair}/messages`,{content:'readable for now'})).status,201);await make(x,true);assert.equal((await make(y,true)).body.state,'on');
 await x.say(pair,eve.id,'private again');assert.deepEqual(await y.read(pair),[...beforeStop,'private again']);
 // Blocked: no messages and no files.
 assert.ok((await y.req('POST',`/api/users/${dan.id}/block`)).status<300);const blockedId=crypto.randomUUID();
 assert.equal((await x.req('POST',`/api/dms/${pair}/messages`,{encrypted:again.encrypted,clientMessageId:blockedId})).status,403);assert.equal((await send(x,pair,sealed.data)).status,403);

 // Someone deletes their account: their private messages, files, keys and backup go. The other person keeps their own messages.
 await x.engine.makeRecovery();const eveLines=(await y.read(pair)).filter(text=>text?.startsWith?.('eve line')).length;assert.equal(eveLines,4);
 assert.ok(db.prepare("SELECT 1 FROM direct_messages WHERE user_id=? AND encrypted_json<>'' AND attachments_json<>'[]'").get(dan.id));
 eraseAccountData(db,db.prepare('SELECT * FROM users WHERE id=?').get(dan.id),Object.fromEntries(['uploads','note-uploads','community-uploads'].map(name=>[name,path.join(dataDir,name)])),()=>crypto.randomInt(1e11,9e11).toString());
 assert.equal(db.prepare("SELECT COUNT(*) AS n FROM direct_messages WHERE conversation_id=? AND encrypted_json<>'' AND user_id<>?").get(pair,eve.id).n,0);
 for(const table of ['private_devices','private_one_time_keys','private_backups','private_backup_keys'])assert.equal(db.prepare('SELECT COUNT(*) AS n FROM '+table+' WHERE user_id=?').get(dan.id).n,0,table);
 assert.ok(db.prepare('SELECT 1 FROM discarded_uploads WHERE url=?').get(once)||!fs.existsSync(path.join(dataDir,once.slice(1))));
 assert.equal((await y.read(pair)).filter(text=>text?.startsWith?.('eve line')).length,eveLines);

 // Either person can turn it off, and it says who did.
 assert.deepEqual((await b.req('POST',`/api/dms/${id}/private`,{action:'off'})).body,{state:'off',by:ben.id});assert.deepEqual(await privacy(a),{state:'off',by:ben.id});
 assert.equal((await a.req('POST',`/api/dms/${id}/messages`,{encrypted:third.locked,clientMessageId:crypto.randomUUID()})).body.code,'PRIVATE_CHAT_OFF');
 assert.equal((await a.req('POST',`/api/dms/${id}/messages`,{content:'normal again'})).status,201);
 // Saying no to a request leaves no trace.
 await turn(a,true);assert.deepEqual((await b.req('POST',`/api/dms/${id}/private`,{action:'off'})).body,{state:'off',by:null});
 const group=(await a.req('POST','/api/dms',{userIds:[ben.id,cat.id],group:true})).body.id;assert.equal((await a.req('POST',`/api/dms/${group}/private`,{action:'on',deviceId:await a.engine.prepare()})).status,400);
 assert.match((await a.req('GET','/api/me')).headers.get('content-security-policy'),/script-src 'self' 'wasm-unsafe-eval';/);

 // Switched off on the server: no routes, no extra script permission, and those chats take normal messages.
 await turn(a,true);await turn(b,true);db.close();db=null;await stop();await start('');
 assert.equal(await privacy(a),undefined);assert.equal((await a.req('POST','/api/private/sync',{})).status,404);
 assert.match((await a.req('GET','/api/me')).headers.get('content-security-policy'),/script-src 'self';/);
 assert.equal((await a.req('POST',`/api/dms/${id}/messages`,{content:'back to normal'})).status,201);
 console.log('Private chats passed.');
}catch(error){console.error(log.slice(-1500));throw error}
finally{db?.close();await stop();fs.rmSync(dataDir,{recursive:true,force:true,maxRetries:5,retryDelay:200})}
process.exit();
