// Regression tests for the "social" audit findings (staff powers, blocks, message requests, reports, reactions).
// Starts its own server from this checkout on a loopback port with a temporary data directory.
import {nameTag} from './name-tag.mjs';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import Database from 'better-sqlite3';
// Staff are named in the environment only, so accounts this test makes staff get an ID from this range.
process.env.MOOTED_PURPLE=Array.from({length:99},(_,index)=>String(900000000001+index)).join()+',100000000001';

const root=path.resolve(import.meta.dirname,'..'),port=Number(process.env.AUDIT_SOCIAL_PORT||4404),origin=`http://127.0.0.1:${port}`,adminId='100000000001';
const data=await fs.mkdtemp(path.join(os.tmpdir(),'mooted-audit-social-'));let server,log='';
async function cleanup(){if(server&&server.exitCode===null){const exited=new Promise(resolve=>server.once('exit',resolve));server.kill();await exited}await fs.rm(data,{recursive:true,force:true,maxRetries:5,retryDelay:200}).catch(()=>{})}
function client(){
 let cookie='';
 const req=async(url,{method='GET',body}={})=>{const headers={Origin:origin};if(cookie)headers.Cookie=cookie;if(body!==undefined)headers['Content-Type']='application/json';const response=await fetch(origin+url,{method,headers,body:body===undefined?undefined:JSON.stringify(body),redirect:'manual'});for(const line of response.headers.getSetCookie?.()||[]){const [pair]=line.split(';'),name=pair.split('=')[0],jar=Object.fromEntries(cookie.split('; ').filter(Boolean).map(p=>[p.split('=')[0],p]));jar[name]=pair;cookie=Object.values(jar).join('; ')}const text=await response.text();let json;try{json=JSON.parse(text)}catch{json=text}return {status:response.status,json}};
 return {req};
}
let counter=0;const password='Temporary-test-password-123!';
async function register(name){const c=client(),username=name+(++counter)+nameTag(4);let r;for(let attempt=0;attempt<3;attempt++){r=await c.req('/api/register',{method:'POST',body:{email:username+'@example.test',username,displayName:username,password,birthday:'2000-01-01'}});if(r.status!==429)break;await new Promise(resolve=>setTimeout(resolve,61000))}/* registration is throttled to 20 a minute per address */const me=await c.req('/api/me');assert.equal(me.status,200,'register '+r.status+' '+JSON.stringify(r.json));c.user=me.json.user;c.username=username;c.email=username+'@example.test';return c}
async function befriend(a,b){await a.req('/api/friends/request',{method:'POST',body:{username:b.username}});await b.req('/api/friends/request',{method:'POST',body:{username:a.username}})}
const login=async(identifier,secret)=>(await client().req('/api/login',{method:'POST',body:{identifier,password:secret}})).status;

