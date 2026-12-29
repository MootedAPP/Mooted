import {useLayoutEffect,useMemo,useState,useSyncExternalStore} from 'react';

// What is being typed. It lives outside React state so a key only redraws the parts that show the text,
// not the whole chat. Read it with store.read() when sending, and with useDraft() when drawing.
const drafts = new Map();
const listeners = new Map();
const expiryMs = 10 * 60_000;
const reloadKey = 'mooted:unsent-drafts';
// A reload empties memory, so unsent text waits in this tab's own storage while the page loads again.
if (typeof window !== 'undefined') {
  try {
    for (const [key,text,reply] of JSON.parse(sessionStorage.getItem(reloadKey) || '[]')) {
      if (typeof key === 'string' && typeof text === 'string' && (text || reply?.message?.id)) drafts.set(key,{text,reply:reply?.message?.id ? reply : null,timer:setTimeout(()=>drafts.delete(key),expiryMs),expiresAt:Date.now() + expiryMs});
    }
    sessionStorage.removeItem(reloadKey);
  } catch {}
  window.addEventListener('pagehide',()=>{
    try {
      const list = [...drafts].map(([key,{text,reply}])=>[key,text,reply]);
      if (list.length) sessionStorage.setItem(reloadKey,JSON.stringify(list)); else sessionStorage.removeItem(reloadKey);
    } catch {}
  });
}
// Signing out forgets what that account was typing. Without an account it forgets everything.
export function forgetDrafts(account){
  for (const [key,{timer}] of [...drafts]) {
    if (account != null && String(JSON.parse(key)[0]) !== String(account)) continue;
    clearTimeout(timer);
    drafts.delete(key);
    tell(key);
  }
}
const tell = key=>{for (const listener of [...(listeners.get(key) || [])]) listener()};

function subscribeTo(key,listener){
  if (!listeners.has(key)) listeners.set(key,new Set());
  listeners.get(key).add(listener);
  return ()=>{
    listeners.get(key)?.delete(listener);
    if (!listeners.get(key)?.size) listeners.delete(key);
  };
}

export function channelDraftStore(key){
  const read = ()=>{
    const saved = drafts.get(key);
    return saved && (!saved.expiresAt || saved.expiresAt > Date.now()) ? saved.text : '';
  };
  const save = changes=>{
    const previous = drafts.get(key);
    const next = {text:'',reply:null,timer:null,expiresAt:0,...previous,...changes};
    if (!next.text && !next.reply) {
      clearTimeout(previous?.timer);
      drafts.delete(key);
    } else if (previous) Object.assign(previous,changes);
    else drafts.set(key,next);
    tell(key);
  };
  return {
    read,
    subscribe:listener=>subscribeTo(key,listener),
    set(value){
      const previous = drafts.get(key);
      const text = typeof value === 'function' ? value(previous?.text || '') : value;
      if (text === (previous?.text || '')) return;
      save({text});
    },
    // The message being replied to stays with the text: {message, ping} or null.
    readReply(){
      const saved = drafts.get(key);
      return saved?.reply && (!saved.expiresAt || saved.expiresAt > Date.now()) ? saved.reply : null;
    },
    setReply(reply){
      if (reply !== (drafts.get(key)?.reply || null)) save({reply});
    },
    // Unsent text is kept for ten minutes after leaving a channel.
    open(){
      const saved = drafts.get(key);
      if (saved) {
        clearTimeout(saved.timer);
        if (saved.expiresAt && saved.expiresAt <= Date.now()) {
          drafts.delete(key);
          tell(key);
        } else {
          saved.expiresAt = 0;
        }
      }
      return ()=>{
        const current = drafts.get(key);
        if (current) {
          current.expiresAt = Date.now() + expiryMs;
          current.timer = setTimeout(()=>drafts.delete(key),expiryMs);
        }
      };
    },
  };
}

export function localDraftStore(){
  let text = '';
  const own = new Set();
  return {
    read:()=>text,
    subscribe(listener){own.add(listener);return ()=>own.delete(listener)},
    set(value){
      const next = (typeof value === 'function' ? value(text) : value) || '';
      if (next === text) return;
      text = next;
      for (const listener of [...own]) listener();
    },
  };
}

// Each channel, direct message and personal notes keeps its own draft. For a direct message, pass 'dm:' and its id.
export function useChannelDraft(userId,channelId){
  const key = JSON.stringify([userId,channelId]);
  const store = useMemo(()=>channelDraftStore(key),[key]);
  useLayoutEffect(()=>store.open(),[store]);
  return store;
}

// Like two useState pairs: [replyingTo, setReplyingTo, replyPing, setReplyPing], kept with the chat's draft.
export function useDraftReply(store){
  const reply = useSyncExternalStore(store.subscribe,store.readReply);
  const [setMessage,setPing] = useMemo(()=>{
    const next = (value,current)=>typeof value === 'function' ? value(current) : value;
    return [
      value=>{
        const current = store.readReply(),message = next(value,current?.message || null);
        if (message !== (current?.message || null)) store.setReply(message ? {message,ping:current?.ping ?? true} : null);
      },
      value=>{
        const current = store.readReply();
        if (current) store.setReply({...current,ping:Boolean(next(value,current.ping))});
      },
    ];
  },[store]);
  return [reply?.message || null,setMessage,reply?.ping ?? true,setPing];
}

export const useLocalDraft = ()=>useState(localDraftStore)[0];

// Redraws only when what `select` returns changes, e.g. useDraft(store, text => text.startsWith('/')).
export const useDraft = (store,select = text=>text)=>useSyncExternalStore(store.subscribe,()=>select(store.read()));
