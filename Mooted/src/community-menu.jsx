import {dismissMobileSheets} from './mobile-sheet-dismiss.js';
import {useSheetDrag} from './use-sheet-drag.js';
import React from 'react';
import {createPortal} from 'react-dom';
import {Eye,BellOff,Bell,UserRoundPen,X} from 'lucide-react';

// Solid icons for the server dropdown (right-aligned, like the reference menus).
const MENU_ICON_PATHS={
  invite:'M9 3.5a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM1.5 20c0-4.1 3.4-7 7.5-7s7.5 2.9 7.5 7v1h-15v-1zM19 8h2v3h3v2h-3v3h-2v-3h-3v-2h3V8z',
  settings:'M19.14 12.94c.04-.3.06-.61.06-.94s-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96a7 7 0 0 0-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84a.48.48 0 0 0-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.49.49 0 0 0-.59.22L2.74 8.87a.48.48 0 0 0 .12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.49.49 0 0 0-.12-.61l-2.01-1.58zM12 15.6a3.6 3.6 0 1 1 0-7.2 3.6 3.6 0 0 1 0 7.2z',
  channel:'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm1 5h-2v4H7v2h4v4h2v-4h4v-2h-4V7z',
  category:'M20 6h-8l-2-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2zm-1 8h-3v3h-2v-3h-3v-2h3V9h2v3h3v2z',
  bell:'M12 22a2 2 0 0 0 2-2h-4a2 2 0 0 0 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4a1.5 1.5 0 0 0-3 0v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z',
  shield:'M12 1 3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z',
  flag:'M14.4 6 14 4H5v17h2v-7h5.6l.4 2h7V6h-5.6z',
  leave:'M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5-5-5zM4 5h8V3H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h8v-2H4V5z',
};
export function MenuIcon({name}){return <svg className="community-menu-icon" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d={MENU_ICON_PATHS[name]}/></svg>}

