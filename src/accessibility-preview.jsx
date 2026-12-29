import React from 'react';
import {formatMessageTime} from './message-time.js';
import {roleColourStyle} from './role-colour.js';
import {prefersReducedMotion} from './motion-preference.js';

// Sample card at the top of Settings > Accessibility. It is built from the same markup and classes
// as the real UI (status badges on avatars, community message header, message links), so theme,
// accent colour and the accessibility toggles show up here the way they would in the app.
const STATUS_AVATARS=[['online','Online'],['dnd','Do Not Disturb'],['idle','Idle']];
const SAMPLE_TEXT='This shows how links appear:';
const SAMPLE_LINK='https://mooted.app/';
const SAMPLE_ROLE_COLOUR='#eb459e';

export function AccessibilityPreview({user,settings={}}){
 const reducedMotion=Boolean(settings.reducedMotion),highContrast=Boolean(settings.highContrast);
 const messageRef=React.useRef(null),first=React.useRef(true);
 // With reduced motion off, the sample message slides in again whenever a setting changes;
 // with it on, the preview updates in place. (CSS animations are off app-wide, so this uses WAAPI.)
 React.useEffect(()=>{
  if(first.current){first.current=false;return}
  if(reducedMotion||prefersReducedMotion()||!messageRef.current?.animate)return; // also the system preference
  messageRef.current.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:240,easing:'cubic-bezier(.2,.8,.2,1)'});
 },[reducedMotion,highContrast]);
 const name=user?.displayName||user?.username||'Mooted';
 const avatarUrl=user?.avatarUrl||'/default-avatars/blue.webp';
 const now=new Date();
 return <section className={`a11y-preview${highContrast?' a11y-high-contrast':''}${reducedMotion?' a11y-reduced-motion':''}`} aria-label="Preview">
  <div className="a11y-preview-top">
   <button type="button" className="a11y-preview-button" tabIndex={-1}>Preview button</button>
   {STATUS_AVATARS.map(([status,label])=><div key={status} className="a11y-preview-avatar" title={label}><img src="/default-avatars/blue.webp" alt="" draggable="false"/><i className={`status-${status}`} aria-label={label}/></div>)}
  </div>
  <article ref={messageRef} className="community-message a11y-preview-message" aria-hidden="true">
   <span className="community-message-profile-button"><div className="community-message-avatar">{avatarUrl?<img src={avatarUrl} alt=""/>:name[0].toUpperCase()}</div></span>
   <div className="community-message-content">
    <header><span className="community-message-author"><span className="a11y-preview-role" style={roleColourStyle(SAMPLE_ROLE_COLOUR)} translate="no">{name}</span></span><time title={now.toLocaleString('en-GB')}>{formatMessageTime(now)}</time></header>
    <div className="a11y-preview-markdown"><div className="md-lines">{SAMPLE_TEXT} <a className="message-link" href={SAMPLE_LINK} target="_blank" rel="noreferrer" tabIndex={-1} translate="no">{SAMPLE_LINK}</a></div></div>
   </div>
  </article>
 </section>;
}
