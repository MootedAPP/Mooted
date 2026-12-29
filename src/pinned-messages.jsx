import {VoiceMessage} from './voice-message.jsx';
import {isVoiceMessage} from './voice-message-format.js';
import React from 'react';
import {X,Pin} from 'lucide-react';
import MessageMarkdown from './message-markdown.jsx';
import {localDate} from './local-date.js';
import {PinMessageDialog} from './pin-message.jsx';
import './pinned-messages.css';

const pinDate=value=>{const date=localDate(value);if(Number.isNaN(date.getTime()))return '';const pad=n=>String(n).padStart(2,'0');const format=typeof document!=='undefined'?document.documentElement.dataset.timeFormat:'';return `${pad(date.getDate())}/${pad(date.getMonth()+1)}/${date.getFullYear()} ${date.toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit',hour12:format==='12'?true:format==='24'?false:undefined})}`};

// One pinned message, shown like a message card; Jump and Unpin appear on hover/focus.
export function PinnedMessageCard({message,onJump,onUnpin,busy=false,emojis,members,channels}){
  const [confirm,setConfirm]=React.useState(false);
  const name=message.displayName||message.username||'Unknown';
  return <article className="pin-card">
    <div className="pin-card-actions">
      <button type="button" className="pin-card-jump" onClick={()=>onJump?.(message)}>Jump</button>
      {onUnpin&&<button type="button" className="pin-card-unpin" aria-label="Unpin message" title="Unpin message" disabled={busy} onClick={event=>{if(event.shiftKey)void onUnpin(message);else setConfirm(true)}}><X/></button>}
    </div>
    <span className="pin-card-avatar">{message.avatarUrl?<img src={message.avatarUrl} alt=""/>:<i>{name.slice(0,1).toUpperCase()}</i>}</span>
    <div className="pin-card-body">
      <header><b>{name}</b><time>{pinDate(message.createdAt)}</time></header>
      {message.content?<div className="pin-card-content"><MessageMarkdown text={message.content} emojis={emojis} members={members} channels={channels}/></div>:null}
      {message.imageUrl&&(isVoiceMessage(message.imageUrl)?<VoiceMessage src={message.imageUrl}/>:<img className="pin-card-image" src={message.imageUrl} alt="Attachment" loading="lazy"/>)}
      {!message.content&&!message.imageUrl&&<p className="pin-card-muted">Attachment</p>}
    </div>
    {confirm&&onUnpin&&<PinMessageDialog unpin message={message} onClose={()=>setConfirm(false)} onConfirm={()=>onUnpin(message)}/>}
  </article>;
}

export function PinsEmpty({where='channel'}){
  return <div className="pins-empty"><span><Pin/></span><b>This {where} doesn't have any pinned messages… yet.</b><p>Pin a message from its menu to keep it here.</p></div>;
}
