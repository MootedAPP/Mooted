// Stickers in the chat: the bar's button, the picker tab and the sticker shown in a message (server: src/stickers-api.js).
import React from 'react';
import {Search,X} from 'lucide-react';
import {HoverGif} from './gif-hover.jsx';
import {ExpressionPopout,useEmojiPopout} from './emoji-popout.jsx';
import {stickerName} from './stickers.js';
import './sticker-ui.css';

export function ComposerStickerIcon(){
 return <svg className="composer-sticker-icon" viewBox="0 0 24 24" aria-hidden="true">
  <path fill="currentColor" stroke="none" fillRule="evenodd" d="M6 2.5h12A3.5 3.5 0 0 1 21.500 6v7.500H17a3.500 3.500 0 0 0-3.500 3.500v4.500H6A3.500 3.500 0 0 1 2.500 18V6A3.500 3.500 0 0 1 6 2.500ZM8.300 8a1.250 1.250 0 1 0 0 2.500 1.250 1.250 0 0 0 0-2.500Zm7.400 0a1.250 1.250 0 1 0 0 2.500 1.250 1.250 0 0 0 0-2.500ZM8.400 13a.8.8 0 0 0-1.300.9 5.400 5.400 0 0 0 4.200 2.400.8.8 0 0 0 .1-1.600A3.800 3.800 0 0 1 8.400 13Z"/>
  <path fill="currentColor" stroke="none" d="M15 21v-4a2 2 0 0 1 2-2h4.200a3.500 3.500 0 0 1-.9 1.500l-3.800 3.800a3.500 3.500 0 0 1-1.500.7Z"/>
 </svg>;
}

export function MessageSticker({src}){
 const name=stickerName(src),[failed,setFailed]=React.useState(false);
 const {popup,open,onKeyDown}=useEmojiPopout(340,250),[info,setInfo]=React.useState(null);
 // Which server it is from is looked up each time the card opens; a removed sticker no longer has one.
 React.useEffect(()=>{
  if(!popup)return undefined;
  // From a private chat: asking about it would tell the server which sticker was sent.
  if(src.startsWith('blob:')){setInfo({communityPrivate:true});return undefined}
  let live=true;
  fetch('/api/stickers/lookup?url='+encodeURIComponent(src)).then(response=>response.ok?response.json():null).catch(()=>null).then(data=>{if(live)setInfo(data?.sticker||{communityPrivate:true})});
  return()=>{live=false};
 },[popup,src]);
 return failed?<span className="message-sticker-missing">Sticker unavailable</span>
  :<><HoverGif className="message-sticker" src={src} alt={`Sticker: ${name}`} title={name} role="button" tabIndex={0} aria-haspopup="dialog" aria-expanded={Boolean(popup)} onClick={open} onKeyDown={onKeyDown} draggable={false} onError={()=>setFailed(true)} onLoad={()=>window.dispatchEvent(new CustomEvent('mooted-link-preview-loaded'))}/>
   <ExpressionPopout kind="sticker" popup={popup} name={info?.name||name} imageUrl={src} info={info||{}} hidden={Boolean(info?.communityPrivate)} loading={!info} canUse={info?.communityMember!==false}/></>;
}

export function StickerBrowser({communityId=null,channelId=null,onPick}){
 const [groups,setGroups]=React.useState(null),[error,setError]=React.useState(''),[attempt,setAttempt]=React.useState(0),[query,setQuery]=React.useState(''),[active,setActive]=React.useState(null);
 const list=React.useRef(null),sections=React.useRef({});
 React.useEffect(()=>{
  let live=true;setError('');
  const params=new URLSearchParams(communityId?{communityId,...(channelId?{channelId}:{})}:{});
  fetch('/api/sticker-picker?'+params).then(async response=>{const data=await response.json().catch(()=>({}));if(!response.ok)throw Error(data.error||'Stickers could not be loaded.');return data})
   .then(data=>{if(live)setGroups(data.groups||[])}).catch(problem=>{if(live)setError(problem.message)});
  return()=>{live=false};
 },[communityId,channelId,attempt]);
 const search=query.trim().toLowerCase().replace(/\s+/g,'_');
 const shown=(groups||[]).map(group=>({...group,stickers:group.stickers.filter(sticker=>!search||sticker.name.includes(search))})).filter(group=>group.stickers.length);
 const current=shown.some(group=>group.communityId===active)?active:shown[0]?.communityId;
 const touch=window.matchMedia('(max-width:767px), (max-width:1023px) and (pointer:coarse)').matches;
 const onScroll=()=>{const top=list.current.getBoundingClientRect().top+12;let found=shown[0]?.communityId;for(const group of shown){const node=sections.current[group.communityId];if(node&&node.getBoundingClientRect().top<=top)found=group.communityId}setActive(found)};
 return <div className="mooted-sticker-browser">
  <label className="mooted-gif-search"><Search/><input value={query} onChange={event=>setQuery(event.target.value)} autoFocus={!touch} aria-label="Search stickers" placeholder="Find the perfect sticker"/>{query&&<button type="button" aria-label="Clear search" onClick={()=>setQuery('')}><X/></button>}</label>
  {error?<div className="mooted-sticker-note" role="alert"><p>{error}</p><button type="button" onClick={()=>setAttempt(value=>value+1)}>Try again</button></div>
  :!groups?<div className="mooted-sticker-note" role="status"><p>Loading stickers…</p></div>
  :!shown.length?<div className="mooted-sticker-note"><ComposerStickerIcon/><b>{groups.length?'No stickers match that search':'No stickers yet'}</b>{!groups.length&&<p>Stickers added in a server’s settings show up here.</p>}</div>
  :<div className="mooted-sticker-body">
   <nav aria-label="Servers">{shown.map(group=><button type="button" key={group.communityId} title={group.communityName} aria-label={group.communityName} className={group.communityId===current?'active':''} onClick={()=>{sections.current[group.communityId]?.scrollIntoView({block:'start'});setActive(group.communityId)}}>{group.communityIcon?<img src={group.communityIcon} alt=""/>:<span>{group.communityName.slice(0,2).toUpperCase()}</span>}</button>)}</nav>
   <div className="mooted-sticker-list" ref={list} onScroll={onScroll}>{shown.map(group=><section key={group.communityId} ref={node=>{sections.current[group.communityId]=node}}><h4>{group.communityName}</h4><div>{group.stickers.map(sticker=><button type="button" key={sticker.id} title={sticker.name} aria-label={`Send sticker ${sticker.name}`} onClick={()=>onPick(sticker)}><HoverGif src={sticker.imageUrl} hoverTarget="button" alt="" loading="lazy" draggable={false}/></button>)}</div></section>)}</div>
  </div>}
 </div>;
}
