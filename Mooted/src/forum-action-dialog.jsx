import React from 'react';
import {createPortal} from 'react-dom';
import {X} from 'lucide-react';
export function ForumActionDialog({action,onClose,onSave}){
 const [text,setText]=React.useState(action.content||''),[busy,setBusy]=React.useState(false),[error,setError]=React.useState('');
 React.useEffect(()=>{const close=e=>{if(e.key==='Escape'&&!busy)onClose()};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close)},[busy,onClose]);
 return createPortal(<div className="forum-modal-shade" onMouseDown={e=>{if(e.target===e.currentTarget&&!busy)onClose()}}><form className="forum-edit" role="dialog" aria-modal="true" aria-labelledby="forum-action-title" onSubmit={async e=>{e.preventDefault();if(busy)return;setBusy(true);setError('');try{await onSave(text);onClose()}catch(e){setError(e.message)}finally{setBusy(false)}}}><header><h2 id="forum-action-title">{action.title}</h2><button type="button" disabled={busy} onClick={onClose}><X/></button></header>{action.edit?<textarea autoFocus required maxLength="4000" value={text} onChange={e=>setText(e.target.value)}/>:<p>{action.description}</p>}{error&&<p className="forum-error" role="alert">{error}</p>}<footer><button type="button" disabled={busy} onClick={onClose}>Cancel</button><button disabled={busy}>{busy?'Saving…':action.button||'Save'}</button></footer></form></div>,document.body);
}