// Children of nested fragments get keys like ".1" again, so prefix them with their fragment's key to keep them unique.
const flattenActions=(children,prefix='')=>React.Children.toArray(children).flatMap(child=>child?.type===React.Fragment?flattenActions(child.props.children,prefix+child.key+'/'):[prefix&&React.isValidElement(child)?React.cloneElement(child,{key:prefix+child.key}):child]);
export function CommunityMenu({children,detail,userId,onClose,onProfile,onRefresh}){
 const [position,setPosition]=React.useState(null),[mobile,setMobile]=React.useState(false),[preferences,setPreferences]=React.useState(null),[busy,setBusy]=React.useState(false),[error,setError]=React.useState('');
 const sheet=React.useRef(null),start=React.useRef(null),closeRef=React.useRef(onClose);
 closeRef.current=onClose;
 const dismiss=React.useCallback(()=>dismissMobileSheets(()=>closeRef.current?.()),[]);
 const sheetDrag=useSheetDrag(".mobile-community-sheet",onClose);
 React.useLayoutEffect(()=>{
  const update=()=>{const phone=matchMedia('(max-width:767px), (max-width:1023px) and (pointer:coarse)').matches;setMobile(phone);const anchor=[...document.querySelectorAll('.server-scrolled-header,.community-name')].find(node=>node.getClientRects().length&&getComputedStyle(node).visibility!=='hidden');if(!anchor)return;const rect=anchor.getBoundingClientRect(),width=Math.min(330,window.innerWidth-24),top=Math.max(8,rect.bottom+6);setPosition({position:'fixed',left:Math.max(12,Math.min(rect.left,window.innerWidth-width-12)),top,bottom:'auto',width,transform:'none',boxSizing:'border-box',maxHeight:Math.max(40,window.innerHeight-top-12),overflowY:'auto',zIndex:1000050})};
  update();window.addEventListener('resize',update);return()=>window.removeEventListener('resize',update);
 },[]);
 React.useEffect(()=>{if(!mobile)return;let active=true;const previous=document.activeElement;sheet.current?.focus();const key=event=>{if(event.key==='Escape'){event.stopPropagation();dismiss()}if(event.key==='Tab'){const buttons=[...sheet.current.querySelectorAll('button:not(:disabled)')];if(!buttons.length)return;const first=buttons[0],last=buttons.at(-1);if(event.shiftKey&&(document.activeElement===first||document.activeElement===sheet.current)){event.preventDefault();last.focus()}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}}};window.addEventListener('keydown',key);fetch(`/api/communities/${detail.community.id}/preferences`).then(response=>response.ok?response.json():null).then(data=>{if(active&&data)setPreferences(data.preferences||{})}).catch(()=>{});return()=>{active=false;window.removeEventListener('keydown',key);previous?.focus?.()}},[mobile,detail?.community.id,dismiss]);
 async function action(type){if(busy)return;setBusy(true);setError('');try{const response=await fetch(`/api/communities/${detail.community.id}/${type==='read'?'read':'preferences'}`,type==='read'?{method:'PUT'}:{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({preferences:{...preferences,mute:!preferences?.mute}})});const data=await response.json();if(!response.ok)throw Error(data.error||'Could not update this community.');if(type==='read'){for(const read of data.reads||[]){if(userId){const key=`mooted:last-read:${userId}:${read.channelId}`;localStorage.setItem(key,String(read.messageId));localStorage.removeItem(key+':manual')}}window.dispatchEvent(new CustomEvent('mooted-community-marked-read',{detail:{communityId:detail.community.id}}))}await onRefresh?.();onClose?.()}catch(reason){setError(reason.message)}finally{setBusy(false)}}
 if(!position)return null;
 if(!mobile||!detail)return createPortal(<div className="community-dropdown community-dropdown-v2" style={position} role="menu">{children}</div>,document.body);
 const actions=flattenActions(children).filter(child=>child?.type==='button');
 const label=child=>React.Children.toArray(child.props.children).filter(value=>typeof value==='string').join('').trim();
 const invite=actions.filter(child=>label(child)==='Invite members'),preferencesActions=actions.filter(child=>['Notification settings','Privacy settings'].includes(label(child))),management=actions.filter(child=>['Community settings','Create channel','Create category'].includes(label(child))),other=actions.filter(child=>!invite.includes(child)&&!preferencesActions.includes(child)&&!management.includes(child));
 const members=detail.members||[],online=members.filter(member=>member.online&&member.status!=='invisible').length,total=detail.community.memberCount??members.length;
 const group=items=>items.length?<div className="mobile-community-action-group">{items}</div>:null;
 return createPortal(<div className="mobile-community-sheet-shade" onMouseDown={event=>{event.stopPropagation();if(event.target===event.currentTarget)dismiss()}}><section ref={sheet} tabIndex={-1} className="community-dropdown mobile-community-sheet" role="dialog" aria-modal="true" aria-label={`${detail.community.name} menu`}>
  <div className="mobile-community-sheet-grip" {...sheetDrag}><span/></div>
  <header className="mobile-community-sheet-identity"><div className="mobile-community-sheet-icon">{detail.community.iconUrl?<img src={detail.community.iconUrl} alt=""/>:detail.community.name.slice(0,1)}</div><div><h2>{detail.community.name}</h2><p><span><i/>{online.toLocaleString('en-GB')} online</span><span><i/>{Number(total).toLocaleString('en-GB')} members</span></p></div><button aria-label="Close server menu" onClick={dismiss}><X/></button></header>
  <div className="mobile-community-sheet-actions">
   {group([<button key="read" disabled={busy} onClick={()=>action('read')}><Eye/>Mark as read</button>,...invite])}
   {group([...preferencesActions,onProfile&&<button key="profile" onClick={onProfile}><UserRoundPen/>Edit community profile</button>].filter(Boolean))}
   {group([<button key="mute" disabled={busy||preferences===null} onClick={()=>action('mute')}>{preferences?.mute?<Bell/>:<BellOff/>}{preferences?.mute?'Unmute community':'Mute community'}</button>])}
   {group(management)}{group(other)}{error&&<p className="mobile-community-sheet-error" role="alert">{error}</p>}
  </div>
 </section></div>,document.body);
}

