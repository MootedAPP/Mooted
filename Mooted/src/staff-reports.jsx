import {MootedSelect} from './mooted-select.jsx';
import React from 'react';
import {Search,Check,X,RotateCcw,UserRoundCheck,UserRound,ArrowRight,MessageSquareOff,Clock,Ban,Building2,Trash2,FileQuestion} from 'lucide-react';
import {safeHex} from './safe-colour.js';
import {StatusText} from './status-text.jsx';
import {REPORT_PRIORITIES} from './report-reasons.js';
import {moderationReasons} from './staff-reasons.js';
import {api,toast,useStaff,StaffConfirm,Time,plural,moderationNames,Empty,Standing,Filters} from './staff-shared.jsx';

const nouns={message:'message',profile:'account',server:'server',other:'problem'},statusNames={open:'Open',resolved:'Action taken',dismissed:'No rules broken'};
const rank=report=>Math.max(0,REPORT_PRIORITIES.indexOf(report.priority||'normal'));

// Everyone who reported the same thing is one case, so staff decide once.
function casesOf(reports){
 const cases=new Map();
 for(const report of reports){
  const key=(report.subjectKey||'report:'+report.id)+'|'+report.status;
  if(cases.has(key))cases.get(key).reports.push(report);else cases.set(key,{key,reports:[report]});
 }
 return [...cases.values()].map(item=>{
  item.reports.sort((a,b)=>a.id-b.id);
  const lead=item.reports.reduce((best,report)=>rank(report)<rank(best)?report:best,item.reports[0]);
  return {...item,ids:item.reports.map(report=>report.id),lead,first:item.reports[0],priority:lead.priority||'normal',people:new Set(item.reports.map(report=>report.reporterId||report.reporterName)).size};
 });
}

