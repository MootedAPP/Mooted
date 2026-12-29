import React from 'react';
import {createPortal} from 'react-dom';
export function ProfileSinceIcon({className,label,children}){
 const [position,setPosition]=React.useState(null);
 const show=event=>{const rect=event.currentTarget.getBoundingClientRect();setPosition({left:Math.max(60,Math.min(window.innerWidth-60,rect.left+rect.width/2)),top:rect.top-8})};
 return <><i className={className} tabIndex={0} aria-label={label} onMouseEnter={show} onMouseLeave={()=>setPosition(null)} onFocus={show} onBlur={()=>setPosition(null)}>{children}</i>{position&&createPortal(<span className="profile-since-tooltip" role="tooltip" style={position}>{label}</span>,document.body)}</>;
}
