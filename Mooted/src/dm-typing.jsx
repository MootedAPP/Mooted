import React from 'react';
import {useDraft} from './channel-draft.js';
export function useGroupMemberTyping(conversationId,userId,draftStore){
 const [people,setPeople]=React.useState({});
 React.useEffect(()=>{
  setPeople({});
  const receive=({detail:event})=>{if(String(event?.conversationId)!==String(conversationId)||!event.user?.id||String(event.user.id)===String(userId))return;setPeople(current=>{const next={...current};if(event.active)next[event.user.id]=Date.now()+6500;else delete next[event.user.id];return next})};
  window.addEventListener('mooted-dm-typing',receive);
  const timer=setInterval(()=>setPeople(current=>{const next=Object.fromEntries(Object.entries(current).filter(([,until])=>until>Date.now()));return Object.keys(next).length===Object.keys(current).length?current:next}),500);
  return()=>{window.removeEventListener('mooted-dm-typing',receive);clearInterval(timer)};
 },[conversationId,userId]);
 const ownTyping=useDraft(draftStore,text=>Boolean(text.trim()));
 return React.useMemo(()=>ownTyping?{...people,[userId]:Number.POSITIVE_INFINITY}:people,[people,ownTyping,userId]);
}
export function DmTyping({conversationId,userId,draftStore,socketRef,Avatar}){
 const draft=useDraft(draftStore);
 const [people,setPeople]=React.useState({});const last=React.useRef(0),active=React.useRef(false),opened=React.useRef(null),timer=React.useRef(null);
 React.useEffect(()=>{const receive=e=>{const event=e.detail;if(String(event.conversationId)!==String(conversationId)||event.user?.id===userId)return;setPeople(current=>{const next={...current};if(event.active)next[event.user.id]={...event.user,expires:Date.now()+6500};else delete next[event.user.id];return next})};window.addEventListener('mooted-dm-typing',receive);const expire=setInterval(()=>setPeople(current=>{const next=Object.fromEntries(Object.entries(current).filter(([,p])=>p.expires>Date.now()));return Object.keys(next).length===Object.keys(current).length?current:next}),1000);return()=>{window.removeEventListener('mooted-dm-typing',receive);clearInterval(expire);setPeople({})}},[conversationId,userId]);
 const send=on=>{const socket=socketRef?.current;if(socket?.readyState===1)socket.send(JSON.stringify({type:'dm-typing',conversationId,active:on}));active.current=on};
 // A saved draft appearing when the conversation opens is not typing.
 React.useEffect(()=>{clearTimeout(timer.current);if(opened.current?.id!==conversationId)opened.current={id:conversationId,draft};if(opened.current.draft===draft&&!active.current)return;opened.current.draft=null;if(!draft.trim()){if(active.current)send(false);return}if(!active.current||Date.now()-last.current>2000){send(true);last.current=Date.now()}timer.current=setTimeout(()=>send(false),5000)},[draft,conversationId]);
 React.useEffect(()=>()=>{clearTimeout(timer.current);if(active.current)send(false);last.current=0},[conversationId]);
 const typers=Object.values(people);return <div className="community-composer-status dm-typing-status" aria-live="polite"><div className="community-typing-status">{typers.length>0&&<><span className="community-typing-dots" aria-hidden="true"><i/><i/><i/></span><span className="community-typing-avatars" aria-hidden="true">{typers.slice(0,2).map(p=><Avatar key={p.id} user={p}/>)}</span><span>{typers.length===1?<><b>{typers[0].displayName}</b> is typing…</>:typers.length===2?<><b>{typers[0].displayName}</b> and <b>{typers[1].displayName}</b> are typing…</>:<><b>Several people</b> are typing…</>}</span></>}</div></div>
}
