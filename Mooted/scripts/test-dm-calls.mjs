import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import {createDmCalls,describeCall,registerDmCalls} from '../src/dm-calls.js';
const db=new Database(':memory:');
db.exec(`CREATE TABLE users(id INTEGER PRIMARY KEY);CREATE TABLE direct_conversations(id INTEGER PRIMARY KEY,updated_at TEXT);CREATE TABLE direct_conversation_members(conversation_id INTEGER,user_id INTEGER,hidden INTEGER DEFAULT 1);CREATE TABLE direct_messages(id INTEGER PRIMARY KEY,conversation_id INTEGER,user_id INTEGER,content TEXT);CREATE TABLE user_blocks(blocker_id INTEGER,blocked_id INTEGER);INSERT INTO users VALUES(1),(2),(3);INSERT INTO direct_conversations VALUES(10,NULL),(20,NULL);INSERT INTO direct_conversation_members(conversation_id,user_id) VALUES(10,1),(10,2),(10,3),(20,1),(20,2);`);
const calls=createDmCalls(db,{cooldownMs:0}),first=calls.join(10,1);
assert.equal(db.prepare('SELECT COUNT(*) n FROM direct_messages').get().n,1);
assert.equal(calls.join(10,1).id,first.id);assert.equal(calls.join(10,2).id,first.id);
assert.equal(describeCall(calls.active(10),1).answered,true);
const ended=calls.end(10);assert.ok(ended.ended_at);assert.equal(calls.active(10),undefined);
assert.equal(describeCall(ended,2).missed,false);assert.equal(describeCall(ended,3).missed,true);
assert.equal(calls.forMessage(first.message_id,1).id,first.id);
assert.deepEqual(calls.forMessages([first.message_id,9999],1).get(first.message_id),calls.forMessage(first.message_id,1));
assert.equal(calls.forMessages([9999],1).size,0);assert.equal(calls.forMessages([],1).size,0);
const second=calls.join(10,1);assert.notEqual(second.id,first.id);const noAnswer=calls.end(10);assert.equal(describeCall(noAnswer,2).missed,true);assert.equal(describeCall(noAnswer,1).missed,false);assert.equal(describeCall(noAnswer,1).answered,false);
assert.equal(db.prepare('SELECT COUNT(*) n FROM direct_messages').get().n,2);
const routes=[],guard=()=>{},app={get:(...a)=>routes.push(['GET',...a]),use:(...a)=>routes.push(['USE',...a])},events=[];
const notify=registerDmCalls(app,{db,requireUser:guard,dmMembership:(id,userId)=>db.prepare('SELECT 1 FROM direct_conversation_members WHERE conversation_id=? AND user_id=?').get(id,userId),canSend:()=>true,calls,participants:()=>[],notifyUsers:(...a)=>events.push(a),dmMemberIds:()=>[1,2,3],mayRing:(starter,person)=>person!==2});
function invoke(route,req){const res={code:200,status(c){this.code=c;return this},json(d){this.data=d;return this}};assert.equal(route[2],guard);route.at(-1)(req,res,()=>{res.next=true});return res}
const get=routes.find(r=>r[1]==='/api/dms/:id/call');assert.equal(invoke(get,{params:{id:10},user:{id:99}}).code,404);
const middleware=routes.find(r=>r[0]==='USE');for(const method of ['PATCH','DELETE','PUT'])assert.equal(invoke(middleware,{params:{id:first.message_id},method,user:{id:1}}).code,403);
assert.equal(invoke(middleware,{params:{id:999},method:'DELETE',user:{id:1}}).next,true);
calls.join(20,1);notify(20);assert.equal(events.length,3);assert.equal(events[0][1].type,'dm-call-updated');
// Someone who blocks incoming calls still sees the call in the chat, but it does not ring.
assert.deepEqual([1,2].map(id=>invoke(get,{params:{id:20},user:{id}}).data?.call?.ring),[true,false]);
createDmCalls(db);assert.equal(calls.active(20),undefined);
// Restarting within the cooldown reopens the last call: one message per 30 s, and no un-hide for a member who blocked the caller.
db.exec('INSERT INTO direct_conversations VALUES(30,NULL);INSERT INTO direct_conversation_members(conversation_id,user_id) VALUES(30,1),(30,2),(30,3);INSERT INTO user_blocks VALUES(3,1)');
const cooled=createDmCalls(db),messages=()=>db.prepare('SELECT COUNT(*) n FROM direct_messages WHERE conversation_id=30').get().n,firstCall=cooled.join(30,1);cooled.end(30);
for(let index=0;index<5;index++){assert.equal(cooled.join(30,1).id,firstCall.id);cooled.end(30)}
assert.equal(messages(),1);assert.deepEqual(db.prepare('SELECT user_id,hidden FROM direct_conversation_members WHERE conversation_id=30 ORDER BY user_id').all().map(row=>row.hidden),[0,0,1]);
db.close();console.log('DM/group call history, missed calls, idempotency, restart cleanup and immutable-message checks passed.');
