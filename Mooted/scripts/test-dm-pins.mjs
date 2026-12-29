import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import fs from 'node:fs';
import vm from 'node:vm';
const db=new Database(':memory:');
db.exec(`CREATE TABLE users(id INTEGER PRIMARY KEY,username TEXT,display_name TEXT,avatar_url TEXT DEFAULT '');
CREATE TABLE direct_conversations(id INTEGER PRIMARY KEY,owner_id INTEGER,is_group INTEGER,name TEXT,updated_at TEXT);
CREATE TABLE direct_conversation_members(conversation_id INTEGER,user_id INTEGER,muted INTEGER DEFAULT 0,last_read_message_id INTEGER DEFAULT 0);
CREATE TABLE direct_messages(id INTEGER PRIMARY KEY,conversation_id INTEGER,user_id INTEGER,content TEXT,client_message_id TEXT DEFAULT '',image_url TEXT DEFAULT '',image_expires_at TEXT DEFAULT '',suppress_embeds INTEGER DEFAULT 0,pinned INTEGER DEFAULT 0,reply_to_id INTEGER,forwarded_from_id INTEGER,forwarded_author TEXT DEFAULT '',created_at TEXT DEFAULT CURRENT_TIMESTAMP,updated_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE direct_message_reactions(message_id INTEGER,user_id INTEGER,emoji TEXT);
INSERT INTO users(id,username,display_name) VALUES(1,'owner','Owner'),(2,'member','Member'),(3,'outsider','Outsider');
INSERT INTO direct_conversations VALUES(1,1,1,'Group',''),(2,1,0,'DM','');
INSERT INTO direct_conversation_members(conversation_id,user_id) VALUES(1,1),(1,2),(2,1),(2,2);`);
const insert=db.prepare('INSERT INTO direct_messages(id,conversation_id,user_id,content,pinned) VALUES(?,1,2,?,?)');for(let id=1;id<=450;id++)insert.run(id,'Message '+id,id===440?1:0);
db.prepare("INSERT INTO direct_messages(id,conversation_id,user_id,content,pinned) VALUES(500,2,1,'Private message',1)").run();
const source=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8'),routes=new Map();
const dmMembership=(conversation,user)=>db.prepare('SELECT * FROM direct_conversation_members WHERE conversation_id=? AND user_id=?').get(conversation,user);
for(const [method,path] of [['get','/api/dms/:id/pins'],['get','/api/dms/:id/messages'],['patch','/api/dms/:id']]){const named=path==='/api/dms/:id/messages';const start=named?source.indexOf('function readDmMessages('):source.indexOf(`app.${method}('${path}',`),end=named?source.indexOf("\napp.get('/api/dms/:id/messages'",start):source.indexOf('\n})',start)+3;vm.runInNewContext(source.slice(start,end)+(named?';app.get("/api/dms/:id/messages",requireUser,readDmMessages);':''),{app:{[method]:(_path,_auth,handler)=>routes.set(method+' '+path,handler)},requireUser(){},db,dmMembership,notifyDm(){},notifyUsers(){}});}
function call(method,path,user,id,options={}){const response={statusCode:200,status(code){this.statusCode=code;return this},json(data){this.data=data;return this},end(){return this}};routes.get(method+' '+path)({user:{id:user},params:{id},query:options.query||{},body:options.body||{}},response);return response;}
try{
  assert.equal(call('get','/api/dms/:id/pins',3,1).statusCode,404);
  const pins=call('get','/api/dms/:id/pins',2,1);assert.equal(pins.data.messages.length,1);assert.equal(pins.data.messages[0].id,440);assert.equal(pins.data.messages[0].displayName,'Member');
  assert.equal(call('get','/api/dms/:id/messages',2,1,{query:{around:440}}).data.messages.some(message=>message.id===440),true);
  assert.equal(call('get','/api/dms/:id/messages',2,1,{query:{around:500}}).data.messages.some(message=>message.id===500),false);
  assert.equal(call('patch','/api/dms/:id',2,1,{body:{name:'New group name'}}).statusCode,204);
  assert.equal(db.prepare('SELECT name FROM direct_conversations WHERE id=1').get().name,'New group name');
  assert.equal(call('patch','/api/dms/:id',3,1,{body:{name:'Unauthorized'}}).statusCode,404);
  assert.equal(call('patch','/api/dms/:id',2,2,{body:{name:'Not a group'}}).statusCode,403);
  const recent=call('get','/api/dms/:id/messages',1,1).data.messages;
  assert.equal(recent.length,300);assert.equal(recent[0].id,151);assert.equal(recent.at(-1).id,450,'Latest incoming messages are included');
  call('patch','/api/dms/:id',1,1,{body:{read:true,lastReadMessageId:440}});
  assert.equal(dmMembership(1,1).last_read_message_id,440,'Only fetched messages are marked read');
  call('patch','/api/dms/:id',1,1,{body:{read:true,lastReadMessageId:100}});
  assert.equal(dmMembership(1,1).last_read_message_id,440,'Older reads do not move the cursor backwards');
  assert.equal(call('patch','/api/dms/:id',1,1,{body:{read:true,lastReadMessageId:-1}}).statusCode,400);
  call('patch','/api/dms/:id',1,1,{body:{read:true,lastReadMessageId:9999}});
  assert.equal(dmMembership(1,1).last_read_message_id,450,'Read cursor cannot move past the latest message');
  console.log('DM/group pins, older-message context, membership restrictions and group editing checks passed.');
}finally{db.close()}
