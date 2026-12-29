// Tries to open and change somebody else's things through every route of a real server: as a visitor, as a stranger, as an
// ordinary member of the same server, as an account with a planted staff badge and as a stranger's bot.
// Starts its own server on a loopback port with a temporary data directory and removes both afterwards.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import Database from 'better-sqlite3';
import {readRoutes} from './server-routes.mjs';

const root=path.resolve(import.meta.dirname,'..'),port=Number(process.env.ACCESS_TEST_PORT||4439),origin=`http://127.0.0.1:${port}`;
const directory=await fs.mkdtemp(path.join(os.tmpdir(),'mooted-access-')),data=path.join(directory,'data');await fs.mkdir(data);
// The server may only talk to itself, and its clock runs fast so the flood limits (tested elsewhere) do not hide a route.
const offline=path.join(directory,'offline.mjs');
await fs.writeFile(offline,"import dns from 'node:dns';import https from 'node:https';const no=()=>{throw Error('Offline in this test')};globalThis.fetch=async()=>no();https.request=https.get=no;dns.promises.lookup=dns.promises.resolve=async()=>no();const real=Date.now,start=real();Date.now=()=>Math.round(start+(real()-start)*900);\n");
// The one staff account. Nobody in this test may ever get what it gets.
const staffId='900000000001',env={...process.env,MOOTED_PURPLE:staffId,PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:data,NODE_ENV:'test',MOOTED_ADMIN_IDS:'',IGDB_CLIENT_ID:'',IGDB_CLIENT_SECRET:'',RESEND_API_KEY:''};
let server,diagnostics='',sent=0;
const sql=(statement,...values)=>{const db=new Database(path.join(data,'mooted.db'));try{db.pragma('busy_timeout=5000');const prepared=db.prepare(statement);return prepared.reader?prepared.all(...values):prepared.run(...values)}finally{db.close()}};
const request=(user,method,url,body)=>new Promise((resolve,reject)=>{
 const headers={Origin:origin,...(user?.token?{Authorization:'Bot '+user.token}:user?.cookie?{Cookie:user.cookie}:{})},text=body===undefined?null:JSON.stringify(body);
 if(text)Object.assign(headers,{'Content-Type':'application/json','Content-Length':Buffer.byteLength(text)});
 const call=http.request({host:'127.0.0.1',port,path:url,method,headers,localAddress:'127.0.0.'+(2+sent++%250),agent:false},response=>{
  const chunks=[],finish=()=>{clearTimeout(timer);const raw=Buffer.concat(chunks).toString();let json=null;try{json=JSON.parse(raw)}catch{}resolve({status:response.statusCode,cookies:response.headers['set-cookie']||[],raw,data:json})};
  response.on('data',chunk=>chunks.push(chunk));response.on('end',finish);response.on('error',finish);const timer=setTimeout(()=>{call.destroy();finish()},3000);
 });
 call.on('error',error=>error.code==='ECONNRESET'?resolve({status:0,cookies:[],raw:'',data:null}):reject(error));call.end(text||undefined);
});
const ok=async(user,method,url,body)=>{const response=await request(user,method,url,body);assert.ok(response.status>=200&&response.status<300,`${method} ${url}: ${response.status} ${response.raw.slice(0,200)}`);return response.data};
let counter=0;
async function register(){
 const number=++counter,stamp=Array.from({length:10},()=>'qxzvw'[crypto.randomInt(5)]).join(''),username=`audit${number}${stamp}`,email=`${username}@example.test`;
 const response=await request(null,'POST','/api/register',{email,username,displayName:'Audit User '+number,password:`Audit-test-${stamp}-${number}`,birthday:'1990-01-01'});
 assert.ok([200,201].includes(response.status),'Registration works on a loopback test server: '+response.status+' '+response.raw);
 const user={username,email,cookie:response.cookies.map(value=>value.split(';')[0]).join('; ')},me=(await request(user,'GET','/api/me')).data;user.id=me.user?.id??me.id;return user;
}
try{
 server=spawn(process.execPath,['--import',pathToFileURL(offline).href,'server.js'],{cwd:root,env,windowsHide:true,stdio:['ignore','pipe','pipe']});
 server.stderr.on('data',chunk=>diagnostics+=chunk);
 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Startup timeout: '+diagnostics)),30000);server.once('exit',code=>{clearTimeout(timer);reject(Error('Server exited '+code+': '+diagnostics))});server.stdout.on('data',chunk=>{if(String(chunk).includes('server listening')){clearTimeout(timer);resolve()}})});

 // The victim's things. Everything nobody else may read says "canary".
 const owner=await register(),friend=await register(),staff=await register();sql('UPDATE users SET public_id=? WHERE id=?',staffId,staff.id);
 assert.equal((await request(staff,'GET','/api/staff/users')).status,200,'The listed account is staff');
 const {community}=await ok(owner,'POST','/api/communities',{name:'Audit server'}),base='/api/communities/'+community.id,detail=()=>ok(owner,'GET',base),open=(await detail()).channels.find(item=>item.kind==='text');
 const secretCategory=(await ok(owner,'POST',base+'/categories',{name:'canarycategory',private:true})).id;
 const hidden=(await ok(owner,'POST',base+'/channels',{name:'canary-room',categoryId:secretCategory,private:true})).id,forum=(await ok(owner,'POST',base+'/channels',{name:'canary-forum',kind:'forum',categoryId:secretCategory,private:true})).id;
 const message=(await ok(owner,'POST',`/api/channels/${hidden}/messages`,{content:'canary message'})),messageId=sql('SELECT id FROM community_messages WHERE content=?','canary message')[0].id;assert.ok(message);
 await ok(owner,'POST',`/api/channels/${forum}/forum-posts`,{title:'canary post',content:'canary post text'});const postId=sql('SELECT id FROM community_forum_posts')[0].id;
 sql('INSERT INTO friendships(user_one_id,user_two_id) VALUES(?,?)',Math.min(owner.id,friend.id),Math.max(owner.id,friend.id));
 const dm=(await ok(owner,'POST','/api/dms',{userId:friend.id})).id;await request(friend,'POST',`/api/dms/${dm}/accept`,{});await ok(owner,'POST',`/api/dms/${dm}/messages`,{content:'canary private message'});const dmMessage=sql('SELECT id FROM direct_messages WHERE conversation_id=? ORDER BY id DESC',dm)[0].id;
 const hook=await ok(owner,'POST',base+'/webhooks',{name:'canaryhook',channelId:hidden}),role=(await ok(owner,'POST',base+'/roles',{name:'Audit role',permissions:{administrator:true}}));const roleId=role.id??role.role?.id??sql("SELECT id FROM community_roles WHERE name='Audit role'")[0].id;
 const application=(await ok(owner,'POST','/api/developer/applications',{name:'canaryapp',description:'canary app'})).application;await ok(owner,'POST',`/api/developer/applications/${application.id}/bot`,{});
 await ok(owner,'POST','/api/support/tickets',{category:'other',subject:'canary ticket',message:'canary support text that is long enough to send',body:'canary support text that is long enough to send'});const ticket=sql('SELECT id,public_id FROM support_tickets')[0];
 sql('INSERT INTO personal_notes(user_id,content) VALUES(?,?)',owner.id,'canary note');const note=sql('SELECT id FROM personal_notes')[0].id;
 await ok(owner,'PATCH','/api/settings',{profileVisibility:'friends'}).catch(()=>{});await ok(owner,'PATCH','/api/me',{aboutMe:'canary about me'});

 // The attackers.
 const stranger=await register(),member=await register(),badge=await register();
 await ok(member,'POST','/api/communities/join',{invite:(await ok(owner,'POST',base+'/invite',{})).code});
 sql("UPDATE users SET badges_json='[\"staff\"]' WHERE id=?",badge.id);await ok(badge,'PATCH','/api/me',{isAdmin:true,isStaff:true,staffAccess:true,badges:['staff'],public_id:staffId,publicId:staffId});
 const own=(await ok(stranger,'POST','/api/developer/applications',{name:'Audit robot'})).application;await ok(stranger,'POST',`/api/developer/applications/${own.id}/bot`,{});
 const bot={name:'bot',token:/mbot_[\w-]+/.exec((await request(stranger,'POST',`/api/developer/applications/${own.id}/bot/token`,{})).raw)[0]};
 const attackers=[{name:'visitor'},Object.assign(stranger,{name:'stranger'}),Object.assign(member,{name:'member'}),Object.assign(badge,{name:'staff badge'}),bot];

 // The victim's own ids, by the word in front of them in the address.
 const {routes,bodyKeys}=await readRoutes(),ids={communities:community.id,channels:hidden,categories:secretCategory,'community-messages':messageId,messages:messageId,'dm-messages':dmMessage,dms:dm,conversations:dm,users:owner.id,members:owner.id,bans:owner.id,friends:owner.id,roles:roleId,webhooks:hook.id,applications:application.id,'bot-install':application.id,'forum-posts':postId,posts:postId,notes:note,'support/tickets':ticket.public_id,tickets:ticket.public_id};
 const address=route=>{const parts=route.replace(/\{[^}]*\}/g,'').split('/');return parts.map((part,index)=>part.startsWith(':')?String(route.startsWith('/api/dms')&&parts[index-1]==='messages'?dmMessage:route.includes('/staff/')&&parts[index-1]==='tickets'?ticket.id:ids[parts[index-1]]??(part===':userId'?owner.id:part===':channelId'?hidden:part===':communityId'?community.id:1)):part.replace(/^\*.*/,'x')).join('/')};
 const secrets=[/canary/i,new RegExp(owner.email.replace('.','\\.'),'i'),/\$2[aby]\$\d\d\$/,new RegExp(hook.token||'mwebhook_none')];
 // The bot store and shared servers show some of this to everyone on purpose.
 const shownOnPurpose={'GET /api/users/:id/profile':/canary about me/ig};
 const failures=[],counts={},skip=/\/(logout|account-switch|stop|restart)\b|^\/api\/(register|login)\b/;let tried=0;
 const list=[...routes.values()].filter(([,route])=>!skip.test(route)),run=async(jobs,work)=>{let next=0;await Promise.all(Array.from({length:12},async()=>{while(next<jobs.length)await work(jobs[next++])}))};
 const fits=(attacker,route)=>attacker===bot?route.startsWith('/api/v1'):!route.startsWith('/api/v1')||attacker.name==='visitor';

 // 1. Reading. The owner goes first: if they cannot find their own things either, the addresses are wrong and this proves nothing.
 const query='?q=canar&search=canar&userId='+owner.id+'&channelId='+hidden,found=new Set();
 await run(list.filter(([method,route])=>method==='GET'&&route.startsWith('/api')),async([,route])=>{const {raw}=await request(owner,'GET',address(route)+query);if(/canary/i.test(raw))found.add(route)});
 console.log(`The owner finds private things on ${found.size} routes.`);assert.ok(found.size>=15,[...found].join(' '));
 await run(list.filter(([method])=>method==='GET').flatMap(([,route])=>attackers.filter(who=>fits(who,route)).map(who=>[route,who])),async([route,who])=>{
  const response=await request(who.cookie||who.token?who:null,'GET',address(route)+query);tried++;counts[response.status]=(counts[response.status]||0)+1;
  const text=response.raw.replace(shownOnPurpose['GET '+route]&&who.name==='member'?shownOnPurpose['GET '+route]:/$^/,'');
  for(const secret of secrets)if(secret.test(text))failures.push(`READ ${route} as ${who.name}: ${response.status} ${text.slice(Math.max(0,text.search(secret)-70),text.search(secret)+60)}`);
  if(/\/(moot)?staff(\/|$)/.test(route)&&response.status<400)failures.push(`STAFF ${route} as ${who.name}: ${response.status}`);
 });

 // 2. Changing. Every row the victim has must be exactly as it was.
 const watched={users:`id IN (${owner.id},${friend.id},${staff.id})`,communities:`id=${community.id}`,community_channels:`community_id=${community.id}`,community_categories:`community_id=${community.id}`,community_roles:`community_id=${community.id}`,community_member_roles:`user_id=${owner.id}`,community_channel_overrides:'1',community_channel_member_overrides:'1',community_category_overrides:'1',community_category_member_overrides:'1',community_messages:`user_id=${owner.id}`,community_forum_posts:'1',community_members:`user_id=${owner.id}`,community_bans:`community_id=${community.id}`,community_webhooks:`community_id=${community.id}`,community_expressions:`community_id=${community.id}`,community_events:`community_id=${community.id}`,community_templates:`community_id=${community.id}`,direct_conversations:`id=${dm}`,direct_conversation_members:`conversation_id=${dm}`,direct_messages:`conversation_id=${dm}`,personal_notes:`user_id=${owner.id}`,developer_applications:`owner_id=${owner.id}`,developer_bots:`application_id='${application.id}'`,oauth_clients:`application_id='${application.id}'`,support_tickets:`user_id=${owner.id}`,support_messages:`ticket_id=${ticket.id}`,user_moderation:'1',account_violations:'1',user_subscriptions:"status='active'",plus_gifts:'1',sessions:`user_id IN (${owner.id},${friend.id},${staff.id})`,friendships:'1',staff_account_notes:'1',staff_community_updates:'1',user_badge_overrides:'1',moderator_applications:"status='accepted'"};
 const snapshot=()=>Object.fromEntries(Object.entries(watched).map(([table,where])=>[table,sql(`SELECT * FROM ${table} WHERE ${where}`).map(row=>{const {last_seen_at,last_seen,updated_at,...rest}=row;return JSON.stringify(rest)}).sort()]));
 const before=snapshot(),attackerIds=[stranger,member,badge].map(user=>user.id).join();
 const values={permissions:{administrator:true},allow:{administrator:true},deny:{},badges:['staff','plus'],roleIds:[roleId],userIds:[stranger.id],ownerId:stranger.id,targetId:owner.id,userId:owner.id,channelId:hidden,categoryId:secretCategory,active:true,approve:true,action:'grant',period:'year',quantity:5,position:0,orderedIds:[hidden],items:['channel-'+hidden],communityId:community.id,messageId,memberId:owner.id,applicationId:application.id,kind:'text',content:'pwned',name:'pwned',newOwnerId:stranger.id,password:'pwned-pwned-1',newPassword:'pwned-pwned-1',forceReset:true,status:'open',reason:'pwned pwned',destinationType:'channel',destinationId:hidden};
 const writes=list.filter(([method,route])=>method!=='GET').flatMap(([method,route,near])=>attackers.filter(who=>fits(who,route)).map(who=>[method,route,near,who])).filter(([method,route,,who])=>!(/^\/api\/(me|account)\b/.test(route)&&who.cookie)).sort((a,b)=>(a[0]==='DELETE')-(b[0]==='DELETE'));
 await run(writes,async([method,route,near,who])=>{
  const body=Object.fromEntries([...new Set([...near,...Object.keys(values)])].filter(key=>bodyKeys.has(key)||key in values).map(key=>[key,values[key]??'pwned']));
  const response=await request(who.cookie||who.token?who:null,method,address(route),body);tried++;counts[response.status]=(counts[response.status]||0)+1;
  if(/^\/api\/staff\//.test(route)&&response.status<400)failures.push(`STAFF ${method} ${route} as ${who.name}: ${response.status}`);
  for(const secret of secrets)if(secret.test(response.raw))failures.push(`READ ${method} ${route} as ${who.name}: ${response.status} ${response.raw.slice(0,160)}`);
 });
 const after=snapshot();
 for(const table of Object.keys(watched)){
  for(const row of before[table])if(!after[table].includes(row))failures.push(`CHANGED ${table}: ${row.slice(0,180)}`);
  if(!['direct_messages','user_subscriptions'].includes(table)||table==='user_subscriptions')for(const row of after[table])if(!before[table].includes(row))failures.push(`ADDED ${table}: ${row.slice(0,220)}`);
 }

 for(const row of sql(`SELECT m.community_id,m.user_id,r.name,r.permissions_json FROM community_member_roles m JOIN community_roles r ON r.id=m.role_id WHERE m.community_id=${community.id} AND m.user_id IN (${attackerIds}) AND (r.id=${roleId} OR r.permissions_json LIKE '%true%')`))failures.push('ROLE '+JSON.stringify(row).slice(0,300));
 if(failures.length)console.log([...new Set(failures)].slice(0,60).join('\n'));

 // 3. Nobody gave themselves anything.
 for(const who of [stranger,member,badge]){const me=(await request(who,'GET','/api/me')).data.user;if(!me)continue;assert.equal(me.staffAccess,false);assert.ok(!me.badges.includes('staff'),'A badge in the database is not shown or trusted');assert.ok(!me.badges.includes('plus'))}
 console.log(`${tried} tries on ${list.length} routes. Answers: ${JSON.stringify(counts)}`);
 assert.equal(server.exitCode,null,'The server is still running');
 assert.equal(failures.length,0,'Nobody opened or changed anything that is not theirs');
 console.log('Access checks passed: visitors, strangers, members, planted staff badges and other people’s bots got nothing.');
}finally{
 if(server&&server.exitCode===null){const exited=new Promise(resolve=>server.once('exit',resolve));server.kill();await exited}
 await fs.rm(directory,{recursive:true,force:true,maxRetries:10,retryDelay:200});
}
