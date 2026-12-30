// Voice messages: file-name format, upload rules, permissions and delivery in channels and DMs.
// Starts its own server from this checkout on a loopback port with a temporary data directory.
import {nameTag} from './name-tag.mjs';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {voiceMessageName,parseVoiceMessage,isVoiceUpload,attachmentLabel,VOICE_WAVEFORM_BARS} from '../src/voice-message-format.js';
import {shortcutAction} from '../src/shortcuts.js';
import {searchAttachmentKind} from '../src/message-search.js';

const name=voiceMessageName(12.44,Array.from({length:200},(_,index)=>index/200),'audio/webm');
assert.match(name,/^voice-message-d12\.4-w[0-9a-z]+\.weba$/);assert.ok(name.length<160,'survives the server name limit');
const parsed=parseVoiceMessage('/community-uploads/abc/'+name+'?x=1');
assert.equal(parsed.seconds,12.4);assert.equal(parsed.bars.length,VOICE_WAVEFORM_BARS);assert.ok(parsed.bars[0]<parsed.bars.at(-1));
assert.ok(parseVoiceMessage(voiceMessageName(3,[],'audio/mp4')),'silence still makes a valid name');
assert.equal(parseVoiceMessage('/community-uploads/abc/song.mp3'),null);assert.equal(parseVoiceMessage('/x/voice-message.webm'),null);
assert.equal(isVoiceUpload('audio/webm','holiday.weba'),false);assert.equal(isVoiceUpload('audio/mp4',name),false);
assert.equal(attachmentLabel(name),'Voice message');assert.equal(attachmentLabel('/a.png'),'Image attachment');
assert.equal(searchAttachmentKind({imageUrl:'/community-uploads/abc/'+name}),'audio');
const chord={code:'KeyV',key:'v',ctrlKey:true,altKey:true};
assert.equal(shortcutAction(chord),'voiceMessage');assert.equal(shortcutAction({...chord,getModifierState:key=>key==='AltGraph'}),null,'AltGr+V keeps typing');

const root=path.resolve(import.meta.dirname,'..'),port=Number(process.env.VOICE_MESSAGE_PORT||4411),origin=`http://127.0.0.1:${port}`;
const data=await fs.mkdtemp(path.join(os.tmpdir(),'mooted-voice-messages-'));let server,log='';
const password='Temporary-test-password-123!';let counter=0;
function client(){
  let cookie='';
  return async(url,{method='GET',body,form}={})=>{
    const headers={Origin:origin};if(cookie)headers.Cookie=cookie;if(body)headers['Content-Type']='application/json';
    const response=await fetch(origin+url,{method:form?'POST':method,headers,body:form||(body?JSON.stringify(body):undefined)});
    const set=response.headers.getSetCookie?.()||[];if(set.length)cookie=set.map(item=>item.split(';')[0]).join('; ');
    const text=await response.text();let json={};try{json=JSON.parse(text)}catch{}
    return {status:response.status,json,headers:response.headers};
  };
}
async function register(){
  const req=client(),username='voice'+(++counter)+nameTag(4);
  const made=await req('/api/register',{method:'POST',body:{email:username+'@example.test',username,displayName:username,password,confirmPassword:password,birthday:'2000-01-01',acceptTerms:true}});
  assert.ok(made.status<300,'register: '+JSON.stringify(made.json));
  return {req,username,user:made.json.user||(await req('/api/me')).json.user};
}
const webm=Buffer.concat([Buffer.from([0x1a,0x45,0xdf,0xa3]),Buffer.alloc(400,7)]),mp4=Buffer.concat([Buffer.from([0,0,0,24]),Buffer.from('ftypisom'),Buffer.alloc(400,7)]);
const clip=(data,type,filename=voiceMessageName(2,[.1,.4,.2],type))=>{const form=new FormData();form.append('image',new Blob([data],{type}),filename);return form};
try{
  server=spawn(process.execPath,['server.js'],{cwd:root,env:{...process.env,PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:data,NODE_ENV:'test',RESEND_API_KEY:''},windowsHide:true,stdio:['ignore','pipe','pipe']});
  server.stdout.on('data',chunk=>log+=chunk);server.stderr.on('data',chunk=>log+=chunk);
  let ready=false;for(let attempt=0;attempt<150&&!ready&&server.exitCode===null;attempt++){await new Promise(resolve=>setTimeout(resolve,200));try{ready=(await fetch(origin+'/api/health',{signal:AbortSignal.timeout(1000)})).ok}catch{}}
  assert.ok(ready,'server did not start:\n'+log.slice(-2000));
  const owner=await register(),outsider=await register();
  const made=await owner.req('/api/communities',{method:'POST',body:{name:'Voice test',type:'friends'}});assert.ok(made.status<300,JSON.stringify(made.json));
  const communityId=(made.json.community||made.json).id,detail=(await owner.req('/api/communities/'+communityId)).json;
  const channel=detail.channels.find(item=>item.kind==='text'),url=`/api/channels/${channel.id}/messages/image`;

  for(const [data,type,extension] of [[webm,'audio/webm','.weba'],[mp4,'audio/mp4','.m4a']]){
    const sent=await owner.req(url,{form:clip(data,type)});
    assert.equal(sent.status,201,JSON.stringify(sent.json));assert.ok(sent.json.imageUrl.endsWith(extension));assert.equal(parseVoiceMessage(sent.json.imageUrl).seconds,2);
    const file=await owner.req(sent.json.imageUrl);
    assert.equal(file.status,200);assert.equal(file.headers.get('content-type').split(';')[0],type);assert.equal(file.headers.get('content-disposition'),null);
  }
  assert.equal((await owner.req(url,{form:clip(Buffer.from('<html>not audio</html>'),'audio/webm')})).status,400,'contents must match');
  assert.equal((await owner.req(url,{form:clip(webm,'audio/webm','song.weba')})).status,400,'other audio files stay refused');
  assert.equal((await outsider.req(url,{form:clip(webm,'audio/webm')})).status,403,'needs access to the channel');

  await owner.req('/api/friends/request',{method:'POST',body:{username:outsider.username}});await outsider.req('/api/friends/request',{method:'POST',body:{username:owner.username}});
  const dm=await owner.req('/api/dms',{method:'POST',body:{userIds:[outsider.user.id],memberIds:[outsider.user.id],userId:outsider.user.id}});assert.ok(dm.status<300,JSON.stringify(dm.json));
  const dmId=dm.json.conversation?.id||dm.json.id;
  assert.equal((await owner.req(`/api/dms/${dmId}/messages/image`,{form:clip(mp4,'audio/mp4')})).status,201);
  const inbox=(await outsider.req(`/api/dms/${dmId}/messages`)).json.messages;assert.equal(attachmentLabel(inbox.at(-1).imageUrl),'Voice message');
  console.log('Voice message names, uploads, permissions, channels and DMs passed.');
}finally{
  if(server&&server.exitCode===null){const exited=new Promise(resolve=>server.once('exit',resolve));server.kill();await exited}
  await fs.rm(data,{recursive:true,force:true,maxRetries:5,retryDelay:200}).catch(()=>{});
}