export function StaffReportQueue({initialId}){
 const {staff,refresh}=useStaff(),[reports,setReports]=React.useState(null),[kind,setKind]=React.useState('all'),[status,setStatus]=React.useState(initialId?'all':'open'),[query,setQuery]=React.useState(initialId?'#'+initialId:''),[mine,setMine]=React.useState(false),[order,setOrder]=React.useState('priority'),[picked,setPicked]=React.useState(()=>new Set()),[shown,setShown]=React.useState(25),[busy,setBusy]=React.useState(false),[error,setError]=React.useState(''),[action,setAction]=React.useState(null);
 const load=React.useCallback(async()=>{try{setReports((await api('/api/staff/reports')).reports);setError('')}catch(failure){setError(failure.message)}},[]);
 React.useEffect(()=>{void load()},[load]);
 const run=async(work,message)=>{setBusy(true);setError('');try{const result=await work();if(message)toast(typeof message==='function'?message(result):message);await load();void refresh();return true}catch(failure){setError(failure.message);return false}finally{setBusy(false)}};
 const close=async(ids,next,tell=true)=>{const sum={changed:0,told:0};for(let start=0;start<ids.length;start+=100){const part=await api('/api/staff/reports/status','POST',{ids:ids.slice(start,start+100),status:next,tell});sum.changed+=part.changed;sum.told+=part.told}setPicked(new Set());return sum};
 const mark=(ids,next,tell)=>run(()=>close(ids,next,tell),result=>`${plural(result.changed,'report')} ${next==='open'?'reopened':'closed'}${result.told?`, ${plural(result.told,'person').replace('persons','people')} told`:''}`);
 const work=(ids,body,message)=>run(()=>Promise.all(ids.map(id=>api(`/api/staff/reports/${id}/work`,'PATCH',body))),message);
 const text=query.trim().toLowerCase(),number=text.match(/^#?(\d+)$/)?.[1],matches=report=>!text||(text.startsWith('#')?String(report.id)===number:String(report.id)===number||[report.reason,report.detail,report.details,report.messageContent,report.reporterName,report.targetName,report.targetUsername&&'@'+report.targetUsername,report.targetPublicId,report.communityName].some(value=>String(value||'').toLowerCase().includes(text)));
 const base=casesOf(reports||[]).filter(item=>item.reports.some(matches)&&(!mine||item.reports.some(report=>report.work?.assigneeId===staff.id))),fits=(item,wantedKind,wantedStatus)=>(wantedKind==='all'||item.lead.reportType===wantedKind)&&(wantedStatus==='all'||item.lead.status===wantedStatus),visible=base.filter(item=>fits(item,kind,status));
 visible.sort((a,b)=>order==='new'?b.ids.at(-1)-a.ids.at(-1):order==='most'?b.people-a.people||a.ids[0]-b.ids[0]:(order==='priority'?rank(a.lead)-rank(b.lead):0)||a.ids[0]-b.ids[0]);
 const page=visible.slice(0,shown),selected=visible.filter(item=>picked.has(item.key)),ids=selected.flatMap(item=>item.ids),urgent=(reports||[]).filter(report=>report.status==='open'&&report.priority==='urgent').length;
 const search=value=>{setQuery(value);setShown(25)};
 return <>
  <div className="staff-toolbar"><label className="staff-field"><Search aria-hidden="true"/><input type="search" aria-label="Search reports" placeholder="Words, a name, or a report number" value={query} onChange={event=>search(event.target.value)}/></label><button type="button" aria-pressed={mine} onClick={()=>setMine(value=>!value)}><UserRoundCheck aria-hidden="true"/>Mine</button><label className="staff-select">Order<MootedSelect value={order} onChange={event=>setOrder(event.target.value)}><option value="priority">Most serious first</option><option value="most">Most reported first</option><option value="old">Oldest first</option><option value="new">Newest first</option></MootedSelect></label></div>
  <Filters label="Report status" value={status} onChange={value=>{setStatus(value);setShown(25)}} options={[...Object.entries(statusNames),['all','All']].map(([id,label])=>[id,label,base.filter(item=>fits(item,kind,id)).length])}/>
  <Filters label="Report type" value={kind} onChange={value=>{setKind(value);setShown(25)}} options={[['all','Everything'],['message','Messages'],['profile','Accounts'],['server','Servers'],['other','Other']].map(([id,label])=>[id,label,base.filter(item=>fits(item,id,status)).length])}/>
  {urgent>0&&status==='open'&&<p className="staff-warning">{urgent===1?'1 report is':`${urgent} reports are`} about someone who may be in danger. Please look at {urgent===1?'it':'those'} first.</p>}
  {error&&<p className="staff-error" role="alert">{error}</p>}
  {page.length>1&&<div className="staff-bulk"><label><input type="checkbox" checked={page.every(item=>picked.has(item.key))} onChange={event=>setPicked(event.target.checked?new Set(page.map(item=>item.key)):new Set())}/>{selected.length?`${selected.length} chosen`:'Choose all'}</label>{selected.length>0&&<><button type="button" disabled={busy} onClick={()=>mark(ids,'resolved')}><Check/>Action taken</button><button type="button" disabled={busy} onClick={()=>mark(ids,'dismissed')}><X/>No rules broken</button></>}</div>}
  {!reports?!error&&<p className="staff-loading">Loading reports…</p>:!visible.length?<Empty title={status==='open'&&!text&&!mine?'All caught up':'No reports found'}>{status==='open'&&!text&&!mine?'There are no open reports.':'Try another search or filter.'}</Empty>
   :<div className="staff-reports-list">{page.map(item=><ReportCase key={item.key} item={item} staff={staff} busy={busy} picked={picked.has(item.key)}
     others={item.lead.targetId?new Set((reports||[]).filter(report=>report.status==='open'&&report.targetId===item.lead.targetId&&report.subjectKey!==item.lead.subjectKey).map(report=>report.subjectKey)).size:0}
     onOthers={()=>{setStatus('open');setKind('all');setMine(false);search('@'+item.lead.targetUsername)}}
     onPick={on=>setPicked(current=>{const next=new Set(current);if(on)next.add(item.key);else next.delete(item.key);return next})} onMark={(next,tell)=>mark(item.ids,next,tell)}
     onAssign={assigned=>work(item.ids,{assigned},assigned?'This is now yours':'Handed back')} onNote={note=>work([item.first.id],{text:note},'Note saved')} onAction={setAction} close={close}/>)}</div>}
  {visible.length>shown&&<button type="button" className="staff-more" onClick={()=>setShown(value=>value+25)}>Show more</button>}
  {action&&<StaffConfirm action={action} onClose={()=>setAction(null)} onDone={async()=>{await action.after?.();await load();void refresh()}}/>}
 </>;
}

function ReportCase({item,staff,busy,picked,others,onOthers,onPick,onMark,onAssign,onNote,onAction,close}){
 const {open}=useStaff(),{lead,first,reports}=item,isOpen=lead.status==='open',assignee=reports.find(report=>report.work?.assigneeId)?.work,mine=assignee?.assigneeId===staff.id,saved=first.work?.note||'',handled=lead.work?.handledBy;
 const [note,setNote]=React.useState(null),[all,setAll]=React.useState(false),[tell,setTell]=React.useState(true);
 const restricted=Object.values(lead.restrictions||{}).some(Boolean),standing=['banned','suspended'].includes(lead.accountStatus)?lead.accountStatus:restricted?'restricted':'active',withCopy=reports.find(report=>report.context?.length>1)||reports.find(report=>report.context?.length)||lead,state=lead.messageState;
 const ends=isOpen?` This also closes the report${tell?' and tells whoever sent it':''}.`:'',after=isOpen?()=>close(item.ids,'resolved',tell):undefined;
 const act=(name,text,extra)=>onAction({title:`${moderationNames[name]}: ${lead.targetName}`,text:text+ends,url:`/api/staff/users/${lead.targetId}/moderation`,method:'POST',askReason:true,reasons:moderationReasons(name),reason:lead.reason,button:moderationNames[name],done:isOpen?'Done. The report is closed.':'Account standing changed.',after,body:({reason,hours})=>({action:name,reason,...(name==='suspend'?{hours}:{}),...(name==='restrictMessaging'?{durationSeconds:hours?hours*3600:null}:{})}),...extra});
 const listed=all?reports:reports.slice(0,3);
 return <article className="staff-report" data-priority={isOpen?item.priority:undefined} aria-label={`${lead.reason}, reported by ${item.people}`}>
  <header><input type="checkbox" aria-label={`Choose report ${first.id}`} checked={picked} onChange={event=>onPick(event.target.checked)}/><div><h3>{lead.reason}</h3><p>{item.people>1?`${item.people} people reported this ${nouns[lead.reportType]}`:`Reported ${nouns[lead.reportType]}`}, first <Time value={first.createdAt}/></p></div>{isOpen&&item.priority!=='normal'&&<span className={`staff-pill ${item.priority==='urgent'?'standing-banned':'standing-restricted'}`}>{item.priority==='urgent'?'Urgent':'High'}</span>}{!isOpen&&<span className={`staff-pill${lead.status==='resolved'?' standing-active':''}`}>{statusNames[lead.status]}</span>}</header>
  {withCopy.context?.length?<Evidence context={withCopy.context} state={state}/>:lead.messageContent?<blockquote><small>Reported message{state==='deleted'?', deleted since':''}</small>{lead.messageContent}</blockquote>:null}
  {state==='edited'&&<p className="staff-report-details"><b>Edited since.</b> It now says: {lead.nowSays||'nothing'}</p>}
  {lead.reportType==='profile'&&lead.targetProfile&&<ReportedProfile profile={lead.targetProfile}/>}
  <ul className="staff-reporters" aria-label="Who reported it">{listed.map(report=><li key={report.id}><p>{report.reporterId?<button type="button" className="staff-link" onClick={()=>open('users',report.reporterId)}>{report.reporterName}</button>:<b>{report.reporterName}</b>}{report.supportId&&<button type="button" className="staff-link" onClick={()=>open('support',report.supportId)}>Open support request</button>}{report.reason}{report.detail&&`: ${report.detail}`}<small>#{report.id} · <Time value={report.createdAt}/> · {report.reporterRecord.upheld+report.reporterRecord.dismissed?`${report.reporterRecord.upheld} of ${report.reporterRecord.upheld+report.reporterRecord.dismissed} earlier reports led to action`:'no earlier decisions'}</small></p>{report.details&&<blockquote>{report.details}</blockquote>}</li>)}</ul>
  {reports.length>listed.length&&<button type="button" className="staff-link staff-reporters-more" onClick={()=>setAll(true)}>Show {reports.length-listed.length} more</button>}
  {lead.targetId&&<div className="staff-report-target"><UserRound aria-hidden="true"/><div><b>{lead.targetName}</b><small>@{lead.targetUsername}{lead.targetReports>1&&` · reported ${lead.targetReports} times in total`}</small></div><Standing value={standing}/>{others>0&&<button type="button" className="staff-link" onClick={onOthers}>{others} more open</button>}<button type="button" className="staff-link" onClick={()=>open('users',lead.targetId)}>Open account<ArrowRight aria-hidden="true"/></button></div>}
  {lead.communityId&&<div className="staff-report-target"><Building2 aria-hidden="true"/><div><b>{lead.communityName}</b><small>Server</small></div><button type="button" className="staff-link" onClick={()=>open('servers',lead.communityId)}>Open server<ArrowRight aria-hidden="true"/></button></div>}
  {note!==null?<form className="staff-note-form" onSubmit={async event=>{event.preventDefault();if(await onNote(note.trim()))setNote(null)}}><textarea autoFocus rows={2} maxLength={1000} aria-label="Staff note" value={note} onChange={event=>setNote(event.target.value)}/><button type="button" onClick={()=>setNote(null)}>Cancel</button><button className="primary" disabled={busy}>Save note</button></form>:saved&&<p className="staff-report-note"><b>Staff note</b>{saved}</p>}
  {isOpen&&<div className="staff-report-acts" role="group" aria-label="Act on it">
   {['same','edited'].includes(state)&&<button type="button" disabled={busy} onClick={()=>onAction({title:'Delete this message?',text:'It disappears for everyone. The report keeps its copy.',url:`/api/staff/reports/${lead.id}/remove-message`,method:'POST',button:'Delete message',done:'Message deleted. The report is still open.',danger:true})}><Trash2/>Delete message</button>}
   {lead.targetId&&standing!=='banned'&&<><button type="button" disabled={busy} onClick={()=>act('restrictMessaging','They can still read, but cannot send messages.',{length:'restrict'})}><MessageSquareOff/>Stop messaging</button><button type="button" disabled={busy} onClick={()=>act('suspend','They are signed out and cannot sign in until the time is up.',{length:'suspend',danger:true})}><Clock/>Suspend</button><button type="button" className="danger" disabled={busy} onClick={()=>act('ban','They are signed out and cannot sign in again unless staff restore the account.',{danger:true})}><Ban/>Ban</button></>}
  </div>}
  <footer>
   {isOpen?<><button type="button" className="primary" disabled={busy} onClick={()=>onMark('resolved',tell)}><Check/>Action taken</button><button type="button" disabled={busy} onClick={()=>onMark('dismissed',tell)}><X/>No rules broken</button></>:<button type="button" disabled={busy} onClick={()=>onMark('open')}><RotateCcw/>Reopen</button>}
   {isOpen&&(mine?<button type="button" disabled={busy} onClick={()=>onAssign(false)}>Hand back</button>:<button type="button" disabled={busy} onClick={()=>onAssign(true)}>{assignee?'Take over':'Take it on'}</button>)}
   {note===null&&<button type="button" disabled={busy} onClick={()=>setNote(saved)}>{saved?'Edit note':'Add note'}</button>}
   {isOpen&&<label className="staff-report-tell"><input type="checkbox" checked={tell} onChange={event=>setTell(event.target.checked)}/>Tell {item.people>1?'them':first.reporterName} the outcome</label>}
  </footer>
  {(assignee&&isOpen||handled)&&<p className="staff-report-who">{isOpen&&assignee?mine?'You are on this':`${assignee.assigneeName} is on this`:<>Last changed by {handled}, <Time value={lead.work.handledAt}/></>}</p>}
 </article>;
}

// The copy made when it was reported, so later edits and deletions do not hide it.
function Evidence({context,state}){
 return <section className="staff-evidence" aria-label="Reported message"><small>{context.length>1?'What was being said':'Reported message'}{state==='deleted'?' (the message has been deleted since)':''}</small>
  <ol>{context.map((line,index)=><li key={index} className={line.reported?'reported':undefined}><b>{line.author}</b><time>{new Date(/[zZ]$/.test(line.at)?line.at:line.at.replace(' ','T')+'Z').toLocaleString(undefined,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</time>{line.text&&<p>{line.text}</p>}{line.pictures?.map(url=><EvidencePicture key={url} url={url}/>)}{line.files>0&&<p className="staff-evidence-file"><FileQuestion aria-hidden="true"/>{line.files===1?'An attached file':`${line.files} attached files`}</p>}</li>)}</ol></section>;
}
// Pictures stay hidden until staff choose to look, because reports can be about something upsetting.
function EvidencePicture({url}){
 const [shown,setShown]=React.useState(false),[gone,setGone]=React.useState(false);
 if(gone)return <p className="staff-evidence-file"><FileQuestion aria-hidden="true"/>A picture that is no longer available</p>;
 return shown?<img src={url} alt="Reported attachment" onError={()=>setGone(true)}/>:<button type="button" className="staff-link" onClick={()=>setShown(true)}>Show picture</button>;
}

function ReportedProfile({profile}){
 return <section className="staff-reported-profile" aria-label={'Current profile of '+profile.displayName} style={{'--report-profile-accent':safeHex(profile.accentColor,'#7168f5')}}>
  <div className="staff-reported-banner">{profile.bannerUrl&&<img src={profile.bannerUrl} alt="Profile banner" loading="lazy"/>}</div>
  <div className="staff-reported-avatar">{profile.avatarUrl?<img src={profile.avatarUrl} alt={profile.displayName+'’s avatar'} loading="lazy"/>:<span>{profile.displayName?.[0]}</span>}</div>
  <div className="staff-reported-body"><b>{profile.displayName}</b><small>@{profile.username}{profile.pronouns?' · '+profile.pronouns:''}</small>{profile.customStatus&&<p><StatusText text={profile.customStatus}/></p>}{profile.settings?.aboutMe&&<p>{profile.settings.aboutMe}</p>}<small>This is how the profile looks now.</small></div>
 </section>;
}
