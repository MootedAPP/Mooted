import React from 'react';
import {shortcutBinding,shortcutCombo} from './shortcuts.js';

// Messages the current user can edit register themselves here while they are on screen, so a composer can
// start editing the newest one when the user presses the edit shortcut (Arrow Up in an empty message box, unless they changed it).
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
  return React.useCallback(step=>moveEdit(scope,id,step),[scope,id]);
}

// From the message being edited to your older (-1) or newer (1) one: 'moved', 'end' past the newest, or '' when there is none.
export function moveEdit(scope,id,step){
  const chat=value=>value.split(':')[0],list=[...registry.values()].filter(entry=>chat(entry.scope)===chat(scope)).sort((a,b)=>newer(a,b)?1:-1);
  const index=list.findIndex(entry=>entry.scope===scope&&String(entry.id)===String(id)),target=index<0?null:list[index+step];
  if(!target)return step>0?'end':'';
  target.start();
  return 'moved';
}

const pressed=event=>(event.nativeEvent||event).isComposing||event.getModifierState?.('AltGraph')?'':shortcutCombo(event);
export const usesModifier=combo=>/^(Mod|Alt)\+/.test(combo);
// Which way an edit shortcut goes: -1 older, 1 newer, 0 when it is some other key.
export const editStep=event=>{const combo=pressed(event);return !combo?0:combo===shortcutBinding('editLast')?-1:combo===shortcutBinding('editNext')?1:0};

export function wantsEditLastMessage(event,value){
  const combo=pressed(event);
  // A key without Ctrl or Alt also moves the cursor, so it only edits from an empty box.
  return Boolean(combo)&&combo===shortcutBinding('editLast')&&(usesModifier(combo)||!String(value??'').trim());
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
