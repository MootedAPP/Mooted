// Bug board pieces used by both the public pages and the staff dashboard.
import {MootedSelect} from './mooted-select.jsx';
import React from 'react';
import {Lock,Pin} from 'lucide-react';
import {BUG_LIMITS,BUG_PLATFORMS,BUG_PRIORITIES,BUG_STATUSES,BUG_TAGS,bugStatus} from './bugs-shared.js';
import {CaseDialog,Field,api} from './case-ui.jsx';
import './bug-parts.css';

const tones={triage:'',info:'wait',confirmed:'go',progress:'go',pending:'go',awaiting:'wait',fixed:'good'};
export const BugStatus=({status})=><span className="case-chip" data-tone={tones[status]||''}>{bugStatus(status)?.label||status}</span>;
export const BugPriority=({priority})=>priority?<span className="case-chip" data-tone={priority==='p0'?'bad':priority==='p1'?'wait':''} title={BUG_PRIORITIES.find(([id])=>id===priority)?.[1]}>{priority.toUpperCase()}</span>:null;
export const platformLabel=id=>BUG_PLATFORMS.find(([key])=>key===id)?.[1]||id;
export const tagLabel=tag=>tag[0].toUpperCase()+tag.slice(1);

// A set of on/off buttons for tags and platforms.
export function ChoiceSet({label,options,value,onChange,limit=options.length}){
 return <div className="bug-choices" role="group" aria-label={label}>{options.map(([id,name])=>{const on=value.includes(id);return <button type="button" key={id} aria-pressed={on} disabled={!on&&value.length>=limit} onClick={()=>onChange(on?value.filter(item=>item!==id):[...value,id])}>{name}</button>})}</div>;
}
export const tagOptions=BUG_TAGS.map(tag=>[tag,tagLabel(tag)]);

const historyText={created:()=>'reported this bug',edited:()=>'edited the report',status:event=>`changed the status from ${bugStatus(event.before)?.label||event.before} to ${bugStatus(event.after)?.label||event.after}`,priority:event=>event.after==='none'?'cleared the priority':`set the priority to ${event.after.toUpperCase()}`,
 tags:event=>event.after?`set the tags to ${event.after}`:'removed all tags',platforms:event=>`set the platforms to ${event.after.split(', ').map(platformLabel).join(', ')||'none'}`,
 pinned:()=>'pinned the report',unpinned:()=>'unpinned the report',locked:()=>'locked the report',unlocked:()=>'unlocked the report',removed:()=>'removed the report',restored:()=>'restored the report','comment removed':()=>'removed a comment'};
export const eventText=event=>(historyText[event.action]||(()=>event.action))(event);

