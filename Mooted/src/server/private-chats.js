// Private one-to-one chats. Messages are locked on the sender's device and only the devices of the two people can open
// them. This server keeps the devices' public keys, passes sealed envelopes between devices, and stores locked text.
// Off unless MOOTED_PRIVATE_CHATS=1.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {pipeline} from 'node:stream/promises';
import {Transform} from 'node:stream';
import {dmBlocked} from '../block-policy.js';
import {mediaLimitMB} from '../chat-media.js';
import {RECOVERY_LINK_MS} from '../private-recovery-link.js';
import {MAX_PRIVATE_FILES} from '../private-chat-format.js';

export const privateChatsEnabled=environment=>/^(1|true|yes)$/i.test(String(environment.MOOTED_PRIVATE_CHATS||''));

const MAX_DEVICES=20,MAX_ONE_TIME_KEYS=200,MAX_WAITING=2000,MAX_LOCKED=60_000,MAX_UNSENT_FILES=40,MAX_BACKED_UP=20_000;
const deviceIdOk=value=>typeof value==='string'&&/^[A-Z0-9]{10,40}$/.test(value);
const userAddress=id=>`@${id}:mooted`,addressId=value=>Number(/^@(\d{1,15}):mooted$/.exec(String(value))?.[1]||0);
const plainObject=value=>Boolean(value)&&typeof value==='object'&&!Array.isArray(value);

// A locked message as the encryption library writes it. Anything else is refused, so nobody stores readable text by mistake.
export function lockedMessage(value){
 if(!plainObject(value)||value.algorithm!=='m.megolm.v1.aes-sha2'||typeof value.ciphertext!=='string'||typeof value.session_id!=='string')return '';
 if(!/^[A-Za-z0-9+/_-]+=*$/.test(value.ciphertext)||!/^[A-Za-z0-9+/_-]{20,100}$/.test(value.session_id))return '';
 const clean={algorithm:value.algorithm,ciphertext:value.ciphertext,session_id:value.session_id};
 for(const key of ['sender_key','device_id'])if(typeof value[key]==='string'&&value[key].length<=100)clean[key]=value[key];
 const text=JSON.stringify(clean);
 return text.length<=MAX_LOCKED?text:'';
}

