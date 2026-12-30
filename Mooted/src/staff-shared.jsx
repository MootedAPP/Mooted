import {MootedSelect} from './mooted-select.jsx';
import React from 'react';
import {createPortal} from 'react-dom';
import {CheckCircle,CircleAlert,X} from 'lucide-react';
import {localDate} from './local-date.js';
import {bugStatus} from './bugs-shared.js';

export async function api(url,method='GET',body){
 const response=await fetch(url,{method,headers:body?{'Content-Type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined}),data=response.status===204?{}:await response.json().catch(()=>({}));
 if(!response.ok){const error=Error(data.error||'That did not work. Please try again.');error.status=response.status;throw error}
 return data;
}
export const toast=(title,tone='success')=>window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title,tone}}));
export const StaffContext=React.createContext({open:()=>{},staff:null,Avatar:null,refresh:()=>{}});
export const useStaff=()=>React.useContext(StaffContext);
export function StaffAvatar({user,size=36}){const {Avatar}=useStaff();return <span className="staff-avatar" style={{'--size':size+'px'}} aria-hidden="true"><Avatar user={user}/></span>}

export function timeAgo(value){
 const seconds=Math.max(0,(Date.now()-localDate(value).getTime())/1000);
 for(const [length,unit] of [[86400,'day'],[3600,'hour'],[60,'minute']])if(seconds>=length){const count=Math.floor(seconds/length);if(unit==='day'&&count>30)return localDate(value).toLocaleDateString();return `${count} ${unit}${count===1?'':'s'} ago`}
 return 'just now';
}
export const Time=({value})=><time dateTime={localDate(value).toISOString()} title={localDate(value).toLocaleString()}>{timeAgo(value)}</time>;
export const plural=(count,word)=>`${Number(count).toLocaleString('en-GB')} ${word}${Number(count)===1?'':'s'}`;

