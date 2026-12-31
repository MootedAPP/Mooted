// The phone profile layout used by the You bar, other people's profiles, webhooks and deleted users.
// Keeping one layout makes every profile sheet look and behave the same.
import React from 'react';
import {safeHex} from './safe-colour.js';
import {profileThemeStyle,profileThemeClass} from './colour-themes.js';
import {NameText} from './name-style.jsx';
import {ProfileBadges} from './profile-badge.jsx';
import {ProfileStatusBubble} from './profile-status-bubble.jsx';
import {AvatarDecoration,ProfileFrame,avatarDecorationClass,frameClass} from './decorations.jsx';
import {mobileBadgeClass,ownMobileBadgeClass} from './mobile-presence.js';

export function MobileProfilePage({member,self=false,bannerAction=null,controls=null,tabs=null,titleExtra=null,children,className='',renderBadges,onStatusEdit=null}){
 const status=member.online===false||member.status==='invisible'?'offline':member.status||'online';
 const badge=self?ownMobileBadgeClass(status):mobileBadgeClass(member,status);
 const banner=member.bannerUrl?`url("${member.bannerUrl}") center/cover`:safeHex(member.settings?.accentColor||member.accentColor,'#6757ff');
 return <section className={'mobile-you-page mobile-profile-page'+(frameClass(member)||'')+profileThemeClass(member.settings?.profileTheme)+(className?' '+className:'')} style={profileThemeStyle(member.settings?.profileTheme)}>
  <ProfileFrame id={member.decorations?.frame}/>
  <div className="mobile-you-banner" style={{background:banner}}>
   <span className="mobile-you-banner-shade" aria-hidden="true"/>
   {bannerAction}
   {member.customStatus&&<ProfileStatusBubble user={member} text={member.customStatus} onClick={self?onStatusEdit:undefined} label={self?'Edit your status':'View status'}/>}
  </div>
  <div className="mobile-you-identity">
   <div className={'mobile-you-avatar'+(avatarDecorationClass(member)||'')}>
    {member.avatarUrl?<img src={member.avatarUrl} alt=""/>:(member.displayName||member.username||'?').slice(0,1)}
    {member.decorations?.avatar&&<AvatarDecoration id={member.decorations.avatar} live/>}
    <i className={`presence-${status}${badge}`} aria-hidden="true"/>
   </div>
   <h1><NameText user={member}/>{titleExtra}</h1>
   <p className="mobile-you-username">{member.username}{member.pronouns&&<span className="mobile-profile-pronouns"> · {member.pronouns}</span>}{renderBadges?renderBadges(member):<ProfileBadges user={member}/>}</p>
   {controls&&<div className="mobile-you-controls">{controls}</div>}
  </div>
  {tabs}
  {React.Children.count(children)>0&&<div className="mobile-you-details">{children}</div>}
 </section>;
}
