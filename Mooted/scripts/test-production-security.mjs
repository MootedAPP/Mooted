import {freePort} from './start-test-server.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {gzipSync,deflateSync,brotliCompressSync} from 'node:zlib';
import {spawn,spawnSync} from 'node:child_process';
import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import WebSocket from 'ws';
import {voiceConfiguration} from '../src/voice-config.js';
import {publicOrigin,validRequestOrigin} from '../src/production-security.js';
// Staff are named in the environment only, so accounts this test makes staff get an ID from this range.
process.env.MOOTED_PURPLE=Array.from({length:99},(_,index)=>String(900000000001+index)).join();
assert.throws(()=>publicOrigin(true,'http://mooted.app'));
assert.equal(validRequestOrigin('http://mooted.app','mooted.app',true,'https://mooted.app'),false);
assert.throws(()=>voiceConfiguration({MOOTED_TURN_URLS:'turn:relay.example'},1),/SECRET/);
const relay=voiceConfiguration({MOOTED_TURN_URLS:'turn:relay.example:3478,turns:relay.example:5349?transport=tcp',MOOTED_TURN_SECRET:'x'.repeat(32)},7,0);assert.equal(relay.iceServers[1].username,'3600:7');assert.equal(relay.iceServers[1].credential.length,28);
const directory=await fs.mkdtemp(path.join(os.tmpdir(),'mooted-release-'));
const port=await freePort(),origin='https://mooted.app';
const mailLog=path.join(directory,'mail.jsonl'),mock=path.join(directory,'mock-resend.mjs');
await fs.writeFile(mock,`import fs from 'node:fs';const interval=globalThis.setInterval;globalThis.setInterval=(fn,delay,...args)=>interval(fn,fn.name==='sweepAccountDeletions'&&delay===60000?100:delay,...args);const original=globalThis.fetch;globalThis.fetch=async(url,options)=>{if(String(url)==='https://api.resend.com/emails'){fs.appendFileSync(${JSON.stringify(mailLog)},options.body+'\\n');return new Response(JSON.stringify({id:'test-email'}),{status:200,headers:{'Content-Type':'application/json'}})}return original(url,options)};`);
const server=spawn(process.execPath,['--import',pathToFileURL(mock).href,'server.js'],{env:{...process.env,NODE_ENV:'production',PORT:String(port),MOOTED_HOST:'0.0.0.0',MOOTED_DATA_DIR:directory,PUBLIC_ORIGIN:origin,MOOTED_ADMIN_IDS:'',RESEND_API_KEY:'test-only-key'},stdio:['ignore','pipe','pipe']});
let diagnostics='';server.stderr.on('data',data=>diagnostics+=data);
let db;
try{
 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Startup timeout: '+diagnostics)),15000);server.once('exit',code=>{clearTimeout(timer);reject(Error('Server exited '+code+': '+diagnostics))});server.stdout.on('data',data=>{if(String(data).includes('server listening')){clearTimeout(timer);resolve()}})});
 const request=(url,{method='GET',body,cookie,headers={}}={})=>fetch(`http://127.0.0.1:${port}${url}`,{method,headers:{Host:'mooted.app',...(body?{'Content-Type':'application/json'}:{}),...(cookie?{Cookie:cookie}:{}),...headers},body:body?JSON.stringify(body):undefined,redirect:'manual'});
 // Developer platform is enabled: token routes reach their own authentication instead of the session gate.
 {const v1=await request('/api/v1/users/@me');assert.equal(v1.status,401);assert.equal((await v1.json()).code,'INVALID_TOKEN','Bot API uses bot-token authentication');
  const hook=await request('/api/webhooks/'+'x'.repeat(43),{method:'POST',body:{content:'hi'}});assert.equal(hook.status,404,'Unknown webhook tokens are not found');
  assert.equal((await request('/api/developer/applications')).status,401,'Developer portal API needs a session');
  assert.equal((await request('/api/staff/bot-verifications')).status,401,'Bot verification staff API needs a session');
  const tokenResponse=await request('/api/oauth2/token',{method:'POST',body:{}});assert.notEqual((await tokenResponse.json()).error,'Not authenticated.','OAuth token endpoint is reachable without a session')}
 const page=await request('/');assert.equal(page.status,200);assert.equal(page.headers.get('x-content-type-options'),'nosniff');assert.match(page.headers.get('strict-transport-security'),/max-age/);assert.match(page.headers.get('content-security-policy'),/frame-ancestors 'none'/);assert.match(page.headers.get('permissions-policy'),/microphone=\(self\)/);
 const productionHtml=await page.text();assert.doesNotMatch(productionHtml,/@vite\/client|@react-refresh|\/src\/main\.jsx/);
 for(const path of ['/@vite/client','/@fs/etc/passwd','/@id/test','/@react-refresh','/src/main.jsx','/node_modules/vite/package.json','/vite.config.js','/package.json','/.env','/.git/config','/assets/test.js.map'])assert.equal((await request(path)).status,404,'Development/source route must not be exposed: '+path);
 const expanded=Buffer.from(JSON.stringify({text:'x'.repeat(256*1024)}));
 for(const [encoding,compress] of [['gzip',gzipSync],['deflate',deflateSync],['br',brotliCompressSync]]){
  for(const body of [compress(expanded),Buffer.from('malformed compressed input')]){
   const response=await fetch(`http://127.0.0.1:${port}/api/login`,{method:'POST',headers:{'Content-Type':'application/json','Content-Encoding':encoding},body});
   assert.equal(response.status,415);assert.doesNotMatch(await response.text(),/stack|node_modules|server\.js/);
   assert.equal((await request('/api/health')).status,200,'Server must remain alive after encoded payload rejection');
  }
 }
 const register=async username=>{const response=await request('/api/register',{method:'POST',headers:{Origin:origin},body:{email:username+'@example.test',username,displayName:username,password:'Temporary-test-password-123!',birthday:'2000-01-01'}});assert.equal(response.status,202,await response.clone().text());assert.equal((await response.json()).requiresEmailVerification,true);const pendingCookie=response.headers.getSetCookie().find(value=>value.startsWith('mooted_registration=')).split(';')[0];assert.equal((await request('/api/me',{cookie:pendingCookie})).status,401);const emails=(await fs.readFile(mailLog,'utf8')).trim().split('\n').map(line=>JSON.parse(line));const code=emails.at(-1).text.match(/code is (\d{6})/)[1];const verified=await request('/api/register/verify',{method:'POST',cookie:pendingCookie,headers:{Origin:origin},body:{code}});assert.equal(verified.status,201,await verified.clone().text());const cookie=verified.headers.getSetCookie().find(value=>value.startsWith('mooted_session='));assert.match(cookie,/HttpOnly/i);assert.match(cookie,/Secure/i);assert.match(cookie,/SameSite=Lax/i);return {cookie:cookie.split(';')[0],user:(await verified.json()).user}};
 assert.equal((await request('/api/voice/config')).status,401);
 const alice=await register('releasealice'),bob=await register('releasebob');
 assert.ok((await (await request('/api/voice/config',{cookie:alice.cookie})).json()).iceServers.length);
 assert.equal((await request('/api/register',{method:'POST',headers:{Origin:'https://evil.example'},body:{}})).status,403,'Login/registration CSRF');
 assert.equal((await request('/api/me',{cookie:alice.cookie,method:'PATCH',headers:{Origin:'http://mooted.app'},body:{displayName:'Changed'}})).status,403,'Reject scheme downgrade');
 assert.equal((await request('/api/me',{cookie:alice.cookie,method:'PATCH',headers:{Origin:origin},body:{displayName:'Release Alice'}})).status,200);
 assert.equal((await request('/api/staff/users',{cookie:alice.cookie})).status,403);
 assert.equal((await request('/api/not-a-route')).status,401);
 assert.equal((await request('/api/not-a-route',{cookie:alice.cookie})).status,404);
 const malformed=await fetch(`http://127.0.0.1:${port}/api/login`,{method:'POST',headers:{'Content-Type':'application/json'},body:'{bad'});assert.equal(malformed.status,400);assert.doesNotMatch(await malformed.text(),/SyntaxError|server\.js|node_modules/);
 db=new Database(path.join(directory,'mooted.db'));
 // Migrate legacy multi-token cookies into an opaque server-side account vault.
 const crypto=await import('node:crypto');
 const vaultTokens=[crypto.randomBytes(32).toString('base64url'),crypto.randomBytes(32).toString('base64url')];
 const digest=value=>crypto.createHash('sha256').update(value).digest('hex');
 for(const [index,account] of [alice,bob].entries())db.prepare('INSERT INTO sessions(user_id,token_hash,expires_at) VALUES(?,?,?)').run(account.user.id,digest(vaultTokens[index]),new Date(Date.now()+864e5).toISOString());
 const legacyCookie='mooted_session_accounts='+encodeURIComponent(JSON.stringify(vaultTokens));
 const vaultResponse=await request('/api/account-switch',{cookie:legacyCookie});assert.equal(vaultResponse.status,200);
 const vaultAccounts=await vaultResponse.json();assert.equal(vaultAccounts.accounts.length,2);assert.ok(vaultAccounts.accounts.every(account=>!('email' in account)&&!('token' in account)));
 const vaultSet=vaultResponse.headers.getSetCookie().find(value=>value.startsWith('mooted_session_accounts=')&&value.includes('Path=/api;'));
 assert.ok(vaultSet);assert.match(vaultSet,/HttpOnly/i);assert.match(vaultSet,/Secure/i);assert.match(vaultSet,/SameSite=Strict/i);
 const vaultCookie=vaultSet.split(';')[0];assert.match(vaultCookie,/=[A-Za-z0-9_-]{43}$/);for(const token of vaultTokens)assert.ok(!vaultCookie.includes(token));
 assert.equal((await request('/api/me',{cookie:vaultCookie})).status,401,'Vault alone cannot access private account data');
 const switched=await request('/api/account-switch/switch',{method:'POST',cookie:vaultCookie,headers:{Origin:origin},body:{userId:bob.user.id}});assert.equal(switched.status,200,await switched.clone().text());
 const switchedCookie=switched.headers.getSetCookie().find(value=>value.startsWith('mooted_session=')).split(';')[0];
 assert.equal((await (await request('/api/me',{cookie:switchedCookie})).json()).user.id,bob.user.id);
 // Switching is an authentication event, so the vault key is replaced.
 const rotatedVault=switched.headers.getSetCookie().find(value=>value.startsWith('mooted_session_accounts=')&&value.includes('Path=/api;')).split(';')[0];assert.notEqual(rotatedVault,vaultCookie);
 assert.equal((await request('/api/me',{cookie:'mooted_session='+vaultTokens[1]})).status,401,'Switching rotates the old account token');
 assert.equal((await request('/api/account-switch/switch',{method:'POST',cookie:vaultCookie,headers:{Origin:origin},body:{userId:999999}})).status,403);
 const removed=await request('/api/account-switch/remove',{method:'POST',cookie:switchedCookie+'; '+rotatedVault,headers:{Origin:origin},body:{userId:bob.user.id}});assert.equal(removed.status,200,await removed.clone().text());assert.equal((await removed.json()).activeRemoved,true);
 const remainingCookie=removed.headers.getSetCookie().find(value=>value.startsWith('mooted_session=')).split(';')[0];
 assert.equal((await (await request('/api/me',{cookie:remainingCookie})).json()).user.id,alice.user.id);
 assert.equal((await request('/api/me',{cookie:switchedCookie})).status,401);
 for(const query of ['SELECT id FROM community_messages WHERE channel_id=? ORDER BY id DESC LIMIT 50','SELECT id FROM direct_messages WHERE conversation_id=? ORDER BY id DESC LIMIT 50']){
  const plan=db.prepare('EXPLAIN QUERY PLAN '+query).all(1).map(row=>row.detail).join(' ');
  assert.match(plan,/USING COVERING INDEX .*_id_idx/,'History pagination must use a channel/conversation ID index');
  assert.doesNotMatch(plan,/TEMP B-TREE/,'History pagination must not sort the entire history');
 }
 const rosterCommunity=Number(db.prepare('INSERT INTO communities(public_id,owner_id,name,invite_code) VALUES(?,?,?,?)').run('98765000000001',alice.user.id,'Private roster QA','private-roster-qa').lastInsertRowid);
 db.prepare('INSERT INTO community_members(community_id,user_id) VALUES(?,?),(?,?)').run(rosterCommunity,alice.user.id,rosterCommunity,bob.user.id);
 db.prepare('UPDATE users SET settings_json=? WHERE id=?').run(JSON.stringify({aboutMe:'Public bio',directMessages:'friends',notifyDMs:false,profileTimeZone:'Europe/London',privateTestSecret:'never-public'}),bob.user.id);
 const publicRoster=await (await request(`/api/communities/${rosterCommunity}`,{cookie:alice.cookie})).json();
 const publicSettings=publicRoster.members.find(member=>member.id===bob.user.id).settings;
 assert.equal(publicSettings.aboutMe,'Public bio');
 for(const key of ['directMessages','notifyDMs','profileTimeZone','privateTestSecret'])assert.equal(Object.hasOwn(publicSettings,key),false,'Private member setting leaked: '+key);
 const everyoneRole=Number(db.prepare("INSERT INTO community_roles(community_id,name,permissions_json) VALUES(?,'@everyone',?)").run(rosterCommunity,'{"viewChannel":true,"sendMessages":true}').lastInsertRowid);
 const privateChannel=Number(db.prepare("INSERT INTO community_channels(community_id,public_id,name,kind) VALUES(?,'98765000000002','private','text')").run(rosterCommunity).lastInsertRowid);
 db.prepare('INSERT INTO community_channel_overrides(channel_id,role_id,allow_json,deny_json) VALUES(?,?,?,?)').run(privateChannel,everyoneRole,'{}','{"viewChannel":true}');
 let roster=await request(`/api/channels/${privateChannel}/members`,{cookie:alice.cookie});assert.equal(roster.status,200);assert.deepEqual((await roster.json()).memberIds,[alice.user.id]);
 assert.equal((await request(`/api/channels/${privateChannel}/members`,{cookie:bob.cookie})).status,404,'Private roster cannot be queried without channel access');
 const seedHistory=db.prepare('INSERT INTO community_messages(channel_id,user_id,content) VALUES(?,?,?)');
 db.transaction(()=>{for(let n=0;n<60;n++)seedHistory.run(privateChannel,bob.user.id,`History message ${n}`)})();
 const initialHistory=await (await request(`/api/channels/${privateChannel}/messages`,{cookie:alice.cookie})).json();
 assert.equal(initialHistory.hasMoreAfter,false,'A first visit starts at the latest messages');
 assert.equal(initialHistory.messages.at(-1)?.content,'History message 59');
 db.prepare('INSERT INTO community_channel_reads(user_id,channel_id,last_read_message_id) VALUES(?,?,?)').run(alice.user.id,privateChannel,initialHistory.messages[0].id);
 const unreadHistory=await (await request(`/api/channels/${privateChannel}/messages`,{cookie:alice.cookie})).json();
 assert.equal(unreadHistory.hasMoreAfter,true,'A saved read position still opens the unread window');
 const newestHistory=await (await request(`/api/channels/${privateChannel}/messages?latest=1`,{cookie:alice.cookie})).json();
 assert.equal(newestHistory.hasMoreAfter,false);
 assert.equal(newestHistory.messages.at(-1)?.content,'History message 59','Jump to Present loads the actual newest message');
 const allowedRole=Number(db.prepare("INSERT INTO community_roles(community_id,name,permissions_json) VALUES(?,'Allowed','{}')").run(rosterCommunity).lastInsertRowid);
 db.prepare('INSERT INTO community_member_roles(community_id,user_id,role_id) VALUES(?,?,?)').run(rosterCommunity,bob.user.id,allowedRole);
 db.prepare('INSERT INTO community_channel_overrides(channel_id,role_id,allow_json,deny_json) VALUES(?,?,?,?)').run(privateChannel,allowedRole,'{"viewChannel":true}','{}');
 roster=await request(`/api/channels/${privateChannel}/members`,{cookie:bob.cookie});assert.equal(roster.status,200);assert.deepEqual((await roster.json()).memberIds.sort((a,b)=>a-b),[alice.user.id,bob.user.id].sort((a,b)=>a-b));
 const protectedMessage=Number(seedHistory.run(privateChannel,alice.user.id,'Owner message deletion test').lastInsertRowid);
 const otherMessage=Number(seedHistory.run(privateChannel,bob.user.id,'Member message deletion test').lastInsertRowid);
 const deleteMessage=(id,cookie)=>request(`/api/community-messages/${id}`,{method:'DELETE',cookie,headers:{Origin:origin}});
 assert.equal((await deleteMessage(protectedMessage,bob.cookie)).status,403,'Ordinary member cannot delete another author');
 assert.ok(db.prepare('SELECT 1 FROM community_messages WHERE id=?').get(protectedMessage));
 assert.equal((await deleteMessage(otherMessage,alice.cookie)).status,204,'Server owner can delete another author');
 assert.equal(db.prepare('SELECT 1 FROM community_messages WHERE id=?').get(otherMessage),undefined);
 db.prepare('UPDATE community_roles SET permissions_json=? WHERE id=?').run('{"manageMessages":true}',allowedRole);
 assert.equal((await deleteMessage(protectedMessage,bob.cookie)).status,204,'Member with Manage Messages can moderate');
 db.prepare('UPDATE community_roles SET permissions_json=? WHERE id=?').run('{}',allowedRole);
 assert.equal((await request(`/api/communities/${rosterCommunity}/members/${alice.user.id}`,{method:'PATCH',cookie:bob.cookie,headers:{Origin:origin},body:{roleIds:[allowedRole]}})).status,403,'Channel access does not grant role management');
 const roleOrderPath=`/api/communities/${rosterCommunity}/roles/reorder`;
 const secondRole=Number(db.prepare("INSERT INTO community_roles(community_id,name,permissions_json,position) VALUES(?,'Second','{}',2)").run(rosterCommunity).lastInsertRowid);
 assert.equal((await request(roleOrderPath,{method:'POST',cookie:bob.cookie,headers:{Origin:origin},body:{roleIds:[allowedRole,secondRole]}})).status,403);
 assert.equal((await request(roleOrderPath,{method:'POST',cookie:alice.cookie,headers:{Origin:origin},body:{roleIds:[allowedRole,allowedRole]}})).status,400);
 assert.equal((await request(roleOrderPath,{method:'POST',cookie:alice.cookie,headers:{Origin:origin},body:{roleIds:[allowedRole,secondRole]}})).status,204);
 assert.deepEqual(db.prepare("SELECT id FROM community_roles WHERE community_id=? AND name<>'@everyone' ORDER BY position DESC").all(rosterCommunity).map(r=>r.id),[allowedRole,secondRole]);
 db.prepare('UPDATE community_roles SET permissions_json=? WHERE id=?').run('{"manageRoles":true}',allowedRole);
 assert.equal((await request(roleOrderPath,{method:'POST',cookie:bob.cookie,headers:{Origin:origin},body:{roleIds:[secondRole,allowedRole]}})).status,403,'Role managers cannot reorder above their own role');
 db.prepare("UPDATE community_roles SET permissions_json='{}' WHERE id=?").run(allowedRole);

 const emojiId=Number(db.prepare("INSERT INTO community_expressions(community_id,creator_id,kind,name,image_url) VALUES(?,?,'emoji','old_name','/community-uploads/qa.png')").run(rosterCommunity,alice.user.id).lastInsertRowid);
 const emojiPath=`/api/communities/${rosterCommunity}/expressions/${emojiId}`;
 assert.equal((await request(emojiPath,{method:'PATCH',cookie:bob.cookie,headers:{Origin:origin},body:{name:'new_name'}})).status,403);
 assert.equal((await request(emojiPath,{method:'PATCH',cookie:alice.cookie,headers:{Origin:origin},body:{name:'invalid name'}})).status,400);
 assert.equal((await request(emojiPath,{method:'PATCH',cookie:alice.cookie,headers:{Origin:origin},body:{name:'new_name'}})).status,200);
 assert.equal(db.prepare('SELECT name FROM community_expressions WHERE id=?').get(emojiId).name,'new_name');
 assert.ok(db.prepare("SELECT COUNT(*) AS count FROM sqlite_master WHERE type='trigger' AND name GLOB 'bot_message_*'").get().count>=3,'Bot event triggers are installed');
 assert.equal(db.prepare("SELECT COUNT(*) AS count FROM users WHERE email_verified_at<>''").get().count,2);
 const friendDm=Number(db.prepare("INSERT INTO direct_conversations(name,owner_id,is_group) VALUES('Friends regression',?,0)").run(alice.user.id).lastInsertRowid);
 db.prepare("INSERT INTO direct_conversation_members(conversation_id,user_id,request_state) VALUES(?,?,'accepted'),(?,?,'pending')").run(friendDm,alice.user.id,friendDm,bob.user.id);
 const friendRequest=await request('/api/friends/request',{method:'POST',cookie:alice.cookie,headers:{Origin:origin},body:{username:'releasebob'}});assert.equal(friendRequest.status,201);const friendRequestId=(await friendRequest.json()).request.id;
 assert.equal((await request(`/api/friends/requests/${friendRequestId}/accept`,{method:'POST',cookie:bob.cookie,headers:{Origin:origin}})).status,204);
 assert.equal(db.prepare('SELECT request_state FROM direct_conversation_members WHERE conversation_id=? AND user_id=?').get(friendDm,bob.user.id).request_state,'accepted','Friendship promotes an existing message request');
 const sentDm=await request(`/api/dms/${friendDm}/messages`,{method:'POST',cookie:bob.cookie,headers:{Origin:origin},body:{content:'Friends can send directly'}});assert.equal(sentDm.status,201);const sentDmData=await sentDm.json();assert.ok(sentDmData.id);assert.match(sentDmData.createdAt,/^\d{4}-\d{2}-\d{2}/);assert.equal(sentDmData.imageUrl,'');
 assert.equal((await request('/api/message-requests',{cookie:bob.cookie})).status,200);

 await fs.mkdir(path.join(directory,'note-uploads'),{recursive:true});await fs.writeFile(path.join(directory,'note-uploads','private.png'),'private-note-test');
 db.prepare("INSERT INTO personal_notes(user_id,content,image_url) VALUES(?,'private','/note-uploads/private.png')").run(alice.user.id);
 assert.equal((await request('/note-uploads/private.png')).status,401);
 assert.equal((await request('/note-uploads/private.png',{cookie:bob.cookie})).status,404);
 const image=await request('/note-uploads/private.png',{cookie:alice.cookie});assert.equal(image.status,200);assert.match(image.headers.get('cache-control'),/no-store/);
 const me=await (await request('/api/me',{cookie:alice.cookie})).json();assert.equal(Object.hasOwn(me.user,'isAdmin'),false);assert.equal(Object.hasOwn(me.user,'isStaff'),false);
 assert.equal((await request('/api/me')).status,401,'Self account payload requires a session');
 const tampered=await request('/api/me',{method:'PATCH',cookie:alice.cookie,headers:{Origin:origin},body:{isAdmin:true,isStaff:true,badges:['staff'],is_admin:1}});
 assert.equal(tampered.status,200);assert.equal((await tampered.json()).user.badges.includes('staff'),false);
 assert.equal((await request('/api/staff/users',{cookie:alice.cookie})).status,403,'Browser flags cannot grant staff access');
 db.prepare('UPDATE users SET username=? WHERE id=?').run('Morgan',alice.user.id);
 assert.equal((await request('/api/staff/users',{cookie:alice.cookie})).status,403,'Editable usernames cannot grant staff access');
 db.prepare('UPDATE users SET username=? WHERE id=?').run('releasealice',alice.user.id);
 db.prepare("UPDATE users SET public_id=CAST(900000000000+id AS TEXT) WHERE id=?").run(alice.user.id);
 db.prepare("UPDATE users SET public_id=CAST(900000000000+id AS TEXT) WHERE id=?").run(bob.user.id);
 await new Promise((resolve,reject)=>{const ws=new WebSocket(`ws://127.0.0.1:${port}/ws`,{origin:'https://evil.example',headers:{Host:'mooted.app',Cookie:alice.cookie}});const timer=setTimeout(()=>{ws.terminate();reject(Error('WebSocket rejection timeout'))},5000);ws.on('error',reject);ws.on('close',code=>{clearTimeout(timer);try{assert.equal(code,1008);resolve()}catch(error){reject(error)}})});
 for(let i=0;i<21;i++){const response=await request('/api/login',{method:'POST',headers:{Origin:origin},body:{email:`missing${i}@example.test`,password:'no'}});assert.equal(response.status,i<20?401:429)}
 const backupPath=path.join(directory,'release-backup.db');
 const backup=spawnSync(process.execPath,['scripts/backup-database.mjs',backupPath],{env:{...process.env,MOOTED_DATA_DIR:directory},encoding:'utf8'});assert.equal(backup.status,0,backup.stderr);
 const restored=new Database(backupPath,{readonly:true});assert.equal(restored.prepare("SELECT COUNT(*) AS count FROM users WHERE email LIKE '%@example.test'").get().count,2);restored.close();
 const admin=spawnSync(process.execPath,['scripts/admin-account-id.mjs','releasealice@example.test'],{env:{...process.env,MOOTED_DATA_DIR:directory},encoding:'utf8'});assert.equal(admin.status,0,admin.stderr);assert.match(admin.stdout,new RegExp('MOOTED_PURPLE='+(900000000000+alice.user.id)+'\\b'));
 db.prepare("UPDATE users SET username='morgan' WHERE id=?").run(alice.user.id);
 const morganProfile=await (await request('/api/me',{cookie:alice.cookie})).json();assert.ok(morganProfile.user.badges.includes('staff'),'Morgan has the staff badge as well as staff access');
 const deletePath=`/api/staff/users/${bob.user.id}/account`;
 const deleteOptions={method:'DELETE',cookie:alice.cookie,headers:{Origin:origin},body:{confirmUsername:'releasebob',reason:'Deletion regression test'}};
 assert.equal((await request(deletePath,{...deleteOptions,cookie:bob.cookie})).status,403,'Staff cannot delete themselves');
 assert.equal((await request(deletePath,deleteOptions)).status,403,'Staff accounts are protected');
 assert.equal((await request(`/api/staff/users/${bob.user.id}/badges`,{method:'PATCH',cookie:alice.cookie,headers:{Origin:origin},body:{badges:['bug-hunter-green']}})).status,200,'Staff may give a bug hunter badge');
 assert.equal((await request(deletePath,deleteOptions)).status,403,'Profile badges do not change who is staff');
 assert.equal((await request(`/api/staff/users/${bob.user.id}/password`,{method:'POST',cookie:alice.cookie,headers:{Origin:origin},body:{newPassword:'Staff-reset-password-1'}})).status,403,'Staff cannot reset another staff account password');
 {const token=(await import('node:crypto')).randomBytes(32).toString('base64url');db.prepare('INSERT INTO sessions(user_id,token_hash,expires_at) VALUES(?,?,?)').run(bob.user.id,(await import('node:crypto')).createHash('sha256').update(token).digest('hex'),new Date(Date.now()+864e5).toISOString());bob.cookie='mooted_session='+token}
 db.prepare("UPDATE users SET badges_json='[]',public_id=? WHERE id=?").run(bob.user.publicId,bob.user.id);
 assert.equal((await request(`/api/staff/users/${bob.user.id}/badges`,{method:'PATCH',cookie:alice.cookie,headers:{Origin:origin},body:{badges:['staff']}})).status,403,'Only administrators give the staff badge');
 assert.equal((await request(deletePath,{...deleteOptions,cookie:bob.cookie})).status,403,'Ordinary users cannot delete through staff routes');
 const invalidDelete=await request(deletePath,{...deleteOptions,body:{confirmUsername:'wrong',reason:'Test'}});assert.equal(invalidDelete.status,400,await invalidDelete.text());
 const ownedServer=Number(db.prepare('INSERT INTO communities(public_id,owner_id,name,invite_code) VALUES(?,?,?,?)').run('98765000000003',bob.user.id,'Owned by Bob','owned-by-bob').lastInsertRowid);
 const moderationPath=`/api/staff/users/${bob.user.id}/moderation`;
 const ban=await request(moderationPath,{method:'POST',cookie:alice.cookie,headers:{Origin:origin},body:{action:'ban',reason:'Ban cutoff regression'}});
 assert.equal(ban.status,200,await ban.text());
 const dmPeer=async()=> (await (await request('/api/dms',{cookie:alice.cookie})).json()).conversations.find(c=>c.id===friendDm).members.find(m=>m.id===bob.user.id);
 assert.equal((await dmPeer()).deleted,undefined,'A fresh ban retains the normal profile');
 db.prepare("UPDATE user_moderation SET banned_at=datetime('now','-14 days','-1 second') WHERE user_id=?").run(bob.user.id);
 assert.equal((await dmPeer()).displayName,'Deleted User');
 const contactOptions={method:'POST',cookie:alice.cookie,headers:{Origin:origin}};
 assert.equal((await request('/api/friends/request',{...contactOptions,body:{username:'releasebob'}})).status,404);
 assert.equal((await request('/api/dms',{...contactOptions,body:{userId:bob.user.id}})).status,404);
 assert.equal((await request(`/api/dms/${friendDm}/messages`,{...contactOptions,body:{content:'Must be blocked'}})).status,403);
 await new Promise((resolve,reject)=>{
  const ws=new WebSocket(`ws://127.0.0.1:${port}/ws`,{origin,headers:{Host:'mooted.app',Cookie:alice.cookie}});
  const timeout=setTimeout(()=>{ws.terminate();reject(Error('Deleted profile voice check timed out'));},5000);
  ws.on('error',error=>{clearTimeout(timeout);reject(error);});
  ws.on('message',raw=>{
   const event=JSON.parse(String(raw));
   if(event.type==='ready')ws.send(JSON.stringify({type:'voice-join',channelId:`dm:${friendDm}`,peerId:'deleted-profile-test'}));
   if(event.type==='voice-error'||event.type==='voice-participants'){
    clearTimeout(timeout);ws.close();
    if(event.type==='voice-error')resolve();else reject(Error('Deleted profile accepted a call'));
   }
  });
 });
 const clear=await request(moderationPath,{...contactOptions,body:{action:'clear',reason:'Restore test account'}});
 assert.equal(clear.status,200);
 assert.equal((await dmPeer()).deleted,undefined,'Clearing a ban restores the profile');
 db.prepare("INSERT INTO account_violations(user_id,action,reason) VALUES(?,'warning','QA')").run(bob.user.id);
 // Older databases still have the tables of the paid plan that was removed; deleting an account has to clear them too.
 db.exec('CREATE TABLE plus_gifts(id INTEGER PRIMARY KEY,code TEXT,creator_id INTEGER NOT NULL REFERENCES users(id),period TEXT,redeemed_by INTEGER REFERENCES users(id),redeemed_at TEXT,revoked_at TEXT,inventory_owner_id INTEGER REFERENCES users(id));CREATE TABLE subscription_gift_credits(gift_id INTEGER PRIMARY KEY REFERENCES plus_gifts(id),user_id INTEGER NOT NULL REFERENCES users(id));CREATE TABLE user_subscriptions(user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,status TEXT)');
 db.prepare("INSERT INTO plus_gifts(code,creator_id,period,redeemed_by,inventory_owner_id) VALUES('deletion-qa',?,'month',?,?)").run(bob.user.id,alice.user.id,bob.user.id);
 const exportPath='/api/me/data.pdf';
 // The export needs the password again and is requested with POST; the old GET link is refused.
 const exportPassword='Temporary-test-password-123!',exportData=(cookie,body)=>request(exportPath,{method:'POST',cookie,headers:{Origin:origin},body});
 assert.equal((await request(exportPath)).status,401,'Only signed-in accounts can export their data');
 assert.equal((await request(exportPath+'?include=messages',{cookie:alice.cookie})).status,403,'A session alone cannot export');
 assert.equal((await exportData(alice.cookie,{include:'messages'})).status,403);
 assert.equal((await exportData(alice.cookie,{include:'channels',password:exportPassword})).status,400);
 const messagesExport=await exportData(bob.cookie,{include:'messages',password:exportPassword});
 assert.equal(messagesExport.status,401);
 const selectedExport=await exportData(alice.cookie,{include:'messages',password:exportPassword});
 assert.equal(selectedExport.status,200);
 assert.equal(Buffer.from(await selectedExport.arrayBuffer()).subarray(0,5).toString(),'%PDF-');
 const exported=await exportData(alice.cookie,{password:exportPassword});
 assert.equal(exported.status,200);
 assert.match(exported.headers.get('content-type'),/^application\/pdf/);
 assert.match(exported.headers.get('cache-control'),/no-store/);
 const exportBytes=Buffer.from(await exported.arrayBuffer());
 assert.equal(exportBytes.subarray(0,5).toString(),'%PDF-');
 assert.match(exportBytes.toString('latin1'),/\/URI \(https:\/\/mooted\.app\//,'The profile image is a clickable absolute URL');
 const erasedNote=path.join(directory,'note-uploads','erased-account.png');
 await fs.writeFile(erasedNote,'account-only attachment');
 db.prepare("INSERT INTO personal_notes(user_id,content,image_url) VALUES(?,'Erase this note','/note-uploads/erased-account.png')").run(bob.user.id);
 const forwardedCopy=Number(db.prepare(`INSERT INTO direct_messages(conversation_id,user_id,content,forwarded_author,forwarded_user_id)
   VALUES(?,?,?,?,?)`).run(friendDm,alice.user.id,`See <@${bob.user.publicId}>`,'releasebob',bob.user.id).lastInsertRowid);
 db.prepare("UPDATE direct_messages SET client_message_id='old-account-client-id' WHERE id=?").run(sentDmData.id);
 db.prepare("INSERT INTO community_audit_log(community_id,actor_id,action,target) VALUES(?,?,'MEMBER_KICK',?)").run(rosterCommunity,alice.user.id,String(bob.user.id));
 assert.equal((await request(deletePath,deleteOptions)).status,204,'Staff can delete an ordinary account');
 assert.equal(db.prepare('SELECT id FROM users WHERE id=?').get(bob.user.id),undefined);
 assert.equal(db.prepare('SELECT id FROM personal_notes WHERE user_id=?').get(bob.user.id),undefined);
 await assert.rejects(fs.access(erasedNote),{code:'ENOENT'});
 assert.equal(db.prepare('SELECT id FROM account_violations WHERE user_id=?').get(bob.user.id),undefined);
 assert.equal(db.prepare('SELECT id FROM plus_gifts WHERE creator_id=?').get(bob.user.id),undefined);
 const deletedConversation=(await (await request('/api/dms',{cookie:alice.cookie})).json()).conversations.find(c=>c.id===friendDm);
 assert.ok(deletedConversation.members.some(member=>member.deleted&&member.id!==bob.user.id));
 const history=await (await request(`/api/dms/${friendDm}/messages`,{cookie:alice.cookie})).json();
 assert.ok(!history.messages.some(message=>message.id===sentDmData.id),'Deletion by staff removes the messages of the account');
 assert.equal(db.prepare('SELECT id FROM direct_messages WHERE id=?').get(forwardedCopy),undefined,'Forwarded copies of them go too');
 assert.equal(db.prepare('SELECT id FROM communities WHERE id=?').get(ownedServer),undefined,'Servers the account owned are removed');
 assert.ok(db.prepare('SELECT id FROM communities WHERE id=?').get(rosterCommunity),'Servers it was only a member of stay');
 assert.equal(db.prepare("SELECT id FROM community_audit_log WHERE action='MEMBER_KICK' AND target=?").get(String(bob.user.id)),undefined);
 assert.equal((await request(`/api/dms/${friendDm}/messages`,{...contactOptions,body:{content:'Must be blocked'}})).status,403);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM sessions WHERE user_id=?').get(bob.user.id).n,0);
 assert.equal((await request('/api/me',{cookie:bob.cookie})).status,401,'Deleted sessions cannot authenticate');
 assert.ok(db.prepare("SELECT id FROM platform_audit_log WHERE method='DELETE' AND status=204 AND route='/api/staff/users/:id/account'").get(),'Deletion is audited');
 assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
 const recovery=await register('recoveryqa');
 const postAccount=(endpoint,body,cookie)=>request('/api/account/'+endpoint,{method:'POST',headers:{Origin:origin},body,cookie});
 const latestCode=async email=>{
  for(let i=0;i<40;i++){
   const mail=(await fs.readFile(mailLog,'utf8')).trim().split('\n').map(JSON.parse).reverse()
    .find(item=>item.to.includes(email)&&item.text.includes('Your verification code is '));
   if(mail)return mail.text.match(/code is ([A-Z0-9-]+)\./)[1]; // six digits, or XXXX-XXXX for password recovery
   await new Promise(resolve=>setTimeout(resolve,25));
  }
  throw Error('No verification email sent');
 };
 const resetEmail='recoveryqa@example.test',newEmail='recovery-new@example.test';
 const resetStart=await postAccount('recovery/start',{email:resetEmail});
 assert.equal(resetStart.status,200);
 const {token:resetCodeToken}=await resetStart.json();
 const resetCode=await latestCode(resetEmail);
 const checked=await postAccount('recovery/verify',{token:resetCodeToken,code:resetCode});
 assert.equal(checked.status,200,await checked.clone().text());
 const {token:resetToken}=await checked.json();
 assert.equal((await postAccount('recovery/verify',{token:resetCodeToken,code:resetCode})).status,400);
 const newPassword='Changed-password-123!';
 assert.equal((await postAccount('recovery/finish',{token:resetToken,password:newPassword})).status,204);
 assert.equal((await postAccount('recovery/finish',{token:resetToken,password:newPassword})).status,400);
 assert.equal((await request('/api/me',{cookie:recovery.cookie})).status,401);
 assert.ok(await bcrypt.compare(newPassword,db.prepare('SELECT password_hash FROM users WHERE id=?').get(recovery.user.id).password_hash));
 // Insert an isolated session because this test has already exhausted the login IP limit.
 const newSession='account-flow-test-session';
 const {createHash}=await import('node:crypto');
 db.prepare('INSERT INTO sessions(user_id,token_hash,expires_at) VALUES(?,?,?)').run(recovery.user.id,createHash('sha256').update(newSession).digest('hex'),new Date(Date.now()+3600000).toISOString());
 const flowCookie='mooted_session='+newSession;
 const startEmail=await postAccount('email/start',{},flowCookie);
 assert.equal(startEmail.status,200);
 const {token:oldToken}=await startEmail.json();
 const oldCode=await latestCode(resetEmail);
 assert.equal((await postAccount('email/send-new',{token:oldToken,email:newEmail},flowCookie)).status,400);
 const verifiedOld=await postAccount('email/verify-old',{token:oldToken,code:oldCode},flowCookie);
 assert.equal(verifiedOld.status,200);
 const {token:emailApproval}=await verifiedOld.json();
 const sentNew=await postAccount('email/send-new',{token:emailApproval,email:newEmail},flowCookie);
 assert.equal(sentNew.status,200);
 const {token:newToken}=await sentNew.json();
 const changed=await postAccount('email/finish',{token:newToken,code:await latestCode(newEmail)},flowCookie);
 assert.equal(changed.status,200);
 assert.equal((await changed.json()).user.email,newEmail);
 assert.equal((await request('/api/me',{cookie:flowCookie})).status,401);
 const verifiedCookie=changed.headers.getSetCookie().find(value=>value.startsWith('mooted_session=')).split(';')[0];
 const day=86400000;
 const schedule=async(method,fields,days)=>{
  const before=Date.now();
  const response=await postAccount('deletion',{method,...fields},verifiedCookie);
  assert.equal(response.status,200,await response.clone().text());
  const {dueAt}=await response.json();
  assert.ok(dueAt>=before+days*day-1000&&dueAt<=Date.now()+days*day+1000,'Deletion delay must match the selected number of days');
  assert.ok(db.prepare('SELECT 1 FROM users WHERE id=?').get(recovery.user.id));
 };
 const cancel=()=>request('/api/account/deletion',{method:'DELETE',headers:{Origin:origin},cookie:verifiedCookie});
 assert.equal((await postAccount('deletion',{method:'delayed'},verifiedCookie)).status,403,'Delayed deletion needs the password too');
 await schedule('delayed',{password:newPassword},30);
 assert.equal((await cancel()).status,204);
 await schedule('password',{password:newPassword},7);
 assert.equal((await cancel()).status,204);
 const deleteCodeResponse=await postAccount('deletion/code',{},verifiedCookie);
 assert.equal(deleteCodeResponse.status,200);
 const {token:deleteCodeToken}=await deleteCodeResponse.json();
 await schedule('code',{token:deleteCodeToken,code:await latestCode(newEmail)},7);
 db.prepare('UPDATE scheduled_account_deletions SET due_at=? WHERE user_id=?').run(Date.now()-1,recovery.user.id);
 let receipt;
 for(let i=0;i<40&&!receipt;i++){
  const mails=(await fs.readFile(mailLog,'utf8')).trim().split('\n').map(JSON.parse);
  receipt=mails.find(mail=>mail.to.includes(newEmail)&&mail.subject==='Your Mooted account has been deleted');
  if(!receipt)await new Promise(resolve=>setTimeout(resolve,50));
 }
 assert.ok(receipt,'A completed scheduled deletion sends a receipt');
 assert.equal(db.prepare('SELECT id FROM users WHERE id=?').get(recovery.user.id),undefined);
 assert.equal(db.prepare('SELECT email FROM account_deletion_receipts WHERE email=?').get(newEmail),undefined);
 // A browser-console script must hit the same message budget as the UI.
 let messageLimited=false,accepted=0;
 const beforeSpam=db.prepare('SELECT COUNT(*) AS count FROM community_messages WHERE channel_id=?').get(privateChannel).count;
 for(let i=0;i<16;i++){
  const response=await request(`/api/channels/${privateChannel}/messages`,{method:'POST',cookie:alice.cookie,headers:{Origin:origin},body:{content:'rl '+i}});
  if(response.status===429){const body=await response.json();assert.equal(body.code,'MESSAGE_RATE_LIMIT');messageLimited=true;break}
  assert.equal(response.status,201,await response.clone().text());accepted++;
 }
 assert.equal(messageLimited,true,'Rapid direct API sends must be message-limited');
 assert.equal(db.prepare('SELECT COUNT(*) AS count FROM community_messages WHERE channel_id=?').get(privateChannel).count,beforeSpam+accepted,'Rejected sends must not be saved');
 // Exhaust one IP budget, then verify all API route classes and methods are
 // rejected before auth, disabled-route handling, body parsing or handlers.
 let limited=false;
 for(let i=0;i<901;i++){
  const response=await request('/api/health?limit-check='+i);
  if(response.status===429){limited=true;assert.ok(Number(response.headers.get('retry-after'))>0);break}
 }
 assert.equal(limited,true,'Production API must have an IP-wide limit');
 for(const method of ['GET','HEAD','POST','PUT','PATCH','DELETE','OPTIONS']){
  for(const path of ['/api/health','/api/me','/api/login','/api/staff/users','/api/not-a-route','/api/v1/users/@me','/API/health']){
   const response=await request(path,{method});
   assert.equal(response.status,429,method+' '+path+' bypassed the ingress limit');
   assert.ok(Number(response.headers.get('retry-after'))>0);
  }
 }
 console.log('Every API method and public/private/staff/disabled/unknown route class is covered by the production ingress limit.');
 console.log('SQLite backup/restore and administrator setup helpers passed.');
 console.log('Production integration passed: fresh database, secure cookies/headers, CSRF, staff access, privilege escalation, private notes, safe errors, WebSocket origins and login throttling.');
}finally{
 db?.close();server.kill('SIGTERM');await new Promise(resolve=>server.exitCode!==null||server.signalCode!==null?resolve():server.once('exit',resolve));
 // Windows can hold a file for a moment longer. A failed cleanup must not hide why the test failed.
 await fs.rm(directory,{recursive:true,force:true,maxRetries:10,retryDelay:200}).catch(error=>console.warn('Could not remove the test folder:',error.message));
}
