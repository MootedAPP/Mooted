// End-to-end checks for bot components, interactions, ephemeral messages, modals, member and category permission
// overwrites, allowed_mentions, bot DMs, lookups and the interaction request budget. Starts a real server in a
// throwaway fixture folder and talks to it only through bot tokens and normal signed-in sessions.
import Database from 'better-sqlite3';
import WebSocket from 'ws';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {spawn} from 'node:child_process';
import {validateComponents,validateModal,validateModalSubmission,validateAllowedMentions,notifyTargets} from '../src/message-components.js';

// ---- 1. Validators (no server needed)
const rejects=(value,pattern)=>assert.throws(()=>validateComponents(value),pattern);
const button=(id,extra={})=>({type:2,style:1,label:'Go',custom_id:id,...extra});
const valid=validateComponents([{type:1,components:[button('reg:abc123',{emoji:'✅'}),{type:2,style:5,label:'Open dropmap',url:'https://mooted.dropmark.xyz/42/abc/dropmap'}]},{type:1,components:[{type:3,custom_id:'pick:abc123',placeholder:'Choose a tournament',options:[{label:'Cup #1',value:'t1',description:'Starts 20:00',default:false}]}]}]);
assert.deepEqual(valid[0].components[0].emoji,{name:'✅'},'a bare emoji string is accepted');
assert.equal(valid[1].components[0].min_values,1);assert.equal(valid[1].components[0].max_values,1);
assert.deepEqual(validateComponents(undefined),[]);
rejects({},/array of action rows/);
rejects(Array.from({length:6},(_,i)=>({type:1,components:[button('b'+i)]})),/up to 5 action rows/);
rejects([{type:1,components:Array.from({length:6},(_,i)=>button('b'+i))}],/up to 5 buttons/);
rejects([{type:1,components:[button('a'),{type:3,custom_id:'s',options:[{label:'A',value:'a'}]}]}],/exactly one component/);
rejects([{type:1,components:[{type:2,style:5,label:'x',url:'https://example.com',custom_id:'nope'}]}],/cannot have a custom_id/);
rejects([{type:1,components:[{type:2,style:5,label:'x'}]}],/needs a url/);
rejects([{type:1,components:[{type:2,style:5,label:'x',url:'javascript:alert(1)'}]}],/http\(s\) URL/);
rejects([{type:1,components:[{type:2,style:1,label:'x'}]}],/custom_id is required/);
rejects([{type:1,components:[{type:2,style:1,label:'x',custom_id:'a',url:'https://example.com'}]}],/only link buttons/);
rejects([{type:1,components:[{type:2,style:6,label:'x',custom_id:'a'}]}],/style must be 1/);
rejects([{type:1,components:[button('dup')]},{type:1,components:[button('dup')]}],/used more than once/);
rejects([{type:1,components:[button('a',{label:'x'.repeat(81)})]}],/label is limited to 80/);
rejects([{type:1,components:[{type:2,style:1,custom_id:'a'}]}],/needs a label or an emoji/);
rejects([{type:1,components:[button('a',{label:undefined,emoji:{name:'abc'}})]}],/Unicode emoji/);
rejects([{type:1,components:[{type:4,custom_id:'t',label:'x',style:1}]}],/only be used in modals/);
rejects([{type:1,components:[{type:3,custom_id:'s',options:[{label:'A',value:'a'},{label:'B',value:'a'}]}]}],/must be unique/);
rejects([{type:1,components:[{type:3,custom_id:'s',options:[]}]}],/1–25 options/);
rejects([{type:1,components:[{type:3,custom_id:'s',max_values:3,options:[{label:'A',value:'a'}]}]}],/larger than the number of options/);
rejects([{type:1,components:[{type:3,custom_id:'s',min_values:2,max_values:1,options:[{label:'A',value:'a'},{label:'B',value:'b'}]}]}],/min_values cannot be larger/);
rejects([{type:1,components:[{type:3,custom_id:'s',placeholder:'p'.repeat(151),options:[{label:'A',value:'a'}]}]}],/placeholder is limited to 150/);
const modal=validateModal({custom_id:'fills:abc123',title:'Open fill requests',components:[{type:1,components:[{type:4,custom_id:'count',label:'How many teams?',style:1,placeholder:'3',value:'',required:true,min_length:1,max_length:3}]},{type:1,components:[{type:4,custom_id:'note',label:'Note',style:2,required:false}]}]});
assert.deepEqual(modal.components.map(row=>row.components[0].emoji_button),[false,true],'emoji button: off for short boxes, on for paragraphs');
{const box=(style,emoji_button)=>validateModal({custom_id:'x',title:'T',components:[{type:1,components:[{type:4,custom_id:'a',label:'A',style,emoji_button}]}]}).components[0].components[0].emoji_button;assert.equal(box(1,true),true);assert.equal(box(2,false),false);assert.throws(()=>box(1,'yes'),/emoji_button/)}
assert.throws(()=>validateModal({custom_id:'x',title:'t'.repeat(46),components:[{type:1,components:[{type:4,custom_id:'a',label:'A'}]}]}),/title must be 1–45/);
assert.throws(()=>validateModal({custom_id:'x',title:'T',components:[{type:1,components:[{type:2,style:1,label:'A',custom_id:'a'}]}]}),/type must be 4/);
assert.deepEqual(validateModalSubmission(modal,{count:'3'}),{count:'3',note:''});
assert.throws(()=>validateModalSubmission(modal,{count:''}),/required/);
assert.throws(()=>validateModalSubmission(modal,{count:'1234'}),/up to 3/);
assert.throws(()=>validateModalSubmission(modal,{count:'1',sneaky:'x'}),/Unknown modal field/);
assert.equal(validateAllowedMentions(undefined),null);
assert.throws(()=>validateAllowedMentions({parse:['users'],users:[1]}),/cannot combine/);
assert.throws(()=>validateAllowedMentions({parse:['nobody']}),/may only contain/);
assert.deepEqual(notifyTargets(validateAllowedMentions({parse:[]}),{userIds:[5],roleIds:[7],everyone:true}),{users:[],roles:[],everyone:false});
assert.deepEqual(notifyTargets(validateAllowedMentions({users:[5,9]}),{userIds:[5,6],roleIds:[],everyone:false}),{users:[5],roles:[],everyone:false});
// Menus of people, roles and channels, and the newer modal fields.
const menus=validateComponents([{type:1,components:[{type:5,custom_id:'who',max_values:2,default_values:[{id:'7'}]}]},{type:1,components:[{type:8,custom_id:'where',channel_types:[0,'voice']}]}]);
assert.deepEqual(menus[0].components[0].default_values,[{id:7,type:'user'}]);assert.deepEqual(menus[1].components[0].channel_types,['text','voice']);
rejects([{type:1,components:[{type:6,custom_id:'r',options:[]}]}],/cannot have options/);
rejects([{type:1,components:[{type:5,custom_id:'r',channel_types:['text']}]}],/only works on channel selects/);
rejects([{type:1,components:[{type:5,custom_id:'r'},{type:5,custom_id:'q'}]}],/exactly one component/);
const pair=[{label:'Europe',value:'eu'},{label:'North America',value:'na'}],field=(label,component)=>({type:18,label,component});
const wide=validateModal({custom_id:'w',title:'All fields',components:[{type:10,content:'Hello'},field('Region',{type:21,custom_id:'region',options:pair}),field('Days',{type:22,custom_id:'days',options:pair,required:false}),field('Remind',{type:23,custom_id:'remind'}),field('Who',{type:5,custom_id:'who',required:false})]});
assert.deepEqual(validateModalSubmission(wide,{region:'eu',remind:true}),{region:'eu',days:[],remind:true,who:[]});
assert.throws(()=>validateModalSubmission(wide,{}),/Region is required/);assert.throws(()=>validateModalSubmission(wide,{region:'xx'}),/invalid choice/);assert.throws(()=>validateModalSubmission(wide,{region:['eu','na']}),/up to 1/);
assert.throws(()=>validateModal({custom_id:'w',title:'T',components:[{type:10,content:'Only words'}]}),/at least one field/);
assert.throws(()=>validateModal({custom_id:'w',title:'T',components:[field('A',{type:23,custom_id:'a'}),field('B',{type:23,custom_id:'a'})]}),/used more than once/);
console.log('Component, modal and allowed_mentions validation pass.');

