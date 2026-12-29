import React from 'react';
import {ChevronRight,Search,Trash2,X} from 'lucide-react';
import './phone-server-settings.css';

// Server settings on phones: the same list as account settings (mobile-settings-menu.jsx). Desktop does not use this file.
export function PhoneServerSettingsMenu({groups,icons,fallback,onSelect,onClose,onDelete,hidden}){
 const [query,setQuery]=React.useState(''),needle=query.trim().toLowerCase();
 const shown=needle?groups.map(([label,items])=>[label,items.filter(([,title])=>title.toLowerCase().includes(needle))]).filter(([,items])=>items.length):groups;
 return <section className="mobile-settings-index" aria-label="Server settings" inert={hidden}>
  <header><button aria-label="Close server settings" onClick={onClose}><X/></button><h1>Server settings</h1></header>
  <div className="mobile-settings-index-body">
   <label className="mobile-settings-search"><Search aria-hidden="true"/><input type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search" aria-label="Search server settings" enterKeyHint="search"/></label>
   {shown.map(([label,items])=><section key={label}><h2>{label}</h2><div className="mobile-settings-group">{items.map(([id,title])=>{const Icon=icons[id]||fallback;return <button key={id} data-mobile-open-content={id==='members'||undefined} onClick={()=>onSelect(id)}><span className="mobile-settings-row-icon"><Icon aria-hidden="true"/></span><span className="mobile-settings-row-label">{title}</span><ChevronRight className="mobile-settings-row-chevron" aria-hidden="true"/></button>})}</div></section>)}
   {!shown.length&&<p className="mobile-settings-no-results">No settings found</p>}
   {onDelete&&!needle&&<button className="mobile-settings-signout pss-delete" onClick={onDelete}><Trash2 aria-hidden="true"/>Delete community</button>}
  </div>
 </section>;
}
