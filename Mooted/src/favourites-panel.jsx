import React from 'react';
import {Star,ChevronDown} from 'lucide-react';
import {ChannelIcon} from './channel-icon.jsx';
import './favourites-panel.css';

// Sidebar view listing every channel you have favourited, across all your servers.
export function FavouritesPanel({onOpen,selectedChannel}){
 const [channels,setChannels]=React.useState(null),[collapsed,setCollapsed]=React.useState(false);
 // Only the newest answer counts, so a slow older one can't undo a change. If loading fails, the list stays as it was.
 const newest=React.useRef(0);
 const load=React.useCallback(()=>{const turn=++newest.current;return fetch('/api/me/favourite-channels').then(response=>{if(!response.ok)throw Error();return response.json()}).then(data=>{if(turn===newest.current)setChannels(data.channels||[])}).catch(()=>{if(turn===newest.current)setChannels(list=>list||[])})},[]);
 // Clicking a channel's star, or using its menu, shows here straight away.
 React.useEffect(()=>{const changed=event=>{if(event.detail?.favourite===false)setChannels(list=>list&&list.filter(channel=>String(channel.id)!==String(event.detail.id)));load()};window.addEventListener('mooted-favourites-changed',changed);return()=>window.removeEventListener('mooted-favourites-changed',changed)},[load]);
 React.useEffect(()=>{load();const timer=setInterval(load,15000);window.addEventListener('focus',load);return()=>{clearInterval(timer);window.removeEventListener('focus',load)}},[load]);
 return <section className="favourites-panel" aria-label="Favourites">
  <header><button type="button" aria-expanded={!collapsed} onClick={()=>setCollapsed(value=>!value)}><Star fill="currentColor" aria-hidden="true"/><b>Favourites</b><ChevronDown className={collapsed?'collapsed':''} aria-hidden="true"/></button></header>
  {!collapsed&&<div className="favourites-list">
   {channels===null?null:!channels.length?<p className="favourites-empty">No favourite channels yet. {matchMedia('(pointer:coarse)').matches?'Press and hold':'Right-click'} a channel and choose <b>Add to favourites</b> to pin it here.</p>
   :channels.map(channel=><button type="button" key={channel.id} className={`favourites-row${String(selectedChannel)===String(channel.id)?' active':''}`} title={`${channel.name} — ${channel.community.name}`} onClick={()=>onOpen(channel)}>
    <span className="favourites-server">{channel.community.iconUrl?<img src={channel.community.iconUrl} alt=""/>:<i>{channel.community.name.slice(0,1).toUpperCase()}</i>}<span className="favourites-kind"><ChannelIcon channel={channel}/></span></span>
    <b>{channel.name}</b>
   </button>)}
  </div>}
 </section>;
}
