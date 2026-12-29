// Web push privacy checks: message-request recipients get no message text, endpoints cannot be moved
// between accounts, and the VAPID key pair can come from the environment instead of the database. No network traffic:
// webPush.sendNotification is replaced by a recorder.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import Database from 'better-sqlite3';
import {installMobilePush,vapidKeysFromEnvironment,webPush} from '../src/mobile-push.js';

const sent=[];webPush.sendNotification=async(subscription,payload,options)=>{sent.push({endpoint:subscription.endpoint,options,...JSON.parse(payload)})};
const schema=`CREATE TABLE users(id INTEGER PRIMARY KEY,public_id TEXT,username TEXT,display_name TEXT,avatar_url TEXT,settings_json TEXT,disabled INTEGER DEFAULT 0,status TEXT DEFAULT 'online',is_bot INTEGER DEFAULT 0,bot_verified INTEGER DEFAULT 0);
CREATE TABLE sessions(id INTEGER PRIMARY KEY,token_hash TEXT,user_id INTEGER,expires_at TEXT);
CREATE TABLE friend_requests(id INTEGER PRIMARY KEY,sender_id INTEGER,receiver_id INTEGER);
CREATE TABLE direct_conversations(id INTEGER PRIMARY KEY,is_group INTEGER DEFAULT 0,name TEXT,avatar_url TEXT);
CREATE TABLE direct_conversation_members(conversation_id INTEGER,user_id INTEGER,muted INTEGER DEFAULT 0,request_state TEXT DEFAULT 'accepted');
CREATE TABLE direct_messages(id INTEGER PRIMARY KEY,conversation_id INTEGER,user_id INTEGER,content TEXT,image_url TEXT);
CREATE TABLE community_messages(id INTEGER PRIMARY KEY,content TEXT,reply_ping INTEGER DEFAULT 0);`;
const install=(db,environment={})=>{const routes={};const app={get:(path,_auth,handler)=>routes['GET '+path]=handler,put:(path,_auth,handler)=>routes['PUT '+path]=handler,patch:(path,_auth,handler)=>routes['PATCH '+path]=handler,post:(path,_auth,handler)=>routes['POST '+path]=handler,delete:(path,_auth,handler)=>routes['DELETE '+path]=handler};
 installMobilePush({app,db,requireUser(){},sessionHash:req=>req.hash,can:()=>true,blocked:()=>false,moderationFor:()=>null,environment});return routes};
const call=(handler,req)=>{const res={code:200,status(code){this.code=code;return this},json(data){this.data=data;return this},end(){return this}};handler(req,res);return res};
const subscription=n=>({endpoint:`https://web.push.apple.com/device-${n}`,keys:{p256dh:crypto.createECDH('prime256v1').generateKeys().toString('base64url'),auth:crypto.randomBytes(16).toString('base64url')}});

