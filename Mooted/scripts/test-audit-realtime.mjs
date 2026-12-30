// Regression tests for the realtime audit fixes (voice, WebSocket, live invalidation, push).
// Starts its own server from this tree on 127.0.0.1 with a throwaway data directory and removes it afterwards.
import {nameTag} from './name-tag.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import WebSocket from 'ws';
import {createVoiceRelay,voiceConfiguration} from '../src/voice-config.js';
import {securityEvent,addressPrefix} from '../src/security-log.js';

const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const data=await fs.mkdtemp(path.join(os.tmpdir(),'mooted-audit-realtime-'));
const port=Number(process.env.AUDIT_REALTIME_PORT||4406),base=`http://127.0.0.1:${port}`;
const sockets=[];let server,log='';
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function cleanup(){
 for(const socket of sockets)socket.terminate();
 if(server&&server.exitCode===null){const exited=new Promise(resolve=>server.once('exit',resolve));server.kill();await exited}
 await sleep(200);await fs.rm(data,{recursive:true,force:true,maxRetries:5,retryDelay:200}).catch(()=>{});
}
let users=0;
async function api(user,method,url,body){
 const headers={Origin:base};if(user?.cookie)headers.Cookie=user.cookie;let payload;
 if(body instanceof FormData)payload=body;else if(body!==undefined){headers['Content-Type']='application/json';payload=JSON.stringify(body)}
 const response=await fetch(base+url,{method,headers,body:payload}),text=await response.text();let json;try{json=JSON.parse(text)}catch{json=text}
 return {status:response.status,body:json};
}
async function register(prefix){
 const name=`${prefix}${++users}x${nameTag(4)}`;
 const response=await fetch(base+'/api/register',{method:'POST',headers:{'Content-Type':'application/json',Origin:base},body:JSON.stringify({email:name+'@example.test',username:name,displayName:name,password:'Passw0rd!x-test',birthday:'1990-01-01'})});
 const cookie=response.headers.getSetCookie().map(value=>value.split(';')[0]).find(value=>value.startsWith('mooted_session='));
 assert.ok(cookie,'register '+response.status);
 const user={username:name,cookie};user.id=(await api(user,'GET','/api/me')).body.user.id;return user;
}
function connect(user){
 return new Promise((resolve,reject)=>{
  const socket=new WebSocket(base.replace('http','ws')+'/ws',{headers:{Cookie:user.cookie,Origin:base}});sockets.push(socket);
  socket.events=[];socket.on('message',raw=>{try{socket.events.push(JSON.parse(String(raw)))}catch{}});socket.on('error',()=>{});
  socket.once('close',(code,reason)=>{socket.closedWith={code,reason:String(reason)};reject(Error('closed '+code))});
  socket.on('message',function ready(raw){if(JSON.parse(String(raw)).type==='ready'){socket.off('message',ready);resolve(socket)}});
 });
}
const send=(socket,event)=>socket.send(JSON.stringify(event));
const of=(socket,type)=>socket.events.filter(event=>event.type===type);
async function community(owner,name){
 const form=new FormData();form.set('name',name);const created=await api(owner,'POST','/api/communities',form);assert.equal(created.status,201);
 return created.body.community;
}
const detail=async(user,id)=>(await api(user,'GET','/api/communities/'+id)).body;
const join=async(user,invite)=>assert.equal((await api(user,'POST','/api/communities/join',{invite})).status<300,true);

