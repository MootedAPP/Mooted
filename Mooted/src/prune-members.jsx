// The Prune window on a server's members page: choose how long, see how many would go, then remove them.
import React from 'react';
import {createPortal} from 'react-dom';
import {Check,X} from 'lucide-react';
import {PRUNE_DAYS} from './prune-api.js';
import './prune-members.css';

const people=count=>`${count.toLocaleString('en-GB')} ${count===1?'member':'members'}`;

export function PruneMembers({community,roles,onClose,onDone}){
 const [days,setDays]=React.useState(30),[chosen,setChosen]=React.useState([]),[count,setCount]=React.useState(null),[busy,setBusy]=React.useState(false),[error,setError]=React.useState('');
 const box=React.useRef(null),close=React.useRef(onClose),id=React.useId();close.current=()=>{if(!busy)onClose()};
 React.useEffect(()=>{
  const before=document.activeElement;box.current?.focus();
  const keys=event=>{
   if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close.current()}
   if(event.key!=='Tab'||!box.current)return;
   const all=[...box.current.querySelectorAll('button,input')].filter(item=>!item.disabled);if(!all.length)return;
   if(!box.current.contains(document.activeElement)||document.activeElement===(event.shiftKey?all[0]:all.at(-1))){event.preventDefault();(event.shiftKey?all.at(-1):all[0]).focus()}
  };
  window.addEventListener('keydown',keys,true);return()=>{window.removeEventListener('keydown',keys,true);before?.focus?.()};
 },[]);
 const url=`/api/communities/${community.id}/prune`,[again,setAgain]=React.useState(0);
 React.useEffect(()=>{
  const controller=new AbortController();setCount(null);
  fetch(`${url}?${new URLSearchParams({days,roles:chosen.join(',')})}`,{signal:controller.signal}).then(async response=>{const data=await response.json().catch(()=>({}));if(!response.ok)throw Error(data.error||'Could not count the members. Try again.');setCount(data.count)}).catch(problem=>{if(problem.name!=='AbortError')setError(problem.message)});
  return()=>controller.abort();
 },[url,days,chosen,again]);
 const pick=change=>{setError('');change()};
 const submit=async event=>{
  event.preventDefault();if(busy||!count)return;setBusy(true);setError('');
  try{
   const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({days,roles:chosen,expected:count})}),data=await response.json().catch(()=>({}));
   if(!response.ok){if(response.status===409)setAgain(value=>value+1);throw Error(data.error||'Could not prune members. Try again.')}
   window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:`${people(data.removed)} removed`,tone:'success'}}));onDone();
  }catch(problem){setError(problem instanceof TypeError?'Mooted could not be reached. Try again.':problem.message);setBusy(false)}
 };
 return createPortal(<div className="prune-shade" onMouseDown={event=>event.target===event.currentTarget&&close.current()}>
  <form ref={box} tabIndex={-1} className="prune-window" role="dialog" aria-modal="true" aria-labelledby={id} onSubmit={submit}>
   <header><h2 id={id}>Prune members</h2><button type="button" aria-label="Close" onClick={()=>close.current()}><X aria-hidden="true"/></button></header>
   <p>Remove people who haven’t used Mooted for a while. They can come back with a new invite.</p>
   <fieldset><legend>Away for at least</legend><div className="prune-days">{PRUNE_DAYS.map(value=><label key={value}><input type="radio" name="prune-days" checked={days===value} disabled={busy} onChange={()=>pick(()=>setDays(value))}/><span>{value} days</span></label>)}</div></fieldset>
   {roles.length>0&&<fieldset><legend>Also include people with these roles</legend><p>Anyone with a role you don’t choose is kept.</p><div className="prune-roles">{roles.map(role=>{const on=chosen.includes(role.id);return <button type="button" key={role.id} aria-pressed={on} disabled={busy} onClick={()=>pick(()=>setChosen(on?chosen.filter(id=>id!==role.id):[...chosen,role.id]))}><i style={{background:role.color&&role.color!=='#ffffff'?role.color:'#b9b5c0'}}/>{role.name}{on&&<Check aria-hidden="true"/>}</button>})}</div></fieldset>}
   <p className="prune-count" role="status">{count===null?error?'':'Counting…':count?<><b>{people(count)}</b> would be removed.</>:'Nobody matches, so nobody would be removed.'}</p>
   {error&&<p className="prune-error" role="alert">{error}</p>}
   <footer><button type="button" disabled={busy} onClick={()=>close.current()}>Cancel</button><button className="danger" disabled={busy||!count}>{busy?'Removing…':count?`Remove ${people(count)}`:'Prune'}</button></footer>
  </form></div>,document.body);
}