const db=new Database(':memory:');db.exec(schema);
const future=new Date(Date.now()+86400000).toISOString();
db.exec(`INSERT INTO users(id,public_id,username,display_name) VALUES(1,'1001','sender','Sender'),(2,'1002','friend','Friend'),(3,'1003','stranger','Stranger'),(4,'1004','ignorer','Ignorer');
INSERT INTO sessions VALUES(1,'h1',1,'${future}'),(2,'h2',2,'${future}'),(3,'h3',3,'${future}'),(4,'h4',4,'${future}');
INSERT INTO direct_conversations(id,is_group,name) VALUES(10,1,'Group');
INSERT INTO direct_conversation_members(conversation_id,user_id,request_state) VALUES(10,1,'accepted'),(10,2,'accepted'),(10,3,'pending'),(10,4,'ignored');`);
const routes=install(db);
const endpoints={
  2:'https://fcm.googleapis.com/fcm/send/device-2',
  3:'https://web.push.apple.com/device-3',
  4:'https://updates.push.services.mozilla.com/wpush/v2/device-4',
};
for(const user of [2,3,4])assert.equal(call(routes['PUT /api/mobile-push'],{hash:'h'+user,user:{id:user},body:{...subscription(user),endpoint:endpoints[user]}}).code,204);
for(const endpoint of ['https://fcm.googleapis.com.example.net/fcm/send/device','http://fcm.googleapis.com/fcm/send/device','https://fcm.googleapis.com/fcm/send/device?redirect=test','https://fcm.googleapis.com/other/device']){
  assert.equal(call(routes['PUT /api/mobile-push'],{hash:'h1',user:{id:1},body:{...subscription(1),endpoint}}).code,400);
}
// Another account cannot take over a registered endpoint; the same account can re-register it.
const taken=subscription(2);taken.endpoint=endpoints[2];
assert.equal(call(routes['PUT /api/mobile-push'],{hash:'h1',user:{id:1},body:taken}).code,409,'An endpoint is never moved to another account');
assert.equal(call(routes['PUT /api/mobile-push'],{hash:'h2',user:{id:2},body:taken}).code,204);
db.prepare("INSERT INTO direct_messages(conversation_id,user_id,content) VALUES(10,1,'the secret plan')").run();
for(let waited=0;waited<5000&&sent.length<2;waited+=100)await new Promise(resolve=>setTimeout(resolve,100));
await new Promise(resolve=>setTimeout(resolve,300));
const by=n=>sent.filter(item=>item.endpoint.endsWith('device-'+n));
assert.equal(by(2).length,1);assert.match(by(2)[0].body,/the secret plan/,'Accepted members get the message text');
assert.equal(by(3).length,1);assert.deepEqual([by(3)[0].title,by(3)[0].body],['Message request','You have a new message request.'],'Pending requests get no content');
db.prepare("INSERT INTO direct_messages(conversation_id,user_id,content,image_url) VALUES(10,1,'','/community-uploads/a/voice-message-d2.0-w0123456789.m4a')").run();
for(let waited=0;waited<5000&&by(2).length<2;waited+=100)await new Promise(resolve=>setTimeout(resolve,100));
assert.match(by(2)[1].body,/Sent a voice message\./,'Voice messages are named in the notification');
assert.equal(JSON.stringify(by(3)).includes('secret'),false);
assert.equal(by(4).length,0,'Ignored requests get nothing');
// Sleeping Android phones only get urgent messages straight away.
assert.equal(by(2)[0].options.urgency,'high');assert.ok(by(2)[0].options.TTL>=3600);assert.equal('silent' in by(2)[0],false);
// Sound can be turned off per device, survives re-subscribing, and the test goes only to the device that asked.
{
  const request=(user,body)=>({hash:'h'+user,user:{id:user},body}),patch=routes['PATCH /api/mobile-push'],test=routes['POST /api/mobile-push/test'];
  assert.equal(call(patch,request(2,{silent:'yes'})).code,400);assert.equal(call(patch,request(1,{silent:true})).code,404,'Needs a subscribed device');assert.equal(call(test,request(1)).code,404);
  assert.equal(call(patch,request(2,{silent:true})).code,204);
  assert.equal(call(routes['PUT /api/mobile-push'],request(2,taken)).code,204);
  assert.deepEqual([call(routes['GET /api/mobile-push'],request(2)).data.silent,call(routes['GET /api/mobile-push'],request(3)).data.silent],[true,false]);
  const before=sent.length;assert.equal(call(test,request(2)).code,202);assert.equal(call(test,request(2)).code,429);
  await new Promise(resolve=>setTimeout(resolve,5400));
  assert.equal(sent.length,before+1);assert.equal(sent.at(-1).endpoint,endpoints[2]);assert.equal(sent.at(-1).silent,true);
}
console.log('Web push: message text only for accepted members, content-free request notices, no endpoint re-binding.');

// VAPID keys from the environment are used, and a stored copy of the same private key is blanked.
const pair=webPush.generateVAPIDKeys(),keyDb=new Database(':memory:');keyDb.exec(schema);
const generated=call(install(keyDb)['GET /api/mobile-push'],{hash:'',user:{id:1}}).data.publicKey;assert.match(generated,/^[\w-]{87}$/);
keyDb.prepare('UPDATE mobile_push_keys SET public_key=?,private_key=? WHERE id=1').run(pair.publicKey,pair.privateKey);
const environment={MOOTED_VAPID_PUBLIC_KEY:pair.publicKey,MOOTED_VAPID_PRIVATE_KEY:pair.privateKey};
assert.equal(call(install(keyDb,environment)['GET /api/mobile-push'],{hash:'',user:{id:1}}).data.publicKey,pair.publicKey);
assert.equal(keyDb.prepare('SELECT private_key FROM mobile_push_keys').get().private_key,'','The database copy of the private key is removed');
assert.throws(()=>install(keyDb),/MOOTED_VAPID/,'Without the environment keys the blanked row is reported');
const fresh=new Database(':memory:');fresh.exec(schema);install(fresh,environment);assert.equal(fresh.prepare('SELECT COUNT(*) AS n FROM mobile_push_keys').get().n,0,'Nothing is generated or stored');
assert.throws(()=>vapidKeysFromEnvironment({MOOTED_VAPID_PUBLIC_KEY:pair.publicKey}),/both/);
assert.equal(vapidKeysFromEnvironment({}),null);
console.log('VAPID keys can be supplied through MOOTED_VAPID_PUBLIC_KEY / MOOTED_VAPID_PRIVATE_KEY.');
// Switching accounts in one browser: the same endpoint with the same keys may move to the other account;
// the endpoint with different keys (someone who only learned the address) may not.
{
  const shared=subscription(9),owner=()=>db.prepare('SELECT s.user_id AS id FROM mobile_push_subscriptions p JOIN sessions s ON s.id=p.session_id WHERE p.endpoint=?').get(shared.endpoint)?.id;
  assert.equal(call(routes['PUT /api/mobile-push'],{hash:'h4',user:{id:4},body:shared}).code,204);
  assert.equal(call(routes['PUT /api/mobile-push'],{hash:'h1',user:{id:1},body:{...subscription(9)}}).code,409,'Different keys cannot take over the endpoint');
  assert.equal(owner(),4);
  assert.equal(call(routes['PUT /api/mobile-push'],{hash:'h1',user:{id:1},body:shared}).code,204,'The same browser can move its subscription to another account');
  assert.equal(owner(),1);
}
process.exit(0);