try{
 server=spawn(process.execPath,['server.js'],{cwd:root,env:{...process.env,PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:data,NODE_ENV:'',MOOTED_TURN_URLS:'turn:relay.example.test:3478',MOOTED_TURN_SECRET:'t'.repeat(40),MOOTED_STUN_URLS:''},windowsHide:true,stdio:['ignore','pipe','pipe']});
 server.stdout.on('data',chunk=>log+=chunk);server.stderr.on('data',chunk=>log+=chunk);
 for(let attempt=0;attempt<100;attempt++){await sleep(200);try{if((await fetch(base+'/api/health')).ok)break}catch{}if(server.exitCode!==null)throw Error('server exited:\n'+log)}

 const owner=await register('own'),member=await register('mem'),late=await register('late');
 const space=await community(owner,'Realtime audit');await join(member,space.inviteCode);await join(late,space.inviteCode);
 let info=await detail(owner,space.id);
 const voice=info.channels.find(channel=>channel.kind==='voice'),text=info.channels.find(channel=>channel.kind==='text'),everyone=info.roles.find(role=>role.name==='@everyone');

 // a member who can see a voice channel but lacks Connect cannot join it; lacking Speak joins server-muted.
 assert.equal((await api(owner,'PUT',`/api/channels/${voice.id}/overrides/${everyone.id}`,{allow:{},deny:{connect:true}})).status,204);
 const ownerVoice=await connect(owner),memberVoice=await connect(member);
 send(ownerVoice,{type:'voice-join',channelId:voice.id,peerId:'owner-peer-0001'});await sleep(250);
 send(memberVoice,{type:'voice-join',channelId:voice.id,peerId:'member-peer-0001'});await sleep(300);
 assert.equal(of(memberVoice,'voice-error').length,1,'Connect denied must refuse voice-join');
 assert.equal(of(memberVoice,'voice-participants').length,0);
 assert.equal(of(ownerVoice,'voice-peer-joined').length,0);
 assert.equal((await api(owner,'PUT',`/api/channels/${voice.id}/overrides/${everyone.id}`,{allow:{},deny:{speak:true}})).status,204);
 send(memberVoice,{type:'voice-join',channelId:voice.id,peerId:'member-peer-0002'});await sleep(300);
 const joined=of(memberVoice,'voice-participants')[0];
 assert.ok(joined,'Connect allowed must join');assert.equal(joined.self.serverMuted,true,'Speak denied joins server-muted');assert.equal(joined.self.muted,true);
 send(memberVoice,{type:'voice-state',muted:false,deafened:false});await sleep(200);
 assert.equal(of(ownerVoice,'voice-participant-state').every(event=>event.muted===true),true,'Self-unmute cannot lift a missing Speak permission');
 send(memberVoice,{type:'voice-leave'});
 assert.equal((await api(owner,'PUT',`/api/channels/${voice.id}/overrides/${everyone.id}`,{allow:{},deny:{}})).status,204);
 console.log('Connect is required to join voice; members without Speak are server-muted.');

 // moderator disconnects, timeouts, moves, channel deletion and bans remove the peer on the server.
 const lateVoice=await connect(late);
 const joinVoice=async(socket,peerId,channelId=voice.id)=>{socket.events.length=0;send(socket,{type:'voice-join',channelId,peerId});await sleep(250);return of(socket,'voice-participants')[0]};
 const lateSees=async peerId=>{const seen=(await joinVoice(lateVoice,peerId)).participants.map(item=>item.peerId);send(lateVoice,{type:'voice-leave'});await sleep(100);return seen};
 assert.ok(await joinVoice(memberVoice,'member-peer-0003'));
 send(ownerVoice,{type:'voice-moderate',targetPeerId:'member-peer-0003',action:'disconnect'});await sleep(250);
 assert.deepEqual(of(memberVoice,'voice-force-state').map(event=>event.action),['disconnect']);
 memberVoice.events.length=0;assert.deepEqual(await lateSees('late-peer-0001'),['owner-peer-0001'],'A disconnected member is gone on the server');
 assert.equal(of(memberVoice,'voice-peer-joined').length,0);
 assert.ok(await joinVoice(memberVoice,'member-peer-0004'));
 assert.equal((await api(owner,'POST',`/api/communities/${space.id}/members/${member.id}/mod-action`,{action:'timeout',minutes:5})).status<300,true);
 await sleep(2100);ownerVoice.events.length=0;
 send(memberVoice,{type:'voice-signal',targetPeerId:'owner-peer-0001',description:{type:'offer',sdp:'v=0 timed out'}});await sleep(250);
 const voiceMembers=async()=>(await api(owner,'GET','/api/communities')).body.communities.find(item=>item.id===space.id).voiceMembers.map(item=>item.id);
 assert.equal(of(ownerVoice,'voice-signal').length,0,'A timed-out member cannot signal');assert.deepEqual(await voiceMembers(),[owner.id],'and is no longer in the room');
 assert.equal((await api(owner,'POST',`/api/communities/${space.id}/members/${member.id}/mod-action`,{action:'timeout',minutes:0})).status<300,true);
 // A permission change takes effect on the next signal or state frame without the override route knowing about voice.
 assert.ok(await joinVoice(memberVoice,'member-peer-0008'));ownerVoice.events.length=0;
 assert.equal((await api(owner,'PUT',`/api/channels/${voice.id}/overrides/${everyone.id}`,{allow:{},deny:{connect:true}})).status,204);await sleep(2100);
 send(memberVoice,{type:'voice-state',muted:true,deafened:false});await sleep(200);
 assert.deepEqual(of(ownerVoice,'voice-peer-left').map(event=>event.peerId),['member-peer-0008'],'Losing Connect removes the peer');
 assert.equal(of(ownerVoice,'voice-participant-state').length,0);
 assert.equal((await api(owner,'PUT',`/api/channels/${voice.id}/overrides/${everyone.id}`,{allow:{},deny:{}})).status,204);
 const second=await api(owner,'POST',`/api/communities/${space.id}/channels`,{name:'Second voice',kind:'voice'});assert.equal(second.status<300,true);
 const voice2=(await detail(owner,space.id)).channels.find(channel=>channel.kind==='voice'&&channel.id!==voice.id);
 assert.ok(await joinVoice(memberVoice,'member-peer-0005'));ownerVoice.events.length=0;
 assert.equal((await api(owner,'POST','/api/voice/move',{peerId:'member-peer-0005',channelId:voice2.id})).status,204);await sleep(200);
 assert.deepEqual(of(ownerVoice,'voice-peer-left').map(event=>event.peerId),['member-peer-0005'],'A moved member leaves the old room on the server');
 assert.equal(of(memberVoice,'voice-force-state')[0]?.action,'move');
 assert.ok(await joinVoice(memberVoice,'member-peer-0006',voice2.id));
 assert.equal((await api(owner,'DELETE',`/api/channels/${voice2.id}`)).status,204);await sleep(150);
 assert.deepEqual(of(memberVoice,'voice-force-state').map(event=>event.action),['disconnect'],'Deleting a voice channel empties it');
 assert.deepEqual(await voiceMembers(),[owner.id]);
 assert.ok(await joinVoice(memberVoice,'member-peer-0007'));memberVoice.events.length=0;
 assert.equal((await api(owner,'POST',`/api/communities/${space.id}/bans`,{username:member.username,reason:'test'})).status<300,true);
 assert.deepEqual(await lateSees('late-peer-0002'),['owner-peer-0001'],'A banned member is not in the room for later joiners');
 assert.equal(of(memberVoice,'voice-peer-joined').length,0,'and is not told about them');
 console.log('voice disconnects, timeouts, moves, channel deletion and bans evict on the server.');

 // repeated DM calls post one message per 30 s; a blocked user cannot start a call at all.
 const dm=await api(late,'POST','/api/dms',{userId:owner.id}),dmId=dm.body.id||dm.body.conversation?.id;assert.ok(dmId);
 assert.equal((await api(late,'POST',`/api/dms/${dmId}/messages`,{content:'hi'})).status,201);
 assert.equal((await api(owner,'POST',`/api/message-requests/${dmId}`,{action:'accept'})).status<300,true);
 for(let index=0;index<4;index++){send(lateVoice,{type:'voice-join',channelId:`dm:${dmId}`,peerId:'late-call-000'+index});await sleep(150);send(lateVoice,{type:'voice-leave'});await sleep(150)}
 const callMessages=async()=>{const list=(await api(owner,'GET',`/api/dms/${dmId}/messages`)).body;return (list.messages||list).filter(message=>message.content==='Started a call').length};
 assert.equal(await callMessages(),1,'Call restarts within 30 s reuse the call message');
 assert.equal((await api(owner,'POST',`/api/users/${late.id}/block`)).status<300,true);lateVoice.events.length=0;
 send(lateVoice,{type:'voice-join',channelId:`dm:${dmId}`,peerId:'late-call-0009'});await sleep(250);
 assert.equal(of(lateVoice,'voice-error').length,1,'A blocked user cannot start a DM call');assert.equal(of(lateVoice,'voice-participants').length,0);
 console.log('DM calls respect blocks and post at most one call message per 30 s.');

 // community writes refresh that community's members (reorder and preferences only the caller), not every socket.
 const bystander=await register('by'),bystanderSocket=await connect(bystander);
 const updates=socket=>of(socket,'state-updated').length,reset=()=>{for(const socket of [bystanderSocket,ownerVoice,lateVoice,memberVoice])socket.events.length=0};
 reset();assert.equal((await api(late,'PUT','/api/communities/reorder',{communityIds:[space.id]})).status,204);await sleep(400);
 assert.equal(updates(lateVoice)>0,true,'The caller still refreshes');assert.equal(updates(ownerVoice),0,'Reordering is private');assert.equal(updates(bystanderSocket),0);
 reset();assert.equal((await api(owner,'PATCH',`/api/communities/${space.id}`,{description:'Live scope'})).status<300,true);await sleep(400);
 assert.equal(updates(lateVoice)>0,true,'Members refresh after a community write');assert.equal(updates(bystanderSocket),0,'Unrelated accounts do not');
 assert.equal(updates(memberVoice),0,'Nor does a banned former member');
 console.log('state-updated after community writes is scoped to the community.');

 // voice state frames are broadcast only on change, room updates are coalesced, signalling is validated, frames and connects are budgeted.
 const watcher=await connect(late);assert.ok(await joinVoice(lateVoice,'late-peer-0003'));await sleep(400);
 watcher.events.length=0;ownerVoice.events.length=0;lateVoice.events.length=0;
 for(let index=0;index<8;index++){send(ownerVoice,{type:'voice-state',muted:false,deafened:false});await sleep(20)}
 await sleep(400);assert.equal(of(lateVoice,'voice-participant-state').length,0,'Unchanged voice state is not broadcast');assert.equal(of(watcher,'voice-rooms-updated').length,0);
 const started=Date.now();for(let index=0;index<60;index++){send(ownerVoice,{type:'voice-state',muted:index%2===0,deafened:false});await sleep(20)}
 await sleep(400);const seconds=(Date.now()-started)/1000,rooms=of(watcher,'voice-rooms-updated').length;
 assert.ok(rooms<=Math.ceil(seconds*4)+1,`voice-rooms-updated is coalesced (${rooms} in ${seconds.toFixed(1)} s)`);
 assert.ok(of(lateVoice,'voice-participant-state').length<=Math.ceil(seconds*10)+1,'Voice control frames are budgeted per socket');
 await sleep(1100);lateVoice.events.length=0;
 send(ownerVoice,{type:'voice-signal',targetPeerId:'late-peer-0003',description:{type:'evil',sdp:'x'}});
 send(ownerVoice,{type:'voice-signal',targetPeerId:'late-peer-0003',description:{type:'offer',sdp:'v'.repeat(45000)}});
 send(ownerVoice,{type:'voice-signal',targetPeerId:'late-peer-0003',candidate:{candidate:'candidate:1 1 udp 1 192.0.2.1 9 typ host',sdpMid:'0',sdpMLineIndex:0,junk:'x'.repeat(1000)}});
 send(ownerVoice,{type:'voice-signal',targetPeerId:'late-peer-0003',description:{type:'offer',sdp:'v=0'},extra:{nested:true}});await sleep(300);
 assert.deepEqual(of(lateVoice,'voice-signal').map(({type,fromPeerId,...rest})=>rest),[{candidate:{candidate:'candidate:1 1 udp 1 192.0.2.1 9 typ host',sdpMid:'0',sdpMLineIndex:0}},{description:{type:'offer',sdp:'v=0'}}],'Only well-formed signalling is relayed, without extra fields');
 let throttled=0;for(let index=0;index<32;index++){try{const extra=await connect(bystander);extra.close()}catch{}}
 await sleep(200);throttled=sockets.filter(socket=>socket.closedWith?.code===1013).length;
 assert.ok(throttled>0,'Connection attempts are throttled per account');
 console.log('voice broadcasts are change-only and coalesced; signalling, frames and connections are bounded.');

 // typing, message activity and voice presence in a private channel stay with the members who can see it.
 const privateText=(await api(owner,'POST',`/api/communities/${space.id}/channels`,{name:'staff-only',kind:'text'})).body,privateVoice=(await api(owner,'POST',`/api/communities/${space.id}/channels`,{name:'Staff voice',kind:'voice'})).body;
 info=await detail(owner,space.id);const privateTextId=info.channels.find(channel=>channel.name==='staff-only').id,privateVoiceId=info.channels.find(channel=>channel.name==='Staff voice').id;assert.ok(privateText&&privateVoice);
 for(const id of [privateTextId,privateVoiceId])assert.equal((await api(owner,'PUT',`/api/channels/${id}/overrides/${everyone.id}`,{allow:{},deny:{viewChannel:true}})).status,204);
 send(lateVoice,{type:'voice-leave'});await sleep(300);watcher.events.length=0;
 send(ownerVoice,{type:'community-typing',channelId:privateTextId,active:true});
 assert.equal((await api(owner,'POST',`/api/channels/${privateTextId}/messages`,{content:'secret plans'})).status,201);
 send(ownerVoice,{type:'voice-join',channelId:privateVoiceId,peerId:'owner-peer-0002'});await sleep(500);
 assert.equal(of(watcher,'community-typing').length,0,'Typing in a private channel is not announced to non-viewers');
 assert.equal(of(watcher,'community-messages-updated').length,0,'Nor is message activity');
 const lateList=(await api(late,'GET','/api/communities')).body.communities.find(item=>item.id===space.id);
 assert.deepEqual(lateList.voiceMembers,[],'Private voice rooms are not listed to non-viewers');
 const ownerList=(await api(owner,'GET','/api/communities')).body.communities.find(item=>item.id===space.id);
 assert.deepEqual(ownerList.voiceMembers.map(item=>[item.id,item.peerId]),[[owner.id,undefined]],'Viewers see the member without a peer ID');
 send(ownerVoice,{type:'community-typing',channelId:text.id,active:true});await sleep(200);
 assert.equal(of(watcher,'community-typing').length,1,'Typing in a visible channel still arrives');
 console.log('private-channel typing, message activity and voice presence are filtered by View Channel.');

 // /api/voice/move respects the role hierarchy and the target's Connect permission on the destination.
 const third=(await api(owner,'POST',`/api/communities/${space.id}/channels`,{name:'Third voice',kind:'voice'})).status;assert.equal(third<300,true);
 info=await detail(owner,space.id);const voice3=info.channels.find(channel=>channel.name==='Third voice');
 const everyoneRole=info.roles.find(role=>role.name==='@everyone');
 assert.equal((await api(owner,'PATCH',`/api/roles/${everyoneRole.id}`,{permissions:{...(everyoneRole.permissions||{}),moveMembers:true}})).status,204);
 send(ownerVoice,{type:'voice-join',channelId:voice.id,peerId:'owner-peer-0003'});await sleep(300);
 assert.equal((await detail(late,space.id)).channels.find(channel=>channel.id===voice3.id).permissions.moveMembers,true);
 const refused=await api(late,'POST','/api/voice/move',{peerId:'owner-peer-0003',channelId:voice3.id});
 assert.deepEqual([refused.status,refused.body.error],[403,'You cannot move this member.'],'A member cannot move someone above them');
 assert.ok(await joinVoice(lateVoice,'late-peer-0004'));
 assert.equal((await api(owner,'POST','/api/voice/move',{peerId:'late-peer-0004',channelId:privateVoiceId})).status,403,'Nobody is moved into a room they cannot join');
 assert.equal((await api(owner,'POST','/api/voice/move',{peerId:'late-peer-0004',channelId:voice3.id})).status,204);
 console.log('voice moves check hierarchy and the destination Connect permission.');

 // no third-party STUN with a relay, relay-only on request, TURN credentials only for accounts that may use voice.
 const relayEnv={MOOTED_TURN_URLS:'turn:relay.example.test:3478,turns:relay.example.test:5349',MOOTED_TURN_SECRET:'t'.repeat(40)};
 assert.deepEqual(voiceConfiguration({},1).iceServers,[{urls:'stun:stun.l.google.com:19302'}]);
 assert.equal(voiceConfiguration(relayEnv,1).iceServers[0].urls,'stun:relay.example.test:3478','A configured relay replaces the third-party STUN default');
 assert.deepEqual(voiceConfiguration({...relayEnv,MOOTED_STUN_URLS:'none'},1).iceServers.map(server=>Boolean(server.credential)),[true]);
 assert.equal(voiceConfiguration({...relayEnv,MOOTED_VOICE_RELAY_ONLY:'1'},1).iceTransportPolicy,'relay');
 assert.equal(voiceConfiguration({MOOTED_VOICE_RELAY_ONLY:'1'},1).iceTransportPolicy,undefined,'Relay-only needs a relay');
 assert.equal(voiceConfiguration(relayEnv,1,Date.now(),{turn:false}).iceServers.some(server=>server.credential),false);
 assert.throws(()=>voiceConfiguration({MOOTED_STUN_URLS:'http://example.test'},1),/STUN/);
 // Cloudflare's relay: credentials are fetched once per person, never without voice access, and an outage falls back.
 {const relayUrls=[{urls:['stun:stun.cloudflare.com:3478']},{urls:['turn:turn.cloudflare.com:3478?transport=udp'],username:'u',credential:'c'}],calls=[];let up=true;
 const relay=createVoiceRelay({MOOTED_CLOUDFLARE_TURN_KEY_ID:'key',MOOTED_CLOUDFLARE_TURN_TOKEN:'secret'},{log(){},fetcher:async(url,options)=>{calls.push([url,options.headers.Authorization]);return up?{ok:true,json:async()=>({iceServers:relayUrls})}:{ok:false,status:500}}});
 assert.deepEqual((await relay(1)).iceServers,relayUrls);await relay(1);assert.equal(calls.length,1);assert.deepEqual(calls[0],['https://rtc.live.cloudflare.com/v1/turn/keys/key/credentials/generate-ice-servers','Bearer secret']);
 assert.equal((await relay(2,{turn:false})).iceServers.some(server=>server.credential),false);assert.equal(calls.length,1);
 up=false;assert.deepEqual((await relay(3)).iceServers,voiceConfiguration({},3).iceServers);assert.throws(()=>createVoiceRelay({MOOTED_CLOUDFLARE_TURN_KEY_ID:'key'}),/both/)}
 const turnFor=async user=>(await api(user,'GET','/api/voice/config')).body.iceServers.some(server=>server.credential);
 assert.equal(await turnFor(owner),true,'Members who can join voice get TURN credentials');
 assert.equal(await turnFor(bystander),false,'Accounts with no voice access do not');
 console.log('STUN is configurable, relay-only is available and TURN credentials need voice access.');

 // a malformed escape in another cookie does not block the WebSocket handshake.
 await new Promise((resolve,reject)=>{const socket=new WebSocket(base.replace('http','ws')+'/ws',{headers:{Cookie:'other=%ZZ; '+owner.cookie,Origin:base}});sockets.push(socket);socket.on('message',raw=>{if(JSON.parse(String(raw)).type==='ready'){socket.close();resolve()}});socket.on('close',code=>reject(Error('closed '+code)));socket.on('error',()=>{})});
 // security events are single JSON lines without full addresses, rate limited per event name.
 const lines=[];for(let index=0;index<105;index++)securityEvent('test-event',{userId:1},{log:line=>lines.push(line),now:1000});
 assert.equal(lines.length,100);assert.deepEqual(JSON.parse(lines[0]),{time:new Date(1000).toISOString(),security:'test-event',userId:1});
 securityEvent('test-event',{},{log:line=>lines.push(line),now:70000});assert.equal(JSON.parse(lines[100]).suppressed,5);
 assert.equal(addressPrefix('203.0.113.77'),'203.0.113.0/24');assert.equal(addressPrefix('::ffff:198.51.100.9'),'198.51.100.0/24');assert.equal(addressPrefix('2001:db8:1:2::5'),'2001:db8:1::/48');
 assert.match(log,/"security":"ws-rejected"/,'WebSocket rejections are logged');assert.match(log,/"security":"voice-evicted"/,'Voice evictions are logged');
 console.log('unrelated cookies are ignored and security events are logged.');

 // a socket that never sends a frame is still closed by the heartbeat once its session is gone.
 const leaver=await register('out'),quiet=await connect(leaver);
 assert.equal((await api(leaver,'POST','/api/logout')).status<300,true);
 for(let waited=0;waited<35000&&!quiet.closedWith;waited+=500)await sleep(500);
 assert.equal(quiet.closedWith?.code,1008,'The heartbeat closes sockets of signed-out sessions');
 console.log('the heartbeat closes sockets whose session has ended.');

 console.log('All realtime audit checks passed.');
}catch(error){
 console.error(error);if(log)console.error('[server log tail]\n'+log.split('\n').slice(-15).join('\n'));process.exitCode=1;
}finally{await cleanup()}
