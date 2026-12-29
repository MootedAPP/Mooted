import React from 'react';
import {createPortal} from 'react-dom';
import {emojiShortcodeFor} from './emoji-shortcodes.js';

// Shared open/close/position logic for the emoji popouts in messages (custom and default emoji).
// The popout itself fades in/out through surface-fades.js (`.custom-emoji-info`).
export function useEmojiPopout(width,height){
  const [popup,setPopup]=React.useState(null)
  React.useEffect(()=>{
    if(!popup)return
    const close=event=>{if(!event.target.closest?.('.custom-emoji-info')&&!popup.trigger.contains(event.target))setPopup(null)}
    const escape=event=>{if(event.key==='Escape')setPopup(null)}
    document.addEventListener('mousedown',close)
    document.addEventListener('keydown',escape)
    return()=>{document.removeEventListener('mousedown',close);document.removeEventListener('keydown',escape)}
  },[popup])
  const open=event=>{
    event.preventDefault();event.stopPropagation()
    const trigger=event.currentTarget
    if(popup?.trigger===trigger){setPopup(null);return}
    const box=trigger.getBoundingClientRect(),gap=10
    const left=box.right+gap+width<=innerWidth-10?box.right+gap:Math.max(10,box.left-width-gap)
    const top=Math.max(10,Math.min(box.top+box.height/2-height/2,innerHeight-height-10))
    setPopup({left,top,trigger})
  }
  const onKeyDown=event=>{if(event.key==='Enter'||event.key===' ')open(event)}
  return {popup,open,onKeyDown}
}

// The card for a server's own emoji or sticker: its picture, its name and the server it comes from.
export function ExpressionPopout({kind,popup,name,imageUrl,info,hidden,loading,canUse}){
  if(!popup)return null
  const badge=info.communityVerified?'/verified-community-badge.png':info.communityDiscoverable?'/discoverable-community-badge.png':''
  return createPortal(<aside className={`custom-emoji-info${kind==='sticker'?' custom-sticker-info':''}${hidden?' custom-emoji-private':''}`} role="dialog" aria-label={name} style={{left:popup.left,top:popup.top}} onMouseDown={event=>event.stopPropagation()}>
    {hidden?<>
      <header><img src={imageUrl} alt=""/><span><b>{name}</b><small>This is a {kind==='sticker'?'sticker':'custom emoji'} from a community.</small></span></header>
      <section className="custom-emoji-private-source"><strong>This {kind} is from</strong><p>A community that is either invite-only or unavailable.</p></section>
    </>:<>
      <header><img src={imageUrl} alt=""/><span><b>{name}</b><small>A {kind==='sticker'?'sticker':'custom emoji'} from this community.<br/>{canUse?'You can use it where your permissions allow.':`Join its community to use this ${kind}.`}</small></span></header>
      {loading?<section className="custom-emoji-source-loading" aria-busy="true"><strong>THIS {kind.toUpperCase()} IS FROM</strong><div><i/><span><b/><small/></span></div></section>
      :<section><strong>THIS {kind.toUpperCase()} IS FROM</strong><div>{info.communityIcon?<img src={info.communityIcon} alt=""/>:<i>{String(info.communityName||'?').slice(0,2).toUpperCase()}</i>}<span><b>{info.communityName||'Unknown community'}{badge&&<img src={badge} alt={info.communityVerified?'Verified community':'Discoverable community'}/>}</b><small>{info.communityVerified?'Verified community':info.communityDiscoverable?'Discoverable community':'Community on Mooted'}</small></span></div></section>}
    </>}
  </aside>,document.body)
}

// A standard (Unicode) emoji in a message: click it to see its :shortcode:.
export function DefaultEmojiImage({entity,src,onError}){
  const {popup,open,onKeyDown}=useEmojiPopout(300,82)
  const name=emojiShortcodeFor(entity.text)
  return <>
    <img className="mooted-twemoji message-default-emoji" src={src} alt={entity.text} title={name?`:${name}:`:undefined} draggable={false} loading="lazy" decoding="async" onError={onError} role="button" tabIndex={0} aria-haspopup="dialog" aria-expanded={Boolean(popup)} onClick={open} onKeyDown={onKeyDown}/>
    {popup&&createPortal(<aside className="custom-emoji-info default-emoji-info" role="dialog" aria-label={name?`:${name}:`:entity.text} style={{left:popup.left,top:popup.top}} onMouseDown={event=>event.stopPropagation()}>
      <header><img src={src} alt=""/><span><b>{name?`:${name}:`:entity.text}</b><small>A default emoji. You can use it anywhere on Mooted.</small></span></header>
    </aside>,document.body)}
  </>
}
