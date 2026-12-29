import React from 'react'
import {createPortal} from 'react-dom'
import {Crown} from 'lucide-react'

export default function OwnerCrown({type='community'}){
  const [position,setPosition]=React.useState(null)
  const label=type==='group'?'Group owner':'Community owner'
  const show=event=>{
    const rect=event.currentTarget.getBoundingClientRect()
    setPosition({left:rect.left+rect.width/2,top:rect.top-9})
  }
  return <>
    <span className="owner-crown-badge" aria-label={label} tabIndex="0" onMouseEnter={show} onMouseLeave={()=>setPosition(null)} onFocus={show} onBlur={()=>setPosition(null)}><Crown/></span>
    {position&&createPortal(<span className="owner-crown-tooltip" role="tooltip" style={position}>{label}</span>,document.body)}
  </>
}
