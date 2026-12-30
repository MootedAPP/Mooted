import {NameText} from './name-style.jsx';
import React from 'react';
import {Clock3,Copy,Flag,MoreHorizontal,Snowflake,UserCheck,UserPlus} from 'lucide-react';
import {developerMode} from './developer-mode.js';
import {safeHex} from './safe-colour.js';
import {ProfileEffect,ProfileFrame,frameClass} from './decorations.jsx';
import {DmProfileDetails} from './dm-profile-details.jsx';
import {ProfileLimitedNotice} from './profile-limited-notice.jsx';
import {canShowStatus} from './status-value.js';
import {ProfileStatusBubble} from './profile-status-bubble.jsx';
import {ActivityCard} from './rich-presence.jsx';
import {ServerTag} from './server-tags.jsx';
import {BotTag} from './bot-verification.jsx';
import {ProfileBadges} from './profile-badge.jsx';
import {ProfileBlock} from './profile-block.jsx';
import {useMutualServers} from './mutual-servers.jsx';
import {useMutualFriends} from './mutual-friends.jsx';
import {useFriendship} from './use-friendship.js';
import {ProfileBio} from './profile-bio.jsx';
import {profileThemeStyle,profileThemeClass} from './colour-themes.js';
import {HoverBackground} from './animated-media.jsx';
import './dm-profile-panel.css';

const STORAGE_KEY='mooted-dm-profile-panel';
const WIDE='(min-width:1100px)';
const watchWide=notify=>{const query=matchMedia(WIDE);query.addEventListener('change',notify);return()=>query.removeEventListener('change',notify)};
const isWide=()=>matchMedia(WIDE).matches;

// Open unless someone has closed it, and remembered on this device for every DM.
// `fits` is false on phones and narrow windows, where the chat needs the room.
export function useDmProfilePanel(){
  const fits=React.useSyncExternalStore(watchWide,isWide,()=>false);
  const [open,setOpen]=React.useState(()=>{try{return localStorage.getItem(STORAGE_KEY)!=='closed'}catch{return true}});
  const toggle=()=>{setOpen(!open);try{localStorage.setItem(STORAGE_KEY,open?'closed':'open')}catch{/* private browsing */}};
  return {fits,open:fits&&open,toggle};
}

export const ProfilePanelIcon=()=><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke="none" fillRule="evenodd" d="M12 1.5a10.5 10.5 0 1 0 0 21 10.5 10.5 0 0 0 0-21Zm0 4a3.8 3.8 0 1 1 0 7.6 3.8 3.8 0 0 1 0-7.6Zm-6.7 12a8.7 8.7 0 0 0 13.4 0c-1.2-1.9-3.7-2.9-6.7-2.9s-5.5 1-6.7 2.9Z"/></svg>;

function FriendButton({member,friendship}){
  const {friendState,friendRequest,addFriend,cancelFriendRequest}=friendship;
  if(['loading','self'].includes(friendState))return null;
  const label=friendState==='friends'?'You are friends':friendState==='pending'?'Cancel friend request':friendState==='incoming'?'Accept friend request':'Add friend';
  const usable=['none','incoming'].includes(friendState)||friendState==='pending'&&friendRequest?.id;
  return <button type="button" title={label} aria-label={label} disabled={!usable} onClick={friendState==='pending'?cancelFriendRequest:addFriend}>
    {friendState==='friends'?<UserCheck/>:['none','incoming'].includes(friendState)?<UserPlus/>:<Clock3/>}
  </button>;
}

