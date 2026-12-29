// bcryptjs is pure JavaScript: one hash or comparison at cost 12 keeps a thread busy for about a quarter of a
// second. On the event loop that stalls every other request, and sign-in and registration need no session, so
// a few clients could keep the whole server busy. Passwords are therefore hashed and compared in a
// small pool of worker threads behind a bounded queue: when the queue is full the caller gets an error straight
// away (answered with 503 and Retry-After) instead of more work piling up.
import os from 'node:os';
import {Worker} from 'node:worker_threads';

export class PasswordQueueFull extends Error{
  constructor(){super('Password hashing is busy.');this.code='PASSWORD_QUEUE_FULL';this.status=503}
}
export const passwordQueueFull=error=>error?.code==='PASSWORD_QUEUE_FULL';
// Shared answer for a full queue, so every route says the same thing.
export const sendPasswordBusy=res=>res.status(503).set('Retry-After','5').json({error:'Mooted is busy right now. Try again in a moment.'});

export function createPasswordHasher({size=Math.max(2,Math.min(4,os.availableParallelism()-1)),maxQueue=size*8}={}){
  const slots=[],queue=[];let nextId=1,closed=false;
  const pump=()=>{
    while(queue.length&&!closed){
      const slot=slots.find(candidate=>!candidate.job)||(slots.length<size?start():null);
      if(!slot)return;
      const job=queue.shift();slot.job=job;
      slot.worker.postMessage({id:job.id,operation:job.operation,password:job.password,value:job.value});
    }
  };
  // Workers start on first use and do not keep the process alive on their own.
  const start=()=>{
    const slot={worker:new Worker(new URL('./password-worker.js',import.meta.url)),job:null};
    slot.worker.unref();
    const stopped=error=>{
      const at=slots.indexOf(slot);if(at<0)return;
      slots.splice(at,1);
      const job=slot.job;slot.job=null;
      job?.reject(error instanceof Error?error:Error('Password worker stopped.'));
      pump();
    };
    slot.worker.on('message',({id,result,error})=>{
      const job=slot.job;if(!job||job.id!==id)return;
      slot.job=null;
      if(error)job.reject(Error(error));else job.resolve(result);
      pump();
    });
    slot.worker.on('error',stopped);
    slot.worker.on('exit',()=>stopped());
    slots.push(slot);
    return slot;
  };
  const run=(operation,password,value)=>new Promise((resolve,reject)=>{
    if(closed)return reject(Error('Password hashing is closed.'));
    // Only waiting jobs count: the limit is on work that has not started yet.
    if(queue.length>=maxQueue)return reject(new PasswordQueueFull());
    queue.push({id:nextId++,operation,password:String(password),value,resolve,reject});
    pump();
  });
  return {
    size,maxQueue,
    hash:(password,rounds=12)=>run('hash',password,rounds),
    // A stored value that is not a bcrypt hash (bots, erased accounts) simply never matches.
    compare:(password,hash)=>run('compare',password,String(hash||'')),
    waiting:()=>queue.length,
    close:async()=>{closed=true;for(const job of queue.splice(0))job.reject(Error('Password hashing is closed.'));await Promise.all(slots.splice(0).map(slot=>slot.worker.terminate()))},
  };
}

// One pool per process, shared by every module that checks or sets a password.
export const passwords=createPasswordHasher();
