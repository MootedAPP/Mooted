import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import Database from 'better-sqlite3';
const db=new Database(':memory:');
db.exec(`CREATE TABLE community_channels(id INTEGER PRIMARY KEY,public_id TEXT,community_id INTEGER,name TEXT,kind TEXT,position INTEGER,category_id INTEGER,topic TEXT,slowmode INTEGER,mature INTEGER,link_url TEXT,voice_user_limit INTEGER,voice_bitrate INTEGER,announcement INTEGER);
CREATE TABLE community_channel_overrides(channel_id INTEGER,role_id INTEGER,allow_json TEXT,deny_json TEXT);CREATE TABLE community_channel_member_overrides(channel_id INTEGER,user_id INTEGER,allow_json TEXT,deny_json TEXT);
CREATE TABLE community_forum_settings(channel_id INTEGER PRIMARY KEY,guidelines TEXT DEFAULT '',tags_json TEXT DEFAULT '[]',require_tag INTEGER DEFAULT 0,default_layout TEXT DEFAULT 'list',hide_after_hours INTEGER DEFAULT 72,default_reaction TEXT DEFAULT '',post_slowmode INTEGER DEFAULT 0,message_slowmode INTEGER DEFAULT 0);
CREATE TABLE community_messages(id INTEGER PRIMARY KEY,channel_id INTEGER,content TEXT);
INSERT INTO community_channels VALUES(1,'original',10,'help','forum',2,4,'Ask for help',30,1,'',5,128,0),(2,'next',10,'general','text',3,4,'',0,0,'',0,96,0),(3,'other',20,'secret','text',3,NULL,'',0,0,'',0,96,0);
INSERT INTO community_channel_overrides VALUES(1,8,'{"viewChannel":true}','{"sendMessages":true}');
INSERT INTO community_forum_settings VALUES(1,'Be kind','["Help","Solved"]',1,'gallery',168,'👍',60,30);
INSERT INTO community_messages VALUES(1,1,'Private history');`);
const source=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8');
let handler,notified=0,audited=0,serial=0;
vm.runInNewContext(source.slice(source.indexOf("app.post('/api/channels/:id/duplicate'"),source.indexOf('const forumChannel=')),{app:{post:(_path,_auth,fn)=>handler=fn},db,requireUser(){},normalize:value=>String(value||'').trim(),can:(c,u,p,ch)=>c===10&&(u===1||u===2&&p==='viewChannel'||u===3&&Boolean(ch)),denyPermission:res=>res.status(403).json({error:'Denied'}),uniquePublicId:()=>`copy-${++serial}`,auditCommunity:()=>audited++,notifyCommunity:()=>notified++});
function call(user,id=1,body={}){const res={code:200,status(code){this.code=code;return this},json(data){this.data=data;return this}};handler({user:{id:user},params:{id},body},res);return res}
assert.equal(call(2).code,403,'Ordinary member cannot duplicate');
assert.equal(call(3).code,403,'Channel-only manager cannot create server siblings');
assert.equal(call(1,3).code,404,'Other server inaccessible');
assert.equal(call(1,999).code,404);
assert.equal(call(1,1,{name:' '}).code,400);
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM community_channels').get().n,3);
const result=call(1,1,{name:'help-copy'});assert.equal(result.code,201);
const original=db.prepare('SELECT * FROM community_channels WHERE id=1').get(),copy=db.prepare('SELECT * FROM community_channels WHERE id=?').get(result.data.id);
for(const key of ['community_id','kind','category_id','topic','slowmode','mature','link_url','voice_user_limit','voice_bitrate','announcement'])assert.equal(copy[key],original[key],key);
assert.equal(copy.position,3);assert.equal(copy.name,'help-copy');assert.notEqual(copy.public_id,original.public_id);
assert.equal(db.prepare('SELECT position FROM community_channels WHERE id=2').get().position,4);
assert.equal(db.prepare('SELECT position FROM community_channels WHERE id=3').get().position,3);
const settings=db.prepare('SELECT * FROM community_forum_settings WHERE channel_id=?');
assert.deepEqual({...settings.get(copy.id),channel_id:1},settings.get(1));
assert.deepEqual(db.prepare('SELECT role_id,allow_json,deny_json FROM community_channel_overrides WHERE channel_id=?').get(copy.id),db.prepare('SELECT role_id,allow_json,deny_json FROM community_channel_overrides WHERE channel_id=1').get());
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM community_messages WHERE channel_id=?').get(copy.id).n,0);
assert.equal(notified,1);assert.equal(audited,1);
for(const kind of ['voice','text','link']){
  db.prepare('UPDATE community_channels SET kind=?,link_url=?,announcement=? WHERE id=1').run(kind,kind==='link'?'https://example.com':'',kind==='text'?1:0);
  const next=call(1);assert.equal(next.code,201);assert.equal(db.prepare('SELECT kind FROM community_channels WHERE id=?').get(next.data.id).kind,kind);
}
db.close();console.log('Channel duplication: permissions, private access, settings, forum tags, channel types, ordering and empty history passed.');
