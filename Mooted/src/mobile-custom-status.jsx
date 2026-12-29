import React from 'react';
import {Smile,X} from 'lucide-react';
import {StatusText} from './status-text.jsx';

// Mobile "Set your status" sheet (task 29): a "Set custom status" row that opens a text field.
// Uses the same API as the desktop status editor (PATCH /api/me {customStatus}); the server allows 80 characters.
const MAX_LENGTH=80;
export function MobileCustomStatus({user,onUser,onDone}){
 const [editing,setEditing]=React.useState(false),[draft,setDraft]=React.useState(''),[busy,setBusy]=React.useState(false),[error,setError]=React.useState('');
 const current=user.customStatus||'';
 const save=async value=>{if(busy)return;setBusy(true);setError('');try{const response=await fetch('/api/me',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({customStatus:value.trim()})});const data=await response.json().catch(()=>({}));if(!response.ok)throw Error(data.error||'Could not update status.');onUser(data.user);setEditing(false);onDone?.()}catch(failure){setError(failure.message||'Could not update status.')}finally{setBusy(false)}};
 if(!editing)return <div className="mobile-custom-status-row"><button type="button" className="mobile-custom-status-open" onClick={()=>{setDraft(current);setError('');setEditing(true)}}><Smile aria-hidden="true"/>{current?<span className="mobile-custom-status-current"><StatusText text={current}/></span>:<span>Set custom status</span>}</button>{current&&<button type="button" className="mobile-custom-status-clear" aria-label="Clear custom status" disabled={busy} onClick={()=>save('')}><X/></button>}{error&&<p role="alert">{error}</p>}</div>;
 return <form className="mobile-custom-status-form" onSubmit={event=>{event.preventDefault();save(draft)}}>
  <div className="mobile-custom-status-heading"><label htmlFor="mobile-custom-status-input">Custom status</label><span>{draft.length}/{MAX_LENGTH}</span></div>
  <input id="mobile-custom-status-input" autoFocus autoComplete="off" maxLength={MAX_LENGTH} value={draft} onChange={event=>setDraft(event.target.value)} placeholder="What’s happening?" enterKeyHint="done"/>
  {error&&<p role="alert">{error}</p>}
  <div className="mobile-custom-status-actions">
   <button type="button" onClick={()=>{setEditing(false);setError('')}} disabled={busy}>Cancel</button>
   {current&&<button type="button" className="mobile-custom-status-remove" onClick={()=>save('')} disabled={busy}>Clear status</button>}
   <button type="submit" className="mobile-custom-status-save" disabled={busy||draft.trim()===current}>Save</button>
  </div>
 </form>;
}
