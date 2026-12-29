import {localDate} from './local-date.js';
import React from 'react';
import {ArrowLeft,Ban,Flag,Inbox,Lock,Users} from 'lucide-react';
import './message-requests.css';

// One list for the sidebar row and the page, so their counts can never disagree.
let requests=[],revision=0;const listeners=new Set();
const subscribe=listener=>{listeners.add(listener);return()=>{listeners.delete(listener);if(!listeners.size){requests=[];revision++}}};
async function refreshRequests(focusedId){
 const mine=++revision,response=await fetch('/api/message-requests'+(focusedId?'?requestId='+encodeURIComponent(focusedId):''));
 if(!response.ok)throw Error('Could not load message requests.');
 const next=(await response.json()).requests||[];
 if(mine===revision){requests=next;listeners.forEach(listener=>listener())}
 return next;
}
const mutual=item=>item.mutualServers?`${item.mutualServers} mutual server${item.mutualServers===1?'':'s'}`:'No mutual servers';

const sameDay=(a,b)=>a.toDateString()===b.toDateString();
const clock=date=>date.toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'});
const dayName=(date,long)=>{const now=new Date(),before=new Date(now);before.setDate(now.getDate()-1);return sameDay(date,now)?'Today':sameDay(date,before)?'Yesterday':date.toLocaleDateString(undefined,long?{weekday:'long',day:'numeric',month:'long',year:'numeric'}:{day:'numeric',month:'short',...date.getFullYear()===now.getFullYear()?{}:{year:'numeric'}})};
const when=value=>{if(!value)return '';const date=localDate(value);return sameDay(date,new Date())?clock(date):dayName(date)};
const joined=item=>item.joinedAt?`Joined ${localDate(item.joinedAt).toLocaleDateString(undefined,{month:'long',year:'numeric'})}`:'';
const summary=item=>item.preview||(item.group?`Invited you to ${item.name||'a group'}`:'Sent an attachment');
// Beside the list on wide screens, over it on narrow ones.
const twoPanes=()=>matchMedia('(min-width:768px)').matches;
const Face=({person,className})=><span className={className} aria-hidden="true">{person.avatarUrl?<img src={person.avatarUrl} alt=""/>:person.displayName?.[0]?.toUpperCase()||'?'}</span>;

