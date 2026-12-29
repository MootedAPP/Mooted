import React from 'react'
import {ChevronDown,Copy,SquarePen,Trash2,Zap} from 'lucide-react'
import {localDate} from './local-date.js'
import './webhooks-view.css'

const createdLine=webhook=>{
  const date=localDate(webhook.createdAt).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})
  return webhook.creatorName?`Created by ${webhook.creatorName} on ${date}`:`Created on ${date}`
}

function WebhookAvatar({webhook,large=false}){
  return <span className={`webhook-card-avatar${large?' large':''}`}>{webhook.avatarUrl?<img src={webhook.avatarUrl} alt=""/>:<Zap/>}</span>
}

// Channel settings → Webhooks: one collapsible card per webhook.
export function WebhooksView({channel,detail,webhooks,setWebhooks,textChannels,busy,error,onCreate,onUpdate,onRemove,Select}){
  const [open,setOpen]=React.useState(()=>new Set(webhooks[0]?[webhooks[0].id]:[]))
  const [copied,setCopied]=React.useState(null),[uploading,setUploading]=React.useState(null),[localError,setLocalError]=React.useState('')
  const known=React.useRef(new Set(webhooks.map(hook=>hook.id)))
  React.useEffect(()=>{
    // Newly created webhooks open automatically.
    const fresh=webhooks.filter(hook=>!known.current.has(hook.id))
    webhooks.forEach(hook=>known.current.add(hook.id))
    if(fresh.length)setOpen(current=>new Set([...current,...fresh.map(hook=>hook.id)]))
  },[webhooks])
  const toggle=id=>setOpen(current=>{const next=new Set(current);next.has(id)?next.delete(id):next.add(id);return next})
  const copy=async webhook=>{try{await navigator.clipboard.writeText(webhook.url||`${location.origin}/api/webhooks/${webhook.token}`);setCopied(webhook.id);setTimeout(()=>setCopied(value=>value===webhook.id?null:value),1400)}catch{}}
  const upload=async(webhook,file)=>{
    if(!file)return
    setUploading(webhook.id);setLocalError('')
    const form=new FormData();form.append('avatar',file)
    const response=await fetch(`/api/communities/${detail.community.id}/webhooks/${webhook.id}/avatar`,{method:'POST',body:form})
    const data=await response.json().catch(()=>({}))
    setUploading(null)
    if(response.ok)setWebhooks(items=>items.map(item=>item.id===webhook.id?{...item,avatarUrl:data.avatarUrl}:item))
    else setLocalError(data.error||'Could not upload that image.')
  }
  return <section className="webhooks-view">
    <p>Manage incoming webhooks that can post messages into this channel.</p>
    <button type="button" className="webhooks-create" disabled={busy} onClick={onCreate}>{busy?'Creating…':'Create webhook'}</button>
    {(error||localError)&&<p className="community-error">{localError||error}</p>}
    {webhooks.length?<div className="webhook-cards">{webhooks.map(webhook=>{
      const expanded=open.has(webhook.id)
      return <article className={`webhook-card${expanded?' open':''}`} key={webhook.id}>
        <button type="button" className="webhook-card-head" aria-expanded={expanded} onClick={()=>toggle(webhook.id)}>
          <WebhookAvatar webhook={webhook}/>
          <span><b>{webhook.name}</b><small>{createdLine(webhook)}</small></span>
          <ChevronDown className="webhook-card-chevron"/>
        </button>
        {expanded&&<div className="webhook-card-body">
          <div className="webhook-card-avatar-column">
            <small>Avatar</small>
            <WebhookAvatar webhook={webhook} large/>
            <label className="webhook-upload">{uploading===webhook.id?'Uploading…':'Upload image'}<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" disabled={uploading===webhook.id} onChange={event=>{upload(webhook,event.target.files?.[0]);event.target.value=''}}/></label>
          </div>
          <div className="webhook-card-fields">
            <div className="webhook-card-row">
              <label>Name<input value={webhook.name} maxLength={80} onChange={event=>setWebhooks(items=>items.map(item=>item.id===webhook.id?{...item,name:event.target.value}:item))} onBlur={event=>onUpdate(webhook,{name:event.target.value})}/></label>
              <label>Channel<Select value={webhook.channelId} ariaLabel="Webhook channel" onChange={event=>onUpdate(webhook,{channelId:Number(event.target.value)})}>{textChannels.map(item=><option value={item.id} key={item.id}>{item.name}</option>)}</Select></label>
            </div>
            <label>Webhook URL<span className="webhook-url-wrap"><input className="webhook-url" data-private="" readOnly value={webhook.url||`${location.origin}/api/webhooks/${webhook.token}`} onFocus={event=>event.target.select()}/></span></label>
            <div className="webhook-card-actions">
              <button type="button" className="webhook-copy" onClick={()=>copy(webhook)}><Copy/>{copied===webhook.id?'Copied!':'Copy webhook URL'}</button>
              {/* The URL is a secret, so it is handed over in this browser and never put in the address. */}
              <a className="webhook-copy" href="/webhooks" target="_blank" rel="noopener" onClick={()=>{try{localStorage.setItem('mooted-webhook-sender-open',webhook.url||`${location.origin}/api/webhooks/${webhook.token}`)}catch{}}}><SquarePen/>Write a message</a>
              <button type="button" className="webhook-delete" onClick={()=>onRemove(webhook.id)}><Trash2/>Delete webhook</button>
            </div>
          </div>
        </div>}
      </article>
    })}</div>:<div className="integration-empty">No webhooks are posting to #{channel.name} yet.</div>}
  </section>
}
