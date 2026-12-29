// Pausing a server's invites, and the notification level members get before they choose one.
// Starts its own server on a loopback port with a temporary data directory and removes both afterwards.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import Database from 'better-sqlite3';

const root=path.resolve(import.meta.dirname,'..'),port=Number(process.env.PAUSE_INVITES_TEST_PORT||4437),origin=`http://127.0.0.1:${port}`;
const directory=await fs.mkdtemp(path.join(os.tmpdir(),'mooted-pause-invites-'));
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
const inbox=async user=>(await api(user,'GET','/api/inbox?tab=unreads')).data.items.map(item=>item.content);

try{
  await start();
  const owner=await register('Owner Alice'),bob=await register('Member Bob'),nora=await register('Outsider Nora'),pat=await register('Outsider Pat');
  const community=await createCommunity(owner,'Pause Tests'),url=`/api/communities/${community.id}`,link=await invite(owner,community.id,{maxUses:5});
  assert.equal((await join(bob,link.code)).status,200);

  assert.equal((await api(bob,'PUT',url+'/invites-paused',{paused:true})).status,403,'only managers may pause');
  assert.equal((await api(nora,'PUT',url+'/invites-paused',{paused:true})).status,403);
  assert.equal((await api(owner,'PUT',url+'/invites-paused',{paused:'yes'})).status,400);
  assert.deepEqual((await api(owner,'PUT',url+'/invites-paused',{paused:true})).data,{paused:true});
  for(const code of [link.code,community.inviteCode]){const refused=await join(nora,code);assert.equal(refused.status,403);assert.equal(refused.data.code,'INVITES_PAUSED')}
  sql("UPDATE communities SET settings_json=json_set(settings_json,'$.discoverable',json('true')) WHERE id=?",community.id);
  sql("INSERT INTO discovery_applications(community_id,applicant_id,community_type,description,status) VALUES(?,?,'other','Testing','approved')",community.id,owner.id);
  assert.equal((await api(nora,'POST',`/api/discovery/${community.id}/join`)).data.code,'INVITES_PAUSED','Discovery is closed too');
  assert.equal((await join(bob,link.code)).status,200,'members are not affected');
  assert.equal((await api(nora,'GET',`/api/invites/${link.code}/preview`)).data.community.invitesPaused,true);
  assert.equal((await detail(bob,community.id)).community.settings.invitesPaused,true);
  assert.equal((await api(owner,'PATCH',url,{name:'Pause Tests',settings:{invitesPaused:false,welcomeMessages:true}})).status,200);
  assert.equal((await join(nora,link.code)).status,403,'saving other settings does not turn invites back on');
  assert.equal((await api(owner,'PUT',url+'/invites-paused',{paused:false})).status,200);
  assert.equal((await join(nora,link.code)).status,200,'the same link works again');
  assert.equal(sql('SELECT uses FROM community_invites WHERE code=?',link.code)[0].uses,2,'refused joins do not use up a link');
  assert.deepEqual(sql("SELECT action FROM community_audit_log WHERE community_id=? AND action LIKE 'INVITES_%' ORDER BY id",community.id).map(row=>row.action),['INVITES_PAUSE','INVITES_RESUME']);

  // Notifications: @mentions unless the server or the member says otherwise.
  const channel=(await detail(owner,community.id)).channels.find(item=>item.kind==='text'),say=async content=>assert.equal((await api(owner,'POST',`/api/channels/${channel.id}/messages`,{content})).status,201);
  assert.equal((await api(bob,'GET',url+'/preferences')).data.preferences.notificationLevel,'mentions');
  await say('plain');await say(`hello <@${bob.id}>`);
  assert.deepEqual(await inbox(bob),[`hello <@${bob.id}>`],'only the mention is announced');
  await api(owner,'PATCH',url,{settings:{defaultNotifications:'all'}});
  assert.ok((await inbox(bob)).includes('plain'),'a server can still default to every message');
  await api(owner,'PATCH',url,{settings:{defaultNotifications:'none'}});
  assert.equal((await inbox(bob)).length,0);
  await api(bob,'PATCH',url+'/preferences',{preferences:{notificationLevel:'all'}});
  assert.ok((await inbox(bob)).includes('plain'),'a member\'s own choice wins');
  await api(bob,'PATCH',`/api/channels/${channel.id}/preferences`,{notificationLevel:'mentions'});
  assert.deepEqual(await inbox(bob),[`hello <@${bob.id}>`],'and a channel\'s choice wins over that');
  console.log('Pausing invites and default notifications passed.');
}finally{await stop();await fs.rm(directory,{recursive:true,force:true})}