function MoreMenu({member}){
  const [open,setOpen]=React.useState(false),root=React.useRef(null);
  React.useEffect(()=>{
    if(!open)return;
    // The "Block?" window opens from this menu, so clicking inside it must not close the menu underneath.
    const away=event=>{if(!root.current?.contains(event.target)&&!event.target.closest?.('.profile-block-shade'))setOpen(false)};
    const escape=event=>{if(event.key==='Escape')setOpen(false)};
    document.addEventListener('pointerdown',away);document.addEventListener('keydown',escape);
    return()=>{document.removeEventListener('pointerdown',away);document.removeEventListener('keydown',escape)};
  },[open]);
  const copy=value=>{navigator.clipboard?.writeText(String(value)).catch(()=>{});setOpen(false)};
  const developer=developerMode();
  return <div className="dm-person-more" ref={root}>
    <button type="button" title="More options" aria-label="More options" aria-expanded={open} onClick={()=>setOpen(value=>!value)}><MoreHorizontal/></button>
    {open&&<div className="full-profile-more">
      <button type="button" onClick={()=>copy(member.username)}><Copy/>Copy username</button>
      {developer&&<button type="button" onClick={()=>copy(member.publicId||member.id)}><Snowflake/>Copy user ID</button>}
      {member.botVerified!==2&&<button type="button" className="full-profile-report-menu" onClick={()=>{setOpen(false);window.dispatchEvent(new CustomEvent('mooted-report-target',{detail:{reportedUserId:member.id,targetName:member.displayName,title:'Report profile'}}))}}><Flag/>Report profile</button>}
      <ProfileBlock member={member}/>
    </div>}
  </div>;
}

function Mutuals({member,openProfile}){
  const enabled=member.botVerified!==2;
  const {friends}=useMutualFriends(member.id,enabled&&!member.bot),{servers}=useMutualServers(member.id,enabled);
  if(!friends.length&&!servers.length)return null;
  return <div className="dm-person-mutuals">
    {friends.length>0&&<button type="button" onClick={()=>openProfile('friends')}>
      <span className="dm-person-mutual-faces" aria-hidden="true">{friends.slice(0,3).map(friend=><i key={friend.id}>{friend.avatarUrl?<img src={friend.avatarUrl} alt=""/>:(friend.displayName||friend.username||'?')[0].toUpperCase()}</i>)}</span>
      {friends.length} Mutual {friends.length===1?'Friend':'Friends'}
    </button>}
    {friends.length>0&&servers.length>0&&<span aria-hidden="true">•</span>}
    {servers.length>0&&<button type="button" onClick={()=>openProfile('communities')}>{servers.length} Mutual {servers.length===1?'Server':'Servers'}</button>}
  </div>;
}

export function DmProfilePanel({member,Avatar}){
  const friendship=useFriendship(member);
  const openProfile=initialTab=>window.dispatchEvent(new CustomEvent('mooted-open-full-profile',{detail:{member,initialTab}}));
  return <aside className={'dm-person-panel'+frameClass(member)+profileThemeClass(member.settings?.profileTheme)} aria-label={`${member.displayName}'s profile`} style={{'--profile-accent':safeHex(member.accentColor||member.settings?.accentColor,'#625bea'),...profileThemeStyle(member.settings?.profileTheme)}}>
    <ProfileEffect id={member.decorations?.effect}/><ProfileFrame id={member.decorations?.frame}/>
    <div className="dm-person-scroll">
      <HoverBackground className="dm-person-banner" src={member.bannerUrl} playAnimation style={url=>url?{backgroundImage:`url(${JSON.stringify(url)})`}:undefined}/>
      <button className="dm-person-avatar" type="button" aria-label="View full profile" onClick={()=>openProfile()}><Avatar user={member} playAnimation decorationLive/></button>
      <ProfileStatusBubble user={member} text={member.customStatus}/>
      <div className="dm-person-body">
        <button className="dm-person-name" type="button" onClick={()=>openProfile()}><NameText user={member}/></button>
        <div className="dm-person-identity"><span>{member.username}</span>{member.pronouns&&<span>· {member.pronouns}</span>}{Boolean(member.bot)&&<BotTag verified={member.botVerified}/>}<ServerTag userId={member.id} initialTag={member.serverTag} interactive/><ProfileBadges user={member}/></div>
        <Mutuals member={member} openProfile={openProfile}/>
        <ProfileLimitedNotice member={member}/>
        <ActivityCard userId={member.id} visible={canShowStatus(member)}/>
        <ProfileBio text={member.settings?.aboutMe} onView={()=>openProfile()}/>
        <DmProfileDetails member={member} about={false} friendsSince={friendship.friendsSince}/>
      </div>
    </div>
    <div className="dm-person-actions"><FriendButton member={member} friendship={friendship}/><MoreMenu member={member}/></div>
    <div className="dm-person-footer"><button type="button" onClick={()=>openProfile()}>View full profile</button></div>
  </aside>;
}
