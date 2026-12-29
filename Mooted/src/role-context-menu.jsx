import React from 'react';
import {createPortal} from 'react-dom';
import {Snowflake} from 'lucide-react';
import {developerMode} from './developer-mode.js';

// Right-click any element that carries data-role-id (profile role chips, role pills, role lists)
// to copy the role's ID.
export function RoleContextMenu(){
  const [menu,setMenu]=React.useState(null);
  React.useEffect(()=>{
    const open=event=>{
      const target=event.target.closest?.('[data-role-id]');
      if(!target||!developerMode())return;// the menu only holds "Copy Role ID", a developer item
      event.preventDefault();event.stopPropagation();
      const width=180,height=44;
      setMenu({id:target.getAttribute('data-role-id'),name:target.getAttribute('data-role-name')||'',left:Math.min(event.clientX,window.innerWidth-width-8),top:Math.min(event.clientY,window.innerHeight-height-8)});
    };
    document.addEventListener('contextmenu',open,true);
    return()=>document.removeEventListener('contextmenu',open,true);
  },[]);
  React.useEffect(()=>{
    if(!menu)return;
    const close=event=>{if(!event.target.closest?.('.role-context-menu'))setMenu(null)};
    const key=event=>{if(event.key==='Escape')setMenu(null)};
    document.addEventListener('mousedown',close,true);document.addEventListener('keydown',key);window.addEventListener('blur',()=>setMenu(null),{once:true});window.addEventListener('resize',close);
    return()=>{document.removeEventListener('mousedown',close,true);document.removeEventListener('keydown',key);window.removeEventListener('resize',close)};
  },[menu]);
  if(!menu)return null;
  const copy=async()=>{
    try{await navigator.clipboard?.writeText(String(menu.id))}catch{}
    setMenu(null);
    window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:'Role ID copied',message:menu.name?`${menu.name} · ${menu.id}`:String(menu.id),tone:'success'}}));
  };
  return createPortal(<div className="server-context-menu role-context-menu" role="menu" style={{position:'fixed',left:menu.left,top:menu.top,zIndex:1000700}} onMouseDown={event=>event.stopPropagation()}>
    <button type="button" role="menuitem" onClick={copy}><Snowflake/>Copy Role ID</button>
  </div>,document.body);
}
