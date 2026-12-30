import {freePort} from './start-test-server.mjs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import Database from 'better-sqlite3';
process.env.MOOTED_PURPLE='98765000123456';
const directory=await fs.mkdtemp(path.join(os.tmpdir(),'mooted-webhook-embeds-'));
const port=await freePort();
const server=spawn(process.execPath,['server.js'],{env:{...process.env,NODE_ENV:'production',PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:directory,PUBLIC_ORIGIN:'https://mooted.app',MOOTED_ADMIN_IDS:'98765000123456'},stdio:['ignore','pipe','pipe']});
let diagnostics='',db;
server.stderr.on('data',data=>diagnostics+=data);
try{
 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error(diagnostics||'Startup timeout')),15000);server.once('exit',code=>{clearTimeout(timer);reject(Error('Server exited '+code+': '+diagnostics))});server.stdout.on('data',data=>{if(String(data).includes('server listening')){clearTimeout(timer);resolve()}})});
 const files=await fs.readdir(directory);const database=files.find(file=>/\.(sqlite|db)$/.test(file));assert.ok(database,'Temporary database exists');
 db=new Database(path.join(directory,database));db.pragma('foreign_keys=ON');
 const owner=Number(db.prepare('INSERT INTO users(email,username,display_name,password_hash,birthday,public_id) VALUES(?,?,?,?,?,?)').run('embed-test@example.invalid','embedtest','Embed test','!no-login!','2000-01-01','98765000123456').lastInsertRowid);
 const community=Number(db.prepare('INSERT INTO communities(public_id,owner_id,name,invite_code) VALUES(?,?,?,?)').run('98765000123457',owner,'Embed QA','embed-qa').lastInsertRowid);
 db.prepare('INSERT INTO community_members(community_id,user_id,role) VALUES(?,?,?)').run(community,owner,'owner');
 const channel=Number(db.prepare('INSERT INTO community_channels(community_id,public_id,name,kind) VALUES(?,?,?,?)').run(community,'98765000123458','general','text').lastInsertRowid);
 const token='test-embed-'+ 'a'.repeat(32);
 db.prepare('INSERT INTO community_webhooks(community_id,channel_id,name,token,creator_id) VALUES(?,?,?,?,?)').run(community,channel,'Embed QA',token,owner);
 const post=body=>fetch(`http://127.0.0.1:${port}/api/webhooks/${token}`,{method:'POST',headers:{Host:'mooted.app','Content-Type':'application/json'},body:JSON.stringify(body)});
 const embed={title:'Webhook title',description:'**Body**',color:0x5865f2,fields:[{name:'Field',value:'Value',inline:true}]};
 let response=await post({embeds:[embed]});assert.equal(response.status,204,await response.text());
 let saved=db.prepare('SELECT content,embeds_json,allowed_mentions_json,user_id FROM community_messages WHERE channel_id=? ORDER BY id DESC LIMIT 1').get(channel);
 assert.equal(saved.content,'');assert.deepEqual(JSON.parse(saved.embeds_json),[embed]);
 response=await post({content:'Hello @everyone',embeds:[embed]});assert.equal(response.status,204,await response.text());
 saved=db.prepare('SELECT content,embeds_json,allowed_mentions_json,user_id FROM community_messages WHERE channel_id=? ORDER BY id DESC LIMIT 1').get(channel);assert.equal(saved.content,'Hello @everyone');assert.deepEqual(JSON.parse(saved.embeds_json),[embed]);
 assert.equal(JSON.parse(saved.allowed_mentions_json).everyone,true,'Owner-created webhook can ping everyone');
 const hookUser=db.prepare('SELECT username,display_name FROM users WHERE id=?').get(saved.user_id);assert.match(hookUser.username,/^_webhook_/);assert.equal(hookUser.display_name,'Embed QA');
 for(const body of [{},{embeds:[]},{embeds:[{title:'Unsafe',url:'javascript:alert(1)'}]},{embeds:Array.from({length:11},()=>embed)},{embeds:[{title:'Image',image:{url:'http://example.com/image'}}]}])assert.equal((await post(body)).status,400);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM community_messages WHERE channel_id=?').get(channel).n,2,'Invalid payloads create no messages');
 const session='local-webhook-qa-session';
 db.prepare('INSERT INTO sessions(user_id,token_hash,expires_at) VALUES(?,?,?)').run(owner,crypto.createHash('sha256').update(session).digest('hex'),new Date(Date.now()+3600000).toISOString());
 const authHeaders={Host:'mooted.app',Cookie:'mooted_session='+session};
 const historyResponse=await fetch(`http://127.0.0.1:${port}/api/channels/${channel}/messages?latest=1`,{headers:authHeaders});assert.equal(historyResponse.status,200);
 const history=await historyResponse.json(),publicHook=history.messages.find(message=>message.userId===saved.user_id);
 assert.equal(publicHook.webhook,true);assert.equal(publicHook.username,'Embed QA');assert.equal(publicHook.bot,true);assert.deepEqual(publicHook.badges,[]);assert.equal(publicHook.pronouns,'');assert.ok(publicHook.createdAt,'Message timestamp is retained');
 const dmAttempt=await fetch(`http://127.0.0.1:${port}/api/dms`,{method:'POST',headers:{...authHeaders,Origin:'https://mooted.app','Content-Type':'application/json'},body:JSON.stringify({userId:saved.user_id})});assert.equal(dmAttempt.status,404,'Webhook cannot receive a DM');
 const responseHistory=await fetch(`http://127.0.0.1:${port}/api/webhooks/${token}` ,{headers:{Host:'mooted.app'}});assert.equal(responseHistory.status,200);
 // Buttons that send another message when pressed.
 const hook=`http://127.0.0.1:${port}/api/webhooks/${token}`,on=(message,flags={})=>({type:2,style:1,label:'Go',on_press:{message,...flags}}),rows=(...components)=>[{type:1,components}];
 const wait=async(body,status=200)=>{const answer=await fetch(hook+'?wait=true',{method:'POST',headers:{Host:'mooted.app','Content-Type':'application/json'},body:JSON.stringify(body)});const value=await answer.json();assert.equal(answer.status,status,JSON.stringify(value));return value};
 const press=async(message,index,source='channel',cookie=session)=>{const answer=await fetch(`http://127.0.0.1:${port}/api/interactions/components`,{method:'POST',headers:{Host:'mooted.app',Cookie:'mooted_session='+cookie,Origin:'https://mooted.app','Content-Type':'application/json'},body:JSON.stringify({source,messageId:message.id,customId:message.components[0].components[index].custom_id})});return {status:answer.status,body:await answer.json().catch(()=>({}))}};
 const secret={content:'Secret @everyone <@'+owner+'>',embeds:[embed],username:'Helper',components:rows(on({content:'Third'},{reply:true}))};
 const menu=await wait({content:'Menu',components:rows(on(secret,{reply:true,ephemeral:true}),on({content:'Public'},{reply:true}),on({content:'Plain'}))});
 assert.equal(menu.components[0].components[0].on_press.message.username,'Helper');assert.equal(menu.components[0].components[0].on_press.message.components[0].components[0].on_press.reply,true);
 const seen=await (await fetch(`http://127.0.0.1:${port}/api/channels/${channel}/messages?latest=1`,{headers:authHeaders})).text();assert.ok(seen.includes('Menu')&&!seen.includes('Secret')&&!seen.includes('on_press')&&!/webhook_?actions/i.test(seen),'What a button sends stays private');
 const count=()=>db.prepare('SELECT COUNT(*) AS n FROM community_messages WHERE channel_id=?').get(channel).n,last=()=>db.prepare('SELECT * FROM community_messages WHERE channel_id=? ORDER BY id DESC LIMIT 1').get(channel),before=count();
 assert.equal((await press(menu,0)).status,201);assert.equal(count(),before,'Ephemeral messages stay out of the channel');
 const mine=db.prepare('SELECT * FROM bot_ephemeral_messages ORDER BY id DESC LIMIT 1').get();assert.equal(mine.recipient_id,owner);assert.equal(mine.reply_to_id,menu.id);assert.equal(mine.webhook_name,'Helper');assert.match(mine.content,/^Secret @\u200beveryone/);
 assert.equal((await press(menu,1)).status,201);assert.equal(last().content,'Public');assert.equal(last().reply_to_id,menu.id);assert.deepEqual(JSON.parse(last().allowed_mentions_json),{users:[],roles:[],everyone:false});
 assert.equal((await press(menu,2)).status,429,'One public press every few seconds');await new Promise(done=>setTimeout(done,5100));
 assert.equal((await press(menu,2)).status,201);assert.equal(last().content,'Plain');assert.equal(last().reply_to_id,null);
 await new Promise(done=>setTimeout(done,5100));assert.equal((await press({id:mine.id,components:JSON.parse(mine.components_json)},0,'ephemeral')).status,201);assert.equal(last().content,'Third');assert.equal(last().reply_to_id,null);
 // Somebody outside the community cannot press, not even on a message shown to somebody else.
 const outsider=Number(db.prepare('INSERT INTO users(email,username,display_name,password_hash,birthday,public_id) VALUES(?,?,?,?,?,?)').run('outsider@example.invalid','outsider','Outsider','!no-login!','2000-01-01','98765000123460').lastInsertRowid);db.prepare('INSERT INTO sessions(user_id,token_hash,expires_at) VALUES(?,?,?)').run(outsider,crypto.createHash('sha256').update('outsider-session').digest('hex'),new Date(Date.now()+3600000).toISOString());
 assert.equal((await press(menu,0,'channel','outsider-session')).status,404);assert.equal((await press({id:mine.id,components:JSON.parse(mine.components_json)},0,'ephemeral','outsider-session')).status,404);
 // Editing the text keeps the buttons; saving back what was read keeps their messages; removing them stops them.
 const patch=async body=>{const answer=await fetch(hook+'/messages/'+menu.id,{method:'PATCH',headers:{Host:'mooted.app','Content-Type':'application/json'},body:JSON.stringify(body)});assert.equal(answer.status,200);return answer.json()};
 assert.deepEqual((await patch({content:'Menu 2'})).components,menu.components);assert.deepEqual((await patch({components:menu.components})).components,menu.components);assert.equal((await press(menu,0)).status,201);
 await patch({components:[]});assert.equal((await press(menu,0)).status,404);
 for(const bad of [{type:2,style:1,label:'x'},{...on({content:'x'}),style:5,url:'https://example.com/'},on({}),on('x'),on({content:'x'},{reply:'yes'}),on({content:'x',avatar_url:'http://example.com/a.png'}),on({content:'x',components:rows(on({content:'x',components:rows(on({content:'x',components:rows(on({content:'x'}))}))}))})])await wait({content:'x',components:rows(bad)},400);
 db.prepare('DELETE FROM sessions WHERE user_id=?').run(outsider);db.prepare('DELETE FROM users WHERE id=?').run(outsider);
 // A missing/revoked creator cannot grant mass mentions just by possessing a URL.
 db.prepare('UPDATE community_webhooks SET creator_id=NULL WHERE token=?').run(token);
 const deniedPing=await post({content:'@everyone no creator'});assert.equal(deniedPing.status,204);
 const deniedRow=db.prepare('SELECT allowed_mentions_json FROM community_messages WHERE channel_id=? ORDER BY id DESC LIMIT 1').get(channel);
 assert.equal(JSON.parse(deniedRow.allowed_mentions_json).everyone,false);
 // Webhook display names remain available to real accounts.
 assert.doesNotThrow(()=>db.prepare('INSERT INTO users(email,username,display_name,password_hash,birthday,public_id) VALUES(?,?,?,?,?,?)').run('real-test@example.invalid','Embed QA','Real user','!no-login!','2000-01-01','98765000123459'));

 const statsResponse=await fetch(`http://127.0.0.1:${port}/api/staff/dashboard/98765000123456`,{headers:authHeaders});assert.equal(statsResponse.status,200);assert.equal((await statsResponse.json()).counts.users,3,'Two people and the official Mooted account; the webhook is excluded from the user count');
 console.log('Webhook embed-only and mixed messages persist correctly, mass mentions respect creator permissions, and invalid payloads are rejected.');
}finally{
 db?.close();server.kill('SIGTERM');await new Promise(resolve=>server.exitCode!==null?resolve():server.once('exit',resolve));await fs.rm(directory,{recursive:true,force:true});
}
