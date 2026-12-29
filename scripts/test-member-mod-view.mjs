import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import fs from 'node:fs';
import vm from 'node:vm';
import {registerMemberModView} from './member-mod-view.mjs';

const db=new Database(':memory:');
db.exec(`CREATE TABLE communities(id INTEGER PRIMARY KEY,public_id TEXT,name TEXT,owner_id INTEGER);
CREATE TABLE users(id INTEGER PRIMARY KEY,public_id TEXT,username TEXT,display_name TEXT,avatar_url TEXT DEFAULT '',created_at TEXT DEFAULT CURRENT_TIMESTAMP,is_bot INTEGER DEFAULT 0);
CREATE TABLE community_members(community_id INTEGER,user_id INTEGER,joined_at TEXT DEFAULT CURRENT_TIMESTAMP,timeout_until TEXT DEFAULT '',PRIMARY KEY(community_id,user_id));
CREATE TABLE community_roles(id INTEGER PRIMARY KEY,community_id INTEGER,name TEXT,color TEXT DEFAULT '#999999',position INTEGER,permissions_json TEXT);
CREATE TABLE community_member_roles(community_id INTEGER,user_id INTEGER,role_id INTEGER,PRIMARY KEY(community_id,user_id,role_id));
CREATE TABLE community_channels(id INTEGER PRIMARY KEY,public_id TEXT,community_id INTEGER,name TEXT);
CREATE TABLE community_channel_overrides(channel_id INTEGER,role_id INTEGER,allow_json TEXT,deny_json TEXT);CREATE TABLE community_channel_member_overrides(channel_id INTEGER,user_id INTEGER,allow_json TEXT,deny_json TEXT);
CREATE TABLE community_messages(id INTEGER PRIMARY KEY,channel_id INTEGER,user_id INTEGER,content TEXT,image_url TEXT DEFAULT '',created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE community_forum_posts(id INTEGER PRIMARY KEY,channel_id INTEGER,user_id INTEGER,content TEXT,image_url TEXT DEFAULT '',created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE community_forum_replies(id INTEGER PRIMARY KEY,post_id INTEGER,user_id INTEGER,content TEXT,image_url TEXT DEFAULT '',created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE community_audit_log(id INTEGER PRIMARY KEY,community_id INTEGER,actor_id INTEGER,action TEXT,target TEXT,details TEXT,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE community_bans(community_id INTEGER,user_id INTEGER,moderator_id INTEGER,reason TEXT,PRIMARY KEY(community_id,user_id));
INSERT INTO communities VALUES(1,'community-one','Test',1),(2,'community-two','Other',7);
INSERT INTO community_channels VALUES(11,'public-channel',1,'general'),(12,'private-channel',1,'private'),(21,'other-channel',2,'other');
INSERT INTO community_messages(id,channel_id,user_id,content) VALUES(1,11,3,'Visible message'),(2,12,3,'Hidden message'),(3,21,3,'Other server message');
INSERT INTO community_forum_posts(id,channel_id,user_id,content,image_url) VALUES(1,11,3,'https://example.com','/community-uploads/test.png');
INSERT INTO community_forum_replies(id,post_id,user_id,content) VALUES(1,1,3,'Visible reply');
INSERT INTO community_audit_log(community_id,actor_id,action,target,details) VALUES(1,2,'MEMBER_TIMEOUT','3','Context'),(2,3,'OTHER_COMMUNITY','3','Private audit');`);
for(let id=1;id<=7;id++){db.prepare('INSERT INTO users(id,public_id,username,display_name) VALUES(?,?,?,?)').run(id,String(100+id),id===6?'Morgan':'user'+id,'Member '+id);db.prepare('INSERT INTO community_members(community_id,user_id) VALUES(1,?)').run(id);}
const basic={viewChannel:true,readHistory:true,sendMessages:true},mod={manageMessages:true,manageRoles:true,kickMembers:true,banMembers:true,moderateMembers:true,viewAuditLog:true};
for(const [id,name,position,permissions] of [[1,'@everyone',0,basic],[2,'Moderator',10,mod],[3,'Member',1,{}],[4,'Admin',20,{administrator:true}],[5,'Peer',10,{}],[6,'Reader mod',2,{manageMessages:true}],[7,'Assignable',3,{sendMessages:true}]])db.prepare('INSERT INTO community_roles(id,community_id,name,position,permissions_json) VALUES(?,1,?,?,?)').run(id,name,position,JSON.stringify(permissions));
for(const [user,role] of [[2,2],[3,3],[4,5],[5,6]])db.prepare('INSERT INTO community_member_roles VALUES(1,?,?)').run(user,role);
db.prepare('INSERT INTO community_channel_overrides VALUES(12,1,?,?)').run('{}',JSON.stringify({viewChannel:true}));
const source=fs.readFileSync(new URL('../server.js',import.meta.url),'utf8'),helper=source.slice(source.indexOf('const communityPermissions='),source.indexOf('const communityRolePreviewPermissions='));
const communityMembership=(communityId,userId)=>db.prepare('SELECT m.*,c.owner_id FROM community_members m JOIN communities c ON c.id=m.community_id WHERE m.community_id=? AND m.user_id=?').get(communityId,userId);
const communityPermissions=vm.runInNewContext(helper+'\ncommunityPermissions',{db,communityMembership});
const routes=new Map(),disconnected=[];
// Kick and ban use the server's shared removal helper; it also clears tables the Mod View itself never reads.
db.exec('CREATE TABLE community_categories(id INTEGER PRIMARY KEY,community_id INTEGER);CREATE TABLE community_category_member_overrides(category_id INTEGER,user_id INTEGER,allow_json TEXT,deny_json TEXT);CREATE TABLE community_user_preferences(community_id INTEGER,user_id INTEGER,nickname TEXT);INSERT INTO community_categories VALUES(31,1)');
const removal=source.indexOf('const removeCommunityMember='),removeMember=vm.runInNewContext(source.slice(removal,source.indexOf('})()',removal)+4)+';removeCommunityMember',{db});
registerMemberModView({get:(path,_auth,handler)=>routes.set('GET '+path,handler),post:(path,_auth,handler)=>routes.set('POST '+path,handler)},{db,requireUser(){},communityPermissions,can:(c,u,p,ch)=>Boolean(communityPermissions(c,u,ch)?.[p]),defaultRolePermissions:{...basic,...mod},auditCommunity:(c,a,action,target,details)=>db.prepare('INSERT INTO community_audit_log(community_id,actor_id,action,target,details) VALUES(?,?,?,?,?)').run(c,a,action,target,details),notifyCommunity(){},notifyUsers(){},disconnectMember:(c,u)=>disconnected.push([c,u]),removeMember});
function call(actor,target,body=null,query={},community=1){const res={statusCode:200,status(code){this.statusCode=code;return this},json(data){this.data=data;return this}};routes.get((body?'POST /api/communities/:id/members/:userId/mod-action':'GET /api/communities/:id/members/:userId/mod-view'))({user:{id:actor},params:{id:community,userId:target},body,query},res);return res;}
try{
  assert.equal(call(6,3).statusCode,403,'Staff usernames cannot bypass permissions');
  assert.equal(call(2,3,null,{},2).statusCode,403,'No cross-server access');
  let result=call(2,3);assert.equal(result.statusCode,200);assert.equal(result.data.counts.messages,3);assert.equal(result.data.counts.links,1);assert.equal(result.data.counts.media,1);assert.equal(result.data.counts.audit,1);assert.equal(result.data.recent.some(m=>m.content.includes('Hidden')||m.content.includes('Other server')),false);assert.ok(!('email' in result.data.member));
  assert.equal(call(5,3).data.audit,null,'Audit permission is separate');
  assert.equal(call(2,1,{action:'kick'}).statusCode,403,'Owner protected');
  assert.equal(call(2,2,{action:'ban'}).statusCode,403,'Self protected');
  assert.equal(call(2,4,{action:'kick'}).statusCode,403,'Equal rank protected');
  assert.equal(call(6,3,{action:'ban'}).statusCode,403,'No mutation without permissions');
  assert.equal(call(2,3,{action:'roles',roleIds:[3,4]}).statusCode,403,'Cannot assign higher administrator role');
  assert.equal(call(2,3,{action:'roles',roleIds:[3,999]}).statusCode,403,'Cannot assign unknown role');
  assert.equal(call(2,3,{action:'roles',roleIds:[3,7]}).statusCode,200,'Lower roles allowed');
  assert.equal(call(2,3,{action:'timeout',minutes:-1}).statusCode,400);
  assert.equal(call(2,3,{action:'timeout',minutes:10,reason:'Test'}).statusCode,200);assert.ok(db.prepare('SELECT timeout_until FROM community_members WHERE user_id=3').get().timeout_until);assert.deepEqual(disconnected[0],[1,3]);
  const timedOut=communityPermissions(1,3,11);assert.equal(timedOut.sendMessages,false);assert.equal(timedOut.addReactions,false);assert.equal(timedOut.connect,false);assert.equal(timedOut.readHistory,true);
  db.prepare("UPDATE community_members SET timeout_until='2000-01-01T00:00:00.000Z' WHERE user_id=3").run();assert.equal(communityPermissions(1,3,11).sendMessages,true,'Expired timeouts no longer restrict members');
  assert.equal(call(2,3,{action:'timeout',minutes:40320}).statusCode,200,'Four-week timeouts supported');
  db.prepare('INSERT INTO community_member_roles VALUES(1,4,4)').run();assert.equal(call(1,4,{action:'timeout',minutes:10}).statusCode,403,'Administrators are protected from timeout');
  assert.equal(call(2,3,{action:'timeout',minutes:0}).statusCode,200);assert.equal(db.prepare('SELECT timeout_until FROM community_members WHERE user_id=3').get().timeout_until,'');
  // A removed member keeps nothing: roles, personal overrides and the community profile go with the membership.
  db.prepare('INSERT INTO community_channel_member_overrides VALUES(12,3,?,?)').run(JSON.stringify({viewChannel:true}),'{}');db.prepare('INSERT INTO community_category_member_overrides VALUES(31,3,?,?)').run(JSON.stringify({viewChannel:true}),'{}');db.prepare("INSERT INTO community_user_preferences VALUES(1,3,'Owner')").run();
  assert.ok(db.prepare('SELECT COUNT(*) AS count FROM community_member_roles WHERE community_id=1 AND user_id=3').get().count>=2,'Fixture: the member holds roles before the ban');
  assert.equal(Boolean(communityPermissions(1,3,12)?.viewChannel),true,'Fixture: a personal override opens the private channel');
  assert.equal(call(2,3,{action:'ban',reason:'Test ban'}).statusCode,200);
  for(const table of ['community_member_roles','community_channel_member_overrides','community_category_member_overrides','community_user_preferences'])assert.equal(db.prepare(`SELECT COUNT(*) AS count FROM ${table} WHERE user_id=3`).get().count,0,`A ban leaves nothing behind in ${table}`);
  db.prepare('INSERT INTO community_members(community_id,user_id) VALUES(1,3)').run();assert.equal(Boolean(communityPermissions(1,3,12)?.viewChannel),false,'Rejoining does not bring back a personal override');db.prepare('DELETE FROM community_members WHERE community_id=1 AND user_id=3').run();assert.equal(db.prepare('SELECT reason FROM community_bans WHERE user_id=3').get().reason,'Test ban');assert.equal(db.prepare('SELECT * FROM community_members WHERE user_id=3').get(),undefined);
  assert.equal(call(2,3).statusCode,404,'Removed member no longer exposed');
  db.prepare('INSERT INTO community_member_roles VALUES(1,7,7)').run();
  assert.equal(call(2,7,{action:'kick',reason:'Test kick'}).statusCode,200);
  assert.equal(db.prepare('SELECT COUNT(*) AS count FROM community_member_roles WHERE user_id=7').get().count,0,'A kick removes the role assignments');
  assert.equal(db.prepare('SELECT * FROM community_members WHERE user_id=7').get(),undefined);
  console.log('Mod View permission, private-channel, audit, hierarchy, role, timeout and ban checks passed.');
}finally{db.close()}
{
  // The app offers timeouts only with the permission, and other members' timeouts never reach people without it.
  const {readFileSync}=await import('node:fs'),read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
  const server=read('server.js'),menu=read('src/member-context-menu.jsx');
  assert.match(server,/seesTimeout=member=>member\.timeoutUntil&&Date\.parse\(member\.timeoutUntil\)>Date\.now\(\)&&\(mayTimeout\|\|member\.id===req\.user\.id\)/);
  assert.match(server,/timeoutUntil:seesTimeout\(member\)\?member\.timeoutUntil:undefined/);
  assert.match(menu,/hierarchy&&!targetAdmin&&allowed\('moderateMembers'\)&&\(isTimedOut/);
  console.log('Timeout visibility checks passed.');
}