export const standings={active:'Good standing',restricted:'Restricted',suspended:'Suspended',banned:'Banned'};
export const moderationNames={restrictMessaging:'Stop messaging',restrictCommunities:'Stop creating servers',suspend:'Suspend',ban:'Ban',clear:'Restore account',unrestrict:'Remove all restrictions',unrestrictMessaging:'Allow messaging',unrestrictCommunities:'Allow creating servers'};
const pastActions={restrictMessaging:'stopped messaging for',restrictCommunities:'stopped server creation for',suspend:'suspended',ban:'banned',clear:'restored',unrestrict:'removed all restrictions from',unrestrictMessaging:'allowed messaging for',unrestrictCommunities:'allowed server creation for'};
const plusActions={month:'added a month of Plus to',year:'added a year of Plus to',cancel:'cancelled Plus at expiry for',resume:'undid the Plus cancellation for',remove:'removed Plus from'};
// Turns a log entry into a sentence. The person who did it is shown separately.
export function describeAction({method,route,details={},targetName}){
 const who=targetName||(details.target?`#${details.target}`:''),is=(verb,path)=>method===verb&&route==='/api/staff/'+path;
 if(is('POST','users/:id/moderation'))return `${pastActions[details.action]||'changed the standing of'} ${who}`;
 if(is('POST','users/:id/plus'))return `${plusActions[details.action]||'changed Plus for'} ${who}`;
 if(is('PATCH','users/:id/subscription'))return `${details.active?'gave Plus to':'removed Plus from'} ${who}`;
 if(is('POST','users/:id/gifts'))return `added ${plural(details.quantity||1,'gift')} for ${who}`;
 if(is('PUT','users/:id/stonks')&&!('level' in details))return typeof details.stonks==='number'?`set ${who} to ${details.stonks.toLocaleString('en-GB')} ${details.stonks===1?'stonk':'stonks'}`:`reset ${who} to the stonks they earned`;
 if(is('PUT','users/:id/stonks'))return details.level?`gave ${who} the size ${details.level} Stonks badge`:`removed the Stonks badge staff gave ${who}`;
 if(is('PATCH','users/:id/badges'))return `changed the badges of ${who}`;
 if(is('PATCH','users/:id/profile'))return `edited the profile of ${who}`;
 if(is('POST','users/:id/password'))return `reset the password of ${who}`;
 if(is('DELETE','users/:id/sessions'))return `signed out ${who} everywhere`;
 if(is('POST','users/:id/notes'))return `added a note about ${who}`;
 if(is('DELETE','notes/:id'))return 'deleted an account note';
 if(is('DELETE','users/:id/account'))return 'deleted an account';
 if(is('PUT','users/:id/watch'))return details.watching?`started watching ${who}`:`stopped watching ${who}`;
 if(is('PATCH','communities/:id')&&typeof details.invitesPaused==='boolean')return `${details.invitesPaused?'paused':'allowed'} invites for ${who}`;
 if(is('PATCH','communities/:id'))return `changed access for ${who}`;
 if(is('POST','reports/status'))return `${({resolved:'resolved',dismissed:'dismissed',open:'reopened'})[details.status]||'updated'} ${plural(details.ids?.length||1,'report')}`;
 if(is('PATCH','reports/:id'))return `marked report #${details.target} as ${details.status}`;
 if(is('POST','reports/:id/remove-message'))return `deleted the message in report #${details.target}`;
 if(is('PATCH','reports/:id/work'))return details.assigned===true?`took report #${details.target}`:details.assigned===false?`handed back report #${details.target}`:`added a note to report #${details.target}`;
 if(is('PATCH','discovery-applications/:id'))return `${details.status==='approved'?'approved':'denied'} a Discovery application`;
 if(is('PATCH','bot-verifications/:id'))return `${details.status||'reviewed'} a bot verification`;
 if(is('POST','bot-verifications/grant'))return 'verified a bot directly';
 if(is('PATCH','moderator-applications'))return `${details.closed===false?'opened':'closed'} moderator applications`;
 if(is('POST','moderator-applications/:id/decision'))return `${details.status==='accepted'?'accepted':'declined'} moderator application #${details.target}`;
 if(is('POST','moderator-applications/:id/messages'))return `${details.internal?'added a note to':'asked a question about'} moderator application #${details.target}`;
 if(is('POST','community-updates'))return 'sent an announcement';
 if(is('POST','gifts'))return 'created a Plus gift';
 if(is('POST','support/tickets/:id/messages'))return `answered support request #${details.target}`;
 if(is('PATCH','support/tickets/:id'))return details.status?`marked support request #${details.target} as ${details.status}`:`updated support request #${details.target}`;
 if(route.startsWith('/api/staff/support/macros'))return `${({POST:'added',PATCH:'edited',DELETE:'deleted'})[method]||'changed'} a saved reply`;
 if(is('PATCH','bugs/:id'))return details.status?`marked bug #${details.target} as “${bugStatus(details.status)?.label||details.status}”`:`updated bug #${details.target}`;
 if(is('POST','bugs/flags/:id/resolve'))return 'handled a flag on the bug board';
 if(route.startsWith('/api/staff/desktop-releases'))return 'worked on a desktop app release';
 if(route.startsWith('/api/staff/status'))return 'updated the service status';
 if(is('POST','backup'))return 'made a full backup of Mooted’s data';
 return `${method} ${route}`;
}

export function StaffToast(){
 const [message,setMessage]=React.useState(null);
 React.useEffect(()=>{let timer;const show=event=>{clearTimeout(timer);setMessage(event.detail||{});timer=setTimeout(()=>setMessage(null),5000)};window.addEventListener('mooted-toast',show);return()=>{clearTimeout(timer);window.removeEventListener('mooted-toast',show)}},[]);
 if(!message)return null;const warning=message.tone==='warning';
 return createPortal(<div className={`staff-theme staff-toast${warning?' warning':''}`} role={warning?'alert':'status'}>{warning?<CircleAlert/>:<CheckCircle/>}<span><b>{message.title||'Done'}</b>{message.message&&<small>{message.message}</small>}</span><button type="button" aria-label="Dismiss" onClick={()=>setMessage(null)}><X/></button></div>,document.body);
}

