import {AppCard} from './app-discovery.jsx';
import {localDate} from './local-date.js';
import {CommunityBadge} from './verified-badge.jsx';
import {isMootedUrl} from './mooted-links.js';
import {ThemeEmbed,themeLinkValue} from './theme-embed.jsx';
import {MessageEmbeds,OffsiteImageGate} from './message-embeds.jsx';
import './message-embeds.css';
import './link-feedback.css';
import {GiftEmbed} from './gift-embed.jsx'
import {HoverBackground} from './animated-media.jsx'
import React from 'react'
import {useChatPref} from './chat-prefs.js'
import {createPortal} from 'react-dom'
import {CalendarDays,Check,ExternalLink,Hash,MapPin,Play,Users,X} from 'lucide-react'

const anyUrl=/https?:\/\/[^\s<>()]+/gi
const localHosts=['localhost','127.0.0.1','::1','[::1]']
const isMootedOrigin=parsed=>isMootedUrl(parsed,location.origin)||(localHosts.includes(parsed.hostname)&&localHosts.includes(location.hostname))
const giftCode=url=>{try{const parsed=new URL(url);if(!isMootedOrigin(parsed))return '';const code=parsed.pathname.match(/^\/gift\/([A-Za-z0-9_-]+)\/?$/)?.[1]||parsed.searchParams.get('gift')||'';return /^(?:[A-Za-z0-9]{32}|[A-Za-z0-9_-]{24})$/.test(code)?code:''}catch{return ''}}
const appInviteId=url=>{try{const parsed=new URL(url);if(!isMootedOrigin(parsed)||!/^\/developers\/authorize\/?$/.test(parsed.pathname))return '';const id=parsed.searchParams.get('application_id')||parsed.searchParams.get('client_id')||'';return /^[A-Za-z0-9_-]{6,64}$/.test(id)?id:''}catch{return ''}}
const templateCode=url=>{try{const parsed=new URL(url);return isMootedOrigin(parsed)?parsed.pathname.match(/^\/template\/([A-Za-z0-9_-]+)\/?$/)?.[1]||'':''}catch{return ''}}
const inviteCode=url=>{try{const parsed=new URL(url);return isMootedOrigin(parsed)?parsed.pathname.match(/^\/invite\/([A-Za-z0-9_-]+)\/?$/)?.[1]||'':''}catch{return ''}}
const eventId=url=>{try{const parsed=new URL(url),id=parsed.searchParams.get('event');return isMootedOrigin(parsed)&&/^\/channels\//.test(parsed.pathname)&&/^\d+$/.test(id||'')?id:''}catch{return ''}}

export default function LinkPreviews({text='',embeds=[],suppressed=false,onRemove,members,roles,channels,onMemberClick,onImageClick}){
  const [confirming,setConfirming]=React.useState(false),shown=useChatPref('embeds')
  // Links wrapped in <...> are shown as plain links without an embed.
  const urls=[...new Set((String(text).replace(/<https?:\/\/[^\s<>]+>/gi,' ').match(anyUrl)||[]).map(url=>url.replace(/[.,!?:;]+$/,'')))].filter(url=>{try{const parsed=new URL(url);return !parsed.username&&!parsed.password&&(themeLinkValue(url)||giftCode(url)||inviteCode(url)||appInviteId(url)||templateCode(url)||eventId(url)||!isMootedOrigin(parsed)&&!localHosts.includes(parsed.hostname))}catch{return false}}).slice(0,3)
  if((!urls.length&&!embeds.length)||suppressed||!shown)return null
  const remove=async()=>{await onRemove?.();setConfirming(false)}
  return <><div className="message-link-previews"><MessageEmbeds embeds={embeds} members={members} roles={roles} channels={channels} onMemberClick={onMemberClick} onImageClick={onImageClick}/>{urls.map(url=>themeLinkValue(url)?<ThemeEmbed url={url} key={url}/>:giftCode(url)?<GiftEmbed code={giftCode(url)} key={url}/>:<LinkPreview url={url} key={url} onRemove={onRemove?event=>event.shiftKey?remove():setConfirming(true):undefined}/>)}</div>{confirming&&createPortal(<div className="embed-remove-shade" onMouseDown={event=>event.target===event.currentTarget&&setConfirming(false)}><section className="embed-remove-modal"><h2>Are you sure?</h2><p>This will remove all embeds on this message for everyone.</p><small>Hold shift when clearing embeds to skip this modal.</small><footer><button onClick={()=>setConfirming(false)}>Cancel</button><button onClick={remove}>Remove All Embeds</button></footer></section></div>,document.body)}</>
}

function AppInviteEmbed({url,id}){
  const [app,setApp]=React.useState(null)
  React.useEffect(()=>{const controller=new AbortController();fetch('/api/app-card/'+encodeURIComponent(id),{signal:controller.signal}).then(response=>response.ok?response.json():null).then(data=>{if(data?.app){setApp(data.app);requestAnimationFrame(()=>window.dispatchEvent(new CustomEvent('mooted-link-preview-loaded')))}}).catch(()=>{});return()=>controller.abort()},[id])
  if(!app)return null
  let href=url;try{const parsed=new URL(url);href=parsed.pathname+parsed.search}catch{}
  return <div className="message-link-preview-row app-card-embed-row"><AppCard bot={app} embed href={href}/></div>
}
function LinkPreview(props){const appId=appInviteId(props.url);return appId?<AppInviteEmbed url={props.url} id={appId}/>:<StandardLinkPreview {...props}/>}
function StandardLinkPreview({url,onRemove}){
  const [preview,setPreview]=React.useState(null)
  const notifyLoaded=()=>window.dispatchEvent(new CustomEvent('mooted-link-preview-loaded'))
  const code=templateCode(url),invite=inviteCode(url),event=eventId(url)
  React.useEffect(()=>{const controller=new AbortController(),endpoint=invite?`/api/invites/${encodeURIComponent(invite)}/preview`:code?`/api/community-templates/${encodeURIComponent(code)}`:event?`/api/community-events/${encodeURIComponent(event)}/preview`:`/api/link-preview?url=${encodeURIComponent(url)}`;fetch(endpoint,{signal:controller.signal}).then(response=>response.ok?response.json().catch(()=>invite?{unknownInvite:true}:null):invite?{unknownInvite:true}:null).then(data=>{setPreview(invite&&(data?.unknownInvite||!data?.community)?{invite:true,unknown:true,code:invite,url}:invite&&data?.community?{...data.community,invite:true,code:invite,url}:code&&data?.template?{...data.template,template:true,url}:event&&data?.event?{...data.event,event:true,url}:data);if(data)requestAnimationFrame(notifyLoaded)}).catch(error=>{if(invite&&error?.name!=='AbortError')setPreview({invite:true,unknown:true,code:invite,url})});return()=>controller.abort()},[url,code,invite,event])
  React.useEffect(()=>{
    if(!invite)return;
    let active=true,inFlight=false,lastRefresh=Date.now();
    const controller=new AbortController();
    const refresh=()=>{
      if(document.hidden||inFlight||Date.now()-lastRefresh<10000)return;
      inFlight=true;lastRefresh=Date.now();
      fetch(`/api/invites/${encodeURIComponent(invite)}/preview`,{signal:controller.signal}).then(response=>response.ok?response.json():null).then(data=>{
        if(!active||!data?.community)return;
        setPreview(current=>{const next={...current,...data.community,invite:true,code:invite,url};return JSON.stringify(current)===JSON.stringify(next)?current:next});
      }).catch(()=>{}).finally(()=>{inFlight=false});
    };
    window.addEventListener('focus',refresh);window.addEventListener('mooted-community-counts-updated',refresh);
    return()=>{active=false;controller.abort();window.removeEventListener('focus',refresh);window.removeEventListener('mooted-community-counts-updated',refresh)};
  },[invite,url])
  if(!preview)return null
  if(preview.invite)return <InviteEmbed preview={preview} onChange={setPreview}/>
  if(preview.event)return <EventEmbed preview={preview}/>
  if(preview.directImage)return <div className="message-link-preview-row direct-image-preview"><OffsiteImageGate src={preview.thumbnailUrl} className="offsite-image-gate">{(src,failed)=><a href={preview.url} target="_blank" rel="noreferrer" aria-label={'Open image '+preview.title}><img src={src} alt={preview.title} loading="lazy" referrerPolicy="no-referrer" onLoad={notifyLoaded} onError={failed||(event=>{event.currentTarget.parentElement.style.display='none';notifyLoaded()})}/></a>}</OffsiteImageGate>{onRemove&&<button type="button" className="message-link-preview-close" title="Remove all embeds" aria-label="Remove all embeds" onClick={onRemove}><X/></button>}</div>
  if(preview.template)return <div className="message-link-preview-row mooted-template-embed-row"><article className="message-link-preview mooted-template-embed"><header><b>Server template</b></header><div className="mooted-template-embed-body"><span><Hash/></span><div><b>{preview.name}</b><small>{preview.description||(preview.usageCount?`Used ${preview.usageCount} time${preview.usageCount===1?'':'s'}`:'Be the first to use this!')}</small></div><a href={url}>View Template</a></div></article></div>
  return <div className="message-link-preview-row"><article className={`message-link-preview service-${String(preview.service).toLowerCase().replace(/[^a-z]/g,'')}`}>
    <header><b>{preview.service}</b>{preview.author&&<span>{preview.author}</span>}</header>
    <a className="message-link-preview-title" href={preview.url} target="_blank" rel="noreferrer">{preview.title}</a>
    {preview.description&&<p className="message-link-preview-description">{preview.description}</p>}
    {preview.thumbnailUrl&&<OffsiteImageGate src={preview.thumbnailUrl} className="offsite-image-gate">{(src,failed)=><a className="message-link-preview-media" href={preview.url} target="_blank" rel="noreferrer"><img src={src} alt="" loading="lazy" referrerPolicy="no-referrer" onLoad={notifyLoaded} onError={failed||(event=>{event.currentTarget.parentElement.style.display='none';notifyLoaded()})}/>{preview.video&&<i><Play fill="currentColor"/><ExternalLink/></i>}</a>}</OffsiteImageGate>}
  </article>{onRemove&&<button type="button" className="message-link-preview-close" title="Remove all embeds" aria-label="Remove all embeds" onClick={onRemove}><X/></button>}</div>
}

function EventEmbed({preview}){
  const [interested,setInterested]=React.useState(Boolean(preview.interested)),[count,setCount]=React.useState(Number(preview.interestedCount)||0),[busy,setBusy]=React.useState(false)
  const start=new Date(preview.scheduledStart),remaining=start.getTime()-Date.now()
  const relative=remaining<=0?'Happening now':remaining<3600000?`Starting in ${Math.max(1,Math.ceil(remaining/60000))}m`:remaining<86400000?`Starting in ${Math.ceil(remaining/3600000)}h`:`Starting in ${Math.ceil(remaining/86400000)}d`
  const respond=async()=>{if(busy)return;setBusy(true);const next=!interested,response=await fetch(`/api/community-events/${preview.id}/response`,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({interested:next})});setBusy(false);if(response.ok){setInterested(next);setCount(value=>Math.max(0,value+(next?1:-1)))}}
  return <div className="message-link-preview-row mooted-event-embed-row"><article className="mooted-event-embed">
    <header><span><CalendarDays/><b>{relative}</b></span><div><span className="mooted-event-host">{preview.creatorAvatarUrl?<img src={preview.creatorAvatarUrl} alt={preview.creatorName}/>:preview.creatorName?.slice(0,1).toUpperCase()}</span><i><Users/>{count}</i></div></header>
    <main><h3>{preview.name}</h3>{preview.description&&<p>{preview.description}</p>}</main>
    <footer><span className="mooted-event-community-icon">{preview.communityIconUrl?<img src={preview.communityIconUrl} alt=""/>:preview.communityName.slice(0,3)}</span><div><b>{preview.communityName}</b><span><MapPin/>{preview.locationType==='voice'?preview.channelName:preview.location}</span></div><button type="button" className={interested?'interested':''} disabled={busy} onClick={respond}>{interested&&<Check/>}{interested?'Interested':'Interested?'}</button></footer>
  </article></div>
}

function InviteEmbed({preview,onChange}){
  const [joining,setJoining]=React.useState(false),[error,setError]=React.useState('')
  const open=()=>window.dispatchEvent(new CustomEvent('mooted-open-community',{detail:preview.id}))
  const join=async()=>{if(joining)return;setJoining(true);setError('');const response=await fetch('/api/communities/join',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({invite:preview.code})});const data=await response.json().catch(()=>({}));setJoining(false);if(response.ok){onChange(current=>({...current,joined:true,id:data.community.id,publicId:data.community.publicId}));window.dispatchEvent(new CustomEvent('mooted-open-community',{detail:data.community.id}))}else if(response.status===404||/invalid|expired/i.test(data.error||''))onChange(current=>({...current,unknown:true}));else setError(data.error||'Could not join this community.')}
  const activate=()=>preview.joined?open():join()
  if(preview.unknown)return <div className="message-link-preview-row mooted-invite-embed-row"><article className="mooted-invite-embed community-invite-card invite-unknown">
    <div className="invite-unknown-body"><span className="invite-unknown-icon" aria-hidden="true">?</span><div><b>Unknown invite</b><p>Try asking for a new invite.</p></div></div>
    <footer className="server-tag-community-footer"><button type="button" disabled aria-disabled="true">Invite unavailable</button></footer>
  </article></div>
  return <div className="message-link-preview-row mooted-invite-embed-row"><article className="mooted-invite-embed community-invite-card">
    <HoverBackground className="server-tag-community-banner" src={preview.bannerUrl} hoverTarget=".mooted-invite-embed" style={url=>url?{backgroundImage:'url('+JSON.stringify(url)+')'}:undefined}/>
    <div className="server-tag-community-identity"><span className="server-tag-community-icon">{preview.iconUrl?<img src={preview.iconUrl} alt="" onLoad={()=>window.dispatchEvent(new CustomEvent('mooted-link-preview-loaded'))}/>:preview.name.slice(0,2).toUpperCase()}</span><div><h3>{preview.name}{preview.verified?<CommunityBadge className="server-tag-verified"/>:preview.discoverable?<CommunityBadge kind="discoverable" className="server-tag-verified"/>:null}</h3><p className="server-tag-community-counts"><span><i/>{preview.onlineCount.toLocaleString('en-GB')} Online</span><span><i/>{preview.memberCount.toLocaleString('en-GB')} {preview.memberCount===1?'Member':'Members'}</span></p>{preview.createdAt&&<small>Est. {localDate(preview.createdAt).toLocaleDateString(undefined,{month:'short',year:'numeric'})}</small>}{preview.description&&<p className="server-tag-community-description">{preview.description}</p>}</div></div>
    {error&&<p className="community-invite-error" role="alert">{error}</p>}
    <footer className="server-tag-community-footer"><button type="button" disabled={joining||preview.invitesPaused&&!preview.joined} onClick={activate}>{joining?'Joining…':preview.joined?'Go to community':preview.invitesPaused?'Invites are paused':'Join community'}</button></footer>
  </article></div>
}
