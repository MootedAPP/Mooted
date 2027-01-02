// Regression tests for the bot API, OAuth2 and developer-portal findings of the security audit. Starts a real server
// in a throwaway fixture folder and talks to it through signed-in sessions and bot tokens, like test-bot-interactions.mjs.
import {nameTag} from './name-tag.mjs';
import Database from 'better-sqlite3';
import sharp from 'sharp';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import {spawn} from 'node:child_process';
import {channelPermissionSql} from '../src/bot-events.js';
import {reservedBotName} from '../src/bot-usernames.js';

const root=process.cwd(),fixtureRoot=path.join(root,'developer-test-fixtures');await fs.mkdir(fixtureRoot,{recursive:true});
const fixture=await fs.mkdtemp(path.join(fixtureRoot,'mooted-developer-')),port=Number(process.env.AUDIT_BOTAPI_TEST_PORT||4199),origin=`http://127.0.0.1:${port}`;let server;
async function cleanup(){if(server&&server.exitCode===null){const exited=new Promise(resolve=>server.once('exit',resolve));server.kill();await exited}const resolved=path.resolve(fixture);if(path.dirname(resolved)!==path.resolve(fixtureRoot)||!path.basename(resolved).startsWith('mooted-developer-'))throw Error('Unexpected test directory');await fs.rm(resolved,{recursive:true,force:true})}
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));

