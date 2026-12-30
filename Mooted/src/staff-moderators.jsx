// Staff dashboard: people who applied for the Verified Moderator badge (/moderators).
import React from 'react';
import {ArrowLeft,ChevronRight,Lock,LockOpen,StickyNote} from 'lucide-react';
import {Ago,Avatar,CaseDialog,Field,Pager,RichText,api,usePolling} from './case-ui.jsx';
import {CaseChat} from './moderators-page.jsx';
import {ACTIONS,EXPERIENCE,HOURS,RULES} from './moderator-shared.js';
import {Empty,Filters,Standing,plural,toast,useStaff} from './staff-shared.jsx';
import './staff-cases.css';

const base='/api/staff/moderator-applications',names={pending:'Waiting',question:'Waiting for them',accepted:'Accepted',declined:'Declined'},tones={pending:'go',question:'wait',accepted:'good',declined:'bad'};
const label=(choices,id)=>choices.find(([key])=>key===id)?.[1]||'Not given';

export function StaffModerators({initialId}){
 const {track}=useStaff(),[id,setId]=React.useState(initialId),[place,setPlace]=React.useState({status:'pending',page:1}),open=next=>{setId(next);track(next);window.scrollTo(0,0)};
 return <div className="case-staff">{id?<Application key={id} id={id} onBack={()=>open(null)}/>:<List place={place} setPlace={setPlace} onOpen={open}/>}</div>;
}

function List({place,setPlace,onOpen}){
 const [data,setData]=React.useState(null),[error,setError]=React.useState(''),query=`?status=${place.status}&page=${place.page}`,latest=React.useRef(query);latest.current=query;
 const [asking,setAsking]=React.useState(false),[busy,setBusy]=React.useState(false),{refresh}=useStaff();
 const load=React.useCallback(()=>api(base+query).then(result=>{if(latest.current===query){setData(result);setError('')}}).catch(problem=>setError(problem.message)),[query]);
 React.useEffect(()=>{setData(current=>current&&{...current,applications:null});void load()},[load]);usePolling(load,30000);
 const setClosed=async closed=>{setBusy(true);setError('');try{await api(base,'PATCH',{closed});setData(current=>current&&{...current,closed});toast(closed?'Applications are closed':'Applications are open');void refresh()}catch(problem){setError(problem.message)}finally{setBusy(false);setAsking(false)}};
 return <>{data&&<div className="sm-door"><span><b>{data.closed?'Applications are closed':'Applications are open'}</b><small>{data.closed?'Nobody can apply. You can still review the ones you have.':'Anyone in good standing can apply.'}</small></span>
   <button type="button" className="case-button" disabled={busy} onClick={()=>data.closed?setClosed(false):setAsking(true)}>{data.closed?<LockOpen aria-hidden="true"/>:<Lock aria-hidden="true"/>}{data.closed?'Open applications':'Close applications'}</button></div>}
  {asking&&<CaseDialog title="Close applications?" onClose={()=>setAsking(false)}><p>Nobody can send a new application until you open them again. You can still review the ones you have, and unfinished drafts are kept.</p><div className="case-actions end"><button type="button" className="case-button" onClick={()=>setAsking(false)}>Cancel</button><button type="button" className="case-button danger" disabled={busy} onClick={()=>setClosed(true)}>Close applications</button></div></CaseDialog>}
  <Filters label="Status" value={place.status} onChange={status=>setPlace({status,page:1})} options={Object.entries(names).map(([key,text])=>[key,text,data?.counts[key]])}/>
  {error&&<p className="case-error" role="alert">{error}</p>}
  {!data?.applications?!error&&<p className="staff-loading" role="status">Loading applications…</p>:data.applications.length?<ul className="cs-list">{data.applications.map(item=><li key={item.id}><button type="button" onClick={()=>onOpen(item.id)}><Avatar person={item.user}/><span><b>{item.user.displayName}</b><small>@{item.user.username} · {label(EXPERIENCE,item.experience)} · {label(HOURS,item.hours)} a week</small></span><span className="cs-row-end"><span className="case-chip">Quiz {item.score}/{RULES.quizQuestions}</span><span className="case-chip">Cases {item.caseScore}/{item.caseTotal}</span><small><Ago value={item.decidedAt||item.sentAt}/></small><ChevronRight aria-hidden="true"/></span></button></li>)}</ul>:<Empty title={place.status==='pending'?'Nobody is waiting':'Nothing here'}/>}
  {data&&<Pager page={data.page} pages={data.pages} onPage={page=>setPlace(current=>({...current,page}))}/>}</>;
}

