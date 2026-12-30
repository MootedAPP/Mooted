import {botInstallLink} from './bot-install-links.js';
import {BotInstallDialog} from './bot-install-dialog.jsx';
import {Search,ArrowLeft,Users,Link2,Check} from 'lucide-react';
import React from 'react';
import MessageMarkdown from './message-markdown.jsx';
import {plainMessageText} from './dm-preview.js';
import {AvatarImage} from './animated-media.jsx';
import './bot-discovery-detail.css';
import {AppLinkIcon} from './app-links.jsx';

let currentSurface='communities';
/** Switches Explore to Communities, Bots or Themes, also before it is on screen. */
export const showDiscoverySurface=next=>{if(!['communities','apps','themes'].includes(next))return;currentSurface=next;window.dispatchEvent(new CustomEvent('mooted-discovery-surface',{detail:next}))};
export function useDiscoverySurface(){const [surface,setSurface]=React.useState(()=>new URLSearchParams(location.search).has('bot')?'apps':currentSurface);React.useEffect(()=>{const update=e=>setSurface(e.detail);window.addEventListener('mooted-discovery-surface',update);return()=>window.removeEventListener('mooted-discovery-surface',update)},[]);return [surface,showDiscoverySurface]}
// Phones only (hidden on desktop, where the sidebar does this): page title. The Explore channels are in the drawer.
export function DiscoveryPhoneHead(){
 return <div className="discover-phone-head">
  <div className="discover-phone-title"><h1>Explore</h1></div>
 </div>;
}
// Shared app card: same layout as server discovery cards (icon overlapping the banner). Also used as the chat embed for app invite links.
export function AppCard({bot,embed=false,href:installHref,onOpen}){
 const [installOpen,setInstallOpen]=React.useState(false);
 const closeInstall=React.useCallback(()=>setInstallOpen(false),[]);
 const href=installHref||'/developers/authorize?application_id='+encodeURIComponent(bot.id)
 return <><article role={onOpen?"button":undefined} tabIndex={onOpen?0:undefined} aria-label={onOpen?`View ${bot.name}`:undefined} onClick={onOpen} onKeyDown={event=>{if(onOpen&&event.target===event.currentTarget&&(event.key==='Enter'||event.key===' ')){event.preventDefault();onOpen()}}} className={`discover-card app-card${embed?' app-card-embed':''}`}>
  <span className="discover-card-banner" style={bot.bannerUrl?{backgroundImage:`url("${bot.bannerUrl}")`}:undefined}/>
  <span className="discover-card-body">
   <span className="discover-card-icon app-card-icon">{bot.avatarUrl||bot.iconUrl?<img src={bot.avatarUrl||bot.iconUrl} alt=""/>:(bot.name||'?').slice(0,2).toUpperCase()}</span>
   <span className="discover-card-title"><b>{bot.name}</b></span>
   {bot.description&&<span className="discover-card-description">{plainMessageText(bot.description)}</span>}
   {bot.tags?.length>0&&<span className="discover-card-tags">{bot.tags.slice(0,5).map(tag=><i key={tag}>{tag}</i>)}</span>}
  </span>
  <a className="app-discovery-install" onClick={event=>{event.stopPropagation();event.preventDefault();setInstallOpen(true)}} href={href}>Add Bot</a>
 </article>{installOpen&&<BotInstallDialog bot={bot} installOptions={botInstallLink(href)} onClose={closeInstall}/>}</>
}

const BOT_CATEGORIES=[['all','All'],['gaming','Gaming'],['social','Social'],['entertainment','Entertainment'],['education','Education'],['technology','Technology'],['other','Other']];
const BOT_TAG_ALIASES={gaming:['gaming','games','game'],social:['social','community','moderation'],entertainment:['entertainment','music','fun'],education:['education','learning','study'],technology:['technology','tech','tools','utility','utilities','developer']};