try{
 for(const file of ['index.html','server.js','package.json'])await fs.copyFile(path.join(root,file),path.join(fixture,file));
 for(const directory of ['src','scripts','content','status'])await fs.cp(path.join(root,directory),path.join(fixture,directory),{recursive:true}).catch(error=>{if(error.code!=='ENOENT')throw error});
 server=spawn(process.execPath,['server.js'],{cwd:fixture,env:{...process.env,PORT:String(port),NODE_ENV:'test'},windowsHide:true,stdio:['ignore','pipe','pipe']});
 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Test server startup timed out')),20000);server.once('exit',code=>{clearTimeout(timer);reject(Error('Test server exited: '+code))});server.stdout.on('data',data=>{if(String(data).includes('server listening')){clearTimeout(timer);resolve()}});server.stderr.on('data',data=>process.stderr.write(data))});
 const dbFile=path.join(fixture,'data','mooted.db'),sql=fn=>{const db=new Database(dbFile);try{return fn(db)}finally{db.close()}};

 // ---- Helpers. Every call returns {status, body, headers}.
 const parse=async response=>{const text=await response.text();let body=null;try{body=text?JSON.parse(text):null}catch{body=text}return {status:response.status,body,headers:response.headers}};
 const call=async(who,url,method='GET',values,extra={})=>parse(await fetch(origin+url,{method,redirect:'manual',headers:{...(who?{Cookie:who.cookie}:{}),Origin:origin,...(values!==undefined?{'Content-Type':'application/json'}:{}),...extra},...(values!==undefined?{body:JSON.stringify(values)}:{})}));
 const bot=async(token,url,method='GET',values,extra={})=>parse(await fetch(origin+'/api/v1'+url,{method,headers:{...(token?{Authorization:'Bot '+token}:{}),...(values!==undefined?{'Content-Type':'application/json'}:{}),...extra},...(values!==undefined?{body:typeof values==='string'?values:JSON.stringify(values)}:{})}));
 // ok(result, 2, …) accepts any 2xx (for setup steps); any other number must match exactly.
 const ok=(result,status,what)=>{assert.ok(status===2?result.status>=200&&result.status<300:result.status===status,`${what} -> ${result.status} (expected ${status===2?'2xx':status}): ${JSON.stringify(result.body).slice(0,300)}`);return result.body};
 async function register(label){const name=(label+nameTag(10)).slice(0,24),response=await fetch(origin+'/api/register',{method:'POST',headers:{'Content-Type':'application/json',Origin:origin},body:JSON.stringify({email:name+'@example.test',username:name,displayName:name,password:'Throwaway-audit-pw-1',birthday:'1990-01-01'})});assert.ok([200,201].includes(response.status),'register '+response.status+' '+await response.clone().text());const who={cookie:response.headers.getSetCookie().map(value=>value.split(';')[0]).filter(value=>value.startsWith('mooted_session=')).join('; '),username:name};const me=ok(await call(who,'/api/me'),200,'me');return {...who,id:me.user.id,publicId:me.user.publicId}}
 async function makeBot(owner,name,settings={}){const app=ok(await call(owner,'/api/developer/applications','POST',{name}),201,'create application').application,created=ok(await call(owner,`/api/developer/applications/${app.id}/bot`,'POST',{}),200,'the bot made with the application');if(Object.keys(settings).length)ok(await call(owner,`/api/developer/applications/${app.id}/bot`,'PATCH',settings),200,'bot settings');const {token}=ok(await call(owner,`/api/developer/applications/${app.id}/bot/token`,'POST',{}),200,'bot token');return {app,token,userId:created.bot.userId}}
 async function makeCommunity(owner,name){const community=ok(await call(owner,'/api/communities','POST',{name}),201,'create community').community,detail=ok(await call(owner,'/api/communities/'+community.id),200,'community detail');return {...community,detail,text:detail.channels.find(channel=>channel.kind==='text'),everyone:detail.roles.find(role=>role.name==='@everyone')}}
 const makeChannel=async(who,community,name,overrides=[])=>{const created=ok(await call(who,`/api/communities/${community.id}/channels`,'POST',{name,kind:'text'}),2,'create channel '+name),id=created.id??created.channel?.id;for(const [roleId,values] of overrides)ok(await call(who,`/api/channels/${id}/overrides/${roleId}`,'PUT',values),2,'override '+name);return id};
 const install=(who,made,community,permissions)=>call(who,'/api/bot-install/'+made.app.id,'POST',{communityId:community.id,permissions});
 // Plain HTTP requests that can come from a second loopback address, so that floods do not use up the per-address
 // ingress limit of the other tests, and that can send HEAD or oddly spelled paths. Headers are lower-case keys here.
 const rawRequest=(pathname,{method='GET',headers={},localAddress,signal}={})=>new Promise((resolve,reject)=>{const request=http.request({host:'127.0.0.1',port,path:pathname,method,headers,localAddress,signal},response=>{let data='';response.setEncoding('utf8');response.on('data',chunk=>data+=chunk);response.on('end',()=>{let body=null;try{body=data?JSON.parse(data):null}catch{body=data}resolve({status:response.statusCode,body,headers:response.headers})})});request.on('error',reject);request.end()});
 let second='127.0.0.2',third='127.0.0.3';try{await rawRequest('/api/health',{localAddress:second});await rawRequest('/api/health',{localAddress:third})}catch{second=third=undefined}
 const poll=(token,query,options={})=>rawRequest('/api/v1/gateway/events'+query,{...options,headers:{Authorization:'Bot '+token},localAddress:second});
 const join=async(who,community)=>ok(await call(who,'/api/communities/join','POST',{invite:community.inviteCode}),200,'join');

 const owner=await register('owner'),dev=await register('dev'),senior=await register('senior'),outsider=await register('outsider');
 const community=await makeCommunity(owner,'Audit community');for(const who of [dev,senior])await join(who,community);
 const helper=await makeBot(dev,'Lookup helper',{messageContent:true,public:true});
 ok(await install(owner,helper,community,['viewChannel','sendMessages','readHistory']),201,'first install');

 // ---- M24 (runs in the background because answers are paced; awaited at the end): a bot may re-read events it already
 // received only up to a budget, and can always continue from the newest cursor.
 const replayCheck=(async()=>{
  const replay=await makeBot(owner,'Replay probe');ok(await install(owner,replay,community,['viewChannel']),201,'install replay probe');
  const clone=count=>sql(db=>{const row=db.prepare('SELECT * FROM bot_events WHERE application_id=? ORDER BY id LIMIT 1').get(replay.app.id),insert=db.prepare('INSERT INTO bot_events(application_id,community_id,channel_id,type,payload) VALUES(?,?,?,?,?)');db.transaction(()=>{for(let index=0;index<count;index++)insert.run(row.application_id,row.community_id,row.channel_id,row.type,row.payload)})()});
  clone(399);
  // Reading forward (after downtime, or from 0 the first time) is never a replay.
  let cursor=0;for(let page=0;page<4;page++){const result=await poll(replay.token,'?after='+cursor);assert.equal(result.status,200);assert.equal(result.body.events.length,100);cursor=result.body.cursor}
  // Reading the same hundred events again and again is: 10,000 replayed events are allowed, then 429.
  let refused=null,served=0;for(let index=0;index<110&&!refused;index++){const result=await poll(replay.token,'?after=0');if(result.status===200){assert.equal(result.body.events.length,100);served++}else refused=result}
  assert.equal(served,100,'100 full replays are served');assert.equal(refused?.status,429);assert.equal(refused.body.code,'GATEWAY_REPLAY_LIMIT');assert.equal(refused.body.cursor,cursor);assert.ok(Number(refused.headers['retry-after'])>=1);
  clone(1);const forward=await poll(replay.token,'?after='+refused.body.cursor);assert.equal(forward.status,200,'continuing from the returned cursor works');assert.ok(forward.body.events.length>=1&&forward.body.events.every(event=>event.id>cursor),'only events after the cursor are returned');
 })();replayCheck.catch(()=>{});

 // ---- request bodies on /api/v1 are read only after the bot token has been checked.
 {
  const profile=`/communities/${community.id}/members/@me`,big=JSON.stringify({content:'x'.repeat(300*1024)});
  // Without a token the body is never parsed: broken or oversized JSON gets the same 401 as an empty request.
  ok(await bot(null,profile,'PATCH','{"nickname":'),401,'anonymous broken JSON');
  ok(await bot(null,`/channels/${community.text.id}/messages`,'POST',big),401,'anonymous oversized JSON');
  ok(await bot('mbot_'+'A'.repeat(48),profile,'PATCH','{"nickname":'),401,'unknown token, broken JSON');
  const started=Date.now();ok(await bot(null,profile,'PATCH','['.repeat(4*1024*1024)+']'.repeat(4*1024*1024)),401,'anonymous 8 MB nested body');assert.ok(Date.now()-started<1500,'an anonymous 8 MB body is not parsed');
  // With a token, bodies are parsed with the documented limits and handlers still get an object when there is no body.
  ok(await bot(helper.token,profile,'PATCH','{"nickname":'),400,'bot broken JSON');
  ok(await bot(helper.token,`/channels/${community.text.id}/messages`,'POST',big),413,'bot oversized message');
  assert.equal(ok(await bot(helper.token,`/channels/${community.text.id}/messages`,'POST',{content:'x'.repeat(4000),embeds:[{description:'y'.repeat(4000)}]}),201,'bot large but valid message').content.length,4000);
  ok(await bot(helper.token,'/presence','PATCH'),204,'bot request without a body');
  // The profile route takes one image as a data URI. A large body made of many small values is refused unparsed.
  const png=(await sharp({create:{width:16,height:16,channels:3,background:'#336699'}}).png().toBuffer()).toString('base64');
  const member=ok(await bot(helper.token,profile,'PATCH',{avatar:'data:image/png;base64,'+png+' '.repeat(600*1024)}),200,'bot avatar in a body over 256 KB');assert.match(member.avatarUrl,/\/community-uploads\//);
  const nested=Date.now();ok(await bot(helper.token,profile,'PATCH','['+'[],'.repeat(1024*1024)+'[]]'),400,'bot 3 MB body of small values');assert.ok(Date.now()-nested<1500,'a large body of small values is refused before parsing');
  ok(await bot(helper.token,profile,'PATCH',JSON.stringify({avatar:'x'.repeat(12*1024*1024)})),413,'bot profile body over the limit');
  // Session routes keep their 32 KB limit.
  ok(await call(null,'/api/login','POST',{email:'nobody@example.test',password:'x'.repeat(40*1024)}),413,'oversized session body');
  ok(await bot(helper.token,profile,'PATCH',{avatar:null}),200,'reset avatar');
  console.log('bot API bodies are parsed only after authentication.');
 }

 // ---- installing a bot again may only change its managed role with Manage Roles, a higher role and the changed permissions.
 {
  const role=async name=>ok(await call(owner,`/api/communities/${community.id}/roles`,'POST',{name}),2,'create role').id;
  const managerRole=await role('Manager'),seniorRole=await role('Senior moderator');
  ok(await call(owner,'/api/roles/'+managerRole,'PATCH',{permissions:{manageCommunity:true,kickMembers:true,viewChannel:true,sendMessages:true,readHistory:true}}),2,'manager role');
  ok(await call(owner,'/api/roles/'+seniorRole,'PATCH',{permissions:{kickMembers:true,banMembers:true}}),2,'senior role');
  ok(await call(owner,`/api/communities/${community.id}/members/${dev.id}`,'PATCH',{roleIds:[managerRole]}),2,'assign manager');
  ok(await call(owner,`/api/communities/${community.id}/members/${senior.id}`,'PATCH',{roleIds:[seniorRole]}),2,'assign senior');
  const roles=ok(await call(owner,'/api/communities/'+community.id),200,'roles').roles.filter(item=>item.name!=='@everyone'),botRole=roles.find(item=>item.name==='Lookup helper');
  // bot role > senior moderator > manager, as is common for moderation bots.
  ok(await call(owner,`/api/communities/${community.id}/roles/reorder`,'POST',{roleIds:[botRole.id,seniorRole,managerRole,...roles.map(item=>item.id).filter(id=>![botRole.id,seniorRole,managerRole].includes(id))]}),2,'reorder roles');
  const current=['viewChannel','sendMessages','readHistory'],kick=`/communities/${community.id}/members/${senior.id}`;
  ok(await call(dev,'/api/roles/'+botRole.id,'PATCH',{permissions:{kickMembers:true}}),403,'manager edits the bot role directly');
  ok(await bot(helper.token,kick,'DELETE'),403,'bot kick before');
  const refused=await install(dev,helper,community,[...current,'kickMembers','manageCommunity']);ok(refused,403,'manager re-install with more permissions');assert.equal(refused.body.code,'MISSING_PERMISSIONS');
  ok(await install(dev,helper,community,['viewChannel']),403,'manager re-install with fewer permissions');
  ok(await bot(helper.token,kick,'DELETE'),403,'bot kick after the refused re-install');
  assert.deepEqual(sql(db=>JSON.parse(db.prepare('SELECT permissions_json FROM community_roles WHERE id=?').get(botRole.id).permissions_json)),{viewChannel:true,sendMessages:true,readHistory:true},'the managed role is untouched');
  // Installing again without changing anything still works, and keeps role permissions the install screen cannot show.
  ok(await call(owner,'/api/roles/'+botRole.id,'PATCH',{permissions:{viewChannel:true,sendMessages:true,readHistory:true,embedLinks:true}}),2,'owner adds embedLinks to the bot role');
  const preview=ok(await call(dev,'/api/bot-install/'+helper.app.id),200,'install preview').communities.find(item=>item.id===community.id);assert.deepEqual([...preview.permissions].sort(),[...current].sort());
  ok(await install(dev,helper,community,preview.permissions),201,'manager re-install with unchanged permissions');
  assert.equal(sql(db=>JSON.parse(db.prepare('SELECT permissions_json FROM community_roles WHERE id=?').get(botRole.id).permissions_json)).embedLinks,true,'other role permissions survive a re-install');
  // Someone who could edit the role anyway can still change it by installing again.
  ok(await install(owner,helper,community,[...current,'addReactions']),201,'owner re-install with more permissions');
  assert.equal(sql(db=>JSON.parse(db.prepare('SELECT permissions_json FROM community_roles WHERE id=?').get(botRole.id).permissions_json)).addReactions,true);
  // Taking the role away from the bot and installing again would hand it back, so that needs the same rights.
  sql(db=>db.prepare('DELETE FROM community_member_roles WHERE community_id=? AND user_id=? AND role_id=?').run(community.id,helper.userId,botRole.id));
  ok(await install(dev,helper,community,[...current,'addReactions']),403,'manager re-attaches the managed role');
  ok(await install(owner,helper,community,current),201,'owner restores the installation');
  console.log('re-installing cannot rewrite a managed role the caller could not edit.');
  // The role a bot got when it was added cannot be taken off it, but its other roles can, and a bot that lost it can get it back.
  const memberPath=`/api/communities/${community.id}/members/${helper.userId}`,held=()=>sql(db=>db.prepare('SELECT role_id FROM community_member_roles WHERE community_id=? AND user_id=?').all(community.id,helper.userId).map(row=>row.role_id));
  ok(await call(owner,memberPath,'PATCH',{roleIds:[]}),400,'remove the bot role');
  ok(await call(owner,memberPath+'/mod-action','POST',{action:'roles',roleIds:[]}),400,'remove the bot role in Mod View');
  assert.ok(held().includes(botRole.id),'the bot keeps its own role');
  assert.ok(!ok(await call(owner,memberPath+'/edit-options'),200,'edit options').roles.some(item=>item.id===botRole.id),'its own role is not offered for removal');
  ok(await call(owner,memberPath,'PATCH',{roleIds:[botRole.id,managerRole]}),204,'give the bot another role');assert.ok(held().includes(managerRole));
  ok(await call(owner,memberPath,'PATCH',{roleIds:[botRole.id]}),204,'take the other role away');assert.ok(!held().includes(managerRole));
  sql(db=>db.prepare('DELETE FROM community_member_roles WHERE community_id=? AND user_id=? AND role_id=?').run(community.id,helper.userId,botRole.id));
  assert.ok(ok(await call(owner,memberPath+'/edit-options'),200,'edit options without the role').roles.some(item=>item.id===botRole.id),'a lost bot role is offered again');
  ok(await call(owner,memberPath,'PATCH',{roleIds:[botRole.id]}),204,'give the bot its role back');assert.ok(held().includes(botRole.id));
  const listed=ok(await call(owner,'/api/communities/'+community.id),200,'roles again').roles;assert.equal(listed.find(item=>item.id===botRole.id).botUserId,helper.userId);assert.equal(listed.find(item=>item.id===managerRole).botUserId,null);
  console.log("A bot's own role stays on the bot.");
 }

 // ---- gateway polls have their own budget, HEAD counts, answers are paced and re-reading old events is bounded.
 {
  const probe=await makeBot(owner,'Gateway probe',{messageContent:true});ok(await install(owner,probe,community,['viewChannel','readHistory','sendMessages']),201,'install gateway probe');
  const say=content=>bot(probe.token,`/channels/${community.text.id}/messages`,'POST',{content}),head=ok(await bot(probe.token,'/gateway'),200,'gateway').cursor;
  // A poll that follows an answered poll within a quarter of a second is held back, so one loop cannot spin.
  ok(await say('first'),201,'first message');const one=await poll(probe.token,'?after='+head),answered=Date.now();assert.equal(one.status,200);assert.ok(one.body.events.some(event=>event.type==='MESSAGE_CREATE'&&event.data.content==='first'));
  ok(await say('second'),201,'second message');const two=await poll(probe.token,'?after='+one.body.cursor);assert.equal(two.status,200);assert.ok(two.body.events.some(event=>event.type==='MESSAGE_CREATE'&&event.data.content==='second'&&event.data.author.id===probe.userId));
  assert.ok(Date.now()-answered>=200,'a poll right after an answered poll waits');
  // The cap of two open polls counts HEAD and every spelling of the path.
  const controller=new AbortController(),parked=[0,1].map(()=>poll(probe.token,'?after='+two.body.cursor,{signal:controller.signal}).catch(()=>null));await pause(500);
  const extra=(method,pathname='/api/v1/gateway/events')=>rawRequest(pathname+'?after='+two.body.cursor,{method,headers:{Authorization:'Bot '+probe.token},localAddress:second});
  for(const [method,pathname] of [['GET','/api/v1/gateway/events'],['HEAD','/api/v1/gateway/events'],['GET','/api/v1/Gateway/Events'],['HEAD','/api/v1/GATEWAY/EVENTS/']]){const third=await extra(method,pathname);assert.equal(third.status,429,`${method} ${pathname} is a third open poll`);if(method==='GET')assert.equal(third.body.code,'GATEWAY_LIMIT')}
  // Polls (GET and HEAD) share one budget per bot and minute, separate from the REST budget.
  let limited=null;for(let index=0;index<320&&!limited;index++){const next=await extra(index%2?'HEAD':'GET');assert.equal(next.status,429);if(next.body?.code==='GATEWAY_RATE_LIMIT')limited=next}
  assert.ok(limited,'the poll budget answers 429 GATEWAY_RATE_LIMIT');assert.ok(Number(limited.headers['retry-after'])>=1&&limited.body.retryAfter>=1);assert.equal((await extra('HEAD')).status,429);
  controller.abort();await Promise.all(parked);
  ok(await bot(probe.token,'/users/@me'),200,'the REST budget is separate');
  console.log('gateway polls are paced, budgeted per bot (GET and HEAD) and capped while open.');
 }

 // ---- slash-command options do not hand a bot people or channels it could not look up itself.
 {
  const channel=(name,overrides)=>makeChannel(owner,community,name,overrides);
  const roles=ok(await call(owner,'/api/communities/'+community.id),200,'roles').roles,botRole=roles.find(item=>item.name==='Lookup helper'),managerRole=roles.find(item=>item.name==='Manager'),hidden={allow:{},deny:{viewChannel:true}},shown={allow:{viewChannel:true},deny:{}};
  const secret=await channel('secret-plans',[[community.everyone.id,hidden]]),staffOnly=await channel('staff-only',[[community.everyone.id,hidden],[managerRole.id,shown]]),botOnly=await channel('bot-only',[[community.everyone.id,hidden],[botRole.id,shown]]);
  ok(await bot(helper.token,'/users/'+outsider.id),404,'the bot cannot look the outsider up');ok(await bot(helper.token,'/channels/'+secret),403,'the bot cannot look the hidden channel up');
  ok(await bot(helper.token,'/applications/@me/commands','PUT',{commands:[{name:'peek',description:'Resolve things',options:[{name:'who',description:'A user',type:'user',required:true},{name:'where',description:'A channel',type:'channel'}]},{name:'where',description:'Resolve a channel',options:[{name:'channel',description:'A channel',type:'channel',required:true}]},{name:'maybe',description:'Optional user',options:[{name:'who',description:'A user',type:'user'},{name:'amount',description:'How many',type:'integer'}]}]}),200,'register commands');
  let cursor=ok(await bot(helper.token,'/gateway'),200,'gateway').cursor;
  const run=async(who,name,args,status=201)=>{const result=await call(who,`/api/channels/${community.text.id}/interactions`,'POST',{applicationId:helper.app.id,name,arguments:args});ok(result,status,'/'+name+' '+args);if(status!==201)return result.body;const polled=ok(await bot(helper.token,'/gateway/events?after='+cursor),200,'poll');cursor=polled.cursor;const event=polled.events.find(item=>item.type==='INTERACTION_CREATE'&&item.data.id===result.body.id);assert.ok(event,'the interaction is delivered');return event.data};
  // Someone outside the community, by ID or public ID: the bot gets what was typed and no profile; hidden channels do not resolve.
  const byId=await run(dev,'peek',`<@${outsider.id}> <#${secret}>`);assert.deepEqual(byId.options,{who:outsider.id});assert.deepEqual(byId.resolved.users,{});assert.deepEqual(byId.resolved.channels,{});
  const byPublicId=await run(senior,'peek',`${outsider.publicId} secret-plans`);assert.deepEqual(byPublicId.options,{who:Number(outsider.publicId)});assert.deepEqual(byPublicId.resolved,{users:{},roles:{},channels:{}});assert.ok(!JSON.stringify(byPublicId).includes(outsider.username),'nothing about the outsider is disclosed');
  // Members and channels both sides can see still resolve.
  const member=await run(owner,'peek',`<@${senior.publicId}> #${community.text.name}`);assert.equal(member.options.who,senior.id);assert.equal(member.resolved.users[senior.id].username,senior.username);assert.ok(member.resolved.users[senior.id].member);assert.equal(member.resolved.channels[community.text.id].name,community.text.name);
  // A channel needs both the member and the bot to see it; the error is the same as for a channel that does not exist.
  const missing=(await run(dev,'where','<#999999>',400)).error;
  for(const [who,target] of [[dev,`<#${secret}>`],[dev,'secret-plans'],[dev,`<#${staffOnly}>`],[senior,`<#${botOnly}>`],[senior,'#bot-only']])assert.equal((await run(who,'where',target,400)).error,missing,target+' does not resolve');
  // A bare number after an optional user option belongs to the next option; a mention is still passed on.
  await pause(2100);
  assert.deepEqual((await run(dev,'maybe','4321')).options,{amount:4321});
  assert.deepEqual((await run(senior,'maybe',`<@${outsider.id}> 4321`)).options,{who:outsider.id,amount:4321});
  // With Ban members the bot may see who is banned here, so those people resolve with a profile (for unban commands).
  sql(db=>db.prepare('INSERT INTO community_bans(community_id,user_id,moderator_id) VALUES(?,?,?)').run(community.id,outsider.id,owner.id));
  assert.deepEqual((await run(owner,'peek',String(outsider.id))).resolved.users,{},'banned people stay hidden from a bot without Ban members');
  ok(await install(owner,helper,community,['viewChannel','sendMessages','readHistory','banMembers']),201,'grant Ban members');await pause(2100);
  const banned=await run(owner,'peek',String(outsider.id));assert.equal(banned.resolved.users[outsider.id].username,outsider.username);assert.equal(banned.resolved.users[outsider.id].member,null);
  sql(db=>db.prepare('DELETE FROM community_bans WHERE community_id=? AND user_id=?').run(community.id,outsider.id));ok(await install(owner,helper,community,['viewChannel','sendMessages','readHistory']),201,'restore permissions');
  console.log('command options resolve only people and channels the bot may see.');
 }

 // ---- CHANNEL_DELETE goes only to bots that could view the channel. Triggers decide that in SQL, so first the
 // SQL form of the permission check is compared with what the API itself answers, over random role and override setups.
 {
  const lab=await makeCommunity(owner,'Permission lab'),probe=await makeBot(owner,'Permission probe');ok(await install(owner,probe,lab,[]),201,'install permission probe');
  const extraRole=ok(await call(owner,`/api/communities/${lab.id}/roles`,'POST',{name:'Extra'}),2,'extra role').id,probeRole=ok(await call(owner,'/api/communities/'+lab.id),200,'lab').roles.find(item=>item.name==='Permission probe').id;
  sql(db=>{db.prepare('INSERT INTO community_member_roles(community_id,user_id,role_id) VALUES(?,?,?)').run(lab.id,probe.userId,extraRole);db.prepare('UPDATE developer_bots SET rate_limit_per_minute=1000000 WHERE application_id=?').run(probe.app.id)});
  let seed=20261123;const random=()=>{seed=(seed+0x6D2B79F5)|0;let value=Math.imul(seed^(seed>>>15),1|seed);value=(value+Math.imul(value^(value>>>7),61|value))^value;return ((value^(value>>>14))>>>0)/4294967296},pick=list=>list[Math.floor(random()*list.length)];
  // Role permissions only count when they are JSON true; override entries count when they are truthy.
  const roleValue=()=>pick([true,true,true,false,undefined,undefined,1,'yes',null]),overrideValue=()=>pick([true,true,false,undefined,undefined,undefined,1,0,'x','']);
  const rolePermissions=()=>{const value={viewChannel:roleValue(),readHistory:roleValue()};if(random()<.04)value.administrator=pick([true,true,1]);return JSON.stringify(value)};
  const override=()=>random()<.45?null:{allow:JSON.stringify({viewChannel:overrideValue(),readHistory:overrideValue()}),deny:JSON.stringify({viewChannel:overrideValue(),readHistory:overrideValue()})};
  const check=key=>sql(db=>db.prepare('SELECT '+channelPermissionSql(key,{user:String(probe.userId),community:String(lab.id),channel:String(lab.text.id)})+' AS held').get().held),api=async url=>(await rawRequest('/api/v1'+url,{headers:{Authorization:'Bot '+probe.token},localAddress:third})).status;
  const rounds=third?300:100;let views=0,reads=0;
  for(let round=0;round<rounds;round++){
   const setup={everyone:rolePermissions(),probe:rolePermissions(),extra:rolePermissions(),overrides:{[lab.everyone.id]:override(),[probeRole]:override(),[extraRole]:override()},member:override()};
   sql(db=>db.transaction(()=>{const role=db.prepare('UPDATE community_roles SET permissions_json=? WHERE id=?');role.run(setup.everyone,lab.everyone.id);role.run(setup.probe,probeRole);role.run(setup.extra,extraRole);db.prepare('DELETE FROM community_channel_overrides WHERE channel_id=?').run(lab.text.id);db.prepare('DELETE FROM community_channel_member_overrides WHERE channel_id=?').run(lab.text.id);for(const [roleId,value] of Object.entries(setup.overrides))if(value)db.prepare('INSERT INTO community_channel_overrides(channel_id,role_id,allow_json,deny_json) VALUES(?,?,?,?)').run(lab.text.id,Number(roleId),value.allow,value.deny);if(setup.member)db.prepare('INSERT INTO community_channel_member_overrides(channel_id,user_id,allow_json,deny_json) VALUES(?,?,?,?)').run(lab.text.id,probe.userId,setup.member.allow,setup.member.deny)})());
   const view=await api('/channels/'+lab.text.id),read=await api(`/channels/${lab.text.id}/messages?limit=1`);assert.ok([200,403].includes(view)&&[200,403].includes(read),'unexpected status '+view+'/'+read);
   assert.equal(Boolean(check('viewChannel')),view===200,'viewChannel differs for '+JSON.stringify(setup));assert.equal(Boolean(check('readHistory')),read===200,'readHistory differs for '+JSON.stringify(setup));views+=view===200;reads+=read===200;
  }
  assert.ok(views>rounds/10&&views<rounds*9/10&&reads>rounds/20&&reads<views,'the random setups cover both outcomes');
  // Someone who is not a member holds nothing.
  assert.equal(sql(db=>db.prepare('SELECT '+channelPermissionSql('viewChannel',{user:String(outsider.id),community:String(lab.id),channel:String(lab.text.id)})+' AS held').get().held),0);
  // Now the event itself: two hidden channels, one of which the bot may view.
  sql(db=>db.transaction(()=>{for(const id of [lab.everyone.id,probeRole,extraRole])db.prepare('UPDATE community_roles SET permissions_json=? WHERE id=?').run(JSON.stringify(id===lab.everyone.id?{viewChannel:true,readHistory:true,sendMessages:true}:{}),id);db.prepare('DELETE FROM community_channel_overrides WHERE channel_id=?').run(lab.text.id);db.prepare('DELETE FROM community_channel_member_overrides WHERE channel_id=?').run(lab.text.id)})());
  const hidden={allow:{},deny:{viewChannel:true}},shown={allow:{viewChannel:true},deny:{}};
  const secret=await makeChannel(owner,lab,'secret-acquisition',[[lab.everyone.id,hidden]]),visible=await makeChannel(owner,lab,'bot-visible',[[lab.everyone.id,hidden],[probeRole,shown]]);
  ok(await bot(probe.token,'/channels/'+secret),403,'the bot cannot view the secret channel');ok(await bot(probe.token,'/channels/'+visible),200,'the bot can view the other channel');
  const cursor=ok(await bot(probe.token,'/gateway'),200,'gateway').cursor;
  ok(await call(owner,'/api/channels/'+secret,'DELETE'),204,'delete the secret channel');ok(await call(owner,'/api/channels/'+visible,'DELETE'),204,'delete the visible channel');
  const deleted=ok(await bot(probe.token,'/gateway/events?after='+cursor),200,'poll').events.filter(event=>event.type==='CHANNEL_DELETE').map(event=>event.data.name);assert.deepEqual(deleted,['bot-visible']);
  assert.equal(sql(db=>db.prepare("SELECT COUNT(*) AS count FROM bot_events WHERE application_id=? AND type='CHANNEL_DELETE' AND payload LIKE '%secret-acquisition%'").get(probe.app.id).count),0,'nothing about the secret channel is stored for the bot');
  console.log(`CHANNEL_DELETE only reaches bots that could view the channel (SQL permission check matches the API in ${rounds} random setups).`);
 }

 // ---- a bot's nickname needs Change nickname and passes the impersonation filter, which also folds look-alike letters.
 {
  const letters=(...codes)=>String.fromCharCode(...codes),cyrillicO=letters(0x43e);
  // [name, reserved?]: Cyrillic, Greek and full-width look-alikes, digit swaps, an unknown look-alike letter, and names that must stay allowed.
  for(const [name,reserved] of [['Mooted Staff',true],['M'+cyrillicO+cyrillicO+'ted Supp'+cyrillicO+'rt',true],[letters(0x410)+'dmin',true],[letters(0x391,0x44,0x39c,0x399,0x39d),true],['st'+letters(0x430)+'ff',true],['S'+letters(0x3c4,0x3b1)+'ff bot',true],['supp'+letters(0x3bf)+'r'+letters(0x3c4),true],['M'+letters(0xff4f)+'oted',true],['offi'+letters(0x441)+'ial',true],['Adm1n',true],['M'+letters(0x1d0f)+'oted',true],['adm'+letters(0x268)+'n',true],
   ['Lookup helper',false],['Moderation bot',false],['Mood tracker',false],['Moot'+letters(0x65e5,0x672c),false],[letters(0x65e5,0x672c,0x8a9e)+' helper',false],['Bj'+letters(0xf8)+'rn',false],['Stra'+letters(0xdf)+'e',false]])assert.equal(Boolean(reservedBotName(name)),reserved,JSON.stringify(name)+' reserved');
  assert.equal(reservedBotName('Mooted Helper',{allowMooted:true}),false);assert.equal(reservedBotName('Mooted Staff',{allowMooted:true}),true);
  const profile=`/communities/${community.id}/members/@me`,spoof='M'+cyrillicO+cyrillicO+'ted Supp'+cyrillicO+'rt';
  // Application names, bot names and bot nicknames all go through it.
  ok(await call(dev,'/api/developer/applications/'+helper.app.id,'PATCH',{name:spoof}),400,'look-alike application name');
  ok(await call(dev,'/api/developer/applications','POST',{name:letters(0x410)+'dmin tools'}),400,'look-alike new application');
  ok(await call(dev,`/api/developer/applications/${helper.app.id}/bot`,'PATCH',{name:spoof}),400,'look-alike bot name');
  ok(await bot(helper.token,profile,'PATCH',{nickname:'Mooted Staff'}),400,'reserved bot nickname');
  ok(await bot(helper.token,profile,'PATCH',{nickname:spoof}),400,'look-alike bot nickname');
  assert.equal(ok(await bot(helper.token,profile,'PATCH',{nickname:'Helper'}),200,'ordinary nickname').nickname,'Helper');
  // Without Change nickname the bot can still change the rest of its profile, but not its nickname.
  const everyone=sql(db=>db.prepare('SELECT permissions_json FROM community_roles WHERE id=?').get(community.everyone.id).permissions_json);
  sql(db=>db.prepare('UPDATE community_roles SET permissions_json=? WHERE id=?').run(JSON.stringify({...JSON.parse(everyone),changeNickname:false}),community.everyone.id));
  const refused=await bot(helper.token,profile,'PATCH',{nickname:'Renamed'});ok(refused,403,'nickname without Change nickname');assert.equal(refused.body.code,'MISSING_PERMISSIONS');
  ok(await bot(helper.token,profile,'PATCH',{nickname:null}),403,'nickname reset without Change nickname');
  assert.equal(ok(await bot(helper.token,profile,'PATCH',{bio:'Still editable'}),200,'bio without Change nickname').nickname,'Helper');
  sql(db=>db.prepare('UPDATE community_roles SET permissions_json=? WHERE id=?').run(everyone,community.everyone.id));
  ok(await bot(helper.token,profile,'PATCH',{nickname:null,bio:null}),200,'reset profile');
  console.log('bot nicknames need Change nickname; the reserved-name filter folds look-alike letters.');
 }

 // ---- a bot's first DM is a message request unless the person used the bot recently; the bot never overrides their answer.
 {
  const courier=await makeBot(owner,'Courier');ok(await install(owner,courier,community,['viewChannel','sendMessages']),201,'install courier');
  const dm=(who,content,extra={})=>bot(courier.token,`/users/${who.id}/messages`,'POST',{content,...extra}),inList=async(who,id)=>ok(await call(who,'/api/dms'),200,'dm list').conversations.some(item=>item.id===id),requests=async who=>ok(await call(who,'/api/message-requests'),200,'requests').requests;
  const memberState=(who,id)=>sql(db=>db.prepare('SELECT request_state,hidden FROM direct_conversation_members WHERE conversation_id=? AND user_id=?').get(id,who.id));
  // Someone who never used the bot gets a request, shown with the bot as its sender.
  const first=ok(await dm(senior,'Claim your free gift',{components:[{type:1,components:[{type:2,style:1,label:'Claim',custom_id:'claim'}]}]}),201,'first DM');assert.equal(first.pending,true);assert.equal(first.dm,true);
  assert.equal(await inList(senior,first.channelId),false,'an unsolicited bot DM is not in the DM list');
  const request=(await requests(senior)).find(item=>item.id===first.channelId);assert.ok(request,'it is a pending message request');assert.equal(request.senderId,courier.userId);assert.equal(request.displayName,'Courier');assert.equal(request.preview,'Claim your free gift');
  assert.equal(ok(await call(senior,'/api/message-requests/'+first.channelId),200,'request preview').messages[0].content,'Claim your free gift');
  ok(await call(senior,'/api/interactions/components','POST',{source:'dm',messageId:first.id,customId:'claim'}),404,'buttons do not work before the request is accepted');
  // Three messages at most while the request is pending.
  assert.equal(ok(await dm(senior,'second'),201,'second DM').pending,true);ok(await dm(senior,'third'),201,'third DM');
  const fourth=await dm(senior,'fourth');ok(fourth,403,'fourth DM while pending');assert.equal(fourth.body.code,'CANNOT_DM');assert.equal(memberState(senior,first.channelId).request_state,'pending');
  // Declining closes the conversation for the bot; it cannot re-open it.
  ok(await call(senior,'/api/message-requests/'+first.channelId,'POST',{action:'ignore'}),200,'decline');
  const afterDecline=await dm(senior,'are you sure?');ok(afterDecline,403,'DM after a decline');assert.equal(afterDecline.body.code,'CANNOT_DM');
  assert.deepEqual(memberState(senior,first.channelId),{request_state:'ignored',hidden:1},'a declined conversation stays declined and hidden');assert.equal(await inList(senior,first.channelId),false);
  // Accepting works as for people: later messages arrive in the DM list.
  const toOwner=ok(await dm(owner,'hello owner'),201,'DM to the owner');assert.equal(toOwner.pending,true);
  ok(await call(owner,'/api/message-requests/'+toOwner.channelId,'POST',{action:'accept'}),200,'accept');
  for(let index=0;index<4;index++)assert.equal(ok(await dm(owner,'update '+index),201,'DM after accepting').pending,false);assert.equal(await inList(owner,toOwner.channelId),true);
  // Someone who used the bot in the last day gets its DM directly.
  ok(await bot(courier.token,'/applications/@me/commands','PUT',{commands:[{name:'remind',description:'Remind me'}]}),200,'register command');
  ok(await call(dev,`/api/channels/${community.text.id}/interactions`,'POST',{applicationId:courier.app.id,name:'remind',arguments:''}),201,'dev runs a command');
  const solicited=ok(await dm(dev,'Here is your reminder'),201,'DM after an interaction');assert.equal(solicited.pending,false);assert.equal(await inList(dev,solicited.channelId),true);assert.equal((await requests(dev)).some(item=>item.id===solicited.channelId),false);
  // A conversation the person opened themselves is accepted on the bot's side when it answers, never the other way round.
  const opened=ok(await call(outsider,'/api/communities/join','POST',{invite:community.inviteCode}),200,'outsider joins')&&ok(await call(outsider,'/api/dms','POST',{userId:courier.userId}),2,'outsider opens a DM with the bot');
  assert.equal(ok(await dm(outsider,'You wrote to me'),201,'answer in an opened DM').pending,false);assert.equal(sql(db=>db.prepare('SELECT request_state FROM direct_conversation_members WHERE conversation_id=? AND user_id=?').get(opened.id,courier.userId).request_state),'accepted');
  console.log('bot DMs go through message requests and cannot re-open a declined conversation.');
 }

 // ---- message events are stored only for bots that can read the channel, and a deleted message's stored copies are blanked.
 {
  const lab=await makeCommunity(owner,'Event lab'),reader=await makeBot(owner,'Reader',{messageContent:true}),blind=await makeBot(owner,'Blind',{messageContent:true});
  ok(await install(owner,reader,lab,['viewChannel','readHistory']),201,'install reader');ok(await install(owner,blind,lab,['viewChannel','readHistory']),201,'install blind');
  const readerRole=ok(await call(owner,'/api/communities/'+lab.id),200,'lab').roles.find(item=>item.name==='Reader').id;
  const vault=await makeChannel(owner,lab,'vault',[[lab.everyone.id,{allow:{},deny:{viewChannel:true}}],[readerRole,{allow:{viewChannel:true},deny:{}}]]);
  ok(await bot(reader.token,'/channels/'+vault),200,'reader can view the vault');ok(await bot(blind.token,'/channels/'+vault),403,'blind cannot view the vault');
  const stored=(made,where="1=1")=>sql(db=>db.prepare('SELECT type,payload,message_id AS messageId FROM bot_events WHERE application_id=? AND type LIKE ? AND '+where+' ORDER BY id').all(made.app.id,'MESSAGE_%'));
  const cursor=ok(await bot(reader.token,'/gateway'),200,'gateway').cursor;
  const secretText='vault code 7391 swordfish',post=async(channelId,content)=>ok(await call(owner,`/api/channels/${channelId}/messages`,'POST',{content}),201,'post').id;
  const publicId=await post(lab.text.id,'hello everyone'),vaultId=await post(vault,secretText);
  ok(await call(owner,`/api/community-messages/${vaultId}/reactions`,'PUT',{emoji:'👍'}),2,'react in the vault');
  assert.deepEqual(stored(reader).map(row=>[row.type,row.messageId]),[['MESSAGE_CREATE',publicId],['MESSAGE_CREATE',vaultId],['MESSAGE_REACTION_ADD',null]],'the reader has both messages and the reaction');
  assert.deepEqual(stored(blind).map(row=>[row.type,row.messageId]),[['MESSAGE_CREATE',publicId]],'the bot that cannot read the vault stores nothing from it');
  assert.equal(sql(db=>db.prepare('SELECT COUNT(*) AS count FROM bot_events WHERE application_id=? AND payload LIKE ?').get(blind.app.id,'%swordfish%').count),0);
  // Edit, then delete: the earlier copies lose their text, the MESSAGE_DELETE event keeps it for logging bots.
  ok(await call(owner,'/api/community-messages/'+vaultId,'PATCH',{content:secretText+' (edited)'}),2,'edit');
  assert.ok(stored(reader,"type='MESSAGE_UPDATE'").some(row=>JSON.parse(row.payload).previousContent===secretText));
  ok(await call(owner,'/api/community-messages/'+vaultId,'DELETE'),2,'delete');
  const copies=stored(reader,'message_id='+vaultId);assert.ok(copies.length>=3);
  for(const row of copies.filter(item=>item.type!=='MESSAGE_DELETE')){const payload=JSON.parse(row.payload);assert.equal(payload.content,'',row.type+' is blanked');assert.equal('previousContent' in payload,false);assert.equal(row.payload.includes('swordfish'),false)}
  const events=ok(await bot(reader.token,'/gateway/events?after='+cursor),200,'poll').events.filter(event=>event.data.id===vaultId);
  assert.deepEqual(events.map(event=>event.type).filter((type,index,list)=>list.indexOf(type)===index),['MESSAGE_CREATE','MESSAGE_UPDATE','MESSAGE_DELETE']);
  assert.equal(events.find(event=>event.type==='MESSAGE_CREATE').data.content,'');assert.equal(events.find(event=>event.type==='MESSAGE_DELETE').data.content,secretText+' (edited)');
  assert.equal(JSON.parse(stored(reader,'message_id='+publicId)[0].payload).content,'hello everyone','other messages are untouched');
  // A community holds at most 50 installed apps; an app that is already installed can still be installed again.
  const fake=index=>'audit-fake-app-'+index;
  sql(db=>db.transaction(()=>{for(let index=0;index<48;index++){db.prepare('INSERT INTO developer_applications(id,owner_id,name) VALUES(?,?,?)').run(fake(index),owner.id,'Filler '+index);db.prepare("INSERT INTO bot_installations(application_id,community_id,role_id,permissions_json,installed_by) VALUES(?,?,NULL,'[]',?)").run(fake(index),lab.id,owner.id)}})());
  const full=await install(owner,helper,lab,['viewChannel']);ok(full,400,'a 51st app');assert.match(full.body.error,/up to 50 apps/);
  ok(await install(owner,reader,lab,['viewChannel','readHistory']),201,'installing an installed app again at the cap');
  sql(db=>db.transaction(()=>{for(let index=0;index<48;index++){db.prepare('DELETE FROM bot_installations WHERE application_id=?').run(fake(index));db.prepare('DELETE FROM bot_events WHERE application_id=?').run(fake(index));db.prepare('DELETE FROM developer_applications WHERE id=?').run(fake(index))}})());
  ok(await install(owner,helper,lab,['viewChannel']),201,'room again below the cap');
  console.log('events are stored per readable channel, deleted messages are blanked, and apps per community are capped.');
 }

 // ---- in 100 or more communities an unverified bot loses intent data in the REST API too, not only in gateway events.
 {
  const big=await makeBot(owner,'Big bot',{messageContent:true,membersIntent:true,presenceIntent:true});ok(await install(owner,big,community,['viewChannel','readHistory']),201,'install big bot');
  const posted=ok(await call(owner,`/api/channels/${community.text.id}/messages`,'POST',{content:'intent probe text'}),201,'owner message').id;
  const history=async()=>ok(await bot(big.token,`/channels/${community.text.id}/messages?limit=5`),200,'history').messages.find(item=>item.id===posted).content,single=async()=>ok(await bot(big.token,`/channels/${community.text.id}/messages/${posted}`),200,'message').content;
  const members=()=>bot(big.token,`/communities/${community.id}/members?limit=1`),presences=()=>bot(big.token,`/communities/${community.id}/presences?limit=1`);
  assert.equal(await history(),'intent probe text');assert.equal(await single(),'intent probe text');ok(await members(),200,'members below the threshold');ok(await presences(),200,'presences below the threshold');
  // 99 more installations (rows only; the communities do not need to exist for the count).
  const fakes=db=>{db.pragma('foreign_keys = OFF');return db};
  sql(db=>fakes(db).transaction(()=>{for(let index=0;index<99;index++)db.prepare("INSERT INTO bot_installations(application_id,community_id,role_id,permissions_json,installed_by) VALUES(?,?,NULL,'[]',?)").run(big.app.id,900000+index,owner.id)})());
  assert.equal(await history(),'','history content is withheld');assert.equal(await single(),'','single message content is withheld');
  for(const result of [await members(),await presences()]){ok(result,403,'intent data without verification');assert.equal(result.body.code,'VERIFICATION_REQUIRED')}
  ok(await bot(big.token,`/communities/${community.id}/members/${owner.id}`),200,'single member lookups need no intent');
  // Verification lifts it again.
  sql(db=>db.prepare('UPDATE users SET bot_verified=1 WHERE id=?').run(big.userId));
  assert.equal(await history(),'intent probe text');assert.equal(await single(),'intent probe text');ok(await members(),200,'members when verified');ok(await presences(),200,'presences when verified');
  sql(db=>fakes(db).transaction(()=>{db.prepare('DELETE FROM bot_installations WHERE application_id=? AND community_id>=900000').run(big.app.id);db.prepare('DELETE FROM bot_events WHERE application_id=? AND community_id>=900000').run(big.app.id)})());
  console.log('the verification gate for privileged intents covers the REST API.');
 }

 // ---- the install preview says what the bot will hold besides the ticked permissions.
 {
  const lab=await makeCommunity(owner,'Install lab'),shown=await makeBot(owner,'Preview bot');
  const preview=async()=>ok(await call(owner,'/api/bot-install/'+shown.app.id),200,'preview').communities.find(item=>item.id===lab.id);
  const before=await preview();assert.equal(before.permissions,null);assert.equal(before.effectivePermissions,null);
  for(const key of ['viewChannel','sendMessages','readHistory'])assert.ok(before.inheritedPermissions.includes(key),'@everyone gives '+key);assert.ok(!before.inheritedPermissions.includes('kickMembers'));
  const installed=ok(await install(owner,shown,lab,['kickMembers']),201,'install');assert.deepEqual(installed.permissions,['kickMembers']);
  assert.ok(installed.effectivePermissions.includes('kickMembers')&&installed.effectivePermissions.includes('sendMessages'),'the response lists ticked and inherited permissions');
  const after=await preview();assert.deepEqual(after.permissions,['kickMembers']);assert.deepEqual([...after.effectivePermissions].sort(),[...new Set([...after.inheritedPermissions,'kickMembers'])].sort());
  assert.deepEqual([...after.effectivePermissions].sort(),[...ok(await bot(shown.token,`/communities/${lab.id}/members/@me`),200,'own member').permissions].sort(),'it matches what the bot itself is told');
  console.log('the install preview returns inheritedPermissions and effectivePermissions.');
 }

 // ---- replaced bot and application images are deleted from disk.
 {
  const folder=path.join(fixture,'data','community-uploads'),exists=async url=>fs.access(path.join(folder,path.basename(new URL(url,origin).pathname))).then(()=>true,()=>false),gone=async url=>{for(let attempt=0;attempt<20&&await exists(url);attempt++)await pause(50);return !await exists(url)};
  const picture=async colour=>'data:image/png;base64,'+(await sharp({create:{width:24,height:24,channels:3,background:colour}}).png().toBuffer()).toString('base64'),profile=`/communities/${community.id}/members/@me`;
  // The bot's community profile, set with its token.
  const first=ok(await bot(helper.token,profile,'PATCH',{avatar:await picture('#aa3311'),banner:await picture('#1133aa')}),200,'first images');assert.ok(await exists(first.avatarUrl)&&await exists(first.bannerUrl));
  const second=ok(await bot(helper.token,profile,'PATCH',{avatar:await picture('#33aa11')}),200,'replace the avatar');assert.notEqual(second.avatarUrl,first.avatarUrl);
  assert.ok(await gone(first.avatarUrl),'the replaced avatar file is deleted');assert.ok(await exists(second.avatarUrl)&&await exists(first.bannerUrl),'the files in use stay');
  ok(await bot(helper.token,profile,'PATCH',{avatar:null,banner:null}),200,'reset images');assert.ok(await gone(second.avatarUrl)&&await gone(first.bannerUrl),'reset images are deleted');
  // A request that fails after writing one image leaves nothing behind.
  const before=(await fs.readdir(folder)).length;ok(await bot(helper.token,profile,'PATCH',{avatar:await picture('#555555'),banner:'data:image/png;base64,AAAA'}),400,'second image invalid');await pause(300);assert.equal((await fs.readdir(folder)).length,before,'no orphaned file');
  // The bot and application images set in the developer portal.
  const upload=async(url,field,colour)=>{const form=new FormData();form.append(field,new Blob([await sharp({create:{width:24,height:24,channels:3,background:colour}}).png().toBuffer()],{type:'image/png'}),field+'.png');return parse(await fetch(origin+url,{method:'POST',headers:{Cookie:dev.cookie,Origin:origin},body:form}))};
  const base='/api/developer/applications/'+helper.app.id;
  const iconOne=ok(await upload(base+'/bot/icon','icon','#aa0000'),200,'bot icon').bot.iconUrl,iconTwo=ok(await upload(base+'/bot/icon','icon','#00aa00'),200,'bot icon again').bot.iconUrl;
  assert.ok(await gone(iconOne),'the replaced bot icon is deleted');assert.ok(await exists(iconTwo));
  const bannerOne=ok(await upload(base+'/bot/banner','banner','#0000aa'),200,'bot banner').bot.bannerUrl;ok(await call(dev,base+'/bot/banner','DELETE'),204,'remove bot banner');assert.ok(await gone(bannerOne),'the removed bot banner is deleted');
  ok(await call(dev,base+'/bot/icon','DELETE'),204,'remove bot icon');assert.ok(await gone(iconTwo));
  const appOne=ok(await upload(base+'/icon','icon','#aaaa00'),200,'application icon').application.iconUrl,appTwo=ok(await upload(base+'/icon','icon','#00aaaa'),200,'application icon again').application.iconUrl;
  assert.ok(await gone(appOne),'the replaced application icon is deleted');assert.ok(await exists(appTwo),'the current application icon stays');
  console.log('replaced bot and application images are removed from disk.');
 }

 // ---- OAuth2 hardening, and command permissions that are not known permission names.
 {
  const client=ok(await call(owner,'/api/developer/applications','POST',{name:'OAuth probe'}),201,'oauth application').application,settings=`/api/developer/applications/${client.id}/oauth2`,callback='http://127.0.0.1:9/callback',site='http://127.0.0.1:9';
  ok(await call(owner,settings),200,'oauth settings');ok(await call(owner,settings,'PUT',{public:false,redirects:[callback]}),200,'redirects');const clientSecret=ok(await call(owner,settings+'/secret','POST',{}),200,'client secret').secret;
  // Cross-origin reads are allowed for the token and bearer endpoints only.
  const allowOrigin=async(url,method='OPTIONS',extra={})=>(await fetch(origin+url,{method,headers:{Origin:site,...extra}})).headers.get('access-control-allow-origin');
  await pause(100);assert.equal(await allowOrigin('/api/oauth2/token'),site);assert.equal(await allowOrigin('/api/oauth2/token/revoke'),site);assert.equal(await allowOrigin('/api/oauth2/users/@me','GET'),site);assert.equal(await allowOrigin('/api/oauth2/users/@me/communities','GET'),site);
  assert.equal(await allowOrigin('/api/oauth2/authorize'),null);assert.equal(await allowOrigin('/api/oauth2/grants'),null);assert.equal(await allowOrigin('/api/oauth2/grants','GET',{Cookie:owner.cookie}),null);
  const authorise=async()=>{const verifier=crypto.randomBytes(32).toString('base64url'),query=new URLSearchParams({client_id:client.id,response_type:'code',redirect_uri:callback,scope:'identify',state:'s',code_challenge:crypto.createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'S256'});return {verifier,ticket:ok(await call(owner,'/api/oauth2/authorize?'+query),200,'consent').ticket}};
  const approve=async ticket=>new URL(ok(await call(owner,'/api/oauth2/authorize','POST',{ticket,approve:true}),200,'approve').redirect).searchParams.get('code');
  const exchange=(code,verifier,secretValue=clientSecret)=>call(null,'/api/oauth2/token','POST',{grant_type:'authorization_code',client_id:client.id,client_secret:secretValue,redirect_uri:callback,code,code_verifier:verifier});
  const me=access=>call(null,'/api/oauth2/users/@me','GET',undefined,{Authorization:'Bearer '+access});
  // The client secret is still checked (now in constant time).
  const one=await authorise(),code=await approve(one.ticket);
  ok(await exchange(code,one.verifier,'mclient_'+'x'.repeat(43)),401,'wrong client secret');ok(await exchange(code,one.verifier,''),401,'empty client secret');
  const tokens=ok(await exchange(code,one.verifier),200,'code exchange');ok(await me(tokens.access_token),200,'bearer works');
  // Using the code again is refused and revokes everything that came from it.
  assert.equal(ok(await exchange(code,one.verifier),400,'replayed code').error,'invalid_grant');
  ok(await me(tokens.access_token),401,'the access token from a replayed code is revoked');
  ok(await call(null,'/api/oauth2/token','POST',{grant_type:'refresh_token',client_id:client.id,client_secret:clientSecret,refresh_token:tokens.refresh_token}),400,'its refresh token is revoked too');
  // Revoking the grant also withdraws an open consent ticket and a code that has not been exchanged.
  const open=await authorise(),unused=await authorise(),unusedCode=await approve(unused.ticket);
  ok(await call(owner,'/api/oauth2/grants/'+client.id,'DELETE'),204,'revoke grant');
  ok(await call(owner,'/api/oauth2/authorize','POST',{ticket:open.ticket,approve:true}),400,'the open consent is gone');
  ok(await exchange(unusedCode,unused.verifier),400,'the unexchanged code is gone');
  // A fresh authorization still works afterwards.
  const again=await authorise();ok(await me(ok(await exchange(await approve(again.ticket),again.verifier),200,'new exchange').access_token),200,'new token works');

  // Command permissions: unknown names are refused on registration, and a stored one closes the command.
  ok(await bot(helper.token,'/applications/@me/commands','PUT',{commands:[{name:'guarded',description:'Needs a permission',permission:'constructor'}]}),400,'unknown permission name');
  ok(await bot(helper.token,'/applications/@me/commands','PUT',{commands:[{name:'guarded',description:'Needs a permission',permission:'viewChannel'}]}),200,'known permission name');
  const listed=async()=>ok(await call(dev,`/api/channels/${community.text.id}/application-commands`),200,'commands').commands.some(item=>item.name==='guarded'&&item.applicationId===helper.app.id);
  assert.equal(await listed(),true);
  for(const name of ['constructor','toString','__proto__','notAPermission']){sql(db=>db.prepare("UPDATE bot_commands SET permission=? WHERE application_id=? AND name='guarded'").run(name,helper.app.id));assert.equal(await listed(),false,name+' hides the command');const refused=await call(owner,`/api/channels/${community.text.id}/interactions`,'POST',{applicationId:helper.app.id,name:'guarded',arguments:''});ok(refused,403,'command with stored permission '+name);assert.equal(refused.body.code,'MISSING_PERMISSIONS')}
  console.log('replayed codes revoke their tokens, grants revoke open consents, CORS is limited to token and bearer routes; unknown command permissions are closed.');
 }

 // ---- Image messages: a bot uploads a picture under the same rules as its text messages.
 {
  const dev=await register('imgdev'),community=await makeCommunity(dev,'Image community'),artist=await makeBot(dev,'Image bot'),plain=await makeBot(dev,'No files bot');
  ok(await install(dev,artist,community,['viewChannel','readHistory','sendMessages','attachFiles']),2,'install image bot');
  const channel=community.text.id,route=`/channels/${channel}/messages/image`,folder=path.join(fixture,'data','community-uploads');
  const files=async()=>(await fs.readdir(folder,{recursive:true,withFileTypes:true})).filter(entry=>entry.isFile()).length;
  const settled=async(count,what)=>{for(let n=0;n<40&&await files()!==count;n++)await pause(50);assert.equal(await files(),count,what)};
  const draw=(colour,format='png')=>sharp({create:{width:64,height:32,channels:3,background:colour}})[format]().toBuffer();
  const post=async(token,fields={},data,type='image/png',headers={})=>{const form=new FormData();for(const [key,value] of Object.entries(fields))form.append(key,value);for(const part of data===undefined?[]:Array.isArray(data)?data:[data])form.append('image',new Blob([part],{type}),'card.png');return parse(await fetch(origin+'/api/v1'+route,{method:'POST',headers:{...(token?{Authorization:'Bot '+token}:{}),...headers},body:form}))};
  const red=await draw('#aa3311'),blue=await draw('#1133aa');

  const sent=ok(await post(artist.token,{},red),201,'a picture on its own');
  assert.equal(sent.content,'');assert.equal(sent.author.id,artist.userId);assert.match(sent.attachments[0].url,/^https?:\/\/.+\/community-uploads\//);
  const shown=await fetch(origin+new URL(sent.attachments[0].url).pathname);assert.equal(shown.status,200);assert.match(shown.headers.get('content-type'),/^image\//);await shown.arrayBuffer();
  const seen=ok(await call(dev,`/api/channels/${channel}/messages`),200,'people see it').messages.find(item=>item.id===sent.id);
  assert.ok(seen.imageUrl.startsWith('/community-uploads/'));assert.deepEqual(JSON.parse(seen.attachmentsJson),[seen.imageUrl]);assert.ok(Date.parse(seen.imageExpiresAt)>Date.now(),'the picture has an expiry date');
  const full=ok(await post(artist.token,{content:'Welcome!',replyToId:String(sent.id),embeds:JSON.stringify([{title:'Rules'}]),components:JSON.stringify([{type:1,components:[{type:2,style:1,label:'Hi',custom_id:'hi'}]}]),allowed_mentions:'{"parse":[]}'},blue),201,'a picture with everything');
  assert.equal(full.replyToId,sent.id);assert.equal(full.embeds[0].title,'Rules');assert.equal(full.components.length,1);
  ok(await bot(artist.token,`/channels/${channel}/messages/${full.id}`,'PATCH',{content:'',embeds:[],components:[]}),200,'an image message may lose its text');

  // The same key sends once and keeps one file; another picture under that key is a conflict.
  const key={'Idempotency-Key':'image-1'},first=ok(await post(artist.token,{content:'Once'},red,'image/png',key),201,'first send'),kept=await files();
  assert.equal(ok(await post(artist.token,{content:'Once'},red,'image/png',key),200,'repeat').id,first.id);await settled(kept,'the repeated upload is removed');
  ok(await post(artist.token,{content:'Once'},blue,'image/png',key),409,'same key, other picture');await settled(kept,'the refused upload is removed');

  // The JavaScript client.
  const {MootedBot}=await import('../public/developers/mooted-bot.mjs'),client=new MootedBot({token:artist.token,baseUrl:origin});
  for(const format of ['png','jpeg','webp','gif']){const message=await client.sendImage(channel,await draw('#22aa55',format),{content:'From the client: '+format});assert.equal(message.attachments.length,1);assert.equal(message.content,'From the client: '+format)}

  // Refused uploads leave nothing behind.
  const before=await files();
  ok(await post(null,{},red),401,'no token');
  ok(await post(plain.token,{},red),403,'a bot that is not installed');
  ok(await post(artist.token,{content:'No picture'}),400,'no image');
  ok(await bot(artist.token,route,'POST',{content:'JSON'}),400,'a JSON body');
  ok(await post(artist.token,{},[red,blue]),400,'two images');
  ok(await post(artist.token,{},Buffer.from('not a picture')),400,'not a picture');
  ok(await post(artist.token,{},Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>')),400,'an SVG called a PNG');
  ok(await post(artist.token,{},Buffer.from('%PDF-1.4'),'application/pdf'),400,'a PDF');
  ok(await post(artist.token,{},Buffer.concat([red,Buffer.alloc(5*1024*1024)])),413,'over the size limit');
  ok(await post(artist.token,{embeds:'{'},red),400,'embeds that are not JSON');
  ok(await post(artist.token,{content:'x'.repeat(4001)},red),400,'text that is too long');
  ok(await post(artist.token,{replyToId:'999999'},red),400,'unknown reply target');
  await settled(before,'refused uploads are removed');

  // People's uploads share that code: one refused halfway must not stop the server.
  const forum=ok(await call(dev,`/api/communities/${community.id}/channels`,'POST',{name:'pictures',kind:'forum'}),2,'forum'),forumId=forum.id??forum.channel?.id;
  const person=async(url,parts)=>{const form=new FormData();form.append('title','Pictures');for(const [data,type] of parts)form.append('image',new Blob([data],{type}),'file');return parse(await fetch(origin+url,{method:'POST',headers:{Cookie:dev.cookie,Origin:origin},body:form}))};
  ok(await person(`/api/channels/${channel}/messages/image`,[[red,'image/png'],['x','application/x-msdownload']]),400,'a refused second attachment');
  ok(await person(`/api/channels/${channel}/messages/image`,Array(11).fill([red,'image/png'])),400,'too many attachments');
  ok(await person(`/api/channels/${forumId}/forum-posts/image`,[[red,'image/png'],[blue,'image/png']]),400,'two pictures in a forum post');
  ok(await call(dev,'/api/me'),200,'the server is still running');await settled(before,'refused attachments are removed');

  // Attach files is needed, and slowmode applies.
  const set=(name,value)=>sql(db=>{const row=db.prepare('SELECT r.id,r.permissions_json AS held FROM bot_installations i JOIN community_roles r ON r.id=i.role_id WHERE i.application_id=?').get(artist.app.id);db.prepare('UPDATE community_roles SET permissions_json=? WHERE id=?').run(JSON.stringify({...JSON.parse(row.held),[name]:value}),row.id);db.prepare('UPDATE community_roles SET permissions_json=json_set(permissions_json,?,json(?)) WHERE id=?').run('$.'+name,String(value),community.everyone.id)});
  set('attachFiles',false);ok(await post(artist.token,{},red),403,'without Attach files');ok(await bot(artist.token,`/channels/${channel}/messages`,'POST',{content:'Text still works'}),201,'text without Attach files');set('attachFiles',true);
  sql(db=>db.prepare('UPDATE community_channels SET slowmode=600 WHERE id=?').run(channel));const slow=await post(artist.token,{},red);ok(slow,429,'slowmode');assert.ok(Number(slow.headers.get('retry-after'))>0);sql(db=>db.prepare('UPDATE community_channels SET slowmode=0 WHERE id=?').run(channel));
  await settled(before,'uploads refused by permissions or slowmode are removed');

  // Deleting the message removes its picture; a flood of pictures is slowed down.
  ok(await bot(artist.token,`/channels/${channel}/messages/${first.id}`,'DELETE'),204,'delete');
  let limited;for(let n=0;n<31&&limited?.status!==429;n++)limited=await post(artist.token);ok(limited,429,'the image budget');assert.ok(Number(limited.headers.get('retry-after'))>0);
  console.log('Bot image messages: uploads, permissions, limits, retries and clean-up work.');
 }

 await replayCheck;
 console.log('re-reading delivered events is budgeted; continuing from the cursor always works.');
 console.log('Audit regression tests for the bot API passed.');
}finally{await cleanup()}