// ---- 2. A real server
const root=process.cwd(),fixtureRoot=path.join(root,'developer-test-fixtures');await fs.mkdir(fixtureRoot,{recursive:true});
const fixture=await fs.mkdtemp(path.join(fixtureRoot,'mooted-developer-')),port=Number(process.env.BOT_INTERACTION_TEST_PORT||4197),origin=`http://127.0.0.1:${port}`;let server;const sockets=[];
async function cleanup(){for(const socket of sockets)socket.terminate();if(server&&server.exitCode===null){const exited=new Promise(resolve=>server.once('exit',resolve));server.kill();await exited}const resolved=path.resolve(fixture);if(path.dirname(resolved)!==path.resolve(fixtureRoot)||!path.basename(resolved).startsWith('mooted-developer-'))throw Error('Unexpected test directory');await new Promise(resolve=>setTimeout(resolve,300));await fs.rm(resolved,{recursive:true,force:true,maxRetries:5,retryDelay:200}).catch(()=>{})}
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
try{
 for(const file of ['index.html','server.js','package.json'])await fs.copyFile(path.join(root,file),path.join(fixture,file));
 for(const directory of ['src','scripts','content','status'])await fs.cp(path.join(root,directory),path.join(fixture,directory),{recursive:true}).catch(error=>{if(error.code!=='ENOENT')throw error});
 server=spawn(process.execPath,['server.js'],{cwd:fixture,env:{...process.env,PORT:String(port),NODE_ENV:'test'},windowsHide:true,stdio:['ignore','pipe','pipe']});
 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Test server startup timed out')),20000);server.once('exit',code=>{clearTimeout(timer);reject(Error('Test server exited: '+code))});server.stdout.on('data',data=>{if(String(data).includes('server listening')){clearTimeout(timer);resolve()}});server.stderr.on('data',data=>process.stderr.write(data))});
 const dbFile=path.join(fixture,'data','mooted.db'),sql=(fn)=>{const db=new Database(dbFile);try{return fn(db)}finally{db.close()}};

 const raw=(url,options={})=>fetch(origin+url,{redirect:'manual',...options});
 async function account(email,username){const columns=sql(db=>new Set(db.prepare('PRAGMA table_info(users)').all().map(column=>column.name)));const row={email,username,display_name:username,password_hash:(await import('bcryptjs')).default.hashSync('interaction-test-123',10),birthday:'2000-01-01'};if(columns.has('public_id'))row.public_id=String(100000000000+crypto.randomInt(1,899999999999));if(columns.has('email_verified_at'))row.email_verified_at=new Date().toISOString();sql(db=>db.prepare(`INSERT INTO users(${Object.keys(row).join(',')}) VALUES(${Object.keys(row).map(()=>'?').join(',')})`).run(...Object.values(row)));const response=await raw('/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:'interaction-test-123'})});assert.equal(response.status,200,await response.clone().text());const cookie=response.headers.get('set-cookie').split(';')[0];const me=(await (await raw('/api/me',{headers:{Cookie:cookie}})).json()).user;return {cookie,id:me.id,publicId:String(me.publicId)}}
 const session=async(who,url,method='GET',values,expected)=>{const response=await raw(url,{method,headers:{Cookie:who.cookie,...(values!==undefined?{'Content-Type':'application/json'}:{})},...(values!==undefined?{body:JSON.stringify(values)}:{})});const text=await response.text();if(expected!==undefined)assert.equal(response.status,expected,`${method} ${url} -> ${response.status}: ${text.slice(0,300)}`);else if(!response.ok)throw Error(`${method} ${url} -> ${response.status}: ${text.slice(0,300)}`);return text?JSON.parse(text):null};
 const owner=await account('interaction-owner@example.test','interactionowner'),sam=await account('interaction-sam@example.test','sam'),alex=await account('interaction-alex@example.test','alex'),stranger=await account('interaction-stranger@example.test','stranger');
 async function makeBot(name){const app=(await session(owner,'/api/developer/applications','POST',{name})).application;await session(owner,`/api/developer/applications/${app.id}/bot`,'POST',{});await session(owner,`/api/developer/applications/${app.id}/bot`,'PATCH',{messageContent:true,membersIntent:true});const {token}=await session(owner,`/api/developer/applications/${app.id}/bot/token`,'POST',{});return {app,token}}
 const botA=await makeBot('Dropmark'),botB=await makeBot('Other bot');
 const community=(await session(owner,'/api/communities','POST',{name:'Scrims'})).community;
 const detail=await session(owner,'/api/communities/'+community.id),general=detail.channels.find(channel=>channel.kind==='text');
 const grantAll=(await session(owner,'/api/bot-install/'+botA.app.id)).permissions.filter(key=>key!=='administrator');
 for(const bot of [botA,botB])await session(owner,'/api/bot-install/'+bot.app.id,'POST',{communityId:community.id,permissions:grantAll});
 for(const person of [sam,alex])await session(person,'/api/communities/join','POST',{invite:community.inviteCode});

 const call=async(bot,url,{method='GET',body}={})=>{const response=await raw('/api/v1'+url,{method,headers:{Authorization:'Bot '+bot.token,...(body!==undefined?{'Content-Type':'application/json'}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});const text=await response.text();return {status:response.status,headers:response.headers,data:text?JSON.parse(text):null}};
 const ok=async(bot,url,options,status)=>{const result=await call(bot,url,options);assert.equal(result.status,status??(options?.method==='POST'?201:options?.method==='DELETE'||options?.method==='PUT'?204:200),`${options?.method||'GET'} ${url}: ${JSON.stringify(result.data)}`);return result.data};
 const me=await ok(botA,'/users/@me'),meB=await ok(botB,'/users/@me');
 // Long-polls the gateway until an event matches (never waits the full 25 seconds).
 const cursors=new Map();for(const bot of [botA,botB])cursors.set(bot,(await ok(bot,'/gateway')).cursor);
 async function nextEvent(bot,match,timeout=8000){const deadline=Date.now()+timeout;while(Date.now()<deadline){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),Math.max(100,deadline-Date.now()));try{const response=await raw('/api/v1/gateway/events?after='+cursors.get(bot),{headers:{Authorization:'Bot '+bot.token},signal:controller.signal});const data=await response.json();cursors.set(bot,data.cursor);const found=data.events.find(event=>match(event));if(found)return found}catch(error){if(error.name!=='AbortError')throw error}finally{clearTimeout(timer)}}throw Error('Expected gateway event did not arrive')}
 const connect=async who=>{const socket=new WebSocket(`ws://127.0.0.1:${port}/ws`,{headers:{Cookie:who.cookie}});sockets.push(socket);const messages=[];socket.on('message',data=>messages.push(JSON.parse(String(data))));await once(socket,'open');return messages};
 const samLive=await connect(sam),alexLive=await connect(alex);
 const waitFor=async(list,match,timeout=4000)=>{const deadline=Date.now()+timeout;while(Date.now()<deadline){const found=list.find(match);if(found)return found;await pause(50)}throw Error('Expected live message did not arrive')};

 // ---- 3. Components on messages, validation over HTTP
 assert.match((await call(botA,`/channels/${general.id}/messages`,{method:'POST',body:{content:'Bad',components:[{type:1,components:[{type:2,style:5,label:'x',custom_id:'nope',url:'https://example.com'}]}]}})).data.error,/cannot have a custom_id/);
 assert.match((await call(botA,`/channels/${general.id}/messages`,{method:'POST',body:{components:[{type:1,components:[button('a')]}]}})).data.error,/also need content or embeds/);
 const row=[{type:1,components:[button('reg:abc123',{label:'Register',emoji:{name:'✅'}}),{type:2,style:5,label:'Open dropmap',url:'https://mooted.dropmark.xyz/42/abc/dropmap'}]},{type:1,components:[{type:3,custom_id:'pick:abc123',placeholder:'Choose',options:[{label:'Cup #1',value:'t1'},{label:'Cup #2',value:'t2'}]}]}];
 const posted=await ok(botA,`/channels/${general.id}/messages`,{method:'POST',body:{content:'Cup #1 starts at 20:00.',components:row}});
 assert.equal(posted.components.length,2);assert.equal(posted.author.publicId,me.publicId);assert.match(posted.author.avatarUrl,/^(https?:\/\/|$)/);
 const humanView=await session(sam,`/api/channels/${general.id}/messages?latest=1`);assert.deepEqual(humanView.messages.find(item=>item.id===posted.id).components,posted.components,'clients receive components');
 const kept=await ok(botA,`/channels/${general.id}/messages/${posted.id}`,{method:'PATCH',body:{content:'Cup #1 starts at 20:30.'}});assert.equal(kept.components.length,2,'leaving components out keeps them');
 assert.equal((await ok(botA,`/channels/${general.id}/messages/${posted.id}`)).content,'Cup #1 starts at 20:30.','single message lookup');
 console.log('Components: stored, returned everywhere, kept on edit, and validated with clear errors.');

 // ---- 4. A button press reaches only the bot that owns the message
 await session(sam,'/api/interactions/components','POST',{messageId:posted.id,customId:'nope'},404);
 await session(sam,'/api/interactions/components','POST',{messageId:posted.id,customId:'pick:abc123',values:['t9']},400);
 const press=await session(sam,'/api/interactions/components','POST',{messageId:posted.id,customId:'reg:abc123'},201);
 const pressed=await nextEvent(botA,event=>event.type==='INTERACTION_CREATE'&&event.data.id===press.id);
 assert.equal(pressed.data.type,'MESSAGE_COMPONENT');assert.equal(pressed.data.customId,'reg:abc123');assert.equal(pressed.data.componentType,2);assert.deepEqual(pressed.data.values,[]);
 assert.equal(pressed.data.communityId,community.id);assert.equal(pressed.data.dm,false);assert.equal(pressed.data.user.id,sam.id);assert.equal(pressed.data.user.publicId,sam.publicId);
 assert.ok(Array.isArray(pressed.data.member.roleIds)&&pressed.data.member.permissions.includes('viewChannel')&&pressed.data.member.owner===false);
 assert.equal(pressed.data.message.id,posted.id);assert.equal(pressed.data.message.components.length,2);
 assert.equal(sql(db=>db.prepare("SELECT COUNT(*) AS n FROM bot_events WHERE application_id=? AND type='INTERACTION_CREATE'").get(botB.app.id).n),0,'other bots never receive the interaction');
 assert.equal((await call(botB,`/interactions/${press.id}/response`,{method:'POST',body:{content:'Not mine'}})).status,404,'other bots cannot answer it');
 console.log('Button press: delivered with user, member and message to the owning bot only.');

 // ---- 5. Ephemeral replies, follow-ups and the request budget
 const before=Number((await call(botA,'/users/@me')).headers.get('x-ratelimit-remaining'));
 const reply=await call(botA,`/interactions/${press.id}/response`,{method:'POST',body:{type:'reply',ephemeral:true,content:'You are registered! Secret code 4471.',components:[{type:1,components:[button('unreg:abc123',{label:'Unregister',style:4})]}]}});
 assert.equal(reply.status,201,JSON.stringify(reply.data));assert.equal(reply.data.ephemeral,true);assert.equal(reply.headers.get('x-ratelimit-limit'),null);assert.equal(reply.headers.get('x-ratelimit-scope'),'interaction');
 assert.equal((await call(botA,`/interactions/${press.id}/response`,{method:'POST',body:{content:'Twice'}})).status,409,'one initial response');
 const live=await waitFor(samLive,message=>message.type==='ephemeral-message'&&message.message.id===reply.data.id);assert.equal(live.message.content,'You are registered! Secret code 4471.');
 await waitFor(samLive,message=>message.type==='interaction-ack'&&message.interactionId===press.id);
 const follow=await ok(botA,`/interactions/${press.id}/followups`,{method:'POST',body:{content:'Follow-up 4471',ephemeral:true}});
 await ok(botA,`/interactions/${press.id}/followups/${follow.id}`,{method:'PATCH',body:{content:'Edited follow-up 4471'}});
 await ok(botA,`/interactions/${press.id}/response`,{method:'PATCH',body:{content:'Still registered 4471'}});
 const publicFollow=await ok(botA,`/interactions/${press.id}/followups`,{method:'POST',body:{content:'Public follow-up'}});assert.equal(publicFollow.ephemeral,undefined);
 await ok(botA,`/interactions/${press.id}/followups/${publicFollow.id}`,{method:'DELETE'});
 const after=Number((await call(botA,'/users/@me')).headers.get('x-ratelimit-remaining'));
 assert.equal(after,before-1,'six interaction calls did not touch the REST budget');
 await pause(300);
 assert.equal(alexLive.some(message=>JSON.stringify(message).includes('4471')),false,'other members never receive ephemeral messages live');
 for(const who of [sam,alex,owner]){const history=await session(who,`/api/channels/${general.id}/messages?latest=1`);assert.equal(JSON.stringify(history).includes('4471'),false,'ephemeral messages are not in anyone’s history')}
 assert.equal(JSON.stringify(await ok(botA,`/channels/${general.id}/messages?limit=50`)).includes('4471'),false,'nor in the bot API history');
 assert.equal(sql(db=>db.prepare("SELECT COUNT(*) AS n FROM bot_events WHERE payload LIKE '%4471%'").get().n),0,'nor in gateway events');
 // Components on the ephemeral message produce normal interactions for the presser.
 await session(alex,'/api/interactions/components','POST',{source:'ephemeral',messageId:reply.data.id,customId:'unreg:abc123'},404);
 const unreg=await session(sam,'/api/interactions/components','POST',{source:'ephemeral',messageId:reply.data.id,customId:'unreg:abc123'},201);
 const unregEvent=await nextEvent(botA,event=>event.type==='INTERACTION_CREATE'&&event.data.id===unreg.id);assert.equal(unregEvent.data.message.id,reply.data.id);
 const updated=await ok(botA,`/interactions/${unreg.id}/response`,{method:'POST',body:{type:'update',content:'Unregistered.',components:[]}},200);assert.equal(updated.content,'Unregistered.');
 await waitFor(samLive,message=>message.type==='ephemeral-message'&&message.message.id===reply.data.id&&message.message.content==='Unregistered.');
 await ok(botA,`/interactions/${press.id}/response`,{method:'DELETE'});await waitFor(samLive,message=>message.type==='ephemeral-message-deleted'&&message.id===reply.data.id);
 console.log('Ephemeral messages: only the invoker sees them (live, history, events), they can be updated and deleted, and interaction calls skip the REST budget.');

 // ---- 6. Slash commands answered ephemerally do not post the command publicly
 await ok(botA,'/applications/@me/commands',{method:'PUT',body:{commands:[{name:'fills',description:'Request fills'},{name:'secret',description:'Private answer'}]}},200);
 const {commands}=await session(sam,`/api/channels/${general.id}/application-commands`);
 assert.ok(commands.some(command=>command.applicationId===botA.app.id&&command.name==='secret'&&command.description==='Private answer'&&Object.hasOwn(command,'applicationIconUrl')));
 const secret=await session(sam,`/api/channels/${general.id}/interactions`,'POST',{applicationId:botA.app.id,name:'secret',arguments:'quiet-9182'},201);
 const secretEvent=await nextEvent(botA,event=>event.type==='INTERACTION_CREATE'&&event.data.id===secret.id);assert.equal(secretEvent.data.type,'APPLICATION_COMMAND');assert.equal(secretEvent.data.name,'secret');assert.equal(secretEvent.data.member.owner,false);
 await ok(botA,`/channels/${general.id}/messages`,{method:'POST',body:{content:'Posted before the answer'}});
 await ok(botA,`/interactions/${secret.id}/response`,{method:'POST',body:{type:'defer',ephemeral:true}});
 await ok(botA,`/interactions/${secret.id}/response`,{method:'PATCH',body:{content:'Only for you'}});
 const secretReply=(await waitFor(samLive,message=>message.type==='ephemeral-message'&&message.message.content==='Only for you')).message;
 assert.equal(secretReply.interactionName,'secret');assert.equal(secretReply.interactionUserId,sam.id);assert.ok(secretReply.interactionDisplayName);
 assert.equal(samLive.some(message=>message.type==='ephemeral-message'&&message.message.content.startsWith('/secret')),false,'the command is not a message of its own');
 const early=(await session(sam,`/api/channels/${general.id}/messages?latest=1`)).messages.find(message=>message.content==='Posted before the answer');assert.ok(secretReply.afterMessageId<early.id,'the reply belongs above what the bot posted first');
 assert.equal(JSON.stringify(await session(alex,`/api/channels/${general.id}/messages?latest=1`)).includes('quiet-9182'),false,'the command is not posted publicly');
 console.log('Slash commands: ephemeral and deferred responses keep the command private.');

 // ---- 7. Modals
 await pause(2100); // members may run one command per channel every two seconds
 const fills=await session(sam,`/api/channels/${general.id}/interactions`,'POST',{applicationId:botA.app.id,name:'fills',arguments:''},201);
 await nextEvent(botA,event=>event.type==='INTERACTION_CREATE'&&event.data.id===fills.id);
 assert.equal((await call(botA,`/interactions/${fills.id}/response`,{method:'POST',body:{type:'modal',custom_id:'fills:abc123',title:'T'.repeat(46),components:[]}})).status,400);
 await ok(botA,`/interactions/${fills.id}/response`,{method:'POST',body:{type:'modal',custom_id:'fills:abc123',title:'Open fill requests',components:[{type:1,components:[{type:4,custom_id:'count',label:'How many teams?',style:1,required:true,min_length:1,max_length:3}]}]}},204);
 const opened=await waitFor(samLive,message=>message.type==='interaction-modal'&&message.interactionId===fills.id);assert.equal(opened.modal.title,'Open fill requests');assert.ok(typeof opened.app==='string'&&opened.app.length>0,'the modal names the app that sent it');
 await session(alex,`/api/interactions/${fills.id}/modal`,'POST',{fields:{count:'3'}},404);
 await session(sam,`/api/interactions/${fills.id}/modal`,'POST',{fields:{count:''}},400);
 await session(sam,`/api/interactions/${fills.id}/modal`,'POST',{fields:{count:'1234'}},400);
 const submitted=await session(sam,`/api/interactions/${fills.id}/modal`,'POST',{fields:{count:'3'}},201);
 await session(sam,`/api/interactions/${fills.id}/modal`,'POST',{fields:{count:'3'}},404);
 const submitEvent=await nextEvent(botA,event=>event.type==='INTERACTION_CREATE'&&event.data.id===submitted.id);
 assert.equal(submitEvent.data.type,'MODAL_SUBMIT');assert.equal(submitEvent.data.customId,'fills:abc123');assert.deepEqual(submitEvent.data.fields,{count:'3'});
 assert.equal((await call(botA,`/interactions/${submitted.id}/response`,{method:'POST',body:{type:'modal',custom_id:'x',title:'x',components:[{type:1,components:[{type:4,custom_id:'a',label:'A'}]}]}})).status,400,'no modal in response to a modal');
 await ok(botA,`/interactions/${submitted.id}/response`,{method:'POST',body:{content:'Looking for 3 teams.'}});
 console.log('Modals: opened for the invoker only, validated on the server, submitted fields reach the bot once.');

 // ---- 7b. Menus of people, roles and channels, the newer modal fields, and suggestions
 const hidden=await ok(botA,`/communities/${community.id}/channels`,{method:'POST',body:{name:'hidden-plans',private:true}},201);
 const crew=await ok(botA,`/communities/${community.id}/roles`,{method:'POST',body:{name:'Crew'}});
 const picker=await ok(botA,`/channels/${general.id}/messages`,{method:'POST',body:{content:'Pick',components:[{type:1,components:[{type:5,custom_id:'who',max_values:2}]},{type:1,components:[{type:6,custom_id:'role'}]},{type:1,components:[{type:8,custom_id:'where'}]}]}});
 const choices=(who,customId,query='')=>session(who,'/api/interactions/options','POST',{source:'channel',messageId:picker.id,customId,query});
 assert.deepEqual((await choices(sam,'who','alex')).options.map(item=>item.id),[alex.id]);assert.equal((await choices(sam,'who','stranger')).options.length,0,'only members are offered');
 assert.ok(!(await choices(sam,'role')).options.some(item=>item.name==='@everyone'));
 const channelNames=(await choices(sam,'where')).options.map(item=>item.name);assert.ok(channelNames.includes(general.name)&&!channelNames.includes('hidden-plans'),'hidden channels are not offered');
 await session(stranger,'/api/interactions/options','POST',{source:'channel',messageId:picker.id,customId:'who',query:''},404);
 const pick=(customId,values,status)=>session(sam,'/api/interactions/components','POST',{source:'channel',messageId:picker.id,customId,values},status);
 await pick('where',[hidden.id],400);await pick('who',[stranger.id],400);await pick('who',[sam.id,alex.id,me.id],400);await pause(1100);
 const chosen=await pick('who',[alex.id],201),chosenEvent=await nextEvent(botA,event=>event.data.id===chosen.id);
 assert.deepEqual(chosenEvent.data.values,[alex.id]);assert.equal(chosenEvent.data.componentType,5);assert.equal(chosenEvent.data.resolved.users[alex.id].id,alex.id);
 await ok(botA,`/interactions/${chosen.id}/response`,{method:'POST',body:{type:'modal',custom_id:'signup',title:'Sign up',components:[{type:10,content:'Welcome'},field('Name',{type:4,custom_id:'name',max_length:20}),field('Region',{type:21,custom_id:'region',options:pair}),field('Role',{type:6,custom_id:'role'}),field('Remind me',{type:23,custom_id:'remind'})]}},204);
 await waitFor(samLive,message=>message.type==='interaction-modal'&&message.interactionId===chosen.id);
 assert.ok((await session(sam,'/api/interactions/options','POST',{interactionId:chosen.id,customId:'role',query:'crew'})).options.some(item=>item.id===crew.id));
 await session(alex,'/api/interactions/options','POST',{interactionId:chosen.id,customId:'role',query:''},404);
 const send=(fields,status)=>session(sam,`/api/interactions/${chosen.id}/modal`,'POST',{fields},status);
 await send({name:'Sam',region:'eu',role:[999999]},400);await send({name:'Sam',role:[crew.id]},400);
 const signed=await send({name:'Sam',region:'eu',role:[crew.id],remind:true},201),signedEvent=await nextEvent(botA,event=>event.data.id===signed.id);
 assert.deepEqual(signedEvent.data.fields,{name:'Sam',region:'eu',role:[crew.id],remind:true});assert.equal(signedEvent.data.resolved.roles[crew.id].name,'Crew');
 await ok(botA,`/interactions/${signed.id}/response`,{method:'POST',body:{content:'Done',ephemeral:true}});
 await ok(botA,'/applications/@me/commands',{method:'PUT',body:{commands:[{name:'fills',description:'Request fills'},{name:'secret',description:'Private answer'},{name:'cup',description:'Join',options:[{name:'cup',description:'Which',type:'string',required:true,autocomplete:true},{name:'size',description:'Size',type:'integer'}]}]}},200);
 const suggest=(who,focused,status)=>session(who,`/api/channels/${general.id}/autocomplete`,'POST',{applicationId:botA.app.id,name:'cup',arguments:'',focused,value:'win',options:{size:'4'}},status);
 await suggest(sam,'size',400);await suggest(stranger,'cup',403);
 const typing=await suggest(sam,'cup',201),startedAt=Date.now(),typingEvent=await nextEvent(botA,event=>event.data.id===typing.id);assert.ok(Date.now()-startedAt<1500);
 assert.equal(typingEvent.data.type,'AUTOCOMPLETE');assert.deepEqual(typingEvent.data.focused,{name:'cup',type:'string',value:'win'});assert.equal(typingEvent.data.options.size,4);
 const answer=(body,status)=>ok(botA,`/interactions/${typing.id}/response`,{method:'POST',body},status);
 await answer({content:'No'},400);await answer({type:'autocomplete',choices:[{name:'Bad',value:5}]},400);
 await answer({type:'autocomplete',choices:[{name:'Winter Cup',value:'winter'}]},204);
 assert.deepEqual((await waitFor(samLive,message=>message.type==='interaction-choices'&&message.interactionId===typing.id)).choices,[{name:'Winter Cup',value:'winter'}]);
 assert.equal(alexLive.some(message=>message.type==='interaction-choices'),false);
 await ok(botA,`/channels/${hidden.id}`,{method:'DELETE'});await ok(botA,`/communities/${community.id}/roles/${crew.id}`,{method:'DELETE'});
 console.log('Menus of people, roles and channels, wider modals and suggestions: only what the member may see, only to that member.');

 // ---- 8. Member overwrites beat role overwrites; categories hide with their channels
 const players=await ok(botA,`/communities/${community.id}/roles`,{method:'POST',body:{name:'Players',color:'#447fd8',permissions:{viewChannel:true}}});
 for(const person of [sam,alex])await ok(botA,`/communities/${community.id}/members/${person.id}/roles/${players.id}`,{method:'PUT'});
 const info=await ok(botA,`/communities/${community.id}`);assert.equal(info.ownerId,detail.community.ownerId??info.ownerId);assert.ok(info.everyoneRoleId);assert.equal(info.memberCount,5);
 const lobby=await ok(botA,`/communities/${community.id}/channels`,{method:'POST',body:{name:'lobby-1',position:0,permissionOverwrites:[{id:info.everyoneRoleId,type:'role',deny:['viewChannel']},{id:players.id,type:'role',allow:['viewChannel','readHistory']},{id:me.id,type:'member',allow:['viewChannel','sendMessages','readHistory']}]}});
 assert.equal(lobby.position,0,'position 0 puts the channel at the top');
 assert.equal((await call(botA,`/communities/${community.id}/channels`,{method:'POST',body:{name:'bad',permissionOverwrites:[{id:info.everyoneRoleId,type:'role',deny:['flyAway']}]}})).status,400,'unknown permission names are rejected');
 const visible=async who=>(await session(who,'/api/communities/'+community.id)).channels.map(channel=>channel.id);
 assert.ok((await visible(sam)).includes(lobby.id)&&(await visible(alex)).includes(lobby.id),'the Players role can see the lobby');
 samLive.length=0;
 await ok(botA,`/channels/${lobby.id}/permissions/member/${sam.id}`,{method:'PUT',body:{deny:['viewChannel']}});
 await waitFor(samLive,message=>message.type==='communities-updated');
 assert.equal((await visible(sam)).includes(lobby.id),false,'a member overwrite hides the channel although the role allows it');
 assert.ok((await visible(alex)).includes(lobby.id),'other members keep access');
 await session(sam,`/api/channels/${lobby.id}/messages`,'GET',undefined,404);
 const channelInfo=await ok(botA,`/channels/${lobby.id}`);assert.ok(channelInfo.permissionOverwrites.some(item=>item.type==='member'&&item.id===sam.id&&item.deny.includes('viewChannel')));
 assert.ok(sql(db=>db.prepare("SELECT 1 FROM community_audit_log WHERE community_id=? AND action='CHANNEL_PERMISSIONS_UPDATE' AND actor_id=?").get(community.id,me.id)),'overwrite changes are in the audit log as the bot');
 await ok(botA,`/channels/${lobby.id}/permissions/member/${sam.id}`,{method:'DELETE'});assert.ok((await visible(sam)).includes(lobby.id));
 // Private channels the short way: only the people and roles named, the bot, the owner and administrators.
 const channelsUrl=`/communities/${community.id}/channels`,openTicket=body=>call(botA,channelsUrl,{method:'POST',body:{name:'ticket',...body}}),sees=async(who,id)=>(await visible(who)).includes(id);
 const ticket=await ok(botA,channelsUrl,{method:'POST',body:{name:'ticket-sam',private:true,allowedUsers:[sam.id]}});
 assert.equal(ticket.private,true);assert.equal(await sees(sam,ticket.id),true);assert.equal(await sees(alex,ticket.id),false,'nobody else sees a private channel');
 await session(alex,`/api/channels/${ticket.id}/messages`,'GET',undefined,404);await session(alex,`/api/channels/${ticket.id}/messages`,'POST',{content:'hi'},403);
 await ok(botA,`/channels/${ticket.id}/messages`,{method:'POST',body:{content:'How can we help?'}});
 assert.equal((await ok(botA,`/channels/${ticket.id}`)).private,true);assert.equal((await ok(botA,channelsUrl)).channels.find(item=>item.id===ticket.id).private,true);
 await ok(botA,`/channels/${ticket.id}`,{method:'PATCH',body:{private:true,allowedUsers:[alex.id]}});assert.ok(await sees(sam,ticket.id)&&await sees(alex,ticket.id),'adding someone keeps the others');
 await ok(botA,`/channels/${ticket.id}/permissions/member/${sam.id}`,{method:'DELETE'});assert.equal(await sees(sam,ticket.id),false,'removing someone hides it from them');
 assert.equal((await ok(botA,`/channels/${ticket.id}`,{method:'PATCH',body:{private:false}})).private,false);assert.equal(await sees(sam,ticket.id),true);
 assert.equal((await ok(botA,`/channels/${ticket.id}`,{method:'PATCH',body:{private:true}})).private,true);assert.equal(await sees(sam,ticket.id),false);
 const staffTicket=await ok(botA,channelsUrl,{method:'POST',body:{name:'ticket-role',private:true,allowedRoles:[players.id]}});assert.equal(await sees(sam,staffTicket.id),true);
 const channelCount=(await ok(botA,channelsUrl)).channels.length;
 for(const body of [{permission_overwrites:[]},{is_private:true},{private:'yes'},{allowedUsers:[sam.id]},{private:false,allowedUsers:[sam.id]},{private:true,permissionOverwrites:[]},{private:true,allowedUsers:[99999999]},{private:true,allowedUsers:sam.id},{private:true,allowedRoles:[info.everyoneRoleId]},{private:true,allowedRoles:[99999999]}])assert.equal((await openTicket(body)).status,400,JSON.stringify(body));
 assert.equal((await ok(botA,channelsUrl)).channels.length,channelCount,'a refused request never leaves a public channel behind');
 for(const id of [ticket.id,staffTicket.id])await ok(botA,`/channels/${id}`,{method:'DELETE'});
 console.log('Private channels: created, extended, reopened and refused correctly.');
 const category=await ok(botA,`/communities/${community.id}/categories`,{method:'POST',body:{name:'Lobbies',permissionOverwrites:[{id:info.everyoneRoleId,type:'role',deny:['viewChannel']},{id:me.id,type:'member',allow:['viewChannel']}]}});
 const inside=await ok(botA,`/communities/${community.id}/channels`,{method:'POST',body:{name:'lobby-2',categoryId:category.id}});
 assert.ok(inside.permissionOverwrites.some(item=>item.type==='role'&&item.deny.includes('viewChannel')),'channels created in a category copy its overwrites');
 const categories=async who=>(await session(who,'/api/communities/'+community.id)).categories.map(item=>item.id);
 assert.equal((await categories(sam)).includes(category.id),false,'the category is hidden with its channels');
 await ok(botA,`/communities/${community.id}/categories/${category.id}/permissions/member/${sam.id}`,{method:'PUT',body:{allow:['viewChannel']}});
 assert.ok((await visible(sam)).includes(inside.id),'a channel that matches its category follows the change');
 await ok(botA,`/communities/${community.id}/categories/${category.id}/permissions/member/${sam.id}`,{method:'DELETE'});assert.equal((await visible(sam)).includes(inside.id),false);
 await ok(botA,`/channels/${inside.id}/permissions/member/${sam.id}`,{method:'PUT',body:{deny:['viewChannel']}});
 await ok(botA,`/communities/${community.id}/categories/${category.id}/permissions/member/${sam.id}`,{method:'PUT',body:{allow:['viewChannel']}});
 assert.equal((await categories(sam)).includes(category.id),false,'a category with no visible channels stays hidden');
 await ok(botA,`/channels/${inside.id}/permissions/member/${sam.id}`,{method:'PUT',body:{allow:['viewChannel']}});
 assert.ok((await categories(sam)).includes(category.id),'the category appears once a channel in it is visible');
 await ok(botA,`/communities/${community.id}/categories/${category.id}/permissions/member/${sam.id}`,{method:'PUT',body:{deny:['viewChannel']}});
 assert.equal((await categories(sam)).includes(category.id),false,'the category’s own overwrite hides the heading');
 assert.equal((await categories(owner)).includes(category.id),true,'owners still see it');
 console.log('Permission overwrites: member overwrites win over roles, live updates fire, categories hide with their channels and their own overwrites.');

 // ---- 9. allowed_mentions and role mentions
 const mentionCount=async(who,channelId)=>(await session(who,'/api/communities/'+community.id)).channels.find(channel=>channel.id===channelId).mentionCount;
 await session(sam,`/api/channels/${general.id}/read`,'PUT',{});await session(alex,`/api/channels/${general.id}/read`,'PUT',{});
 await ok(botA,`/channels/${general.id}/messages`,{method:'POST',body:{content:`<@${sam.id}> and <@&${players.id}> check in`,allowed_mentions:{parse:[]}}});
 assert.equal(await mentionCount(sam,general.id),0,'parse [] notifies nobody');
 assert.equal((await session(sam,'/api/inbox?tab=mentions')).items.length,0,'and puts nothing in the mentions inbox');
 const pinged=await ok(botA,`/channels/${general.id}/messages`,{method:'POST',body:{content:`<@${sam.publicId}> and <@${alex.id}>`,allowed_mentions:{users:[sam.id]}}});
 assert.deepEqual(pinged.mentions.map(user=>user.id).sort(),[sam.id,alex.id].sort(),'mentions resolve both <@publicId> and <@id>');
 assert.equal(await mentionCount(sam,general.id),1,'listed users are notified');assert.equal(await mentionCount(alex,general.id),0,'unlisted users are not');
 await session(sam,`/api/channels/${general.id}/messages`,'POST',{content:`<@&${players.id}> anyone?`},403);
 const mentionEvent=await nextEvent(botA,event=>event.type==='MESSAGE_CREATE'&&event.data.id===pinged.id);assert.equal(mentionEvent.data.mentions.length,2);assert.ok(Array.isArray(mentionEvent.data.components));
 console.log('allowed_mentions: parse [] notifies nobody and lists notify only the listed people; role mentions follow mention permissions.');

 // ---- 10. Lookups
 assert.equal((await ok(botA,`/users/${sam.publicId}`)).id,sam.id,'users resolve by public ID');
 assert.equal((await call(botA,`/users/${stranger.id}`)).status,404,'users who share no community are hidden');
 const member=await ok(botA,`/communities/${community.id}/members/${sam.id}`);assert.deepEqual(member.roleIds,[players.id]);assert.equal(member.owner,false);assert.ok(member.permissions.includes('viewChannel'));
 assert.equal((await ok(botA,`/communities/${community.id}/members/${sam.publicId}`)).id,sam.id);
 assert.equal((await call(botA,`/communities/${community.id}/members/${stranger.id}`)).status,404);
 const listed=await ok(botA,`/communities/${community.id}/members?ids=${sam.id},${alex.publicId}`);assert.deepEqual(listed.members.map(item=>item.id).sort(),[sam.id,alex.id].sort());assert.ok(listed.members.every(item=>Array.isArray(item.roleIds)&&'publicId' in item));
 const roles=await ok(botA,`/communities/${community.id}/roles`);assert.ok(roles.roles.some(role=>role.everyone));assert.ok(roles.roles.some(role=>role.managed));
 console.log('Lookups: community, member, user (by ID or public ID), filtered member lists and role flags pass.');

 // ---- 11. Direct messages from bots
 const dm=await ok(botA,`/users/${sam.id}/messages`,{method:'POST',body:{content:'Your team is registered.',components:[{type:1,components:[button('dm:confirm',{label:'Confirm'})]}]}});
 assert.equal(dm.dm,true);assert.ok(dm.channelId);
 const conversations=(await session(sam,'/api/dms')).conversations;assert.ok(conversations.some(item=>item.id===dm.channelId&&item.members.some(person=>person.id===me.id&&person.bot)),'the DM shows up with the bot');
 const dmPress=await session(sam,'/api/interactions/components','POST',{source:'dm',messageId:dm.id,customId:'dm:confirm'},201);
 const dmEvent=await nextEvent(botA,event=>event.type==='INTERACTION_CREATE'&&event.data.id===dmPress.id);assert.equal(dmEvent.data.dm,true);assert.equal(dmEvent.data.communityId,null);assert.equal(dmEvent.data.member,null);
 await ok(botA,`/interactions/${dmPress.id}/response`,{method:'POST',body:{type:'update',content:'Confirmed.',components:[]}},200);
 assert.equal((await ok(botA,`/users/${sam.id}/messages/${dm.id}`,{method:'PATCH',body:{content:'Confirmed!'}})).content,'Confirmed!');
 for(const target of [stranger.id,meB.id]){const refused=await call(botA,`/users/${target}/messages`,{method:'POST',body:{content:'hi'}});assert.equal(refused.status,403);assert.equal(refused.data.code,'CANNOT_DM')}
 await session(alex,'/api/blocks','POST',{userId:me.id}).catch(()=>sql(db=>db.prepare('INSERT INTO user_blocks(blocker_id,blocked_id) VALUES(?,?)').run(alex.id,me.id)));
 if(!sql(db=>db.prepare('SELECT 1 FROM user_blocks WHERE blocker_id=? AND blocked_id=?').get(alex.id,me.id)))sql(db=>db.prepare('INSERT INTO user_blocks(blocker_id,blocked_id) VALUES(?,?)').run(alex.id,me.id));
 assert.equal((await call(botA,`/users/${alex.id}/messages`,{method:'POST',body:{content:'hi'}})).data.code,'CANNOT_DM','blocked bots cannot DM');
 sql(db=>db.prepare('UPDATE users SET settings_json=? WHERE id=?').run(JSON.stringify({directMessages:'nobody'}),sam.id));
 assert.equal((await call(botA,`/users/${sam.id}/messages`,{method:'POST',body:{content:'hi'}})).data.code,'CANNOT_DM','privacy settings are respected');
 await ok(botA,`/users/${sam.id}/messages/${dm.id}`,{method:'DELETE'});
 console.log('Direct messages: delivered with components and DM interactions; CANNOT_DM for strangers, bots, blocks and privacy settings.');

 // ---- 12. Membership events and leaving
 await session(owner,`/api/communities/${community.id}/members/${alex.id}`,'DELETE',undefined,204);
 const kicked=await nextEvent(botA,event=>event.type==='MEMBER_REMOVE'&&event.data.userId===alex.id);assert.equal(kicked.data.reason,'kick');
 await ok(botA,`/communities/${community.id}/bans/${stranger.id}`,{method:'PUT',body:{reason:'Ban evasion'}});
 const banned=await nextEvent(botA,event=>event.type==='MEMBER_BAN_ADD'&&event.data.userId===stranger.id);assert.equal(banned.data.communityId,community.id,'MEMBER_BAN_ADD also covers people who were not a member');
 await ok(botA,`/communities/${community.id}/bans/${stranger.id}`,{method:'DELETE'});
 const profile=await ok(botA,`/communities/${community.id}/members/@me`,{method:'PATCH',body:{nickname:'Dropmark HQ',bio:'Scrims'}});assert.equal(profile.nickname,'Dropmark HQ');
 await ok(botB,`/communities/${community.id}/members/@me`,{method:'DELETE'});
 const left=await nextEvent(botB,event=>event.type==='COMMUNITY_DELETE');assert.equal(left.data.communityId,community.id);
 assert.equal((await call(botB,`/communities/${community.id}`)).status,404,'the bot is gone after leaving');
 // Installed with no permissions at all (permissions=0): the bot still gets what @everyone gives, like a member.
 await session(owner,'/api/bot-install/'+botB.app.id,'POST',{communityId:community.id,permissions:[]});
 const joined=await nextEvent(botB,event=>event.type==='COMMUNITY_CREATE');assert.equal(joined.data.ownerId,info.ownerId);
 let ownB=await ok(botB,`/communities/${community.id}/members/@me`);assert.deepEqual(joined.data.permissions,ownB.permissions,'COMMUNITY_CREATE reports the live role-derived permissions');
 assert.ok(ownB.permissions.includes('viewChannel')&&!ownB.permissions.includes('manageMessages')&&!ownB.permissions.includes('administrator'));
 console.log('Events: MEMBER_REMOVE reasons, MEMBER_BAN_ADD, COMMUNITY_DELETE on leave and COMMUNITY_CREATE on install pass.');

 // ---- 13. Permissions follow the bot's current roles, not what was ticked at install time
 const managedRoleId=ownB.roleIds[0];assert.ok(managedRoleId,'the bot has its installation role');
 const target=await session(sam,`/api/channels/${general.id}/messages`,'POST',{content:'Delete me if you can'},201);
 assert.equal((await call(botB,`/channels/${general.id}/messages/${target.id}`,{method:'DELETE'})).status,403,'no Manage Messages yet');
 assert.equal((await call(botB,`/channels/${general.id}`,{method:'PATCH',body:{topic:'Bot topic'}})).status,403,'no Manage Channels yet');
 // A second role with Manage Messages, given through the member PATCH API.
 const {id:modRoleId}=await session(owner,`/api/communities/${community.id}/roles`,'POST',{name:'Bot moderators'},201);
 await session(owner,`/api/roles/${modRoleId}`,'PATCH',{permissions:{manageMessages:true}},204);
 await session(owner,`/api/communities/${community.id}/members/${meB.id}`,'PATCH',{roleIds:[managedRoleId,modRoleId]},204);
 const moderated=await nextEvent(botB,event=>event.type==='COMMUNITY_CREATE'&&event.data.permissions.includes('manageMessages'));assert.equal(moderated.data.communityId,community.id);
 assert.ok((await ok(botB,'/communities')).communities.find(item=>item.communityId===community.id).permissions.includes('manageMessages'),'GET /communities shows the new permission');
 await ok(botB,`/channels/${general.id}/messages/${target.id}`,{method:'DELETE'});
 // Taking the role away takes the permission away on the next request.
 await session(owner,`/api/communities/${community.id}/members/${meB.id}`,'PATCH',{roleIds:[managedRoleId]},204);
 const second=await session(sam,`/api/channels/${general.id}/messages`,'POST',{content:'And this one'},201);
 assert.equal((await call(botB,`/channels/${general.id}/messages/${second.id}`,{method:'DELETE'})).status,403,'the role was removed');
 await nextEvent(botB,event=>event.type==='COMMUNITY_CREATE'&&!event.data.permissions.includes('manageMessages'));
 // Administrator on the bot's own installation role, edited through the role PATCH API.
 await session(owner,`/api/roles/${managedRoleId}`,'PATCH',{permissions:{administrator:true}},204);
 const promoted=await nextEvent(botB,event=>event.type==='COMMUNITY_CREATE'&&event.data.permissions.includes('administrator'));assert.ok(promoted.data.permissions.includes('manageChannels'));
 ownB=await ok(botB,`/communities/${community.id}/members/@me`);assert.ok(ownB.permissions.includes('administrator'));
 await ok(botB,`/channels/${general.id}/messages/${second.id}`,{method:'DELETE'});
 assert.equal((await ok(botB,`/channels/${general.id}`,{method:'PATCH',body:{topic:'Bot topic'}})).topic,'Bot topic');
 assert.equal(sql(db=>db.prepare("SELECT COUNT(*) AS n FROM bot_events WHERE application_id=? AND type='COMMUNITY_CREATE' AND id>?").get(botB.app.id,promoted.id).n),0,'one event per change, not one per role row');
 console.log('Permissions: a bot installed with none gains and loses them live through its roles (member and role PATCH), with COMMUNITY_CREATE on each change.');
 // ---- 14. Typed command options and per-command permissions
 const team=await ok(botA,`/communities/${community.id}/roles`,{method:'POST',body:{name:'Event Team',color:'#447fd8'}},201);
 await ok(botA,'/applications/@me/commands',{method:'PUT',body:{commands:[
  {name:'warn',description:'Warn a member',options:[{name:'user',description:'Who to warn',type:'user',required:true},{name:'points',description:'Warning points',type:'integer',minValue:1,maxValue:5},{name:'reason',description:'Why',type:'string'}]},
  {name:'join',description:'Join a team',options:[{name:'team',description:'Team role',type:'role',required:true}]},
  {name:'give',description:'Give a role',permission:'manageRoles',options:[{name:'role',description:'Role',type:'role',required:true},{name:'where',description:'Channel',type:'channel',required:true},{name:'loud',description:'Announce it',type:'boolean'}]}]}},200);
 assert.match((await call(botA,'/applications/@me/commands',{method:'PUT',body:{commands:[{name:'bad',description:'x',options:[{name:'a',description:'a',type:'string'},{name:'b',description:'b',type:'user',required:true}]}]}})).data.error,/required options must come before/);
 assert.match((await call(botA,'/applications/@me/commands',{method:'PUT',body:{commands:[{name:'bad',description:'x',permission:'fly'}]}})).data.error,/permission must be/);
 const samCommands=(await session(sam,`/api/channels/${general.id}/application-commands`)).commands.filter(command=>command.applicationId===botA.app.id);
 assert.deepEqual(samCommands.map(command=>command.name),['join','warn'],'commands with a permission are hidden from members without it');assert.equal(samCommands.find(command=>command.name==='warn').usage,'/warn <user> [points] [reason]');
 assert.ok((await session(owner,`/api/channels/${general.id}/application-commands`)).commands.some(command=>command.name==='give'),'members with the permission see the command');
 assert.equal((await session(sam,`/api/channels/${general.id}/interactions`,'POST',{applicationId:botA.app.id,name:'give',arguments:'Event Team'},403)).code,'MISSING_PERMISSIONS','the server refuses commands the member lacks the permission for');
 assert.match((await session(sam,`/api/channels/${general.id}/interactions`,'POST',{applicationId:botA.app.id,name:'warn',arguments:''},400)).error,/Missing user/);
 assert.match((await session(sam,`/api/channels/${general.id}/interactions`,'POST',{applicationId:botA.app.id,name:'warn',arguments:'nobody-here-123'},400)).error,/user must be a member/);

 await pause(2100);
 const warn=await session(sam,`/api/channels/${general.id}/interactions`,'POST',{applicationId:botA.app.id,name:'warn',arguments:`<@${sam.publicId}> "spamming links" in #general`},201);
 const warnEvent=await nextEvent(botA,event=>event.type==='INTERACTION_CREATE'&&event.data.id===warn.id);
 assert.deepEqual(warnEvent.data.options,{user:sam.id,reason:'"spamming links" in #general'},'an optional integer that does not fit is skipped and the last string takes the rest');
 assert.equal(warnEvent.data.resolved.users[sam.id].member.owner,false);assert.equal(warnEvent.data.arguments,`<@${sam.publicId}> "spamming links" in #general`);
 const give=await session(owner,`/api/channels/${general.id}/interactions`,'POST',{applicationId:botA.app.id,name:'give',arguments:`@Event Team <#${general.publicId||general.id}> yes`},201);
 const giveEvent=await nextEvent(botA,event=>event.type==='INTERACTION_CREATE'&&event.data.id===give.id);
 assert.deepEqual(giveEvent.data.options,{role:team.id,where:general.id,loud:true},'role names with spaces, channel mentions and booleans resolve');assert.equal(giveEvent.data.resolved.roles[team.id].name,'Event Team');
 // Choosing a non-mentionable role as an option is not a ping; mentioning it inside free text still needs Mention roles.
 await pause(2100);const joinedTeam=await session(sam,`/api/channels/${general.id}/interactions`,'POST',{applicationId:botA.app.id,name:'join',arguments:`<@&${team.id}>`},201);
 assert.equal((await nextEvent(botA,event=>event.type==='INTERACTION_CREATE'&&event.data.id===joinedTeam.id)).data.options.team,team.id);
 assert.equal((await session(sam,`/api/channels/${general.id}/interactions`,'POST',{applicationId:botA.app.id,name:'warn',arguments:`<@${sam.publicId}> ping <@&${team.id}>`},403)).error,'Missing mention permission.');
 console.log('Command options: typed parsing, resolved users/roles/channels, validation and per-command permissions pass.');

 // ---- 15. Logging events: reactions, edits, deletes, member updates, bans, channels, roles and voice
 const note=await session(sam,`/api/channels/${general.id}/messages`,'POST',{content:'Original text'});
 await session(sam,`/api/community-messages/${note.id}/reactions`,'PUT',{emoji:'⭐'});
 const star=await nextEvent(botA,event=>event.type==='MESSAGE_REACTION_ADD'&&event.data.messageId===note.id);assert.equal(star.data.emoji,'⭐');assert.equal(star.data.userId,sam.id);assert.equal(star.data.messageAuthorId,sam.id);assert.equal(star.data.user.id,sam.id);
 await session(sam,`/api/community-messages/${note.id}/reactions`,'PUT',{emoji:'⭐'});
 await nextEvent(botA,event=>event.type==='MESSAGE_REACTION_REMOVE'&&event.data.messageId===note.id&&event.data.emoji==='⭐');
 await session(sam,`/api/community-messages/${note.id}`,'PATCH',{content:'Edited text'});
 const edit=await nextEvent(botA,event=>event.type==='MESSAGE_UPDATE'&&event.data.id===note.id);assert.equal(edit.data.previousContent,'Original text');assert.equal(edit.data.content,'Edited text');
 await session(sam,`/api/community-messages/${note.id}`,'DELETE');
 const removed=await nextEvent(botA,event=>event.type==='MESSAGE_DELETE'&&event.data.id===note.id);assert.equal(removed.data.content,'Edited text','Message Content bots get the deleted text');
 await ok(botA,`/communities/${community.id}/members/${sam.id}/roles/${team.id}`,{method:'PUT'});
 const roleUpdate=await nextEvent(botA,event=>event.type==='MEMBER_UPDATE'&&event.data.userId===sam.id&&event.data.roleIds.includes(team.id));assert.equal(roleUpdate.data.timeoutUntil,null);
 const until=new Date(Date.now()+300000).toISOString();
 await ok(botA,`/communities/${community.id}/members/${sam.id}`,{method:'PATCH',body:{timeoutUntil:until,reason:'Calm down'}});
 const timeoutUpdate=await nextEvent(botA,event=>event.type==='MEMBER_UPDATE'&&event.data.userId===sam.id&&event.data.timeoutUntil===until);assert.ok(timeoutUpdate.data.roleIds.includes(team.id));
 await ok(botA,`/communities/${community.id}/members/${sam.id}`,{method:'PATCH',body:{timeoutUntil:null}});
 assert.equal((await call(botA,`/communities/${community.id}/members/${info.ownerId}`,{method:'PATCH',body:{nickname:'Boss'}})).status,403,'the owner cannot be edited');
 assert.equal((await call(botA,`/communities/${community.id}/members/${sam.id}`,{method:'PATCH',body:{timeoutUntil:new Date(Date.now()+40*86400000).toISOString()}})).status,400,'timeouts are capped at 28 days');
 const auditEntries=(await ok(botA,`/communities/${community.id}/audit-log?limit=20`)).entries;assert.ok(auditEntries.some(entry=>entry.action==='MEMBER_TIMEOUT'&&JSON.parse(entry.details).reason==='Calm down'),'timeouts are audited with the reason');
 await session(sam,`/api/communities/${community.id}/leave`,'POST',{});
 const leftEvent=await nextEvent(botA,event=>event.type==='MEMBER_REMOVE'&&event.data.userId===sam.id);assert.equal(leftEvent.data.reason,'leave');assert.ok(leftEvent.data.roleIds.includes(team.id),'MEMBER_REMOVE carries the roles the member had');
 await session(sam,'/api/communities/join','POST',{invite:community.inviteCode});
 const rejoined=await nextEvent(botA,event=>event.type==='MEMBER_ADD'&&event.data.userId===sam.id);assert.ok(Array.isArray(rejoined.data.roleIds));
 await ok(botA,`/communities/${community.id}/bans/${stranger.id}`,{method:'PUT',body:{reason:'Again'}});
 await ok(botA,`/communities/${community.id}/bans/${stranger.id}`,{method:'DELETE'});
 await nextEvent(botA,event=>event.type==='MEMBER_BAN_REMOVE'&&event.data.userId===stranger.id);
 const logs=await ok(botA,`/communities/${community.id}/channels`,{method:'POST',body:{name:'mod-logs'}},201);
 assert.equal((await nextEvent(botA,event=>event.type==='CHANNEL_CREATE'&&event.data.id===logs.id)).data.name,'mod-logs');
 await ok(botA,`/channels/${logs.id}`,{method:'PATCH',body:{name:'audit-logs',slowmode:5}});
 const channelUpdate=await nextEvent(botA,event=>event.type==='CHANNEL_UPDATE'&&event.data.id===logs.id);assert.equal(channelUpdate.data.previous.name,'mod-logs');assert.equal(channelUpdate.data.slowmode,5);
 await ok(botA,`/channels/${logs.id}`,{method:'DELETE'});
 await nextEvent(botA,event=>event.type==='CHANNEL_DELETE'&&event.data.id===logs.id);
 await ok(botA,`/communities/${community.id}/roles/${team.id}`,{method:'PATCH',body:{name:'Event Crew'}});
 assert.equal((await nextEvent(botA,event=>event.type==='ROLE_UPDATE'&&event.data.id===team.id)).data.previous.name,'Event Team');
 await ok(botA,`/communities/${community.id}/roles/${team.id}`,{method:'DELETE'});
 await nextEvent(botA,event=>event.type==='ROLE_DELETE'&&event.data.id===team.id);
 const voice=await ok(botA,`/communities/${community.id}/channels`,{method:'POST',body:{name:'Lounge',kind:'voice'}},201);
 const samSocket=sockets[0];samSocket.send(JSON.stringify({type:'voice-join',channelId:voice.id,peerId:'peer-'+crypto.randomBytes(6).toString('hex')}));
 const joinedVoice=await nextEvent(botA,event=>event.type==='VOICE_STATE_UPDATE'&&event.data.userId===sam.id&&event.data.channelId===voice.id);assert.equal(joinedVoice.data.previousChannelId,null);
 const lobbyRoom=await ok(botA,`/communities/${community.id}/channels`,{method:'POST',body:{name:'Lobby',kind:'voice'}},201);
 assert.deepEqual((await ok(botA,`/communities/${community.id}/voice-states`)).voiceStates.map(state=>[state.userId,state.channelId]),[[sam.id,voice.id]]);
 await ok(botA,`/communities/${community.id}/voice-states/${alex.id}`,{method:'PATCH',body:{channelId:null}},404);
 await ok(botA,`/communities/${community.id}/voice-states/${sam.id}`,{method:'PATCH',body:{channelId:lobbyRoom.id}},204);
 assert.equal((await waitFor(samLive,message=>message.type==='voice-force-state'&&message.action==='move')).channelId,lobbyRoom.id);
 samSocket.send(JSON.stringify({type:'voice-join',channelId:voice.id,peerId:'peer-'+crypto.randomBytes(6).toString('hex')}));await pause(300);
 samSocket.send(JSON.stringify({type:'voice-leave'}));
 const leftVoice=await nextEvent(botA,event=>event.type==='VOICE_STATE_UPDATE'&&event.data.userId===sam.id&&event.data.channelId===null);assert.equal(leftVoice.data.previousChannelId,voice.id);
 console.log('Logging events: reactions, edit/delete text, MEMBER_UPDATE, MEMBER_REMOVE roles, MEMBER_BAN_REMOVE, CHANNEL_*, ROLE_* and VOICE_STATE_UPDATE pass.');
 console.log('Bot interaction tests passed.');
}finally{await cleanup()}
