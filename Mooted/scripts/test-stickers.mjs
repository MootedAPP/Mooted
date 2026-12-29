import assert from 'node:assert/strict';
import express from 'express';
import Database from 'better-sqlite3';
import {registerStickers} from '../src/stickers-api.js';
import {isSticker,stickerFileName,stickerName} from '../src/stickers.js';

const url='/community-uploads/'+stickerFileName('happy_owl','0123456789abcdef','.webp');
assert.equal(stickerName(url),'happy_owl');
for(const other of ['','/community-uploads/0123456789abcdef0123456789abcdef/sticker-happy_owl-0123456789abcdef.webp','https://example.com'+url,url+'?x','/community-uploads/sticker-happy_owl-0123456789abcdef.svg'])assert.equal(isSticker(other),false,'not a sticker: '+other);

const db=new Database(':memory:');
db.exec(`CREATE TABLE communities(id INTEGER PRIMARY KEY,name,icon_url,verified DEFAULT 0,settings_json DEFAULT '{}');CREATE TABLE community_members(community_id,user_id);
CREATE TABLE community_expressions(id INTEGER PRIMARY KEY,community_id,kind,name,image_url);CREATE TABLE community_channels(id INTEGER PRIMARY KEY,community_id,kind);
CREATE TABLE community_messages(id INTEGER PRIMARY KEY,channel_id,user_id,content,image_url,reply_to_id,reply_ping);CREATE TABLE direct_messages(id INTEGER PRIMARY KEY,conversation_id,user_id,content,image_url,reply_to_id);
CREATE TABLE direct_conversations(id INTEGER PRIMARY KEY,updated_at);CREATE TABLE direct_conversation_members(conversation_id,user_id,hidden);
INSERT INTO communities(id,name,icon_url) VALUES(1,'Home',''),(2,'Away',''),(3,'Private','');INSERT INTO community_members VALUES(1,1),(2,1),(3,2);
INSERT INTO community_expressions VALUES(1,1,'sticker','here','${url}'),(2,2,'sticker','there','${url}'),(3,3,'sticker','secret','${url}'),(4,1,'emoji','smile','/community-uploads/e.webp');
INSERT INTO community_channels VALUES(1,1,'text'),(2,3,'text');INSERT INTO community_messages VALUES(1,1,1,'hi','',NULL,0),(2,2,2,'other','',NULL,0);
INSERT INTO direct_conversations VALUES(1,'');INSERT INTO direct_conversation_members VALUES(1,1,1)`);
const denied=new Set(),app=express();app.use(express.json());
const membership=(id,user)=>db.prepare('SELECT 1 FROM community_members WHERE community_id=? AND user_id=?').get(id,user);
registerStickers(app,{db,requireUser:(req,_res,next)=>{req.user={id:1};next()},can:(_c,_u,permission)=>!denied.has(permission),denyPermission:(res,key)=>res.status(403).json({error:key}),denyRestricted:()=>null,
 communityMembership:membership,dmMembership:id=>id===1,dmGuard:(_req,_res,next)=>next(),notifyCommunity(){},notifyDm(){}});
const listener=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s))}),base=`http://127.0.0.1:${listener.address().port}/api/`;
const send=(path,body)=>fetch(base+path+'/messages/sticker',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(response=>response.status);
const picker=async query=>(await (await fetch(base+'sticker-picker'+query)).json()).groups?.map(group=>[group.communityId,group.stickers.map(sticker=>sticker.name)]);

assert.deepEqual(await picker(''),[[2,['there']],[1,['here']]]);
assert.deepEqual(await picker('?communityId=1'),[[1,['here']],[2,['there']]],'this server first');
assert.equal((await fetch(base+'sticker-picker?communityId=3')).status,403);
const card=async name=>{db.prepare('UPDATE community_expressions SET image_url=? WHERE name=?').run('/x/'+name,name);const response=await fetch(base+'stickers/lookup?url=/x/'+name);return response.ok?(await response.json()).sticker:response.status};
assert.equal((await card('there')).communityName,'Away');assert.deepEqual(await card('secret'),{name:'secret',communityPrivate:true},'a private server stays private');
db.prepare("UPDATE communities SET settings_json='{\"discoverable\":true}' WHERE id=3").run();
const open=await card('secret');assert.equal(open.communityName,'Private');assert.equal(open.communityMember,false);assert.equal(await card('gone'),404);assert.equal(await card('smile'),404);
assert.equal(await send('channels/1',{stickerId:1,replyToId:1}),201);
assert.deepEqual(db.prepare('SELECT content,image_url,reply_to_id,reply_ping FROM community_messages ORDER BY id DESC').get(),{content:'',image_url:url,reply_to_id:1,reply_ping:1});
assert.equal(await send('channels/1',{stickerId:2}),201);
for(const stickerId of [3,4,99,undefined])assert.equal(await send('channels/1',{stickerId}),404,'only stickers from servers you are in');
assert.equal(await send('channels/1',{stickerId:1,replyToId:2}),400,'replies stay in their channel');
assert.equal(await send('channels/2',{stickerId:1}),403);
assert.equal(await send('dms/1',{stickerId:2}),201);assert.equal(db.prepare('SELECT hidden FROM direct_conversation_members').get().hidden,0);
assert.equal(await send('dms/2',{stickerId:1}),404);
denied.add('useExternalEmoji');
assert.deepEqual(await picker('?communityId=1'),[[1,['here']]]);assert.equal(await send('channels/1',{stickerId:2}),403);assert.equal(await send('channels/1',{stickerId:1}),201);
denied.add('sendMessages');assert.equal(await send('channels/1',{stickerId:1}),403);
listener.close();db.close();
console.log('Stickers passed.');
