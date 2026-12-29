// Regression tests for the community findings of the security audit.
// Starts its own server from this checkout on a loopback port with a temporary data directory and removes both afterwards.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import Database from 'better-sqlite3';
import WebSocket from 'ws';
// Staff are named in the environment only, so accounts this test makes staff get an ID from this range.
process.env.MOOTED_PURPLE=Array.from({length:99},(_,index)=>String(900000000001+index)).join();

const root=path.resolve(import.meta.dirname,'..'),port=Number(process.env.AUDIT_COMMUNITY_TEST_PORT||4402),origin=`http://127.0.0.1:${port}`;
const directory=await fs.mkdtemp(path.join(os.tmpdir(),'mooted-audit-community-'));
const env={...process.env,PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:directory,NODE_ENV:'test',MOOTED_ADMIN_IDS:''};
let server,diagnostics='';
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function start(){
  server=spawn(process.execPath,['server.js'],{cwd:root,env,windowsHide:true,stdio:['ignore','pipe','pipe']});
  server.stderr.on('data',data=>diagnostics+=data);
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Startup timeout: '+diagnostics)),30000);server.once('exit',code=>{clearTimeout(timer);reject(Error('Server exited '+code+': '+diagnostics))});server.stdout.on('data',data=>{diagnostics+=data;if(String(data).includes('server listening')){clearTimeout(timer);resolve()}})});
}
async function stop(){if(server&&server.exitCode===null){const exited=new Promise(resolve=>server.once('exit',resolve));server.kill();await exited}}
const database=()=>new Database(path.join(directory,'mooted.db'));
const sql=(statement,...values)=>{const db=database();try{const prepared=db.prepare(statement);return prepared.reader?prepared.all(...values):prepared.run(...values)}finally{db.close()}};

async function api(user,method,url,body){
  const headers={Origin:origin};if(user?.cookie)headers.Cookie=user.cookie;if(body!==undefined)headers['Content-Type']='application/json';
  const response=await fetch(origin+url,{method,headers,body:body===undefined?undefined:JSON.stringify(body)}),text=await response.text();
  let data=null;try{data=text?JSON.parse(text):null}catch{data=text}
  return {status:response.status,data};
}
let counter=0;
async function register(displayName){
  // Random hex or digits can spell a blocked word once the name filter reads digits as letters, so the suffix uses letters that cannot.
  const number=++counter,stamp=Array.from({length:10},()=>'qxzvw'[crypto.randomInt(5)]).join(''),username=`audit${number}${stamp}`;
  const response=await fetch(origin+'/api/register',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({email:`${username}@example.test`,username,displayName:displayName||`Audit User ${number}`,password:`Audit-test-${stamp}-${number}`,birthday:'1990-01-01'})});
  assert.ok([200,201].includes(response.status),'Registration works on a loopback test server: '+response.status+' '+await response.clone().text());
  const cookie=response.headers.getSetCookie().map(value=>value.split(';')[0]).filter(value=>value.startsWith('mooted_session=')).join('; '),user={cookie,username};
  const me=await api(user,'GET','/api/me');user.id=me.data.user?.id??me.data.id;
  return user;
}
const createCommunity=async(owner,name)=>(await api(owner,'POST','/api/communities',{name})).data.community;
const detail=async(user,id)=>(await api(user,'GET',`/api/communities/${id}`)).data;
const join=(user,code)=>api(user,'POST','/api/communities/join',{invite:code});
const invite=async(user,communityId,options={})=>(await api(user,'POST',`/api/communities/${communityId}/invite`,options)).data;
const memberOf=async(viewer,communityId,user)=>(await detail(viewer,communityId)).members.find(member=>member.id===user.id);
const voiceJoin=async(user,channelId)=>{
  const socket=new WebSocket(`ws://127.0.0.1:${port}/ws`,{headers:{Cookie:user.cookie,Origin:origin}});
  await new Promise((resolve,reject)=>{socket.on('open',resolve);socket.on('error',reject)});
  const joined=new Promise(resolve=>socket.on('message',raw=>{const message=JSON.parse(String(raw));if(['voice-participants','voice-error'].includes(message.type))resolve(message)}));
  socket.send(JSON.stringify({type:'voice-join',channelId,peerId:'audit-peer-'+crypto.randomBytes(6).toString('hex')}));
  assert.equal((await joined).type,'voice-participants','The member can join the voice channel');
  return socket;
};
const inVoice=async(viewer,communityId,channelId,user)=>(await detail(viewer,communityId)).channels.find(channel=>channel.id===channelId).voiceParticipants.some(participant=>participant.id===user.id);

