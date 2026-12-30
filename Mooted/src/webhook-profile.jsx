// A webhook's profile: the same cards people have, with only a colour, a picture, a name and the BOT tag, like the
// official Mooted account. A webhook is not a person, so it has no username, dates, roles or message box.
import React from 'react';
import {X} from 'lucide-react';
import {safeHex} from './safe-colour.js';
import {BotTag} from './bot-verification.jsx';
import {MobileProfileSheet,ProfileSurface} from './mobile-profile-sheet.jsx';
import {useMobileAppSheet} from './mobile-app-sheet.jsx';
import {MobileProfilePage} from './mobile-profile-page.jsx';
import './webhook-profile.css';

const nameOf=member=>member.displayName||member.username||'Webhook',accentOf=member=>safeHex(member.accentColor||member.settings?.accentColor,'#625bea');

export function WebhookCard({member,position,onClose,onOpen,Avatar}){
 const card=React.useRef(null),accent=accentOf(member),name=nameOf(member);
 // The card is short, so it can sit level with the name that was clicked and only moves up when it would leave the screen.
 React.useLayoutEffect(()=>{
  const place=()=>{const node=card.current;if(node)node.style.setProperty('--profile-top',Math.max(12,Math.min(position.anchorTop??position.top,innerHeight-node.offsetHeight-12))+'px')};
  place();window.addEventListener('resize',place);return()=>window.removeEventListener('resize',place);
 },[position]);
 return <MobileProfileSheet onClose={onClose}><div ref={card} className="note-author-card community-member-profile webhook-profile" aria-label={`${name}, webhook`} style={{'--profile-accent':accent,'--profile-left':position.left+'px','--profile-top':position.top+'px'}}>
  <div className="note-author-banner" style={{background:accent}}/>
  <Avatar user={{...member,displayName:name,online:undefined}} className="note-author-avatar profile-full-trigger" playAnimation onClick={onOpen}/>
  <h2 className="profile-full-trigger" onClick={onOpen}>{name}<BotTag/></h2>
 </div></MobileProfileSheet>;
}

export function WebhookFullProfile({member,onClose,Avatar}){
 const accent=accentOf(member),name=nameOf(member),mobile=useMobileAppSheet();
 if(mobile)return <MobileProfileSheet onClose={onClose} sheetClass="mobile-profile-sheet-full" label={`${name}, webhook`}>
  <MobileProfilePage member={{...member,displayName:name,username:member.username||'webhook',bannerUrl:undefined,settings:{...(member.settings||{}),accentColor:accent}}} titleExtra={<BotTag/>}/>
 </MobileProfileSheet>;
 return <ProfileSurface onClose={onClose}><section className="full-profile-modal official-full-profile" role="dialog" aria-modal="true" aria-label={`${name}, webhook`} style={{'--profile-accent':accent}}>
  <button type="button" className="full-profile-close" aria-label="Close profile" onClick={onClose}><X/></button>
  <div className="full-profile-banner" style={{background:accent}}/>
  <div className="full-profile-head"><div className="full-profile-avatar-wrap"><Avatar user={{...member,displayName:name}} className="full-profile-avatar" playAnimation/></div></div>
  <div className="full-profile-identity"><h1 className="profile-display-name">{name}<BotTag/></h1></div>
 </section></ProfileSurface>;
}