export function MessageRequests({onSelect,onRefresh,page=false,active=false,focusedRequestId=null}){
 const items=React.useSyncExternalStore(subscribe,()=>requests),[open,setOpen]=React.useState(page),[selected,setSelected]=React.useState(null),[messages,setMessages]=React.useState([]),[busy,setBusy]=React.useState(false),[error,setError]=React.useState(''),[loading,setLoading]=React.useState(false);
 const previewScrollRef=React.useRef(null),opened=React.useRef(false);
 React.useLayoutEffect(()=>{if(previewScrollRef.current)previewScrollRef.current.scrollTop=0},[selected?.id]);
 const load=React.useCallback(()=>refreshRequests(focusedRequestId),[focusedRequestId]);
 React.useEffect(()=>{
  let active=true;
  load().then(requests=>{if(active&&focusedRequestId)setSelected(requests.find(item=>item.id===focusedRequestId)||null)}).catch(()=>{if(active)setError('Could not load message requests.')});
  const refresh=()=>{if(document.visibilityState!=='hidden')load().catch(()=>{})},events=[[window,'mooted-inbox-refresh'],[window,'mooted-friends-updated'],[window,'mooted-block-updated'],[window,'mooted-live-update'],[window,'focus'],[document,'visibilitychange']];
  events.forEach(([target,name])=>target.addEventListener(name,refresh));
  return()=>{active=false;events.forEach(([target,name])=>target.removeEventListener(name,refresh))};
 },[load,focusedRequestId]);
 // Accepted, declined or withdrawn somewhere else: stop showing it.
 React.useEffect(()=>{if(selected&&!busy&&!items.some(item=>item.id===selected.id))setSelected(null)},[items]);
 // With room for both, the newest request is already open, and the next one opens after each answer.
 React.useEffect(()=>{if(page&&!selected&&!busy&&items.length&&twoPanes()&&!(focusedRequestId&&items.some(item=>item.id===focusedRequestId)&&!opened.current))setSelected(items[0]);if(selected)opened.current=true},[page,items,selected,busy,focusedRequestId]);
 React.useEffect(()=>{if(!open)return;const key=e=>{if(e.key==='Escape'){if(page)setSelected(null);else setOpen(false)}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[open,page]);
 React.useEffect(()=>{setMessages([]);setError('');if(!selected)return;const controller=new AbortController();setLoading(true);fetch(`/api/message-requests/${selected.id}`,{signal:controller.signal}).then(async r=>{if(!r.ok)throw new Error('This request is no longer available.');setMessages((await r.json()).messages||[])}).catch(e=>{if(e.name!=='AbortError')setError(e.message)}).finally(()=>{if(!controller.signal.aborted)setLoading(false)});return()=>controller.abort()},[selected]);
 const act=async(action,target)=>{
  const item=target||selected;if(busy||!item)return;setBusy(true);setError('');
  try{const r=await fetch(`/api/message-requests/${item.id}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action})});if(!r.ok)throw new Error((await r.json()).error||'Could not update request.');await load();await onRefresh?.();if(action==='accept'){setOpen(false);onSelect(item.id)}setSelected(null)}catch(e){setError(e.message)}finally{setBusy(false)}
 };
 const openProfile=member=>window.dispatchEvent(new CustomEvent('mooted-open-full-profile',{detail:{member}}));
 if(!page&&!items.length&&!active)return null;
 if(!page)return <button className={`message-requests-entry${active?' selected':''}`} aria-current={active?'page':undefined} onClick={()=>window.dispatchEvent(new Event('mooted-open-message-requests'))}><span className="sidebar-shortcut-icon" aria-hidden="true"><Inbox/></span><span>Message requests</span>{items.length>0&&<b>{items.length}</b>}</button>;
 const name=selected?.displayName;
 return <section className={`requests-page${selected?' has-selection':''}${!items.length&&!error?' is-empty':''}`} aria-labelledby="message-requests-title">
  <div className="mrq-list">
   <header><h2 id="message-requests-title">Message requests</h2>{items.length>0&&<b aria-label={`${items.length} waiting`}>{items.length}</b>}</header>
   {error&&!selected&&<p role="alert" className="mrq-error">{error}</p>}
   <div className="mrq-rows">{items.map(item=><button type="button" key={item.id} className={`mrq-row${selected?.id===item.id?' active':''}`} aria-current={selected?.id===item.id||undefined} onClick={()=>setSelected(item)}>
    <Face person={item} className="mrq-face"/>
    <span className="mrq-row-copy"><span><b>{item.displayName}</b><time>{when(item.createdAt)}</time></span><em>{summary(item)}</em><small>{mutual(item)}</small></span>
   </button>)}</div>
  </div>
  {selected?<article className="mrq-open" aria-label={`Request from ${name}`}>
   <button type="button" className="mrq-back" onClick={()=>setSelected(null)}><ArrowLeft/>All requests</button>
   <div className="mrq-scroll" ref={previewScrollRef}><div className="mrq-column">
    <div className="mrq-person"><Face person={selected} className="mrq-face"/>
     <h3>{name}</h3><p>{selected.username}</p>
     <ul><li>{mutual(selected)}</li>{joined(selected)&&<li>{joined(selected)}</li>}</ul>
     {selected.group&&<div className="mrq-group"><Users aria-hidden="true"/>Invited you to {selected.name?<b>{selected.name}</b>:'a group'}</div>}
     {messages.some(message=>message.userId===selected.senderId&&message.author)&&<button type="button" className="mrq-profile" onClick={()=>openProfile(messages.find(message=>message.userId===selected.senderId&&message.author).author)}>View profile</button>}
    </div>
    <div className="mrq-messages" aria-busy={loading}>{messages.map((message,index)=>{
     const previous=messages[index-1],date=localDate(message.createdAt),newDay=!previous||!sameDay(localDate(previous.createdAt),date),grouped=!newDay&&previous.userId===message.userId&&date-localDate(previous.createdAt)<5*60*1000,author=message.author||{id:message.userId,displayName:name,username:selected.username,avatarUrl:selected.avatarUrl};
     return <React.Fragment key={message.id}>{newDay&&<div className="mrq-day">{dayName(date,true)}</div>}
      <div className={`mrq-message${grouped?' grouped':''}`}>{!grouped&&<button type="button" className="mrq-message-face" aria-label={`View ${author.displayName}'s profile`} onClick={()=>openProfile(author)}><Face person={author} className="mrq-face"/></button>}
       <div>{!grouped&&<header><b>{author.displayName}</b><time>{clock(date)}</time></header>}
        {message.content&&<p>{message.content}</p>}
        {message.hasAttachment&&<div className="mrq-hidden">{message.attachmentPreview&&<img src={message.attachmentPreview} alt="" onError={event=>{event.currentTarget.style.display='none'}}/>}<span><Lock aria-hidden="true"/>Hidden until you accept</span></div>}
        {!message.content&&!message.hasAttachment&&<p>Message unavailable</p>}</div></div></React.Fragment>})}</div>
   </div></div>
   <div className="mrq-foot"><div className="mrq-column">
    {error&&<p role="alert" className="mrq-error">{error}</p>}
    <div className="mrq-ask"><b>{selected.group?'Join this group?':`Let ${name} message you?`}</b><p>They won’t know you’ve read this. Links and attachments stay hidden until you accept.</p></div>
    <div className="mrq-actions"><button type="button" className="mrq-quiet" disabled={busy} onClick={()=>act('block')}><Ban/>Block</button><button type="button" className="mrq-quiet" onClick={()=>window.dispatchEvent(new CustomEvent('mooted-report-target',{detail:{reportedUserId:selected.senderId,targetName:name,title:'Report message request'}}))}><Flag/>Report</button><button type="button" className="mrq-decline" disabled={busy} onClick={()=>act('ignore')}>Decline</button><button type="button" className="mrq-accept" disabled={busy} onClick={()=>act('accept')}>Accept</button></div>
   </div></div>
  </article>:!items.length&&!error&&<div className="mrq-empty"><Inbox aria-hidden="true"/><h3>You’re all caught up</h3><p>When someone who isn’t your friend messages you, it shows up here first.</p></div>}
 </section>;
}
