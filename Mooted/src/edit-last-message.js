import React from 'react';

// Messages the current user can edit register themselves here while they are on screen, so a composer can
// start editing the newest one when the user presses Arrow Up in an empty message box.
const registry=new Map();
const time=value=>{const parsed=Date.parse(String(value||'').replace(' ','T')+(/[zZ]|[+-]\d\d:?\d\d$/.test(String(value||''))?'':'Z'));return Number.isNaN(parsed)?0:parsed};
// Newest by timestamp; same-second ties go to the higher id within one scope, otherwise to the later-rendered message.
let sequence=0;
const newer=(a,b)=>a.time!==b.time?a.time>b.time:a.scope===b.scope&&a.id!==b.id?Number(a.id)>Number(b.id):a.seq>b.seq;

export function useEditableMessage({scope,message,enabled,start,save}){
  const startRef=React.useRef(start);startRef.current=start;
  const saveRef=React.useRef(save);saveRef.current=save;
  const contentRef=React.useRef(message?.content);contentRef.current=message?.content;
  const id=message?.id,createdAt=message?.createdAt;
  React.useEffect(()=>{
    if(!enabled||id==null||!/^\d+$/.test(String(id)))return;
    const key=scope+':'+id,entry={scope,id,time:time(createdAt),seq:++sequence,start:()=>startRef.current?.(),content:()=>contentRef.current,save:value=>saveRef.current?.(value)};
    registry.set(key,entry);
    return()=>{if(registry.get(key)===entry)registry.delete(key)};
  },[scope,id,createdAt,enabled]);
}

export function wantsEditLastMessage(event,value){
  return event.key==='ArrowUp'&&!event.shiftKey&&!event.altKey&&!event.ctrlKey&&!event.metaKey&&!(event.nativeEvent||event).isComposing&&!String(value??'').trim();
}

const latest=scope=>{const scopes=new Set([].concat(scope));let best=null;for(const entry of registry.values())if(scopes.has(entry.scope)&&(!best||newer(entry,best)))best=entry;return best};

export function editLastMessage(scope){
  const best=latest(scope);
  if(!best)return false;
  best.start();
  return true;
}

// "s/find/replace" (optionally ending in "/" or "/g") edits your latest message instead of being sent.
export function parseSubstitution(value){
  const match=String(value??'').trim().match(/^s\/([^/\n]+)\/([^/\n]*)(?:\/(g)?)?$/);
  if(!match)return null;
  return {find:match[1],replace:match[2],all:Boolean(match[3])};
}

export async function substituteLastMessage(scope,command){
  const best=latest(scope),content=best?.content?.();
  if(!best||typeof content!=='string'||!content.includes(command.find))return false;
  const next=command.all?content.split(command.find).join(command.replace):content.replace(command.find,()=>command.replace);
  if(next===content||!next.trim())return false;
  await best.save(next);
  return true;
}
