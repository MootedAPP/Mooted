import {serverSource} from './source.mjs';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
const source=serverSource();
const start=source.indexOf('const discordTemplateCode='),end=source.indexOf("app.get('/api/communities',",start);
const db=new Database(':memory:');
db.exec(`CREATE TABLE communities(id INTEGER PRIMARY KEY,public_id TEXT,owner_id INTEGER,name TEXT,icon_url TEXT,invite_code TEXT,description TEXT);
CREATE TABLE community_members(community_id INTEGER,user_id INTEGER,role TEXT);
CREATE TABLE community_roles(id INTEGER PRIMARY KEY,community_id INTEGER,name TEXT,color TEXT,permissions_json TEXT,position INTEGER,mentionable INTEGER,hoisted INTEGER);
CREATE TABLE community_categories(id INTEGER PRIMARY KEY,community_id INTEGER,name TEXT,position INTEGER);
CREATE TABLE community_channels(id INTEGER PRIMARY KEY,public_id TEXT,community_id INTEGER,name TEXT,kind TEXT,position INTEGER,category_id INTEGER,topic TEXT,slowmode INTEGER,mature INTEGER,voice_user_limit INTEGER,voice_bitrate INTEGER);
CREATE TABLE community_channel_overrides(channel_id INTEGER,role_id INTEGER,allow_json TEXT,deny_json TEXT);CREATE TABLE community_channel_member_overrides(channel_id INTEGER,user_id INTEGER,allow_json TEXT,deny_json TEXT);
CREATE TABLE community_member_roles(community_id INTEGER,user_id INTEGER,role_id INTEGER);`);
const routes=new Map();let serial=0,requestUrl='';
const fixture={code:'example',name:'Template',serialized_source_guild:{name:'Imported server',roles:[{id:'everyone',name:'@everyone',permissions:'1024'},{id:'mod',name:'Moderator',permissions:'8192',color:0xabcdef,hoist:true},{id:'plain',name:'Uncoloured',color:0},{id:'white',name:'White',color:0xffffff}],channels:[{id:'category',name:'Chat',type:4,permission_overwrites:[{id:'everyone',type:0,allow:'0',deny:'1024'}]},{id:'text',name:'general',type:0,parent_id:'category',topic:'Welcome',permission_overwrites:[{id:'mod',type:0,allow:'2048',deny:'0'}]},{id:'voice',name:'Lounge',type:2,parent_id:'category',user_limit:8,bitrate:64000}]}};
vm.runInNewContext(source.slice(start,end),{app:{post:(path,...handlers)=>routes.set(path,handlers.at(-1))},requireUser:()=>{},db,fetch:async url=>{requestUrl=url;return {ok:true,json:async()=>fixture}},AbortSignal,denyRestricted:()=>false,LIMITS:{maxCommunities:100},serverLimitError:{code:'SERVER_LIMIT'},normalize:value=>value.trim(),blockedCommunityName:()=>false,uniquePublicId:()=>String(++serial),inviteCode:()=> 'invite',defaultRolePermissions:{},auditCommunity:()=>{},notifyUsers:()=>{},communitySummary:row=>row});
const response=()=>({statusCode:200,status(code){this.statusCode=code;return this},json(data){this.data=data;return this}});
let res=response();await routes.get('/api/discord-templates/preview')({body:{template:'https://discord.new/example'}},res);assert.equal(res.data.template.channelCount,2);assert.equal(res.data.template.roleCount,3);assert.equal(requestUrl,'https://discord.com/api/v10/guilds/templates/example');
res=response();await routes.get('/api/communities/import-discord-template')({user:{id:1},body:{template:'https://discord.com/template/example'}},res);assert.equal(res.statusCode,201);assert.equal(res.data.community.name,'Imported server');
const channels=db.prepare('SELECT * FROM community_channels ORDER BY id').all();assert.equal(channels.length,2);assert.equal(channels[0].topic,'Welcome');assert.ok(channels[0].category_id);assert.equal(channels[1].kind,'voice');assert.equal(channels[1].voice_user_limit,8);assert.equal(channels[1].voice_bitrate,64);
assert.equal(JSON.parse(db.prepare('SELECT deny_json FROM community_channel_overrides WHERE channel_id=?').get(channels[1].id).deny_json).viewChannel,true,'A child without an overwrite list inherits its category visibility deny');
const role=db.prepare("SELECT * FROM community_roles WHERE name='Moderator'").get();assert.equal(role.color,'#abcdef');assert.equal(JSON.parse(role.permissions_json).manageMessages,true);assert.equal(role.hoisted,1);assert.equal(db.prepare('SELECT COUNT(*) n FROM community_channel_overrides').get().n,2);
assert.equal(db.prepare("SELECT color FROM community_roles WHERE name='Uncoloured'").get().color,'');
assert.equal(db.prepare("SELECT color FROM community_roles WHERE name='White'").get().color,'#ffffff');
res=response();await routes.get('/api/discord-templates/preview')({body:{template:'not a template!'}},res);assert.equal(res.statusCode,400);
// The community limit is checked again after the template has been fetched: imports started in parallel must not all pass it.
{
  const limited=new Map();
  vm.runInNewContext(source.slice(start,end),{app:{post:(path,...handlers)=>limited.set(path,handlers.at(-1))},requireUser:()=>{},db,fetch:async()=>{await new Promise(resolve=>setTimeout(resolve,20));return {ok:true,json:async()=>fixture}},AbortSignal,denyRestricted:()=>false,LIMITS:{maxCommunities:1},serverLimitError:{code:'SERVER_LIMIT'},normalize:value=>value.trim(),blockedCommunityName:()=>false,uniquePublicId:()=>String(++serial),inviteCode:()=>'invite'+(++serial),defaultRolePermissions:{},auditCommunity:()=>{},notifyUsers:()=>{},communitySummary:row=>row});
  const attempts=[response(),response(),response()];
  await Promise.all(attempts.map(attempt=>limited.get('/api/communities/import-discord-template')({user:{id:2},body:{template:'https://discord.new/example'}},attempt)));
  assert.deepEqual(attempts.map(attempt=>attempt.statusCode).sort(),[201,403,403],'Only one of three parallel imports fits a limit of one community');
  assert.equal(db.prepare('SELECT COUNT(*) AS count FROM community_members WHERE user_id=2').get().count,1);
}
db.close();console.log('Discord template preview, invalid input, and import of categories, channels, voice settings, roles and permissions pass against an isolated database.');
