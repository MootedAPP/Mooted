import React from 'react'
import {RoleMark} from './role-icon.jsx';
import {createPortal} from 'react-dom'
import {Check,ChevronRight,Crown,Pencil,Snowflake,UserRound} from 'lucide-react'
import {developerMode} from './developer-mode.js'
import {isOwnBotRole,OWN_BOT_ROLE_HINT} from './own-bot-role.js'
import {TransferOwnershipModal} from './transfer-ownership-modal.jsx'

// Small anchored popover used by the members table (row actions, column filters, sort).
export function AnchoredMenu({anchor,onClose,className='',children,align='right',width=220}){
  const ref=React.useRef(null)
  React.useEffect(()=>{
    const down=event=>{if(!ref.current?.contains(event.target)&&!anchor?.contains?.(event.target))onClose()}
    const key=event=>{if(event.key==='Escape'){event.stopPropagation();onClose()}}
    const close=event=>{if(event?.type==='scroll'&&ref.current?.contains(event.target))return;onClose()}
    document.addEventListener('mousedown',down);document.addEventListener('keydown',key)
    window.addEventListener('resize',close);window.addEventListener('scroll',close,true)
    return()=>{document.removeEventListener('mousedown',down);document.removeEventListener('keydown',key);window.removeEventListener('resize',close);window.removeEventListener('scroll',close,true)}
  },[anchor,onClose])
  if(!anchor)return null
  const rect=anchor.getBoundingClientRect()
  const left=Math.max(8,Math.min(window.innerWidth-width-8,align==='right'?rect.right-width:rect.left))
  const below=rect.bottom+6,maxHeight=Math.max(160,window.innerHeight-below-12)
  const style=maxHeight<220?{left,bottom:window.innerHeight-rect.top+6,width}:{left,top:below,width,maxHeight}
  return createPortal(<div ref={ref} className={`members-popover ${className}`} style={style} role="menu" onClick={event=>event.stopPropagation()}>{children}</div>,document.body)
}

export function MemberRowMenu({member,roles,community,permissions,currentUserId,onViewProfile,reload}){
  const [anchor,setAnchor]=React.useState(null),[rolesOpen,setRolesOpen]=React.useState(false),[saving,setSaving]=React.useState(false),[transferOpen,setTransferOpen]=React.useState(false)
  const close=React.useCallback(()=>{setAnchor(null);setRolesOpen(false)},[])
  const self=String(member.id)===String(currentUserId)
  const canNick=community.owner||permissions?.manageNicknames||(self&&permissions?.changeNickname!==false)
  const canRoles=Boolean(community.owner||permissions?.manageRoles)
  // Only the server owner may hand the server over, never to themselves or to a bot.
  const canTransfer=Boolean(community.owner)&&!self&&!member.bot
  const sorted=(roles||[]).filter(role=>role.name!=='@everyone').sort((a,b)=>b.position-a.position)
  const memberRoles=(member.roleIds||[]).map(String)
  const toggleRole=async role=>{
    if(saving)return
    const has=memberRoles.includes(String(role.id))
    const roleIds=has?member.roleIds.filter(id=>String(id)!==String(role.id)):[...new Set([...(member.roleIds||[]),role.id])]
    setSaving(true)
    try{
      const response=await fetch(`/api/communities/${community.id}/members/${member.id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({roleIds})})
      if(!response.ok)throw new Error((await response.json().catch(()=>({}))).error||'Could not update roles.')
      await reload?.()
    }catch(reason){window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:'Could not update roles',message:reason.message,tone:'warning'}}))}
    finally{setSaving(false)}
  }
  const copyId=async()=>{
    close()
    try{await navigator.clipboard.writeText(String(member.publicId||member.id));window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:'User ID copied',tone:'success'}}))}catch{}
  }
  return <>
    <button type="button" className={`member-row-kebab${anchor?' open':''}`} aria-label={`Actions for ${member.displayName}`} aria-haspopup="menu" aria-expanded={Boolean(anchor)} onClick={event=>{event.stopPropagation();const target=event.currentTarget;setRolesOpen(false);setAnchor(current=>current?null:target)}}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg>
    </button>
    {anchor&&<AnchoredMenu anchor={anchor} onClose={close} className="member-row-menu" width={230}>
      <button type="button" role="menuitem" onClick={event=>{close();onViewProfile(event,anchor)}}><span>View profile</span><UserRound/></button>
      {canNick&&<button type="button" role="menuitem" onClick={()=>{close();window.dispatchEvent(new CustomEvent('member-action',{detail:{type:'nickname',member,community}}))}}><span>Change nickname</span><Pencil/></button>}
      {sorted.length>0&&<div className={`member-row-submenu${rolesOpen?' open':''}`} onMouseEnter={()=>setRolesOpen(true)} onMouseLeave={()=>setRolesOpen(false)}>
        <button type="button" role="menuitem" aria-haspopup="menu" aria-expanded={rolesOpen} onClick={()=>setRolesOpen(value=>!value)}><span>Roles</span><ChevronRight/></button>
        {rolesOpen&&<div className={`members-popover member-row-roles${canRoles?'':' read-only'}`} role="menu" aria-label={canRoles?'Edit roles':'Roles (view only)'}>
          {sorted.map(role=>{const on=memberRoles.includes(String(role.id)),locked=on&&isOwnBotRole(role,member);return <button type="button" role="menuitemcheckbox" aria-checked={on} aria-disabled={!canRoles} key={role.id} disabled={saving||!canRoles||locked} title={locked?OWN_BOT_ROLE_HINT:canRoles?undefined:'You need the Manage Roles permission to change roles'} onClick={()=>canRoles&&toggleRole(role)}><RoleMark role={role} colour={role.color&&role.color!=='#ffffff'?role.color:'#b9b5c0'}/><span>{role.name}</span><b className={on?'checked':''}>{on&&<Check/>}</b></button>})}
        </div>}
      </div>}
      {canTransfer&&<button type="button" role="menuitem" className="member-row-transfer" onClick={()=>{close();setTransferOpen(true)}}><span>Transfer Ownership</span><Crown/></button>}
      {developerMode()&&<button type="button" role="menuitem" onClick={copyId}><span>Copy user ID</span><Snowflake/></button>}
    </AnchoredMenu>}
    {transferOpen&&canTransfer&&<TransferOwnershipModal community={community} member={member} onClose={()=>setTransferOpen(false)} onTransferred={reload}/>}
  </>
}
