import React from 'react'
import {createPortal} from 'react-dom'
import {ArrowLeft,Monitor,Smartphone,X} from 'lucide-react'
import {useLiveEffect} from './live-updates.js'

export function deviceDescription(agent=''){
  const os=/Android/i.test(agent)?'Android':/iPhone|iPad|iPod/i.test(agent)?'iOS':/Windows/i.test(agent)?'Windows':/Macintosh|Mac OS/i.test(agent)?'Mac OS':/Linux/i.test(agent)?'Linux':'Unknown device'
  const browser=/Edg\//.test(agent)?'Edge':/OPR\//.test(agent)?'Opera':/Firefox|FxiOS/.test(agent)?'Firefox':/Chrome|CriOS/.test(agent)?'Chrome':/Safari/.test(agent)?'Safari':'Mooted Web'
  return {os,browser,mobile:['Android','iOS'].includes(os)}
}

export function DevicesPanel({initialSessions,onClose,onSignedOut}){
  const [sessions,setSessions]=React.useState(initialSessions),[busy,setBusy]=React.useState(null),[error,setError]=React.useState('')
  useLiveEffect(()=>{
    let active=true
    fetch('/api/account/sessions').then(async response=>{if(!response.ok)throw new Error('Could not load devices.');return response.json()}).then(data=>{if(active)setSessions(data.sessions)}).catch(reason=>{if(active)setError(reason.message)})
    return()=>{active=false}
  },[])
  React.useEffect(()=>{const escape=event=>{if(event.key==='Escape'){event.stopPropagation();onClose()}};window.addEventListener('keydown',escape,true);return()=>window.removeEventListener('keydown',escape,true)},[onClose])
  const logout=async id=>{
    setBusy(id);setError('')
    try{
      const response=await fetch(`/api/account/sessions${id==='all'?'':`/${id}`}`,{method:'DELETE'})
      if(!response.ok)throw new Error('Could not log out. Please try again.')
      if(id==='all')onSignedOut()
      else setSessions(current=>current.filter(session=>session.id!==id))
    }catch(reason){setError(reason.message)}finally{setBusy(null)}
  }
  const row=session=>{
    const device=deviceDescription(session.userAgent||(session.current?navigator.userAgent:'')),Icon=device.mobile?Smartphone:Monitor
    const date=new Date(session.createdAt.includes('T')?session.createdAt:`${session.createdAt.replace(' ','T')}Z`)
    return <div className="device-entry" key={session.id}><span className="device-entry-icon"><Icon/></span><div><b>{device.os}</b><span> · {device.browser}</span><small>Signed in {date.toLocaleString()}</small></div>{!session.current&&<button type="button" aria-label={`Log out ${device.os} device`} title="Log out device" disabled={busy!==null} onClick={()=>logout(session.id)}><X/></button>}</div>
  }
  return createPortal(<div className="settings-popout-layer"><div className="username-modal-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)onClose()}}><section className="devices-panel" role="dialog" aria-modal="true" aria-label="Logged-in Devices">
    <header><button type="button" onClick={onClose} aria-label="Back to Account"><ArrowLeft/></button><span>Account</span><span>/</span><b>Logged-in Devices</b><button type="button" onClick={onClose} aria-label="Close devices"><X/></button></header>
    <main><p>These are all the devices currently logged in with your Mooted account. Log out of devices you don’t recognise.</p><h3>Current Device</h3>{sessions.filter(session=>session.current).map(row)}<h3>Other Devices</h3>{sessions.filter(session=>!session.current).map(row)}{!sessions.some(session=>!session.current)&&<p className="devices-empty">No other devices are logged in.</p>}
    {error&&<p className="devices-error" role="alert">{error}</p>}<footer><b>Log out of all known devices</b><p>You’ll have to log back in on all logged-out devices, including this one.</p><button type="button" disabled={busy!==null} onClick={()=>logout('all')}>{busy==='all'?'Logging out…':'Log Out All Known Devices'}</button></footer></main>
  </section></div></div>,document.body)
}
