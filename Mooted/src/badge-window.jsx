// The badges window: someone's badges on the left, and the chosen one on the right. One of these is
// always on the page, and badges ask for it by event, so it stays open when the small profile behind it closes.
import React from 'react';
import {createPortal} from 'react-dom';
import {X} from 'lucide-react';
import {badgeDetails} from './badge-details.js';
import {profileBadgeList} from './profile-badge.jsx';
import './badge-window.css';

// How to get each badge: [text, button, what the button does]. Staff can't be unlocked, so it has no button.
const ways={
 staff:['Only people who work on Mooted have this badge.'],
 plus:['Get Mooted Plus to have this badge.','See Mooted Plus',()=>window.dispatchEvent(new Event('mooted-open-badge-plus'))],
 moderator:['Apply to become a Verified Moderator. Staff read every application.','Apply','/moderators'],
 'bug-hunter-green':['Find bugs and report them. Staff give this badge to people who help us fix Mooted.','Report a bug','/bugs/new'],
 'bot-developer':['Make a bot and get it verified in the developer portal.','Open the developer portal','/developers/applications'],
};
// The open window's keys. The listener is added when the page starts, before any profile's, so Escape only closes this.
let windowKeys=null;
export function BadgeWindow(){
 const [shown,setShown]=React.useState(null);
 React.useEffect(()=>{const keys=event=>windowKeys?.(event);window.addEventListener('keydown',keys,true);return()=>window.removeEventListener('keydown',keys,true)},[]);
 React.useEffect(()=>{const open=event=>setShown(event.detail);window.addEventListener('mooted-open-badges',open);return()=>window.removeEventListener('mooted-open-badges',open)},[]);
 return shown?<Viewer {...shown} onClose={()=>setShown(null)}/>:null;
}

function Viewer({user,selected,onClose}){
 const [me,setMe]=React.useState(null),[showMine,setShowMine]=React.useState(false),[id,setId]=React.useState(selected),dialog=React.useRef(null),detail=React.useRef(null),state=React.useRef({});
 React.useEffect(()=>{const controller=new AbortController();fetch('/api/me',{signal:controller.signal}).then(response=>response.ok?response.json():null).then(data=>{if(data?.user)setMe(data.user)}).catch(()=>{});return()=>controller.abort()},[]);
 React.useEffect(()=>{setId(selected);setShowMine(false)},[selected,user.id]);
 const own=showMine||Boolean(me&&String(me.id)===String(user.id)),person=own&&me?me:user;
 const earned=profileBadgeList(person,own).map(([key,src,name,note])=>({id:key,src,name,note}));
 const locked=own?badgeDetails.filter(item=>item.id!=='staff'&&!earned.some(badge=>badge.id===item.id)).map(item=>({...item,locked:true})):[];
 const badges=[...earned,...locked],badge=badges.find(item=>item.id===id)||badges[0],way=badge&&(own||badge.locked)?ways[badge.id]:null;
 state.current={onClose,badges,badge};
 React.useEffect(()=>{detail.current?.scrollTo(0,0)},[badge?.id]);
 React.useEffect(()=>{
  const before=document.activeElement;dialog.current.focus({preventScroll:true});
  const keys=event=>{
   const {onClose:close,badges:all,badge:current}=state.current,step={ArrowRight:1,ArrowLeft:-1}[event.key];
   if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();close();return}
   if(step&&all.length){event.preventDefault();event.stopImmediatePropagation();setId(all[(all.indexOf(current)+step+all.length)%all.length].id);return}
   if(event.key!=='Tab')return;
   const items=[...dialog.current.querySelectorAll('button,a[href]')],edge=event.shiftKey?items[0]:items.at(-1);
   if(!dialog.current.contains(document.activeElement)||document.activeElement===edge||document.activeElement===dialog.current&&event.shiftKey){event.preventDefault();(event.shiftKey?items.at(-1):items[0]).focus()}
  };
  windowKeys=keys;return()=>{if(windowKeys===keys)windowKeys=null;if(before?.isConnected)before.focus?.({preventScroll:true})};
 },[]);
 const stop=event=>event.stopPropagation(),leave=action=>{onClose();action()};
 const tile=item=><button type="button" key={item.id} className={item.locked?'locked':''} aria-label={item.locked?`${item.name}, not unlocked`:item.name} title={item.name} aria-pressed={item.id===badge?.id} onClick={()=>setId(item.id)}><img src={item.src} alt=""/></button>;
 const action=([,label,go])=>typeof go==='string'?<a href={go} target="_blank" rel="noopener noreferrer">{label}</a>:<button type="button" onClick={()=>leave(go)}>{label}</button>;
 return createPortal(<div className="badge-window-shade" onPointerDown={stop} onMouseDown={event=>{stop(event);if(event.target===event.currentTarget)onClose()}} onTouchStart={stop} onClick={stop}>
  <section ref={dialog} tabIndex={-1} className="badge-window" role="dialog" aria-modal="true" aria-label={own?'Your badges':`${person.displayName||person.username}’s badges`}>
   <aside><h2>{own?'Your badges':`${person.displayName||person.username}’s badges`}</h2>{own&&<p>Browse your badges and find new ones to unlock.</p>}
    <div className="badge-list"><nav aria-label="Badges">{earned.map(tile)}</nav>{!earned.length&&<p>No badges yet.</p>}{locked.length>0&&<><h3>Available to unlock</h3><nav aria-label="Available to unlock">{locked.map(tile)}</nav></>}</div>
    {own?<button type="button" className="badge-side-button" onClick={()=>leave(()=>window.dispatchEvent(new Event('mooted-open-profile-editor')))}>Customise your badges</button>:me&&<button type="button" className="badge-side-button" onClick={()=>{setShowMine(true);setId(null)}}>View your badges</button>}
   </aside>
   <main ref={detail}>{badge&&<><header key={badge.id}><img className={badge.locked?'locked':''} src={badge.src} alt=""/>
     {badge.locked&&<span>Not unlocked yet</span>}<h2>{badge.name}</h2>
     <p>{!badge.locked?badge.note:''}</p></header>
    {way&&<section className="badge-panel"><h3>{badge.locked?'How to get it':'About this badge'}</h3><p>{way[0]}</p>{way[1]&&action(way)}</section>}</>}</main>
   <button type="button" className="badge-window-close" aria-label="Close" onClick={onClose}><X aria-hidden="true"/></button>
  </section></div>,document.body);
}
