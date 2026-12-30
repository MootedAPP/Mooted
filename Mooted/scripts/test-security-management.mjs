import {serverSource} from './source.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import Database from 'better-sqlite3';
import {validRequestOrigin} from '../src/production-security.js';
import {clientKey} from '../src/api-protection.js';
import {MOOTED_PERMISSIONS} from '../src/bot-permissions.js';
import {botOwnRole,BOT_OWN_ROLE_ERROR} from '../src/bot-own-role.js';

const source=serverSource();
// Reuse an isolated fixture, never the application's real database.
const fixture=fs.readFileSync(new URL('./test-member-mod-view.mjs',import.meta.url),'utf8');
const db=vm.runInNewContext(fixture.slice(fixture.indexOf('const db='),fixture.indexOf('const source='))+'\ndb',{Database});
db.exec('ALTER TABLE community_roles ADD COLUMN mentionable INTEGER DEFAULT 0; ALTER TABLE community_roles ADD COLUMN hoisted INTEGER DEFAULT 0; ALTER TABLE community_roles ADD COLUMN icon TEXT DEFAULT \'\'');
db.exec('CREATE TABLE community_user_preferences(community_id INTEGER,user_id INTEGER,nickname TEXT)');
const routes=new Map();
const app=Object.fromEntries(['get','post','patch','delete'].map(method=>[method,(path,...handlers)=>routes.set(method+' '+path,handlers.at(-1))]));
const communityMembership=(c,u)=>db.prepare('SELECT m.*,c.owner_id FROM community_members m JOIN communities c ON c.id=m.community_id WHERE m.community_id=? AND m.user_id=?').get(c,u);
const context={notifyUsers(){},removeCommunityMember(){},seen:null,trackLastSeen(){},registerPrune(){},denyModeration2fa:()=>false,disconnectCommunityVoice(){},activeCommunityTimeout:()=>'',validRoleEmoji:()=>true,purgeDiscardedUploads(){},botOwnRole,BOT_OWN_ROLE_ERROR,db,app,communityMembership,MOOTED_PERMISSIONS,requireUser(){},normalize:value=>String(value||'').trim(),validRoleColour:()=>true,denyPermission:res=>res.status(403).json({error:'Denied'}),auditCommunity(){},notifyCommunity(){}};
const permissions=source.slice(source.indexOf('const communityPermissions='),source.indexOf('const communityRolePreviewPermissions='));
const helpers=source.slice(source.indexOf('const can='),source.indexOf('const mayChangePermissions='));
const lastHelper=source.slice(source.indexOf('const mayChangePermissions='),source.indexOf('\n',source.indexOf('const mayChangePermissions=')));
vm.runInNewContext(permissions+helpers+lastHelper+'\n'+source.slice(source.indexOf("app.post('/api/communities/:id/roles'"),source.indexOf("app.get('/api/communities/:id/invites'")),context);
function call(method,path,actor,params,body={}){const res={statusCode:200,status(code){this.statusCode=code;return this},json(data){this.data=data;return this},end(){return this}};routes.get(method+' '+path)({user:{id:actor},params,body},res);return res;}
const options=call('get','/api/communities/:id/members/:userId/edit-options',2,{id:1,userId:3});
assert.equal(options.statusCode,200);
assert.equal(options.data.mayRoles,true);
assert.ok(options.data.roles.every(role=>![2,4,5].includes(role.id)),'Editor hides roles at or above actor rank');
assert.equal(call('get','/api/communities/:id/members/:userId/edit-options',3,{id:1,userId:2}).statusCode,403,'Ordinary members cannot open moderator editing');
assert.equal(call('get','/api/communities/:id/members/:userId/edit-options',2,{id:1,userId:1}).statusCode,403,'Owner is protected');
const ownerOptions=call('get','/api/communities/:id/members/:userId/edit-options',1,{id:1,userId:1});
assert.equal(ownerOptions.data.mayRoles,true,'Server owner can edit own roles without privilege escalation');
assert.equal(call('patch','/api/communities/:id/members/:userId',1,{id:1,userId:1},{roleIds:[]}).statusCode,204);
const edit=(actor,id,permissions)=>call('patch','/api/roles/:id',actor,{id},{permissions});
assert.equal(edit(2,3,{administrator:true}).statusCode,403,'Role managers cannot grant Administrator');
assert.equal(edit(2,2,{}).statusCode,403,'Cannot edit own highest role');
assert.equal(edit(2,4,{}).statusCode,403,'Cannot edit a higher role');
assert.equal(edit(2,3,{sendMessages:true}).statusCode,204,'Can edit lower roles using owned permissions');
assert.equal(call('delete','/api/roles/:id',2,{id:4}).statusCode,403);
assert.equal(call('delete','/api/roles/:id',2,{id:2}).statusCode,403);
for(const target of [1,2,4])assert.equal(call('delete','/api/communities/:id/members/:userId',2,{id:1,userId:target}).statusCode>=400,true,'Owner, self and equal ranks protected');
const assign=(target,roleIds)=>call('patch','/api/communities/:id/members/:userId',2,{id:1,userId:target},{roleIds});
assert.equal(assign(3,[4]).statusCode,403,'Cannot assign Administrator');
assert.equal(assign(2,[4]).statusCode,403,'Cannot elevate self');
assert.equal(assign(3,[999]).statusCode,400,'Cannot assign nonexistent/foreign roles');
assert.equal(assign(999,[3]).statusCode,403,'Cannot add roles to nonmembers');
assert.equal(assign(3,[3,7]).statusCode,204,'Legitimate assignment works');
const created=call('post','/api/communities/:id/roles',2,{id:1},{name:'New role'});
assert.equal(created.statusCode,201);
assert.ok(db.prepare('SELECT position FROM community_roles WHERE id=?').get(created.data.id).position<10,'New role stays below creator');
assert.equal(edit(1,4,{administrator:true}).statusCode,204,'Owner retains management');
assert.equal(call('post','/api/communities/:id/roles',2,{id:1},{name:'@everyone'}).statusCode,400,'Cannot forge special everyone role');
assert.equal(call('patch','/api/roles/:id',2,{id:3},{name:'@everyone'}).statusCode,400);
// Role permissions are attacker-written JSON: a __proto__ entry must never be stored or read as Administrator.
{
  const can=vm.runInNewContext('can',context),storedRole=id=>db.prepare('SELECT permissions_json FROM community_roles WHERE id=?').get(id).permissions_json;
  const everyone=db.prepare("SELECT id,permissions_json FROM community_roles WHERE community_id=1 AND name='@everyone'").get(),before=JSON.parse(everyone.permissions_json||'{}');
  const planted=JSON.parse(JSON.stringify(before).replace(/}$/,`${Object.keys(before).length?',':''}"__proto__":{"administrator":true},"constructor":true,"toString":true,"sendMessages":"yes"}`));
  assert.ok(Object.hasOwn(planted,'__proto__'),'The request body carries an own __proto__ key, as JSON.parse produces');
  assert.equal(can(1,3,'manageCommunity'),false,'Baseline: an ordinary member does not hold Manage Community');
  const response=edit(2,everyone.id,planted);
  assert.ok([204,403].includes(response.statusCode));
  for(const key of ['__proto__','constructor','toString'])assert.ok(!storedRole(everyone.id).includes(key),`A role never stores ${key}`);
  assert.ok(Object.values(JSON.parse(storedRole(everyone.id))).every(value=>typeof value==='boolean'),'Stored permissions are booleans');
  // Even a row written before the fix (or straight into the database) must not grant anything when it is read.
  db.prepare('UPDATE community_roles SET permissions_json=? WHERE id=?').run(JSON.stringify(before).replace(/}$/,`${Object.keys(before).length?',':''}"__proto__":{"administrator":true},"constructor":true,"manageCommunity":1}`),everyone.id);
  for(const permission of ['administrator','manageCommunity','manageRoles','constructor','toString','__proto__','hasOwnProperty'])assert.equal(can(1,3,permission),false,`A planted row cannot grant ${permission}`);
  assert.equal(can(1,1,'manageCommunity'),true,'The owner keeps every permission');
  db.prepare('UPDATE community_roles SET permissions_json=? WHERE id=?').run(everyone.permissions_json,everyone.id);
  assert.equal(edit(2,3,{constructor:true}).statusCode,204,'Unknown keys are dropped, not granted');
  assert.ok(!storedRole(3).includes('constructor'));
}
let override;
context.app.put=(_path,_auth,handler)=>override=handler;
vm.runInNewContext(source.slice(source.indexOf("app.put('/api/channels/:id/overrides/:roleId'"),source.indexOf("app.post('/api/communities/:id/roles'")),context);
const moderator=db.prepare('SELECT permissions_json FROM community_roles WHERE id=2').get();
db.prepare('UPDATE community_roles SET permissions_json=? WHERE id=2').run(JSON.stringify({...JSON.parse(moderator.permissions_json),manageChannels:true}));
for(const [roleId,allow,deny] of [[3,{administrator:true},{}],[3,{}, {administrator:true}],[4,{viewChannel:true},{}]]){
  const res={status(code){this.code=code;return this},json(){return this}};
  override({params:{id:11,roleId},user:{id:2},body:{allow,deny}},res);
  assert.equal(res.code,403,'Overrides cannot grant unowned permissions or change higher roles');
}
// Channel resolution accepts any truthy override entry, while the escalation check compares literal true. A value such as 1 must
// therefore never be stored, or a role manager could grant a permission they do not hold.
{
  const can=vm.runInNewContext('can',context),res={status(code){this.code=code;return this},json(){return this},end(){return this}};
  db.exec('CREATE UNIQUE INDEX community_channel_override_key ON community_channel_overrides(channel_id,role_id)'); // the real table has this primary key
  assert.equal(can(1,3,'manageCommunity',11),false,'Baseline: the member does not hold Manage Community in the channel');
  override({params:{id:11,roleId:3},user:{id:2},body:{allow:{manageCommunity:1,administrator:'yes',sendMessages:true,constructor:true},deny:{banMembers:1}}},res);
  const stored=db.prepare('SELECT allow_json,deny_json FROM community_channel_overrides WHERE channel_id=11 AND role_id=3').get();
  assert.deepEqual([JSON.parse(stored?.allow_json||'{}'),JSON.parse(stored?.deny_json||'{}')],[{sendMessages:true},{}],'Only known permissions with a literal boolean are stored');
  for(const permission of ['manageCommunity','administrator'])assert.equal(can(1,3,permission,11),false,`A truthy override entry cannot grant ${permission}`);
  // An entry written before validation is still treated as set when someone tries to change it.
  db.prepare('UPDATE community_channel_overrides SET allow_json=? WHERE channel_id=11 AND role_id=3').run(JSON.stringify({manageCommunity:1}));
  const removal={status(code){this.code=code;return this},json(){return this},end(){return this}};
  override({params:{id:11,roleId:3},user:{id:2},body:{allow:{},deny:{}}},removal);
  assert.equal(removal.code,403,'Changing a legacy truthy entry needs the permission it grants');
  db.prepare('DELETE FROM community_channel_overrides WHERE channel_id=11 AND role_id=3').run();
}

