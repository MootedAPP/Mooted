import {confirmChannelDeletion} from './channel-delete-confirm.jsx';
import React from 'react';
import {categoryOptions} from './category-tree.js';
import {Check,Star,Pin,Link2,BellOff,Bell,ChevronRight,FolderInput,Trash2,UserPlus} from 'lucide-react';
import './channel-extra-options.css';

export function ChannelExtraOptions({channel,detail,onClose,onUpdated,onInvite,mobile=false}){
  const [section,setSection]=React.useState(''),[busy,setBusy]=React.useState(false),[error,setError]=React.useState('');
  const mayManage=(detail.community.owner||detail.permissions?.manageChannels)&&channel.permissions?.manageChannels!==false;
  const act=async(url,method,body)=>{
    if(busy)return;setBusy(true);setError('');
    try{const r=await fetch(url,{method,headers:{'Content-Type':'application/json'},...(body!==undefined?{body:JSON.stringify(body)}:{})});if(!r.ok){const d=await r.json().catch(()=>({}));throw new Error(d.error||'Could not update channel.')}if(typeof body?.favourite==='boolean')window.dispatchEvent(new CustomEvent('mooted-favourites-changed',{detail:{id:channel.id,favourite:body.favourite}}));await onUpdated?.();onClose()}catch(e){setError(e.message);setBusy(false)}
  };
  const pref=body=>act(`/api/channels/${channel.id}/preferences`,'PATCH',body);
  const toggle=value=>setSection(section===value?'':value);
  if(mobile)return <div className="mobile-channel-options" aria-busy={busy}>
    <div className="mobile-channel-action-group">
      <button disabled={busy} onClick={()=>act(`/api/channels/${channel.id}/read`,'PUT',{})}><Check/>Mark as read</button>
      <button disabled={busy} onClick={()=>pref({favourite:!channel.favourite})}><Star fill={channel.favourite?'currentColor':'none'}/>{channel.favourite?'Remove favourite':'Add to favourites'}</button>
      <button onClick={async()=>{try{await navigator.clipboard.writeText(`${location.origin}/channels/${detail.community.publicId||detail.community.id}/${channel.publicId||channel.id}`);onClose()}catch{setError('Could not copy the link.')}}}><Link2/>Copy link</button>
    </div>
    <div className="mobile-channel-action-group">
      <button disabled={busy} onClick={()=>pref({muteUntil:channel.muted?0:1})}><BellOff/>{channel.muted?'Unmute channel':'Mute channel'}<span className={'mobile-channel-toggle'+(channel.muted?' enabled':'')} aria-hidden="true"/></button>
      <button aria-expanded={section==='notifications'} onClick={()=>toggle('notifications')}><Bell/>Notifications<ChevronRight/></button>
      {section==='notifications'&&<div className="mobile-channel-notifications">{[['inherit','Use server setting'],['all','All messages'],['mentions','Only mentions'],['nothing','Nothing']].map(([value,label])=><button disabled={busy} key={value} onClick={()=>pref({notificationLevel:value})}>{label}{(channel.notificationLevel||'inherit')===value&&<Check size={18}/>}</button>)}</div>}
    </div>
    {error&&<p role="alert" className="channel-option-error">{error}</p>}
  </div>;
  return <div className="channel-extra-options" aria-busy={busy}>
    <button disabled={busy} onClick={()=>act(`/api/channels/${channel.id}/read`,'PUT',{})}><Check/>Mark as read</button><hr/>
    <button disabled={busy} onClick={()=>pref({favourite:!channel.favourite})}><Star fill={channel.favourite?'currentColor':'none'}/>{channel.favourite?'Remove from favourites':'Add to favourites'}</button>
    <button disabled={busy} onClick={()=>pref({pinned:!channel.pinned})}><Pin/>{channel.pinned?'Unpin channel':'Pin channel to top'}</button>
    {onInvite&&(detail.community.owner||detail.permissions?.createInvites)&&<button onClick={onInvite}><UserPlus/>Invite to channel</button>}
    <button onClick={async()=>{try{await navigator.clipboard.writeText(`${location.origin}/channels/${detail.community.publicId||detail.community.id}/${channel.publicId||channel.id}`);onClose()}catch{setError('Could not copy the link.')}}}><Link2/>Copy link</button><hr/>
    <button aria-expanded={section==='mute'} onClick={()=>toggle('mute')}><BellOff/>{channel.muted?'Unmute / mute channel':'Mute channel'}<ChevronRight/></button>
    {section==='mute'&&<div className="channel-option-submenu">{channel.muted&&<button disabled={busy} onClick={()=>pref({muteUntil:0})}>Unmute channel</button>}{[[15*60000,'For 15 minutes'],[3600000,'For 1 hour'],[8*3600000,'For 8 hours'],[86400000,'For 24 hours'],[-1,'Until I turn it back on']].map(([duration,label])=><button disabled={busy} key={duration} onClick={()=>pref({muteUntil:duration===-1?1:Date.now()+duration})}>{label}</button>)}</div>}
    <button aria-expanded={section==='notifications'} onClick={()=>toggle('notifications')}><Bell/>Notification settings<ChevronRight/></button>
    {section==='notifications'&&<div className="channel-option-submenu">{[['inherit','Use server setting'],['all','All messages'],['mentions','Only mentions'],['nothing','Nothing']].map(([value,label])=><button disabled={busy} key={value} onClick={()=>pref({notificationLevel:value})}><span>{label}</span>{(channel.notificationLevel||'inherit')===value&&<Check size={16}/>}</button>)}</div>}
    {mayManage&&<><hr/><button aria-expanded={section==='move'} onClick={()=>toggle('move')}><FolderInput/>Move to…<ChevronRight/></button>{section==='move'&&<div className="channel-option-submenu">{[{id:null,label:'No category'},...categoryOptions(detail.categories)].map(category=><button key={category.id||'none'} disabled={busy||channel.categoryId===category.id} onClick={()=>act(`/api/channels/${channel.id}`,'PATCH',{categoryId:category.id})}>{category.label}{channel.categoryId===category.id&&<Check size={16}/>}</button>)}</div>}<button className="danger" disabled={busy} onClick={async()=>{if(await confirmChannelDeletion(channel))act(`/api/channels/${channel.id}`,'DELETE')}}><Trash2/>Delete channel</button></>}
    {error&&<p role="alert" className="channel-option-error">{error}</p>}<hr/>
  </div>;
}