export function AppDiscoveryGallery(){
 const [selected,setSelected]=React.useState(null);
 const [sharedId]=React.useState(()=>new URLSearchParams(location.search).get('bot'));
 const [error,setError]=React.useState('');
 const [category,setCategory]=React.useState('all');
 const [query,setQuery]=React.useState(''),[search,setSearch]=React.useState('');
 const [reload,setReload]=React.useState(0);
 const [bots,setBots]=React.useState([]),[loading,setLoading]=React.useState(true);
 // Wait for a pause in typing so every keystroke does not fire a new request.
 React.useEffect(()=>{const timer=setTimeout(()=>setSearch(query.trim()),220);return()=>clearTimeout(timer)},[query]);
 React.useEffect(()=>{
  if(!sharedId)return;const abort=new AbortController();
  fetch('/api/bot-discovery?id='+encodeURIComponent(sharedId),{signal:abort.signal}).then(async response=>{if(!response.ok)throw Error('Could not load this bot.');return response.json()}).then(data=>{if(data.bots?.[0])setSelected(data.bots[0]);else setError('This bot is no longer listed in Discovery.')}).catch(reason=>{if(reason.name!=='AbortError')setError(reason.message)});
  return()=>abort.abort();
 },[sharedId]);
 React.useEffect(()=>{
  const abort=new AbortController();setLoading(true);setError('');
  fetch('/api/bot-discovery?q='+encodeURIComponent(search),{signal:abort.signal}).then(async response=>{if(!response.ok)throw Error('Could not load bots.');return response.json()}).then(data=>setBots(data.bots||[])).catch(reason=>{if(reason.name!=='AbortError')setError(reason.message)}).finally(()=>{if(!abort.signal.aborted)setLoading(false)});
  return()=>abort.abort();
 },[search,reload]);
 const visible=bots.filter(bot=>{const tags=(bot.tags||[]).map(tag=>tag.toLowerCase());if(category==='all')return true;if(category==='other')return !Object.values(BOT_TAG_ALIASES).flat().some(tag=>tags.includes(tag));return BOT_TAG_ALIASES[category]?.some(tag=>tags.includes(tag))});
 const back=React.useCallback(()=>{setSelected(null);const url=new URL(location.href);url.searchParams.delete('bot');history.replaceState(history.state,'',url.pathname+url.search+url.hash)},[]);
 if(selected)return <BotDiscoveryDetail bot={bots.find(bot=>bot.id===selected.id)||selected} onBack={back}/>;
 return <section className="discover-view app-discovery-view" aria-label="Explore bots">
  <header className="discover-header">
   <DiscoveryPhoneHead/>
   <div className="discover-tabs" role="tablist" aria-label="Bot categories">{BOT_CATEGORIES.map(([value,label])=><button key={value} type="button" role="tab" aria-selected={category===value} className={category===value?'active':''} onClick={()=>setCategory(value)}>{label}</button>)}</div>
   <div className="discover-tools"><label><Search aria-hidden="true"/><input type="search" enterKeyHint="search" aria-label="Search bots" placeholder="Search bots" value={query} onChange={event=>setQuery(event.target.value)}/></label></div>
  </header>
  <div className="discover-results">
   {error?<div className="discover-empty"><h2>{error}</h2><button type="button" className="discover-retry" onClick={()=>setReload(value=>value+1)}>Try again</button></div>
   :loading&&!bots.length?<p role="status" className="discover-status">Loading bots…</p>
   :<><p role="status" className="discover-status">{visible.length===1?'1 bot':`${visible.length} bots`}</p>{visible.length?<div className="discover-grid">{visible.map(bot=><AppCard key={bot.id} bot={bot} onOpen={()=>setSelected(bot)}/>)}</div>:<div className="discover-empty"><h2>No bots found</h2><p>Try a different search or category. Verified developers can publish bots from their developer portal.</p></div>}</>}
  </div>
 </section>;
}
export {AppListingEditor as DeveloperDiscoverySettings} from './app-listing-editor.jsx';

