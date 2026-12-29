import React from 'react';
import {createPortal} from 'react-dom';
import {Clock3,X} from 'lucide-react';
import './timeout-member.css';

const DURATIONS=[[1,'60 secs'],[5,'5 mins'],[10,'10 mins'],[60,'1 hour'],[1440,'1 day'],[10080,'1 week']];
const when=until=>new Date(until).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const toast=(title,message)=>window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title,message,tone:'success'}}));
export const isTimedOut=member=>Boolean(member?.timeoutUntil&&Date.parse(member.timeoutUntil)>Date.now());

// 0 minutes takes the timeout away. The server checks the permission and role order again.
export async function sendTimeout({communityId,userId,displayName},minutes,reason=''){
  const response=await fetch(`/api/communities/${communityId}/members/${userId}/mod-action`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'timeout',minutes,reason})});
  if(!response.ok)throw Error((await response.json().catch(()=>({}))).error||'Could not update the timeout.');
  toast(minutes?'Member timed out':'Timeout removed',displayName);
}

export function TimeoutMember({target,onClose}){
  const [data,setData]=React.useState(null),[error,setError]=React.useState(''),[minutes,setMinutes]=React.useState(1),[reason,setReason]=React.useState(''),[busy,setBusy]=React.useState(false);
  const dialog=React.useRef(null),base=`/api/communities/${target.communityId}/members/${target.userId}`;
  React.useEffect(()=>{
    const previous=document.activeElement;dialog.current?.focus();
    const key=event=>{
      if(event.key==='Escape'){event.stopPropagation();onClose();return}
      if(event.key!=='Tab'||!dialog.current)return;
      const stops=[...dialog.current.querySelectorAll('button:not(:disabled),input:checked:not(:disabled),textarea:not(:disabled)')],first=stops[0],last=stops.at(-1);
      if(event.shiftKey&&[first,dialog.current].includes(document.activeElement)){event.preventDefault();last?.focus()}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}
    };
    document.addEventListener('keydown',key,true);return()=>{document.removeEventListener('keydown',key,true);if(previous?.isConnected)previous.focus?.()};
  },[onClose]);
  React.useEffect(()=>{const controller=new AbortController();fetch(base+'/mod-view',{signal:controller.signal}).then(async response=>{const data=await response.json();if(!response.ok)throw Error(data.error||'Could not load this member.');if(!data.actions.timeout)throw Error('You can’t time out this member. You need the Timeout members permission and a higher role than them. Owners and administrators can’t be timed out.');setData(data)}).catch(error=>{if(error.name!=='AbortError')setError(error.message)});return()=>controller.abort()},[base]);
  const name=data?.member.displayName||target.displayName||'member',active=isTimedOut(data?.member);
  const send=async length=>{if(!data||busy)return;setBusy(true);setError('');try{await sendTimeout({...target,displayName:name},length,reason);onClose()}catch(error){setError(error.message);setBusy(false)}};
  return createPortal(<div className="timeout-member-shade" onMouseDown={event=>event.target===event.currentTarget&&!busy&&onClose()}><form ref={dialog} tabIndex={-1} className="timeout-member-dialog" role="dialog" aria-modal="true" aria-labelledby="timeout-member-title" onSubmit={event=>{event.preventDefault();send(minutes)}}>
    <header><h2 id="timeout-member-title">Timeout {name}</h2><button type="button" aria-label="Close" disabled={busy} onClick={onClose}><X/></button></header>
    <p>Members who are timed out can’t send messages or react in text channels for a while. They also can’t join voice or stage channels.</p>
    {active&&<div className="timeout-member-active"><Clock3/><span>Timed out until <b>{when(data.member.timeoutUntil)}</b></span><button type="button" disabled={busy} onClick={()=>send(0)}>Remove timeout</button></div>}
    <fieldset disabled={busy}><legend>Duration</legend><div className="timeout-member-durations">{DURATIONS.map(([value,label])=><label key={value}><input type="radio" name="timeout-duration" checked={minutes===value} onChange={()=>setMinutes(value)}/><span>{label}</span></label>)}</div></fieldset>
    <label className="timeout-member-reason">Reason<textarea value={reason} maxLength={300} disabled={busy} onChange={event=>setReason(event.target.value)} placeholder="Enter a reason. This will only be visible in the Audit Log and will not be shown to the member."/></label>
    {error&&<p className="timeout-member-error" role="alert">{error}</p>}
    <footer><button type="button" onClick={onClose} disabled={busy}>Cancel</button><button type="submit" className="timeout-member-confirm" disabled={busy||!data}>{busy?'Saving…':'Time-out'}</button></footer>
  </form></div>,document.body);
}

// Draws again by itself when the timeout ends (or every second, for a countdown).
function useTimeoutClock(until,every=0){
  const [,tick]=React.useState(0),end=until?Date.parse(until):0;
  React.useEffect(()=>{
    if(!(end>Date.now()))return;let timer;
    const next=()=>{const left=end-Date.now();timer=setTimeout(()=>{tick(value=>value+1);if(end>Date.now())next()},Math.max(20,Math.min(every||left+50,left+50,6*3600000)))};
    next();return()=>clearTimeout(timer);
  },[end,every]);
  return Math.max(0,end-Date.now());
}

// Beside a name in the member list. The server only sends other people's timeouts to moderators.
export function TimeoutIcon({member}){
  if(!useTimeoutClock(member?.timeoutUntil))return null;
  const text=`Timed out until ${when(member.timeoutUntil)}`;
  return <span className="timeout-member-icon" role="img" aria-label={text} title={text}><Clock3/></span>;
}

const countdown=ms=>{const total=Math.ceil(ms/1000),days=Math.floor(total/86400),hours=Math.floor(total%86400/3600),minutes=Math.floor(total%3600/60),seconds=total%60;return days?`${days}d ${hours}h`:hours?`${hours}h ${minutes}m`:minutes?`${minutes}m ${seconds}s`:`${seconds}s`};

// Takes the place of the chat bar for the person who is timed out.
export function TimeoutNotice({until,onEnd}){
  const left=useTimeoutClock(until,1000),latest=React.useRef(onEnd);latest.current=onEnd;
  const over=!left;
  React.useEffect(()=>{if(over)latest.current?.()},[over]);
  return <div className="timeout-member-notice" role="status"><Clock3/><span><b>You’re timed out in this server</b><small>{over?'Your timeout is over.':<>You can chat again in <time aria-live="off">{countdown(left)}</time>.</>}</small></span></div>;
}
