// Resolves custom emoji shortcodes (":<communityId>_<name>:") that the current view has no emoji list for,
// e.g. custom emojis in someone's About Me. Results are cached and requests are batched.
import React from 'react';

const cache=new Map();
const waiting=new Set();
const listeners=new Set();
let timer=null;
const attempts=new Map();
const KEY=/:\d+_[a-z0-9_]+:/gi;

function flush(){
  timer=null;
  const keys=[...waiting].slice(0,50);keys.forEach(key=>waiting.delete(key));
  if(!keys.length)return;
  fetch('/api/custom-emojis/lookup?keys='+encodeURIComponent(keys.join(','))).then(response=>{if(!response.ok)throw new Error('Lookup failed');return response.json()}).then(data=>{
    for(const key of keys){cache.set(key,null);attempts.delete(key)}
    for(const emoji of data.emojis||[])cache.set(`:${emoji.communityId}_${emoji.name}:`.toLowerCase(),emoji);
    listeners.forEach(listener=>listener());
  }).catch(()=>{
    // A failed request says nothing about the emoji: try again a few times, then whenever it is next shown.
    for(const key of keys){const tries=(attempts.get(key)||0)+1;if(tries<4){attempts.set(key,tries);waiting.add(key)}else attempts.delete(key)}
    if(waiting.size&&!timer)timer=setTimeout(flush,4000);
  }).finally(()=>{if(waiting.size&&!timer)timer=setTimeout(flush,30)});
}

// Emojis inside private messages. Asking the server about them would tell it part of what a message says.
const privateKeys=new Set();
export const keepEmojisPrivate=text=>{for(const key of String(text||'').match(KEY)||[])privateKeys.add(key.toLowerCase())};

export function useCustomEmojiLookup(text,known){
  const [,setVersion]=React.useState(0);
  const missing=React.useMemo(()=>{
    const found=String(text||'').match(KEY)||[];
    if(!found.length)return [];
    const knownKeys=new Set((known||[]).map(emoji=>`:${emoji.communityId}_${emoji.name}:`.toLowerCase()));
    return [...new Set(found.map(key=>key.toLowerCase()))].filter(key=>!knownKeys.has(key));
  },[text,known]);
  React.useEffect(()=>{
    if(!missing.length)return;
    const listener=()=>setVersion(value=>value+1);
    listeners.add(listener);
    let queued=false;
    for(const key of missing)if(!cache.has(key)&&!waiting.has(key)&&!privateKeys.has(key)){waiting.add(key);queued=true}
    if(queued&&!timer)timer=setTimeout(flush,30);
    return()=>listeners.delete(listener);
  },[missing]);
  const resolved=missing.map(key=>cache.get(key)).filter(Boolean);
  return React.useMemo(()=>resolved.length?[...(known||[]),...resolved]:known,[known,resolved.map(emoji=>emoji.id).join(',')]);
}
