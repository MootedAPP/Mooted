// Checks the choices in User settings: what the server accepts, that a notification sound follows the account, and how sent text is tidied.
import {nameTag} from './name-tag.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'mooted-prefs-'));
const port=await new Promise(resolve=>{const probe=net.createServer().listen(0,'127.0.0.1',()=>{const {port}=probe.address();probe.close(()=>resolve(port))})}),origin=`http://127.0.0.1:${port}`;
const server=spawn(process.execPath,['server.js'],{cwd:root,env:{...process.env,PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:dataDir,NODE_ENV:'',KLIPY_API_KEY:''},stdio:['ignore','pipe','pipe'],windowsHide:true});
let log='';server.stdout.on('data',chunk=>log+=chunk);server.stderr.on('data',chunk=>log+=chunk);
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
class Client{
 constructor(name){this.name=name;this.cookie=''}
 async req(method,url,body){const headers={Origin:origin};if(this.cookie)headers.Cookie=this.cookie;let payload=body;if(body!==undefined&&!(body instanceof FormData)){headers['Content-Type']='application/json';payload=JSON.stringify(body)}const response=await fetch(origin+url,{method,headers,body:payload});for(const cookie of response.headers.getSetCookie())if(cookie.startsWith('mooted_session='))this.cookie=cookie.split(';')[0];const text=await response.text();let json;try{json=JSON.parse(text)}catch{json=text}return {status:response.status,json}}
 async register(){const username=this.name+nameTag(),made=await this.req('POST','/api/register',{email:username+'@example.test',username,displayName:this.name,password:'audit-pass-'+username,birthday:'1990-01-01'});assert.ok(made.status<300,JSON.stringify(made.json));this.id=(await this.req('GET','/api/me')).json.user.id;return this}
}
const {readNotificationSound,notificationSoundKey}=await import('../src/notification-sound.js'),{prepareOutgoing,cleanLink,spoilersOpen}=await import('../src/chat-prefs.js');
try{
 // Another app that still has the old MP3 must follow the choice saved to the account.
 const store=new Map(),host={localStorage:{getItem:key=>store.get(key)??null}},key=notificationSoundKey(7);
 store.set(key,'custom');store.set(key+':custom',JSON.stringify({id:'old-clip',data:'data:audio/mpeg;base64,AA'}));
 const sound=tone=>readNotificationSound(host,7,tone).id;
 assert.equal(sound(''),'custom','before a choice is saved to the account, the device decides');
 assert.equal(sound('classic'),'classic','going back to a normal sound silences an old MP3 everywhere');
 assert.equal(sound('custom:old-clip'),'custom');assert.notEqual(sound('custom:newer-clip'),'custom','an older MP3 never stands in for a newer one');

 const all={emoticons:true,cleanLinks:true};
 assert.equal(prepareOutgoing('hi :) `:)` https://example.com/a?utm_source=x&id=2#top',all),'hi 🙂 `:)` https://example.com/a?id=2#top');
 assert.equal(prepareOutgoing('hi :)',{}),'hi :)');assert.equal(prepareOutgoing('/shrug :)',all),'/shrug :)');
 assert.equal(cleanLink('https://youtu.be/abc?si=share&t=4'),'https://youtu.be/abc?t=4');assert.equal(cleanLink('https://example.com/?si=1'),'https://example.com/?si=1');
 assert.deepEqual([spoilersOpen('click',true),spoilersOpen('moderate',true),spoilersOpen('moderate',false),spoilersOpen('always',false)],[false,true,false,true]);

 for(let i=0;i<150;i++){try{if((await fetch(origin+'/api/health')).ok)break}catch{}await sleep(200)}
 const user=await new Client('robin').register(),patch=async body=>(await user.req('PATCH','/api/settings',body)),settings=async()=>(await user.req('GET','/api/me')).json.user.settings;
 const start=await settings();assert.deepEqual([start.notificationTone,start.allowedCallers,start.showReactions,start.streamingPrivacy],['','everyone',true,false]);
 const good={notificationTone:'custom:abc-123',notificationVolume:50,allowedCallers:'friends',dmPreviews:'unread',spoilerDisplay:'moderate',hideBlockedMessages:true,streamingPrivacy:true,showGifButton:false};
 const saved=await patch(good);assert.equal(saved.status,200,JSON.stringify(saved.json));const now=await settings();for(const [name,value] of Object.entries(good))assert.equal(now[name],value,name);
 for(const bad of [{notificationTone:'custom:<img>'},{notificationTone:'loud'},{notificationVolume:101},{notificationVolume:'50'},{allowedCallers:'strangers'},{dmPreviews:'some'},{spoilerDisplay:'never'},{trustAllLinks:'yes'}]){await patch(bad);const after=await settings(),[name]=Object.keys(bad);assert.notEqual(after[name],bad[name],`${name} refuses ${bad[name]}`)}
 console.log('User settings: saved choices, account-wide notification sound and sent text passed');
}catch(error){console.error(error,log.slice(-1500));process.exitCode=1}
server.kill();await sleep(300);try{fs.rmSync(dataDir,{recursive:true,force:true})}catch{}process.exit();
