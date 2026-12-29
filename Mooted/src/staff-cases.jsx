// Staff dashboard panels for support requests and the bug board.
import {MootedSelect} from './mooted-select.jsx';
import React from 'react';
import {ArrowLeft,ArrowRight,ChevronRight,ExternalLink,Mail,Plus,Search,StickyNote} from 'lucide-react';
import {STAFF_STATUSES,SUPPORT_CATEGORIES,SUPPORT_LIMITS,SUPPORT_PRIORITIES,supportCategory} from './support-shared.js';
import {BUG_STATUSES,bugPath,bugStatus} from './bugs-shared.js';
import {Ago,Avatar,CaseDialog,Field,FilePicker,Files,Pager,RichText,api,fileTarget,usePolling,useUploads} from './case-ui.jsx';
import {BugPriority,BugStatus,ModerateBug,tagLabel} from './bug-parts.jsx';
import {Empty,Filters,useStaff} from './staff-shared.jsx';
import './staff-cases.css';

const base='/api/staff/support';
const tones={open:'go',pending:'wait',solved:'good',closed:''},priorityTones={urgent:'bad',high:'wait'};
const name=value=>value[0].toUpperCase()+value.slice(1);
const requesterName=ticket=>ticket.requester?.displayName||ticket.guestEmail||'Deleted user';
const Status=({status})=><span className="case-chip" data-tone={tones[status]}>{STAFF_STATUSES[status]}</span>;

export function StaffSupport({initialId}){
 const {staff,track}=useStaff(),[open,setPlace]=React.useState(initialId),[view,setView]=React.useState('queue');
 const [filters,setFilters]=React.useState({status:'open',category:'',priority:'',assignee:'',sort:'waiting',q:'',page:1});
 const setOpen=id=>{setPlace(id);track(id);window.scrollTo(0,0)};
 return <div className="case-staff">{open?<Ticket key={open} id={open} staff={staff} onOpen={setOpen} onBack={()=>setOpen(null)}/>:<>
  <div className="staff-tabs" role="tablist" aria-label="Support views">{[['queue','Requests'],['macros','Saved replies'],['guides','Guide feedback']].map(([id,label])=><button type="button" role="tab" key={id} aria-selected={view===id} onClick={()=>setView(id)}>{label}</button>)}</div>
  {view==='queue'?<Queue filters={filters} setFilters={setFilters} onOpen={setOpen}/>:view==='macros'?<Macros/>:<GuideFeedback/>}</>}</div>;
}

