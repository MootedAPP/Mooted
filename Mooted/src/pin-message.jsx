import {isVoiceMessage} from './voice-message-format.js';
import React from 'react';
import {EmojiText} from './emoji-text.jsx';
import {createPortal} from 'react-dom';
import {Pin,X} from 'lucide-react';
import {TrashIcon} from './message-hover-bar.jsx';
import {formatTime} from './date-format.js';
import {prefersReducedMotion} from './motion-preference.js';
import './pin-message.css';

export function usePinPopoutPresence(open,onClose){
 // Escape closes the pinned messages and leaves the chat and search behind them alone.
 const close=React.useRef(null);close.current=onClose;
 React.useEffect(()=>{
  if(!open)return;
  const escape=event=>{if(event.key!=='Escape'||event.defaultPrevented||event.isComposing||document.querySelector('[aria-modal="true"]'))return;event.preventDefault();event.stopPropagation();close.current?.()};
  window.addEventListener('keydown',escape,true);
  return()=>window.removeEventListener('keydown',escape,true);
 },[open]);
 const [retained,setRetained]=React.useState(open);
 React.useEffect(()=>{
  if(open){setRetained(true);return}
  const timer=setTimeout(()=>setRetained(false),prefersReducedMotion()?0:180);
  return()=>clearTimeout(timer);
 },[open]);
 return open||retained;
}

export function PinMessageDialog({message,onClose,onConfirm,unpin=false,deleteNotice=false}){
 const [closing,setClosing]=React.useState(null),[busy,setBusy]=React.useState(false);
 const [error,setError]=React.useState('');
 const callbacks=React.useRef({onConfirm,onClose});
 callbacks.current={onConfirm,onClose};
 const close=()=>{if(!busy&&!closing)setClosing('cancel')};
 React.useEffect(()=>{
  if(!closing)return;
  const timer=setTimeout(async()=>{
    if(closing==='cancel'){callbacks.current.onClose();return}
    try{
      if(await callbacks.current.onConfirm()){callbacks.current.onClose();return}
      setError(deleteNotice?'Could not delete this notice.':unpin?'Could not unpin this message.':'Could not pin this message.');
    }catch(reason){setError(reason.message||'Could not update this message.')}
    setBusy(false);
    setClosing(null);
  },prefersReducedMotion()?0:180);
  return()=>clearTimeout(timer);
 },[closing,unpin,deleteNotice]);
 React.useEffect(()=>{
  const escape=event=>{if(event.key==='Escape'){event.stopPropagation();if(!busy)setClosing(current=>current||'cancel')}};
  window.addEventListener('keydown',escape,true);
  return()=>window.removeEventListener('keydown',escape,true);
 },[busy]);
 const title=deleteNotice?'Delete pin notice':unpin?'Unpin message':'Pin message';
 return createPortal(<div className="pin-confirm-layer" data-closing={closing?true:undefined} onMouseDown={event=>{if(event.target===event.currentTarget)close()}}>
   <section role="dialog" aria-modal="true" aria-label={title} className="pin-confirm-panel">
     <header><h2>{title}?</h2><button type="button" aria-label="Close" onClick={close} disabled={busy}><X/></button></header>
     <p>{deleteNotice?'The original message will stay pinned.':unpin?'Remove this message from pinned messages?':'This message will appear in pinned messages for everyone in this chat.'}</p>
     {!deleteNotice&&<div className="pin-confirm-preview">
       {message.avatarUrl&&<img className="pin-confirm-avatar" src={message.avatarUrl} alt=""/>}
       <div><b>{message.displayName||message.username||'Unknown user'}</b>{message.createdAt&&<time>{formatTime(message.createdAt)}</time>}<small>{message.content?<EmojiText text={message.content} emojis={message.customEmojis}/>:(isVoiceMessage(message.imageUrl)?'Voice message':'Attachment')}</small>
       {message.imageUrl&&/\.(?:png|jpe?g|gif|webp|avif)(?:[?#]|$)/i.test(message.imageUrl)&&<img className="pin-confirm-image" src={message.imageUrl} alt="Message attachment"/>}</div>
     </div>}
     {unpin&&<p className="pin-confirm-shortcut">Hold <kbd>Shift</kbd> while choosing Unpin to skip this confirmation.</p>}
     {error&&<p role="alert">{error}</p>}
     <footer><button type="button" autoFocus={deleteNotice} onClick={close} disabled={busy||Boolean(closing)}>Cancel</button><button type="button" autoFocus={!deleteNotice} className={unpin||deleteNotice?'pin-notice-delete-confirm':undefined} disabled={busy||Boolean(closing)} onClick={()=>{
       setBusy(true);
       setError('');
       setClosing('confirm');
     }}>{deleteNotice?'Delete notice':title}</button></footer>
   </section>
 </div>,document.body);
}

// "Today at 14:33", "Yesterday at 09:10", or the date, like message timestamps.
export const noticeTime=(createdAt,fallback)=>{const date=createdAt?new Date(String(createdAt).replace(' ','T')+(/Z|[+-]\d\d:?\d\d$/.test(String(createdAt))?'':'Z')):null;if(!date||Number.isNaN(date.getTime()))return fallback;const clock=date.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}),day=new Date(date).setHours(0,0,0,0),today=new Date().setHours(0,0,0,0);return day===today?`Today at ${clock}`:day===today-86400000?`Yesterday at ${clock}`:`${date.toLocaleDateString()} ${clock}`};
export function PinChatNotice({message,id,targetId,scope,time,onJump,onOpenPins,onDelete}){
 const [confirm,setConfirm]=React.useState(false);
 return <article id={id} className="pin-chat-notice">
   <Pin size={17} aria-hidden="true"/>
   <div><b>{message.displayName||message.username||'Someone'}</b> pinned <button type="button" onClick={()=>onJump?.(targetId)}>a message</button> {scope}. See <button type="button" onClick={onOpenPins}>all pinned messages</button>.<time>{noticeTime(message.createdAt,time)}</time></div>
   {onDelete&&<div className="community-message-actions message-hover-bar pin-notice-actions">
     <button type="button" className="hover-danger" aria-label="Delete pin notice" title="Delete message" onClick={()=>setConfirm(true)}><TrashIcon/></button>
   </div>}
   {onDelete&&confirm&&<PinMessageDialog deleteNotice onClose={()=>setConfirm(false)} onConfirm={onDelete}/>}
 </article>;
}
