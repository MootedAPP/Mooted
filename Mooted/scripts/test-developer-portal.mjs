import {colourPresets} from '../src/colour-themes.js';
import Database from 'better-sqlite3';
import {MootedBot} from '../public/developers/mooted-bot.mjs';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {spawn} from 'node:child_process';import sharp from 'sharp';
// Staff are named in the environment only, so accounts this test makes staff get an ID from this range.
process.env.MOOTED_PURPLE=Array.from({length:99},(_,index)=>String(900000000001+index)).join();
const root=process.cwd(),fixtureRoot=path.join(root,'developer-test-fixtures');await fs.mkdir(fixtureRoot,{recursive:true});
const fixture=await fs.mkdtemp(path.join(fixtureRoot,'mooted-developer-')),port=Number(process.env.DEVELOPER_TEST_PORT||4191),origin=`http://127.0.0.1:${port}`;let server;
async function cleanup(){if(server&&server.exitCode===null){const exited=new Promise(resolve=>server.once('exit',resolve));server.kill();await exited}const resolved=path.resolve(fixture);if(path.dirname(resolved)!==path.resolve(fixtureRoot)||!path.basename(resolved).startsWith('mooted-developer-'))throw Error('Unexpected test directory');await fs.rm(resolved,{recursive:true,force:true})}
try{
 for(const file of ['index.html','server.js','package.json']){await fs.copyFile(path.join(root,file),path.join(fixture,file))}
 for(const directory of ['src','scripts','content','status'])await fs.cp(path.join(root,directory),path.join(fixture,directory),{recursive:true}).catch(error=>{if(error.code!=='ENOENT')throw error})
 // Dependencies resolve from the project parent; the database and uploads stay isolated.
 if(process.env.KEEP_DEVELOPER_PREVIEW)await fs.cp(path.join(root,'dist'),path.join(fixture,'dist'),{recursive:true});
 server=spawn(process.execPath,['server.js'],{cwd:fixture,env:{...process.env,PORT:String(port),NODE_ENV:process.env.KEEP_DEVELOPER_PREVIEW?'production':'test'},windowsHide:true,stdio:['ignore','pipe','pipe']});
 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Developer test server startup timed out')),20000);server.once('exit',code=>{clearTimeout(timer);reject(Error('Developer test server exited: '+code))});server.stdout.on('data',data=>{if(String(data).includes('server listening')){clearTimeout(timer);resolve()}});server.stderr.on('data',data=>process.stderr.write(data))});
 if(process.env.KEEP_DEVELOPER_PREVIEW){const page=await fetch(origin+'/login');assert.equal(page.status,200);assert.match(page.headers.get('content-type'),/text\/html/)}
 const call=async(url,options={})=>{const response=await fetch(origin+url,options);if(response.status!==204&&!response.headers.get('content-type')?.includes('application/json'))throw Error(url+' returned '+response.status+': '+(await response.text()).slice(0,800));return response},body=values=>({headers:{'Content-Type':'application/json'},body:JSON.stringify(values)});
 const discovery=await call('/api/v1');assert.equal(discovery.status,200);assert.equal((await discovery.json()).openapi,'https://mooted.app/docs/openapi.json');assert.equal((await call('/api/v1/users/@me')).status,401);
 // Registration needs an emailed code; create verified accounts directly, then sign in normally.
 async function account(email,username){const db=new Database(path.join(fixture,'data','mooted.db'));const columns=new Set(db.prepare('PRAGMA table_info(users)').all().map(column=>column.name));const row={email,username,display_name:username==='portalowner'?'Morgan':'Second developer',password_hash:(await import('bcryptjs')).default.hashSync('developer-test-123',10),birthday:'2000-01-01'};if(columns.has('public_id'))row.public_id=String(100000000000+crypto.randomInt(1,899999999999));if(columns.has('email_verified_at'))row.email_verified_at=new Date().toISOString();db.prepare(`INSERT INTO users(${Object.keys(row).join(',')}) VALUES(${Object.keys(row).map(()=>'?').join(',')})`).run(...Object.values(row));db.close();const response=await call('/api/login',{method:'POST',...body({email,password:'developer-test-123'})});assert.equal(response.status,200,await response.clone().text());return response.headers.get('set-cookie').split(';')[0]}
 const owner=await account('developer@example.test','portalowner'),other=await account('other@example.test','otherdeveloper');
 const authCall=(url,cookie,method='GET',values)=>call(url,{method,headers:{Cookie:cookie,...(values?{'Content-Type':'application/json'}:{})},...(values?{body:JSON.stringify(values)}:{})});
 assert.equal((await authCall('/api/me',owner,'PATCH',{profileTheme:{enabled:true,primary:'#159cf5',secondary:'#075268'}})).status,200);
 assert.deepEqual((await (await authCall('/api/me',owner)).json()).user.settings.profileTheme,{enabled:true,primary:'#159cf5',secondary:'#075268'});
 assert.equal((await authCall('/api/me',owner,'PATCH',{profileTheme:'invalid'})).status,400);
 assert.equal((await authCall('/api/settings',owner,'PATCH',{profileTheme:'invalid'})).status,400);
 const {WebSocket}=await import('ws');const profileSocket=new WebSocket(origin.replace('http:','ws:')+'/ws',{headers:{Cookie:owner}});
 await new Promise((resolve,reject)=>{profileSocket.once('open',resolve);profileSocket.once('error',reject)});
 const profileUpdate=new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error('Profile websocket update missing')),3000);profileSocket.on('message',raw=>{const event=JSON.parse(String(raw));if(event.type==='profile-updated'&&event.user?.settings?.profileTheme?.primary==='#224466'){clearTimeout(timeout);resolve(event)}})});
 await authCall('/api/me',owner,'PATCH',{profileTheme:{enabled:true,primary:'#224466',secondary:'#336699'}});
 const liveProfile=await profileUpdate;assert.ok(liveProfile.userId);assert.equal(liveProfile.user.email,undefined);assert.equal(liveProfile.user.settings.profileTheme.secondary,'#336699');profileSocket.close();console.log('Saved profile theme websocket delivery and public payload checks pass.');
 const themeFixture={id:'custom-test',name:'Test aurora',colours:['#29734f','#6644ad','#b16b29'],angle:135,intensity:65};
 assert.equal((await call('/api/settings',{method:'PATCH',...body({colourTheme:themeFixture})})).status,401);
 assert.equal((await authCall('/api/settings',owner,'PATCH',{colourTheme:themeFixture,customColourThemes:[themeFixture]})).status,403);
 for(const preset of [colourPresets[0],colourPresets[6]]){const result=await authCall('/api/settings',owner,'PATCH',{colourTheme:preset});assert.equal(result.status,200);assert.equal((await result.json()).user.theme,preset.appearance)}
 const themeDb=new Database(path.join(fixture,'data','mooted.db')),themeOwner=(await (await authCall('/api/me',owner)).json()).user.id;
 themeDb.prepare("INSERT INTO user_subscriptions(user_id,status) VALUES(?,'active') ON CONFLICT(user_id) DO UPDATE SET status='active'").run(themeOwner);
 assert.equal((await authCall('/api/settings',owner,'PATCH',{colourTheme:themeFixture,customColourThemes:[themeFixture]})).status,200);
 const themeSaved=await (await authCall('/api/me',owner)).json();assert.deepEqual(themeSaved.user.settings.colourTheme,themeFixture);assert.deepEqual(themeSaved.user.settings.customColourThemes,[themeFixture]);
 for(const invalid of [{...themeFixture,colours:['url(evil)','#ffffff']},{...themeFixture,intensity:101},{...themeFixture,angle:-1},{...themeFixture,name:''}])assert.equal((await authCall('/api/settings',owner,'PATCH',{colourTheme:invalid})).status,400);
 assert.equal((await authCall('/api/settings',owner,'PATCH',{customColourThemes:Array(21).fill(themeFixture)})).status,400);
 assert.equal((await authCall('/api/settings',owner,'PATCH',{colourTheme:null,customColourThemes:[]})).status,200);
 themeDb.prepare('DELETE FROM user_subscriptions WHERE user_id=?').run(themeOwner);themeDb.close();
 console.log('Colour-theme Plus checks, automatic light/dark mode, persistence and validation pass.');
 assert.equal((await call('/api/developer/applications')).status,401);
 let response=await authCall('/api/developer/applications',owner,'POST',{name:'Orbit'});assert.equal(response.status,201);const app=(await response.json()).application;assert.match(app.id,/^[a-f0-9]{24}$/);assert.deepEqual(app.bot,{online:false,verified:false,servers:0},'a new application comes with its bot');
 const madeBot=(await (await authCall('/api/developer/applications/'+app.id+'/bot',owner)).json()).bot;assert.match(madeBot.username,/^Orbit#[0-9]{4}$/);assert.equal(madeBot.hasToken,false);assert.equal(madeBot.public,false);
 for(const method of ['GET','PATCH','DELETE'])assert.equal((await authCall('/api/developer/applications/'+app.id,other,method,method==='PATCH'?{name:'Stolen'}:undefined)).status,404);
 response=await authCall('/api/developer/applications/'+app.id,owner,'PATCH',{name:'Orbit',description:'Tools for communities, built on Mooted.',tags:['community','utilities']});assert.equal(response.status,200);assert.deepEqual((await response.json()).application.tags,['community','utilities']);
 assert.equal((await authCall('/api/developer/applications/'+app.id,owner,'PATCH',{description:'x'.repeat(401)})).status,400);
 assert.equal((await authCall('/api/developer/applications/'+app.id,owner,'PATCH',{tags:['1','2','3','4','5','6']})).status,400);
 const upload=new FormData();upload.append('icon',new Blob([await sharp({create:{width:64,height:64,channels:4,background:'#6d5dfc'}}).png().toBuffer()],{type:'image/png'}),'icon.png');response=await call('/api/developer/applications/'+app.id+'/icon',{method:'POST',headers:{Cookie:owner},body:upload});assert.equal(response.status,200);assert.match((await response.json()).application.iconUrl,/^\/community-uploads\//);
 assert.equal((await (await authCall('/api/developer/applications',other)).json()).applications.length,0);
 response=await authCall('/api/developer/applications',owner,'POST',{name:'Temporary app'});const temporary=(await response.json()).application;assert.equal((await authCall('/api/developer/applications/'+temporary.id,owner,'DELETE')).status,204);assert.equal((await authCall('/api/developer/applications/'+temporary.id,owner)).status,404);assert.equal((await (await authCall('/api/developer/applications',owner)).json()).applications.length,1);

 response=await authCall('/api/developer/applications/'+app.id+'/bot',owner,'POST',{});assert.equal(response.status,200,await response.clone().text());
 const bot=(await response.json()).bot;assert.equal(bot.userId,madeBot.userId,'asking again keeps the same bot');assert.equal(bot.bio,'Tools for communities, built on Mooted.','the bio follows the description');
 // A bio the owner wrote is kept when the application is edited.
 const bioOf=async()=>(await (await authCall('/api/developer/applications/'+app.id+'/bot',owner)).json()).bot.bio;
 assert.equal((await authCall('/api/developer/applications/'+app.id+'/bot',owner,'PATCH',{bio:'My own bio'})).status,200);
 assert.equal((await authCall('/api/developer/applications/'+app.id,owner,'PATCH',{description:'Changed for a moment.'})).status,200);assert.equal(await bioOf(),'My own bio');
 assert.equal((await authCall('/api/developer/applications/'+app.id,owner,'PATCH',{description:'Tools for communities, built on Mooted.'})).status,200);
 assert.equal((await authCall('/api/developer/applications/'+app.id+'/bot',owner,'PATCH',{bio:'Tools for communities, built on Mooted.'})).status,200);assert.ok(bot.userId);assert.match(bot.username,/^Orbit#[0-9]{4}$/);
 assert.equal((await authCall('/api/friends/request',owner,'POST',{username:bot.username})).status,400);
 const verificationUrl='/api/developer/applications/'+app.id+'/verification';
 assert.equal((await authCall(verificationUrl,other)).status,404);
 assert.equal((await authCall('/api/staff/bot-verifications',owner)).status,403);
 assert.equal((await authCall(verificationUrl,owner,'POST',{description:'Too short'})).status,400);
 const requirementDb=new Database(path.join(fixture,'data','mooted.db'));const requirementOwner=requirementDb.prepare('SELECT id FROM users WHERE username=?').get('portalowner').id,requirementOther=requirementDb.prepare('SELECT id FROM users WHERE username=?').get('otherdeveloper').id;
 const reqServer1=(await (await authCall('/api/communities',owner,'POST',{name:'Verification own server'})).json()).community.id,reqServer2=(await (await authCall('/api/communities',other,'POST',{name:'Verification external server'})).json()).community.id;
 requirementDb.prepare("UPDATE users SET avatar_url='/test-bot.png',settings_json=? WHERE id=?").run(JSON.stringify({aboutMe:'A useful match helper bot.'}),bot.userId);requirementDb.prepare('UPDATE developer_applications SET tags_json=? WHERE id=?').run(JSON.stringify(['games','matches']),app.id);
 for(const id of [reqServer1,reqServer2])requirementDb.prepare("INSERT INTO community_members(community_id,user_id,role) VALUES(?,?,'member')").run(id,bot.userId);
 requirementDb.close();
 const applied=await authCall(verificationUrl,owner,'POST',{answers:{purpose:'This bot helps community members organise games and manage match notifications.',features:'Organise matches and send opt-in notifications for scheduled games.',data:'Stores user IDs and reminders until the reminder is delivered.',safety:'Access is checked per community and input is validated before storage.',support:'Contact the support team using our community help channel.'},website:'https://example.com'});assert.equal(applied.status,201);const verification=(await applied.json()).application;
 assert.equal((await authCall(verificationUrl,owner,'POST',{answers:JSON.parse(verification.answers_json)})).status,409);
 const staff=await account('staff-review@example.test','morgan');{const db=new Database(path.join(fixture,'data','mooted.db'));db.prepare("UPDATE users SET public_id=CAST(900000000000+id AS TEXT) WHERE username='morgan'").run();db.close()}
 assert.equal((await authCall('/api/staff/bot-tags?bot='+app.id,owner)).status,403);
 assert.equal((await authCall('/api/staff/bot-tags',other,'PUT',{bot:app.id,tags:['bad']})).status,403);
 assert.equal((await authCall('/api/staff/bot-tags',staff,'PUT',{bot:app.id,tags:['x'.repeat(33)]})).status,400);
 const savedTags=await authCall('/api/staff/bot-tags',staff,'PUT',{bot:app.id,tags:['moderation','games','games']});assert.equal(savedTags.status,200);assert.deepEqual((await savedTags.json()).tags,['moderation','games']);
 const tagDb=new Database(path.join(fixture,'data','mooted.db'));assert.deepEqual(JSON.parse(tagDb.prepare('SELECT tags_json FROM developer_applications WHERE id=?').get(app.id).tags_json),['moderation','games']);assert.deepEqual(JSON.parse(tagDb.prepare('SELECT discovery_json FROM developer_bots WHERE application_id=?').get(app.id).discovery_json).tags,['moderation','games']);
 tagDb.close();
 assert.equal((await authCall('/api/staff/bot-verifications/'+verification.id,staff,'PATCH',{status:'approved',note:'Reviewed and accepted.'})).status,200);
 const byApp=await (await authCall('/api/staff/bot-verifications?q='+app.id,staff)).json();assert.equal(byApp.total,1);assert.equal(byApp.applications[0].application_id,app.id);
 const byOwner=await (await authCall('/api/staff/bot-verifications?q=portalowner&status=approved',staff)).json();assert.equal(byOwner.total,1);
 const noResults=await (await authCall('/api/staff/bot-verifications?q=not-a-real-owner',staff)).json();assert.equal(noResults.total,0);
 assert.equal((await authCall('/api/staff/bot-verifications?status=invalid',staff)).status,400);
 const badgeTarget=(await (await authCall('/api/me',other)).json()).user.id;
 assert.equal((await authCall('/api/staff/users/'+badgeTarget+'/badges',other,'PATCH',{badges:['bug-hunter-green']})).status,403);
 assert.equal((await authCall('/api/staff/users/'+badgeTarget+'/badges',staff,'PATCH',{badges:['staff','bug-hunter-green']})).status,403,'Only administrators grant staff');
 for(const badge of ['bug-hunter-gold','partner','stonks','early-supporter','donator','made-up-badge'])assert.equal((await authCall('/api/staff/users/'+badgeTarget+'/badges',staff,'PATCH',{badges:[badge]})).status,400,badge+' was removed');
 const grantBadge=await authCall('/api/staff/users/'+badgeTarget+'/badges',staff,'PATCH',{badges:['bug-hunter-green']});assert.equal(grantBadge.status,200);assert.ok((await grantBadge.json()).badges.includes('bug-hunter-green'));
 assert.ok((await (await authCall('/api/me',other)).json()).user.badges.includes('bug-hunter-green'));
 await authCall('/api/staff/users/'+badgeTarget+'/badges',staff,'PATCH',{badges:[]});assert.ok(!(await (await authCall('/api/me',other)).json()).user.badges.includes('bug-hunter-green'));
 const badgesOf=async who=>(await (await authCall('/api/me',who)).json()).user.badges,setBadges=(id,badges)=>authCall('/api/staff/users/'+id+'/badges',staff,'PATCH',{badges});
 await setBadges(badgeTarget,['bot-developer']);assert.ok((await badgesOf(other)).includes('bot-developer'),'Staff can give the bot developer badge');await setBadges(badgeTarget,[]);assert.ok(!(await badgesOf(other)).includes('bot-developer'));
 assert.ok((await badgesOf(owner)).includes('bot-developer'),'Owning a verified bot gives the badge');
 const ownerId=(await (await authCall('/api/me',owner)).json()).user.id;await setBadges(ownerId,[]);assert.ok(!(await badgesOf(owner)).includes('bot-developer'),'Staff can take it away');await setBadges(ownerId,['bot-developer']);assert.ok((await badgesOf(owner)).includes('bot-developer'));
 const discoveryDb=new Database(path.join(fixture,'data','mooted.db'));discoveryDb.prepare('UPDATE developer_bots SET public=1,discovery_enabled=1 WHERE application_id=?').run(app.id);discoveryDb.close();
 const discovered=await (await call('/api/bot-discovery')).json();assert.ok(discovered.bots.some(b=>b.id===app.id));
 const discoveryReset=new Database(path.join(fixture,'data','mooted.db'));discoveryReset.prepare('UPDATE developer_bots SET public=0 WHERE application_id=?').run(app.id);discoveryReset.close();
 const verificationDb=new Database(path.join(fixture,'data','mooted.db'));assert.equal(verificationDb.prepare('SELECT bot_verified FROM users WHERE id=?').get(bot.userId).bot_verified,1);verificationDb.close();
 assert.equal((await authCall('/api/staff/bot-verifications/'+verification.id,staff,'PATCH',{status:'approved'})).status,409);
 assert.equal((await authCall('/api/staff/bot-verifications/'+verification.id,staff,'PATCH',{status:'revoked'})).status,200);
 assert.equal((await authCall('/api/staff/bot-verifications/grant',staff,'POST',{applicationId:app.id})).status,200);
 assert.equal((await authCall('/api/staff/bot-verifications/'+verification.id,staff,'PATCH',{status:'revoked'})).status,200);
 const requirementCleanup=new Database(path.join(fixture,'data','mooted.db'));requirementCleanup.pragma('foreign_keys = ON');requirementCleanup.prepare('DELETE FROM communities WHERE id IN (?,?)').run(reqServer1,reqServer2);requirementCleanup.close();
 console.log('Bot verification ownership, staff authorization, approval and revocation pass.');

 assert.equal((await authCall('/api/friends/request',owner,'POST',{username:'otherdeveloper'})).status,201);
 response=await authCall('/api/developer/applications/'+app.id+'/bot/token',owner,'POST',{});assert.equal(response.status,200);const token=(await response.json()).token;
 const botCall=(url,method='GET',values,extra={})=>call('/api/v1'+url,{method,headers:{Authorization:'Bot '+token,...(values?{'Content-Type':'application/json'}:{}),...extra},...(values?{body:JSON.stringify(values)}:{})});
 const baseLimit=await botCall('/users/@me');assert.equal(baseLimit.status,200);assert.equal(baseLimit.headers.get('X-RateLimit-Limit'),'120');
 const limitDb=new Database(path.join(fixture,'data','mooted.db'));limitDb.prepare('UPDATE users SET bot_verified=1 WHERE id=?').run(bot.userId);assert.equal((await botCall('/users/@me')).headers.get('X-RateLimit-Limit'),'1200');limitDb.prepare('UPDATE developer_bots SET rate_limit_per_minute=5000 WHERE user_id=?').run(bot.userId);assert.equal((await botCall('/users/@me')).headers.get('X-RateLimit-Limit'),'5000','staff budget override');limitDb.prepare('UPDATE developer_bots SET rate_limit_per_minute=NULL WHERE user_id=?').run(bot.userId);limitDb.prepare('UPDATE users SET bot_verified=0 WHERE id=?').run(bot.userId);limitDb.close();
 const publicInfo=await (await authCall('/api/developer/applications/'+app.id+'/bot',owner)).json();assert.ok(!JSON.stringify(publicInfo).includes(token));
 response=await authCall('/api/communities',owner,'POST',{name:'Bot testing'});assert.equal(response.status,201);const community=(await response.json()).community;
 const detail=await (await authCall('/api/communities/'+community.id,owner)).json(),channel=detail.channels.find(item=>item.kind==='text');assert.ok(channel);
 assert.equal((await authCall('/api/bot-install/'+app.id,other)).status,404);
 assert.equal((await authCall('/api/bot-install/'+app.id,owner,'POST',{communityId:community.id,permissions:['unsupportedPermission']})).status,400);

 const managementOwnerId=(await (await authCall('/api/me',owner)).json()).user.id;
 // Expanded bot permissions: exercise real token authentication, installation caps and hierarchy.
 assert.equal((await authCall('/api/bot-install/'+app.id,owner,'POST',{communityId:community.id,permissions:['administrator']})).status,201);
 let managed=await botCall('/communities/'+community.id+'/categories','POST',{name:'API category'});assert.equal(managed.status,201,await managed.clone().text());const apiCategory=await managed.json();
 managed=await botCall('/communities/'+community.id+'/channels','POST',{name:'api-channel',kind:'text',categoryId:apiCategory.id});assert.equal(managed.status,201,await managed.clone().text());const apiChannel=await managed.json();
 assert.equal((await botCall('/channels/'+apiChannel.id,'PATCH',{name:'api-renamed',slowmode:5})).status,200);
 assert.equal((await botCall('/channels/'+apiChannel.id,'PATCH',{slowmode:-1})).status,400);
 assert.equal((await botCall('/communities/'+community.id+'/categories/'+apiCategory.id,'PATCH',{name:'Renamed category'})).status,204);
 assert.equal((await botCall('/communities/'+community.id+'/categories')).status,200);
 managed=await botCall('/communities/'+community.id+'/roles','POST',{name:'API role',color:'#123456',permissions:{viewChannel:true}});assert.equal(managed.status,201,await managed.clone().text());const apiRole=await managed.json();
 assert.equal((await botCall('/communities/'+community.id+'/roles/'+apiRole.id,'PATCH',{name:'API role updated'})).status,200);
 assert.equal((await botCall('/communities/'+community.id+'/roles')).status,200);
 assert.equal((await botCall('/communities/'+community.id+'/members/'+managementOwnerId+'/roles/'+apiRole.id,'PUT',{})).status,403);
 assert.equal((await botCall('/communities/'+community.id+'/members/'+managementOwnerId,'DELETE',{})).status,403);
 assert.equal((await botCall('/communities/'+community.id+'/bans/'+managementOwnerId,'PUT',{})).status,403);
 assert.equal((await botCall('/communities/'+community.id+'/invites','POST',{channelId:apiChannel.id,expiresIn:3600,maxUses:5})).status,201);
 assert.equal((await botCall('/communities/'+community.id+'/invites','POST',{channelId:apiChannel.id,expiresIn:-1})).status,400);
 assert.equal((await botCall('/communities/'+community.id+'/audit-log')).status,200);
 assert.equal((await botCall('/communities/'+community.id,'PATCH',{name:'Bot testing'})).status,200);
 const apiMessageResponse=await botCall('/channels/'+apiChannel.id+'/messages','POST',{content:'Pin check'});assert.equal(apiMessageResponse.status,201);const apiMessage=await apiMessageResponse.json();
 assert.equal((await botCall('/channels/'+apiChannel.id+'/pins/'+apiMessage.id,'PUT',{})).status,204);
 assert.equal((await botCall('/channels/'+apiChannel.id+'/pins/'+apiMessage.id,'DELETE')).status,204);
 const managementDb=new Database(path.join(fixture,'data','mooted.db')),managedInstall=managementDb.prepare('SELECT role_id FROM bot_installations WHERE application_id=? AND community_id=?').get(app.id,community.id);
 const managementOtherId=(await (await authCall('/api/me',other)).json()).user.id;
 managementDb.prepare("INSERT OR IGNORE INTO community_members(community_id,user_id,role) VALUES(?,?,'member')").run(community.id,managementOtherId);
 assert.equal((await botCall('/communities/'+community.id+'/members/'+managementOtherId+'/roles/'+apiRole.id,'PUT',{})).status,204);
 assert.equal((await botCall('/communities/'+community.id+'/members/'+managementOtherId+'/roles/'+apiRole.id,'DELETE')).status,204);
 assert.equal((await botCall('/communities/'+community.id+'/members/'+managementOtherId,'DELETE',{reason:'API kick test'})).status,204);
 assert.equal(managementDb.prepare('SELECT 1 FROM community_members WHERE community_id=? AND user_id=?').get(community.id,managementOtherId),undefined);
 managementDb.prepare("INSERT INTO community_members(community_id,user_id,role) VALUES(?,?,'member')").run(community.id,managementOtherId);
 assert.equal((await botCall('/communities/'+community.id+'/bans/'+managementOtherId,'PUT',{reason:'API ban test'})).status,204);
 assert.ok(managementDb.prepare('SELECT 1 FROM community_bans WHERE community_id=? AND user_id=?').get(community.id,managementOtherId));
 assert.equal((await botCall('/communities/'+community.id+'/bans/'+managementOtherId,'DELETE')).status,204);
 assert.equal((await botCall('/communities/'+community.id+'/roles/'+managedInstall.role_id,'PATCH',{name:'Cannot change managed role'})).status,403);
 managementDb.prepare("UPDATE community_roles SET permissions_json='{}' WHERE id=?").run(managedInstall.role_id);
 assert.equal((await botCall('/communities/'+community.id+'/channels','POST',{name:'denied-after-role-revocation'})).status,403);
 managementDb.prepare('UPDATE community_roles SET permissions_json=? WHERE id=?').run(JSON.stringify({administrator:true}),managedInstall.role_id);managementDb.close();
 assert.equal((await botCall('/communities/'+community.id+'/roles/'+apiRole.id,'DELETE')).status,204);
 assert.equal((await botCall('/channels/'+apiChannel.id,'DELETE')).status,204);
 assert.equal((await botCall('/communities/'+community.id+'/categories/'+apiCategory.id,'DELETE')).status,204);
 console.log('Expanded bot permissions: administrator, channel/category CRUD, roles, invites, audit logs, pins, ownership and live permission revocation pass.');
 const permissions=['viewChannel','readHistory','sendMessages','addReactions'];
 response=await authCall('/api/bot-install/'+app.id,owner,'POST',{communityId:community.id,permissions});assert.equal(response.status,201,await response.clone().text());
 assert.equal((await botCall('/communities/'+community.id+'/channels','POST',{name:'denied-without-grant'})).status,403);
 const embedFixture={title:'Match ready',description:'Join the next match.',color:5793266,fields:[{name:'Players',value:'4 / 4',inline:true}],image:{url:'https://example.com/match.png'}};
 const embedSent=await botCall('/channels/'+channel.id+'/messages','POST',{embeds:[embedFixture]});assert.equal(embedSent.status,201);const embedMessage=await embedSent.json();assert.deepEqual(embedMessage.embeds,[embedFixture]);
 const uiEmbeds=await (await authCall('/api/channels/'+channel.id+'/messages',owner)).json();assert.deepEqual(uiEmbeds.messages.find(m=>m.id===embedMessage.id).embeds,[embedFixture]);
 assert.equal((await botCall('/channels/'+channel.id+'/messages','POST',{embeds:[{title:'Bad',url:'javascript:alert(1)'}]})).status,400);
 assert.equal((await botCall('/channels/'+channel.id+'/messages','POST',{embeds:Array(11).fill(embedFixture)})).status,400);
 const embedEdit=await botCall('/channels/'+channel.id+'/messages/'+embedMessage.id,'PATCH',{embeds:[{title:'Updated'}]});assert.equal(embedEdit.status,200);assert.equal((await embedEdit.json()).embeds[0].title,'Updated');
 await botCall('/channels/'+channel.id+'/messages/'+embedMessage.id,'DELETE');
 console.log('Bot embeds: create, edit, chat delivery and validation pass.');
 const botDm=await authCall('/api/dms',owner,'POST',{userId:bot.userId});assert.ok([200,201].includes(botDm.status));
 const botDmList=await (await authCall('/api/dms',owner)).json();assert.equal(botDmList.conversations.flatMap(c=>c.members).find(m=>m.id===bot.userId).bot,true);


 assert.equal((await botCall('/communities/'+community.id+'/members')).status,403);
 assert.equal((await botCall('/communities/'+community.id+'/presences')).status,403);
 await authCall('/api/developer/applications/'+app.id+'/bot',owner,'PATCH',{membersIntent:true,presenceIntent:true});
 const intentCursor=(await (await botCall('/gateway')).json()).cursor;
 response=await authCall('/api/communities/join',other,'POST',{invite:community.inviteCode});assert.equal(response.status,200,await response.clone().text());
 const joinFeed=await (await botCall('/gateway/events?after='+intentCursor)).json();assert.ok(joinFeed.events.some(event=>event.type==='MEMBER_ADD'));
 response=await botCall('/communities/'+community.id+'/members');assert.equal(response.status,200);assert.equal((await response.json()).members.length,3);
 await botCall('/presence','PATCH',{status:'invisible',activity:'Must stay private'});
 const hiddenFeed=await (await botCall('/gateway/events?after='+joinFeed.cursor)).json();const hiddenEvent=hiddenFeed.events.find(event=>event.type==='PRESENCE_UPDATE');assert.ok(hiddenEvent);assert.equal(hiddenEvent.data.status,'offline');assert.equal(hiddenEvent.data.activity,'');
 const snapshot=await (await botCall('/communities/'+community.id+'/presences')).json();assert.equal(snapshot.presences.find(item=>item.userId===bot.userId).activity,'');
 await authCall('/api/communities/'+community.id+'/leave',other,'POST',{});
 const leaveFeed=await (await botCall('/gateway/events?after='+hiddenFeed.cursor)).json();assert.ok(leaveFeed.events.some(event=>event.type==='MEMBER_REMOVE'));
 await authCall('/api/developer/applications/'+app.id+'/bot',owner,'PATCH',{membersIntent:false,presenceIntent:false});
 assert.equal((await botCall('/communities/'+community.id+'/members')).status,403);
 await botCall('/presence','PATCH',{status:'online',activity:''});
 console.log('Member and presence intent opt-in, join/leave events, member pagination access and invisible-user privacy pass.');
 assert.equal((await botCall('/channels/'+channel.id+'/messages','POST',{content:'Hello from the API'},{'Idempotency-Key':'same-message'})).status,201);
 response=await botCall('/channels/'+channel.id+'/messages','POST',{content:'Hello from the API'},{'Idempotency-Key':'same-message'});assert.equal(response.status,200);const message=await response.json();assert.equal(message.author.bot,1);
 assert.equal((await botCall('/channels/'+channel.id+'/messages/'+message.id,'PATCH',{content:'Edited by bot'})).status,200);
 assert.equal((await botCall('/channels/'+channel.id+'/messages/'+message.id+'/reactions/'+encodeURIComponent('👍'),'PUT')).status,204);
 assert.equal((await botCall('/channels/'+channel.id+'/typing','POST')).status,204);
 // Message content is off by default for new bots; the developer opts in from the portal.
 assert.equal((await authCall('/api/developer/applications/'+app.id+'/bot',owner,'PATCH',{messageContent:true})).status,200);
 const sdk=new MootedBot({baseUrl:origin,token});let replyError;
 sdk.command('ping','Test the connection',async interaction=>{await interaction.reply('Slash Pong!')});
 const ready=new Promise(resolve=>sdk.on('ready',resolve));sdk.on('error',error=>{replyError=error});sdk.on('messageCreate',async incoming=>{if(incoming.content==='!ping')await sdk.send(incoming.channelId,'Pong!',{replyToId:incoming.id})});const running=sdk.start().catch(error=>{replyError=error});await ready;
 response=await authCall('/api/channels/'+channel.id+'/messages',owner,'POST',{content:'!ping'});assert.equal(response.status,201);
 let pong=false;const deadline=Date.now()+7000;while(Date.now()<deadline){const history=await (await botCall('/channels/'+channel.id+'/messages')).json();if(history.messages?.some(item=>item.content==='Pong!')){pong=true;break}await new Promise(resolve=>setTimeout(resolve,200))}assert.ok(pong,replyError?.message||'Bot did not reply to a live user message');
 const registered=await (await authCall('/api/channels/'+channel.id+'/application-commands',owner)).json();assert.equal(registered.commands[0].name,'ping');
 response=await authCall('/api/channels/'+channel.id+'/interactions',owner,'POST',{applicationId:app.id,name:'ping',arguments:'test arguments'});assert.equal(response.status,201,await response.clone().text());const interaction=await response.json();
 let slashReply=false;const slashDeadline=Date.now()+7000;while(Date.now()<slashDeadline){const history=await (await botCall('/channels/'+channel.id+'/messages')).json();if(history.messages?.some(item=>item.content==='Slash Pong!')){slashReply=true;break}await new Promise(resolve=>setTimeout(resolve,200))}sdk.stop();await running;assert.ok(slashReply,replyError?.message||'Slash command did not receive a bot response');
 response=await botCall('/interactions/'+interaction.id+'/response','POST',{content:'Cannot duplicate'});assert.equal(response.status,200);assert.equal((await response.json()).alreadyResponded,true);
 assert.equal((await botCall('/applications/@me/commands','PUT',{commands:[{name:'Bad command',description:'No'}]})).status,400);
 assert.equal((await botCall('/presence','PATCH',{status:'idle',activity:'Helping the community'})).status,204);

 const humanHistory=await (await authCall('/api/channels/'+channel.id+'/messages',owner)).json();assert.ok(humanHistory.messages.some(item=>item.bot&&item.content==='Pong!'));
 assert.equal((await authCall('/api/bot-install/'+app.id,owner,'POST',{communityId:community.id,permissions:['viewChannel','readHistory']})).status,201);
 // Installing again re-seeds the bot's installation role; the install picker shows what that role holds now.
 assert.deepEqual((await (await authCall('/api/bot-install/'+app.id,owner)).json()).communities.find(item=>item.id===community.id).permissions,['viewChannel','readHistory']);
 // The ticked permissions never cap the bot: like any member it can still send because @everyone allows it.
 {const allowed=await botCall('/channels/'+channel.id+'/messages','POST',{content:'Allowed by the everyone role'});assert.equal(allowed.status,201,await allowed.clone().text())}
 await authCall('/api/developer/applications/'+app.id+'/bot',owner,'PATCH',{messageContent:false});{const blind=await botCall('/channels/'+channel.id+'/messages');assert.equal(blind.status,200);const listed=(await blind.json()).messages;assert.ok(listed.filter(item=>!item.author.bot).every(item=>item.content===''),'content of other people needs the Message Content intent');assert.ok(listed.some(item=>item.author.bot&&item.content),'a bot always reads its own messages')}
 await authCall('/api/developer/applications/'+app.id+'/bot',owner,'PATCH',{messageContent:true});
 const rotated=await authCall('/api/developer/applications/'+app.id+'/bot/token',owner,'POST',{});assert.equal(rotated.status,200);assert.equal((await botCall('/users/@me')).status,401);
 const newToken=(await rotated.json()).token;assert.equal((await call('/api/v1/users/@me',{headers:{Authorization:'Bot '+newToken}})).status,200);
 await authCall('/api/developer/applications/'+app.id+'/bot/token',owner,'DELETE');assert.equal((await call('/api/v1/users/@me',{headers:{Authorization:'Bot '+newToken}})).status,401);
 await authCall('/api/bot-install/'+app.id,owner,'POST',{communityId:community.id,permissions});

 // OAuth authorization-code + PKCE, exact redirects, scoped resources and refresh replay protection.
 const oauthBase='/api/developer/applications/'+app.id+'/oauth2',callback='http://127.0.0.1:9999/callback';
 assert.equal((await authCall(oauthBase,other)).status,404);
 assert.equal((await authCall(oauthBase,owner)).status,200);
 assert.equal((await authCall(oauthBase,owner,'PUT',{public:true,redirects:['http://example.com/callback']})).status,400);
 assert.equal((await authCall(oauthBase,owner,'PUT',{public:true,redirects:[callback]})).status,200);
 const cors=await fetch(origin+'/api/oauth2/token',{method:'OPTIONS',headers:{Origin:'http://127.0.0.1:9999','Access-Control-Request-Method':'POST'}});assert.equal(cors.headers.get('access-control-allow-origin'),'http://127.0.0.1:9999');
 const verifier=crypto.randomBytes(32).toString('base64url'),challenge=crypto.createHash('sha256').update(verifier).digest('base64url');
 const query=new URLSearchParams({client_id:app.id,response_type:'code',redirect_uri:callback,scope:'identify email communities communities.members.read communities.channels.read relationships.read presence.read',state:'test-state',code_challenge:challenge,code_challenge_method:'S256'});
 assert.equal((await authCall('/api/oauth2/authorize?'+query.toString().replace(encodeURIComponent(callback),encodeURIComponent(callback+'/wrong')),owner)).status,400);
 const consent=await (await authCall('/api/oauth2/authorize?'+query,owner)).json();assert.ok(consent.ticket);
 assert.equal((await authCall('/api/oauth2/authorize',other,'POST',{ticket:consent.ticket,approve:true})).status,400);
 response=await authCall('/api/oauth2/authorize',owner,'POST',{ticket:consent.ticket,approve:true});assert.equal(response.status,200);const target=new URL((await response.json()).redirect);assert.equal(target.searchParams.get('state'),'test-state');
 assert.equal((await authCall('/api/oauth2/authorize',owner,'POST',{ticket:consent.ticket,approve:true})).status,400);
 const exchange={grant_type:'authorization_code',client_id:app.id,redirect_uri:callback,code:target.searchParams.get('code'),code_verifier:verifier};
 assert.equal((await call('/api/oauth2/token',{method:'POST',...body({...exchange,code_verifier:'wrong'})})).status,400);
 response=await call('/api/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(exchange)});assert.equal(response.status,200,await response.clone().text());const tokens=await response.json();
 // Using the code a second time is refused and revokes these tokens; scripts/test-audit-botapi.mjs covers that.
 const bearer=access=>({headers:{Authorization:'Bearer '+access}});
 response=await call('/api/oauth2/users/@me',bearer(tokens.access_token));assert.equal(response.status,200);assert.equal((await response.json()).email,'developer@example.test');
 assert.equal((await call('/api/oauth2/users/@me/communities',bearer(tokens.access_token))).status,200);
 for(const resource of ['/presence','/relationships','/communities/'+community.id+'/member','/communities/'+community.id+'/channels'])assert.equal((await call('/api/oauth2/users/@me'+resource,bearer(tokens.access_token))).status,200);
 assert.equal((await call('/api/oauth2/users/@me/communities/999999/member',bearer(tokens.access_token))).status,404);
 response=await call('/api/oauth2/token',{method:'POST',...body({grant_type:'refresh_token',client_id:app.id,refresh_token:tokens.refresh_token})});assert.equal(response.status,200);const refreshed=await response.json();
 assert.equal((await call('/api/oauth2/users/@me',bearer(tokens.access_token))).status,401);
 assert.equal((await call('/api/oauth2/users/@me',bearer(refreshed.access_token))).status,200);
 assert.equal((await call('/api/oauth2/token',{method:'POST',...body({grant_type:'refresh_token',client_id:app.id,refresh_token:tokens.refresh_token})})).status,400);
 assert.equal((await call('/api/oauth2/users/@me',bearer(refreshed.access_token))).status,401);
 // Confidential clients require their secret, even with a correct verifier.
 response=await authCall(oauthBase+'/secret',owner,'POST',{});const clientSecret=(await response.json()).secret;
 assert.equal((await authCall(oauthBase,owner,'PUT',{public:false,redirects:[callback]})).status,200);
 query.set('scope','identify');
 const nextConsent=await (await authCall('/api/oauth2/authorize?'+query,owner)).json();
 response=await authCall('/api/oauth2/authorize',owner,'POST',{ticket:nextConsent.ticket,approve:true});exchange.code=new URL((await response.json()).redirect).searchParams.get('code');
 assert.equal((await call('/api/oauth2/token',{method:'POST',...body(exchange)})).status,401);
 response=await call('/api/oauth2/token',{method:'POST',...body({...exchange,client_secret:clientSecret})});assert.equal(response.status,200);const confidential=await response.json();
 assert.equal((await (await call('/api/oauth2/users/@me',bearer(confidential.access_token))).json()).email,undefined);
 assert.equal((await call('/api/oauth2/users/@me/communities',bearer(confidential.access_token))).status,403);
 for(const resource of ['/presence','/relationships','/communities/'+community.id+'/member','/communities/'+community.id+'/channels'])assert.equal((await call('/api/oauth2/users/@me'+resource,bearer(confidential.access_token))).status,403);
 assert.equal((await authCall('/api/oauth2/grants',owner)).status,200);
 await authCall('/api/oauth2/grants/'+app.id,owner,'DELETE');assert.equal((await call('/api/oauth2/users/@me',bearer(confidential.access_token))).status,401);

 // The downloadable OAuth example completes the same flow without exposing tokens.
 const examplePort=port+1,exampleOrigin='http://127.0.0.1:'+examplePort;
 await authCall(oauthBase,owner,'PUT',{public:false,redirects:[callback,exampleOrigin+'/callback']});
 const example=spawn(process.execPath,[path.join(root,'public/developers/example-oauth.mjs')],{env:{...process.env,MOOTED_URL:origin,MOOTED_CLIENT_ID:app.id,MOOTED_CLIENT_SECRET:clientSecret,OAUTH_EXAMPLE_PORT:String(examplePort)},windowsHide:true,stdio:['ignore','pipe','pipe']});
 try{await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('OAuth example startup timed out')),5000);example.once('exit',code=>{clearTimeout(timer);reject(Error('OAuth example exited '+code))});example.stdout.on('data',()=>{clearTimeout(timer);resolve()})});
 const home=await fetch(exampleOrigin),exampleCookie=home.headers.get('set-cookie').split(';')[0],html=await home.text(),authorize=new URL(html.match(/href="([^" ]+)"/)[1].replaceAll('&amp;','&'));
 const sampleConsent=await (await authCall('/api/oauth2/authorize'+authorize.search,owner)).json();response=await authCall('/api/oauth2/authorize',owner,'POST',{ticket:sampleConsent.ticket,approve:true});const callbackUrl=(await response.json()).redirect;
 const completed=await fetch(callbackUrl,{headers:{Cookie:exampleCookie}});assert.equal(completed.status,200);const page=await completed.text();assert.ok(page.includes('Connected as Morgan'));assert.ok(!page.includes('maccess_'));
 }finally{const stopped=new Promise(resolve=>example.once('exit',resolve));if(example.exitCode===null){example.kill();await stopped}}
 // Bot profile overrides persist through application changes; media is usable by user profiles.
 assert.equal((await authCall('/api/developer/applications/'+app.id+'/bot',owner,'PATCH',{name:'Orbit Helper'})).status,200);
 await authCall('/api/developer/applications/'+app.id,owner,'PATCH',{description:'Tools for communities, built on Mooted.'});
 let profile=await (await authCall('/api/developer/applications/'+app.id+'/bot',owner)).json();assert.equal(profile.bot.name,'Orbit Helper');assert.match(profile.bot.username,/^Orbit Helper#[0-9]{4}$/);assert.equal(profile.bot.username.split('#')[1],bot.username.split('#')[1]);
 for(const kind of ['icon','banner']){const media=new FormData();media.append(kind,new Blob([await sharp({create:{width:160,height:64,channels:4,background:'#655df5'}}).png().toBuffer()],{type:'image/png'}),kind+'.png');response=await call('/api/developer/applications/'+app.id+'/bot/'+kind,{method:'POST',headers:{Cookie:owner},body:media});assert.equal(response.status,200,await response.clone().text());assert.match((await response.json()).bot[kind==='icon'?'iconUrl':'bannerUrl'],/^\/community-uploads\//)}
 const withBanner=await (await authCall('/api/communities/'+community.id,owner)).json();assert.ok(withBanner.members.find(member=>member.id===bot.userId).bannerUrl);
 console.log('OAuth checks pass: exact redirects, PKCE, one-use consent/code, client authentication, scope enforcement, token rotation/replay protection and user revocation. Bot profile name, icon and banner pass.');
 console.log('Slash commands, command discovery, interaction dispatch, SDK replies, duplicate response protection and presence pass.');
 console.log('Bot checks pass: bot identity, hashed token flow, install grants, idempotency, message editing/reactions, SDK ping/pong with live user chat, permission revocation, content intents, token reset and revoke.');
 console.log('Developer API checks pass: authentication, owner isolation, creation, editing, validation, icon upload and deletion.');
 const colourRole=detail.roles[0];assert.ok(colourRole);
 assert.equal((await authCall('/api/roles/'+colourRole.id,owner,'PATCH',{color:''})).status,204);
 const noColourDetail=await (await authCall('/api/communities/'+community.id,owner)).json();assert.equal(noColourDetail.roles.find(role=>role.id===colourRole.id).color,'');
 assert.equal((await authCall('/api/roles/'+colourRole.id,owner,'PATCH',{color:'#123456'})).status,204);
 console.log('Role colour can be removed and restored.');
 assert.equal((await call('/api/users/'+bot.userId+'/mutual-communities')).status,401);
 const mutual=await (await authCall('/api/users/'+bot.userId+'/mutual-communities',owner)).json();assert.ok(mutual.communities.some(c=>c.id===community.id));assert.ok(mutual.communities.every(c=>typeof c.name==='string'&&!('inviteCode' in c)));
 const noMutual=await (await authCall('/api/users/'+bot.userId+'/mutual-communities',other)).json();assert.equal(noMutual.communities.length,0);
 console.log('Mutual servers return shared memberships only.');
 assert.equal((await call('/api/channel-mentions/'+channel.id)).status,401);
 const channelMention=await (await authCall('/api/channel-mentions/'+channel.id,owner)).json();assert.equal(channelMention.channel.communityId,community.id);assert.equal(channelMention.channel.id,channel.id);
 assert.equal((await authCall('/api/channel-mentions/'+channel.id,other)).status,404);
 console.log('Cross-server mentions resolve accessible channels and conceal inaccessible channels.');
 const tagUrl='/api/communities/'+community.id+'/server-tag';
 assert.equal((await call(tagUrl)).status,401);
 assert.equal((await authCall(tagUrl,other,'PUT',{name:'TEST',badge:'leaf',color:'#a58bfa'})).status,403);
 assert.equal((await authCall(tagUrl,owner,'PUT',{name:'TOOLONG',badge:'leaf',color:'#a58bfa'})).status,400);
 assert.equal((await authCall(tagUrl,owner,'PUT',{name:'MOOT',badge:'leaf',color:'#a58bfa'})).status,200);
 assert.equal((await authCall('/api/server-tags/selected',owner,'PUT',{communityId:community.id})).status,200);
 assert.equal((await (await authCall('/api/server-tags',owner)).json()).selected.name,'MOOT');
 assert.equal((await call('/api/server-tags/communities/'+community.id)).status,401);
 const tagCard=await (await authCall('/api/server-tags/communities/'+community.id,owner)).json();assert.equal(tagCard.community.id,community.id);assert.equal(tagCard.community.joined,true);assert.ok(tagCard.community.memberCount>=1);assert.equal(typeof tagCard.community.bannerUrl,'string');assert.equal(typeof tagCard.community.verified,'boolean');assert.ok(tagCard.community.createdAt);assert.ok(tagCard.community.onlineCount<=tagCard.community.memberCount);
 const outsiderTagCard=await (await authCall('/api/server-tags/communities/'+community.id,other)).json();assert.equal(outsiderTagCard.community.joined,false);assert.equal(outsiderTagCard.community.inviteCode,undefined);
 assert.equal((await authCall('/api/server-tags/communities/99999999',owner)).status,404);
 assert.equal((await authCall(tagUrl,owner,'PUT',{name:'MOOT',badge:'star',color:'#ffcc00'})).status,200);
 assert.equal((await (await authCall('/api/server-tags',owner)).json()).selected.badge,'star');
 assert.equal((await authCall(tagUrl,owner,'PUT',{name:'NEW',badge:'star',color:'#ffcc00'})).status,200);
 assert.equal((await (await authCall('/api/server-tags',owner)).json()).selected,null);
 assert.equal((await authCall('/api/server-tags/selected',owner,'PUT',{communityId:99999999})).status,403);
 console.log('Server tags pass: permissions, validation, selection, badge updates, rename reset and membership checks.');
 // Calendar dates use explicit UTC bounds so local-day and DST boundaries remain exact.
 const calendarDb=new Database(path.join(fixture,'data','mooted.db'));
 try{
  const insert=calendarDb.prepare('INSERT INTO community_messages(channel_id,user_id,content,created_at) VALUES(?,?,?,?)');
  for(let index=0;index<55;index++)insert.run(channel.id,bot.userId,'Calendar mention <@'+detail.members.find(member=>member.username==='portalowner').id+'> '+index,'2026-10-14 12:00:00');
  insert.run(channel.id,bot.userId,'Outside day <@'+detail.members.find(member=>member.username==='portalowner').id+'>','2026-10-14 23:00:00');
 }finally{calendarDb.close()}
 const calendarQuery=new URLSearchParams({start:'2026-10-13T23:00:00Z',end:'2026-10-14T23:00:00Z',kind:'mentions'});
 assert.equal((await call('/api/calendar/notifications?'+calendarQuery)).status,401);
 assert.equal((await authCall('/api/calendar/notifications?start=invalid',owner)).status,400);
 const calendarPage=await (await authCall('/api/calendar/notifications?'+calendarQuery,owner)).json();assert.equal(calendarPage.notifications.length,50);assert.equal(calendarPage.nextOffset,50);assert.ok(calendarPage.notifications.every(item=>item.content.startsWith('Calendar mention')));
 const calendarMore=await (await authCall('/api/calendar/notifications?'+calendarQuery+'&offset=50',owner)).json();assert.equal(calendarMore.notifications.length,5);assert.equal(calendarMore.nextOffset,null);
 const outsiderCalendar=await (await authCall('/api/calendar/notifications?'+calendarQuery,other)).json();assert.equal(outsiderCalendar.notifications.length,0);
 console.log('Calendar notification day boundaries, pagination, authentication and membership isolation pass.');
 // Staff dashboard: session authority, identity binding, audit coverage and account tools.
 assert.equal((await call('/api/staff/dashboard/1')).status,401);
 const ownerMe=(await (await authCall('/api/me',owner)).json()).user;
 assert.equal((await authCall('/api/staff/dashboard/'+ownerMe.publicId,owner)).status,403);
 const staffCookie=await account('dashboardstaff@example.test','Casey');{const db=new Database(path.join(fixture,'data','mooted.db'));db.prepare("UPDATE users SET public_id=CAST(900000000000+id AS TEXT) WHERE username='Casey'").run();db.close()}const staffMe=(await (await authCall('/api/me',staffCookie)).json()).user;
 assert.equal((await authCall('/api/staff/dashboard/'+staffMe.publicId,staffCookie)).status,200);
 const dashboardMetrics=(await (await authCall('/api/staff/dashboard/'+staffMe.publicId,staffCookie)).json()).counts;
 for(const key of ['users','humanUsers','bots','onlineUsers','onlineBots','newUsersToday','channels','directConversations','messagesToday','activePlus','suspendedUsers','bannedUsers','totalReports'])assert.ok(Number.isInteger(dashboardMetrics[key])&&dashboardMetrics[key]>=0,key);
 assert.equal(dashboardMetrics.users,dashboardMetrics.humanUsers+dashboardMetrics.bots);assert.equal(dashboardMetrics.messages,dashboardMetrics.communityMessages+dashboardMetrics.directMessages);assert.equal(dashboardMetrics.totalReports,dashboardMetrics.openReports+dashboardMetrics.resolvedReports+dashboardMetrics.dismissedReports);

 assert.equal((await authCall('/api/staff/dashboard/'+ownerMe.publicId,staffCookie)).status,404);
 assert.equal((await fetch(origin+'/mootedstaff/dashboard/'+staffMe.publicId)).status,404);
 const staffPage=await fetch(origin+'/mootedstaff/dashboard/'+staffMe.publicId,{headers:{Cookie:staffCookie}});assert.equal(staffPage.status,200);assert.match(staffPage.headers.get('cache-control'),/no-store/);assert.match(staffPage.headers.get('x-robots-tag'),/noindex/);
 assert.equal((await call('/api/staff/users/'+ownerMe.id+'/profile',{method:'PATCH',headers:{Cookie:staffCookie,Origin:'https://untrusted.example','Content-Type':'application/json'},body:JSON.stringify({displayName:'Forged'})})).status,403);
 assert.equal((await fetch(origin+'/mootedstaff/dashboard/'+staffMe.publicId,{headers:{Cookie:owner}})).status,404);
 assert.equal((await fetch(origin+'/mootedstaff/dashboard/'+ownerMe.publicId,{headers:{Cookie:staffCookie}})).status,404);
 // Development HTML must still receive Vite's React preamble after authorization.
 const previousApiOrigin=process.env.MOOTED_API_ORIGIN;process.env.MOOTED_API_ORIGIN=origin;
 const {createServer}=await import('vite');const staffDev=await createServer({root,configFile:path.join(root,'vite.config.js'),server:{host:'127.0.0.1',port:5194,strictPort:true}});
 try{await staffDev.listen();const devOrigin='http://127.0.0.1:5194';assert.equal((await fetch(devOrigin+'/mootedstaff/dashboard/'+staffMe.publicId)).status,404);assert.equal((await fetch(devOrigin+'/mootedstaff/dashboard/'+staffMe.publicId,{headers:{Cookie:owner}})).status,404);const authorizedHtml=await fetch(devOrigin+'/mootedstaff/dashboard/'+staffMe.publicId,{headers:{Cookie:staffCookie}});assert.equal(authorizedHtml.status,200);const html=await authorizedHtml.text();assert.ok(html.includes('/@vite/client'));assert.ok(html.includes('/@react-refresh'));const proxyGift=await fetch(devOrigin+'/api/staff/gifts',{method:'POST',headers:{Cookie:staffCookie,Origin:devOrigin,'Content-Type':'application/json'},body:JSON.stringify({period:'month'})});assert.equal(proxyGift.status,201,await proxyGift.clone().text());const proxyGiftId=(await proxyGift.json()).gift.id;assert.equal((await fetch(devOrigin+'/api/staff/gifts/'+proxyGiftId,{method:'DELETE',headers:{Cookie:staffCookie,Origin:devOrigin}})).status,204);assert.equal((await fetch(devOrigin+'/api/staff/gifts',{method:'POST',headers:{Cookie:staffCookie,Origin:'https://untrusted.example','Content-Type':'application/json'},body:JSON.stringify({period:'month'})})).status,403);assert.match(authorizedHtml.headers.get('cache-control'),/no-store/);assert.equal((await fetch(devOrigin+'/mootedstaff/dashboard/account',{headers:{Cookie:staffCookie},redirect:'manual'})).status,302)}finally{await staffDev.close();if(previousApiOrigin===undefined)delete process.env.MOOTED_API_ORIGIN;else process.env.MOOTED_API_ORIGIN=previousApiOrigin}
 assert.equal((await call('/api/staff/audit')).status,401);assert.equal((await authCall('/api/staff/audit',owner)).status,403);
 assert.equal((await authCall('/api/staff/users/'+ownerMe.id+'/account',staffCookie)).status,200);
 assert.equal((await authCall('/api/staff/users/'+ownerMe.id+'/profile',other,'PATCH',{displayName:'Unauthorized'})).status,403);
 assert.equal((await authCall('/api/staff/users/'+ownerMe.id+'/profile',staffCookie,'PATCH',{displayName:'Dashboard profile',clearStatus:true,reason:'Dashboard test'})).status,204);
 const audit=(await (await authCall('/api/staff/audit',staffCookie)).json()).entries;
 assert.ok(audit.some(e=>e.actor_id===staffMe.id&&e.route==='/api/staff/users/:id/profile'&&e.status===204&&e.details.reason==='Dashboard test'));
 assert.ok(audit.some(e=>e.status===403));assert.ok(!JSON.stringify(audit).includes('developer-test-123'));
 const auditDb=new Database(path.join(fixture,'data','mooted.db'));try{assert.throws(()=>auditDb.prepare('DELETE FROM platform_audit_log').run(),/immutable/);assert.throws(()=>auditDb.prepare('UPDATE platform_audit_log SET status=200').run(),/immutable/)}finally{auditDb.close()}
 const moderationTarget=(await (await authCall('/api/me',other)).json()).user;
 const messageFixtureDb=new Database(path.join(fixture,'data','mooted.db'));let reportMessage;try{reportMessage=Number(messageFixtureDb.prepare('INSERT INTO community_messages(channel_id,user_id,content) VALUES(?,?,?)').run(channel.id,moderationTarget.id,'Reported test message').lastInsertRowid)}finally{messageFixtureDb.close()}
 const reportIds=[];for(const values of [{messageId:reportMessage},{reportedUserId:moderationTarget.id},{communityId:community.id}]){const r=await authCall('/api/reports',owner,'POST',{...values,reason:'Test report'});assert.equal(r.status,201);reportIds.push((await r.json()).id)}
 const reportQueue=(await (await authCall('/api/staff/reports',staffCookie)).json()).reports;assert.deepEqual(reportIds.map(id=>reportQueue.find(r=>r.id===id).reportType),['message','profile','server']);assert.equal(reportQueue.find(r=>r.id===reportIds[1]).targetProfile.id,moderationTarget.id);assert.equal(reportQueue.find(r=>r.id===reportIds[1]).targetProfile.email,undefined);
 assert.equal((await authCall('/api/staff/reports/'+reportIds[0],staffCookie,'PATCH',{status:'invalid'})).status,400);assert.equal((await authCall('/api/staff/reports/999999999',staffCookie,'PATCH',{status:'resolved'})).status,404);
 for(const next of ['dismissed','open','resolved']){assert.equal((await authCall('/api/staff/reports/'+reportIds[0],staffCookie,'PATCH',{status:next})).status,204);assert.equal((await (await authCall('/api/staff/reports',staffCookie)).json()).reports.find(r=>r.id===reportIds[0]).status,next)}
 const dmTestDb=new Database(path.join(fixture,'data','mooted.db'));let moderationDm;try{const id=Number(dmTestDb.prepare('INSERT INTO direct_conversations(owner_id) VALUES(?)').run(ownerMe.id).lastInsertRowid);for(const userId of [ownerMe.id,moderationTarget.id])dmTestDb.prepare('INSERT INTO direct_conversation_members(conversation_id,user_id) VALUES(?,?)').run(id,userId);moderationDm={id}}finally{dmTestDb.close()}
 const dmMessageResponse=await authCall('/api/dms/'+moderationDm.id+'/messages',owner,'POST',{content:'DM report evidence'});assert.equal(dmMessageResponse.status,201);const dmMessageId=(await dmMessageResponse.json()).id;
 const dmReportResponse=await authCall('/api/reports',other,'POST',{directMessageId:dmMessageId,reason:'Spam'});assert.equal(dmReportResponse.status,201);const dmReportId=(await dmReportResponse.json()).id;
 assert.equal((await authCall('/api/reports',staffCookie,'POST',{directMessageId:dmMessageId,reason:'Not a member'})).status,404);
 assert.equal((await authCall('/api/dm-messages/'+dmMessageId,other,'DELETE')).status,404);assert.equal((await authCall('/api/dm-messages/'+dmMessageId,owner,'DELETE')).status,204);
 const dmEvidence=(await (await authCall('/api/staff/reports',staffCookie)).json()).reports.find(r=>r.id===dmReportId);assert.equal(dmEvidence.reportType,'message');assert.equal(dmEvidence.messageContent,'DM report evidence');
 console.log('DM reports require membership, preserve evidence, and message deletion requires ownership.');
 for(const [action,level] of [['restrictMessaging',1],['restrictCommunities',2],['clear',0]]){assert.equal((await authCall('/api/staff/users/'+moderationTarget.id+'/moderation',staffCookie,'POST',{action,reason:'Test account standing'})).status,200);assert.equal((await (await authCall('/api/account/standing',other)).json()).level,level);if(action==='restrictMessaging')assert.equal((await authCall('/api/dms/'+moderationDm.id+'/messages',other,'POST',{content:'Blocked message'})).status,403)}
 assert.equal((await authCall('/api/staff/users/'+moderationTarget.id+'/subscription',staffCookie,'PATCH',{active:true,days:30})).status,200);assert.equal((await (await authCall('/api/me',other)).json()).user.entitlements.active,true);assert.equal((await authCall('/api/staff/users/'+moderationTarget.id+'/subscription',staffCookie,'PATCH',{active:false})).status,200);assert.equal((await (await authCall('/api/me',other)).json()).user.entitlements.active,false);
 assert.equal((await authCall('/api/staff/users/'+staffMe.id+'/moderation',staffCookie,'POST',{action:'ban',reason:'Protected staff'})).status,403);
 const lifecycleCookie=await account('moderation-lifecycle@example.test','moderation_lifecycle'),lifecycleUser=(await (await authCall('/api/me',lifecycleCookie)).json()).user;
 assert.equal((await authCall('/api/staff/users/'+lifecycleUser.id+'/moderation',staffCookie,'POST',{action:'suspend',hours:1,reason:'Suspension test'})).status,200);assert.equal((await authCall('/api/me',lifecycleCookie)).status,401);assert.equal((await authCall('/api/staff/users/'+lifecycleUser.id+'/account',staffCookie)).status,200);
 assert.equal((await authCall('/api/staff/users/'+lifecycleUser.id+'/moderation',staffCookie,'POST',{action:'clear',reason:'Restore test'})).status,200);assert.equal((await (await authCall('/api/staff/users/'+lifecycleUser.id+'/account',staffCookie)).json()).moderation.status,'active');
 assert.equal((await authCall('/api/staff/users/'+lifecycleUser.id+'/moderation',staffCookie,'POST',{action:'ban',reason:'Ban test'})).status,200);assert.equal((await (await authCall('/api/staff/users/'+lifecycleUser.id+'/account',staffCookie)).json()).moderation.status,'banned');
 // Activate previously queued gifts without requiring a paid subscription.
 assert.equal((await call('/api/me/subscription/activate-credit',{method:'POST'})).status,401);
 assert.equal((await authCall('/api/me/subscription/activate-credit',other,'POST',{})).status,409);
 for(let n=0;n<2;n++){const gift=(await (await authCall('/api/staff/gifts',staffCookie,'POST',{period:'month'})).json()).gift;assert.equal((await authCall('/api/gifts/redeem',other,'POST',{code:gift.code})).status,200)}
 await authCall('/api/staff/users/'+moderationTarget.id+'/subscription',staffCookie,'PATCH',{active:false});
 const beforeCredit=(await (await authCall('/api/me/subscription',other)).json());assert.equal(beforeCredit.entitlements.active,false);assert.ok(beforeCredit.credits.length>0);
 const activated=await authCall('/api/me/subscription/activate-credit',other,'POST',{});assert.equal(activated.status,200);assert.equal((await activated.json()).user.entitlements.active,true);
 const activatedUntil=(await (await authCall('/api/me/subscription',other)).json()).subscription.endsAt;assert.equal((await authCall('/api/me/subscription/activate-credit',other,'POST',{})).status,409);assert.equal((await (await authCall('/api/me/subscription',other)).json()).subscription.endsAt,activatedUntil);
 console.log('Unused gift credit activates Plus without payment and cannot be applied twice.');
 const originalExpiry=(await (await authCall('/api/me/subscription',other)).json()).subscription.endsAt;
 assert.equal((await authCall('/api/staff/users/'+moderationTarget.id+'/plus',staffCookie,'POST',{action:'year'})).status,200);let plusState=(await (await authCall('/api/me/subscription',other)).json()).subscription;assert.ok(new Date(plusState.endsAt)>new Date(originalExpiry));
 assert.equal((await authCall('/api/staff/users/'+moderationTarget.id+'/plus',staffCookie,'POST',{action:'month'})).status,200);const extendedExpiry=(await (await authCall('/api/me/subscription',other)).json()).subscription.endsAt;assert.ok(new Date(extendedExpiry)>new Date(plusState.endsAt));
 assert.equal((await authCall('/api/staff/users/'+moderationTarget.id+'/plus',staffCookie,'POST',{action:'cancel'})).status,200);plusState=(await (await authCall('/api/me/subscription',other)).json()).subscription;assert.equal(plusState.cancelAtEnd,1);assert.equal(plusState.endsAt,extendedExpiry);
 assert.equal((await authCall('/api/staff/users/'+moderationTarget.id+'/plus',staffCookie,'POST',{action:'resume'})).status,200);assert.equal((await (await authCall('/api/me/subscription',other)).json()).subscription.cancelAtEnd,0);
 assert.equal((await authCall('/api/staff/users/'+moderationTarget.id+'/gifts',owner,'POST',{period:'year'})).status,403);
 assert.equal((await authCall('/api/staff/users/'+moderationTarget.id+'/gifts',staffCookie,'POST',{period:'year',quantity:21})).status,400);
 assert.equal((await authCall('/api/staff/users/'+moderationTarget.id+'/gifts',staffCookie,'POST',{period:'year',quantity:1})).status,201);
 assert.equal((await authCall('/api/staff/users/'+moderationTarget.id+'/gifts',staffCookie,'POST',{period:'month',quantity:2})).status,201);
 const targetInventory=(await (await authCall('/api/gifts/inventory',other)).json()).gifts;assert.equal(targetInventory.length,3);const yearGift=targetInventory.find(g=>g.period==='year');assert.ok(!(await (await authCall('/api/gifts/inventory',owner)).json()).gifts.some(g=>g.id===yearGift.id));
 assert.equal((await authCall('/api/gifts/inventory/'+yearGift.id,owner,'DELETE')).status,409);assert.equal((await authCall('/api/gifts/inventory/'+yearGift.id,other,'DELETE')).status,204);assert.equal((await authCall('/api/gifts/'+yearGift.code)).status,404);
 const regeneratedGift=(await (await authCall('/api/gifts/inventory/'+yearGift.id+'/regenerate',other,'POST',{})).json()).gift;assert.notEqual(regeneratedGift.code,yearGift.code);
 const giftReceiver=await account('giftreceiver@example.test','giftreceiver');assert.equal((await authCall('/api/gifts/redeem',giftReceiver,'POST',{code:regeneratedGift.code})).status,200);assert.ok(!(await (await authCall('/api/gifts/inventory',other)).json()).gifts.some(g=>g.id===yearGift.id));
 assert.equal((await authCall('/api/staff/users/'+moderationTarget.id+'/plus',staffCookie,'POST',{action:'remove'})).status,200);assert.equal((await (await authCall('/api/me/subscription',other)).json()).entitlements.active,false);
 console.log('Staff month/year extensions, scheduled cancellation/resume, removal, assigned gift inventory, ownership, regeneration and gifting pass.');

 const bannedLogin=await call('/api/login',{method:'POST',...body({email:'moderation-lifecycle@example.test',password:'developer-test-123'})});assert.equal(bannedLogin.status,200);assert.equal((await bannedLogin.clone().json()).user.accountStatus,'banned');const bannedCookie=bannedLogin.headers.get('set-cookie').split(';')[0];assert.equal((await authCall('/api/me',bannedCookie)).status,200);const bannedStanding=(await (await authCall('/api/account/standing',bannedCookie)).json());assert.equal(bannedStanding.status,'banned');assert.equal(bannedStanding.level,4);assert.ok(bannedStanding.violations.some(v=>v.action==='ban'&&!v.clearedAt));assert.ok(bannedStanding.violations.some(v=>v.action==='suspend'&&v.clearedAt));
 for(const path of ['/api/communities','/api/dms','/api/friends','/api/staff/users'])assert.equal((await authCall(path,bannedCookie)).status,403);assert.equal((await authCall('/api/me',bannedCookie,'PATCH',{displayName:'Blocked edit'})).status,403);
 const bannedSocket=new WebSocket(origin.replace('http:','ws:')+'/ws',{headers:{Cookie:bannedCookie}});assert.equal(await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Banned websocket did not close')),3000);bannedSocket.on('close',code=>{clearTimeout(timer);resolve(code)});bannedSocket.on('error',reject)}),1008);assert.equal((await authCall('/api/logout',bannedCookie,'POST',{})).status,204);
 console.log('Banned users can log in and inspect standing/history; platform APIs and live connections stay blocked.');
 console.log('Report categories, dismiss/resolve/reopen, moderation standing, messaging enforcement and Plus actions pass.');
 const resetCookie=await account('passwordreset@example.test','passwordreset'),resetUser=(await (await authCall('/api/me',resetCookie)).json()).user;
 assert.equal((await call('/api/staff/users/'+resetUser.id+'/password',{method:'POST',...body({newPassword:'chosen-test-secret'})})).status,401);
 assert.equal((await authCall('/api/staff/users/'+resetUser.id+'/password',other,'POST',{newPassword:'chosen-test-secret'})).status,403);
 // Staff force a reset instead of choosing a password; choosing one is administrator-only.
 assert.equal((await authCall('/api/staff/users/'+resetUser.id+'/password',staffCookie,'POST',{newPassword:'chosen-test-secret'})).status,403);
 assert.equal((await authCall('/api/staff/users/'+resetUser.id+'/password',staffCookie,'POST',{forceReset:true})).status,200);
 assert.equal((await authCall('/api/me',resetCookie)).status,401);
 assert.equal((await call('/api/login',{method:'POST',...body({email:'passwordreset@example.test',password:'developer-test-123'})})).status,401);
 const resetAudit=(await (await authCall('/api/staff/audit',staffCookie)).json()).entries;assert.ok(resetAudit.some(e=>e.route==='/api/staff/users/:id/password'&&e.status===200));assert.ok(!JSON.stringify(resetAudit).includes('chosen-test-secret'));
 console.log('Staff password resets enforce permissions, replace login credentials, revoke sessions and omit passwords from audit logs.');
 const staffSocket=new WebSocket(origin.replace('http:','ws:')+'/ws',{headers:{Cookie:staffCookie}});await new Promise((resolve,reject)=>{staffSocket.once('open',resolve);staffSocket.once('error',reject)});assert.ok((await (await authCall('/api/staff/dashboard/'+staffMe.publicId,staffCookie)).json()).counts.onlineUsers>=1);const staffSocketClosed=new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Revoked staff session stayed connected')),3000);staffSocket.once('close',code=>{clearTimeout(timer);resolve(code)})});
 assert.equal((await authCall('/api/staff/users/'+staffMe.id+'/sessions',staffCookie,'DELETE')).status,204);
 assert.equal(await staffSocketClosed,1008);
 assert.equal((await authCall('/api/staff/audit',staffCookie)).status,401);
 console.log('Staff dashboard: session checks, nonstaff denial, identity binding, profile management, audit records, immutable logs and session revocation pass.');
 // Multi-account cookies stay HTTP-only; switching requires a saved live session.
 const switchJar=new Map();const mergeCookies=response=>{for(const cookie of response.headers.getSetCookie()){const pair=cookie.split(';')[0],i=pair.indexOf('=');switchJar.set(pair.slice(0,i),pair.slice(i+1))}};const browserCookie=()=>[...switchJar].map(([k,v])=>k+'='+v).join('; ');
 const signIntoBrowser=async email=>{const r=await authCall('/api/login',browserCookie(),'POST',{email,password:'developer-test-123'});assert.equal(r.status,200);mergeCookies(r);assert.ok(r.headers.getSetCookie().filter(c=>c.includes('_accounts=')).every(c=>/HttpOnly/i.test(c)));return (await r.json()).user};
 const savedOwner=await signIntoBrowser('developer@example.test'),savedOther=await signIntoBrowser('other@example.test');let savedAccounts=(await (await authCall('/api/account-switch',browserCookie())).json()).accounts;assert.equal(savedAccounts.length,2);assert.equal(savedAccounts.find(a=>a.active).id,savedOther.id);assert.ok(!JSON.stringify(savedAccounts).includes('token'));
 assert.equal((await authCall('/api/account-switch/switch',browserCookie(),'POST',{userId:staffMe.id})).status,403);
 let switchResponse=await authCall('/api/account-switch/switch',browserCookie(),'POST',{userId:savedOwner.id});assert.equal(switchResponse.status,200);mergeCookies(switchResponse);assert.equal((await (await authCall('/api/me',browserCookie())).json()).user.id,savedOwner.id);
 await signIntoBrowser('developer@example.test');assert.equal((await (await authCall('/api/account-switch',browserCookie())).json()).accounts.length,2);
 await signIntoBrowser('dashboardstaff@example.test');assert.equal((await authCall('/api/staff/audit',browserCookie())).status,200);
 switchResponse=await authCall('/api/account-switch/switch',browserCookie(),'POST',{userId:savedOther.id});mergeCookies(switchResponse);assert.equal((await authCall('/api/staff/audit',browserCookie())).status,403);
 const removed=await authCall('/api/account-switch/remove',browserCookie(),'POST',{userId:savedOther.id});assert.equal(removed.status,200);mergeCookies(removed);assert.ok(!(await (await authCall('/api/account-switch',browserCookie())).json()).accounts.some(a=>a.id===savedOther.id));assert.equal((await authCall('/api/account-switch/switch',browserCookie(),'POST',{userId:savedOther.id})).status,403);
 const logOutBrowser=await authCall('/api/logout',browserCookie(),'POST',{});mergeCookies(logOutBrowser);assert.equal((await authCall('/api/me',browserCookie())).status,401);
 console.log('Multiple accounts: adding, switching, deduplication, permissions, individual removal, logout and HTTP-only cookies pass.');
 const sharedTheme={id:'share-test',name:'Shared sky',colours:['#112244','#aa88ff'],angle:135,intensity:70,appearance:'dark'};
 assert.equal((await call('/api/themes/share',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({theme:sharedTheme})})).status,401);
 assert.equal((await authCall('/api/themes/share',owner,'POST',{theme:{name:'invalid'}})).status,400);
 const sharedResponse=await authCall('/api/themes/share',owner,'POST',{theme:sharedTheme});assert.equal(sharedResponse.status,200);const sharedCode=(await sharedResponse.json()).code;assert.match(sharedCode,/^[a-f0-9]{12}$/);
 assert.deepEqual((await (await call('/api/themes/shared/'+sharedCode)).json()).theme,sharedTheme);
 assert.equal((await (await authCall('/api/themes/share',owner,'POST',{theme:sharedTheme})).json()).code,sharedCode);
 assert.equal((await call('/api/themes/shared/invalid')).status,404);
 console.log('Theme sharing: authenticated creation, validation, short links and public resolution pass.');
 const inboxDb=new Database(path.join(fixture,'data','mooted.db'));let inboxMessage,inboxPlain;try{inboxMessage=Number(inboxDb.prepare('INSERT INTO community_messages(channel_id,user_id,content) VALUES(?,?,?)').run(channel.id,bot.userId,'Inbox test <@'+themeOwner+'>').lastInsertRowid);inboxPlain=Number(inboxDb.prepare('INSERT INTO community_messages(channel_id,user_id,content) VALUES(?,?,?)').run(channel.id,bot.userId,'Inbox ordinary message').lastInsertRowid)}finally{inboxDb.close()}
 assert.ok(!(await (await authCall('/api/inbox',owner)).json()).items.some(m=>m.id===inboxPlain),'ordinary messages stay out by default');assert.equal((await authCall('/api/communities/'+community.id+'/preferences',owner,'PATCH',{preferences:{notificationLevel:'all'}})).status,200);
 assert.equal((await call('/api/inbox')).status,401);const inbox=await (await authCall('/api/inbox',owner)).json();assert.ok(inbox.items.some(m=>m.id===inboxMessage&&m.kind==='mention'));assert.ok(inbox.items.some(m=>m.id===inboxPlain));const mentionsInbox=await (await authCall('/api/inbox?tab=mentions',owner)).json();assert.ok(mentionsInbox.items.some(m=>m.id===inboxMessage));assert.ok(!mentionsInbox.items.some(m=>m.id===inboxPlain&&m.kind==='mention'));const outsiderInbox=await (await authCall('/api/inbox',other)).json();assert.ok(!outsiderInbox.items.some(m=>m.communityId===community.id));
 assert.equal((await authCall('/api/inbox/read',other,'POST',{items:[{kind:'mention',id:inboxMessage}]})).status,204);assert.ok((await (await authCall('/api/inbox',owner)).json()).items.some(m=>m.id===inboxMessage));assert.equal((await authCall('/api/inbox/read',owner,'POST',{items:[{kind:'mention',id:inboxMessage}]})).status,204);assert.ok(!(await (await authCall('/api/inbox',owner)).json()).items.some(m=>m.kind==='mention'&&m.id===inboxMessage));assert.equal((await authCall('/api/inbox/read',owner,'POST',{all:true})).status,204);assert.equal((await (await authCall('/api/inbox',owner)).json()).total,0);console.log('Inbox: unread and mention tabs, membership isolation, individual acknowledgement and mark-all-read pass.');
 if(process.env.KEEP_DEVELOPER_PREVIEW){const previewDb=new Database(path.join(fixture,'data','mooted.db'));previewDb.prepare("INSERT INTO user_subscriptions(user_id,status) VALUES(?,'active') ON CONFLICT(user_id) DO UPDATE SET status='active'").run(themeOwner);previewDb.close();console.log(`Developer preview: ${origin}/developers/applications | developer@example.test / developer-test-123`);process.once('SIGINT',()=>cleanup().then(()=>process.exit()));process.once('SIGTERM',()=>cleanup().then(()=>process.exit()));await new Promise(resolve=>server.once('exit',resolve))}
 {// Webhooks post as their own bot account, neutralise mass mentions, enforce limits and only target text channels.
  const detail=await (await authCall('/api/communities/'+community.id,owner)).json(),text=detail.channels.find(item=>item.kind==='text'),voice=detail.channels.find(item=>item.kind==='voice');
  if(voice)assert.equal((await authCall('/api/communities/'+community.id+'/webhooks',owner,'POST',{name:'Voice hook',channelId:voice.id})).status,400,'Webhooks cannot target voice channels');
  const created=await authCall('/api/communities/'+community.id+'/webhooks',owner,'POST',{name:'Release notes',channelId:text.id});assert.equal(created.status,201);const hook=await created.json();assert.ok(hook.url.endsWith('/api/webhooks/'+hook.token));
  const execute=content=>call('/api/webhooks/'+hook.token,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({content})});
  assert.equal((await call('/api/webhooks/'+'z'.repeat(43),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({content:'hi'})})).status,404);
  const lookup=await call('/api/webhooks/'+hook.token);assert.equal(lookup.status,200,'A webhook token can look up its webhook without a session');assert.deepEqual(Object.keys((await lookup.json()).webhook).sort(),['avatarUrl','channelId','channelName','communityId','id','interactive','name']);
  assert.equal((await call('/api/webhooks/'+'z'.repeat(43))).status,404);
  assert.equal((await execute('')).status,400);assert.equal((await execute('x'.repeat(2001))).status,400);
  assert.equal((await execute('@everyone shipped')).status,204);
  const history=(await (await authCall('/api/channels/'+text.id+'/messages',owner)).json()).messages,posted=history.find(item=>item.content?.includes('shipped'));
  assert.ok(posted,'Webhook message was posted');assert.notEqual(Number(posted.userId),Number(ownerMe.id),'Webhook does not post as the server owner');assert.ok(/(^|\s)@everyone\b/.test(posted.content),'The owner\'s webhook may ping everyone (its creator has Mention Everyone)');
  // Without a creator who holds Mention Everyone (here: the creator is gone), mass mentions stay plain text.
  {const hookDb=new Database(path.join(fixture,'data','mooted.db'));hookDb.prepare('UPDATE community_webhooks SET creator_id=NULL WHERE token=?').run(hook.token);hookDb.close()}
  assert.equal((await execute('@everyone @here unpermitted')).status,204);
  const unpermitted=(await (await authCall('/api/channels/'+text.id+'/messages',owner)).json()).messages.find(item=>item.content?.includes('unpermitted'));
  assert.ok(unpermitted&&!/(^|\s)@(everyone|here)\b/.test(unpermitted.content),'Mass mentions are neutralised');
  let limited=false;for(let i=0;i<31&&!limited;i++)limited=(await execute('burst '+i)).status===429;assert.ok(limited,'Webhook rate limit applies');
  console.log('Webhooks: own bot identity, text channels only, neutralised mass mentions, length and rate limits pass.');}
 {// Gateway long-polls do not use the REST budget but are capped at two open polls per bot.
  const fresh=await authCall('/api/developer/applications/'+app.id+'/bot/token',owner,'POST',{});assert.equal(fresh.status,200);const token=(await fresh.json()).token;
  const controllers=[new AbortController(),new AbortController()],open=controllers.map(controller=>call('/api/v1/gateway/events?after=999999999',{headers:{Authorization:'Bot '+token},signal:controller.signal}).catch(()=>null));
  await new Promise(resolve=>setTimeout(resolve,400));
  const third=await call('/api/v1/gateway/events?after=999999999',{headers:{Authorization:'Bot '+token}});assert.equal(third.status,429,'Third concurrent gateway poll is refused');
  for(const controller of controllers)controller.abort();await Promise.all(open);
  console.log('Gateway: concurrent polls are capped per bot.');}
}finally{await cleanup()}