function BotDiscoveryDetail({bot,onBack}){
 const [installOpen,setInstallOpen]=React.useState(false);
 const closeInstall=React.useCallback(()=>setInstallOpen(false),[]);
 const back=React.useRef(null),timer=React.useRef(null);
 const [copied,setCopied]=React.useState(false),[copyError,setCopyError]=React.useState('');
 React.useEffect(()=>()=>clearTimeout(timer.current),[]);
 const copyLink=async()=>{try{const url=new URL('/channels/@discover',location.origin);url.searchParams.set('bot',bot.id);await navigator.clipboard.writeText(url.href);setCopied(true);setCopyError('');clearTimeout(timer.current);timer.current=setTimeout(()=>setCopied(false),2000)}catch{setCopyError('Could not copy the link. Please try again.')}};
 React.useEffect(()=>{back.current?.focus()},[bot.id]);
 return <section className="discover-view bot-discovery-detail" aria-label={`${bot.name} bot details`}>
  <header className="bot-detail-header"><button ref={back} type="button" onClick={onBack} aria-label="Back to Bots"><ArrowLeft/></button><h1>{bot.name}</h1></header>
  <div className="bot-detail-scroll">
   <div className={`bot-detail-banner${bot.bannerUrl?' has-banner':''}`} style={bot.bannerUrl?{backgroundImage:`url("${bot.bannerUrl}")`}:undefined}/>
   <div className="bot-detail-body">
    <div className="bot-detail-avatar">{bot.avatarUrl||bot.iconUrl?<img src={bot.avatarUrl||bot.iconUrl} alt=""/>:bot.name.slice(0,2).toUpperCase()}</div>
    <div className="bot-detail-title"><div><h2>{bot.name}</h2><p>Verified Mooted bot</p></div><div className="bot-detail-actions"><a className="bot-detail-add" onClick={event=>{event.preventDefault();setInstallOpen(true)}} href={'/developers/authorize?application_id='+encodeURIComponent(bot.id)}>Add Bot</a><button className="bot-detail-copy" type="button" onClick={copyLink} aria-label={copied?"Link copied":"Copy bot link"} title={copied?"Link copied":"Copy link"}>{copied?<Check/>:<Link2/>}</button></div></div>{copyError&&<p role="alert">{copyError}</p>}
    <div className="bot-detail-columns"><main><h3>Overview</h3><div className="bot-detail-description"><MessageMarkdown text={(bot.description||'').trim()}/></div></main><aside>{Number.isFinite(bot.serverCount)&&<section><h3>Server count</h3><p><Users/>{bot.serverCount.toLocaleString('en-GB')} {bot.serverCount===1?'server':'servers'}</p></section>}{bot.tags?.length>0&&<section><h3>Categories</h3><div className="bot-detail-tags">{bot.tags.map(tag=><span key={tag}>{tag}</span>)}</div></section>}{bot.creator&&<section><h3>Created by</h3><button type="button" className="bot-detail-creator" aria-label={`View ${bot.creator.displayName}’s profile`} onClick={()=>window.dispatchEvent(new CustomEvent('mooted-open-full-profile',{detail:{member:bot.creator}}))}><span>{bot.creator.avatarUrl?<AvatarImage src={bot.creator.avatarUrl} alt="" hoverTarget=".bot-detail-creator"/>:bot.creator.displayName.slice(0,1).toUpperCase()}</span><span><b>{bot.creator.displayName}</b><small>{bot.creator.username}</small></span></button></section>}{bot.sourceUrl&&<section><h3>Open source</h3><div className="bot-detail-links"><a href={bot.sourceUrl} target="_blank" rel="noopener noreferrer nofollow"><AppLinkIcon link={{label:'GitHub',url:bot.sourceUrl}}/><span>{bot.sourceUrl.slice('https://github.com/'.length)}</span></a></div></section>}{bot.links?.length>0&&<section><h3>Links</h3><div className="bot-detail-links">{bot.links.map((link,index)=><a key={index} href={link.url} title={link.url} target="_blank" rel="noopener noreferrer nofollow"><AppLinkIcon link={link}/><span>{link.label}</span></a>)}</div></section>}</aside></div>
   </div>
  </div>
 {installOpen&&<BotInstallDialog bot={bot} onClose={closeInstall}/>}
 </section>;
}