export function ModerateBug({bug,onChange}){
 const initial={status:bug.status,priority:bug.priority,duplicateOf:bug.duplicateOf||'',reason:''};
 const [form,setForm]=React.useState(initial),[tags,setTags]=React.useState(null),[removing,setRemoving]=React.useState(false),[busy,setBusy]=React.useState(false),[error,setError]=React.useState('');
 React.useEffect(()=>{setForm({status:bug.status,priority:bug.priority,duplicateOf:bug.duplicateOf||'',reason:''})},[bug.id,bug.status,bug.priority,bug.duplicateOf]);
 const set=key=>event=>setForm(current=>({...current,[key]:event.target.value}));
 const save=async body=>{setBusy(true);setError('');try{const data=await api('/api/staff/bugs/'+bug.id,'PATCH',body);onChange(data.bug);setForm(current=>({...current,reason:''}));return true}catch(problem){setError(problem.message);return false}finally{setBusy(false)}};
 const changed=form.status!==bug.status||form.priority!==bug.priority||(form.status==='duplicate'&&String(form.duplicateOf).replace('#','')!==String(bug.duplicateOf||''));
 const submit=event=>{
  event.preventDefault();const body={reason:form.reason};
  if(form.status!==bug.status||form.status==='duplicate'){body.status=form.status;if(form.status==='duplicate')body.duplicateOf=form.duplicateOf}
  if(form.priority!==bug.priority)body.priority=form.priority;
  save(body);
 };
 return <section className="bug-moderate" aria-label="Staff controls"><h2>Staff controls</h2><form onSubmit={submit}>
   <Field label="Status"><MootedSelect value={form.status} onChange={set('status')}>{BUG_STATUSES.map(status=><option key={status.id} value={status.id}>{status.label}</option>)}</MootedSelect></Field>
   {form.status==='duplicate'&&<Field label="Original report"><input required placeholder="#123" value={form.duplicateOf} onChange={set('duplicateOf')}/></Field>}
   <Field label="Priority"><MootedSelect value={form.priority} onChange={set('priority')}><option value="">Not set</option>{BUG_PRIORITIES.map(([id,label])=><option key={id} value={id}>{label}</option>)}</MootedSelect></Field>
   {changed&&<><Field label="Reason (public, optional)"><input maxLength={BUG_LIMITS.reason} value={form.reason} onChange={set('reason')}/></Field><button className="case-button primary" disabled={busy}>Save changes</button></>}
  </form>
  {error&&!removing&&<p className="case-error" role="alert">{error}</p>}
  <div className="case-actions"><button type="button" className="case-button" disabled={busy} aria-pressed={bug.pinned} onClick={()=>save({pinned:!bug.pinned})}><Pin aria-hidden="true"/>{bug.pinned?'Pinned':'Pin'}</button><button type="button" className="case-button" disabled={busy} aria-pressed={bug.locked} onClick={()=>save({locked:!bug.locked})}><Lock aria-hidden="true"/>{bug.locked?'Locked':'Lock'}</button>
   <button type="button" className="case-button" onClick={()=>{setError('');setTags({tags:bug.tags,platforms:bug.platforms})}}>Edit tags</button>
   {bug.removed?<button type="button" className="case-button" disabled={busy} onClick={()=>save({removed:false})}>Restore</button>:<button type="button" className="case-button danger" onClick={()=>{setError('');setRemoving(true)}}>Remove</button>}</div>
  {tags&&<CaseDialog title="Edit tags" onClose={()=>setTags(null)}><form onSubmit={async event=>{event.preventDefault();if(await save(tags))setTags(null)}}><span className="case-label">Tags (up to {BUG_LIMITS.tags})</span><ChoiceSet label="Tags" options={tagOptions} limit={BUG_LIMITS.tags} value={tags.tags} onChange={value=>setTags({...tags,tags:value})}/><span className="case-label">Platforms</span><ChoiceSet label="Platforms" options={BUG_PLATFORMS} value={tags.platforms} onChange={value=>setTags({...tags,platforms:value})}/>{error&&<p className="case-error" role="alert">{error}</p>}<div className="case-actions end"><button className="case-button primary" disabled={busy}>Save</button></div></form></CaseDialog>}
  {removing&&<ReasonDialog title={`Remove report #${bug.id}?`} text="It disappears from the public board. The person who reported it can still open it and will see your reason." action="Remove report" danger onClose={()=>setRemoving(false)} onSubmit={reason=>api('/api/staff/bugs/'+bug.id,'PATCH',{removed:true,reason}).then(data=>onChange(data.bug))}/>}
 </section>;
}

export function ReasonDialog({title,text,label='Reason',action,danger,optional,onSubmit,onClose}){
 const [reason,setReason]=React.useState(''),[busy,setBusy]=React.useState(false),[error,setError]=React.useState('');
 return <CaseDialog title={title} onClose={onClose}><form onSubmit={async event=>{event.preventDefault();setBusy(true);setError('');try{await onSubmit(reason);onClose()}catch(problem){setError(problem.message);setBusy(false)}}}>
  {text&&<p className="case-help">{text}</p>}<Field label={label+(optional?' (optional)':'')}><textarea required={!optional} minLength={optional?undefined:3} maxLength={BUG_LIMITS.reason} value={reason} onChange={event=>setReason(event.target.value)}/></Field>
  {error&&<p className="case-error" role="alert">{error}</p>}<div className="case-actions end"><button type="button" className="case-button" onClick={onClose}>Cancel</button><button className={'case-button '+(danger?'danger':'primary')} disabled={busy}>{action}</button></div></form></CaseDialog>;
}
