import React from 'react';
import {ChevronRight} from 'lucide-react';
import {MobileAppSheet,useMobileAppSheet} from './mobile-app-sheet.jsx';
import {dismissMobileSheets} from './mobile-sheet-dismiss.js';
import './mutual-servers.css';
// Shared, cached loader: the mini profile, the full profile's tab label and its list make one request,
// and reopening a profile within a minute renders the final layout straight away (no layout shift).
const cache=new Map();
function loadMutualServers(userId){
 const key=String(userId),hit=cache.get(key);
 if(hit&&Date.now()-hit.time<60000)return hit.promise;
 const entry={time:Date.now(),value:null};
 entry.promise=fetch('/api/users/'+encodeURIComponent(userId)+'/mutual-communities').then(async r=>{if(!r.ok)throw Error('Could not load mutual servers.');return (await r.json()).communities||[]}).then(servers=>{entry.value=servers;return servers}).catch(error=>{cache.delete(key);throw error});
 cache.set(key,entry);
 return entry.promise;
}
const cachedMutualServers=userId=>{const hit=userId!=null&&cache.get(String(userId));return hit&&hit.value&&Date.now()-hit.time<60000?hit.value:null};
export function useMutualServers(userId,enabled=true){
 const initial=()=>{const servers=enabled?cachedMutualServers(userId):null;return {servers:servers||[],loading:Boolean(userId&&enabled&&!servers),error:''}};
 const [state,setState]=React.useState(initial);
 React.useEffect(()=>{if(!userId||!enabled){setState({servers:[],loading:false,error:''});return}let active=true;const ready=cachedMutualServers(userId);setState(ready?{servers:ready,loading:false,error:''}:value=>({...value,loading:true,error:''}));if(ready)return;loadMutualServers(userId).then(servers=>{if(active)setState({servers,loading:false,error:''})}).catch(e=>{if(active)setState({servers:[],loading:false,error:e.message})});return()=>{active=false}},[userId,enabled]);
 return state;
}
export function MutualServersScreen({userId,onNavigate,state:shared}){
 const own=useMutualServers(userId,!shared);
 const {servers,loading,error}=shared||own;
 if(loading)return <p className="full-profile-mutual-status" role="status">Loading mutual servers…</p>;
 if(error)return <p className="full-profile-mutual-status" role="alert">{error}</p>;
 if(!servers.length)return <div className="full-profile-empty"><b>No mutual servers yet</b><p>Servers you both belong to will appear here.</p></div>;
 return <MutualServerList servers={servers} onOpen={server=>{
  onNavigate?.();
  openServer(server.id);
 }}/>;

}
const openServer=id=>window.dispatchEvent(new CustomEvent('mooted-open-community',{detail:id}));

function MutualServerList({servers,onOpen}){
 return <div className="full-profile-mutual-list" aria-label="Mutual servers">
  {servers.map(server=><button type="button" key={server.id} onClick={()=>onOpen(server)}>
   {server.iconUrl?<img src={server.iconUrl} alt=""/>:<i>{server.name.slice(0,2).toUpperCase()}</i>}
   <span>{server.name}</span><span aria-hidden="true"><ChevronRight size={18}/></span>
  </button>)}
 </div>;
}

export function MutualServers({userId,member,community,roles,self=Boolean(member?.self)}){
 const mobile=useMobileAppSheet();
 const [open,setOpen]=React.useState(false);
 const {servers,loading,error}=useMutualServers(userId,!self&&member?.botVerified!==2);
 React.useEffect(()=>setOpen(false),[userId]);
 if(self||error||!userId||member?.botVerified===2)return null;
 // The row keeps the same height while loading and when empty, so the profile below it never moves.
 if(loading)return <section className="mini-profile-mutual-servers mutual-servers-pending" aria-hidden="true"><span className="mutual-servers-skeleton"><i/><i/><b/></span></section>;
 if(!servers.length)return <section className="mini-profile-mutual-servers mutual-servers-none"><span>No mutual servers</span></section>;
 return <>
  <section className="mini-profile-mutual-servers">
   <button type="button" className="mutual-servers-trigger" aria-label={`View ${servers.length} mutual servers`} onClick={event=>{
    event.stopPropagation();
    if(mobile)setOpen(true);
    else window.dispatchEvent(new CustomEvent('mooted-open-full-profile',{detail:{member:member||{id:userId},community,roles,initialTab:'communities'}}));
   }}>
    <span className="mutual-server-icons" aria-hidden="true">{servers.slice(0,3).map(server=><i key={server.id}>{server.iconUrl?<img src={server.iconUrl} alt=""/>:server.name.slice(0,2).toUpperCase()}</i>)}</span>
    <span>{servers.length} Mutual {servers.length===1?'Server':'Servers'}</span>
    {mobile&&<ChevronRight size={16} aria-hidden="true"/>}
   </button>
  </section>
  {mobile&&open&&<MobileAppSheet title="Mutual servers" kind="mutual-servers" onClose={()=>setOpen(false)}>
   <MutualServerList servers={servers} onOpen={server=>{
    setOpen(false);
    void dismissMobileSheets(()=>openServer(server.id));
   }}/>
  </MobileAppSheet>}
 </>;
}
