import React from 'react';
import {createPortal} from 'react-dom';
import {ArrowLeft,Trash2,TriangleAlert,X} from 'lucide-react';
import {prefersReducedMotion} from './motion-preference.js';
import './channel-settings.css';

// The window around channel and category settings: a side column, a titled page, and a bar while something is unsaved.
// On phones the side column and the page are separate screens.
export function SettingsShell({label,icon,name,tabs,tab,onTab,title,dirty,saving,error,canSave=true,onSave,onReset,onDelete,deleteLabel,onClose,children}){
 const shade=React.useRef(null),dialog=React.useRef(null),body=React.useRef(null),[page,setPage]=React.useState(false),[leaving,setLeaving]=React.useState(false);
 const leave=()=>{
  const node=shade.current;if(!node||prefersReducedMotion()){onClose();return}
  if(node.dataset.closing)return;node.dataset.closing='1';
  let done=false;const finish=()=>{if(!done){done=true;onClose()}};
  node.animate([{opacity:1},{opacity:0}],{duration:150,easing:'ease-in',fill:'forwards'}).finished.then(finish,finish);setTimeout(finish,260);
 };
 const close=()=>{if(dirty){setPage(true);setLeaving(true)}else leave()};
 React.useEffect(()=>{if(!dirty)setLeaving(false)},[dirty]);
 React.useEffect(()=>{dialog.current?.focus({preventScroll:true})},[]);
 React.useEffect(()=>{body.current?.scrollTo(0,0)},[tab,title]);
 // Listens first, so an open menu, picker or question on top still gets Escape for itself.
 React.useEffect(()=>{const key=event=>{if(event.key!=='Escape'||document.querySelector('.chset-picker-shade,.channel-delete-confirm-layer,.mooted-select-menu'))return;event.preventDefault();close()};window.addEventListener('keydown',key,true);return()=>window.removeEventListener('keydown',key,true)});
 const open=id=>{onTab(id);setPage(true)};
 return createPortal(<div ref={shade} className="chset chset-shade" onMouseDown={event=>{if(event.target===event.currentTarget)close()}}>
  <div ref={dialog} className={`chset-window${page?' page-open':''}`} role="dialog" aria-modal="true" aria-label={`${label}: ${name}`} tabIndex={-1}>
   <aside>
    <header>{icon}<b title={name}>{name}</b><button type="button" className="chset-icon-button chset-phone" aria-label="Close" onClick={close}><X/></button></header>
    <nav aria-label={label}>{tabs.map(({id,label:text,icon:Icon})=><button type="button" key={id} className={`chset-nav${id===tab?' active':''}`} aria-current={id===tab?'page':undefined} onClick={()=>open(id)}><Icon/><span>{text}</span></button>)}{onDelete&&<button type="button" className="chset-nav danger" onClick={onDelete}><Trash2/><span>{deleteLabel}</span></button>}</nav>
   </aside>
   <main>
    <header><button type="button" className="chset-icon-button chset-phone" aria-label="Back" onClick={()=>setPage(false)}><ArrowLeft/></button><h1>{title}</h1><button type="button" className="chset-icon-button" aria-label={`Close ${label.toLowerCase()}`} onClick={close}><X/></button></header>
    <div className="chset-body" ref={body}><div className="chset-page">{children}</div></div>
    {(dirty||error)&&<div className={`chset-bar${leaving?' ask':''}`} role={error||leaving?'alert':'status'}><span>{error?<><TriangleAlert/>{error}</>:leaving?'Save your changes before you close?':'You have unsaved changes.'}</span>{dirty&&<><button type="button" className="chset-button" disabled={saving} onClick={()=>{onReset();if(leaving)leave()}}>{leaving?'Close without saving':'Undo'}</button><button type="button" className="chset-button primary" disabled={saving||!canSave} onClick={async()=>{if(await onSave()&&leaving)leave()}}>{saving?'Saving…':'Save changes'}</button></>}</div>}
   </main>
  </div>
 </div>,document.body);
}
