// The web app's side of the Windows app's game overlay.
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {overlayVoice,replyAddress} from '../src/desktop-overlay.js';
const people=[{peerId:'a',displayName:'Robin',speaking:true,avatarUrl:'/uploads/r.png',email:'x'},{peerId:'b',username:'ari',muted:true}];
assert.equal(overlayVoice({status:'Connecting',participants:people},{channel:{name:'Lounge'}}),null);
assert.equal(overlayVoice({status:'In voice chat',participants:people},null),null);
const voice=overlayVoice({status:'In voice chat',participants:people,muted:true},{channel:{name:'Lounge'},community:{name:'Den'}});
assert.equal(voice.channel,'Lounge, Den');assert.equal(voice.muted,true);
assert.deepEqual(voice.people[1],{id:'b',name:'ari',avatar:'',speaking:false,muted:true,deafened:false});
assert.ok(!JSON.stringify(voice).includes('email'));
assert.equal(replyAddress({type:'channel',channelId:'12'}),'/api/channels/12/messages');
assert.equal(replyAddress({type:'dm',userId:4,conversationId:9}),'/api/dms/9/messages');
assert.equal(replyAddress({type:'group-dm',conversationId:'../me'}),'');
assert.equal(replyAddress({type:'dm',userId:4}),'');
assert.ok(!replyAddress({type:'channel',channelId:12,forum:true}));
const vite=await createServer({server:{middlewareMode:true,ws:false},appType:'custom',logLevel:'error',optimizeDeps:{noDiscovery:true}});
try{
  const {overlayShortcut}=await vite.ssrLoadModule('/src/desktop-overlay-settings.jsx');
  const press=(code,mods={})=>overlayShortcut({code,key:code,...mods});
  assert.equal(press('F1',{shiftKey:true}),'Shift+F1');assert.equal(press('KeyO',{ctrlKey:true,shiftKey:true}),'Ctrl+Shift+O');
  assert.equal(press('KeyO',{shiftKey:true}),null);assert.equal(press('Backquote',{shiftKey:true}),null);assert.equal(overlayShortcut({code:'ShiftLeft',key:'Shift'}),'');
}finally{await vite.close()}
console.log('desktop overlay ok');
