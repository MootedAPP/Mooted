import React from 'react';
import {createPortal} from 'react-dom';
import {User,MicOff,HeadphoneOff,Copy,Volume2,ChevronDown,ChevronUp} from 'lucide-react';
import './voice-participant-menu.css';
import {developerMode} from './developer-mode.js';
export const openVoiceMemberMenu=(event,participant,community,channel)=>{
  event.preventDefault();event.stopPropagation();
  window.dispatchEvent(new CustomEvent('mooted-voice-member-menu',{detail:{x:event.clientX,y:event.clientY,participant,community,channel}}));
};
const preferenceKey=accountId=>'mooted:voice-people:'+accountId;
export function useVoicePeople(accountId){
  const read=()=>{try{return JSON.parse(localStorage.getItem(preferenceKey(accountId))||'{}')}catch{return {}}};
  const [people,setPeople]=React.useState(read);
  React.useEffect(()=>{setPeople(read());const sync=()=>setPeople(read());window.addEventListener('mooted-voice-people',sync);return()=>window.removeEventListener('mooted-voice-people',sync)},[accountId]);
  const update=(id,patch)=>{const next={...read()};next[id]={...next[id],...patch};try{localStorage.setItem(preferenceKey(accountId),JSON.stringify(next))}catch{}setPeople(next);window.dispatchEvent(new Event('mooted-voice-people'))};
  return [people,update];
}
export function VoiceParticipantMenu({user}){
  const [menu,setMenu]=React.useState(null),[moderation,setModeration]=React.useState(null),[error,setError]=React.useState(''),[busy,setBusy]=React.useState(false);
  const [people,update]=useVoicePeople(user.id),ref=React.useRef(null);
  React.useEffect(()=>{const open=e=>{setMenu(e.detail);setError('');setModeration(null)};window.addEventListener('mooted-voice-member-menu',open);return()=>window.removeEventListener('mooted-voice-member-menu',open)},[]);
  React.useEffect(()=>{
    if(!menu)return;let active=true;
    const close=e=>{if(!ref.current?.contains(e.target))setMenu(null)},key=e=>{if(e.key==='Escape')setMenu(null)};
    document.addEventListener('pointerdown',close,true);window.addEventListener('keydown',key);window.addEventListener('resize',close);
    if(menu.community?.id&&!String(menu.channel?.id).startsWith('dm:'))fetch('/api/communities/'+menu.community.id+'/voice-moderation/'+menu.participant.id+'?channelId='+menu.channel.id).then(async r=>{if(r.ok){const data=await r.json();if(active)setModeration(data)}}).catch(()=>{});
    return()=>{active=false;document.removeEventListener('pointerdown',close,true);window.removeEventListener('keydown',key);window.removeEventListener('resize',close)};
  },[menu]);
  React.useLayoutEffect(()=>{if(!menu||!ref.current)return;const box=ref.current.getBoundingClientRect();ref.current.style.left=Math.max(8,Math.min(menu.x,innerWidth-box.width-8))+'px';ref.current.style.top=Math.max(8,Math.min(menu.y,innerHeight-box.height-8))+'px'},[menu,moderation,error]);
  if(!menu)return null;
  const {participant,community,channel}=menu,own=participant.id===user.id,prefs=people[participant.id]||{};
  const moderate=async action=>{
    if(busy)return;setBusy(true);setError('');
    try{const r=await fetch('/api/communities/'+community.id+'/voice-moderation/'+participant.id,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({channelId:channel.id,action,active:!moderation[action==='mute'?'serverMuted':'serverDeafened']})});const data=await r.json();if(!r.ok)throw Error(data.error||'Could not update this member.');setModeration(data)}catch(e){setError(e.message)}finally{setBusy(false)};
  };
  return createPortal(<div ref={ref} className="voice-member-menu" role="dialog" aria-label={participant.displayName+' voice controls'} style={{left:menu.x,top:menu.y}} onContextMenu={e=>e.preventDefault()}>
    <strong>{participant.displayName}</strong>
    <button onClick={()=>{window.dispatchEvent(new CustomEvent('mooted-open-full-profile',{detail:{member:participant,community}}));setMenu(null)}}><User/>View profile</button>
    {!own&&<section><label className="voice-person-volume"><span><Volume2/>User volume <output>{prefs.volume??100}%</output></span><input aria-label="User volume (only for you)" type="range" min="0" max="100" value={prefs.volume??100} onChange={e=>update(participant.id,{volume:Number(e.target.value)})}/></label><label className="voice-person-check"><span>Mute for me</span><input type="checkbox" checked={!!prefs.muted} onChange={e=>update(participant.id,{muted:e.target.checked})}/></label><label className="voice-person-check"><span>Deafen for me</span><input type="checkbox" checked={!!prefs.deafened} onChange={e=>update(participant.id,{deafened:e.target.checked})}/></label></section>}
    {(moderation?.mayMute||moderation?.mayDeafen)&&<section className="voice-staff-controls">{moderation.mayMute&&<button disabled={busy} onClick={()=>moderate('mute')}><MicOff/>{moderation.serverMuted?'Remove server mute':'Server mute'}<input aria-label="Server muted" type="checkbox" readOnly tabIndex={-1} checked={moderation.serverMuted}/></button>}{moderation.mayDeafen&&<button disabled={busy} onClick={()=>moderate('deafen')}><HeadphoneOff/>{moderation.serverDeafened?'Remove server deafen':'Server deafen'}<input aria-label="Server deafened" type="checkbox" readOnly tabIndex={-1} checked={moderation.serverDeafened}/></button>}<small>Until removed by a moderator.</small></section>}
    {error&&<p role="alert">{error}</p>}
    {developerMode()&&<button onClick={()=>{navigator.clipboard.writeText(String(participant.publicId||participant.id)).catch(()=>{});setMenu(null)}}><Copy/>Copy user ID</button>}
  </div>,document.body);
}
const VoicePerson=React.memo(function VoicePerson({participant,community,channel,Avatar,onMemberAction}){
 const speaking=participant.speaking&&!participant.muted&&!participant.deafened;
 return <button type="button" className={'voice-compact-person'+(speaking?' speaking':'')} onContextMenu={e=>{onMemberAction?.();openVoiceMemberMenu(e,participant,community,channel)}} onClick={()=>{onMemberAction?.();window.dispatchEvent(new CustomEvent('mooted-open-full-profile',{detail:{member:participant,community}}))}}><Avatar user={participant} className="voice-compact-avatar"/><span>{participant.displayName}</span>{participant.deafened?<HeadphoneOff className={participant.serverDeafened?'staff-voice-state':''}/>:participant.muted?<MicOff className={participant.serverMuted?'staff-voice-state':''}/>:<span className={'voice-speaking-dot'+(speaking?' active':'')}/>}</button>;
});
export function VoiceMembersList({participants,community,channel,Avatar,onOpen,onMemberAction}){
 const [hidden,setHidden]=React.useState(false),count=participants.length,visible=count>25?participants.slice(0,24):participants;
 return <><div className={'voice-compact-people'+(count>5?' two-columns':'')+(count>12?' dense':'')} hidden={hidden}>{visible.map(participant=><VoicePerson key={participant.peerId} participant={participant} community={community} channel={channel} Avatar={Avatar} onMemberAction={onMemberAction}/>)}{count>25&&<button className="voice-more-members" onClick={onOpen}>+{count-24} more</button>}</div><button type="button" className="voice-members-toggle" aria-expanded={!hidden} onClick={()=>setHidden(value=>!value)}>{hidden?<ChevronDown/>:<ChevronUp/>}{hidden?'Show members':'Hide members'}</button></>;
}
