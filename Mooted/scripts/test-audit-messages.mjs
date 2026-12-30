// Regression checks for the messages part of the security audit.
// Starts a real server from this checkout on a free loopback port with a throwaway data folder, talks to it over HTTP
// with ordinary signed-in sessions, and removes everything again. Exits non-zero on the first failed check.
import {nameTag} from './name-tag.mjs';
import {serverSource} from './source.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import Database from 'better-sqlite3';
import vm from 'node:vm';
import sharp from 'sharp';
import WebSocket from 'ws';
import {soundMessageKind} from '../src/message-sound-events.js';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'mooted-audit-messages-'));
const port=await new Promise(resolve=>{const probe=net.createServer().listen(0,'127.0.0.1',()=>{const {port}=probe.address();probe.close(()=>resolve(port))})});
const origin=`http://127.0.0.1:${port}`;
const server=spawn(process.execPath,['server.js'],{cwd:root,env:{...process.env,PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:dataDir,NODE_ENV:'',KLIPY_API_KEY:''},stdio:['ignore','pipe','pipe'],windowsHide:true});
let log='';server.stdout.on('data',chunk=>log+=chunk);server.stderr.on('data',chunk=>log+=chunk);
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const cleanup=()=>{try{server.kill()}catch{}};
process.on('exit',()=>{cleanup();try{fs.rmSync(dataDir,{recursive:true,force:true})}catch{}});