// A dialog that keeps the keyboard inside it and gives focus back when it closes.
export function StaffDialog({title,onClose,busy=false,className='',role='dialog',children}){
 const box=React.useRef(null),id=React.useId();
 React.useEffect(()=>{const before=document.activeElement;if(!box.current.contains(document.activeElement))(box.current.querySelector('[data-autofocus]')||box.current.querySelector('input,textarea,select,button'))?.focus();return()=>before?.focus?.()},[]);
 const keys=event=>{
  if(event.key==='Escape'&&!busy){event.preventDefault();event.stopPropagation();onClose()}
  if(event.key!=='Tab')return;
  const all=[...box.current.querySelectorAll('button,input,textarea,select,a[href]')].filter(item=>!item.disabled);if(!all.length)return;
  if(document.activeElement===(event.shiftKey?all[0]:all.at(-1))){event.preventDefault();(event.shiftKey?all.at(-1):all[0]).focus()}
 };
 return createPortal(<div className="staff-theme staff-shade" onMouseDown={event=>event.target===event.currentTarget&&!busy&&onClose()} onKeyDown={keys}><section ref={box} className={`staff-dialog ${className}`} role={role} aria-modal="true" aria-labelledby={title?id:undefined} aria-label={title?undefined:'Search'}>{title&&<h2 id={id}>{title}</h2>}{children}</section></div>,document.body);
}

const reasons=['Spam or unwanted messages','Harassment or bullying','Hate speech','Unsafe or illegal content','Impersonation','Scam or phishing','Trying to get around a ban'];
// Ask before anything that changes an account. Choose fields per action: reason, length, or typing the username.
export function StaffConfirm({action,onClose,onDone}){
 const [reason,setReason]=React.useState(action.reason||''),[hours,setHours]=React.useState(24),[length,setLength]=React.useState(action.length==='suspend'?'24':''),[typed,setTyped]=React.useState(''),[busy,setBusy]=React.useState(false),[error,setError]=React.useState('');
 const lengths=[...(action.length==='suspend'?[]:[['','Until staff remove it']]),['1','1 hour'],['24','1 day'],['72','3 days'],['168','7 days'],['720','30 days'],['custom','Choose hours']],chosen=length==='custom'?Number(hours):Number(length)||null;
 const submit=async event=>{
  event.preventDefault();if(busy)return;setBusy(true);setError('');
  try{const result=await api(action.url,action.method,typeof action.body==='function'?action.body({reason:reason.trim(),hours:chosen}):action.body);toast(action.done||'Done');await onDone?.(result);onClose()}catch(failure){setError(failure.message);setBusy(false)}
 };
 return <StaffDialog title={action.title} onClose={onClose} busy={busy} role="alertdialog"><form onSubmit={submit}>
  <p className={action.danger?'staff-warning':undefined}>{action.text}</p>
  {action.length&&<label>How long<MootedSelect value={length} onChange={event=>setLength(event.target.value)}>{lengths.map(([value,label])=><option key={value} value={value}>{label}</option>)}</MootedSelect></label>}
  {length==='custom'&&<label>Hours<input type="number" min="1" max="8760" required value={hours} onChange={event=>setHours(event.target.value)}/></label>}
  {action.askReason&&<><label>Reason {action.askReason==='optional'&&<small>optional</small>}<textarea rows={3} maxLength={500} required={action.askReason!=='optional'} value={reason} placeholder="Explain why" onChange={event=>setReason(event.target.value)}/></label>
   <div className="staff-chips" aria-label="Common reasons">{reasons.map(text=><button type="button" key={text} aria-pressed={reason===text} onClick={()=>setReason(text)}>{text}</button>)}</div></>}
  {action.typeName&&<label>Type <b>{action.typeName}</b> to confirm<input autoComplete="off" value={typed} onChange={event=>setTyped(event.target.value)}/></label>}
  {error&&<p className="staff-error" role="alert">{error}</p>}
  <footer><button type="button" disabled={busy} onClick={onClose}>Cancel</button><button className={action.danger?'danger':'primary'} disabled={busy||Boolean(action.typeName)&&typed!==action.typeName||Boolean(action.askReason)&&action.askReason!=='optional'&&!reason.trim()}>{busy?'Working…':action.button||'Confirm'}</button></footer>
 </form></StaffDialog>;
}

export const Empty=({title,children})=><div className="staff-empty"><b>{title}</b>{children&&<p>{children}</p>}</div>;
export const Standing=({value})=><span className={`staff-pill standing-${value}`}>{standings[value]||value}</span>;
export function Filters({label,value,options,onChange}){return <div className="staff-filters" role="group" aria-label={label}>{options.map(([id,text,count])=><button type="button" key={id} aria-pressed={value===id} onClick={()=>onChange(id)}>{text}{count!==undefined&&<small>{count.toLocaleString('en-GB')}</small>}</button>)}</div>}
