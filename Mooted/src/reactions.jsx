import {formatNumber} from './numbers.js';
// Reactions under messages: they change the moment they are tapped, and holding one on a phone shows who reacted.
import React from 'react';
import {createPortal} from 'react-dom';
import {X} from 'lucide-react';
import {MobileAppSheet,useMobileAppSheet} from './mobile-app-sheet.jsx';
import './reactions.css';

export function toggledReactions(reactions=[],emoji,person){
 const found=reactions.find(item=>item.emoji===emoji);
 if(!found)return [...reactions,{emoji,count:1,reacted:true,reactors:person?[person]:[]}];
 const reacted=!found.reacted,others=(found.reactors||[]).filter(item=>String(item.id)!==String(person?.id));
 return reactions.map(item=>item!==found?item:{...item,reacted,count:item.count+(reacted?1:-1),reactors:reacted&&person?[...others,person]:others}).filter(item=>item.count>0);
}
// Shows the change straight away, then the saved reactions once the last tap has been stored.
// `send` stores one reaction and reloads the chat; if it fails the old reactions come back.
export function useInstantReactions(reactions,user,send){
 const [shown,setShown]=React.useState(null),current=React.useRef(reactions),waiting=React.useRef(0),alive=React.useRef(true);
 current.current=shown||reactions||[];
 React.useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[]);
 const react=async emoji=>{
  const next=toggledReactions(current.current,emoji,user&&{id:user.id,displayName:user.displayName,username:user.username,avatarUrl:user.avatarUrl});
  current.current=next;setShown(next);waiting.current+=1;
  try{await send(emoji)}finally{waiting.current-=1;if(!waiting.current&&alive.current)setShown(null)}
 };
 return [shown||reactions||[],react];
}

const ALL='all';
// Who reacted: a sheet on phones, a window on computers. "All" lists each person once with everything they added.
export function ReactionSheet({reactions,selected,onSelect,renderEmoji,Avatar,userId,onRemove,onClose}){
 const phone=useMobileAppSheet(),list=React.useRef(null),panel=React.useRef(null),close=React.useRef(onClose);close.current=onClose;
 const active=selected===ALL?null:reactions.find(item=>item.emoji===selected)||reactions[0],gone=!reactions.length,view=active?.emoji||ALL;
 React.useEffect(()=>{if(gone)close.current()},[gone]);
 const still=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
 React.useEffect(()=>{if(list.current){list.current.scrollTop=0;if(!still())list.current.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:160,easing:'ease-out'})}},[view]);
 React.useEffect(()=>{
  if(phone||!panel.current)return;const before=document.activeElement;panel.current.focus({preventScroll:true});
  if(!still())panel.current.animate([{opacity:0,transform:'scale(.96)'},{opacity:1,transform:'none'}],{duration:150,easing:'ease-out'});
  const key=event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close.current()}};window.addEventListener('keydown',key,true);
  return()=>{window.removeEventListener('keydown',key,true);before?.focus?.({preventScroll:true})};
 },[phone]);
 if(gone)return null;
 const everyone=new Map();for(const item of reactions)for(const person of item.reactors||[]){const row=everyone.get(String(person.id))||{person,emojis:[]};row.emojis.push(item.emoji);everyone.set(String(person.id),row)}
 const rows=active?(active.reactors||[]).map(person=>({person,emojis:[]})):[...everyone.values()],people=rows.length;
 const body=<div className="reaction-sheet">
  <nav role="tablist" aria-label="Reactions">
   {reactions.length>1&&<button type="button" role="tab" aria-selected={!active} onClick={()=>onSelect(ALL)}>All</button>}
   {reactions.map(item=><button type="button" role="tab" key={item.emoji} aria-selected={item===active} onClick={()=>onSelect(item.emoji)}>{renderEmoji(item.emoji)}<b>{formatNumber(item.count)}</b></button>)}
  </nav>
  <p>{people===1?'1 person':people+' people'}</p>
  <ul ref={list}>{rows.map(({person,emojis})=>{const me=String(person.id)===String(userId);return <li key={person.id}><Avatar user={person}/><span><b>{person.displayName}{me&&<em>You</em>}</b><small>{person.username}</small></span>{emojis.length>0&&<span className="reaction-sheet-used">{emojis.slice(0,4).map(emoji=><React.Fragment key={emoji}>{renderEmoji(emoji)}</React.Fragment>)}{emojis.length>4&&<small>+{emojis.length-4}</small>}</span>}{me&&active&&<button type="button" onClick={()=>onRemove(active.emoji)}>Remove</button>}</li>})}</ul>
 </div>;
 if(phone)return <MobileAppSheet title="Reactions" kind="reactions" onClose={onClose}>{body}</MobileAppSheet>;
 return createPortal(<div className="reaction-window-shade" onMouseDown={event=>{event.stopPropagation();if(event.target===event.currentTarget)onClose()}} onClick={event=>event.stopPropagation()} onContextMenu={event=>event.stopPropagation()}>
  <section ref={panel} className="reaction-window" role="dialog" aria-modal="true" aria-label="Reactions" tabIndex={-1}><div className="reaction-window-head"><b>Reactions</b><button type="button" aria-label="Close" onClick={onClose}><X/></button></div>{body}</section>
 </div>,document.body);
}
