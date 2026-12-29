import React from 'react';
import {createPortal} from 'react-dom';
import {Star,Copy} from 'lucide-react';
export function EmojiFavouriteMenu({menu,favourite,onClose,onToggle}){
 const ref=React.useRef(null);
 React.useEffect(()=>{ref.current?.querySelector('button')?.focus();const outside=event=>{if(!ref.current?.contains(event.target))onClose()};const key=event=>{if(event.key==='Escape'){event.stopPropagation();onClose()}};document.addEventListener('pointerdown',outside,true);document.addEventListener('keydown',key,true);window.addEventListener('resize',onClose);return()=>{document.removeEventListener('pointerdown',outside,true);document.removeEventListener('keydown',key,true);window.removeEventListener('resize',onClose)}},[onClose]);
 return createPortal(<div ref={ref} className="emoji-favourite-menu" role="menu" aria-label="Emoji actions" onPointerDown={event=>event.stopPropagation()} onMouseDown={event=>event.stopPropagation()} onClick={event=>event.stopPropagation()} onContextMenu={event=>{event.preventDefault();event.stopPropagation()}} style={{left:Math.max(8,Math.min(menu.x,window.innerWidth-228)),top:Math.max(8,Math.min(menu.y,window.innerHeight-108))}}><button type="button" role="menuitem" onClick={onToggle}><Star/>{favourite?'Unfavourite Emoji':'Favourite Emoji'}</button><button type="button" role="menuitem" onClick={async()=>{try{await navigator.clipboard.writeText(menu.item.token);onClose()}catch{window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:'Could not copy emoji.',tone:'warning'}}))}}}><Copy/>Copy Emoji</button></div>,document.body);
}