try{
 server=spawn(process.execPath,['server.js'],{cwd:root,env:{...process.env,PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:data,MOOTED_ADMIN_IDS:adminId,NODE_ENV:'test',RESEND_API_KEY:''},windowsHide:true,stdio:['ignore','pipe','pipe']});
 server.stdout.on('data',chunk=>log+=chunk);server.stderr.on('data',chunk=>log+=chunk);
 let ready=false;for(let attempt=0;attempt<150&&!ready&&server.exitCode===null;attempt++){await new Promise(resolve=>setTimeout(resolve,200));try{ready=(await fetch(origin+'/api/health',{signal:AbortSignal.timeout(1000)})).ok}catch{}}
 assert.ok(ready,'server did not start:\n'+log.slice(-2000));
 const db=new Database(path.join(data,'mooted.db'));db.pragma('busy_timeout = 5000');
 const makeStaff=c=>db.prepare(`UPDATE users SET public_id=CAST(900000000000+id AS TEXT) WHERE id=?`).run(c.user.id);

 // registration no longer grants permanent Plus.
 {const fresh=await register('fresh');const sub=await fresh.req('/api/me/subscription');assert.equal(sub.status,200);assert.notEqual(sub.json.subscription?.status??sub.json.status,'active','new accounts start without Plus');assert.equal(db.prepare("SELECT COUNT(*) AS n FROM user_subscriptions WHERE user_id=? AND status='active'").get(fresh.user.id).n,0);console.log('L2 no automatic Plus passes.')}

 // ordinary staff cannot change staff grants, take over accounts or mint unlimited Plus.
 {
  const admin=await register('admin'),rogue=await register('rogue'),colleague=await register('colleague'),sock=await register('sock'),victim=await register('victim');
  db.prepare('UPDATE users SET public_id=? WHERE id=?').run(adminId,admin.user.id);makeStaff(rogue);makeStaff(colleague);
  const badges=(actor,target,list)=>actor.req(`/api/staff/users/${target.user.id}/badges`,{method:'PATCH',body:{badges:list}});
  assert.equal((await badges(rogue,sock,['staff'])).status,403,'staff cannot grant staff');
  assert.equal((await sock.req('/api/staff/users')).status,403);
  assert.equal((await badges(rogue,rogue,['bug-hunter-green'])).status,403,'ordinary staff cannot edit their own badges');
  assert.equal((await badges(admin,admin,['bug-hunter-green'])).status,200,'Administrators may edit their own badges');
  assert.equal((await badges(rogue,colleague,['bug-hunter-green'])).status,200,'other badges stay staff-editable');
  assert.equal((await colleague.req('/api/staff/users')).status,200,'staff cannot strip staff');
  // Only MOOTED_PURPLE makes staff: administrators cannot, and neither can a badge in the database.
  // An administrator can give the staff badge for show. It appears on the profile and opens nothing.
  assert.deepEqual((await badges(admin,sock,['staff'])).json.badges,['staff']);
  {const me=(await sock.req('/api/me')).json.user;assert.ok(me.badges.includes('staff'));assert.equal(me.staffAccess,false)}
  for(const url of ['/api/staff/users','/api/staff/reports','/api/staff/insights','/api/staff/audit'])assert.equal((await sock.req(url)).status,403,url);
  assert.equal((await badges(sock,sock,['staff','moderator'])).status,403,'the badge cannot hand out badges');
  assert.equal((await badges(rogue,sock,[])).status,403,'ordinary staff cannot remove it');
  assert.equal((await badges(rogue,sock,['staff','moderator'])).status,200,'other badges can still change beside it');
  assert.equal((await admin.req('/api/staff/users')).json.users.find(user=>user.id===sock.user.id).staff,false,'the dashboard does not list them as staff');
  assert.equal((await badges(admin,sock,[])).status,200);assert.equal((await sock.req('/api/me')).json.user.badges.includes('staff'),false,'and it can be taken away');
  db.prepare("UPDATE users SET badges_json='[\"staff\"]' WHERE id=?").run(sock.user.id);
  assert.equal((await sock.req('/api/staff/users')).status,403);assert.equal((await sock.req('/api/me')).json.user.badges.includes('staff'),false);
  // Staff give and take away the Moderator badge.
  assert.equal((await badges(rogue,sock,['moderator'])).status,200,'ordinary staff can give the Moderator badge');
  assert.equal((await badges(admin,sock,['moderator'])).status,200);
  assert.ok((await sock.req('/api/me')).json.user.badges.includes('moderator'));
  assert.equal((await badges(admin,sock,[])).status,200);
  assert.equal((await sock.req('/api/me')).json.user.badges.includes('moderator'),false);
  const reset=(actor,target,body)=>actor.req(`/api/staff/users/${target.user.id}/password`,{method:'POST',body});
  assert.equal((await reset(rogue,victim,{newPassword:'Rogue-chosen-password-1'})).status,403,'staff cannot choose passwords');
  assert.equal((await reset(rogue,colleague,{forceReset:true})).status,403,'staff cannot reset staff');
  assert.equal((await reset(rogue,colleague,{newPassword:'Rogue-chosen-password-1'})).status,403);
  assert.equal((await reset(rogue,rogue,{forceReset:true})).status,403);
  assert.equal(await login(colleague.email,password),200);
  for(const [method,suffix,body] of [['DELETE','/sessions'],['PATCH','/profile',{displayName:'Renamed'}],['POST','/moderation',{action:'ban'}]])assert.equal((await rogue.req(`/api/staff/users/${colleague.user.id}${suffix}`,{method,body})).status,403,suffix+' protects staff');
  const forced=await reset(rogue,victim,{forceReset:true});assert.equal(forced.status,200);assert.equal(forced.json.mailed,false,'no mail on loopback');
  assert.equal((await victim.req('/api/me')).status,401,'sessions end on a forced reset');
  assert.equal(await login(victim.email,password),401,'the old password stops working');
  assert.equal((await reset(admin,victim,{newPassword:'Admin-chosen-password-1'})).status,204,'administrators can still set a password');
  assert.equal(await login(victim.email,'Admin-chosen-password-1'),200);
  assert.equal((await admin.req(`/api/staff/users/${colleague.user.id}/sessions`,{method:'DELETE'})).status,204,'administrators act on staff');
  // Plus: no self-grants, capped minting, minimised responses.
  for(const [method,suffix,body] of [['POST','/plus',{action:'month'}],['PATCH','/subscription',{active:true}],['POST','/gifts',{period:'month',quantity:1}]])assert.equal((await rogue.req(`/api/staff/users/${rogue.user.id}${suffix}`,{method,body})).status,403,'self '+suffix);
  const own=await rogue.req('/api/staff/gifts',{method:'POST',body:{period:'year'}});assert.equal(own.status,201);
  assert.equal((await rogue.req('/api/gifts/redeem',{method:'POST',body:{code:own.json.gift.code}})).status,409,'staff cannot redeem their own gift');
  assert.equal((await rogue.req(`/api/staff/users/${sock.user.id}/gifts`,{method:'POST',body:{period:'month',quantity:19}})).status,201);
  assert.equal((await rogue.req(`/api/staff/users/${sock.user.id}/gifts`,{method:'POST',body:{period:'month',quantity:1}})).status,429,'daily gift cap');
  assert.equal((await rogue.req('/api/staff/gifts',{method:'POST',body:{period:'month'}})).status,429);
  assert.equal((await admin.req(`/api/staff/users/${sock.user.id}/gifts`,{method:'POST',body:{period:'month',quantity:20}})).status,201,'administrators are not capped');
  assert.equal((await sock.req('/api/gifts/redeem',{method:'POST',body:{code:own.json.gift.code}})).status,200,'someone else redeems the staff gift');
  for(const [method,suffix,body] of [['PATCH','/subscription',{active:true,days:30}],['POST','/plus',{action:'remove'}]]){const r=await rogue.req(`/api/staff/users/${victim.user.id}${suffix}`,{method,body});assert.equal(r.status,200);assert.equal(r.json.user.email,undefined,'no private account fields');assert.equal(r.json.user.twoFactorEnabled,undefined);assert.ok(r.json.subscription)}
  console.log('M3/L33 staff restrictions pass.');
 }

 // blocks also stop DM edits, pins and reactions, and group DMs cannot join blocked people.
 {
  const victim=await register('bvictim'),harasser=await register('harasser'),mutual=await register('mutual');
  await befriend(victim,harasser);await befriend(mutual,victim);await befriend(mutual,harasser);
  const dm=(await harasser.req('/api/dms',{method:'POST',body:{userId:victim.user.id}})).json.id;
  const mine=(await harasser.req(`/api/dms/${dm}/messages`,{method:'POST',body:{content:'hello'}})).json.id,theirs=(await victim.req(`/api/dms/${dm}/messages`,{method:'POST',body:{content:'hi'}})).json.id;
  const early=await mutual.req('/api/dms',{method:'POST',body:{userIds:[victim.user.id,harasser.user.id]}});assert.equal(early.status,201,'groups work before a block');
  assert.equal((await victim.req(`/api/users/${harasser.user.id}/block`,{method:'POST'})).status,204);
  assert.equal((await harasser.req(`/api/dm-messages/${mine}`,{method:'PATCH',body:{content:'edited after block'}})).status,403,'edit');
  assert.equal((await harasser.req(`/api/dm-messages/${theirs}`,{method:'PATCH',body:{pinned:true}})).status,403,'pin');
  assert.equal((await harasser.req(`/api/dm-messages/${theirs}/reactions`,{method:'PUT',body:{emoji:'👍'}})).status,403,'react');
  assert.equal((await victim.req(`/api/dm-messages/${mine}/reactions`,{method:'PUT',body:{emoji:'👍'}})).status,403,'the blocker is also kept out');
  assert.equal(db.prepare('SELECT content FROM direct_messages WHERE id=?').get(mine).content,'hello');
  assert.equal((await mutual.req('/api/dms',{method:'POST',body:{userIds:[victim.user.id,harasser.user.id]}})).status,403,'no new group with a blocked pair');
  const third=await register('third');await befriend(mutual,third);
  const group=(await mutual.req('/api/dms',{method:'POST',body:{userIds:[victim.user.id,third.user.id]}})).json.id;
  assert.equal((await mutual.req(`/api/dms/${group}/members`,{method:'POST',body:{userId:harasser.user.id}})).status,403,'cannot add someone blocked by a member');
  assert.equal((await victim.req(`/api/users/${harasser.user.id}/block`,{method:'DELETE'})).status,204);
  assert.equal((await harasser.req(`/api/dm-messages/${theirs}/reactions`,{method:'PUT',body:{emoji:'👍'}})).status,204,'unblocking restores reactions');
  console.log('L3 block enforcement passes.');
 }

 // the message-request allowance (3 messages) is per sender and recipient, not per conversation.
 {
  const owner=await register('cown'),spammer=await register('spammer'),target=await register('target'),filler=await register('filler');
  const form=new FormData();form.append('name','Shared');
  const created=await fetch(origin+'/api/communities',{method:'POST',headers:{Origin:origin,Cookie:await (async()=>{const r=await fetch(origin+'/api/login',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({identifier:owner.email,password})});return r.headers.getSetCookie().map(c=>c.split(';')[0]).join('; ')})()},body:form});
  const community=(await created.json()).community;assert.ok(community?.inviteCode,'community created');
  for(const u of [spammer,target,filler])assert.equal((await u.req('/api/communities/join',{method:'POST',body:{invite:community.inviteCode}})).status<300,true);
  let sent=0,refused=0;
  for(let i=0;i<5;i++){const group=await spammer.req('/api/dms',{method:'POST',body:{userIds:[target.user.id,filler.user.id]}});if(group.status!==201){refused++;continue}for(let j=0;j<4;j++)if((await spammer.req(`/api/dms/${group.json.id}/messages`,{method:'POST',body:{content:'spam '+i+'.'+j}})).status===201)sent++}
  assert.equal(sent,3,'only three unsolicited messages reach a non-friend');assert.equal(refused,4,'no new groups while a request is open');
  assert.equal((await target.req('/api/message-requests')).json.requests.length,1);
  const request=(await target.req('/api/message-requests')).json.requests[0].id;
  assert.equal((await target.req(`/api/message-requests/${request}`,{method:'POST',body:{action:'ignore'}})).status,200);
  assert.equal((await spammer.req('/api/dms',{method:'POST',body:{userIds:[target.user.id,owner.user.id]}})).status,409,'an ignored request also blocks new groups');
  assert.equal((await filler.req(`/api/message-requests/${request}`,{method:'POST',body:{action:'accept'}})).status,200);
  assert.equal((await spammer.req(`/api/dms/${request}/messages`,{method:'POST',body:{content:'after ignore'}})).status,403,'ignored recipients still count toward the allowance');
  console.log('L4 message-request allowance passes.');
 }

 // reports are de-duplicated, capped per reporter and limited to messages the reporter can see.
 {
  const reporter=await register('reporter'),reported=await register('reported'),staff=await register('rstaff');makeStaff(staff);
  const first=await reporter.req('/api/reports',{method:'POST',body:{reportedUserId:reported.user.id,reason:'Spam'}});assert.equal(first.status,201);
  const again=await reporter.req('/api/reports',{method:'POST',body:{reportedUserId:reported.user.id,reason:'Spam',details:'again'}});assert.equal(again.status,200);assert.equal(again.json.id,first.json.id,'open duplicate reuses the report');
  assert.equal((await reporter.req('/api/reports',{method:'POST',body:{reportedUserId:999999,reason:'Spam'}})).status,404,'unknown user');
  // Report targets are inserted directly: registration itself is rate-limited per address.
  const others=[];for(let i=0;i<19;i++)others.push({user:{id:Number(db.prepare("INSERT INTO users(email,username,display_name,password_hash,birthday,public_id) VALUES(?,?,?,'!',?,?)").run(`rt${i}@example.test`,`reporttarget${i}`,'Target','2000-01-01',String(200000000000+i)).lastInsertRowid)}});
  let accepted=0,limited=0;for(const other of others){const r=await reporter.req('/api/reports',{method:'POST',body:{reportedUserId:other.user.id,reason:'Spam'}});if(r.status===201)accepted++;if(r.status===429)limited++}
  assert.equal(accepted,19);assert.equal(limited,0);
  assert.equal((await reporter.req('/api/reports',{method:'POST',body:{reportedUserId:staff.user.id,reason:'Spam'}})).status,429,'per-reporter hourly cap');
  // Hidden channel: a member cannot report a message in a channel they cannot view.
  const cookieLogin=async c=>{const r=await fetch(origin+'/api/login',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({identifier:c.email,password})});return r.headers.getSetCookie().map(x=>x.split(';')[0]).join('; ')};
  const ownerCookie=await cookieLogin(reported),form=new FormData();form.append('name','Private test');
  const community=(await (await fetch(origin+'/api/communities',{method:'POST',headers:{Origin:origin,Cookie:ownerCookie},body:form})).json()).community;
  const channel=db.prepare("SELECT id FROM community_channels WHERE community_id=? AND kind='text' ORDER BY id LIMIT 1").get(community.id).id;
  const memberUser=await register('member');assert.ok((await memberUser.req('/api/communities/join',{method:'POST',body:{invite:community.inviteCode}})).status<300);
  const message=Number(db.prepare('INSERT INTO community_messages(channel_id,user_id,content) VALUES(?,?,?)').run(channel,reported.user.id,'hidden text').lastInsertRowid);
  const everyone=db.prepare("SELECT id FROM community_roles WHERE community_id=? AND name='@everyone'").get(community.id).id;
  assert.equal((await memberUser.req('/api/reports',{method:'POST',body:{messageId:message,reason:'Spam'}})).status,201,'visible message can be reported');
  db.prepare("INSERT INTO community_channel_overrides(channel_id,role_id,allow_json,deny_json) VALUES(?,?,'{}',?)").run(channel,everyone,JSON.stringify({viewChannel:true}));
  const hidden=Number(db.prepare('INSERT INTO community_messages(channel_id,user_id,content) VALUES(?,?,?)').run(channel,reported.user.id,'hidden text 2').lastInsertRowid);
  assert.equal((await memberUser.req('/api/reports',{method:'POST',body:{messageId:hidden,reason:'Spam'}})).status,404,'hidden channel message cannot be reported');
  const list=await staff.req('/api/staff/reports');assert.equal(list.status,200);assert.ok(list.json.reports.length>=21&&list.json.reports.length<=500);
  console.log('L5 report limits pass.');
 }

 // DM reactions accept one emoji or a custom emoji shortcode, at most 20 per person per message.
 {
  const a=await register('reacta'),b=await register('reactb');await befriend(a,b);
  const dm=(await a.req('/api/dms',{method:'POST',body:{userId:b.user.id}})).json.id,message=(await b.req(`/api/dms/${dm}/messages`,{method:'POST',body:{content:'react here'}})).json.id;
  const react=emoji=>a.req(`/api/dm-messages/${message}/reactions`,{method:'PUT',body:{emoji}});
  for(const emoji of ['👍','❤️','🇬🇧','1️⃣','👨‍👩‍👧‍👦','👍🏽']){const r=await react(emoji);assert.equal(r.status,204,'accepts '+emoji+' '+JSON.stringify(r.json))}
  assert.equal((await react(':12_party_parrot:')).status,403,'custom shortcodes pass validation and reach the existing custom emoji access check');
  for(const emoji of ['','x','hello','👍👍','x'.repeat(80),':party:','<script>'])assert.equal((await react(emoji)).status,400,'rejects '+JSON.stringify(emoji));
  const more=['😀','😁','😂','🤣','😃','😄','😅','😆','😉','😊','😋','😎','😍','🙃'];for(const emoji of more)assert.equal((await react(emoji)).status,204);
  assert.equal((await react('🙂')).status,409,'twenty reactions per person per message');
  assert.equal((await react('👍')).status,204,'removing still works at the cap');
  console.log('I4 DM reaction validation passes.');
 }

 // status incidents are audited outside production; the read-only status endpoint is public.
 {
  const {isPublicApiRequest}=await import('../src/api-protection.js');
  assert.equal(isPublicApiRequest({path:'/status',method:'GET'}),true);assert.equal(isPublicApiRequest({path:'/status',method:'POST'}),false);
  assert.equal(isPublicApiRequest({path:'/staff/status/incidents',method:'GET'}),false);
  assert.equal((await client().req('/api/status')).status,200,'signed-out visitors read the status');
  const staff=await register('statusstaff');makeStaff(staff);
  const incident=await staff.req('/api/staff/status/incidents',{method:'POST',body:{title:'Audit test',impact:'degraded',service:'api',stage:'investigating',message:'Testing'}});
  assert.equal(incident.status,201,JSON.stringify(incident.json));
  assert.equal((await staff.req(`/api/staff/status/incidents/${incident.json.id}/updates`,{method:'POST',body:{stage:'resolved',message:'Done'}})).status,201);
  await new Promise(resolve=>setTimeout(resolve,300));// audit rows are written when the response finishes
  const rows=db.prepare("SELECT route,status,details FROM platform_audit_log WHERE actor_id=? AND route LIKE '/api/staff/status/%' ORDER BY id").all(staff.user.id);
  assert.deepEqual(rows.map(r=>[r.route,r.status]),[['/api/staff/status/incidents',201],['/api/staff/status/incidents/:id/updates',201]],'incident posts are audited');
  assert.equal(JSON.parse(rows[0].details).title,'Audit test');
  const outsider=await register('statusout');assert.equal((await outsider.req('/api/staff/status/incidents',{method:'POST',body:{}})).status,403);
  await new Promise(resolve=>setTimeout(resolve,300));
  assert.ok(db.prepare("SELECT 1 FROM platform_audit_log WHERE actor_id=? AND route='/api/staff/status/incidents' AND status=403").get(outsider.user.id),'refusals are audited too');
  console.log('I2/I3 status audit and public read pass.');
 }

 // M7 (staff side): a staff delisting marks the latest Discovery application denied, so the owner cannot relist.
 {
  const owner=await register('downer'),staff=await register('dstaff'),visitor=await register('dvisit');makeStaff(staff);
  const loginCookie=async c=>{const r=await fetch(origin+'/api/login',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({identifier:c.email,password})});return r.headers.getSetCookie().map(x=>x.split(';')[0]).join('; ')};
  const form=new FormData();form.append('name','Discovery test');
  const community=(await (await fetch(origin+'/api/communities',{method:'POST',headers:{Origin:origin,Cookie:await loginCookie(owner)},body:form})).json()).community;
  const listed=async()=>(await visitor.req('/api/discovery')).json.communities.filter(c=>c.id===community.id).length;
  const latest=()=>db.prepare('SELECT status FROM discovery_applications WHERE community_id=? ORDER BY id DESC LIMIT 1').get(community.id)?.status;
  assert.equal((await staff.req(`/api/staff/communities/${community.id}`,{method:'PATCH',body:{discoverable:true}})).status,200);
  assert.equal(latest(),'approved');assert.equal(await listed(),1);
  assert.equal((await staff.req(`/api/staff/communities/${community.id}`,{method:'PATCH',body:{discoverable:false}})).status,200);
  assert.equal(latest(),'denied','delisting marks the application denied');assert.equal(await listed(),0);
  await owner.req(`/api/communities/${community.id}`,{method:'PATCH',body:{settings:{discoverable:true}}});
  db.prepare("UPDATE communities SET settings_json=json_set(settings_json,'$.discoverable',json('true')) WHERE id=?").run(community.id);
  assert.equal(await listed(),0,'the owner-writable flag alone does not relist');
  assert.equal((await visitor.req(`/api/discovery/${community.id}/join`,{method:"POST"})).status,404,"Discovery join follows the application");
  assert.equal((await staff.req(`/api/staff/communities/${community.id}`,{method:'PATCH',body:{discoverable:true}})).status,200);
  assert.equal(latest(),'approved','staff can list it again');assert.equal(await listed(),1);
  console.log('M7 staff Discovery delisting passes.');
 }

 db.close();
 console.log('Social audit regression checks passed.');
}catch(error){console.error(error);if(log)console.error('[server log tail]\n'+log.split('\n').slice(-15).join('\n'));process.exitCode=1}
finally{await cleanup()}
