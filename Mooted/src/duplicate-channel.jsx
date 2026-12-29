import React from 'react';
import {createPortal} from 'react-dom';
import {Copy,X} from 'lucide-react';
import './duplicate-channel.css';

export function DuplicateChannelModal({channel,onClose,onDone}){
  const [name,setName]=React.useState(`${channel.name.slice(0,95)}-copy`),[busy,setBusy]=React.useState(false),[error,setError]=React.useState('');
  React.useEffect(()=>{const key=event=>{if(event.key==='Escape'&&!busy)onClose()};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[busy,onClose]);
  const submit=async event=>{
    event.preventDefault();if(busy)return;setBusy(true);setError('');
    try{
      const response=await fetch(`/api/channels/${channel.id}/duplicate`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:name.trim()})});
      const data=await response.json();if(!response.ok)throw new Error(data.error||'Could not duplicate channel.');
      await onDone(data);
    }catch(error){setError(error.message);setBusy(false)}
  };
  return createPortal(<div className="duplicate-channel-shade" onMouseDown={event=>{if(event.target===event.currentTarget&&!busy)onClose()}}><form className="duplicate-channel-dialog" role="dialog" aria-modal="true" aria-labelledby="duplicate-channel-title" onSubmit={submit}>
    <header><Copy size={22}/><h2 id="duplicate-channel-title">Duplicate channel</h2><button type="button" aria-label="Close" disabled={busy} onClick={onClose}><X size={20}/></button></header>
    <p>Copy <strong>{channel.name}</strong> with its settings and permissions. Messages and integrations aren’t copied.</p>
    <label>Channel name<input autoFocus maxLength={100} value={name} onChange={event=>setName(event.target.value)} disabled={busy}/></label>
    {error&&<p role="alert" className="duplicate-channel-error">{error}</p>}
    <footer><button type="button" disabled={busy} onClick={onClose}>Cancel</button><button className="duplicate-channel-submit" disabled={busy||!name.trim()}>{busy?'Duplicating…':'Duplicate channel'}</button></footer>
  </form></div>,document.body);
}
