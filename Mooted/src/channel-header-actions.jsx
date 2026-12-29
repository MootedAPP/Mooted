// Channel header: bell (per-channel notification menu).
import React from 'react';
import {Bell,BellOff,ChevronRight,Star} from 'lucide-react';
import './channel-header-actions.css';

const LEVELS=[['all','All messages'],['mentions','Only mentions'],['nothing','Nothing']];
const levelLabel=value=>LEVELS.find(([key])=>key===value)?.[1]||'All messages';
const MUTE_OPTIONS=[[15*60000,'For 15 minutes'],[3600000,'For 1 hour'],[8*3600000,'For 8 hours'],[86400000,'For 24 hours'],[-1,'Until I turn it back on']];

// A community with no channels yet has no current channel: render nothing rather than crash.
export function ChannelNotificationBell(props){return props.channel?<NotificationBell {...props}/>:null}
function NotificationBell({channel,communityId,onUpdated}){
  const [open,setOpen]=React.useState(false),[muteOpen,setMuteOpen]=React.useState(false);
  const [level,setLevel]=React.useState(channel.notificationLevel||'inherit'),[muted,setMuted]=React.useState(Boolean(channel.muted));
  const [serverLevel,setServerLevel]=React.useState(null),[error,setError]=React.useState('');
  const root=React.useRef(null);
  React.useEffect(()=>{setLevel(channel.notificationLevel||'inherit');setMuted(Boolean(channel.muted))},[channel.id,channel.notificationLevel,channel.muted]);
  React.useEffect(()=>{setOpen(false);setMuteOpen(false)},[channel.id]);
  React.useEffect(()=>{
    if(!open)return;
    let live=true;
    fetch(`/api/communities/${communityId}/preferences`).then(response=>response.ok?response.json():null).then(data=>{if(live&&data)setServerLevel(data.preferences?.notificationLevel||'mentions')}).catch(()=>{});
    const close=event=>{if(!root.current?.contains(event.target)){setOpen(false);setMuteOpen(false)}};
    const escape=event=>{if(event.key==='Escape'&&!event.defaultPrevented){event.preventDefault();event.stopPropagation();setOpen(false);setMuteOpen(false)}};
    document.addEventListener('pointerdown',close,true);window.addEventListener('keydown',escape,true);
    return()=>{live=false;document.removeEventListener('pointerdown',close,true);window.removeEventListener('keydown',escape,true)};
  },[open,communityId]);
  const save=async(body,optimistic,rollback)=>{
    optimistic();setError('');
    try{
      const response=await fetch(`/api/channels/${channel.id}/preferences`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
      if(!response.ok)throw new Error((await response.json().catch(()=>({}))).error||'Could not save this setting.');
      onUpdated?.();
    }catch(err){rollback();setError(err.message)}
  };
  const chooseLevel=value=>{const previous=level;save({notificationLevel:value},()=>setLevel(value),()=>setLevel(previous))};
  const mute=until=>{const previous=muted;save({muteUntil:until},()=>{setMuted(until!==0);setMuteOpen(false)},()=>setMuted(previous))};
  const Radio=({checked})=><span className={`channel-bell-radio${checked?' checked':''}`} aria-hidden="true"/>;
  return <span className="channel-bell" ref={root}>
    <button type="button" title="Notification settings" aria-label="Notification settings" aria-haspopup="menu" aria-expanded={open} className={open?'active':''} onClick={()=>setOpen(value=>!value)}>
      {muted?<BellOff/>:<Bell fill="currentColor"/>}
    </button>
    {open&&<div className="channel-bell-menu" role="menu" aria-label={`Notifications for #${channel.name}`}>
      <div className="channel-bell-group">
        <button type="button" role="menuitem" aria-expanded={muteOpen} onClick={()=>setMuteOpen(value=>!value)}>
          <span><b>{muted?'Unmute channel':'Mute channel'}</b>{muted&&<small>Muted</small>}</span><ChevronRight className={muteOpen?'open':''}/>
        </button>
        {muteOpen&&<div className="channel-bell-submenu">
          {muted&&<button type="button" role="menuitem" onClick={()=>mute(0)}>Unmute channel</button>}
          {MUTE_OPTIONS.map(([duration,label])=><button type="button" role="menuitem" key={duration} onClick={()=>mute(duration===-1?1:Date.now()+duration)}>{label}</button>)}
        </div>}
      </div>
      <div className="channel-bell-group">
        <button type="button" role="menuitemradio" aria-checked={level==='inherit'} onClick={()=>chooseLevel('inherit')}>
          <span><b>Server default</b><small>{serverLevel?levelLabel(serverLevel):' '}</small></span><Radio checked={level==='inherit'}/>
        </button>
      </div>
      <div className="channel-bell-group">
        {LEVELS.map(([value,label])=><button type="button" role="menuitemradio" aria-checked={level===value} key={value} onClick={()=>chooseLevel(value)}>
          <span><b>{label}</b></span><Radio checked={level===value}/>
        </button>)}
      </div>
      {error&&<p role="alert" className="channel-bell-error">{error}</p>}
    </div>}
  </span>;
}

// Channel header: star to add or remove the channel from Favourites (the rail's Favourites view).
export function ChannelFavouriteStar({channel,onUpdated}){
 const [favourite,setFavourite]=React.useState(Boolean(channel?.favourite)),[busy,setBusy]=React.useState(false);
 React.useEffect(()=>setFavourite(Boolean(channel?.favourite)),[channel?.id,channel?.favourite]);
 if(!channel)return null;
 const toggle=async()=>{const next=!favourite;setBusy(true);setFavourite(next);try{const response=await fetch(`/api/channels/${channel.id}/preferences`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({favourite:next})});if(!response.ok)throw new Error();window.dispatchEvent(new CustomEvent('mooted-favourites-changed',{detail:{id:channel.id,favourite:next}}));onUpdated?.()}catch{setFavourite(!next)}finally{setBusy(false)}};
 const label=favourite?'Remove from favourites':'Add to favourites';
 return <button type="button" className={`channel-favourite-star${favourite?' active':''}`} title={label} aria-label={label} aria-pressed={favourite} disabled={busy} onClick={toggle}><Star fill={favourite?'currentColor':'none'}/></button>;
}