function Application({id,onBack}){
 const {open,refresh}=useStaff(),[item,setItem]=React.useState(null),[error,setError]=React.useState(''),[busy,setBusy]=React.useState(false),[mode,setMode]=React.useState('accepted'),[body,setBody]=React.useState(''),url=base+'/'+id;
 const load=React.useCallback(()=>api(url).then(data=>setItem(data.application)).catch(problem=>setError(problem.message)),[url]);
 React.useEffect(()=>{void load()},[load]);usePolling(load,20000);
 const back=<button type="button" className="staff-link cs-back" onClick={onBack}><ArrowLeft aria-hidden="true"/>All applications</button>;
 if(!item)return <>{back}{error?<p className="case-error" role="alert">{error}</p>:<p className="staff-loading" role="status">Loading application…</p>}</>;
 const waiting=['pending','question'].includes(item.status),current=waiting?mode:'note';
 const forms={accepted:['Accept','A note for them','Optional. They get the badge straight away.','Accept and give the badge'],declined:['Decline','Why is it a no?','They see this, so be kind and clear. They can apply again after '+RULES.reapplyDays+' days.','Decline'],question:['Ask a question','Your question','They get a message and answer on their application.','Send question'],note:['Staff note','Staff note','Only staff can see this.','Add note']};
 const submit=async event=>{
  event.preventDefault();setBusy(true);setError('');
  try{const data=['accepted','declined'].includes(current)?await api(url+'/decision','POST',{status:current,note:body}):await api(url+'/messages','POST',{body,internal:current==='note'});setItem(data.application);setBody('');toast({accepted:'Accepted. They have the badge now',declined:'Application declined',question:'Question sent',note:'Note added'}[current]);void refresh()}
  catch(problem){setError(problem.message)}finally{setBusy(false)}
 };
 const [,title,hint,button]=forms[current];
 return <>{back}<div className="cs-head"><h2>{item.user.displayName}</h2><span className="case-chip" data-tone={tones[item.status]}>{names[item.status]}</span>{item.reviewer&&<small>by {item.reviewer}</small>}</div>
  <div className="cs-ticket"><section className="sm-answers">
   <h3>In their words</h3>{item.written.map(answer=><article key={answer.id}><b>{answer.question}</b><RichText text={answer.answer}/></article>)}
   <h3>Practice cases</h3>{item.cases.map(entry=><article key={entry.id}><b>{entry.title}</b><small>{entry.about}</small><CaseChat messages={entry.messages} marked={entry.answer.marked} wrong={entry.bad}/>
     <p>They chose <b>{label(ACTIONS,entry.answer.action)}</b> <span className="case-chip" data-tone={entry.match.action?'good':'wait'}>{entry.match.action?'What we’d do':'Not what we’d do'}</span></p><RichText text={entry.answer.reason}/><small>{entry.guide}</small></article>)}
   <h3>Quiz: {item.score} of {RULES.quizQuestions}</h3>{item.missed.length?<article>{item.missed.map(miss=><div key={miss.question} className="sm-miss"><b>{miss.question}</b><small>They chose: {miss.chose}</small><small>Better: {miss.right}</small></div>)}</article>:<article><p>Every answer was right.</p></article>}
   {item.messages.length>0&&<><h3>Messages</h3><ol className="cs-thread">{item.messages.map(message=><li key={message.id} className={message.kind}><header><b>{message.author}</b>{message.kind==='note'&&<span className="case-chip" data-tone="wait"><StickyNote size={12} aria-hidden="true"/>Staff note</span>}<Ago value={message.createdAt}/></header><RichText text={message.body}/></li>)}</ol></>}
   <form className={'cs-reply'+(current==='note'?' internal':'')} onSubmit={submit}>{waiting&&<Filters label="What to do" value={mode} onChange={next=>{setMode(next);setError('')}} options={Object.entries(forms).map(([key,[text]])=>[key,text])}/>}
    <Field label={title} hint={hint}><textarea rows={4} maxLength={RULES.messageMax} value={body} onChange={event=>setBody(event.target.value)}/></Field>
    {error&&<p className="case-error" role="alert">{error}</p>}<div className="case-actions"><button className={current==='declined'?'danger':'primary'} disabled={busy||current!=='accepted'&&!body.trim()}>{busy?'Working…':button}</button></div></form>
  </section><aside>
   <div className="cs-person"><Avatar person={item.user} size={42}/><span><b>{item.user.displayName}</b><small>@{item.user.username}</small></span></div>
   <button type="button" className="staff-link" onClick={()=>open('users',item.user.id)}>Open their account</button>
   <div className="cs-side"><h3>Account</h3><ul><li><Standing value={item.standing}/></li><li>Joined <Ago value={item.user.createdAt}/></li><li>{item.violations?plural(item.violations,'past violation'):'No past violations'}</li>{item.earlier>0&&<li>Declined {plural(item.earlier,'time')} before</li>}{item.hasBadge&&<li>Has the badge now</li>}</ul></div>
   <div className="cs-side"><h3>About them</h3><ul><li>{label(HOURS,item.about.hours)} a week</li><li>{item.about.timezone}</li><li>{item.about.languages}</li><li>{label(EXPERIENCE,item.about.experience)}</li></ul></div>
   {item.about.experience!=='none'&&item.about.background&&<div className="cs-side"><h3>Where they moderated</h3><RichText text={item.about.background}/></div>}
   <div className="cs-side"><h3>Scores</h3><ul><li>Quiz {item.score} of {RULES.quizQuestions}{item.tries>1&&`, after ${plural(item.tries,'try').replace('trys','tries')}`}</li><li>Practice cases {item.caseScore} of {item.caseTotal}</li></ul></div>
  </aside></div></>;
}
