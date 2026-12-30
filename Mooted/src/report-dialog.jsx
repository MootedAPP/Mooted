// The report window: choose a category, then what fits best, add anything useful, then block the person if you like.
import React from 'react';
import {createPortal} from 'react-dom';
import {Ban,ChevronRight,CircleCheck,CircleHelp,EyeOff,Flag,HandHeart,MessageSquareWarning,ShieldAlert,UserRound,VenetianMask,X} from 'lucide-react';
import {REPORT_GROUPS,reportChoices} from './report-reasons.js';
import {formatDateTime} from './date-format.js';
import './report-dialog.css';

const icons={danger:HandHeart,abuse:MessageSquareWarning,content:EyeOff,fake:VenetianMask,more:CircleHelp};
const nouns={message:'message',profile:'profile',server:'server',event:'event',theme:'theme',post:'post'};

export async function sendReport(target,values){
 const response=await fetch('/api/reports',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...target,...values})}).catch(()=>null);
 if(!response)throw Error('Mooted could not be reached. Check your connection and try again.');
 if(!response.ok)throw Error((await response.json().catch(()=>({}))).error||'Could not send this report. Try again.');
}

// target is what the server needs to find it. person ({id,name}) can be blocked afterwards.
export function ReportDialog({kind='profile',target,person,name,content,avatar,date,privateChat=false,onClose}){
 const [group,setGroup]=React.useState(null),[choice,setChoice]=React.useState(null),[text,setText]=React.useState(''),[context,setContext]=React.useState(true);
 const [step,setStep]=React.useState('reason'),[busy,setBusy]=React.useState(false),[error,setError]=React.useState(''),[blocked,setBlocked]=React.useState(false);
 const box=React.useRef(null),close=React.useRef(onClose),id=React.useId();close.current=onClose;
 const reason=choice?.category,noun=nouns[kind],back={kind:'reason',dislike:'reason',more:'kind'}[step];
 React.useEffect(()=>{
  const before=document.activeElement;box.current?.focus();
  const keys=event=>{
   if(event.key==='Escape'&&!event.defaultPrevented){event.preventDefault();event.stopPropagation();close.current?.()}
   if(event.key!=='Tab'||!box.current)return;
   const all=[...box.current.querySelectorAll('button,input,textarea,a[href]')].filter(item=>!item.disabled);if(!all.length)return;
   if(!box.current.contains(document.activeElement)||document.activeElement===(event.shiftKey?all[0]:all.at(-1))){event.preventDefault();(event.shiftKey?all.at(-1):all[0]).focus()}
  };
  window.addEventListener('keydown',keys,true);return()=>{window.removeEventListener('keydown',keys,true);before?.focus?.()};
 },[]);
 React.useEffect(()=>{box.current?.scrollTo(0,0);if(step!=='reason')box.current?.focus()},[step]);
 const submit=async event=>{
  event.preventDefault();if(busy)return;setBusy(true);setError('');
  try{const revealed=target.revealed?.filter(item=>context||item.id===target.directMessageId);await sendReport({...target,revealed},{category:reason,detail:choice.detail,details:text.trim(),...(privateChat?{includeContext:context}:{})});setStep('sent')}catch(problem){setError(problem.message)}finally{setBusy(false)}
 };
 const block=async()=>{
  setBusy(true);setError('');
  try{const response=await fetch(`/api/users/${person.id}/block`,{method:'POST'});if(!response.ok)throw Error((await response.json().catch(()=>({}))).error||'Could not block them. Try again.');setBlocked(true);window.dispatchEvent(new CustomEvent('mooted-block-changed',{detail:person.id}))}catch(problem){setError(problem.message)}finally{setBusy(false)}
 };
 const blockCard=person&&<div className="report-block"><Ban aria-hidden="true"/><span><b>{blocked?`${person.name} is blocked`:`Block ${person.name}`}</b><small>{blocked?'They can’t message you or add you as a friend.':'Stop them messaging you. We don’t tell them.'}</small></span>{!blocked&&<button type="button" disabled={busy} onClick={block}>Block</button>}</div>;
 const title=step==='sent'?'Thanks for telling us':step==='dislike'?'Don’t want to see this?':step==='more'?choice.label:step==='kind'?group.label:`Report ${noun}`;
 return createPortal(<div className="report-shade" onMouseDown={event=>event.target===event.currentTarget&&!busy&&onClose()}>
  <section ref={box} tabIndex={-1} className="report-window" role="dialog" aria-modal="true" aria-labelledby={id}>
   <header>{back&&<button type="button" aria-label="Back" onClick={()=>{setStep(back);setError('')}}><ChevronRight className="report-back-icon"/></button>}<h2 id={id}>{title}</h2><button type="button" aria-label="Close" onClick={onClose}><X/></button></header>
   {step==='reason'&&<>
    {(name||content)&&<div className="report-subject">{avatar?<img src={avatar} alt=""/>:<span className="report-subject-icon">{kind==='server'?<Flag/>:<UserRound/>}</span>}<div><b>{name}</b>{date&&<time>{formatDateTime(date)}</time>}{content&&<p>{content}</p>}</div></div>}
    <p className="report-lead">What’s wrong with this {noun}? Only Mooted’s safety team sees your report.</p>
    <ul className="report-reasons">{REPORT_GROUPS.map(item=>{const Icon=icons[item.id];return <li key={item.id}><button type="button" data-level={item.urgent?'urgent':undefined} onClick={()=>{setGroup(item);setStep('kind')}}><Icon aria-hidden="true"/><span><b>{item.label}</b><small>{item.hint}</small></span><ChevronRight aria-hidden="true"/></button></li>})}</ul>
    {person&&<button type="button" className="report-dislike" onClick={()=>setStep('dislike')}>I just don’t want to see this</button>}
   </>}
   {step==='kind'&&<><p className="report-lead">Which fits best?</p>
    <ul className="report-reasons report-choices">{reportChoices(group.id,kind).map(item=><li key={item.key}><button type="button" onClick={()=>{setChoice(item);setStep('more')}}><span><b>{item.label}</b>{item.hint&&<small>{item.hint}</small>}</span><ChevronRight aria-hidden="true"/></button></li>)}</ul></>}
   {step==='dislike'&&<><p className="report-lead">If nothing here breaks the rules, blocking works straight away. You don’t need to send a report.</p>{blockCard}{error&&<p className="report-error" role="alert">{error}</p>}<footer><button type="button" onClick={onClose}>Done</button></footer></>}
   {step==='more'&&<form onSubmit={submit}>
    {reason==='danger'&&<p className="report-urgent"><HandHeart aria-hidden="true"/><span>If someone could be hurt right now, <b>call your local emergency number first</b>. We can’t send help ourselves.</span></p>}
    {reason==='child-safety'&&<p className="report-urgent"><ShieldAlert aria-hidden="true"/><span>Please don’t save or share the content yourself. <b>If a child is in danger now, call the police.</b></span></p>}
    <label className="report-text"><span>Anything else we should know? <small>Optional</small></span><textarea rows={4} maxLength={1000} value={text} placeholder={reason==='underage'?'For example, where they said their age':'What happened, and has it happened before?'} onChange={event=>setText(event.target.value)}/>{text.length>800&&<small>{text.length} of 1,000</small>}</label>
    {privateChat&&<label className="report-context"><input type="checkbox" checked={context} onChange={event=>setContext(event.target.checked)}/><span><b>Send the messages around it</b><small>Up to 5 before and 3 after, so we can see what was going on. Otherwise we only see this one.</small></span></label>}
    {kind==='message'&&!privateChat&&<p className="report-note">We’ll get a copy of this message and a few around it, even if it’s deleted later.</p>}
    {error&&<p className="report-error" role="alert">{error}</p>}
    <footer><button type="button" disabled={busy} onClick={onClose}>Cancel</button><button className="report-send" disabled={busy}>{busy?'Sending…':'Send report'}</button></footer>
   </form>}
   {step==='sent'&&<><div className="report-sent" role="status"><CircleCheck aria-hidden="true"/><p>Our safety team will look at it. We’ll message you from the Mooted account when we’ve decided.</p></div>
    {blockCard}{error&&<p className="report-error" role="alert">{error}</p>}
    <footer><button type="button" onClick={()=>{onClose();window.dispatchEvent(new CustomEvent('mooted-open-settings',{detail:'account'}));setTimeout(()=>document.getElementById('reports')?.scrollIntoView({block:'start'}),600)}}>See your reports</button><button type="button" className="report-send" onClick={onClose}>Done</button></footer></>}
  </section></div>,document.body);
}