class Client{
  constructor(name){this.name=name;this.cookie=''}
  async req(method,url,body,{headers={}}={}){
    const h={Origin:origin,...headers};if(this.cookie)h.Cookie=this.cookie;
    let payload;if(body instanceof FormData)payload=body;else if(body!==undefined){h['Content-Type']='application/json';payload=JSON.stringify(body)}
    const response=await fetch(origin+url,{method,headers:h,body:payload,redirect:'manual'});
    for(const cookie of response.headers.getSetCookie?.()||[]){const pair=cookie.split(';')[0];if(pair.startsWith('mooted_session='))this.cookie=pair}
    const text=await response.text();let json;try{json=JSON.parse(text)}catch{json=text}
    return {status:response.status,json,headers:response.headers};
  }
  async register(){
    const tag=this.name+nameTag();
    this.username=tag;const response=await this.req('POST','/api/register',{email:`${tag}@example.test`,username:tag,displayName:this.name,password:'audit-pass-'+tag,birthday:'1990-01-01'});
    assert.ok(response.status<300,'register '+response.status+' '+JSON.stringify(response.json));
    this.id=(await this.req('GET','/api/me')).json.user.id;return this;
  }
}
const database=()=>new Database(path.join(dataDir,'mooted.db'),{fileMustExist:true});
const query=(sql,...args)=>{const db=database();try{return db.prepare(sql).all(...args)}finally{db.close()}};
const run=(sql,...args)=>{const db=database();try{return db.prepare(sql).run(...args)}finally{db.close()}};
const tinyPng=await sharp({create:{width:8,height:8,channels:3,background:'#c03'}}).png().toBuffer();
const imageForm=(caption='',name='picture.png')=>{const form=new FormData();form.append('image',new Blob([tinyPng],{type:'image/png'}),name);if(caption)form.append('caption',caption);return form};
const fileOnDisk=url=>path.join(dataDir,url.startsWith('/note-uploads/')?'note-uploads':'community-uploads',...decodeURIComponent(url.replace(/^\/(community|note)-uploads\//,'')).split('/'));
const fetchStatus=async(url,client)=>(await fetch(origin+url,{headers:client?{Cookie:client.cookie}:{}})).status;
const community=async(owner,name)=>{const form=new FormData();form.append('name',name);const response=await owner.req('POST','/api/communities',form);assert.equal(response.status,201,JSON.stringify(response.json));const id=response.json.community.id;return {id,invite:response.json.community.inviteCode,channel:query("SELECT id FROM community_channels WHERE community_id=? AND kind='text' ORDER BY position,id",id)[0].id}};
const join=async(client,code)=>assert.ok((await client.req('POST','/api/communities/join',{invite:code})).status<300);
const befriend=async(a,b)=>{await a.req('POST','/api/friends/request',{username:b.username});assert.ok((await b.req('POST','/api/friends/request',{username:a.username})).status<300)};
const dmWith=async(a,b)=>{const response=await a.req('POST','/api/dms',{userId:b.id});assert.ok([200,201].includes(response.status),JSON.stringify(response.json));return response.json.id};

// channelViewerIds must give exactly the per-member can(…,'viewChannel',…) answer. Both are taken from server.js and
// run on randomised in-memory fixtures with roles, Administrator, role overrides, member overrides and odd stored JSON.
{
  const source=serverSource(),slice=(from,to)=>{const start=source.indexOf(from),end=source.indexOf(to,start);assert.ok(start>=0&&end>start,'slice '+from);return source.slice(start,end)};
  const fixture=new Database(':memory:');
  fixture.exec(`CREATE TABLE communities(id INTEGER PRIMARY KEY,owner_id INTEGER);CREATE TABLE community_members(community_id INTEGER,user_id INTEGER,timeout_until TEXT,PRIMARY KEY(community_id,user_id));
    CREATE TABLE community_roles(id INTEGER PRIMARY KEY,community_id INTEGER,name TEXT,permissions_json TEXT);CREATE TABLE community_member_roles(community_id INTEGER,user_id INTEGER,role_id INTEGER,PRIMARY KEY(community_id,user_id,role_id));
    CREATE TABLE community_channel_overrides(channel_id INTEGER,role_id INTEGER,allow_json TEXT,deny_json TEXT,PRIMARY KEY(channel_id,role_id));CREATE TABLE community_channel_member_overrides(channel_id INTEGER,user_id INTEGER,allow_json TEXT,deny_json TEXT,PRIMARY KEY(channel_id,user_id))`);
  const context={db:fixture,Proxy,JSON,Object,Number,Boolean,Date,Map,Set};
  vm.runInNewContext(slice('const communityMembership=','const communityRolePreviewPermissions=')+'\n'+slice('const can=','\n')+'\n'+slice('const channelViewerIds=',"app.get('/api/channels/:id/members'")+'\nObject.assign(globalThis,{can,channelViewerIds})',context);
  let seed=7;const random=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648,pick=list=>list[Math.floor(random()*list.length)];
  const permissionJson=()=>pick(['{}','{"viewChannel":true}','{"viewChannel":false}','{"viewChannel":true,"sendMessages":true}','{"administrator":true}','{"viewChannel":"yes"}','{"viewChannel":1}','[]','{"manageMessages":true}','{"viewChannel":true}']);
  const overrideJson=()=>pick(['{}','{}','{"viewChannel":true}','{"viewChannel":false}','{"viewChannel":1}','{"viewChannel":0}','{"sendMessages":true}','[]','"viewChannel"','']);
  let compared=0;
  for(let round=0;round<300;round++){
    for(const table of ['communities','community_members','community_roles','community_member_roles','community_channel_overrides','community_channel_member_overrides'])fixture.exec('DELETE FROM '+table);
    const members=Array.from({length:2+Math.floor(random()*25)},(_,index)=>index+1),channel=10+Math.floor(random()*3);
    fixture.prepare('INSERT INTO communities VALUES(1,?)').run(random()<0.9?1:999);fixture.prepare('INSERT INTO communities VALUES(2,500)').run();
    for(const id of members)fixture.prepare('INSERT INTO community_members VALUES(1,?,?)').run(id,random()<0.1?'2999-01-01T00:00:00Z':null);
    const roles=[[1,'@everyone']];for(let id=2;id<2+Math.floor(random()*6);id++)roles.push([id,random()<0.05?'@everyone':'Role '+id]);
    for(const [id,name] of roles)fixture.prepare('INSERT INTO community_roles VALUES(?,1,?,?)').run(id,name,name==='@everyone'&&id===1?pick(['{"viewChannel":true}','{}','{"viewChannel":true}']):permissionJson());
    fixture.prepare("INSERT INTO community_roles VALUES(99,2,'Elsewhere','{\"administrator\":true}')").run();
    for(const id of members){if(random()<0.7)fixture.prepare('INSERT OR IGNORE INTO community_member_roles VALUES(1,?,1)').run(id);for(const [role] of roles.slice(1))if(random()<0.35)fixture.prepare('INSERT OR IGNORE INTO community_member_roles VALUES(1,?,?)').run(id,role);if(random()<0.05)fixture.prepare('INSERT OR IGNORE INTO community_member_roles VALUES(1,?,99)').run(id)}
    for(const [role] of roles)if(random()<0.6)fixture.prepare('INSERT INTO community_channel_overrides VALUES(?,?,?,?)').run(channel,role,overrideJson(),overrideJson());
    for(const id of members)if(random()<0.2)fixture.prepare('INSERT INTO community_channel_member_overrides VALUES(?,?,?,?)').run(channel,id,overrideJson(),overrideJson());
    if(random()<0.3)fixture.prepare('INSERT INTO community_channel_overrides VALUES(?,1,?,?)').run(channel+100,'{}','{"viewChannel":true}');
    const expected=members.filter(id=>context.can(1,id,'viewChannel',channel)),actual=context.channelViewerIds(1,channel);
    assert.deepEqual([...actual].sort((a,b)=>a-b),expected,`round ${round}: channelViewerIds differs from can()`);compared+=members.length;
  }
  // 20,000 members: the old per-member can() took over two seconds here.
  fixture.exec(`DELETE FROM community_members;DELETE FROM community_member_roles;DELETE FROM community_channel_member_overrides;DELETE FROM community_channel_overrides;DELETE FROM community_roles;
    INSERT INTO community_roles VALUES(1,1,'@everyone','{}'),(2,1,'Readers','{"viewChannel":true}')`);
  fixture.transaction(()=>{for(let id=1;id<=20000;id++){fixture.prepare('INSERT INTO community_members VALUES(1,?,NULL)').run(id);if(id%3===0)fixture.prepare('INSERT INTO community_member_roles VALUES(1,?,2)').run(id)}})();
  const started=performance.now(),viewers=context.channelViewerIds(1,10).length,elapsed=performance.now()-started;
  assert.ok(elapsed<400,`20,000 members took ${elapsed.toFixed(0)} ms`);
  fixture.close();console.log(`ok   M18 channelViewerIds equals can() for ${compared} member/channel pairs; 20,000 members in ${elapsed.toFixed(0)} ms (${viewers} viewers)`);
}
const checks=[];const check=(name,fn)=>checks.push([name,fn]);

let alice,bob,eve,mallory,main,eveServer;
check('setup',async()=>{
  for(let i=0;i<150;i++){try{if((await fetch(origin+'/api/health')).ok)break}catch{}await sleep(200)}
  alice=await new Client('alice').register();bob=await new Client('bob').register();eve=await new Client('eve').register();mallory=await new Client('mallory').register();
  main=await community(alice,'Audit main');await join(bob,main.invite);await join(eve,main.invite);
  eveServer=await community(eve,'Eve server');
  await befriend(alice,bob);await befriend(eve,bob);
});

// deleting a forwarded copy must not delete the file the original still shows; the last reference removes it.
check('M9 forwarded copies keep the original file',async()=>{
  const upload=await alice.req('POST',`/api/channels/${main.channel}/messages/image`,imageForm('original'));assert.equal(upload.status,201);
  const url=upload.json.imageUrl;assert.equal(await fetchStatus(url),200);
  const intoServer=await eve.req('POST',`/api/community-messages/${upload.json.id}/forward`,{channelId:eveServer.channel});assert.equal(intoServer.status,201);
  assert.equal((await eve.req('DELETE',`/api/community-messages/${intoServer.json.id}`)).status,204);
  const intoDm=await eve.req('POST',`/api/community-messages/${upload.json.id}/forward`,{destinationType:'dm',conversationId:await dmWith(eve,bob)});assert.equal(intoDm.status,201);
  assert.equal((await eve.req('DELETE',`/api/dm-messages/${intoDm.json.id}`)).status,204);
  await sleep(300);
  assert.equal(await fetchStatus(url),200,'the original still loads after both copies are deleted');
  // Once the last row that references the file is deleted the file is removed.
  assert.equal((await alice.req('DELETE',`/api/community-messages/${upload.json.id}`)).status,204);await sleep(300);
  assert.equal(fs.existsSync(fileOnDisk(url)),false,'the last delete removes the file');
  // Expiry: the expired row's file stays while a forwarded copy still references it.
  const second=await alice.req('POST',`/api/channels/${main.channel}/messages/image`,imageForm('expires'));
  const copy=await eve.req('POST',`/api/community-messages/${second.json.id}/forward`,{channelId:eveServer.channel});assert.equal(copy.status,201);
  run("UPDATE community_messages SET image_expires_at='2000-01-01T00:00:00.000Z' WHERE id=?",second.json.id);
  run("UPDATE community_messages SET image_expires_at='2999-01-01T00:00:00.000Z' WHERE id=?",copy.json.id);
  expiry={id:second.json.id,url:second.json.imageUrl,since:Date.now()};
});
let expiry;

// guards decide from the matched route, so changing the path's case or adding a trailing slash changes nothing.
check('M10 DM block and send limiter ignore path case and trailing slash',async()=>{
  assert.equal(soundMessageKind('/API/Channels/4/messages/'),'mention');assert.equal(soundMessageKind('/api/DMS/4/messages/image'),'dm');assert.equal(soundMessageKind('/'),null);
  await befriend(eve,mallory);const conversation=await dmWith(mallory,eve);
  assert.equal((await mallory.req('POST',`/api/dms/${conversation}/messages`,{content:'before the block'})).status,201);
  assert.equal((await eve.req('POST',`/api/users/${mallory.id}/block`)).status,204);
  for(const url of [`/api/dms/${conversation}/messages`,`/API/dms/${conversation}/messages`,`/api/DMS/${conversation}/messages`,`/api/dms/${conversation}/messages/`,`/api/dms/${conversation}/Messages/gif`])assert.equal((await mallory.req('POST',url,{content:'after the block',url:'https://static.klipy.com/x.gif'})).status,403,url);
  const spammer=await new Client('spammer').register();await join(spammer,main.invite);
  for(const url of [`/api/channels/${main.channel}/messages/`,`/API/Channels/${main.channel}/messages`]){
    const codes=[];for(let i=0;i<17;i++)codes.push((await spammer.req('POST',url,{content:'burst '+i})).status);
    assert.ok(codes.includes(429),url+' is rate limited: '+codes.join(','));
    run('DELETE FROM community_messages WHERE user_id=?',spammer.id);await sleep(20500);
  }
});

// suppressEmbeds needs authorship or Manage Messages, and outsiders cannot tell whether a message exists.
// an author who was kicked can no longer edit what they wrote.
check('M12 and L6 message edits need access to the channel',async()=>{
  const message=await alice.req('POST',`/api/channels/${main.channel}/messages`,{content:'see https://example.com'});assert.equal(message.status,201);
  assert.equal((await mallory.req('PATCH',`/api/community-messages/${message.json.id}`,{suppressEmbeds:true})).status,404,'outsider');
  assert.equal((await mallory.req('PATCH','/api/community-messages/99999999',{suppressEmbeds:true})).status,404,'unknown id answers the same');
  assert.equal((await bob.req('PATCH',`/api/community-messages/${message.json.id}`,{suppressEmbeds:true})).status,403,'member who is not the author');
  assert.equal(query('SELECT suppress_embeds FROM community_messages WHERE id=?',message.json.id)[0].suppress_embeds,0);
  assert.equal((await alice.req('PATCH',`/api/community-messages/${message.json.id}`,{suppressEmbeds:true})).status,204,'author');
  assert.equal(query('SELECT suppress_embeds FROM community_messages WHERE id=?',message.json.id)[0].suppress_embeds,1);
  const kicked=await new Client('kicked').register();await join(kicked,main.invite);
  const own=await kicked.req('POST',`/api/channels/${main.channel}/messages`,{content:'my words'});assert.equal(own.status,201);
  assert.equal((await kicked.req('PATCH',`/api/community-messages/${own.json.id}`,{content:'edited while a member'})).status,204);
  assert.equal((await alice.req('DELETE',`/api/communities/${main.id}/members/${kicked.id}`)).status,204);
  assert.equal((await kicked.req('PATCH',`/api/community-messages/${own.json.id}`,{content:'edited after the kick'})).status,404);
  assert.equal(query('SELECT content FROM community_messages WHERE id=?',own.json.id)[0].content,'edited while a member');
});

// forwards follow the mention permissions and AutoMod of the target channel; "hi.@everyone" is not a mention.
// forwarding an attachment needs Attach Files in the target channel.
check('M11 and L7 forwards follow the target channel rules',async()=>{
  const mentions=async()=>(await bob.req('GET','/api/communities')).json.communities.find(item=>item.id===main.id).mentionCount;
  const events=[];const socket=new WebSocket(`ws://127.0.0.1:${port}/ws`,{headers:{Cookie:bob.cookie,Origin:origin}});
  await new Promise((resolve,reject)=>{socket.on('open',resolve);socket.on('error',reject)});
  socket.on('message',data=>{try{const event=JSON.parse(data);if(event.type==='message-notification')events.push(event)}catch{}});
  const before=await mentions();
  const harmless=await eve.req('POST',`/api/channels/${main.channel}/messages`,{content:'harmless'});assert.equal(harmless.status,201);
  assert.equal((await eve.req('POST',`/api/channels/${main.channel}/messages`,{content:'@everyone direct'})).status,403);
  assert.equal((await eve.req('POST',`/api/community-messages/${harmless.json.id}/forward`,{channelId:main.channel,comment:'@everyone free stuff'})).status,403,'forward comment needs Mention Everyone');
  assert.equal((await eve.req('POST',`/api/channels/${main.channel}/messages`,{content:'hi.@everyone'})).status,201);
  const announcement=await alice.req('POST',`/api/channels/${main.channel}/messages`,{content:'@everyone big news'});assert.equal(announcement.status,201);
  await sleep(500);assert.equal(await mentions(),before+1,'only the owner\'s real @everyone counts');
  const forwarded=await eve.req('POST',`/api/community-messages/${announcement.json.id}/forward`,{channelId:main.channel});assert.equal(forwarded.status,201);
  assert.ok(!/(^|\s)@everyone\b/.test(query('SELECT content FROM community_messages WHERE id=?',forwarded.json.id)[0].content),'forwarded @everyone is neutralised');
  await sleep(800);assert.equal(await mentions(),before+1,'the forward does not raise the badge');
  assert.ok(!events.some(event=>event.messageId===forwarded.json.id),'the forward sends no notification');
  assert.ok(events.some(event=>event.messageId===announcement.json.id),'the real @everyone notified (sanity check)');
  socket.close();
  // AutoMod: a message that AutoMod would block cannot be forwarded into the channel either.
  const elsewhere=await eve.req('POST',`/api/channels/${eveServer.channel}/messages`,{content:'this has forbiddenword inside'});assert.equal(elsewhere.status,201);
  const settings=JSON.parse(query('SELECT settings_json FROM communities WHERE id=?',main.id)[0].settings_json||'{}');
  run('UPDATE communities SET settings_json=? WHERE id=?',JSON.stringify({...settings,autoMod:{enabled:true,rules:[{id:'r1',name:'Words',enabled:true,keywords:['forbiddenword'],blockMessage:true}]}}),main.id);
  assert.equal((await eve.req('POST',`/api/channels/${main.channel}/messages`,{content:'forbiddenword'})).json.code,'AUTOMOD_BLOCKED');
  const blocked=await eve.req('POST',`/api/community-messages/${elsewhere.json.id}/forward`,{channelId:main.channel});assert.equal(blocked.json.code,'AUTOMOD_BLOCKED','community forward');
  const eveBob=await dmWith(eve,bob);const dmSource=await eve.req('POST',`/api/dms/${eveBob}/messages`,{content:'dm forbiddenword'});assert.equal(dmSource.status,201);
  assert.equal((await eve.req('POST',`/api/dm-messages/${dmSource.json.id}/forward`,{destinationType:'channel',channelId:main.channel})).json.code,'AUTOMOD_BLOCKED','DM forward');
  run('UPDATE communities SET settings_json=? WHERE id=?',JSON.stringify(settings),main.id);
  // Attach Files denied for @everyone in the target channel.
  const image=await eve.req('POST',`/api/channels/${eveServer.channel}/messages/image`,imageForm('mine'));assert.equal(image.status,201);
  const everyoneRole=query("SELECT id FROM community_roles WHERE community_id=? AND name='@everyone'",main.id)[0].id;
  run("INSERT OR REPLACE INTO community_channel_overrides(channel_id,role_id,allow_json,deny_json) VALUES(?,?,'{}','{\"attachFiles\":true}')",main.channel,everyoneRole);
  assert.equal((await eve.req('POST',`/api/channels/${main.channel}/messages/image`,imageForm('direct'))).status,403);
  assert.equal((await eve.req('POST',`/api/community-messages/${image.json.id}/forward`,{channelId:main.channel})).status,403,'forwarded attachment');
  run('DELETE FROM community_channel_overrides WHERE channel_id=? AND role_id=?',main.channel,everyoneRole);
  assert.equal((await eve.req('POST',`/api/community-messages/${image.json.id}/forward`,{channelId:main.channel})).status,201,'allowed again without the override');
});

// access is checked before the upload is stored or processed, and multipart field counts are bounded.
check('L8 uploads are refused before processing',async()=>{
  const folders=()=>fs.readdirSync(path.join(dataDir,'community-uploads')).length,before=folders();
  assert.equal((await mallory.req('POST',`/api/channels/${main.channel}/messages/image`,imageForm('outsider'))).status,403);
  assert.equal((await mallory.req('POST',`/api/dms/999999/messages/image`,imageForm('nobody'))).status,404);
  assert.equal(folders(),before,'nothing was written for refused uploads');
  const crowded=imageForm('crowded');for(let i=0;i<20;i++)crowded.append('extra'+i,'x');
  assert.equal((await bob.req('POST',`/api/channels/${main.channel}/messages/image`,crowded)).status,400,'too many fields');
  const long=imageForm('x'.repeat(20000));assert.equal((await bob.req('POST',`/api/channels/${main.channel}/messages/image`,long)).status,400,'oversized field');
  const ok=await bob.req('POST',`/api/channels/${main.channel}/messages/image`,imageForm('é'.repeat(1400)));assert.equal(ok.status,201,'a long caption still fits'); // within the 1,500-character limit of an account without Plus
});

// only GIF provider hosts turn a .gif link into an inline image.
check('L9 GIF links embed only from provider hosts',async()=>{
  const sent=await bob.req('POST',`/api/channels/${main.channel}/messages`,{content:'look https://tracker.example/pixel.gif'});assert.equal(sent.status,201);
  assert.equal(query('SELECT image_url FROM community_messages WHERE id=?',sent.json.id)[0].image_url,'','foreign host stays a link');
  const giphy=await bob.req('POST',`/api/channels/${main.channel}/messages`,{content:'https://media.giphy.com/media/abc/giphy.gif'});
  assert.equal(query('SELECT image_url FROM community_messages WHERE id=?',giphy.json.id)[0].image_url,'https://media.giphy.com/media/abc/giphy.gif');
  assert.equal(query('SELECT image_url FROM community_messages WHERE id=?',(await bob.req('POST',`/api/channels/${main.channel}/messages`,{content:'https://giphy.com.tracker.example/a.gif'})).json.id)[0].image_url,'');
});

// I4, I11, I13, I14 and L37 (regenerating a webhook token).
check('I4 I11 I13 I14 L37 smaller checks',async()=>{
  // a reaction is one emoji or a custom emoji token.
  const target=await alice.req('POST',`/api/channels/${main.channel}/messages`,{content:'react to me'});
  for(const emoji of ['👍','👍🏽','🇳🇱','1️⃣'])assert.equal((await bob.req('PUT',`/api/community-messages/${target.json.id}/reactions`,{emoji})).status,204,emoji);
  for(const emoji of ['hello','👍👍','x'.repeat(40),'<b>'])assert.equal((await bob.req('PUT',`/api/community-messages/${target.json.id}/reactions`,{emoji})).status,400,emoji);
  run("INSERT INTO community_message_reactions(message_id,user_id,emoji) VALUES(?,?,'legacy text')",target.json.id,bob.id);
  assert.equal((await bob.req('PUT',`/api/community-messages/${target.json.id}/reactions`,{emoji:'legacy text'})).status,204,'an old invalid reaction can still be removed');
  assert.equal(query("SELECT COUNT(*) AS count FROM community_message_reactions WHERE emoji='legacy text'")[0].count,0);
  // uploads are sandboxed when opened directly; PDFs stay inline for the viewer.
  const image=await alice.req('POST',`/api/channels/${main.channel}/messages/image`,imageForm('headers'));
  const served=await fetch(origin+image.json.imageUrl);assert.equal(served.status,200);
  assert.match(served.headers.get('content-security-policy')||'',/sandbox/);assert.equal(served.headers.get('x-content-type-options'),'nosniff');assert.equal(served.headers.get('content-disposition'),null);
  const pdfForm=new FormData();pdfForm.append('image',new Blob([Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n')],{type:'application/pdf'}),'doc.pdf');
  const pdf=await alice.req('POST',`/api/channels/${main.channel}/messages/image`,pdfForm);assert.equal(pdf.status,201,JSON.stringify(pdf.json));
  const pdfServed=await fetch(origin+pdf.json.imageUrl);assert.doesNotMatch(pdfServed.headers.get('content-security-policy')||'',/sandbox/);assert.equal(pdfServed.headers.get('content-disposition'),null);
  const stray=path.join(dataDir,'community-uploads','stray.html');fs.writeFileSync(stray,'<script>1</script>');
  const html=await fetch(origin+'/community-uploads/stray.html');assert.equal(html.headers.get('content-disposition'),'attachment');assert.match(html.headers.get('content-security-policy')||'',/sandbox/);
  // removing a follow needs access to the channel, like listing it.
  const role=Number(run("INSERT INTO community_roles(community_id,name,permissions_json,position) VALUES(?,'Hooks','{\"manageWebhooks\":true}',1)",main.id).lastInsertRowid);
  run('INSERT INTO community_member_roles(community_id,user_id,role_id) VALUES(?,?,?)',main.id,bob.id,role);
  run("INSERT INTO community_channel_member_overrides(channel_id,user_id,allow_json,deny_json) VALUES(?,?,'{}','{\"viewChannel\":true}')",main.channel,bob.id);
  run('INSERT INTO announcement_follows(source_channel_id,target_channel_id,creator_id) VALUES(?,?,?)',eveServer.channel,main.channel,alice.id);
  assert.equal((await bob.req('DELETE',`/api/channels/${main.channel}/integrations/follows/${eveServer.channel}`)).status,403);
  assert.equal(query('SELECT COUNT(*) AS count FROM announcement_follows WHERE target_channel_id=?',main.channel)[0].count,1);
  run('DELETE FROM community_channel_member_overrides WHERE channel_id=? AND user_id=?',main.channel,bob.id);
  assert.equal((await bob.req('DELETE',`/api/channels/${main.channel}/integrations/follows/${eveServer.channel}`)).status,204);
  // emoji names longer than 32 characters are refused at creation, as on rename.
  const emoji=new FormData();emoji.append('image',new Blob([tinyPng],{type:'image/png'}),'e.png');emoji.append('name','x'.repeat(33));
  assert.equal((await alice.req('POST',`/api/communities/${main.id}/expressions`,emoji)).status,400);
  // a webhook token can be replaced; the old URL stops working.
  const hook=await alice.req('POST',`/api/communities/${main.id}/webhooks`,{name:'Hook',channelId:main.channel});assert.equal(hook.status,201);
  assert.equal((await fetch(`${origin}/api/webhooks/${hook.json.token}`)).status,200);
  assert.equal((await mallory.req('POST',`/api/communities/${main.id}/webhooks/${hook.json.id}/token`)).status,403);
  const fresh=await alice.req('POST',`/api/communities/${main.id}/webhooks/${hook.json.id}/token`);assert.equal(fresh.status,200);assert.notEqual(fresh.json.token,hook.json.token);assert.ok(fresh.json.url.endsWith(fresh.json.token));
  assert.equal((await fetch(`${origin}/api/webhooks/${hook.json.token}`)).status,404);assert.equal((await fetch(`${origin}/api/webhooks/${fresh.json.token}`)).status,200);
});

// The expiry job runs once a minute; checked last so the wait overlaps with the other checks.
check('M9 expiry keeps a file that a forwarded copy still shows',async()=>{
  await sleep(Math.max(0,expiry.since+62000-Date.now()));
  assert.equal(query('SELECT image_url FROM community_messages WHERE id=?',expiry.id)[0].image_url,'','the expired row is cleared');
  assert.equal(await fetchStatus(expiry.url),200,'the forwarded copy keeps the file');
});

let failed=0;
for(const [name,fn] of checks){
  try{await fn();console.log('ok  ',name)}
  catch(error){failed++;console.error('FAIL',name,'\n',error);if(name==='setup')break}
}
cleanup();
if(failed){console.error(`${failed} check(s) failed\n`+log.split('\n').slice(-15).join('\n'));process.exit(1)}
console.log('All audit message checks passed.');
