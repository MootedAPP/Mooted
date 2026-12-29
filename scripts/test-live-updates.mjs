import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {isLiveMutation,liveInvalidationMiddleware} from './live-invalidation.js'
import {connectLiveSocket} from '../src/live-updates.js'

const req={method:'POST',path:'/notes',body:{content:'hello'},user:{id:1}}
assert.equal(isLiveMutation(req,201),true)
for(const path of ['/channels/1/messages','/dms/1/messages','/community-messages/1/reactions'])assert.equal(isLiveMutation({...req,path},201),false,'Targeted message notifications must not trigger full-app refreshes')
for(const changed of [{method:'GET'},{user:null},{path:'/channels/1/read'},{method:'PATCH',path:'/dms/1',body:{read:true}}])assert.equal(isLiveMutation({...req,...changed},200),false)
assert.equal(isLiveMutation(req,403),false)
assert.equal(isLiveMutation({...req,method:'PATCH',path:'/dms/1',body:{read:true,name:'New name'}},204),true)
assert.equal(isLiveMutation({...req,method:'PATCH',path:'/dms/1',body:{read:true,lastReadMessageId:42}},204),false);
const deliveries=[]
const middleware=liveInvalidationMiddleware({recipients:()=>[1,2],notify:(...args)=>deliveries.push(args),delay:5})
for(let index=0;index<3;index++){
  const response=new EventEmitter();response.statusCode=201
  const request={...req};middleware(request,response,()=>{})
  request.path='/api/notes' // Express restores mounted paths before finish.
  response.emit('finish')
}
await new Promise(resolve=>setTimeout(resolve,30))
assert.deepEqual(deliveries,[[[1,2],{type:'state-updated'}]])
// Recipients captured before the handler runs (members of a community the write deletes) reach the recipient function.
{const removed=[],snapshots=[];const scoped=liveInvalidationMiddleware({snapshot:({path})=>{snapshots.push(path);return [7]},recipients:mutation=>mutation.before,notify:(...args)=>removed.push(args),delay:5});
for(const method of ['GET','DELETE']){const response=new EventEmitter();response.statusCode=204;const request={...req,method,path:'/communities/9'};scoped(request,response,()=>{});response.emit('finish')}
await new Promise(resolve=>setTimeout(resolve,30));assert.deepEqual(snapshots,['/communities/9'],'Snapshots are taken for writes only');assert.deepEqual(removed,[[[7],{type:'state-updated'}]])}

const sockets=[]
class FakeSocket{
  constructor(){sockets.push(this)}
  close(){this.onclose?.({code:1000})}
}
const received=[]
let opened=0
const stop=connectLiveSocket('ws://test',{WebSocketClass:FakeSocket,onOpen:()=>opened++,onMessage:message=>received.push(message)})
sockets[0].onopen();sockets[0].onmessage({data:'{"type":"state-updated"}'})
sockets[0].onclose({code:1006})
await new Promise(resolve=>setTimeout(resolve,1100))
assert.equal(sockets.length,2)
sockets[1].onopen();assert.equal(opened,2)
assert.deepEqual(received,[{type:'state-updated'}])
stop()
await new Promise(resolve=>setTimeout(resolve,1100))
assert.equal(sockets.length,2,'Unmount must cancel reconnect')
console.log('Live mutation filtering, batching, WebSocket reconnect, and cleanup checks passed.')

// Returning after laptop/browser sleep recovers a silent socket and removes listeners.
const previousDocument=globalThis.document,previousNow=Date.now;
let now=previousNow();
const page=new EventTarget();page.hidden=false;globalThis.document=page;Date.now=()=>now;
try{
 const start=sockets.length,close=connectLiveSocket('ws://idle-test',{WebSocketClass:FakeSocket,recoveryTimeoutMs:5,onMessage:()=>{}});
 const idleSocket=sockets[start];idleSocket.readyState=1;idleSocket.onopen();
 now+=61000;page.dispatchEvent(new Event('visibilitychange'));
 await new Promise(resolve=>setTimeout(resolve,1100));
 assert.equal(sockets.length,start+2,'A silent socket must reconnect when the tab resumes');
 close();now+=61000;page.dispatchEvent(new Event('visibilitychange'));
 await new Promise(resolve=>setTimeout(resolve,1100));
 assert.equal(sockets.length,start+2,'Cleanup must remove the resume listener');
}finally{Date.now=previousNow;if(previousDocument===undefined)delete globalThis.document;else globalThis.document=previousDocument}
console.log('Idle socket recovery and listener cleanup passed.');
const savedDocument=globalThis.document;
const hiddenPage=new EventTarget();hiddenPage.hidden=true;globalThis.document=hiddenPage;
try{
 const updates=[],start=sockets.length,cleanup=connectLiveSocket('ws://hidden-test',{WebSocketClass:FakeSocket,onMessage:message=>updates.push(message)});
 const socket=sockets[start];socket.onopen();
 for(let i=0;i<500;i++)socket.onmessage({data:JSON.stringify({type:'community-messages-updated',channelId:1,revision:i})});
 socket.onmessage({data:'{"type":"community-typing","active":true}'});
 assert.equal(updates.length,0,'Hidden tabs must not process repeated refreshes or stale typing');
 hiddenPage.hidden=false;hiddenPage.dispatchEvent(new Event('visibilitychange'));
 assert.equal(updates.length,1);assert.equal(updates[0].revision,499);
 cleanup();
}finally{if(savedDocument===undefined)delete globalThis.document;else globalThis.document=savedDocument}
console.log('Background refresh coalescing passed (500 updates become one).');