export function installPrivateChats({app,db,requireUser,sessionHash,notifyUsers,notifyDm,dmMembership,deletedDm,fileDir,hasMootedPlus,officialAccount,siteOrigin,onNotice,deleteMessage,environment=process.env}){
 const enabled=privateChatsEnabled(environment);
 const columns=table=>new Set(db.prepare(`PRAGMA table_info(${table})`).all().map(column=>column.name));
 if(!columns('direct_messages').has('encrypted_json'))db.exec("ALTER TABLE direct_messages ADD COLUMN encrypted_json TEXT NOT NULL DEFAULT ''");
 // private_state: '' (off), 'asked' or 'on'. private_by is who asked, or who last turned it off.
 for(const [name,type] of [['private_state',"TEXT NOT NULL DEFAULT ''"],['private_by','INTEGER'],['private_notice','INTEGER'],['private_on_notices',"TEXT NOT NULL DEFAULT '[]'"]])if(!columns('direct_conversations').has(name))db.exec(`ALTER TABLE direct_conversations ADD COLUMN ${name} ${type}`);
 db.exec(`
  CREATE TABLE IF NOT EXISTS private_devices(
   user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,device_id TEXT NOT NULL,
   session_id INTEGER REFERENCES sessions(id) ON DELETE SET NULL,
   keys_json TEXT NOT NULL,fallback_id TEXT NOT NULL DEFAULT '',fallback_json TEXT NOT NULL DEFAULT '',fallback_used INTEGER NOT NULL DEFAULT 0,
   created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(user_id,device_id));
  CREATE TABLE IF NOT EXISTS private_one_time_keys(
   user_id INTEGER NOT NULL,device_id TEXT NOT NULL,key_id TEXT NOT NULL,key_json TEXT NOT NULL,PRIMARY KEY(user_id,device_id,key_id),
   FOREIGN KEY(user_id,device_id) REFERENCES private_devices(user_id,device_id) ON DELETE CASCADE);
  CREATE TABLE IF NOT EXISTS private_envelopes(
   id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL,device_id TEXT NOT NULL,sender_id INTEGER NOT NULL,type TEXT NOT NULL,content_json TEXT NOT NULL,
   created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
   FOREIGN KEY(user_id,device_id) REFERENCES private_devices(user_id,device_id) ON DELETE CASCADE);
  CREATE INDEX IF NOT EXISTS private_envelopes_device_idx ON private_envelopes(user_id,device_id,id);
  -- Locked files that were uploaded and not sent yet. Once sent, the message keeps them like any other attachment.
  CREATE TABLE IF NOT EXISTS private_unsent_files(url TEXT PRIMARY KEY,user_id INTEGER NOT NULL,conversation_id INTEGER NOT NULL,created_at INTEGER NOT NULL);
  -- Copies of the keys that open messages, locked with a recovery code this server never sees.
  CREATE TABLE IF NOT EXISTS private_backups(user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,version TEXT NOT NULL,public_key TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
  CREATE TABLE IF NOT EXISTS private_backup_keys(
   id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL REFERENCES private_backups(user_id) ON DELETE CASCADE,room TEXT NOT NULL,session TEXT NOT NULL,first_index INTEGER NOT NULL,data_json TEXT NOT NULL,UNIQUE(user_id,room,session));
  -- The last line of defence: whichever route a message comes from, readable text never lands in a private chat.
  CREATE TRIGGER IF NOT EXISTS private_chat_locked_only BEFORE INSERT ON direct_messages
   WHEN NEW.encrypted_json='' AND NEW.pin_target_id IS NULL AND NEW.content<>'Started a call' AND EXISTS(SELECT 1 FROM direct_conversations WHERE id=NEW.conversation_id AND private_state='on')
   BEGIN SELECT RAISE(ABORT,'This chat is private.'); END;
 `);

 // Prepared when first used: other parts add columns to these tables later in start-up.
 const later=sql=>{let statement;const ready=()=>statement??=db.prepare(sql);return {get:(...values)=>ready().get(...values),all:(...values)=>ready().all(...values),run:(...values)=>ready().run(...values)}};
 const conversationQuery=later('SELECT id,is_group,is_notes,private_state AS state,private_by AS byId FROM direct_conversations WHERE id=?');
 const membersQuery=later("SELECT m.user_id AS id,m.request_state AS requestState,u.is_bot AS bot FROM direct_conversation_members m JOIN users u ON u.id=m.user_id WHERE m.conversation_id=?");
 const activeDevices=db.prepare('SELECT d.* FROM private_devices d JOIN sessions s ON s.id=d.session_id AND s.expires_at>? WHERE d.user_id=? ORDER BY d.device_id');
 const devicesOf=userId=>activeDevices.all(new Date().toISOString(),userId);
 // Keys and envelopes only pass between people who share a private chat, or one being asked for.
 const partnersQuery=later("SELECT DISTINCT other.user_id AS id FROM direct_conversation_members mine JOIN direct_conversations c ON c.id=mine.conversation_id AND c.is_group=0 AND c.private_state<>'' JOIN direct_conversation_members other ON other.conversation_id=mine.conversation_id AND other.user_id<>mine.user_id AND other.request_state='accepted' WHERE mine.user_id=? AND mine.request_state='accepted'");
 const reachable=userId=>new Set([userId,...partnersQuery.all(userId).map(row=>row.id)]);
 const isPrivate=id=>enabled&&conversationQuery.get(id)?.state==='on';
 const describe=conversation=>enabled&&!conversation.is_group&&!conversation.is_notes?{state:conversation.private_state||'off',by:conversation.private_by||null}:undefined;
 if(!enabled){
  // Switched off for the whole server: those chats go back to normal messages, and what was locked stays locked.
  db.exec("DROP TRIGGER IF EXISTS private_chat_locked_only;UPDATE direct_conversations SET private_state='',private_by=NULL WHERE private_state<>''");
  return {enabled,isPrivate,describe,plainRefused:()=>false,takeFiles:()=>[]};
 }

 const plainRefused=(res,id)=>{if(!isPrivate(id))return false;res.status(409).json({error:'This is a private chat. Open it to send a message.',code:'PRIVATE_CHAT'});return true};
 // Everything the server would have to read (or that comes from someone else's code) is off in a private chat.
 app.use('/api/dms/:id',(req,res,next)=>{
  if(req.method!=='POST'||!/^\/(?:messages\/(?:image|gif|sticker)|interactions|autocomplete)\/?$/i.test(req.path)||!isPrivate(Number(req.params.id)))return next();
  res.status(409).json({error:'That isn’t available in private chats.',code:'PRIVATE_CHAT'});
 });

 const sessionOf=req=>db.prepare('SELECT id FROM sessions WHERE token_hash=? AND user_id=?').get(sessionHash(req),req.user.id)?.id;
 // The device making this request: it must belong to the signed-in account. Signing in again reattaches it.
 const deviceFor=(req,res)=>{
  const deviceId=req.body.deviceId,session=sessionOf(req);
  if(!deviceIdOk(deviceId)||!session){res.status(400).json({error:'This device could not be recognised.'});return null}
  const device=db.prepare('SELECT * FROM private_devices WHERE user_id=? AND device_id=?').get(req.user.id,deviceId);
  if(!device){res.status(409).json({error:'This device needs new keys.',code:'UNKNOWN_DEVICE'});return null}
  if(device.session_id!==session){db.prepare('UPDATE private_devices SET session_id=? WHERE user_id=? AND device_id=?').run(session,req.user.id,deviceId);tellDevicesChanged(req.user.id)}
  return device;
 };
 const tellDevicesChanged=userId=>notifyUsers([...reachable(userId)],{type:'private-keys'});
 const keyCounts=(userId,deviceId)=>({signed_curve25519:db.prepare("SELECT COUNT(*) AS n FROM private_one_time_keys WHERE user_id=? AND device_id=?").get(userId,deviceId).n});

 app.post('/api/private/keys/upload',requireUser,(req,res)=>{
  const userId=req.user.id,{deviceId,device_keys:deviceKeys,one_time_keys:oneTime,fallback_keys:fallback}=req.body,session=sessionOf(req);
  if(!deviceIdOk(deviceId)||!session)return res.status(400).json({error:'This device could not be recognised.'});
  const known=db.prepare('SELECT * FROM private_devices WHERE user_id=? AND device_id=?').get(userId,deviceId);
  let isNew=false;
  if(deviceKeys!==undefined&&deviceKeys!==null){
   if(!plainObject(deviceKeys)||deviceKeys.user_id!==userAddress(userId)||deviceKeys.device_id!==deviceId||!plainObject(deviceKeys.keys)||!plainObject(deviceKeys.signatures)||JSON.stringify(deviceKeys).length>4000)return res.status(400).json({error:'These device keys are not valid.'});
   // A device keeps its keys for life. Different keys under the same name would let someone slip in between.
   if(known&&JSON.stringify(JSON.parse(known.keys_json).keys)!==JSON.stringify(deviceKeys.keys))return res.status(409).json({error:'This device needs new keys.',code:'UNKNOWN_DEVICE'});
   if(!known){
    const stale=db.prepare('SELECT device_id AS id FROM private_devices WHERE user_id=? ORDER BY session_id IS NOT NULL DESC,created_at DESC,rowid DESC').all(userId).slice(MAX_DEVICES-1);
    for(const device of stale)db.prepare('DELETE FROM private_devices WHERE user_id=? AND device_id=?').run(userId,device.id);
    db.prepare('INSERT INTO private_devices(user_id,device_id,session_id,keys_json) VALUES(?,?,?,?)').run(userId,deviceId,session,JSON.stringify(deviceKeys));isNew=true;
   }
  }else if(!known)return res.status(409).json({error:'This device needs new keys.',code:'UNKNOWN_DEVICE'});
  const signedKeys=value=>Object.entries(plainObject(value)?value:{}).filter(([id,key])=>/^signed_curve25519:[\w+/=-]{1,60}$/.test(id)&&plainObject(key)&&JSON.stringify(key).length<=1000);
  db.transaction(()=>{
   const add=db.prepare('INSERT OR IGNORE INTO private_one_time_keys(user_id,device_id,key_id,key_json) VALUES(?,?,?,?)');
   let room=MAX_ONE_TIME_KEYS-keyCounts(userId,deviceId).signed_curve25519;
   for(const [id,key] of signedKeys(oneTime)){if(room--<=0)break;add.run(userId,deviceId,id,JSON.stringify(key))}
   const spare=signedKeys(fallback)[0];
   if(spare)db.prepare('UPDATE private_devices SET fallback_id=?,fallback_json=?,fallback_used=0 WHERE user_id=? AND device_id=?').run(spare[0],JSON.stringify(spare[1]),userId,deviceId);
  })();
  if(isNew)tellDevicesChanged(userId);
  res.json({one_time_key_counts:keyCounts(userId,deviceId)});
 });

 app.post('/api/private/keys/query',requireUser,(req,res)=>{
  const allowed=reachable(req.user.id),found={};
  for(const address of Object.keys(plainObject(req.body.device_keys)?req.body.device_keys:{}).slice(0,200)){
   const id=addressId(address);if(!allowed.has(id))continue;
   found[address]=Object.fromEntries(devicesOf(id).map(device=>[device.device_id,JSON.parse(device.keys_json)]));
  }
  res.json({device_keys:found,failures:{},master_keys:{},self_signing_keys:{},user_signing_keys:{}});
 });

 app.post('/api/private/keys/claim',requireUser,(req,res)=>{
  const allowed=reachable(req.user.id),given={};
  db.transaction(()=>{for(const [address,devices] of Object.entries(plainObject(req.body.one_time_keys)?req.body.one_time_keys:{}).slice(0,50)){
   const id=addressId(address);if(!allowed.has(id)||!plainObject(devices))continue;
   for(const deviceId of Object.keys(devices).slice(0,MAX_DEVICES)){
    const key=db.prepare('SELECT key_id AS id,key_json AS json FROM private_one_time_keys WHERE user_id=? AND device_id=? ORDER BY rowid LIMIT 1').get(id,deviceId);
    if(key)db.prepare('DELETE FROM private_one_time_keys WHERE user_id=? AND device_id=? AND key_id=?').run(id,deviceId,key.id);
    const spare=key?null:db.prepare("SELECT fallback_id AS id,fallback_json AS json FROM private_devices WHERE user_id=? AND device_id=? AND fallback_json<>''").get(id,deviceId);
    if(spare)db.prepare('UPDATE private_devices SET fallback_used=1 WHERE user_id=? AND device_id=?').run(id,deviceId);
    const chosen=key||spare;if(chosen)((given[address]??={})[deviceId]??={})[chosen.id]=JSON.parse(chosen.json);
   }
  }})();
  res.json({one_time_keys:given,failures:{}});
 });

 // Sealed envelopes: how one device hands another the key to a chat. Only sealed ones are passed on.
 app.post('/api/private/envelopes',requireUser,(req,res)=>{
  const device=deviceFor(req,res);if(!device)return;
  const type=String(req.body.type||''),allowed=reachable(req.user.id),told=new Set();
  if(!['m.room.encrypted','m.room_key.withheld'].includes(type))return res.json({});
  const waiting=db.prepare('SELECT COUNT(*) AS n FROM private_envelopes WHERE user_id=? AND device_id=?'),add=db.prepare('INSERT INTO private_envelopes(user_id,device_id,sender_id,type,content_json) VALUES(?,?,?,?,?)');
  db.transaction(()=>{for(const [address,devices] of Object.entries(plainObject(req.body.messages)?req.body.messages:{}).slice(0,50)){
   const id=addressId(address);if(!allowed.has(id)||!plainObject(devices))continue;
   const active=new Set(devicesOf(id).map(row=>row.device_id));
   for(const [deviceId,content] of Object.entries(devices)){
    if(!active.has(deviceId)||!plainObject(content)||waiting.get(id,deviceId).n>=MAX_WAITING)continue;
    const text=JSON.stringify(content);if(text.length>16_000)continue;
    add.run(id,deviceId,req.user.id,type,text);told.add(id);
   }
  }})();
  if(told.size)notifyUsers([...told],{type:'private-keys'});
  res.json({});
 });

 // What is waiting for this device. "after" confirms everything up to that envelope arrived, so it can be deleted.
 app.post('/api/private/sync',requireUser,(req,res)=>{
  const device=deviceFor(req,res);if(!device)return;
  const after=Math.max(0,Math.floor(Number(req.body.after)||0)),userId=req.user.id,deviceId=device.device_id;
  if(after)db.prepare('DELETE FROM private_envelopes WHERE user_id=? AND device_id=? AND id<=?').run(userId,deviceId,after);
  const rows=db.prepare('SELECT * FROM private_envelopes WHERE user_id=? AND device_id=? ORDER BY id LIMIT 100').all(userId,deviceId);
  const fresh=db.prepare('SELECT fallback_json AS json,fallback_used AS used FROM private_devices WHERE user_id=? AND device_id=?').get(userId,deviceId);
  res.json({
   events:rows.map(row=>({type:row.type,sender:userAddress(row.sender_id),content:JSON.parse(row.content_json)})),next:rows.at(-1)?.id||after,more:rows.length===100,
   counts:keyCounts(userId,deviceId),unusedFallback:fresh.json&&!fresh.used?['signed_curve25519']:[],
   // Which devices everyone has now. When this changes, the app asks for their keys again before sending anything.
   devices:Object.fromEntries([...reachable(userId)].map(id=>[id,devicesOf(id).map(row=>row.device_id).join(',')])),
  });
 });

 // The official Mooted account tells the other person, so it is unread, makes a sound and reaches phones like any message.
 // It goes away when the answer is no. Asking again soon after shows the question in the chat, without another message.
 const askedAt=new Map(),ASK_AGAIN_MS=10*60000;
 const wantsNotice=later('SELECT 1 FROM direct_conversation_members WHERE conversation_id=? AND user_id=? AND muted=0');
 const lastNotice=later('SELECT MAX(id) AS id FROM direct_messages WHERE conversation_id=? AND user_id=?'),keepNotice=later('UPDATE direct_conversations SET private_notice=? WHERE id=?');
 const findNotice=later('SELECT dm.* FROM direct_conversations c JOIN direct_messages dm ON dm.id=c.private_notice AND dm.user_id=? WHERE c.id=?');
 function sendNotice(id,from,to){
  const key=id+':'+from.id,now=Date.now();for(const [old,at] of askedAt)if(now-at>=ASK_AGAIN_MS)askedAt.delete(old);
  if(askedAt.has(key)||!wantsNotice.get(id,to))return;
  askedAt.set(key,now);
  // The request itself has already been saved, and is shown in the chat either way.
  try{
   const chat=officialAccount.send(to,`**@${from.username}** wants to make your chat private, so only the two of you can read new messages.\n\n[Open the chat](${siteOrigin}/channels/@me?pushDm=${id}) to say yes or no.`),message=lastNotice.get(chat,officialAccount.id).id;
   keepNotice.run(message,id);notifyDm(chat);onNotice(message);
  }catch(error){console.error('Private chat notice failed:',error.code||error.message)}
 }
 function removeNotice(id){const message=findNotice.get(officialAccount.id,id);keepNotice.run(null,id);if(message)deleteMessage(message)}

 // Once it is on, both people are told, with a link to their recovery code for the next hour. The code itself is only ever on
 // their devices, so it is not in the message. Turning a chat on again replaces its earlier messages.
 const onNotices=later('SELECT private_on_notices AS ids FROM direct_conversations WHERE id=?'),keepOnNotices=later('UPDATE direct_conversations SET private_on_notices=? WHERE id=?'),officialMessage=later('SELECT * FROM direct_messages WHERE id=? AND user_id=?');
 const oldBackup=later("SELECT 1 FROM private_backups WHERE user_id=? AND datetime(created_at)<=datetime('now','-1 hour')");
 function sendOnNotices(id,people){
  try{
   removeNotice(id);
   for(const old of JSON.parse(onNotices.get(id).ids||'[]')){const message=officialMessage.get(old,officialAccount.id);if(message)deleteMessage(message)}
   const link=`${siteOrigin}/channels/@me?pushDm=${id}&recovery=${Date.now()+RECOVERY_LINK_MS}`,sent=people.map((person,index)=>{
    const chat=officialAccount.send(person.id,`Your chat with **@${people[1-index].username}** is now private. Only the two of you can read new messages.\n\n${oldBackup.get(person.id)?'The recovery code you already have works for this chat too.':`[Get your recovery code](${link}) in the next hour and save it somewhere safe. You need it to read your private messages on a new device. The code stays on your device, so Mooted never sees it.`}`);
    return {chat,message:lastNotice.get(chat,officialAccount.id).id};
   });
   keepOnNotices.run(JSON.stringify(sent.map(item=>item.message)),id);
   for(const {chat,message} of sent){notifyDm(chat);onNotice(message)}
  }catch(error){console.error('Private chat notice failed:',error.code||error.message)}
 }

 app.post('/api/dms/:id/private',requireUser,(req,res)=>{
  const id=Number(req.params.id),action=String(req.body.action||''),me=req.user.id;
  if(!dmMembership(id,me))return res.status(404).json({error:'Conversation not found.'});
  const conversation=conversationQuery.get(id),members=membersQuery.all(id),peer=members.find(member=>member.id!==me);
  if(conversation.is_group||conversation.is_notes||members.length!==2||!peer||peer.bot||peer.requestState!=='accepted'||deletedDm(id))return res.status(400).json({error:'Private chats are only for two people.'});
  const set=(state,by)=>{db.prepare('UPDATE direct_conversations SET private_state=?,private_by=? WHERE id=?').run(state,by,id);notifyDm(id);res.json({state:state||'off',by})};
  if(action==='off'){
   if(!conversation.state)return res.json({state:'off',by:conversation.byId});
   // Turning down or taking back a request leaves nothing behind; turning a private chat off says who did it.
   if(conversation.state==='asked')removeNotice(id);
   return set('',conversation.state==='on'?me:null);
  }
  if(action!=='on')return res.status(400).json({error:'Choose whether this chat is private.'});
  if(dmBlocked(db,id,me))return res.status(403).json({error:'Messages cannot be sent in this conversation.'});
  if(conversation.state==='on')return res.json({state:'on',by:conversation.byId});
  if(!deviceFor(req,res))return;
  if(conversation.state==='asked'&&conversation.byId!==me){
   if(!devicesOf(conversation.byId).length)return res.status(409).json({error:'They need to open Mooted again before this can start.'});
   sendOnNotices(id,[{id:me,username:req.user.username},{id:peer.id,username:db.prepare('SELECT username FROM users WHERE id=?').get(peer.id).username}]);
   return set('on',conversation.byId);
  }
  if(conversation.state!=='asked')sendNotice(id,req.user,peer.id);
  set('asked',me);
 });

 // A locked photo, recording or file. What it is, its name and its key are inside the message, so this is only scrambled data.
 const discard=later('INSERT OR IGNORE INTO discarded_uploads(url) VALUES(?)');
 const clearUnsent=()=>db.transaction(()=>{for(const {url} of db.prepare('SELECT url FROM private_unsent_files WHERE created_at<?').all(Date.now()-36e5)){discard.run(url);db.prepare('DELETE FROM private_unsent_files WHERE url=?').run(url)}})();
 setInterval(clearUnsent,600_000).unref();
 app.post('/api/private/files/:id',requireUser,async(req,res)=>{
  const id=Number(req.params.id),userId=req.user.id;
  if(!dmMembership(id,userId))return res.status(404).json({error:'Conversation not found.'});
  if(!isPrivate(id))return res.status(409).json({error:'Private chat was turned off here.',code:'PRIVATE_CHAT_OFF'});
  if(req.moderation?.restrictions?.messaging||dmBlocked(db,id,userId))return res.status(403).json({error:'Messages cannot be sent in this conversation.'});
  if(!req.is('application/octet-stream'))return res.status(400).json({error:'This file could not be read.'});
  if(db.prepare('SELECT COUNT(*) AS n FROM private_unsent_files WHERE user_id=? AND created_at>?').get(userId,Date.now()-36e5).n>=MAX_UNSENT_FILES)return res.status(429).json({error:'Too many files at once. Try again later.'});
  // Every plan may send a 10 MB PDF, and the server cannot tell what a locked file is.
  const limit=Math.max(10,mediaLimitMB(hasMootedPlus(userId)))*1024*1024+1024,folder=crypto.randomBytes(16).toString('hex'),url=`/community-uploads/${folder}/locked.bin`,file=path.join(fileDir,folder,'locked.bin');
  if(Number(req.get('content-length'))>limit)return res.status(413).json({error:'This file is too large.'});
  // Counted before it arrives, so many uploads at once cannot slip past the limit.
  db.prepare('INSERT INTO private_unsent_files(url,user_id,conversation_id,created_at) VALUES(?,?,?,?)').run(url,userId,id,Date.now());
  let size=0;
  try{
   await fs.promises.mkdir(path.dirname(file),{recursive:true});
   await pipeline(req,new Transform({transform(chunk,_encoding,done){size+=chunk.length;done(size>limit?Object.assign(Error('File too large.'),{tooLarge:true}):null,chunk)}}),fs.createWriteStream(file));
   if(!size)throw Error('Empty file.');
   res.status(201).json({url});
  }catch(error){
   db.prepare('DELETE FROM private_unsent_files WHERE url=?').run(url);await fs.promises.rm(path.dirname(file),{recursive:true,force:true}).catch(()=>{});
   if(!res.headersSent&&!res.destroyed)res.status(error.tooLarge?413:400).json({error:error.tooLarge?'This file is too large.':'This file could not be uploaded. Try again.'});
  }
 });
 // Hands a sent message its files. Answers null if one of them is not this person's, or is not meant for this chat.
 const takeFiles=(value,id,userId)=>{
  const urls=[...new Set(Array.isArray(value)?value.map(String):[])];
  if(urls.length>MAX_PRIVATE_FILES||urls.some(url=>!db.prepare('SELECT 1 FROM private_unsent_files WHERE url=? AND user_id=? AND conversation_id=?').get(url,userId,id)))return null;
  for(const url of urls)db.prepare('DELETE FROM private_unsent_files WHERE url=?').run(url);
  return urls;
 };

 // Older messages in one go, so the app can search them on the device. The words searched for never come here.
 const historyQuery=later("SELECT dm.id,dm.client_message_id AS clientMessageId,dm.user_id AS userId,dm.content,dm.encrypted_json AS encrypted,dm.conversation_id AS conversationId,dm.image_url AS imageUrl,dm.attachments_json AS attachmentsJson,dm.pinned,dm.reply_to_id AS replyToId,dm.created_at AS createdAt,dm.updated_at AS updatedAt,u.is_bot AS bot,u.username,u.display_name AS displayName,u.avatar_url AS avatarUrl FROM direct_messages dm JOIN users u ON u.id=dm.user_id WHERE dm.conversation_id=? AND dm.id<? AND dm.pin_target_id IS NULL ORDER BY dm.id DESC LIMIT 500");
 app.get('/api/dms/:id/private-history',requireUser,(req,res)=>{
  const id=Number(req.params.id);if(!dmMembership(id,req.user.id))return res.status(404).json({error:'Conversation not found.'});
  const messages=historyQuery.all(id,Math.floor(Number(req.query.before))||Number.MAX_SAFE_INTEGER);
  res.set('Cache-Control','private, no-store').json({messages:messages.map(message=>({...message,pinned:Boolean(message.pinned),bot:Boolean(message.bot),encrypted:message.encrypted||undefined})),more:messages.length===500});
 });

 // Recovery. The recovery code is made on the person's device; only the public half, which can lock but not open, comes here.
 const backupOf=userId=>db.prepare('SELECT version,public_key AS publicKey FROM private_backups WHERE user_id=?').get(userId);
 const backupFor=(req,res)=>{if(!deviceFor(req,res))return null;const backup=backupOf(req.user.id);if(backup&&backup.version===req.body.version)return backup;res.status(409).json({error:'Your recovery code was replaced on another device.',code:'BACKUP_CHANGED'});return null};
 app.post('/api/private/backup',requireUser,(req,res)=>{if(!deviceFor(req,res))return;const backup=backupOf(req.user.id);res.json(backup||{version:'',publicKey:''})});
 app.post('/api/private/backup/create',requireUser,(req,res)=>{
  if(!deviceFor(req,res))return;const publicKey=String(req.body.publicKey||''),version=crypto.randomBytes(8).toString('hex');
  if(!/^[A-Za-z0-9+/]{43}=?$/.test(publicKey))return res.status(400).json({error:'This recovery code could not be saved.'});
  db.transaction(()=>{db.prepare('DELETE FROM private_backups WHERE user_id=?').run(req.user.id);db.prepare('INSERT INTO private_backups(user_id,version,public_key) VALUES(?,?,?)').run(req.user.id,version,publicKey)})();
  notifyUsers([req.user.id],{type:'private-keys'});res.status(201).json({version});
 });
 app.post('/api/private/backup/keys',requireUser,(req,res)=>{
  const backup=backupFor(req,res);if(!backup)return;const userId=req.user.id,count=()=>db.prepare('SELECT COUNT(*) AS n FROM private_backup_keys WHERE user_id=?').get(userId).n;
  // The copy that opens the most messages is kept.
  const save=db.prepare('INSERT INTO private_backup_keys(user_id,room,session,first_index,data_json) VALUES(?,?,?,?,?) ON CONFLICT(user_id,room,session) DO UPDATE SET first_index=excluded.first_index,data_json=excluded.data_json WHERE excluded.first_index<private_backup_keys.first_index');
  let room=MAX_BACKED_UP-count();
  db.transaction(()=>{for(const [address,value] of Object.entries(plainObject(req.body.rooms)?req.body.rooms:{})){
   if(!/^!dm\d{1,15}:mooted$/.test(address)||!plainObject(value?.sessions))continue;
   for(const [session,key] of Object.entries(value.sessions)){
    const data=key?.session_data,text=JSON.stringify(plainObject(data)?{ephemeral:data.ephemeral,ciphertext:data.ciphertext,mac:data.mac}:null);
    if(!/^[A-Za-z0-9+/_-]{20,100}$/.test(session)||!plainObject(data)||[data.ephemeral,data.ciphertext,data.mac].some(part=>typeof part!=='string')||text.length>4000||room--<=0)continue;
    save.run(userId,address,session,Math.max(0,Math.floor(Number(key.first_message_index))||0),text);
   }
  }})();
  res.json({count:count(),etag:String(count())});
 });
 app.post('/api/private/backup/fetch',requireUser,(req,res)=>{
  if(!backupFor(req,res))return;
  const rows=db.prepare('SELECT id,room,session,data_json AS data FROM private_backup_keys WHERE user_id=? AND id>? ORDER BY id LIMIT 500').all(req.user.id,Math.max(0,Math.floor(Number(req.body.after))||0));
  res.json({keys:rows.map(row=>({room:row.room,session:row.session,data:JSON.parse(row.data)})),next:rows.at(-1)?.id||0,more:rows.length===500});
 });

 return {enabled,isPrivate,describe,plainRefused,takeFiles};
}
