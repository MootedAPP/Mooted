import React from 'react';
import {createPortal} from 'react-dom';

export function ServerStatusBadge({community}){
 const [position,setPosition]=React.useState(null),id=React.useId();
 const show=event=>{const r=event.currentTarget.getBoundingClientRect();const left=Math.max(8,Math.min(r.left+r.width/2-98,window.innerWidth-204));setPosition({left,top:r.bottom+10,arrow:r.left+r.width/2-left})};
 const hide=()=>setPosition(null);
 React.useEffect(()=>{if(!position)return;window.addEventListener('scroll',hide,true);window.addEventListener('resize',hide);return()=>{window.removeEventListener('scroll',hide,true);window.removeEventListener('resize',hide)}},[position]);
 const verified=!!community.verified,discoverable=!!community.discoverable;
 // Verified wins over Discoverable, which then shows as a small tag in the tooltip.
 const kind=verified?'verified':'discoverable';
 const info={verified:['Verified Server','/verified-community-badge.png','This is an officially verified server.'],discoverable:['Discoverable Server','/discoverable-community-badge.png','Anyone can join this server.']}[kind];
 const tags=[discoverable&&kind!=='discoverable'&&'Discoverable'].filter(Boolean);
 return <><span className="server-status-badge" tabIndex={0} aria-label={info[0]} aria-describedby={position?id:undefined} onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide} onKeyDown={event=>{if(event.key==='Escape')hide()}}><img src={info[1]} alt=""/></span>{position&&createPortal(<div id={id} role="tooltip" className="server-status-tooltip" style={{left:position.left,top:position.top,'--status-arrow':`${position.arrow}px`}}><strong>{info[0]}</strong>{tags.map(tag=><span key={tag}>{tag}</span>)}<p>{info[2]}</p></div>,document.body)}</>;
}
