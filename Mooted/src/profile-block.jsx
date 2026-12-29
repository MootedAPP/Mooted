import React from 'react';
import {createPortal} from 'react-dom';
import {CircleMinus} from 'lucide-react';
import './profile-block.css';

export function ProfileConfirmation({title,description,confirmLabel,busyLabel="Updating…",busy,error,onCancel,onConfirm}){
 const dialog=React.useRef(null),titleId=React.useId();
 React.useEffect(()=>{const previous=document.activeElement;dialog.current?.querySelector('button')?.focus();const key=e=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(!busy)onCancel()}if(e.key==='Tab'){const buttons=[...dialog.current.querySelectorAll('button:not(:disabled)')];if(!buttons.length){e.preventDefault();return}const first=buttons[0],last=buttons.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}};document.addEventListener('keydown',key,true);return()=>{document.removeEventListener('keydown',key,true);previous?.focus?.()}},[busy]);
 return createPortal(<div className="profile-block-shade" onMouseDown={e=>{e.stopPropagation();if(e.target===e.currentTarget&&!busy)onCancel()}} onClick={e=>e.stopPropagation()}><section className="profile-block-dialog" role="alertdialog" aria-modal="true" aria-labelledby={titleId} ref={dialog}><h2 id={titleId}>{title}</h2><p>{description}</p>{error&&<p className="profile-block-error" role="alert">{error}</p>}<div><button type="button" disabled={busy} onClick={onCancel}>Cancel</button><button type="button" disabled={busy} onClick={onConfirm}>{busy?busyLabel:confirmLabel}</button></div></section></div>,document.body);
}

export function ProfileBlock({member,hideIcon=false,onChanged}){
 const [state,setState]=React.useState(null),[busy,setBusy]=React.useState(false),[error,setError]=React.useState(''),[confirming,setConfirming]=React.useState(false);
 React.useEffect(()=>{let active=true;setState(null);const load=()=>fetch(`/api/users/${member.id}/block`).then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>{if(active)setState(data)}).catch(()=>{});load();window.addEventListener('mooted-block-updated',load);return()=>{active=false;window.removeEventListener('mooted-block-updated',load)}},[member.id]);
 if(member.self||state?.self||member.botVerified===2)return null;
 const toggle=async()=>{
  if(!state||busy)return;

  setBusy(true);setError('');
  try{const response=await fetch(`/api/users/${member.id}/block`,{method:state.blocked?'DELETE':'POST'});if(!response.ok){const data=await response.json().catch(()=>({}));throw Error(data.error||'Could not update blocking.')}setState({...state,blocked:!state.blocked});setConfirming(false);window.dispatchEvent(new Event('mooted-block-updated'));window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:state.blocked?'User unblocked':'User blocked',tone:'success'}}));onChanged?.()}catch(e){setError(e.message)}finally{setBusy(false)}
 };
 return <><button className="full-profile-report-menu profile-block-button" type="button" disabled={!state||busy} onClick={()=>{setError('');state?.blocked?toggle():setConfirming(true)}}>{!hideIcon&&<CircleMinus/>}{busy?'Updating…':state?.blocked?'Unblock':'Block'}</button>{error&&!confirming&&<small role="alert">{error}</small>}{confirming&&<ProfileConfirmation title={`Block ${member.displayName||member.username}?`} description="This removes your friendship and stops direct messages and friend requests. You can unblock them later." confirmLabel="Block" busyLabel="Blocking…" busy={busy} error={error} onCancel={()=>setConfirming(false)} onConfirm={toggle}/>}</>;
}




