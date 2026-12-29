import React from 'react'
import {createPortal} from 'react-dom'
import {Check,X} from 'lucide-react'
import {AvatarImage} from './animated-media.jsx'

// Confirmation modal for handing a community to another member (members page ⋮ menu, owner only).
// Styled in b2-ownership.css; on phones mobile-sheet-motion.js turns the shade into a bottom sheet.
export function TransferOwnershipModal({community,member,onClose,onTransferred}){
  const [acknowledged,setAcknowledged]=React.useState(false),[busy,setBusy]=React.useState(false),[error,setError]=React.useState('')
  // Owners with two-factor authentication confirm the transfer with a current code; the server asks for it (TWO_FACTOR_REQUIRED).
  const [needsCode,setNeedsCode]=React.useState(false),[code,setCode]=React.useState('')
  const name=member.username||member.displayName||'this member'
  React.useEffect(()=>{
    const key=event=>{if(event.key==='Escape'&&!busy){event.stopPropagation();onClose()}}
    document.addEventListener('keydown',key)
    return()=>document.removeEventListener('keydown',key)
  },[busy,onClose])
  const confirm=async()=>{
    if(!acknowledged||busy)return
    setBusy(true);setError('')
    try{
      const response=await fetch(`/api/communities/${community.id}/transfer-ownership`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({userId:member.id,...(needsCode?{totpCode:code}:{})})})
      if(!response.ok){
        const data=await response.json().catch(()=>({}))
        if(data.code==='TWO_FACTOR_REQUIRED'&&!needsCode){setNeedsCode(true);setBusy(false);return}
        throw new Error(data.error||'Could not transfer ownership.')
      }
      onClose()
      window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:'Ownership transferred',message:`${name} now owns ${community.name}.`,tone:'success'}}))
      await onTransferred?.()
    }catch(reason){setError(reason.message||'Could not transfer ownership.');setBusy(false)}
  }
  const initials=String(community.name||'?').trim().slice(0,2).toUpperCase()
  const avatarFallback=(member.displayName||member.username||'?')[0].toUpperCase()
  return createPortal(<div className="transfer-ownership-shade" onMouseDown={event=>{if(event.target===event.currentTarget&&!busy)onClose()}}>
    <section className="transfer-ownership-dialog" role="dialog" aria-modal="true" aria-labelledby="transfer-ownership-title">
      <header>
        <h2 id="transfer-ownership-title">Transfer Ownership</h2>
        <button type="button" aria-label="Close" disabled={busy} onClick={onClose}><X/></button>
      </header>
      <p className="transfer-ownership-copy">This will transfer ownership of <b>{community.name}</b> to <b>{name}</b>. This cannot be undone!</p>
      <div className="transfer-ownership-graphic" aria-hidden="true">
        <svg className="transfer-ownership-arrow" viewBox="0 0 136 22" width="136" height="22">
          <path d="M40 21V3h56v16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="4 3"/>
          <path d="M92 15.5 96 19.5 100 15.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        <span className="transfer-ownership-server">{community.iconUrl?<img src={community.iconUrl} alt=""/>:<span>{initials}</span>}</span>
        <span className="transfer-ownership-user">{member.avatarUrl?<AvatarImage src={member.avatarUrl} alt=""/>:<span>{avatarFallback}</span>}</span>
      </div>
      <label className="transfer-ownership-ack">
        <input type="checkbox" checked={acknowledged} disabled={busy} onChange={event=>setAcknowledged(event.target.checked)}/>
        <i aria-hidden="true">{acknowledged&&<Check/>}</i>
        <span>I acknowledge that by transferring ownership of this server to <b>{name}</b>, it officially belongs to them.</span>
      </label>
      {needsCode&&<label className="transfer-ownership-code">
        Two-factor authentication code
        <input autoFocus value={code} disabled={busy} onChange={event=>setCode(event.target.value.replace(/\D/g,'').slice(0,6))} inputMode="numeric" autoComplete="one-time-code" placeholder="000000" maxLength="6"/>
      </label>}
      {error&&<div className="server-dialog-error transfer-ownership-error" role="alert">{error}</div>}
      <footer>
        <button type="button" className="transfer-ownership-cancel" disabled={busy} onClick={onClose}>Cancel</button>
        <button type="button" className="transfer-ownership-confirm" disabled={!acknowledged||busy||needsCode&&code.length!==6} onClick={confirm}>{busy?'Transferring…':'Transfer Ownership'}</button>
      </footer>
    </section>
  </div>,document.body)
}
