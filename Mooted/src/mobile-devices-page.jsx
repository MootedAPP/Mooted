import {confirmDeletion} from './channel-delete-confirm.jsx';
import React from 'react'
import {Monitor,Smartphone,X} from 'lucide-react'
import {deviceDescription} from './devices-panel.jsx'
import {useLiveEffect} from './live-updates.js'

const parseDate=value=>{
  if(!value)return null
  const date=new Date(value.includes('T')?value:`${value.replace(' ','T')}Z`)
  return Number.isNaN(date.getTime())?null:date
}

export function relativeDeviceTime(value,now=Date.now()){
  const date=parseDate(value)
  if(!date)return ''
  const seconds=Math.round((date.getTime()-now)/1000),absolute=Math.abs(seconds)
  const [unit,size]=absolute>=31536000?['year',31536000]:absolute>=2592000?['month',2592000]:absolute>=604800?['week',604800]:absolute>=86400?['day',86400]:absolute>=3600?['hour',3600]:absolute>=60?['minute',60]:['second',1]
  if(unit==='second')return 'Active now'
  return new Intl.RelativeTimeFormat(document.documentElement.lang||undefined,{numeric:'auto'}).format(Math.round(seconds/size),unit)
}

// "City, Region, GB" from the server becomes "City, Region, United Kingdom".
export function deviceLocation(value=''){
  const parts=String(value).split(',').map(part=>part.trim()).filter(Boolean)
  if(!parts.length)return ''
  const last=parts.at(-1)
  if(/^[A-Z]{2}$/.test(last)){
    try{parts[parts.length-1]=new Intl.DisplayNames([document.documentElement.lang||'en'],{type:'region'}).of(last)||last}catch{}
  }
  return parts.join(', ')
}

function DeviceRow({session,busy,onLogout}){
  const device=deviceDescription(session.userAgent||(session.current?navigator.userAgent:'')),Icon=device.mobile?Smartphone:Monitor
  const location=deviceLocation(session.location)
  const active=session.current?'':relativeDeviceTime(session.lastActiveAt||session.createdAt)
  return <div className="mobile-device-row">
    <span className="mobile-device-icon"><Icon aria-hidden="true"/></span>
    <div className="mobile-device-text">
      <b>{device.os} · {device.browser}</b>
      <span data-private="">{location||'Unknown location'}</span>
      {active&&<span>{active}</span>}
    </div>
    {!session.current&&<button type="button" className="mobile-device-logout" aria-label={`Log out ${device.os} · ${device.browser}`} disabled={busy} onClick={()=>onLogout(session.id)}><X aria-hidden="true"/></button>}
  </div>
}

export function MobileDevicesPage(){
  const [sessions,setSessions]=React.useState(null),[busy,setBusy]=React.useState(null),[error,setError]=React.useState('')
  useLiveEffect(()=>{
    let active=true
    fetch('/api/account/sessions').then(async response=>{if(!response.ok)throw new Error('Could not load devices.');return response.json()}).then(data=>{if(active){setSessions(data.sessions);setError('')}}).catch(reason=>{if(active)setError(reason.message)})
    return()=>{active=false}
  },[])
  // Only ever removes other sessions; this device stays signed in.
  const logout=async ids=>{
    setBusy(ids.length>1?'others':ids[0]);setError('')
    const results=await Promise.allSettled(ids.map(id=>fetch(`/api/account/sessions/${id}`,{method:'DELETE'}).then(response=>{if(!response.ok)throw new Error();return id})))
    const removed=new Set(results.filter(result=>result.status==='fulfilled').map(result=>result.value))
    setSessions(current=>current.filter(session=>!removed.has(session.id)))
    if(removed.size<ids.length)setError('Could not log out. Please try again.')
    setBusy(null)
  }
  const current=sessions?.filter(session=>session.current)||[],others=sessions?.filter(session=>!session.current)||[]
  return <div className="mobile-devices-page">
    <p>These are all the devices currently logged in to your Mooted account. You can log out of each one individually, or log out of all other devices at once.</p>
    <p>If you see a device you don’t recognise, log out of it and change your Mooted password straight away.</p>
    {error&&<p className="mobile-devices-error" role="alert">{error}</p>}
    {!sessions&&!error&&<p className="mobile-devices-loading">Loading devices…</p>}
    {sessions&&<>
      <h2>Current Device</h2>
      <div className="mobile-devices-card">{current.map(session=><DeviceRow key={session.id} session={session}/>)}</div>
      <h2>Other Devices</h2>
      {others.length
        ?<div className="mobile-devices-card">{others.map(session=><DeviceRow key={session.id} session={session} busy={busy!==null} onLogout={id=>logout([id])}/>)}</div>
        :<p className="mobile-devices-empty">No other devices are logged in.</p>}
      {others.length>0&&<button type="button" className="mobile-devices-logout-others" disabled={busy!==null} onClick={async()=>{if(await confirmDeletion({title:'Log out other devices',text:'Every other device will need to sign in again.',action:'Log out'}))logout(others.map(session=>session.id))}}>{busy==='others'?'Logging out…':'Log out all other devices'}</button>}
    </>}
  </div>
}