let setup;
vm.runInNewContext(source.slice(source.indexOf("app.post('/api/account/2fa/setup'"),source.indexOf("app.post('/api/account/2fa/enable'")),{app:{post:(_path,_auth,handler)=>setup=handler},requireUser(){}});
const result={status(code){this.code=code;return this},json(){return this}};
await setup({user:{totp_enabled:1}},result);
assert.equal(result.code,409,'Existing 2FA cannot be disabled through setup');
assert.ok(!source.slice(source.indexOf('const requireGiftStaff='),source.indexOf('\n',source.indexOf('const requireGiftStaff='))).includes('badges'),'Presentation badges cannot grant staff gifts');
db.close();
console.log('Legacy management hierarchy, privilege escalation, role assignment, 2FA reset and gift authorization checks passed.');

const middleware=[];
vm.runInNewContext(source.slice(source.indexOf('// Reject cross-site cookie-authenticated writes'),source.indexOf("app.use('/api',liveInvalidationMiddleware")),{app:{use:(_path,handler)=>middleware.push(handler)},clientKey,cookieName:'session',validRequestOrigin,production:false,siteOrigin:'https://mooted.example',URL,Date,setInterval:()=>({unref(){}})});
function requestGate(index,headers={},path='/login',method='POST'){
  let passed=false;const res={status(code){this.code=code;return this},set(){return this},json(){return this}};
  middleware[index]({method,path,ip:'test-ip',cookies:{session:'token'},get:key=>headers[key]},res,()=>passed=true);
  return {passed,code:res.code};
}
assert.equal(requestGate(0,{origin:'https://evil.example',host:'mooted.example'}).code,403);
assert.equal(requestGate(0,{'sec-fetch-site':'cross-site'}).code,403);
assert.equal(requestGate(0,{origin:'https://mooted.example',host:'mooted.example'}).passed,true);
assert.equal(requestGate(0,{origin:'bad-url'}).code,403);
assert.equal(requestGate(0,{},'/messages','GET').passed,true);
for(let i=0;i<20;i++)assert.equal(requestGate(1).passed,true);
assert.equal(requestGate(1).code,429,'Repeated password/2FA guesses are throttled');
for(const path of ['/LOGIN','/login/','/Login/'])assert.equal(requestGate(1,{},path).code,429,'Case and a trailing slash do not open a fresh bucket');
assert.equal(requestGate(0,{'sec-fetch-site':'cross-site'},'/LOGIN').code,403);
middleware[0]({method:'POST',path:'/Account/Recovery/start',ip:'test-ip',cookies:{},get:key=>({'sec-fetch-site':'cross-site'})[key]},{status(code){assert.equal(code,403);return this},json(){return this}},()=>assert.fail('Origin check must not depend on path case'));
assert.equal(requestGate(1,{},'/messages').passed,true,'Normal chat unaffected');

let connect,wsOptions;
class FakeWebSocketServer{constructor(options){wsOptions=options}on(_event,handler){connect=handler}}
vm.runInNewContext(source.slice(source.indexOf('const wss=new WebSocketServer'),source.indexOf('const expireTimedStatuses=')),{WebSocketServer:FakeWebSocketServer,httpServer:{},URL,cookieName:'session',validRequestOrigin,production:false,siteOrigin:'https://mooted.example',app:{get:()=>()=>false},securityEvent(){},addressPrefix:()=>''});
assert.equal(wsOptions.maxPayload,64*1024);
for(const headers of [{origin:'https://evil.example',host:'mooted.example'},{host:'mooted.example',cookie:'session=%ZZ'}]){
  const socket={on(){},close(code){this.code=code}};connect(socket,{headers});assert.equal(socket.code,1008);
}
console.log('Cross-site writes, authentication throttling and WebSocket origin/cookie/payload checks passed.');
