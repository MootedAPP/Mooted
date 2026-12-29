import {createRefreshQueue} from './chat-loading.js';
// New messages in the open channel. One load runs at a time and anything that arrives meanwhile is picked up by one
// more load straight after, so a fast chat on a slow connection keeps showing messages instead of starting over each
// time. A load the server turned away, or that never arrived, is tried again.
export function createLiveChatLoads({load,isOpen,wait=ms=>new Promise(done=>setTimeout(done,ms)),delays=[600,1500,4000,8000]}){
 const queues=new Map();
 return id=>{
  const key=String(id);
  if(!queues.has(key)){if(queues.size>20)queues.clear();queues.set(key,createRefreshQueue())}
  return queues.get(key)(async()=>{
   for(let attempt=0;isOpen(id);attempt++){
    const result=await load(id).catch(()=>undefined);
    if(result||attempt>=delays.length||!isOpen(id))return result;
    await wait(delays[attempt]);
   }
  });
 };
}