function Queue({filters,setFilters,onOpen}){
 const [data,setData]=React.useState(null),[error,setError]=React.useState('');
 const query=new URLSearchParams(Object.entries(filters).filter(([,value])=>value)).toString(),latest=React.useRef(query);latest.current=query;
 const load=React.useCallback(()=>api(`${base}/tickets?${query}`).then(result=>{if(latest.current===query){setData(result);setError('')}}).catch(problem=>setError(problem.message)),[query]);
 React.useEffect(()=>{const timer=setTimeout(load,filters.q?250:0);return()=>clearTimeout(timer)},[load]);usePolling(load,20000);
 const change=values=>setFilters(current=>({...current,page:1,...values}));
 const select=(key,label,options)=><MootedSelect aria-label={label} value={filters[key]} onChange={event=>change({[key]:event.target.value})}>{options.map(([id,text])=><option key={id} value={id}>{text}</option>)}</MootedSelect>;
 return <><div className="staff-toolbar"><label className="staff-field"><Search aria-hidden="true"/><input type="search" aria-label="Search requests" placeholder="Words, a number, a name or an email" value={filters.q} onChange={event=>change({q:event.target.value})}/></label>
   {select('assignee','Assigned to',[['','Anyone'],['me',`Mine${data?` (${data.mine})`:''}`],['none',`Unassigned${data?` (${data.unassigned})`:''}`]])}
   {select('category','Topic',[['','All topics'],...SUPPORT_CATEGORIES.map(item=>[item.id,item.label])])}
   {select('priority','Priority',[['','All priorities'],...SUPPORT_PRIORITIES.map(id=>[id,name(id)])])}
   {select('sort','Sort',[['waiting','Priority, then longest wait'],['newest','Newest'],['updated','Recently updated']])}</div>
  <Filters label="Status" value={filters.status} onChange={status=>change({status})} options={[...Object.entries(STAFF_STATUSES),['all','All']].map(([id,label])=>[id,label,data?.counts[id]])}/>
  {data?.satisfaction!=null&&<p className="cs-muted">{data.satisfaction}% rated good in the last 30 days ({data.ratings} {data.ratings===1?'rating':'ratings'})</p>}
  {data&&<p className="cs-muted">{data.email.address?<>People can email <b>{data.email.address}</b>. Your answers go out by email, and replies come back here.{data.email.failed>0&&` ${data.email.failed} ${data.email.failed===1?'email':'emails'} from the last week could not be read. Look in Resend.`}</>:data.email.sending?'Your answers go out by email. Replies by email aren’t set up yet, so people answer on the website.':'Email isn’t set up on this server, so people only see answers on the website.'}</p>}
  {error&&<p className="case-error" role="alert">{error}</p>}
  {!data?!error&&<p className="staff-loading" role="status">Loading requests…</p>:data.tickets.length?<ul className="cs-list">{data.tickets.map(ticket=><li key={ticket.id}><button onClick={()=>onOpen(ticket.id)}><span><b>{ticket.subject}</b><small>#{ticket.id} · {requesterName(ticket)} · {supportCategory(ticket.category)?.label} · updated <Ago value={ticket.updatedAt}/></small></span><span className="cs-row-end">{ticket.byEmail&&<span className="case-chip"><Mail size={12} aria-hidden="true"/>Email</span>}{priorityTones[ticket.priority]&&<span className="case-chip" data-tone={priorityTones[ticket.priority]}>{name(ticket.priority)}</span>}<Status status={ticket.status}/><small>{ticket.assignee?.displayName||'Unassigned'}</small><ChevronRight aria-hidden="true"/></span></button></li>)}</ul>:<Empty title={filters.status==='open'&&!filters.q&&!filters.category&&!filters.priority&&!filters.assignee?'All caught up':'No requests found'}>{filters.status==='open'&&!filters.q&&!filters.category&&!filters.priority&&!filters.assignee?'Nobody is waiting for an answer.':'Try another search or filter.'}</Empty>}
  {data&&<Pager page={data.page} pages={data.pages} onPage={page=>change({page})}/>}</>;
}

const eventNames={status:'Status',priority:'Priority',category:'Topic',assignee:'Assigned to',bug:'Linked bug',created:'Request sent','link sent':'New link emailed',email:'Our email',files:'Files that could not be added',sender:'Sender',report:'Safety report'};
const emailStates={sent:'emailed',delivered:'email delivered',bounced:'email did not arrive',failed:'email not sent',complained:'email marked as spam'};
function eventText({action,detail}){
 const [before,after]=detail.split('>');
 if(action==='status'&&after)return `Status: ${STAFF_STATUSES[before]||'Unconfirmed'} to ${STAFF_STATUSES[after]}`;
 if(action==='category'&&after)return `Topic: ${supportCategory(after)?.label}`;
 if(action==='priority'&&after)return `Priority: ${name(after)}`;
 return (eventNames[action]||action)+(detail?`: ${detail}`:'');
}

function Ticket({id,staff,onBack,onOpen}){
 const {open,refresh}=useStaff();
 const [ticket,setTicket]=React.useState(null),[agents,setAgents]=React.useState([]),[macros,setMacros]=React.useState([]),[error,setError]=React.useState(''),[busy,setBusy]=React.useState(false),[body,setBody]=React.useState(''),[internal,setInternal]=React.useState(false),[bug,setBug]=React.useState('');
 const uploads=useUploads('/api/support/uploads',SUPPORT_LIMITS.files),url=`${base}/tickets/${id}`;
 const load=React.useCallback(()=>api(url).then(data=>setTicket(data.ticket)).catch(problem=>setError(problem.message)),[url]);
 React.useEffect(()=>{load();api(base+'/agents').then(data=>setAgents(data.agents)).catch(()=>{});api(base+'/macros').then(data=>setMacros(data.macros)).catch(()=>{})},[load]);usePolling(load,15000);
 const run=async(path,method,values)=>{setBusy(true);setError('');try{setTicket((await api(url+path,method,values)).ticket);void refresh();return true}catch(problem){setError(problem.message);return false}finally{setBusy(false)}};
 const patch=values=>run('','PATCH',values);
 const send=async status=>{if(uploads.pending)return setError('Wait for the files to finish uploading.');if(await run('/messages','POST',{body,internal,files:uploads.ids,...(internal?{}:{status})})){setBody('');setInternal(false);uploads.reset()}};
 if(!ticket)return <><button type="button" className="staff-link cs-back" onClick={onBack}><ArrowLeft aria-hidden="true"/>All requests</button>{error?<p className="case-error" role="alert">{error}</p>:<p className="staff-loading" role="status">Loading request…</p>}</>;
 const timeline=[...ticket.messages.map(message=>({...message,key:'m'+message.id})),...ticket.events.filter(event=>event.action!=='created').map(event=>({...event,kind:'event',key:'e'+event.id}))].sort((a,b)=>a.createdAt.localeCompare(b.createdAt));
 const empty=!body.trim()&&!uploads.files.length;
 return <><button type="button" className="staff-link cs-back" onClick={onBack}><ArrowLeft aria-hidden="true"/>All requests</button><div className="cs-head"><h2>{ticket.subject}</h2><Status status={ticket.status}/></div>
  {error&&<p className="case-error" role="alert">{error}</p>}
  <div className="cs-ticket"><section>
   {ticket.followupOf&&<p className="cs-muted">Follows up on <button className="cs-link" onClick={()=>onOpen(ticket.followupOf.id)}>#{ticket.followupOf.id} {ticket.followupOf.subject}</button></p>}
   <ol className="cs-thread">{timeline.map(item=>item.kind==='event'?<li key={item.key} className="event">{eventText(item)}{item.actor&&` · ${item.actor}`} · <Ago value={item.createdAt}/></li>:<li key={item.key} className={item.kind}><header><b>{item.kind==='user'?requesterName(ticket):item.author?.displayName||'Former staff'}</b>{item.kind==='note'&&<span className="case-chip" data-tone="wait"><StickyNote size={12} aria-hidden="true"/>Internal note</span>}{item.via==='email'&&<small>by email</small>}{item.kind==='staff'&&item.emailState&&<small className={['bounced','failed'].includes(item.emailState)?'cs-undelivered':undefined}>{emailStates[item.emailState]}</small>}<Ago value={item.createdAt}/></header><RichText text={item.body}/><Files files={item.files}/></li>)}</ol>
   {ticket.rating!=null&&<p className="case-note">Rated {ticket.rating?'good':'not good'}{ticket.ratingComment&&`: “${ticket.ratingComment}”`}</p>}
   <form className={'cs-reply'+(internal?' internal':'')} onSubmit={event=>{event.preventDefault();send('pending')}} {...fileTarget(uploads)}>
    <div className="staff-filters" role="group" aria-label="Message type"><button type="button" aria-pressed={!internal} onClick={()=>setInternal(false)}>Reply</button><button type="button" aria-pressed={internal} onClick={()=>setInternal(true)}>Internal note</button>
     {macros.length>0&&<MootedSelect aria-label="Insert a saved reply" value="" onChange={event=>{const macro=macros.find(item=>item.id===Number(event.target.value));if(macro)setBody(current=>current.trim()?current.trimEnd()+'\n\n'+macro.body:macro.body)}}><option value="">Insert a saved reply…</option>{macros.map(macro=><option key={macro.id} value={macro.id}>{macro.title}</option>)}</MootedSelect>}</div>
    <textarea aria-label={internal?'Internal note':'Reply'} rows={7} maxLength={SUPPORT_LIMITS.body} placeholder={internal?'Only staff can see this':'They’ll see this as Mooted Support'} value={body} onChange={event=>setBody(event.target.value)}/><FilePicker uploads={uploads}/>
    <div className="case-actions">{internal?<button className="primary" disabled={busy||empty}>Add note</button>:<><button className="primary" disabled={busy||empty||ticket.status==='closed'}>Send and wait for them</button><button type="button" disabled={busy||empty||ticket.status==='closed'} onClick={()=>send('solved')}>Send and solve</button><button type="button" disabled={busy||empty||ticket.status==='closed'} onClick={()=>send('open')}>Send and keep open</button></>}</div>
    {!internal&&ticket.status==='closed'&&<p className="cs-muted">Reopen the request to reply.</p>}
   </form></section>
  <aside><Field label="Status"><MootedSelect disabled={busy} value={ticket.status} onChange={event=>patch({status:event.target.value})}>{Object.entries(STAFF_STATUSES).map(([key,label])=><option key={key} value={key}>{label}</option>)}</MootedSelect></Field>
   <Field label="Assigned to"><MootedSelect disabled={busy} value={ticket.assignee?.id||''} onChange={event=>patch({assigneeId:event.target.value?Number(event.target.value):null})}><option value="">Nobody</option>{ticket.assignee&&!agents.some(agent=>agent.id===ticket.assignee.id)&&<option value={ticket.assignee.id}>{ticket.assignee.displayName}</option>}{agents.map(agent=><option key={agent.id} value={agent.id}>{agent.displayName}{agent.publicId===staff?.publicId?' (you)':''}</option>)}</MootedSelect></Field>
   <Field label="Priority"><MootedSelect disabled={busy} value={ticket.priority} onChange={event=>patch({priority:event.target.value})}>{SUPPORT_PRIORITIES.map(key=><option key={key} value={key}>{name(key)}</option>)}</MootedSelect></Field>
   <Field label="Topic"><MootedSelect disabled={busy} value={ticket.category} onChange={event=>patch({category:event.target.value})}>{SUPPORT_CATEGORIES.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}</MootedSelect></Field>
   {ticket.report&&<div className="cs-side"><h3>Safety report</h3><p>{ticket.report.status==='open'?'Waiting for a decision. Closing the report answers this request.':'Decided. The outcome was sent here.'}</p><button type="button" className="staff-link" onClick={()=>open('reports',ticket.report.id)}>Open report #{ticket.report.id}</button></div>}
   <div className="cs-side"><h3>Linked bug</h3>{ticket.bug?<><p><a href={bugPath(ticket.bug)} target="_blank" rel="noopener">#{ticket.bug.id} {ticket.bug.title}</a><br/>{bugStatus(ticket.bug.status)?.label}</p><button disabled={busy} onClick={()=>patch({bugId:null})}>Unlink</button></>:<form className="case-actions" onSubmit={async event=>{event.preventDefault();if(await patch({bugId:bug}))setBug('')}}><input required aria-label="Bug number" placeholder="#123" value={bug} onChange={event=>setBug(event.target.value)}/><button disabled={busy}>Link</button></form>}</div>
   <div className="cs-side"><h3>Requester</h3>{ticket.account?<><p className="cs-person"><Avatar person={ticket.account} size={32}/><span><b>{ticket.account.displayName}</b><small>@{ticket.account.username} · {ticket.account.publicId}</small></span></p><p>{ticket.account.standing==='active'?'In good standing':name(ticket.account.standing)} · joined <Ago value={ticket.account.createdAt}/></p><button type="button" className="staff-link" onClick={()=>open('users',ticket.account.id)}>Open account<ArrowRight aria-hidden="true"/></button></>:<p>{ticket.guestEmail||'Deleted account'}<br/><small>Asked by email. The address is confirmed, but it doesn’t prove they own an account.</small></p>}{ticket.accountMatch&&<p>An account uses this address: <button type="button" className="staff-link" onClick={()=>open('users',ticket.accountMatch.id)}>@{ticket.accountMatch.username}<ArrowRight aria-hidden="true"/></button></p>}{ticket.guestEmail&&<button type="button" disabled={busy} onClick={()=>run('/sender','POST',{blocked:!ticket.senderBlocked})}>{ticket.senderBlocked?'Allow this sender again':'Block sender and close'}</button>}{ticket.clientInfo&&<p><small>{ticket.clientInfo}</small></p>}</div>
   {ticket.others.length>0&&<div className="cs-side"><h3>Other requests</h3><ul>{ticket.others.map(other=><li key={other.id}><button className="cs-link" onClick={()=>onOpen(other.id)}>#{other.id} {other.subject}</button> <Status status={other.status}/></li>)}</ul></div>}
  </aside></div></>;
}

function Macros(){
 const [macros,setMacros]=React.useState(null),[edit,setEdit]=React.useState(null),[remove,setRemove]=React.useState(null),[error,setError]=React.useState('');
 React.useEffect(()=>{api(base+'/macros').then(data=>setMacros(data.macros)).catch(problem=>setError(problem.message))},[]);
 const run=async(path,method,body)=>{setError('');try{setMacros((await api(base+'/macros'+path,method,body)).macros);setEdit(null);setRemove(null)}catch(problem){setError(problem.message)}};
 return <><div className="cs-head"><p className="cs-muted">Answers any member of staff can insert into a reply.</p><button type="button" onClick={()=>{setError('');setEdit({title:'',body:''})}}><Plus aria-hidden="true"/>New saved reply</button></div>
  {error&&!edit&&<p className="case-error" role="alert">{error}</p>}
  {macros?.length?<ul className="cs-list">{macros.map(macro=><li key={macro.id} className="cs-macro"><div><b>{macro.title}</b><RichText text={macro.body}/></div><div className="case-actions"><button onClick={()=>{setError('');setEdit(macro)}}>Edit</button><button onClick={()=>setRemove(macro)}>Delete</button></div></li>)}</ul>:macros&&<Empty title="No saved replies yet">Write one for the questions you answer often.</Empty>}
  {edit&&<CaseDialog title={edit.id?'Edit saved reply':'New saved reply'} onClose={()=>setEdit(null)}><form onSubmit={event=>{event.preventDefault();run(edit.id?'/'+edit.id:'',edit.id?'PATCH':'POST',{title:edit.title,body:edit.body})}}><Field label="Title"><input required maxLength={SUPPORT_LIMITS.macroTitle} value={edit.title} onChange={event=>setEdit({...edit,title:event.target.value})}/></Field><Field label="Reply"><textarea required rows={8} maxLength={SUPPORT_LIMITS.body} value={edit.body} onChange={event=>setEdit({...edit,body:event.target.value})}/></Field>{error&&<p className="case-error" role="alert">{error}</p>}<div className="case-actions end"><button className="case-button primary">Save</button></div></form></CaseDialog>}
  {remove&&<CaseDialog title={`Delete “${remove.title}”?`} onClose={()=>setRemove(null)}><p>Nobody will be able to insert it any more. Replies already sent stay as they are.</p><div className="case-actions end"><button className="case-button" onClick={()=>setRemove(null)}>Cancel</button><button className="case-button danger" onClick={()=>run('/'+remove.id,'DELETE')}>Delete</button></div></CaseDialog>}</>;
}

function GuideFeedback(){
 const [articles,setArticles]=React.useState(null),[error,setError]=React.useState('');
 React.useEffect(()=>{api(base+'/articles').then(data=>setArticles(data.articles.sort((a,b)=>(b.total-b.yes)-(a.total-a.yes)))).catch(problem=>setError(problem.message))},[]);
 if(error)return <p className="case-error" role="alert">{error}</p>;if(!articles)return <p className="staff-loading" role="status">Loading…</p>;
 return <><p className="cs-muted">Guides with the most “No” answers come first.</p><div className="staff-table"><table><thead><tr><th>Guide</th><th>Topic</th><th>Yes</th><th>No</th></tr></thead><tbody>{articles.map(article=><tr key={article.id}><td><a href={'/support/guides/'+article.id} target="_blank" rel="noopener">{article.title}</a></td><td>{article.category}</td><td>{article.yes}</td><td>{article.total-article.yes}</td></tr>)}</tbody></table></div></>;
}

export function StaffBugs(){
 const {refresh}=useStaff();
 const [status,setStatus]=React.useState('triage'),[page,setPage]=React.useState(1),[data,setData]=React.useState(null),[error,setError]=React.useState(''),[open,setOpen]=React.useState(null);
 const load=React.useCallback(()=>api(`/api/staff/bugs?status=${status}&page=${page}`).then(result=>{setData(result);setError('')}).catch(problem=>setError(problem.message)),[status,page]);
 React.useEffect(()=>{load()},[load]);usePolling(load,30000);
 const show=async id=>{if(open?.id===id)return setOpen(null);try{setOpen((await api('/api/bugs/'+id)).bug)}catch(problem){setError(problem.message)}};
 return <div className="case-staff"><Filters label="Status" value={status} onChange={id=>{setStatus(id);setPage(1);setOpen(null)}} options={[...BUG_STATUSES.map(item=>[item.id,item.label]),['removed','Removed']].map(([id,label])=>[id,label,data?data.counts[id]||0:undefined])}/>
  {error&&<p className="case-error" role="alert">{error}</p>}
  {data?.flags.length>0&&<section className="cs-flags"><h2>Flagged by people ({data.flags.length})</h2><ul className="cs-list">{data.flags.map(flag=><li key={flag.id} className="cs-macro"><div><b>{flag.commentId?'Comment on ':''}<a href={bugPath({id:flag.bugId,title:flag.title})+(flag.commentId?'#comment-'+flag.commentId:'')} target="_blank" rel="noopener">#{flag.bugId} {flag.title}</a></b><p>{flag.reason}</p>{flag.comment&&<blockquote>{flag.comment.slice(0,300)}</blockquote>}<small>{flag.reporter} · <Ago value={flag.createdAt}/></small></div><button onClick={()=>api(`/api/staff/bugs/flags/${flag.id}/resolve`,'POST').then(()=>{void refresh();return load()}).catch(problem=>setError(problem.message))}>Mark as handled</button></li>)}</ul></section>}
  {!data?!error&&<p className="staff-loading" role="status">Loading reports…</p>:data.bugs.length?<ul className="cs-list">{data.bugs.map(bug=><li key={bug.id}><button aria-expanded={open?.id===bug.id} onClick={()=>show(bug.id)}><span><b>{bug.title}</b><small>#{bug.id} · {bug.author.displayName} · {bug.votes} {bug.votes===1?'vote':'votes'} · {bug.comments} {bug.comments===1?'comment':'comments'} · <Ago value={bug.createdAt}/></small></span><span className="cs-row-end"><BugPriority priority={bug.priority}/><BugStatus status={bug.status}/><ChevronRight aria-hidden="true"/></span></button>
    {open?.id===bug.id&&<div className="cs-bug"><div><h3>Steps to reproduce</h3><RichText text={open.steps}/><h3>Expected</h3><RichText text={open.expected}/><h3>What happened</h3><RichText text={open.actual}/><Files files={open.files}/><p className="cs-muted">{[open.buildInfo,open.tags.map(tagLabel).join(', ')].filter(Boolean).join(' · ')}</p><a href={bugPath(open)} target="_blank" rel="noopener">Open the full report <ExternalLink size={13} aria-hidden="true"/></a></div><ModerateBug bug={open} onChange={next=>{setOpen(next);load();void refresh()}}/></div>}</li>)}</ul>:<Empty title={status==='triage'?'All sorted':'No reports here'}>{status==='triage'?'There are no new bug reports.':'Try another status.'}</Empty>}
  {data&&<Pager page={data.page} pages={data.pages} onPage={setPage}/>}</div>;
}
