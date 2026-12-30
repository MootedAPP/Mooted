import React from 'react';
import {LogOut,Users,ArrowLeft} from 'lucide-react';
import {AccountSwitcher} from './account-switcher.jsx';
import {notifyAccountChange} from './account-changes.js';
import {deviceChats} from './device-chat-cache.js';

export function DeveloperAccountMenu({user}){
 const [open,setOpen]=React.useState(false),[switching,setSwitching]=React.useState(false),[busy,setBusy]=React.useState(false),[error,setError]=React.useState('');
 const root=React.useRef(null),trigger=React.useRef(null);
 React.useEffect(()=>{if(!open)return;const outside=e=>{if(!root.current?.contains(e.target)&&!e.target.closest('.add-account-popup-shade'))setOpen(false)},key=e=>{if(e.key==='Escape'&&!document.querySelector('.add-account-popup')){setOpen(false);trigger.current?.focus()}};document.addEventListener('pointerdown',outside);document.addEventListener('keydown',key);root.current?.querySelector('.dev-account-popover button')?.focus();return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',key)}},[open]);
 const logout=async()=>{if(busy)return;setBusy(true);setError('');try{await deviceChats.clear(user.id);const response=await fetch('/api/logout',{method:'POST'});if(!response.ok)throw Error('Could not log out. Please try again.');notifyAccountChange();location.assign('/login?next='+encodeURIComponent(location.pathname))}catch(e){setError(e.message);setBusy(false)}};
 return <div className="dev-account-menu" ref={root}><button ref={trigger} type="button" className="dev-user" aria-label="Account options" aria-expanded={open} aria-controls="dev-account-popover" onClick={()=>{setOpen(!open);setSwitching(false);setError('')}}>{user.avatarUrl?<img src={user.avatarUrl} alt=""/>:user.displayName?.slice(0,1)}</button>{open&&<section id="dev-account-popover" className="dev-account-popover" aria-label="Your account"><header><strong>{user.displayName||user.username}</strong><small>{user.username}</small></header>{switching?<><button type="button" onClick={()=>setSwitching(false)}><ArrowLeft/>Back</button><AccountSwitcher user={user}/></>:<><button type="button" onClick={()=>setSwitching(true)}><Users/>Switch accounts</button><button type="button" disabled={busy} className="dev-account-logout" onClick={logout}><LogOut/>{busy?'Logging out…':'Log out'}</button></>}{error&&<p role="alert">{error}</p>}</section>}</div>;
}
