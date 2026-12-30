import {refusePrivateChat} from './private-chat-pin.js';
import {MobileProfileActions} from './mobile-profile-actions.jsx';

import React from 'react';
import {createPortal} from 'react-dom';
import {Smile,MessageCircle} from 'lucide-react';
import './mini-profile-message.css';

export function MiniProfileMessage({member,onClose,EmojiPanel,communityId}){
 const [mobile,setMobile]=React.useState(()=>matchMedia('(max-width:767px), (max-width:1023px) and (pointer:coarse)').matches);
 React.useEffect(()=>{const media=matchMedia('(max-width:767px), (max-width:1023px) and (pointer:coarse)'),change=()=>setMobile(media.matches);media.addEventListener('change',change);return()=>media.removeEventListener('change',change)},[]);
 const [text,setText]=React.useState(''),[sending,setSending]=React.useState(false),[error,setError]=React.useState(''),[picker,setPicker]=React.useState(null),[emojiGroups,setEmojiGroups]=React.useState([]);
 const input=React.useRef(null),root=React.useRef(null),panel=React.useRef(null),busy=React.useRef(false);
 React.useEffect(()=>{setText('');setError('');setPicker(null)},[member.id]);
 React.useEffect(()=>{if(!picker)return;const dismiss=e=>{if(!root.current?.contains(e.target)&&!panel.current?.contains(e.target))setPicker(null)};document.addEventListener('pointerdown',dismiss);return()=>document.removeEventListener('pointerdown',dismiss)},[picker]);
 React.useEffect(()=>{if(!picker)return;const controller=new AbortController();fetch('/api/emoji-picker',{signal:controller.signal}).then(response=>{if(!response.ok)throw Error('Could not load emoji');return response.json()}).then(data=>setEmojiGroups(data.groups||[])).catch(()=>{});return()=>controller.abort()},[Boolean(picker)]);
 const send=async e=>{
  e.preventDefault();if(!text.trim()||busy.current)return;busy.current=true;setSending(true);setError('');
  try{
   const conversation=await fetch('/api/dms',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({userId:member.id})});
   const data=await conversation.json();if(!conversation.ok)throw Error(data.error||'Could not open this conversation.');
   refusePrivateChat(data.id);
   const response=await fetch(`/api/dms/${data.id}/messages`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({content:text.trim()})});
   if(!response.ok)throw Error((await response.json()).error||'Could not send your message.');
   window.dispatchEvent(new CustomEvent('mooted-open-dm',{detail:member.id}));onClose();
  }catch(err){setError(err.message)}finally{busy.current=false;setSending(false)}
 };
 if(member.botVerified===2)return null;
 if(mobile)return <MobileProfileActions member={member} onClose={onClose}/>;
 return <div className="mini-profile-message" ref={root}><form onSubmit={send}><input ref={input} aria-label={`Message @${member.username}`} placeholder={`Message @${member.username}`} value={text} maxLength={4000} disabled={sending} autoComplete="off" onChange={e=>setText(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&e.nativeEvent.isComposing)e.preventDefault()}}/><button type="button" aria-label="Choose emoji" aria-expanded={Boolean(picker)} disabled={sending} onClick={e=>{const card=root.current.closest(".community-member-profile,.dm-profile-card,.dm-sidebar-profile")||root.current;const r=card.getBoundingClientRect(),gap=12,right=innerWidth-r.right-gap-8,left=r.left-gap-8,useRight=right>=500||right>=left,available=useRight?right:left,width=Math.min(500,Math.max(300,available));setPicker(picker?null:{left:Math.max(8,Math.min(innerWidth-width-8,useRight?r.right+gap:r.left-width-gap)),top:Math.max(8,Math.min(r.top,innerHeight-528)),width})}}><Smile size={20}/></button></form>{error&&<small role="alert">{error}</small>}{picker&&createPortal(<div ref={panel} className="mini-profile-emoji" style={{left:picker.left,top:picker.top,width:picker.width}} onMouseDown={e=>e.stopPropagation()} onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();setPicker(null);input.current?.focus()}}}><EmojiPanel onClose={()=>setPicker(null)} emojiOnly groups={emojiGroups} communityId={communityId} onPick={(emoji,meta)=>{if(meta?.gif)return;setText(value=>(value+emoji).slice(0,4000));setPicker(null);input.current?.focus()}}/></div>,document.body)}</div>
}