try{
  await start();
  const alice=await register('Owner Alice'),bob=await register('Member Bob'),carol=await register('Member Carol'),nora=await register('Outsider Nora');

  // ---- a kicked or banned member keeps nothing, so a rejoin (or an unban) starts from @everyone. they also leave voice.
  {
    const community=await createCommunity(alice,'Audit Removal');
    const link=await invite(alice,community.id,{expiresDays:0});
    assert.equal((await join(bob,link.code)).status,200);assert.equal((await join(carol,link.code)).status,200);
    const role=(await api(alice,'POST',`/api/communities/${community.id}/roles`,{name:'Moderator'})).data;
    assert.equal((await api(alice,'PATCH',`/api/roles/${role.id}`,{permissions:{kickMembers:true,banMembers:true,manageRoles:true,manageCommunity:true,manageMessages:true}})).status,204);
    assert.equal((await api(alice,'PATCH',`/api/communities/${community.id}/members/${bob.id}`,{roleIds:[role.id]})).status,204);
    assert.equal((await api(bob,'PATCH',`/api/communities/${community.id}/preferences`,{nickname:'Bobby'})).status,200);
    const voice=(await detail(alice,community.id)).channels.find(channel=>channel.kind==='voice');
    let socket=await voiceJoin(bob,voice.id);
    assert.equal(await inVoice(alice,community.id,voice.id,bob),true);
    assert.equal((await api(alice,'DELETE',`/api/communities/${community.id}/members/${bob.id}`)).status,204,'The owner kicks the moderator');
    await sleep(150);
    assert.equal(await inVoice(alice,community.id,voice.id,bob),false,'A kicked member is removed from the voice room on the server');
    socket.close();
    assert.equal((await api(bob,'GET',`/api/communities/${community.id}`)).status,404);
    assert.equal(sql('SELECT COUNT(*) AS count FROM community_member_roles WHERE community_id=? AND user_id=?',community.id,bob.id)[0].count,0,'A kick removes every role assignment');
    assert.equal((await join(bob,link.code)).status,200,'The kicked member can rejoin with a valid invite');
    const rejoined=await memberOf(alice,community.id,bob),everyone=(await detail(alice,community.id)).roles.find(item=>item.name==='@everyone');
    assert.deepEqual(rejoined.roleIds,[everyone.id],'After the rejoin the member holds only @everyone');
    assert.equal(rejoined.displayName,'Member Bob','The community nickname is gone as well');
    assert.equal((await api(bob,'DELETE',`/api/communities/${community.id}/members/${carol.id}`)).status,403,'The regained membership carries no kick permission');
    // Classic ban, then unban and rejoin.
    assert.equal((await api(alice,'PATCH',`/api/communities/${community.id}/members/${carol.id}`,{roleIds:[role.id]})).status,204);
    socket=await voiceJoin(carol,voice.id);
    assert.equal((await api(alice,'POST',`/api/communities/${community.id}/bans`,{username:carol.username})).status,201);
    await sleep(150);
    assert.equal(await inVoice(alice,community.id,voice.id,carol),false,'A banned member is removed from the voice room on the server');
    socket.close();
    assert.equal((await api(alice,'DELETE',`/api/communities/${community.id}/bans/${carol.id}`)).status,204);
    assert.equal((await join(carol,link.code)).status,200);
    assert.deepEqual((await memberOf(alice,community.id,carol)).roleIds,[everyone.id],'An unbanned member does not get the old roles back');
    // Mod View ban.
    assert.equal((await api(alice,'PATCH',`/api/communities/${community.id}/members/${carol.id}`,{roleIds:[role.id]})).status,204);
    assert.equal((await api(alice,'POST',`/api/communities/${community.id}/members/${carol.id}/mod-action`,{action:'ban',reason:'test'})).status,200);
    assert.equal(sql('SELECT COUNT(*) AS count FROM community_member_roles WHERE community_id=? AND user_id=?',community.id,carol.id)[0].count,0,'A Mod View ban removes every role assignment');
    assert.equal((await api(alice,'DELETE',`/api/communities/${community.id}/bans/${carol.id}`)).status,204);
    // Leaving drops the voice session too.
    assert.equal((await join(carol,link.code)).status,200);
    socket=await voiceJoin(carol,voice.id);
    assert.equal((await api(carol,'POST',`/api/communities/${community.id}/leave`)).status,204);
    await sleep(150);
    assert.equal(await inVoice(alice,community.id,voice.id,carol),false,'Leaving a community leaves its voice rooms');
    socket.close();
    // Rows left behind by a kick before this fix are removed when the server starts.
    assert.equal((await join(carol,link.code)).status,200);
    await stop();
    {const db=database();db.prepare('DELETE FROM community_members WHERE community_id=? AND user_id=?').run(community.id,carol.id);db.prepare('INSERT OR IGNORE INTO community_member_roles(community_id,user_id,role_id) VALUES(?,?,?)').run(community.id,carol.id,role.id);db.close()}
    await start();
    assert.equal(sql('SELECT COUNT(*) AS count FROM community_member_roles WHERE community_id=? AND user_id=?',community.id,carol.id)[0].count,0,'Startup removes role rows of former members');
    assert.ok(sql('SELECT COUNT(*) AS count FROM community_member_roles WHERE community_id=? AND user_id=?',community.id,bob.id)[0].count>0,'Startup keeps the roles of current members');
    console.log('kick, ban, Mod View ban and leave remove roles, overrides, profile and the voice session.');
  }
  // ---- the settings route writes an allow-list of validated keys; discoverable belongs to staff.
  {
    const staff=await register('Staff Sam');sql("UPDATE users SET public_id=CAST(900000000000+id AS TEXT) WHERE id=?",staff.id);
    const community=await createCommunity(alice,'Audit Settings'),link=await invite(alice,community.id,{expiresDays:0});
    const preview=async()=>(await api(null,'GET',`/api/invites/${link.code}/preview`)).data.community;
    const stored=()=>JSON.parse(sql('SELECT settings_json FROM communities WHERE id=?',community.id)[0].settings_json);
    const patch=settings=>api(alice,'PATCH',`/api/communities/${community.id}`,{settings});
    assert.equal((await patch({partnered:true,discoverable:true,anythingElse:{nested:'stored verbatim'},__proto__:{polluted:true}})).status,200,'Unknown keys are ignored, not rejected: the settings page sends every stored key back');
    assert.equal((await preview()).discoverable,false,'A manager cannot grant the Discoverable flag');
    assert.deepEqual(Object.keys(stored()),[],'Nothing outside the allow-list is stored');
    const general=(await detail(alice,community.id)).channels.find(channel=>channel.kind==='text'),role=(await api(alice,'POST',`/api/communities/${community.id}/roles`,{name:'Helper'})).data;
    const saved=await patch({defaultNotifications:'mentions',verification:'low',welcomeMessages:false,systemChannelId:general.id,rulesChannelId:general.id,autoRoleIds:[role.id],autoMod:{enabled:true,rules:[null,{name:'Words',keywords:['secret-keyword'],alertChannelId:general.id,exemptRoleIds:[role.id,999999],exemptChannelIds:[general.id,999999],extra:'dropped'}]}});
    assert.equal(saved.status,200);
    const settings=stored();
    assert.deepEqual([settings.defaultNotifications,settings.verification,settings.welcomeMessages,settings.systemChannelId,settings.rulesChannelId,settings.autoRoleIds],['mentions','low',false,general.id,general.id,[role.id]],'The keys the settings page uses are still saved');
    assert.equal(settings.autoMod.rules.length,1);assert.deepEqual([settings.autoMod.rules[0].alertChannelId,settings.autoMod.rules[0].exemptRoleIds,settings.autoMod.rules[0].exemptChannelIds,settings.autoMod.rules[0].extra],[general.id,[role.id],[general.id],undefined],'AutoMod rules are validated field by field');
    assert.equal((await patch({defaultNotifications:'everything',verification:{level:'none'}})).status,200);
    assert.deepEqual([stored().defaultNotifications,stored().verification],['mentions','low'],'Invalid values are ignored');
    const foreign=await createCommunity(bob,'Audit Foreign'),foreignChannel=(await detail(bob,foreign.id)).channels.find(channel=>channel.kind==='text');
    assert.equal((await patch({updatesChannelId:foreignChannel.id})).status,400,'A channel of another community is refused');
    // Staff list the community, then remove it; the owner cannot put it back.
    const listed=async()=>(await api(nora,'GET','/api/discovery')).data.communities.filter(item=>item.id===community.id).length;
    assert.equal(await listed(),0);
    assert.equal((await api(staff,'PATCH',`/api/staff/communities/${community.id}`,{discoverable:true})).status,200);
    assert.equal(await listed(),1,'Staff can list a community in Discovery');
    assert.equal((await api(alice,'PATCH',`/api/communities/${community.id}`,{name:'Audit Settings',settings:{...(await detail(alice,community.id)).community.settings,discoverable:false}})).status,200);
    assert.equal(await listed(),1,'The owner route cannot change the flag in either direction');
    assert.equal((await api(staff,'PATCH',`/api/staff/communities/${community.id}`,{discoverable:false})).status,200);
    assert.equal(await listed(),0);
    assert.equal((await patch({discoverable:true})).status,200);
    assert.equal(await listed(),0,'After a staff removal the owner cannot list the community again');
    assert.equal((await api(nora,'POST',`/api/discovery/${community.id}/join`)).status,404);
    // A template copies only manager-writable settings, translated to the new community.
    sql("UPDATE communities SET settings_json=json_set(settings_json,'$.partnered',json('true'),'$.discoverable',json('true'),'$.requireModerator2fa',json('true'),'$.junk','x') WHERE id=?",community.id);
    const template=(await api(alice,'POST',`/api/communities/${community.id}/templates`,{name:'Audit template'})).data.template;
    const copy=(await api(bob,'POST',`/api/community-templates/${template.code}/use`,{name:'Audit Copy'})).data.community;
    const copied=JSON.parse(sql('SELECT settings_json FROM communities WHERE id=?',copy.id)[0].settings_json),copyDetail=await detail(bob,copy.id),copyGeneral=copyDetail.channels.find(channel=>channel.name===general.name&&channel.kind==='text'),copyRole=copyDetail.roles.find(item=>item.name==='Helper');
    for(const key of ['partnered','discoverable','requireModerator2fa','junk'])assert.ok(!(key in copied),`A template does not copy ${key}`);
    assert.deepEqual([copied.defaultNotifications,copied.welcomeMessages,copied.rulesChannelId,copied.autoRoleIds,copied.autoMod.rules[0].alertChannelId,copied.autoMod.rules[0].exemptRoleIds],['mentions',false,copyGeneral.id,[copyRole.id],copyGeneral.id,[copyRole.id]],'Copied settings point at the new community\'s own channels and roles');
    sql("UPDATE communities SET settings_json=json_remove(settings_json,'$.partnered','$.discoverable','$.requireModerator2fa','$.junk') WHERE id=?",community.id);
    console.log('community settings accept an allow-list only; staff flags cannot be set by owners or copied by templates.');
  }
  // ---- reduced community objects for non-managers. the permanent invite code is limited and replaceable. invites are scoped.
  {
    const staff=await register('Staff Sue');sql("UPDATE users SET public_id=CAST(900000000000+id AS TEXT) WHERE id=?",staff.id);
    const community=await createCommunity(alice,'Audit Exposure'),permanent=community.inviteCode;
    assert.ok(permanent,'The creator receives the permanent invite code');
    assert.equal((await join(bob,permanent)).status,200);
    const general=(await detail(alice,community.id)).channels.find(channel=>channel.kind==='text'),everyone=(await detail(alice,community.id)).roles.find(role=>role.name==='@everyone');
    assert.equal((await api(alice,'PATCH',`/api/communities/${community.id}`,{settings:{rulesChannelId:general.id,autoMod:{enabled:true,rules:[{name:'Words',keywords:['secret-keyword']}]}}})).status,200);
    assert.equal((await api(staff,'PATCH',`/api/staff/communities/${community.id}`,{discoverable:true})).status,200);
    const listed=(await api(nora,'GET','/api/discovery')).data.communities.find(item=>item.id===community.id);
    assert.ok(listed,'The community is listed in Discovery');
    assert.deepEqual([listed.inviteCode,listed.ownerId,listed.settings],['',null,{discoverable:true}],'Discovery shows no invite code, owner ID or settings to people who are not members');
    assert.ok(!JSON.stringify(listed).includes('secret-keyword'));
    assert.equal(listed.discoverable,true);assert.equal(typeof listed.memberCount,'number');
    const own=async user=>(await api(user,'GET','/api/communities')).data.communities.find(item=>item.id===community.id);
    let seen=await own(bob);
    assert.deepEqual([seen.settings.rulesChannelId,seen.settings.autoMod,seen.ownerId,seen.inviteCode],[general.id,undefined,alice.id,permanent],'A member sees the rules channel but not the AutoMod lists');
    assert.equal((await detail(bob,community.id)).community.settings.autoMod,undefined);
    assert.equal((await detail(alice,community.id)).community.settings.autoMod.rules[0].keywords[0],'secret-keyword','Managers still get every setting');
    // Invites: a member sees and revokes only their own.
    const ownerInvite=await invite(alice,community.id),memberInvite=await invite(bob,community.id);
    const bobList=(await api(bob,'GET',`/api/communities/${community.id}/invites`)).data.invites;
    assert.deepEqual(bobList.map(item=>item.id),[memberInvite.id],'A member lists only their own invites');
    assert.equal((await api(bob,'DELETE',`/api/communities/${community.id}/invites/${ownerInvite.id}`)).status,403,'A member cannot revoke someone else\'s invite');
    assert.equal((await api(bob,'DELETE',`/api/communities/${community.id}/invites/permanent-${permanent}`)).status,403);
    assert.equal((await api(nora,'DELETE',`/api/communities/${community.id}/invites/${ownerInvite.id}`)).status,403);
    const ownerList=(await api(alice,'GET',`/api/communities/${community.id}/invites`)).data.invites;
    assert.deepEqual(ownerList.map(item=>item.id),[memberInvite.id,ownerInvite.id,`permanent-${permanent}`],'A manager lists every invite and the permanent code');
    assert.equal((await api(bob,'DELETE',`/api/communities/${community.id}/invites/${memberInvite.id}`)).status,204,'A member can revoke their own invite');
    assert.equal((await join(nora,memberInvite.code)).status,404);
    // Without Create Invites a member no longer receives the permanent code.
    assert.equal((await api(alice,'PATCH',`/api/roles/${everyone.id}`,{permissions:{...everyone.permissions,createInvites:false}})).status,204);
    seen=await own(bob);assert.equal(seen.inviteCode,'','A member who may not invite does not get the permanent code');
    assert.equal((await detail(bob,community.id)).community.inviteCode,'');
    assert.equal((await api(bob,'GET',`/api/communities/${community.id}/invites`)).status,403);
    // Replacing the permanent code: the old link stops working, the new one works.
    assert.equal((await api(bob,'POST',`/api/communities/${community.id}/invite-code/reset`)).status,403);
    assert.equal((await api(alice,'DELETE',`/api/communities/${community.id}/invites/permanent-${permanent}`)).status,204);
    const replaced=(await own(alice)).inviteCode;
    assert.ok(replaced&&replaced!==permanent,'Revoking the permanent row replaces the code');
    assert.equal((await join(nora,permanent)).status,404,'The old permanent code no longer works');
    assert.equal((await api(null,'GET',`/api/invites/${permanent}/preview`)).status,404);
    assert.equal((await api(alice,'DELETE',`/api/communities/${community.id}/invites/permanent-${permanent}`)).status,204);
    assert.equal((await own(alice)).inviteCode,replaced,'A stale revoke does not replace the code again');
    const reset=await api(alice,'POST',`/api/communities/${community.id}/invite-code/reset`);
    assert.equal(reset.status,200);assert.ok(reset.data.inviteCode&&reset.data.inviteCode!==replaced);
    assert.equal((await join(nora,replaced)).status,404);
    assert.equal((await join(nora,reset.data.inviteCode)).status,200,'The new permanent code works');
    assert.equal((await join(carol,ownerInvite.code)).status,200,'Ordinary invites keep working');
    assert.equal((await api(staff,'PATCH',`/api/staff/communities/${community.id}`,{discoverable:false})).status,200);
    console.log('invites, community settings and the permanent invite code are limited to the members who need them.');
  }
  // ---- a timeout survives leaving and rejoining (and a kick), and still ends on time.
  {
    const community=await createCommunity(alice,'Audit Timeout'),link=await invite(alice,community.id,{expiresDays:0});
    assert.equal((await join(bob,link.code)).status,200);assert.equal((await join(carol,link.code)).status,200);
    const general=(await detail(alice,community.id)).channels.find(channel=>channel.kind==='text'),say=(user,content)=>api(user,'POST',`/api/channels/${general.id}/messages`,{content});
    assert.equal((await say(bob,'before the timeout')).status,201);
    assert.equal((await api(alice,'POST',`/api/communities/${community.id}/members/${bob.id}/mod-action`,{action:'timeout',minutes:1440})).status,200);
    assert.equal((await say(bob,'while timed out')).status,403);
    assert.equal((await api(bob,'POST',`/api/communities/${community.id}/leave`)).status,204);
    assert.equal((await join(bob,link.code)).status,200);
    assert.equal((await say(bob,'after leaving and rejoining')).status,403,'Leaving and rejoining does not clear a timeout');
    assert.ok(Date.parse(sql('SELECT timeout_until FROM community_members WHERE community_id=? AND user_id=?',community.id,bob.id)[0].timeout_until)>Date.now()+23*3600000,'The original end time is kept');
    assert.equal(sql('SELECT COUNT(*) AS count FROM community_left_timeouts WHERE community_id=?',community.id)[0].count,0,'The kept timeout is used once');
    assert.equal((await api(alice,'DELETE',`/api/communities/${community.id}/members/${bob.id}`)).status,204);
    assert.equal((await join(bob,link.code)).status,200);
    assert.equal((await say(bob,'after a kick and rejoin')).status,403,'A kick does not clear a timeout either');
    assert.equal((await api(alice,'POST',`/api/communities/${community.id}/members/${bob.id}/mod-action`,{action:'timeout',minutes:0})).status,200);
    assert.equal((await say(bob,'timeout removed by a moderator')).status,201);
    // A timeout that ran out while the member was away is not put back.
    sql('UPDATE community_members SET timeout_until=? WHERE community_id=? AND user_id=?',new Date(Date.now()+1500).toISOString(),community.id,carol.id);
    assert.equal((await api(carol,'POST',`/api/communities/${community.id}/leave`)).status,204);
    await sleep(1700);
    assert.equal((await join(carol,link.code)).status,200);
    assert.equal((await say(carol,'timeout expired while away')).status,201,'An expired timeout does not come back');
    console.log('timeouts survive leaving, kicks and rejoining.');
  }
  // ---- "Sync permissions" obeys the role hierarchy and the caller's own permissions, like a direct override edit.
  {
    const community=await createCommunity(alice,'Audit Sync'),link=await invite(alice,community.id,{expiresDays:0});
    assert.equal((await join(bob,link.code)).status,200);assert.equal((await join(carol,link.code)).status,200);
    const initial=await detail(alice,community.id),general=initial.channels.find(channel=>channel.kind==='text'),everyone=initial.roles.find(role=>role.name==='@everyone');
    const high=(await api(alice,'POST',`/api/communities/${community.id}/roles`,{name:'High'})).data,low=(await api(alice,'POST',`/api/communities/${community.id}/roles`,{name:'Low'})).data;
    assert.equal((await api(alice,'POST',`/api/communities/${community.id}/roles/reorder`,{roleIds:[high.id,low.id]})).status,204);
    assert.equal((await api(alice,'PATCH',`/api/roles/${low.id}`,{permissions:{manageChannels:true,manageRoles:true}})).status,204);
    assert.equal((await api(alice,'PATCH',`/api/communities/${community.id}/members/${carol.id}`,{roleIds:[low.id]})).status,204);
    const hidden=(await api(alice,'POST',`/api/communities/${community.id}/channels`,{name:'staff-only',kind:'text',categoryId:general.categoryId})).data;
    const put=(user,roleId,allow,deny)=>api(user,'PUT',`/api/channels/${hidden.id}/overrides/${roleId}`,{allow,deny});
    assert.equal((await put(alice,everyone.id,{}, {viewChannel:true})).status,204);
    assert.equal((await put(alice,low.id,{viewChannel:true},{})).status,204);
    assert.equal((await put(alice,high.id,{viewChannel:true},{sendMessages:true})).status,204);
    const overrides=async()=>(await api(alice,'GET',`/api/channels/${hidden.id}/overrides`)).data.overrides;
    assert.equal((await put(carol,high.id,{},{})).status,403,'A direct edit of a higher role\'s override is refused');
    assert.equal((await api(carol,'POST',`/api/channels/${hidden.id}/permission-sync`)).status,403,'Sync cannot wipe a higher role\'s override either');
    assert.ok((await overrides()).some(item=>item.roleId===high.id),'The higher role\'s override is still there');
    assert.equal((await detail(bob,community.id)).channels.some(channel=>channel.id===hidden.id),false,'The private channel stays private');
    // A truthy value that is not literally true is never stored (the resolver would apply it; the escalation check would not see it).
    assert.equal((await put(carol,everyone.id,{manageMessages:1,mentionEveryone:'yes'},{viewChannel:true})).status,204);
    assert.deepEqual((await overrides()).find(item=>item.roleId===everyone.id).allow,{},'Override entries are validated before they are stored');
    // The owner can sync; afterwards a change limited to what the lower manager may edit syncs fine.
    assert.equal((await api(alice,'POST',`/api/channels/${hidden.id}/permission-sync`)).status,200);
    assert.deepEqual(await overrides(),[]);
    assert.equal((await put(carol,everyone.id,{addReactions:true},{})).status,204);
    const synced=await api(carol,'POST',`/api/channels/${hidden.id}/permission-sync`);
    assert.equal(synced.status,200,'Sync still works when every changed entry is one the caller may edit');assert.equal(synced.data.synced,true);
    console.log('permission sync checks hierarchy and held permissions; override entries are validated.');
  }
  // ---- an event's creator loses edit and delete rights with the membership. hidden voice channel names stay hidden.
  {
    const community=await createCommunity(alice,'Audit Events'),link=await invite(alice,community.id,{expiresDays:0});
    assert.equal((await join(bob,link.code)).status,200);assert.equal((await join(carol,link.code)).status,200);
    const initial=await detail(alice,community.id),everyone=initial.roles.find(role=>role.name==='@everyone'),voice=initial.channels.find(channel=>channel.kind==='voice');
    assert.equal((await api(alice,'PATCH',`/api/roles/${everyone.id}`,{permissions:{...everyone.permissions,createEvents:true}})).status,204);
    const start=new Date(Date.now()+864e5).toISOString(),created=await api(bob,'POST',`/api/communities/${community.id}/events`,{name:'Movie night',locationType:'external',location:'Cinema',scheduledStart:start});
    assert.equal(created.status,201);
    assert.equal((await api(bob,'PATCH',`/api/community-events/${created.data.id}`,{name:'Movie night 2',locationType:'external',location:'Cinema',scheduledStart:start})).status,204,'A creator who is a member can edit the event');
    assert.equal((await api(alice,'POST',`/api/communities/${community.id}/bans`,{username:bob.username})).status,201);
    assert.equal((await api(bob,'PATCH',`/api/community-events/${created.data.id}`,{name:'FREE PLUS',locationType:'external',location:'http://127.0.0.1/phish',scheduledStart:start})).status,404,'A banned creator cannot edit the event');
    assert.equal((await api(bob,'DELETE',`/api/community-events/${created.data.id}`)).status,404,'A banned creator cannot delete the event');
    assert.equal((await api(alice,'GET',`/api/communities/${community.id}/events`)).data.events.find(event=>event.id===created.data.id).name,'Movie night 2');
    // A voice event in a channel hidden from ordinary members.
    const hidden=(await api(alice,'POST',`/api/communities/${community.id}/channels`,{name:'Secret Briefing',kind:'voice',categoryId:voice.categoryId})).data;
    assert.equal((await api(alice,'PUT',`/api/channels/${hidden.id}/overrides/${everyone.id}`,{allow:{},deny:{viewChannel:true}})).status,204);
    assert.equal((await api(carol,'POST',`/api/communities/${community.id}/events`,{name:'Guess',locationType:'voice',channelId:hidden.id,scheduledStart:start})).status,400,'An event cannot be placed in a channel its author cannot see');
    const secret=await api(alice,'POST',`/api/communities/${community.id}/events`,{name:'Briefing',locationType:'voice',channelId:hidden.id,scheduledStart:start});
    assert.equal(secret.status,201);
    const seenBy=async user=>(await api(user,'GET',`/api/communities/${community.id}/events`)).data.events.find(event=>event.id===secret.data.id).channelName;
    assert.equal(await seenBy(alice),'Secret Briefing');assert.equal(await seenBy(carol),null,'The events list hides the name of a channel the member cannot see');
    assert.equal((await api(carol,'GET',`/api/community-events/${secret.data.id}/preview`)).data.event.channelName,null);
    assert.equal((await api(alice,'GET',`/api/community-events/${secret.data.id}/preview`)).data.event.channelName,'Secret Briefing');
    console.log('event rights end with the membership; hidden voice channel names are not shown.');
  }
  // ---- A community shared by the smaller checks below.
  const shared=await createCommunity(alice,'Audit Shared'),sharedLink=await invite(alice,shared.id,{expiresDays:0});
  assert.equal((await join(bob,sharedLink.code)).status,200);assert.equal((await join(carol,sharedLink.code)).status,200);
  const sharedDetail=await detail(alice,shared.id),sharedGeneral=sharedDetail.channels.find(channel=>channel.kind==='text'),sharedEveryone=sharedDetail.roles.find(role=>role.name==='@everyone');

  // ---- the preferences route cannot be used to change a nickname without Change Nickname.
  {
    assert.equal((await api(bob,'PATCH',`/api/communities/${shared.id}/preferences`,{nickname:'Bobby',bio:'hello'})).status,200);
    assert.equal((await memberOf(alice,shared.id,bob)).displayName,'Bobby','With the permission the profile dialog sets the nickname');
    assert.equal((await api(alice,'PATCH',`/api/roles/${sharedEveryone.id}`,{permissions:{...sharedEveryone.permissions,changeNickname:false}})).status,204);
    assert.equal((await api(bob,'PATCH',`/api/communities/${shared.id}/members/${bob.id}/nickname`,{nickname:'Owner Alice'})).status,403);
    const saved=await api(bob,'PATCH',`/api/communities/${shared.id}/preferences`,{nickname:'Owner Alice',bio:'new bio',preferences:{notificationLevel:'mentions'}});
    assert.equal(saved.status,200,'The rest of the profile dialog still saves');
    assert.deepEqual([saved.data.profile.nickname,saved.data.profile.bio,saved.data.preferences.notificationLevel],['Bobby','new bio','mentions'],'The nickname is kept, the other fields are saved');
    assert.equal((await memberOf(alice,shared.id,bob)).displayName,'Bobby','Without Change Nickname the preferences route does not rename the member');
    assert.equal((await api(alice,'PATCH',`/api/roles/${sharedEveryone.id}`,{permissions:sharedEveryone.permissions})).status,204);
    console.log('Change Nickname is enforced on the preferences route.');
  }
  // ---- overrides and the category of a channel are readable only by members who can see and manage it.
  {
    const hidden=(await api(alice,'POST',`/api/communities/${shared.id}/channels`,{name:'staff-only',kind:'text',categoryId:sharedGeneral.categoryId})).data;
    assert.equal((await api(alice,'PUT',`/api/channels/${hidden.id}/overrides/${sharedEveryone.id}`,{allow:{},deny:{viewChannel:true}})).status,204);
    for(const channelId of [hidden.id,sharedGeneral.id]){
      assert.equal((await api(bob,'GET',`/api/channels/${channelId}/overrides`)).status,404,'An ordinary member cannot read channel overrides');
      assert.equal((await api(bob,'GET',`/api/channels/${channelId}/permission-sync`)).status,404,'An ordinary member cannot read the sync state');
    }
    assert.equal((await api(bob,'GET',`/api/categories/${sharedGeneral.categoryId}/overrides`)).status,404,'An ordinary member cannot read category overrides');
    assert.equal((await api(nora,'GET',`/api/channels/${sharedGeneral.id}/overrides`)).status,404);
    const manager=(await api(alice,'POST',`/api/communities/${shared.id}/roles`,{name:'Channel manager'})).data;
    assert.equal((await api(alice,'PATCH',`/api/roles/${manager.id}`,{permissions:{manageChannels:true}})).status,204);
    assert.equal((await api(alice,'PATCH',`/api/communities/${shared.id}/members/${carol.id}`,{roleIds:[manager.id]})).status,204);
    assert.equal((await api(carol,'GET',`/api/channels/${sharedGeneral.id}/overrides`)).status,200,'A channel manager can read overrides of a channel they see');
    assert.equal((await api(carol,'GET',`/api/channels/${sharedGeneral.id}/permission-sync`)).status,200);
    assert.equal((await api(carol,'GET',`/api/categories/${sharedGeneral.categoryId}/overrides`)).status,200);
    assert.equal((await api(carol,'GET',`/api/channels/${hidden.id}/overrides`)).status,404,'Not even a channel manager reads overrides of a channel hidden from them');
    assert.equal((await api(alice,'GET',`/api/channels/${hidden.id}/overrides`)).data.overrides.length,1);
    assert.equal((await api(alice,'PATCH',`/api/communities/${shared.id}/members/${carol.id}`,{roleIds:[]})).status,204);
    console.log('channel and category overrides are limited to members who can see and manage them.');
  }
  // ---- an existing member cannot use up a limited invite.
  {
    const limited=await invite(alice,shared.id,{maxUses:2});
    assert.equal((await join(bob,limited.code)).status,200);assert.equal((await join(bob,limited.code)).status,200);assert.equal((await join(bob,limited.code)).status,200);
    assert.equal(sql('SELECT uses FROM community_invites WHERE id=?',limited.id)[0].uses,0,'Re-submitting an invite as a member does not count as a use');
    const logged=()=>sql("SELECT COUNT(*) AS count FROM community_audit_log WHERE community_id=? AND action='MEMBER_JOIN'",shared.id)[0].count,before=logged();
    assert.equal((await join(nora,limited.code)).status,200,'A new member can still use the invite');
    assert.equal(sql('SELECT uses FROM community_invites WHERE id=?',limited.id)[0].uses,1);assert.equal(logged(),before+1);
    assert.equal((await api(nora,'POST',`/api/communities/${shared.id}/leave`)).status,204);
    console.log('only a real join uses up an invite.');
  }
  // ---- messages the server writes itself (welcome, AutoMod alert) never ping, whatever name or text they quote.
  {
    const mentions=async user=>(await api(user,'GET','/api/communities')).data.communities.find(item=>item.id===shared.id).mentionCount;
    assert.equal((await api(carol,'PUT',`/api/communities/${shared.id}/read`)).status,200);
    assert.equal(await mentions(carol),0);
    assert.equal((await api(bob,'POST',`/api/channels/${sharedGeneral.id}/messages`,{content:'hello @everyone'})).status,403,'Baseline: an ordinary member may not ping everyone');
    const evie=await register('@everyone');
    assert.equal((await join(evie,sharedLink.code)).status,200);
    const welcome=sql("SELECT content,allowed_mentions_json AS allowed FROM community_messages WHERE channel_id=? AND system_json<>'' ORDER BY id DESC LIMIT 1",sharedGeneral.id)[0];
    assert.ok(welcome.content.includes('@everyone'),'The welcome message quotes the display name');
    assert.equal(await mentions(carol),0,'A welcome message for a member named @everyone is not a mass ping');
    assert.equal((await api(alice,'PATCH',`/api/communities/${shared.id}`,{settings:{autoMod:{enabled:true,rules:[{name:'Words',keywords:['forbiddenword'],alertChannelId:sharedGeneral.id}]}}})).status,200);
    const blocked=await api(bob,'POST',`/api/channels/${sharedGeneral.id}/messages`,{content:`forbiddenword @everyone <@${carol.id}>`});
    assert.equal(blocked.status,400);assert.equal(blocked.data.code,'AUTOMOD_BLOCKED');
    const alert=sql('SELECT content FROM community_messages WHERE channel_id=? ORDER BY id DESC LIMIT 1',sharedGeneral.id)[0];
    assert.ok(alert.content.includes('AutoMod blocked a message')&&alert.content.includes('@everyone'),'The alert quotes the blocked text');
    assert.equal(await mentions(carol),0,'An AutoMod alert quoting mentions does not ping anyone');
    assert.equal((await api(alice,'POST',`/api/channels/${sharedGeneral.id}/messages`,{content:'real ping @everyone'})).status,201);
    assert.equal(await mentions(carol),1,'A real @everyone from someone who may send it still counts');
    assert.equal((await api(alice,'PATCH',`/api/communities/${shared.id}`,{settings:{autoMod:{enabled:true,rules:[]}}})).status,200);
    assert.equal((await api(evie,'POST',`/api/communities/${shared.id}/leave`)).status,204);
    console.log('welcome messages and AutoMod alerts cannot ping.');
  }
  // ---- the member list reports an invisible member as offline, not as "invisible".
  {
    assert.equal((await api(carol,'PATCH','/api/me',{status:'invisible'})).status,200);
    const seen=await memberOf(alice,shared.id,carol);
    assert.deepEqual([seen.status,seen.online],['offline',false],'An invisible member looks exactly like an offline one');
    assert.equal((await api(carol,'PATCH','/api/me',{status:'idle'})).status,200);
    assert.equal((await memberOf(alice,shared.id,carol)).status,'idle','Other statuses are unchanged');
    assert.equal((await api(carol,'PATCH','/api/me',{status:'online'})).status,200);
    console.log('the member list does not expose the invisible status.');
  }
  // ---- "Require 2FA for moderation" is enforced on kick, ban, unban and timeout.
  {
    const secret='JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP',enable2fa=user=>sql('UPDATE users SET totp_secret=?,totp_enabled=1 WHERE id=?',secret,user.id),disable2fa=user=>sql("UPDATE users SET totp_secret='',totp_enabled=0 WHERE id=?",user.id);
    const moderator=(await api(alice,'POST',`/api/communities/${shared.id}/roles`,{name:'Moderator'})).data;
    assert.equal((await api(alice,'PATCH',`/api/roles/${moderator.id}`,{permissions:{kickMembers:true,banMembers:true,moderateMembers:true,manageRoles:true}})).status,204);
    assert.equal((await api(alice,'PATCH',`/api/communities/${shared.id}/members/${bob.id}`,{roleIds:[moderator.id]})).status,204);
    assert.equal((await api(alice,'PATCH',`/api/communities/${shared.id}`,{settings:{requireModerator2fa:true}})).status,400,'The owner needs 2FA to turn the requirement on');
    enable2fa(alice);
    assert.equal((await api(alice,'PATCH',`/api/communities/${shared.id}`,{settings:{requireModerator2fa:true}})).status,200);
    const refused=response=>{assert.equal(response.status,403);assert.equal(response.data.code,'MODERATION_2FA_REQUIRED')};
    refused(await api(bob,'DELETE',`/api/communities/${shared.id}/members/${carol.id}`));
    refused(await api(bob,'POST',`/api/communities/${shared.id}/bans`,{username:carol.username}));
    for(const body of [{action:'timeout',minutes:10},{action:'kick'},{action:'ban'}])refused(await api(bob,'POST',`/api/communities/${shared.id}/members/${carol.id}/mod-action`,body));
    assert.ok(await memberOf(alice,shared.id,carol),'Nothing happened to the member');
    assert.equal((await api(carol,'DELETE',`/api/communities/${shared.id}/members/${bob.id}`)).status,403);
    assert.notEqual((await api(carol,'DELETE',`/api/communities/${shared.id}/members/${bob.id}`)).data.code,'MODERATION_2FA_REQUIRED','Members without the permission get the ordinary refusal');
    enable2fa(bob);
    assert.equal((await api(bob,'POST',`/api/communities/${shared.id}/members/${carol.id}/mod-action`,{action:'timeout',minutes:1})).status,200,'A moderator with 2FA can moderate');
    assert.equal((await api(bob,'POST',`/api/communities/${shared.id}/members/${carol.id}/mod-action`,{action:'timeout',minutes:0})).status,200);
    assert.equal((await api(bob,'POST',`/api/communities/${shared.id}/bans`,{username:carol.username})).status,201);
    disable2fa(alice);
    refused(await api(alice,'DELETE',`/api/communities/${shared.id}/bans/${carol.id}`));
    assert.equal((await api(alice,'PATCH',`/api/communities/${shared.id}`,{settings:{requireModerator2fa:false}})).status,200,'The owner can always turn the requirement off');
    assert.equal((await api(alice,'DELETE',`/api/communities/${shared.id}/bans/${carol.id}`)).status,204);
    disable2fa(bob);
    assert.equal((await join(carol,sharedLink.code)).status,200);
    assert.equal((await api(bob,'POST',`/api/communities/${shared.id}/members/${carol.id}/mod-action`,{action:'timeout',minutes:1})).status,200,'Without the setting nothing changes for moderators');
    assert.equal((await api(bob,'POST',`/api/communities/${shared.id}/members/${carol.id}/mod-action`,{action:'timeout',minutes:0})).status,200);
    assert.equal((await api(alice,'PATCH',`/api/communities/${shared.id}/members/${bob.id}`,{roleIds:[]})).status,204);
    console.log('the 2FA requirement for moderation is enforced.');
  }
  // ---- the community list computes its counts with a few queries per community; the numbers are unchanged.
  {
    const own=async user=>(await api(user,'GET','/api/communities')).data.communities.find(item=>item.id===shared.id);
    const hidden=(await detail(alice,shared.id)).channels.find(channel=>channel.name==='staff-only');
    const second=(await api(alice,'POST',`/api/communities/${shared.id}/channels`,{name:'second',kind:'text',categoryId:sharedGeneral.categoryId})).data;
    assert.equal((await api(carol,'PUT',`/api/communities/${shared.id}/read`)).status,200);
    let seen=await own(carol);
    assert.deepEqual([seen.unreadCount,seen.mentionCount,seen.unreadChannelIds],[0,0,[]]);
    assert.equal(seen.memberCount,(await detail(alice,shared.id)).members.length);
    for(const content of ['one','two'])assert.equal((await api(bob,'POST',`/api/channels/${sharedGeneral.id}/messages`,{content})).status,201);
    assert.equal((await api(bob,'POST',`/api/channels/${second.id}/messages`,{content:`hello <@${carol.id}>`})).status,201);
    assert.equal((await api(carol,'POST',`/api/channels/${second.id}/messages`,{content:'my own message'})).status,201);
    assert.equal((await api(alice,'POST',`/api/channels/${hidden.id}/messages`,{content:`hidden <@${carol.id}> @everyone`})).status,201);
    seen=await own(carol);
    assert.deepEqual([seen.unreadCount,seen.mentionCount,[...seen.unreadChannelIds].sort((a,b)=>a-b)],[3,1,[sharedGeneral.id,second.id].sort((a,b)=>a-b)],'Unread and mention counts cover readable channels only and skip the viewer\'s own messages');
    assert.equal((await detail(carol,shared.id)).channels.find(channel=>channel.id===second.id).mentionCount,1,'The community page reports the same mention');
    assert.deepEqual([(await own(alice)).unreadChannelIds.includes(hidden.id),(await own(alice)).unreadCount>=3],[false,true],'The author\'s own message in the hidden channel is not unread for them');
    assert.equal((await api(carol,'PUT',`/api/communities/${shared.id}/read`)).status,200);
    seen=await own(carol);assert.deepEqual([seen.unreadCount,seen.mentionCount],[0,0]);
    // Online counts: connected members who are not invisible.
    const connect=async user=>{const socket=new WebSocket(`ws://127.0.0.1:${port}/ws`,{headers:{Cookie:user.cookie,Origin:origin}});await new Promise((resolve,reject)=>{socket.on('open',resolve);socket.on('error',reject)});await sleep(150);return socket};
    assert.equal((await own(alice)).onlineCount,0);
    const bobSocket=await connect(bob);
    assert.equal((await own(alice)).onlineCount,1,'A connected member counts as online');
    assert.equal((await api(carol,'PATCH','/api/me',{status:'invisible'})).status,200);
    const carolSocket=await connect(carol);
    assert.equal((await own(alice)).onlineCount,1,'An invisible member does not');
    assert.equal((await api(null,'GET',`/api/invites/${sharedLink.code}/preview`)).data.community.onlineCount,1);
    bobSocket.close();carolSocket.close();await sleep(200);
    assert.equal((await own(alice)).onlineCount,0);
    assert.equal((await api(carol,'PATCH','/api/me',{status:'online'})).status,200);
    console.log('community list and Discovery counts are computed per community, not per member and channel.');
  }
  // ---- a channel can only be placed in a category of its own community.
  {
    const foreign=await createCommunity(bob,'Audit Other'),foreignCategory=(await detail(bob,foreign.id)).categories[0];
    assert.equal((await api(alice,'POST',`/api/communities/${shared.id}/channels`,{name:'cross',kind:'text',categoryId:foreignCategory.id})).status,400,'A category of another community is refused on create');
    const own=(await api(alice,'POST',`/api/communities/${shared.id}/channels`,{name:'placed',kind:'text',categoryId:sharedGeneral.categoryId})).data;
    assert.equal((await api(alice,'PUT',`/api/communities/${shared.id}/channels/reorder`,{draggedId:own.id,categoryId:foreignCategory.id,orderedIds:[own.id]})).status,400,'... and on reorder');
    assert.equal(sql('SELECT category_id FROM community_channels WHERE id=?',own.id)[0].category_id,sharedGeneral.categoryId);
    assert.equal((await api(alice,'PUT',`/api/communities/${shared.id}/channels/reorder`,{draggedId:own.id,categoryId:null,orderedIds:[own.id]})).status,204,'Moving a channel out of its category still works');
    assert.equal(sql('SELECT category_id FROM community_channels WHERE id=?',own.id)[0].category_id,null);
    assert.equal((await api(alice,'PUT',`/api/communities/${shared.id}/channels/reorder`,{draggedId:own.id,categoryId:sharedGeneral.categoryId,orderedIds:[own.id]})).status,204);
    console.log('category IDs are tied to the community.');
  }
  // ---- someone who is not (or no longer) a member can be banned.
  {
    assert.equal((await api(nora,'GET',`/api/communities/${shared.id}`)).status,404,'Fixture: Nora is not a member');
    assert.equal((await api(bob,'POST',`/api/communities/${shared.id}/bans`,{username:nora.username})).status,403,'Banning still needs Ban Members');
    assert.equal((await api(alice,'POST',`/api/communities/${shared.id}/bans`,{username:nora.username,reason:'left before the ban'})).status,201,'A non-member can be banned');
    assert.equal((await join(nora,sharedLink.code)).status,403,'The banned outsider cannot join');
    assert.ok((await api(alice,'GET',`/api/communities/${shared.id}/bans`)).data.bans.some(ban=>ban.userId===nora.id));
    assert.equal((await api(alice,'DELETE',`/api/communities/${shared.id}/bans/${nora.id}`)).status,204);
    const banner=(await api(alice,'POST',`/api/communities/${shared.id}/roles`,{name:'Banner'})).data;
    assert.equal((await api(alice,'PATCH',`/api/roles/${banner.id}`,{permissions:{banMembers:true}})).status,204);
    assert.equal((await api(alice,'PATCH',`/api/communities/${shared.id}/members/${bob.id}`,{roleIds:[banner.id]})).status,204);
    assert.equal((await api(bob,'POST',`/api/communities/${shared.id}/bans`,{username:alice.username})).status,403,'The owner cannot be banned');
    assert.equal((await api(alice,'PATCH',`/api/communities/${shared.id}/members/${bob.id}`,{roleIds:[]})).status,204);
    console.log('bans no longer require the target to be a member.');
  }
  // ---- a server tag's community card is not readable by ID until someone wears the tag; blocks hide tags and mutual communities.
  {
    assert.equal((await api(alice,'PUT',`/api/communities/${shared.id}/server-tag`,{name:'AUD',badge:'gem'})).status,200);
    assert.equal((await api(nora,'GET',`/api/server-tags/communities/${shared.id}`)).status,404,'A tag nobody wears is not readable by an outsider');
    assert.equal((await api(bob,'GET',`/api/server-tags/communities/${shared.id}`)).status,200,'Members can open their own community\'s tag');
    assert.equal((await api(bob,'PUT','/api/server-tags/selected',{communityId:shared.id})).status,200);
    const card=await api(nora,'GET',`/api/server-tags/communities/${shared.id}`);
    assert.equal(card.status,200,'Once worn, the tag can be opened by people who see it');
    assert.deepEqual([card.data.community.joined,card.data.community.memberCount],[false,(await detail(alice,shared.id)).members.length]);
    assert.equal((await api(carol,'GET',`/api/server-tags/users/${bob.id}`)).data.tag.name,'AUD');
    assert.equal((await api(carol,'GET',`/api/users/${bob.id}/mutual-communities`)).data.communities.some(item=>item.id===shared.id),true);
    assert.equal((await api(carol,'POST',`/api/users/${bob.id}/block`)).status<300,true);
    assert.equal((await api(carol,'GET',`/api/server-tags/users/${bob.id}`)).data.tag,null,'A blocked pair does not see each other\'s tag');
    assert.equal((await api(bob,'GET',`/api/server-tags/users/${carol.id}`)).data.tag,null);
    assert.deepEqual((await api(bob,'GET',`/api/users/${carol.id}/mutual-communities`)).data.communities,[],'... or their mutual communities');
    assert.equal((await api(carol,'DELETE',`/api/users/${bob.id}/block`)).status<300,true);
    assert.equal((await api(bob,'PUT','/api/server-tags/selected',{communityId:0})).status,200);
    console.log('server tag cards and the profile lookups respect use and blocks.');
  }
  // ---- an owner with two-factor authentication confirms an ownership transfer with a current code, as for deleting the community.
  {
    const secret='JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP',alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    const key=Buffer.from(([...secret].map(char=>alphabet.indexOf(char).toString(2).padStart(5,'0')).join('').match(/.{8}/g)||[]).map(byte=>parseInt(byte,2)));
    const totp=()=>{const counter=Buffer.alloc(8);counter.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));const digest=crypto.createHmac('sha1',key).update(counter).digest(),offset=digest[digest.length-1]&15;return String((digest.readUInt32BE(offset)&0x7fffffff)%1000000).padStart(6,'0')};
    const community=await createCommunity(alice,'Audit Transfer'),link=await invite(alice,community.id,{expiresDays:0});
    assert.equal((await join(bob,link.code)).status,200);
    sql('UPDATE users SET totp_secret=?,totp_enabled=1 WHERE id=?',secret,alice.id);
    const missing=await api(alice,'POST',`/api/communities/${community.id}/transfer-ownership`,{userId:bob.id});
    assert.deepEqual([missing.status,missing.data.code],[401,'TWO_FACTOR_REQUIRED'],'Without a code the transfer is refused and the client is told to ask for one');
    assert.equal((await api(alice,'POST',`/api/communities/${community.id}/transfer-ownership`,{userId:bob.id,totpCode:'000000'})).status,401);
    assert.equal((await detail(alice,community.id)).community.owner,true,'The community still belongs to its owner');
    assert.equal((await api(alice,'POST',`/api/communities/${community.id}/transfer-ownership`,{userId:bob.id,totpCode:totp()})).status,200,'A current code confirms the transfer');
    assert.equal((await detail(bob,community.id)).community.owner,true);
    assert.equal((await api(bob,'POST',`/api/communities/${community.id}/transfer-ownership`,{userId:alice.id})).status,200,'An owner without 2FA transfers as before');
    sql("UPDATE users SET totp_secret='',totp_enabled=0 WHERE id=?",alice.id);
    console.log('ownership transfer asks owners with 2FA for a code.');
  }
  console.log('Community audit regression checks passed.');
}finally{
  await stop();
  await fs.rm(directory,{recursive:true,force:true,maxRetries:5,retryDelay:200}).catch(()=>{});
}
