// Checks stage channels end to end: going live, topics, raised hands, invitations, stepping down, ending, and who stays muted.
// Starts a real server on a free loopback port with a throwaway data folder and removes everything again.
import {nameTag} from './name-tag.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import WebSocket from 'ws';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'mooted-stage-'));
const port=await new Promise(resolve=>{const probe=net.createServer().listen(0,'127.0.0.1',()=>{const {port}=probe.address();probe.close(()=>resolve(port))})}),origin=`http://127.0.0.1:${port}`;
const server=spawn(process.execPath,['server.js'],{cwd:root,env:{...process.env,PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:dataDir,NODE_ENV:'',KLIPY_API_KEY:''},stdio:['ignore','pipe','pipe'],windowsHide:true});
let log='';server.stdout.on('data',chunk=>log+=chunk);server.stderr.on('data',chunk=>log+=chunk);
process.on('exit',()=>{try{server.kill()}catch{}try{fs.rmSync(dataDir,{recursive:true,force:true})}catch{}});
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
class Client{
 constructor(name){this.name=name;this.cookie='';this.states=new Map()}
 async req(method,url,body){
  const headers={Origin:origin};if(this.cookie)headers.Cookie=this.cookie;let payload=body;if(body!==undefined&&!(body instanceof FormData)){headers['Content-Type']='application/json';payload=JSON.stringify(body)}
  const response=await fetch(origin+url,{method,headers,body:payload});for(const cookie of response.headers.getSetCookie())if(cookie.startsWith('mooted_session='))this.cookie=cookie.split(';')[0];
  const text=await response.text();let json;try{json=JSON.parse(text)}catch{json=text}return {status:response.status,json};
 }
 async register(){const username=this.name+nameTag();const made=await this.req('POST','/api/register',{email:username+'@example.test',username,displayName:this.name,password:'audit-pass-'+username,birthday:'1990-01-01'});assert.ok(made.status<300,JSON.stringify(made.json));this.id=(await this.req('GET','/api/me')).json.user.id;return this}
 async join(channelId){
  this.peerId=`stage-peer-${this.name}-${Math.random().toString(36).slice(2,8)}`;this.muted=null;
  const socket=this.socket=new WebSocket(`ws://127.0.0.1:${port}/ws`,{headers:{Cookie:this.cookie,Origin:origin}});
  socket.on('message',data=>{const message=JSON.parse(data);if(message.type==='voice-participants')this.muted=Boolean(message.self.serverMuted);if(message.type==='voice-participant-state'&&message.peerId===this.peerId)this.muted=Boolean(message.serverMuted)});
  await new Promise((resolve,reject)=>{socket.on('open',resolve);socket.on('error',reject)});socket.send(JSON.stringify({type:'voice-join',channelId,peerId:this.peerId}));await sleep(250);
 }
}
try{
 for(let i=0;i<150;i++){try{if((await fetch(origin+'/api/health')).ok)break}catch{}await sleep(200)}
 const host=await new Client('host').register(),guest=await new Client('guest').register(),other=await new Client('other').register(),outsider=await new Client('outsider').register();
 const form=new FormData();form.append('name','Stage test');const community=(await host.req('POST','/api/communities',form)).json.community.id;
 const code=(await host.req('POST',`/api/communities/${community}/invite`,{expiresDays:0})).json.code;for(const user of [guest,other])assert.ok((await user.req('POST','/api/communities/join',{invite:code})).status<300);
 assert.ok((await host.req('POST',`/api/communities/${community}/channels`,{name:'talks',kind:'stage'})).status<300);
 const info=async user=>(await user.req('GET',`/api/communities/${community}`)).json.channels.find(channel=>channel.stage),stage=(await info(host)).id,url=`/api/stage/${stage}`;
 const act=(user,method,part,body)=>user.req(method,url+part,body);

 assert.equal((await act(outsider,'GET','')).status,404,'outsiders cannot see a stage');
 assert.equal((await act(host,'PUT','/live',{topic:'x'})).status,409,'you have to be in the stage to start it');
 await host.join(stage);await guest.join(stage);await other.join(stage);
 assert.equal(host.muted,true);assert.equal(guest.muted,true,'nobody can talk before it is live');
 assert.equal((await act(guest,'PUT','/live',{topic:'x'})).status,403,'members cannot start it');
 assert.equal((await act(guest,'POST','/hand',{raised:true})).status,409,'no hands before it is live');
 assert.equal((await act(host,'POST','/speakers',{userId:host.id,speaker:true})).status,409);
 assert.equal((await act(host,'PUT','/live',{topic:'x'.repeat(121)})).status,400);

 const live=await act(host,'PUT','/live',{topic:'  Film   night '});assert.equal(live.json.live.topic,'Film night');assert.deepEqual(live.json.speakers,[host.id]);await sleep(150);
 assert.equal(host.muted,false,'the person who starts it can talk');assert.equal(guest.muted,true,'listeners cannot');
 const started=live.json.live.startedAt;assert.equal((await act(host,'PUT','/live',{topic:'Quiz'})).json.live.startedAt,started,'a new topic does not restart it');
 assert.equal((await info(guest)).stageState.live.topic,'Quiz','everyone sees the topic in the channel list');

 assert.equal((await act(guest,'POST','/speakers',{userId:guest.id,speaker:true})).status,403,'members cannot bring themselves up');
 assert.deepEqual((await act(guest,'POST','/hand',{raised:true})).json.hands,[guest.id]);
 assert.deepEqual((await act(host,'POST','/speakers',{userId:guest.id,speaker:true})).json.speakers,[host.id,guest.id],'a raised hand goes straight on stage');await sleep(150);assert.equal(guest.muted,false);

 const asked=(await act(host,'POST','/speakers',{userId:other.id,speaker:true})).json;assert.deepEqual(asked.speakers,[host.id,guest.id],'nobody is put on stage without agreeing');assert.deepEqual(asked.invites,[other.id]);
 const seen=(await act(guest,'GET','')).json;assert.equal(seen.invites,undefined,'invitations are private');assert.equal(seen.invited,false);assert.equal((await act(other,'GET','')).json.invited,true);assert.equal((await info(guest)).stageState.invited,undefined);
 assert.equal((await act(guest,'POST','/invite',{accept:true})).status,409,'only the invited person can accept');
 assert.equal((await act(other,'POST','/invite',{accept:false})).json.invited,false);await sleep(150);assert.equal(other.muted,true);
 await act(host,'POST','/speakers',{userId:other.id,speaker:true});assert.ok((await act(other,'POST','/invite',{accept:true})).json.speakers.includes(other.id));await sleep(150);assert.equal(other.muted,false);

 assert.equal((await act(guest,'POST','/speakers',{userId:other.id,speaker:false})).status,403,'members cannot move others');
 await act(guest,'POST','/speakers',{speaker:false});await sleep(150);assert.equal(guest.muted,true,'stepping down mutes you');
 other.socket.close();await sleep(250);assert.ok(!(await info(host)).stageState.speakers.includes(other.id),'leaving takes you off the stage');

 assert.equal((await act(guest,'DELETE','/live')).status,403);const ended=await act(host,'DELETE','/live');assert.equal(ended.json.live,null);await sleep(150);assert.equal(host.muted,true,'ending it mutes everyone');
 await act(host,'PUT','/live',{topic:''});host.socket.close();guest.socket.close();await sleep(300);assert.equal((await info(host)).stageState.live,null,'an empty stage ends by itself');
 console.log('Stage: going live, topics, hands, invitations, muting, stepping down and ending passed');
}catch(error){console.error(error,log.slice(-1500));process.exitCode=1}
server.kill();await sleep(200);process.exit();
