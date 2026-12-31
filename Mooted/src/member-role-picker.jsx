import React from 'react'
import {RoleIcon,RoleMark} from './role-icon.jsx';
import {createPortal} from 'react-dom'
import {Plus,Search} from 'lucide-react'
import {roleMenuPosition} from './role-menu-position.js'
import {isOwnBotRole,OWN_BOT_ROLE_HINT} from './own-bot-role.js'
import './member-role-picker.css'

const PHONE_QUERY='(max-width:767px), (max-width:1023px) and (pointer:coarse)';
const isPhone=()=>typeof window!=='undefined'&&typeof window.matchMedia==='function'&&window.matchMedia(PHONE_QUERY).matches;
export function MemberRolePicker({member,roles,communityId,canManage,reload}){
  const [open,setOpen]=React.useState(false),[query,setQuery]=React.useState(''),[saving,setSaving]=React.useState(false),[error,setError]=React.useState(''),[box,setBox]=React.useState(null)
  const trigger=React.useRef(null),menu=React.useRef(null)
  React.useEffect(()=>{if(!canManage)setOpen(false)},[canManage]);
  const sorted=roles.filter(role=>role.name!=='@everyone').sort((a,b)=>b.position-a.position)
  const first=sorted.find(role=>member.roleIds.includes(role.id))
  React.useEffect(()=>{
    if(!open)return
    const phone=isPhone()
    const dismiss=event=>{if(!trigger.current?.contains(event.target)&&!menu.current?.contains(event.target))setOpen(false)}
    const key=event=>{if(event.key==='Escape'){event.stopPropagation();setOpen(false);trigger.current?.focus()}}
    const close=event=>{if(event?.type==='scroll'&&(phone||menu.current?.hasAttribute('data-phone-popup')||menu.current?.contains(event.target)))return;setOpen(false)}
    document.addEventListener('pointerdown',dismiss);document.addEventListener('mousedown',dismiss);document.addEventListener('keydown',key)
    // On a phone the menu is a fixed bottom sheet, so scrolling the profile or the keyboard resizing the view must not
    // dismiss it. Desktop keeps closing the floating menu when the page moves under it.
    if(!phone){window.addEventListener('resize',close);window.addEventListener('scroll',close,true)}
    return()=>{document.removeEventListener('pointerdown',dismiss);document.removeEventListener('mousedown',dismiss);document.removeEventListener('keydown',key);if(!phone){window.removeEventListener('resize',close);window.removeEventListener('scroll',close,true)}}
  },[open])
  const toggle=async(role,enabled)=>{
    if(saving||!canManage)return
    const roleIds=enabled?[...new Set([...member.roleIds,role.id])]:member.roleIds.filter(id=>id!==role.id)
    setSaving(true);setError('')
    try{
      const response=await fetch(`/api/communities/${communityId}/members/${member.id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({roleIds})})
      if(!response.ok)throw new Error((await response.json()).error||'Could not update roles.')
      await reload?.()
    }catch(reason){setError(reason.message)}finally{setSaving(false)}
  }
  return <span className="member-table-role-picker" onClick={event=>event.stopPropagation()}>
    {first?<span className="member-table-role-chip" title={first.name} data-role-id={first.id} data-role-name={first.name}><i style={{background:first.color||'#99aab5'}}/>{first.name}<RoleIcon role={first}/></span>:<span className="member-table-no-role">No roles</span>}
    {canManage&&<button ref={trigger} type="button" className="member-table-role-add" aria-label={`View ${member.displayName}'s roles`} title="Edit roles" aria-expanded={open} onClick={()=>{
      const rect=trigger.current.getBoundingClientRect()
      setBox(roleMenuPosition(rect,sorted.length,window.innerWidth,window.innerHeight,Boolean(trigger.current.closest('.community-member-profile,.full-profile-modal'))))
      setQuery('');setOpen(value=>!value)
    }}><Plus/></button>}
    {canManage&&open&&box&&createPortal(<div ref={menu} className="member-table-role-menu" style={box} role="dialog" aria-label={`Roles for ${member.displayName}`} onClick={event=>event.stopPropagation()}>
      <label className="member-table-role-search"><Search/><input autoFocus={!isPhone()} value={query} onChange={event=>setQuery(event.target.value)} placeholder="Search roles"/></label>
      {sorted.filter(role=>role.name.toLowerCase().includes(query.toLowerCase())).map(role=><label className="member-table-role-option" key={role.id} data-role-id={role.id} data-role-name={role.name}><RoleMark role={role} colour={role.color||'#99aab5'}/><span>{role.name}</span><input type="checkbox" checked={member.roleIds.includes(role.id)} disabled={!canManage||saving||(isOwnBotRole(role,member)&&member.roleIds.includes(role.id))} title={isOwnBotRole(role,member)?OWN_BOT_ROLE_HINT:undefined} onChange={event=>toggle(role,event.target.checked)}/></label>)}
      {!sorted.length&&<p>No roles available.</p>}
      {error&&<p role="alert">{error}</p>}
    </div>,document.body)}
  </span>
}
