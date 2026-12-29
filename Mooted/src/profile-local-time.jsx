import React from 'react';
import {createPortal} from 'react-dom';
import {Eye,EyeOff,Pencil,X} from 'lucide-react';

export function formatTimeDifference(minutes){
  const total=Math.abs(Math.round(minutes)),hours=Math.floor(total/60),rest=total%60;
  const parts=[];
  if(hours)parts.push(`${hours} ${hours===1?'hour':'hours'}`);
  if(rest)parts.push(`${rest} ${rest===1?'minute':'minutes'}`);
  return parts.join(' ')||'0 minutes';
}
export function ProfileLocalTime({user,previewSettings}) {
  const [now,setNow]=React.useState(Date.now());
  React.useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),30000);return()=>clearInterval(timer)},[]);
  let offset=user?.localTimeOffset;
  if(previewSettings){offset=null;if(previewSettings.profileTimeEnabled&&previewSettings.profileTimeZone){try{const label=new Intl.DateTimeFormat('en',{timeZone:previewSettings.profileTimeZone,timeZoneName:'longOffset'}).formatToParts(new Date(now)).find(part=>part.type==='timeZoneName')?.value;const match=label?.match(/GMT([+-])(\d{2}):(\d{2})/);offset=match?(match[1]==='-'?-1:1)*(Number(match[2])*60+Number(match[3])):0}catch{}}}
  if(typeof offset!=='number')return null;
  const local=new Date(now+offset*60000),difference=offset+new Date(now).getTimezoneOffset();
  return <section className="profile-local-time"><b>Local time</b><span>{local.toLocaleTimeString(undefined,{timeZone:'UTC',hour:'2-digit',minute:'2-digit'})}</span><small>{difference===0?'Same time as you':`${formatTimeDifference(difference)} ${difference>0?'ahead of':'behind'} you`}</small></section>;
}
// `compact` shows two small icon buttons, for the profile editor.
export function ProfileTimeEditor({user,onSave,Select,compact=false}) {
  const [open,setOpen]=React.useState(false),[zone,setZone]=React.useState(user.settings?.profileTimeZone||Intl.DateTimeFormat().resolvedOptions().timeZone),[busy,setBusy]=React.useState(false),[error,setError]=React.useState('');
  React.useEffect(()=>{if(!open)return;const close=event=>{if(event.key==='Escape'){event.stopPropagation();setOpen(false)}};window.addEventListener('keydown',close,true);return()=>window.removeEventListener('keydown',close,true)},[open]);
  async function save(value){setBusy(true);setError('');try{await onSave({profileTimeZone:value});setOpen(false)}catch{setError('Could not save your local time. Please try again.')}finally{setBusy(false)}}
  const enabled=Boolean(user.settings?.profileTimeEnabled);
  const groups=[['UTC','UTC'],['Pacific/Honolulu','Hawaii'],['America/Anchorage','Alaska'],['America/Los_Angeles','Pacific time (US & Canada)'],['America/Phoenix','Arizona'],['America/Denver','Mountain time (US & Canada)'],['America/Chicago','Central time (US & Canada)'],['America/New_York','Eastern time (US & Canada)'],['America/Halifax','Atlantic time'],['America/St_Johns','Newfoundland'],['America/Sao_Paulo','Brazil'],['Atlantic/Azores','Azores'],['Europe/London','UK & Ireland'],['Europe/Paris','Central Europe'],['Europe/Helsinki','Eastern Europe'],['Africa/Johannesburg','South Africa'],['Europe/Istanbul','Turkey'],['Asia/Dubai','Gulf'],['Asia/Kolkata','India'],['Asia/Kathmandu','Nepal'],['Asia/Dhaka','Bangladesh'],['Asia/Yangon','Myanmar'],['Asia/Bangkok','Thailand & Vietnam'],['Asia/Shanghai','China & Singapore'],['Asia/Tokyo','Japan & South Korea'],['Australia/Darwin','Northern Australia'],['Australia/Adelaide','South Australia'],['Australia/Brisbane','Queensland'],['Australia/Sydney','Eastern Australia'],['Pacific/Auckland','New Zealand']];
  const zoneLabel=(value,label)=>{const parts=new Intl.DateTimeFormat('en-GB',{timeZone:value,timeZoneName:'longOffset'}).formatToParts(new Date());const raw=parts.find(part=>part.type==='timeZoneName')?.value||'GMT';const offset=raw==='GMT'?'UTC+00:00':raw.replace('GMT','UTC');return offset+' '+label+' — '+value.split('/').at(-1).replaceAll('_',' ')};
  if(!groups.some(([value])=>value===zone))groups.unshift([zone,zone.replaceAll('_',' ')]);
  return <div className="profile-time-editor"><b>Profile local time</b><p>Set your time zone so Mooted keeps your local time current when daylight saving changes. Other people see your UTC offset, not your time zone.</p><div className="profile-time-actions"><button type="button" onClick={()=>{setZone(user.settings?.profileTimeZone||Intl.DateTimeFormat().resolvedOptions().timeZone);setOpen(true)}} aria-label={compact?'Change your time zone':undefined} title={compact?'Change time zone':undefined}>{compact?<Pencil aria-hidden="true"/>:'Edit profile local time'}</button><button type="button" className={enabled?"local-time-enabled":""} aria-pressed={enabled} disabled={busy} onClick={()=>onSave({profileTimeEnabled:!enabled,profileTimeZone:user.settings?.profileTimeZone||zone})} aria-label={compact?'Show your local time':undefined} title={compact?(enabled?'Hide local time':'Show local time'):undefined}>{compact?(enabled?<Eye aria-hidden="true"/>:<EyeOff aria-hidden="true"/>):enabled?"Disable":"Enable"}</button></div>{open&&createPortal(<div className="settings-popout-layer"><div className="username-modal-backdrop" onMouseDown={event=>event.target===event.currentTarget&&setOpen(false)}><form className="username-modal profile-time-modal" onSubmit={event=>{event.preventDefault();save(zone)}}><button type="button" className="username-modal-close" aria-label="Close local time" onClick={()=>setOpen(false)}><X/></button><h2>Profile local time</h2><p>Choose your time zone. Use Enable next to Edit to show local time on your profile.</p><label>Time zone<Select value={zone} ariaLabel="Profile time zone" onChange={event=>setZone(event.target.value)}>{groups.map(([value,label])=><option key={value} value={value}>{zoneLabel(value,label)}</option>)}</Select></label>{error&&<p role="alert">{error}</p>}<footer><button type="button" onClick={()=>setOpen(false)}>Cancel</button><button disabled={busy}>{busy?'Saving…':'Save'}</button></footer></form></div></div>,document.body)}</div>;
}
