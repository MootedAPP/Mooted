// Calls every public developer API endpoint listed in scripts/api-reference.mjs with only its documented
// credential (bot token, webhook URL, OAuth2 client credentials or bearer token; never a session cookie) and
// checks the status code and response shape against the documentation. Fails if any endpoint is not exercised.
import Database from 'better-sqlite3';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {spawn} from 'node:child_process';
import {ENDPOINTS} from './api-reference.mjs';

const root=process.cwd(),fixtureRoot=path.join(root,'developer-test-fixtures');await fs.mkdir(fixtureRoot,{recursive:true});
const fixture=await fs.mkdtemp(path.join(fixtureRoot,'mooted-developer-')),port=Number(process.env.BOT_API_TEST_PORT||4193),origin=`http://127.0.0.1:${port}`;let server;
async function cleanup(){if(server&&server.exitCode===null){const exited=new Promise(resolve=>server.once('exit',resolve));server.kill();await exited}const resolved=path.resolve(fixture);if(path.dirname(resolved)!==path.resolve(fixtureRoot)||!path.basename(resolved).startsWith('mooted-developer-'))throw Error('Unexpected test directory');await fs.rm(resolved,{recursive:true,force:true})}

const byId=Object.fromEntries(ENDPOINTS.map(endpoint=>[endpoint.id,endpoint])),covered=new Set();let budget='120';
// Every documented key must be present in the live response. Objects are compared recursively; for arrays the
// first live item is compared with the first documented item (top-level keys only, since event payloads vary).
function shape(documented,actual,where,deep=true){
 if(Array.isArray(documented)){assert.ok(Array.isArray(actual),where+' should be an array');if(documented.length&&actual.length&&documented[0]&&typeof documented[0]==='object')shape(documented[0],actual[0],where+'[0]',false);return}
 if(documented&&typeof documented==='object'){assert.ok(actual&&typeof actual==='object'&&!Array.isArray(actual),where+' should be an object');for(const [key,value] of Object.entries(documented)){assert.ok(Object.hasOwn(actual,key),`${where}.${key} is documented but missing from the response`);if(deep&&value!==null)shape(value,actual[key],where+'.'+key,true)}}
}

