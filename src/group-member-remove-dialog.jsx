import React from 'react';
import {createPortal} from 'react-dom';
import {X} from 'lucide-react';
import './channel-delete-confirm.css';

export function GroupMemberRemoveDialog({member,groupName,onClose,onRemove}){
 const [busy,setBusy]=React.useState(false),[error,setError]=React.useState('');
 const panel=React.useRef(null),cancel=React.useRef(null),busyRef=React.useRef(false),id=React.useId();
 React.useEffect(()=>{
  const previous=document.activeElement;cancel.current?.focus();
  const key=event=>{
   if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();if(!busyRef.current)onClose()}
   if(event.key==='Tab'){
    const buttons=[...panel.current.querySelectorAll('button:not(:disabled)')];
    if(!buttons.length){event.preventDefault();return}
    if(event.shiftKey&&document.activeElement===buttons[0]){event.preventDefault();buttons.at(-1).focus()}
    else if(!event.shiftKey&&document.activeElement===buttons.at(-1)){event.preventDefault();buttons[0].focus()}
   }
  };
  window.addEventListener('keydown',key,true);
  return()=>{window.removeEventListener('keydown',key,true);if(previous?.isConnected)previous.focus()};
 },[onClose]);
 const remove=async()=>{
  if(busyRef.current)return;busyRef.current=true;setBusy(true);setError('');
  try{await onRemove();onClose()}catch(failure){setError(failure.message||'Could not remove this person. Please try again.');busyRef.current=false;setBusy(false)}
 };
 return createPortal(<div className="channel-delete-confirm-layer"><div className="channel-delete-confirm-shade" onMouseDown={event=>{if(event.target===event.currentTarget&&!busyRef.current)onClose()}}><section ref={panel} className="channel-delete-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby={id} aria-describedby={`${id}-description`} aria-busy={busy}>
  <header><h2 id={id}>Remove from group?</h2><button type="button" disabled={busy} aria-label="Close" onClick={onClose}><X/></button></header>
  <p id={`${id}-description`}>Remove <b>{member.displayName||member.username}</b> from {groupName?<b>{groupName}</b>:'this group'}? They won’t be able to see new messages or rejoin unless invited again.</p>
  {error&&<p role="alert">{error}</p>}
  <footer><button ref={cancel} type="button" disabled={busy} onClick={onClose}>Cancel</button><button type="button" className="danger" disabled={busy} onClick={remove}>{busy?'Removing…':'Remove from group'}</button></footer>
 </section></div></div>,document.body);
}
