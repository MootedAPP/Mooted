import React from 'react';
import {prefersReducedMotion} from './motion-preference.js';
import {ChevronRight,LogOut,Search,X} from 'lucide-react';
import {MobileSettingsResults} from './settings-search.jsx';

// Slides the fullscreen mobile settings page down before closing it.
export function dismissMobileSettingsSheet(onClose){
 const sheet=document.querySelector('.mobile-app-sheet-settings'),shade=sheet?.parentElement;
 // The close animation is done here, so mobile-sheet-motion.js must not add its own closing copy.
 sheet?.setAttribute('data-m3-dismissed','');shade?.setAttribute('data-m3-dismissed','');
 if(!sheet?.animate||prefersReducedMotion()){onClose();return}
 if(sheet.dataset.closing)return;
 sheet.dataset.closing='true';
 let closed=false;const finish=()=>{if(!closed){closed=true;onClose()}};
 sheet.animate([{transform:'translateY(0)'},{transform:'translateY(100%)'}],{duration:220,easing:'cubic-bezier(.4,0,1,1)',fill:'forwards'}).finished.then(finish,finish);
 shade?.animate([{backgroundColor:getComputedStyle(shade).backgroundColor},{backgroundColor:'rgba(0,0,0,0)'}],{duration:220,fill:'forwards'});
 setTimeout(finish,320); // a paused animation must not keep the sheet open
}

export function MobileSettingsMenu({groups,results=null,onOpenResult,query='',onQuery,onSelect,onClose,onLogout,hidden=false}){
 const [busy,setBusy]=React.useState(false),[error,setError]=React.useState('');
 async function logout(){if(busy)return;setBusy(true);try{await onLogout()}catch(reason){setError(reason.message||'Could not sign out.');setBusy(false)}}
 return <section className="mobile-settings-index" aria-label="Mobile settings" inert={hidden}>
  <header><button aria-label="Close settings" onClick={onClose}><X/></button><h1>Settings</h1></header>
  <div className="mobile-settings-index-body">
   <label className="mobile-settings-search"><Search aria-hidden="true"/><input type="search" value={query} onChange={event=>onQuery?.(event.target.value)} placeholder="Search" aria-label="Search settings" enterKeyHint="search"/></label>
   {results?<MobileSettingsResults results={results} onOpen={onOpenResult}/>:groups.map(([label,items])=>items.length?<section key={label}><h2>{label}</h2><div className="mobile-settings-group">{items.map(([id,title,Icon])=><button key={id} onClick={()=>onSelect(id)}><span className="mobile-settings-row-icon"><Icon aria-hidden="true"/></span><span className="mobile-settings-row-label">{title}</span><ChevronRight className="mobile-settings-row-chevron" aria-hidden="true"/></button>)}</div></section>:null)}
   {!query&&<><button className="mobile-settings-signout" disabled={busy} onClick={logout}><LogOut/>{busy?'Signing out…':'Sign out'}</button>
   {error&&<p role="alert">{error}</p>}<small className="mobile-settings-version">Mooted · Web</small></>}
  </div>
 </section>;
}
