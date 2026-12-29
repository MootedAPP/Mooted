import React from 'react'
import {createPortal} from 'react-dom'
import './verified-badge.css'

const copy={
  verified:{src:'/verified-community-badge.png',title:'Verified community',text:'This community has been officially verified by Mooted.'},
  discoverable:{src:'/discoverable-community-badge.png',title:'Discoverable community',text:'This community is listed in Mooted Discovery.'}
}

export function CommunityBadge({kind='verified',className}){
  const [position,setPosition]=React.useState(null)
  const info=copy[kind]||copy.verified
  const show=event=>{
    const rect=event.currentTarget.getBoundingClientRect()
    setPosition({left:Math.max(130,Math.min(rect.left+rect.width/2,innerWidth-130)),top:rect.top-9})
  }
  const hide=()=>setPosition(null)
  return <>
    <img className={className} src={info.src} alt={info.title} aria-label={`${info.title}: ${info.text}`} tabIndex={0} draggable={false} onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide}/>
    {position&&createPortal(<span className="verified-badge-tooltip" role="tooltip" style={position}><b>{info.title}</b><small>{info.text}</small></span>,document.body)}
  </>
}