try{
 for(const file of ['index.html','server.js','package.json'])await fs.copyFile(path.join(root,file),path.join(fixture,file));
 for(const directory of ['src','scripts','content','status'])await fs.cp(path.join(root,directory),path.join(fixture,directory),{recursive:true}).catch(error=>{if(error.code!=='ENOENT')throw error});
 server=spawn(process.execPath,['server.js'],{cwd:fixture,env:{...process.env,PORT:String(port),NODE_ENV:'test'},windowsHide:true,stdio:['ignore','pipe','pipe']});
 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Test server startup timed out')),20000);server.once('exit',code=>{clearTimeout(timer);reject(Error('Test server exited: '+code))});server.stdout.on('data',data=>{if(String(data).includes('server listening')){clearTimeout(timer);resolve()}});server.stderr.on('data',data=>process.stderr.write(data))});

 // ---- Setup through the normal signed-in UI APIs (the parts a person does in the browser).
 const raw=(url,options={})=>fetch(origin+url,{redirect:'manual',...options});
 async function account(email,username){const db=new Database(path.join(fixture,'data','mooted.db'));const columns=new Set(db.prepare('PRAGMA table_info(users)').all().map(column=>column.name));const row={email,username,display_name:username,password_hash:(await import('bcryptjs')).default.hashSync('coverage-test-123',10),birthday:'2000-01-01'};if(columns.has('public_id'))row.public_id=String(100000000000+crypto.randomInt(1,899999999999));if(columns.has('email_verified_at'))row.email_verified_at=new Date().toISOString();db.prepare(`INSERT INTO users(${Object.keys(row).join(',')}) VALUES(${Object.keys(row).map(()=>'?').join(',')})`).run(...Object.values(row));db.close();const response=await raw('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:'coverage-test-123'})});assert.equal(response.status,200,await response.clone().text());return response.headers.get('set-cookie').split(';')[0]}
 const session=async(cookie,url,method='GET',values)=>{const response=await raw(url,{method,headers:{Cookie:cookie,...(values?{'Content-Type':'application/json'}:{})},...(values?{body:JSON.stringify(values)}:{})});const text=await response.text();if(!response.ok)throw Error(`${method} ${url} -> ${response.status}: ${text.slice(0,300)}`);return text?JSON.parse(text):null};
 const owner=await account('coverage-owner@example.test','coverageowner'),member=await account('coverage-member@example.test','coveragemember');
 const memberId=(await session(member,'/api/me')).user.id;
 const app=(await session(owner,'/api/developer/applications','POST',{name:'Coverage bot'})).application;
 await session(owner,`/api/developer/applications/${app.id}/bot`,'POST',{});
 await session(owner,`/api/developer/applications/${app.id}/bot`,'PATCH',{messageContent:true,membersIntent:true,presenceIntent:true});
 const {token}=await session(owner,`/api/developer/applications/${app.id}/bot/token`,'POST',{});
 const community=(await session(owner,'/api/communities','POST',{name:'Coverage community'})).community;
 const detail=await session(owner,'/api/communities/'+community.id),text=detail.channels.find(channel=>channel.kind==='text');
 const grantAll=(await session(owner,'/api/bot-install/'+app.id)).permissions.filter(key=>key!=='administrator');
 await session(owner,'/api/bot-install/'+app.id,'POST',{communityId:community.id,permissions:grantAll});
 await session(member,'/api/communities/join','POST',{invite:community.inviteCode});

 // ---- The token-only client. No cookies are ever sent from here on.
 async function api(endpointId,{params={},query='',body,headers={},status,expectShape=true,credential}={}){
  const endpoint=byId[endpointId];assert.ok(endpoint,'Unknown endpoint '+endpointId);
  const url=endpoint.path.replace(/:([A-Za-z]+)/g,(_,name)=>{assert.ok(params[name]!==undefined,`${endpointId} needs ${name}`);return encodeURIComponent(params[name])})+query;
  const auth={bot:{Authorization:'Bot '+token},none:{},webhook:{},'oauth-client':credential?{Authorization:'Basic '+Buffer.from(credential).toString('base64')}:{},'oauth-bearer':credential?{Authorization:'Bearer '+credential}:{}}[endpoint.auth];
  const response=await raw(url,{method:endpoint.method,headers:{...auth,...(body!==undefined&&!endpoint.form?{'Content-Type':'application/json'}:{}),...headers},...(body!==undefined?{body:endpoint.form?body:JSON.stringify(body)}:{})});
  const textBody=await response.text(),expected=status??endpoint.response.status;
  assert.equal(response.status,expected,`${endpoint.method} ${url} (${endpointId}) returned ${response.status}: ${textBody.slice(0,400)}`);
  if(expected===204)assert.equal(textBody,'',endpointId+' should not return a body');
  const data=textBody?JSON.parse(textBody):null;
  if(expectShape&&endpoint.response.body)shape(endpoint.response.body,data,endpointId);
  if(endpoint.rate==='interaction'){assert.equal(response.headers.get('x-ratelimit-scope'),'interaction',endpointId+' is outside the REST budget');assert.equal(response.headers.get('x-ratelimit-limit'),null)}
  else if(endpoint.auth==='bot'&&endpoint.rate!=='poll'){assert.ok(response.headers.get('x-ratelimit-limit'),endpointId+' sends rate-limit headers');assert.equal(response.headers.get('x-ratelimit-limit'),budget)}
  covered.add(endpointId);return data;
 };

 // Session cookies alone never unlock the bot API, and requests without a token are rejected.
 assert.equal((await raw('/api/v1/users/@me',{headers:{Cookie:owner}})).status,401);
 assert.equal((await raw('/api/v1/communities')).status,401);

 // ---- Bot user
 await api('discovery');
 const me=await api('get-current-bot');assert.equal(me.applicationId,app.id);assert.equal(me.bot,true);
 await api('update-presence',{body:{status:'idle',activity:'Running coverage'}});

 // ---- Communities
 const communities=await api('list-communities');assert.equal(communities.communities[0].communityId,community.id);
 const info=await api('get-community',{params:{communityId:community.id}});assert.ok(info.everyoneRoleId);assert.equal(info.memberCount,3);
 const own=await api('get-bot-member',{params:{communityId:community.id}});assert.equal(own.id,me.id);assert.deepEqual(communities.communities[0].permissions,own.permissions,'list-communities reports the live role-derived permissions');
 const profile=await api('update-bot-member',{params:{communityId:community.id},body:{nickname:'Coverage',bio:'Coverage bot'}});assert.equal(profile.nickname,'Coverage');
 await api('update-community',{params:{communityId:community.id},body:{name:'Coverage community'}});

 // ---- Channels & categories
 const channels=await api('list-channels',{params:{communityId:community.id}});assert.ok(channels.channels.some(channel=>channel.id===text.id));
 assert.equal((await api('get-channel',{params:{channelId:text.id}})).id,text.id);
 const category=await api('create-category',{params:{communityId:community.id},body:{name:'Tickets'}});
 const categories=await api('list-categories',{params:{communityId:community.id}});assert.ok(categories.categories.some(item=>item.id===category.id));
 await api('update-category',{params:{communityId:community.id,categoryId:category.id},body:{name:'Help desk'}}); const inner=await api('create-category',{params:{communityId:community.id},body:{name:'Closed',parentId:category.id}});assert.equal(inner.parentId,category.id);await api('update-category',{params:{communityId:community.id,categoryId:inner.id},body:{parentId:null}});assert.equal((await api('list-categories',{params:{communityId:community.id}})).categories.find(item=>item.id===inner.id).parentId,null);
 const created=await api('create-channel',{params:{communityId:community.id},body:{name:'tickets',kind:'text',topic:'Open a ticket',categoryId:category.id}});
 const updated=await api('update-channel',{params:{channelId:created.id},body:{name:'resolved-tickets',slowmode:0}});assert.equal(updated.name,'resolved-tickets');
 await api('set-channel-permission',{params:{channelId:created.id,type:'member',targetId:memberId},body:{deny:['viewChannel']}});
 assert.ok((await api('get-channel',{params:{channelId:created.id}})).permissionOverwrites.some(item=>item.type==='member'&&item.id===memberId));
 await api('delete-channel-permission',{params:{channelId:created.id,type:'member',targetId:memberId}});
 await api('set-category-permission',{params:{communityId:community.id,categoryId:category.id,type:'role',targetId:info.everyoneRoleId},body:{deny:['addReactions']}});
 await api('delete-category-permission',{params:{communityId:community.id,categoryId:category.id,type:'role',targetId:info.everyoneRoleId}});

 // ---- Invites & audit log
 const invite=await api('create-invite',{params:{communityId:community.id},body:{channelId:text.id,maxUses:5,expiresIn:3600}});assert.ok(invite.code);
 const spare=await api('create-invite',{params:{communityId:community.id},body:{channelId:text.id}});
 assert.ok((await api('list-invites',{params:{communityId:community.id}})).invites.some(item=>item.code===spare.code&&item.uses===0));
 await api('delete-invite',{params:{communityId:community.id,code:spare.code}});await api('delete-invite',{params:{communityId:community.id,code:spare.code},status:404,expectShape:false});
 const audit=await api('list-audit-log',{params:{communityId:community.id},query:'?limit=10'});assert.ok(audit.entries.some(entry=>entry.action==='CHANNEL_CREATE'));

 // ---- Messages
 const sent=await api('create-message',{params:{channelId:text.id},body:{content:'Coverage hello',embeds:[{title:'Coverage',description:'Embed check'}]},headers:{'Idempotency-Key':'coverage-1'}});
 assert.equal(sent.author.id,me.id);
 const replay=await api('create-message',{params:{channelId:text.id},body:{content:'Coverage hello',embeds:[{title:'Coverage',description:'Embed check'}]},headers:{'Idempotency-Key':'coverage-1'},status:200});assert.equal(replay.id,sent.id);
 const card=new FormData();card.append('image',new Blob([await sharp({create:{width:40,height:20,channels:3,background:'#7755cc'}}).png().toBuffer()],{type:'image/png'}),'card.png');card.append('content','Coverage card');
 const pictured=await api('create-image-message',{params:{channelId:text.id},body:card});assert.equal(pictured.content,'Coverage card');assert.equal(pictured.attachments.length,1);await api('delete-message',{params:{channelId:text.id,messageId:pictured.id}});
 const history=await api('list-messages',{params:{channelId:text.id},query:'?limit=5'});assert.equal(history.messages[0].content,'Coverage hello');
 assert.equal((await api('get-message',{params:{channelId:text.id,messageId:sent.id}})).id,sent.id);
 const edited=await api('edit-message',{params:{channelId:text.id,messageId:sent.id},body:{content:'Coverage edited'}});assert.equal(edited.content,'Coverage edited');
 await api('add-reaction',{params:{channelId:text.id,messageId:sent.id,emoji:'👍'}});
 await session(member,`/api/community-messages/${sent.id}/reactions`,'PUT',{emoji:'👍'});
 const reacted=await api('list-reactions',{params:{channelId:text.id,messageId:sent.id,emoji:'👍'}});assert.deepEqual(reacted.users.map(user=>user.id).sort((a,b)=>a-b),[me.id,memberId].sort((a,b)=>a-b),'list-reactions lists everyone who reacted');
 assert.deepEqual((await api('get-message',{params:{channelId:text.id,messageId:sent.id}})).reactions,[{emoji:'👍',count:2,me:true}],'messages carry a reaction summary');
 await api('remove-user-reaction',{params:{channelId:text.id,messageId:sent.id,emoji:'👍',userId:memberId}});
 await api('remove-own-reaction',{params:{channelId:text.id,messageId:sent.id,emoji:'👍'}});
 assert.deepEqual((await api('get-message',{params:{channelId:text.id,messageId:sent.id}})).reactions,[],'both reactions were removed');
 const purge=[];for(const n of [1,2,3])purge.push((await api('create-message',{params:{channelId:text.id},body:{content:'Purge me '+n}})).id);
 const purged=await api('bulk-delete-messages',{params:{channelId:text.id},body:{messages:[...purge,sent.id+100000],reason:'Coverage purge'}});assert.deepEqual(purged.deleted,purge,'bulk delete skips IDs that are not in the channel');
 await api('trigger-typing',{params:{channelId:text.id}});
 await api('pin-message',{params:{channelId:text.id,messageId:sent.id}});
 assert.deepEqual((await api('list-pins',{params:{channelId:text.id}})).messages.map(item=>item.id),[sent.id]);
 await api('unpin-message',{params:{channelId:text.id,messageId:sent.id}});

 // ---- Roles (the member ranks below the bot's installation role)
 const role=await api('create-role',{params:{communityId:community.id},body:{name:'Helpers',color:'#447fd8',permissions:{viewChannel:true,sendMessages:true}}});
 const roles=await api('list-roles',{params:{communityId:community.id}});assert.ok(roles.roles.some(item=>item.id===role.id));
 await api('update-role',{params:{communityId:community.id,roleId:role.id},body:{name:'Senior helpers'}});
 await api('add-member-role',{params:{communityId:community.id,userId:memberId,roleId:role.id}});
 await api('remove-member-role',{params:{communityId:community.id,userId:memberId,roleId:role.id}});
 await api('delete-role',{params:{communityId:community.id,roleId:role.id}});

 // ---- Members, presences and moderation
 const bannerDb=new Database(path.join(fixture,'data','mooted.db'));
 bannerDb.prepare("UPDATE users SET settings_json=? WHERE id=?").run(JSON.stringify({profileBannerUrl:'/community-uploads/account-banner.png'}),memberId);
 bannerDb.prepare("INSERT INTO community_user_preferences(community_id,user_id,banner_url) VALUES(?,?,?) ON CONFLICT(community_id,user_id) DO UPDATE SET banner_url=excluded.banner_url").run(community.id,memberId,'/community-uploads/server-banner.png');
 bannerDb.close();
 const members=await api('list-members',{params:{communityId:community.id},query:'?limit=100'});assert.ok(members.members.some(item=>item.id===memberId));assert.ok(members.members.find(item=>item.id===memberId).bannerUrl.endsWith('/community-uploads/server-banner.png'));
 assert.deepEqual((await api('search-members',{params:{communityId:community.id},query:'?query=COVERAGEMEM'})).members.map(item=>item.id),[memberId]);await api('search-members',{params:{communityId:community.id},query:'?query=%25',expectShape:false}).then(({members})=>assert.equal(members.length,0,'wildcards are plain text'));
 assert.equal((await api('get-member',{params:{communityId:community.id,userId:memberId}})).id,memberId);
 const bannerUser=await api('get-user',{params:{userId:memberId}});assert.equal(bannerUser.id,memberId);assert.ok(bannerUser.bannerUrl.endsWith('/community-uploads/account-banner.png'));assert.equal(Object.hasOwn(bannerUser,'settings_json'),false);
 const dm=await api('create-dm',{params:{userId:memberId},body:{content:'Coverage DM'}});assert.equal(dm.dm,true);
 await api('edit-dm',{params:{userId:memberId,messageId:dm.id},body:{content:'Coverage DM edited',components:[]}});
 await api('delete-dm',{params:{userId:memberId,messageId:dm.id}});
 await api('list-presences',{params:{communityId:community.id}});
 const until=new Date(Date.now()+600000).toISOString();
 const timedOut=await api('edit-member',{params:{communityId:community.id,userId:memberId},body:{timeoutUntil:until,nickname:'Quiet member',reason:'Coverage timeout'}});assert.equal(timedOut.timeoutUntil,until);assert.equal(timedOut.nickname,'Quiet member');
 const cleared=await api('edit-member',{params:{communityId:community.id,userId:memberId},body:{timeoutUntil:null,nickname:null},expectShape:false});assert.equal(cleared.timeoutUntil,null);assert.equal(cleared.nickname,null);
 await api('kick-member',{params:{communityId:community.id,userId:memberId},body:{reason:'Coverage kick'}});
 await session(member,'/api/communities/join','POST',{invite:invite.code});
 await api('ban-member',{params:{communityId:community.id,userId:memberId},body:{reason:'Coverage ban',deleteMessageSeconds:3600}});
 const bans=await api('list-bans',{params:{communityId:community.id}});assert.equal(bans.bans[0].userId,memberId);assert.equal(bans.bans[0].reason,'Coverage ban');
 assert.equal((await api('get-ban',{params:{communityId:community.id,userId:memberId}})).moderatorId,me.id);
 await api('unban-member',{params:{communityId:community.id,userId:memberId}});
 await api('get-ban',{params:{communityId:community.id,userId:memberId},status:404,expectShape:false});
 await session(member,'/api/communities/join','POST',{invite:invite.code});

 // ---- Slash commands and the gateway
 const gateway=await api('get-gateway');
 await api('replace-commands',{body:{commands:[{name:'ping',description:'Check the bot is online'}]}});
 const commands=await api('list-commands');assert.deepEqual(commands.commands.map(command=>command.name),['ping']);assert.deepEqual(commands.commands[0].options,[]);
 const interaction=await session(member,`/api/channels/${text.id}/interactions`,'POST',{applicationId:app.id,name:'ping',arguments:''});
 const feed=await api('poll-events',{query:'?after='+gateway.cursor});
 const event=feed.events.find(item=>item.type==='INTERACTION_CREATE');assert.equal(event?.data.id,interaction.id,'INTERACTION_CREATE arrives through the gateway');
 // A public reply carries "member used /command" metadata instead of posting the command as its own message; repeating a successful reply is idempotent.
 const reply=await api('respond-interaction',{params:{interactionId:interaction.id},body:{content:'Pong!'},expectShape:false});assert.equal(reply.interaction?.name,'ping','the reply shows which command was used');assert.equal(Number(reply.interaction?.userId),Number(memberId),'the reply shows who used the command');
 assert.ok(!(await api('list-messages',{params:{channelId:text.id},query:'?limit=5'})).messages.some(item=>item.content==='/ping'),'the command is not posted as a separate message');
 assert.equal((await api('respond-interaction',{params:{interactionId:interaction.id},body:{content:'Again'},status:200,expectShape:false})).alreadyResponded,true);
 // Components: a member presses a button; the bot answers ephemerally, edits, follows up and cleans up.
 const panel=await api('create-message',{params:{channelId:text.id},body:{content:'Registration is open!',components:[{type:1,components:[{type:2,style:1,label:'Register',custom_id:'reg:coverage'}]}]}});
 const press=await session(member,'/api/interactions/components','POST',{messageId:panel.id,customId:'reg:coverage'});
 let pressEvent;for(let cursor=feed.cursor,tries=0;!pressEvent&&tries<10;tries++){const batch=await api('poll-events',{query:'?after='+cursor});cursor=batch.cursor;pressEvent=batch.events.find(item=>item.type==='INTERACTION_CREATE'&&item.data.id===press.id)}
 assert.equal(pressEvent?.data.customId,'reg:coverage','MESSAGE_COMPONENT arrives through the gateway');
 const ephemeral=await api('respond-interaction',{params:{interactionId:press.id},body:{type:'reply',ephemeral:true,content:'You are registered!'}});assert.equal(ephemeral.ephemeral,true);
 await api('edit-interaction-response',{params:{interactionId:press.id},body:{content:'Lobby created: 3 open spots.',components:[{type:1,components:[{type:2,style:4,label:'Unregister',custom_id:'unreg:coverage'}]}]}});
 const followUp=await api('create-followup',{params:{interactionId:press.id},body:{content:'3 fill teams found.',ephemeral:true}});
 await api('edit-followup',{params:{interactionId:press.id,messageId:followUp.id},body:{content:'4 fill teams found.'}});
 await api('delete-followup',{params:{interactionId:press.id,messageId:followUp.id}});
 await api('delete-interaction-response',{params:{interactionId:press.id}});

 // The rest needs more than the default 120 requests a minute, so staff give this bot a larger budget.
 {const db=new Database(path.join(fixture,'data','mooted.db'));db.prepare('UPDATE developer_bots SET rate_limit_per_minute=600 WHERE application_id=?').run(app.id);db.close();budget='600'}
 // ---- Forum posts and polls
 {const forum=await api('create-channel',{params:{communityId:community.id},body:{name:'help',kind:'forum'}}),at={channelId:forum.id};
 const mine=await api('create-forum-post',{params:at,body:{title:'Known issues',content:'We are on it.'}});assert.equal(mine.author.id,me.id);
 await api('create-forum-post',{params:at,body:{title:'Tagged',content:'x',tags:['Nope']},status:400,expectShape:false});await api('create-forum-post',{params:{channelId:text.id},body:{title:'a',content:'b'},status:400,expectShape:false});
 const answer=await api('create-forum-reply',{params:{...at,postId:mine.id},body:{content:'Fixed now.'}});assert.equal(answer.postId,mine.id);
 const {post:theirs}=await session(member,`/api/channels/${forum.id}/forum-posts`,'POST',{title:'Help me',content:'Sound is gone'});
 let forumEvent;for(let cursor=feed.cursor,tries=0;!forumEvent&&tries<12;tries++){const batch=await api('poll-events',{query:'?after='+cursor,expectShape:false});cursor=batch.cursor;forumEvent=batch.events.find(item=>item.type==='FORUM_POST_CREATE'&&item.data.id===theirs.id)}
 assert.equal(forumEvent.data.content,'Sound is gone');assert.equal(forumEvent.data.author.id,memberId);
 await api('update-forum-post',{params:{...at,postId:theirs.id},body:{content:'Rewritten'},status:403,expectShape:false});
 const closed=await api('update-forum-post',{params:{...at,postId:theirs.id},body:{locked:true,pinned:true}});assert.equal(closed.locked,true);assert.equal(closed.pinned,true);assert.equal(closed.content,'Sound is gone');
 assert.equal((await api('list-forum-posts',{params:at})).posts.length,2);assert.equal((await api('get-forum-post',{params:{...at,postId:mine.id}})).replies[0].content,'Fixed now.');
 await api('delete-forum-reply',{params:{...at,postId:mine.id,replyId:answer.id}});await api('delete-forum-post',{params:{...at,postId:theirs.id}});await api('get-forum-post',{params:{...at,postId:theirs.id},status:404,expectShape:false});
 const poll=await api('create-poll',{params:{channelId:text.id},body:{question:'Which map?',answers:[{text:'Harbour',emoji:'⚓'},'Canyon'],durationHours:1}}),pollAt={channelId:text.id,messageId:poll.messageId};
 await api('create-poll',{params:{channelId:text.id},body:{question:'One?',answers:['Only']},status:400,expectShape:false});
 assert.deepEqual((await api('get-poll',{params:pollAt})).answers.map(item=>item.text),['Harbour','Canyon']);assert.equal((await api('end-poll',{params:pollAt})).ended,true);
 await api('get-poll',{params:{channelId:text.id,messageId:sent.id},status:404,expectShape:false})}
 // ---- Events, voice and emojis
 {const at={communityId:community.id},voice=await api('create-channel',{params:at,body:{name:'Lounge',kind:'voice'}}),start=new Date(Date.now()+86400000).toISOString();
 const event=await api('create-event',{params:at,body:{name:'Game night',channelId:voice.id,scheduledStart:start}});assert.equal(event.locationType,'voice');assert.equal(event.creatorId,me.id);
 await api('create-event',{params:at,body:{name:'Nowhere',scheduledStart:start},status:400,expectShape:false});await api('create-event',{params:at,body:{name:'Bad',location:'Park',scheduledStart:'soon'},status:400,expectShape:false});
 assert.equal((await api('list-events',{params:at})).events.length,1);assert.equal((await api('get-event',{params:{...at,eventId:event.id}})).name,'Game night');
 const later=await api('update-event',{params:{...at,eventId:event.id},body:{name:'Quiz night'}});assert.equal(later.name,'Quiz night');assert.equal(later.channelId,voice.id,'fields left out stay');
 assert.equal((await api('update-event',{params:{...at,eventId:event.id},body:{status:'active'}})).status,'active');
 await api('delete-event',{params:{...at,eventId:event.id}});await api('get-event',{params:{...at,eventId:event.id},status:404,expectShape:false});
 assert.deepEqual((await api('list-voice-states',{params:at})).voiceStates,[]);await api('update-voice-state',{params:{...at,userId:memberId},body:{channelId:voice.id},status:404,expectShape:false});
 const {default:sharp}=await import('sharp').catch(()=>({default:null})),png=sharp?await sharp({create:{width:64,height:64,channels:4,background:'#625bea'}}).png().toBuffer():Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
 const image='data:image/png;base64,'+png.toString('base64'),emoji=await api('create-emoji',{params:at,body:{name:'party_cat',image}});
 for(const bad of [{name:'party_cat',image},{name:'Bad Name',image},{name:'text',image:'data:image/png;base64,'+Buffer.from('<script>alert(1)</script>').toString('base64')},{name:'svg',image:'data:image/svg+xml;base64,AAAA'}])assert.ok([400,409].includes((await raw(`/api/v1/communities/${community.id}/emojis`,{method:'POST',headers:{Authorization:'Bot '+token,'Content-Type':'application/json'},body:JSON.stringify(bad)})).status),'refuses '+bad.name);
 assert.equal((await api('list-emojis',{params:at})).emojis[0].mention,emoji.mention);assert.equal((await raw(new URL(emoji.imageUrl).pathname,{headers:{Authorization:'Bot '+token}})).status,200,'the picture is served');
 assert.equal((await api('update-emoji',{params:{...at,emojiId:emoji.id},body:{name:'happy_cat'}})).name,'happy_cat');await api('delete-emoji',{params:{...at,emojiId:emoji.id}});assert.equal((await api('list-emojis',{params:at,expectShape:false})).emojis.length,0);
 await api('list-stickers',{params:at})}
 // ---- Cleanup endpoints
 await api('delete-message',{params:{channelId:text.id,messageId:sent.id}});
 await api('delete-channel',{params:{channelId:created.id}});
 await api('delete-category',{params:{communityId:community.id,categoryId:category.id}});

 // ---- Webhooks a bot creates itself
 {const personal=await session(owner,`/api/communities/${community.id}/webhooks`,'POST',{name:'Personal hook',channelId:text.id});
 for(const name of ['',' ','x'.repeat(81),5])await api('create-webhook',{params:{channelId:text.id},body:{name},status:400,expectShape:false});
 const made=await api('create-webhook',{params:{channelId:text.id},body:{name:'Bot hook'}});assert.ok(made.url.endsWith('/api/webhooks/'+made.token));
 await api('execute-webhook',{params:{token:made.token},body:{content:'From the bot’s webhook'}});
 const {webhooks:listed}=await api('list-webhooks',{params:{channelId:text.id}});assert.equal(listed.find(item=>item.id===made.id).token,made.token);
 const other=listed.find(item=>item.id===personal.id);assert.equal(other.token,null,'another creator’s token stays hidden');assert.equal(other.url,null);assert.equal(JSON.stringify(listed).includes(personal.token),false);
 assert.equal((await api('update-webhook',{params:{webhookId:made.id},body:{name:'Renamed hook'}})).name,'Renamed hook');
 await api('update-webhook',{params:{webhookId:made.id},body:{},status:400,expectShape:false});await api('update-webhook',{params:{webhookId:made.id},body:{channelId:999999999},status:400,expectShape:false});
 assert.ok((await session(owner,`/api/communities/${community.id}/webhooks`)).webhooks.some(item=>item.name==='Renamed hook'),'people see it in settings');
 // Names, pictures, buttons, editing and deleting, all with nothing but the URL.
 const link=[{type:1,components:[{type:2,style:5,label:'Open',url:'https://example.com/'}]}],press=[{type:1,components:[{type:2,style:1,label:'Join',custom_id:'hook:join'}]}];
 const posted=await api('execute-webhook',{params:{token:made.token},query:'?wait=true',status:200,expectShape:false,body:{content:'Pick one',username:'Event desk',avatar_url:'https://example.com/a.png',components:press}});
 assert.equal(posted.author.displayName,'Event desk');assert.equal(posted.author.avatarUrl,'https://example.com/a.png');assert.equal(posted.components[0].components[0].custom_id,'hook:join');assert.equal(posted.webhookId,made.id);
 assert.equal((await api('get-webhook',{params:{token:made.token}})).webhook.interactive,true);
 const seen=(await session(owner,`/api/channels/${text.id}/messages?latest=1`)).messages.find(item=>item.id===posted.id);
 assert.equal(seen.displayName,'Event desk');assert.equal(seen.webhook,true);assert.equal(seen.avatarUrl,'/api/image-proxy?url='+encodeURIComponent('https://example.com/a.png'));
 // A click goes to the bot that made the webhook, and that bot can update the message.
 const click=await session(owner,'/api/interactions/components','POST',{source:'channel',messageId:posted.id,customId:'hook:join',values:[]});assert.ok(click.id);
 await api('respond-interaction',{params:{interactionId:click.id},body:{type:'update',content:'Joined',components:[]},status:200,expectShape:false});
 const changed=await api('get-webhook-message',{params:{token:made.token,messageId:posted.id}});assert.equal(changed.content,'Joined');assert.deepEqual(changed.components,[]);
 const edited=await api('edit-webhook-message',{params:{token:made.token,messageId:posted.id},body:{components:link}});assert.equal(edited.content,'Joined');assert.equal(edited.components.length,1);assert.equal(edited.author.displayName,'Event desk');
 // A webhook made by a person can only use links, and cannot touch another webhook's messages.
 await api('execute-webhook',{params:{token:personal.token},body:{content:'No',components:press},status:400,expectShape:false});await api('execute-webhook',{params:{token:personal.token},body:{content:'Yes',components:link}});
 for(const id of ['get-webhook-message','edit-webhook-message','delete-webhook-message'])await api(id,{params:{token:personal.token,messageId:posted.id},...(id==='edit-webhook-message'?{body:{content:'x'}}:{}),status:404,expectShape:false});
 for(const bad of [{username:' '},{username:'x'.repeat(81)},{avatar_url:'http://example.com/a.png'},{avatar_url:'javascript:alert(1)'},{content:'x'.repeat(2001)}])await api('execute-webhook',{params:{token:made.token},body:{content:'Bad',...bad},status:400,expectShape:false});
 await api('delete-webhook-message',{params:{token:made.token,messageId:posted.id}});await api('get-webhook-message',{params:{token:made.token,messageId:posted.id},status:404,expectShape:false});
 await api('delete-webhook',{params:{webhookId:made.id}});await api('execute-webhook',{params:{token:made.token},body:{content:'Gone'},status:404,expectShape:false});
 // Without Manage webhooks nothing works.
 const permissionsDb=new Database(path.join(fixture,'data','mooted.db')),roleRow=permissionsDb.prepare("SELECT r.id,r.permissions_json FROM community_roles r JOIN bot_installations i ON i.role_id=r.id WHERE i.community_id=?").get(community.id);
 const setPermissions=value=>permissionsDb.prepare('UPDATE community_roles SET permissions_json=? WHERE id=?').run(value,roleRow.id);
 setPermissions(JSON.stringify({...JSON.parse(roleRow.permissions_json),manageWebhooks:false}));
 try{await api('create-webhook',{params:{channelId:text.id},body:{name:'No'},status:403,expectShape:false});await api('list-webhooks',{params:{channelId:text.id},status:403,expectShape:false});await api('delete-webhook',{params:{webhookId:personal.id},status:404,expectShape:false})}
 finally{setPermissions(roleRow.permissions_json);permissionsDb.close()}
 await session(owner,`/api/communities/${community.id}/webhooks/${personal.id}`,'DELETE')}
 // ---- Webhooks: only the URL is needed, and the message is posted as the webhook, not its creator.
 const webhook=await session(owner,`/api/communities/${community.id}/webhooks`,'POST',{name:'Deploy hook',channelId:text.id});
 await api('execute-webhook',{params:{token:webhook.token},body:{content:'Deploy finished @everyone'}});
 const looked=(await api('get-webhook',{params:{token:webhook.token}})).webhook;assert.equal(looked.name,'Deploy hook');assert.equal(looked.channelName,text.name);assert.match(looked.avatarUrl,/^\//);
 const ownerId=(await session(owner,'/api/me')).user.id,latest=(await api('list-messages',{params:{channelId:text.id},query:'?limit=1'})).messages[0];
 assert.equal(latest.author.displayName,'Deploy hook');assert.notEqual(latest.author.id,ownerId);assert.equal(Boolean(latest.author.bot),true);assert.match(latest.content,/(^|\s)@everyone\b/,'The owner\'s webhook may ping everyone');
 // Without a creator who holds Mention Everyone (here: the creator is gone), mass mentions stay plain text.
 {const hookDb=new Database(path.join(fixture,'data','mooted.db'));hookDb.prepare('UPDATE community_webhooks SET creator_id=NULL WHERE token=?').run(webhook.token);hookDb.close()}
 await api('execute-webhook',{params:{token:webhook.token},body:{content:'Unpermitted @everyone'}});
 assert.doesNotMatch((await api('list-messages',{params:{channelId:text.id},query:'?limit=1'})).messages[0].content,/(^|\s)@everyone\b/,'Mass mentions are neutralised without Mention Everyone');

 // ---- OAuth2: the person consents in the browser; everything after uses only client credentials or the bearer token.
 const redirect='http://localhost:3999/callback',scopes='identify email communities presence.read relationships.read communities.members.read communities.channels.read';
 await session(owner,`/api/developer/applications/${app.id}/oauth2`,'PUT',{public:false,redirects:[redirect]});
 const {secret}=await session(owner,`/api/developer/applications/${app.id}/oauth2/secret`,'POST',{});
 const verifier=crypto.randomBytes(48).toString('base64url'),challenge=crypto.createHash('sha256').update(verifier).digest('base64url');
 const consent=await session(member,'/api/oauth2/authorize?'+new URLSearchParams({client_id:app.id,response_type:'code',redirect_uri:redirect,scope:scopes,state:'coverage',code_challenge:challenge,code_challenge_method:'S256'}));
 const code=new URL((await session(member,'/api/oauth2/authorize','POST',{ticket:consent.ticket,approve:true})).redirect).searchParams.get('code');
 const credential=app.id+':'+secret;
 const tokens=await api('oauth-token',{credential,body:{grant_type:'authorization_code',code,redirect_uri:redirect,code_verifier:verifier}});
 const user=await api('oauth-user',{credential:tokens.access_token});assert.equal(user.id,memberId);
 await api('oauth-communities',{credential:tokens.access_token});
 await api('oauth-presence',{credential:tokens.access_token});
 await api('oauth-relationships',{credential:tokens.access_token,expectShape:false});
 await api('oauth-member',{credential:tokens.access_token,params:{communityId:community.id}});
 await api('oauth-channels',{credential:tokens.access_token,params:{communityId:community.id}});
 const refreshed=await api('oauth-token',{credential,body:{grant_type:'refresh_token',refresh_token:tokens.refresh_token}});
 await api('oauth-revoke',{credential,body:{token:refreshed.refresh_token}});
 assert.equal((await raw('/api/oauth2/users/@me',{headers:{Authorization:'Bearer '+refreshed.access_token}})).status,401,'revoked tokens stop working');

 // Leaving uninstalls the bot, so it runs last.
 await api('leave-community',{params:{communityId:community.id}});
 assert.equal((await raw('/api/v1/communities/'+community.id,{headers:{Authorization:'Bot '+token}})).status,404);
 const missing=ENDPOINTS.filter(endpoint=>!covered.has(endpoint.id)).map(endpoint=>endpoint.method+' '+endpoint.path);
 assert.deepEqual(missing,[],'Every documented endpoint must be exercised');
 console.log(`Token-only API coverage passed: ${covered.size}/${ENDPOINTS.length} documented endpoints returned their documented status and response shape.`);
}finally{await cleanup()}
