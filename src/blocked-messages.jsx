import React from 'react';
import {CircleSlash} from 'lucide-react';
import {ProfileBlock} from './profile-block.jsx';
import {useChatPref} from './chat-prefs.js';
import './blocked-messages.css';
export function useBlockedUsers(){
 const [ids,setIds]=React.useState(new Set());
 React.useEffect(()=>{const controller=new AbortController();const load=()=>fetch('/api/users/blocked',{signal:controller.signal}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(d=>setIds(new Set(d.userIds.map(String)))).catch(()=>{});load();window.addEventListener('mooted-block-updated',load);window.addEventListener('mooted-friends-updated',load);return()=>{controller.abort();window.removeEventListener('mooted-block-updated',load);window.removeEventListener('mooted-friends-updated',load)}},[]);
 return ids;
}
export function BlockedMessages({count=1,children}){
 const [show,setShow]=React.useState(false),hidden=useChatPref('hideBlocked');
 if(hidden)return null;
 return <div className="blocked-message-group"><button className="blocked-message-toggle" type="button" aria-expanded={show} onClick={()=>setShow(value=>!value)}><CircleSlash/><span>{count} blocked {count===1?'message':'messages'} — <span>{show?'Hide':'Show'}</span></span></button>{show&&children}</div>;
}
export function BlockedDmComposer({member}){return <div className="blocked-dm-composer"><b>You cannot send messages to a user you have blocked.</b><ProfileBlock member={member} hideIcon/></div>}
