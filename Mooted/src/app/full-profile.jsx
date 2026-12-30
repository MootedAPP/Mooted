// The large profile window.
import React from 'react';
import {createPortal} from 'react-dom';
import {X, Users, MessageCircle, UserPlus, MoreHorizontal, Pencil, Copy, Snowflake, Flag, Clock3} from 'lucide-react';
import {WebhookFullProfile} from '../webhook-profile.jsx';
import {DeletedProfileNotice, DELETED_USER_ACCENT, DELETED_USER_AVATAR, DELETED_USER_CREATED_AT} from '../deleted-profile.jsx';
import {ProfileRoleChips} from '../profile-role-chips.jsx';
import {localDate} from '../local-date.js';
import {openProfileEditorFromSheet} from '../mobile-sheet-dismiss.js';
import {canShowStatus} from '../status-value.js';
import {ProfileStatusBubble} from '../profile-status-bubble.jsx';
import {ProfileBlock, ProfileConfirmation} from '../profile-block.jsx';
import {ProfileLimitedNotice} from '../profile-limited-notice.jsx';
import {NameText} from '../name-style.jsx';
import {ActivityCard} from '../rich-presence.jsx';
import {RoleIcon} from '../role-icon.jsx';
import {MutualServersScreen, useMutualServers} from '../mutual-servers.jsx';
import {MutualFriendsScreen, useMutualFriends} from '../mutual-friends.jsx';
import {ProfileBoard, useWideProfile} from '../full-profile-board.jsx';
import {RecentGames} from '../recent-games.jsx';
import {developerMode} from '../developer-mode.js';
import {ServerTag} from '../server-tags.jsx';
import {BotTag} from '../bot-verification.jsx';
import {profileThemeStyle,profileThemeClass} from '../colour-themes.js';
import {ProfileWidgets, useProfileWidgets} from '../profile-widgets.jsx';
import {ProfileBlog} from '../profile-blog.jsx';
import {normaliseProfileTabs} from '../profile-tabs.js';
import {ProfileGitHubConnection} from '../github-connections.jsx';
import {HoverBackground} from '../animated-media.jsx';
import {ProfileBadges} from '../profile-badge.jsx';
import {ProfileSinceIcon} from '../profile-since-icon.jsx';
import {useFriendship} from '../use-friendship.js';
import {BotCreator} from '../bot-creator.jsx';
import {mobileBadgeClass} from '../mobile-presence.js';
import {MemberRolePicker} from '../member-role-picker.jsx';
import {ProfileLocalTime} from '../profile-local-time.jsx';
import {safeHex} from '../safe-colour.js';
import MessageMarkdown from '../message-markdown.jsx';
import {ProfileEffect, ProfileFrame, frameClass} from '../decorations.jsx';
import {UserAvatar} from './user-avatar.jsx';
import {MobileProfileSheet,ProfileSurface} from '../mobile-profile-sheet.jsx';
import {useMobileAppSheet} from '../mobile-app-sheet.jsx';
import {MobileProfilePage} from '../mobile-profile-page.jsx';

export function FullProfileModal({profile,onClose,onCommunityChanged}){
  const mobile=useMobileAppSheet();
  const wide=useWideProfile();
  const {member:baseMember,community:openedIn,roles=[],allRoles=[],permissions:communityPermissions=null}=profile||{};
  // Somebody who isn't in the server (any more) has no join date or roles there.
  const community=baseMember?.joinedAt?openedIn:null;
  const canManageRoles=Boolean(community&&(community.owner||communityPermissions?.manageRoles||communityPermissions?.administrator));
  // Profiles opened from lightweight lists (friends, requests, mutual friends) lack banner, about me, member since, etc.
  const [fetchedProfile,setFetchedProfile]=React.useState(null);
  React.useEffect(()=>{setFetchedProfile(null);const id=baseMember?.id;if(id==null||baseMember?.deleted)return;let active=true;fetch(`/api/users/${encodeURIComponent(id)}/profile`).then(response=>response.ok?response.json():null).then(data=>{if(!active)return;if(data?.user)setFetchedProfile(data.user);else if(!baseMember.settings)setFetchedProfile({id,profileLimited:true,stranger:true})}).catch(()=>{});return()=>{active=false}},[baseMember?.id,baseMember?.profileLimited]);
  const member=React.useMemo(()=>{if(!baseMember||!fetchedProfile||String(fetchedProfile.id)!==String(baseMember.id))return baseMember;const known=Object.fromEntries(Object.entries(baseMember).filter(([,value])=>value!==undefined&&value!==null&&value!==''));return {...fetchedProfile,...known,settings:{...(fetchedProfile.settings||{}),...(baseMember.settings||{})}}},[baseMember,fetchedProfile]);
  const [chosenTab,setTab]=React.useState(profile?.initialTab||null),[moreOpen,setMoreOpen]=React.useState(false)
  // Clicking anywhere else, or Escape, closes the menu. The "Block?" window opens from it, so clicks in there don't count.
  React.useEffect(()=>{
    if(!moreOpen)return;
    const away=event=>{if(!event.target.closest?.('.full-profile-more,.full-profile-more-toggle,.profile-block-shade'))setMoreOpen(false)};
    const escape=event=>{if(event.key!=='Escape'||document.querySelector('.profile-block-shade'))return;event.stopPropagation();setMoreOpen(false)};
    document.addEventListener('pointerdown',away);document.addEventListener('keydown',escape,true);
    return()=>{document.removeEventListener('pointerdown',away);document.removeEventListener('keydown',escape,true)};
  },[moreOpen]);
  const {friendsSince,friendState,friendRequest,addFriend,cancelFriendRequest,removeFriend}=useFriendship(member),[removing,setRemoving]=React.useState(null);
  const mutualFriends=useMutualFriends(member?.id,Boolean(member&&!member.self&&!member.bot));
  const mutualServers=useMutualServers(member?.id,Boolean(member&&!member.self&&member.botVerified!==2));
  const profileWidgets=useProfileWidgets(member);
  React.useEffect(()=>{const close=event=>event.key==='Escape'&&onClose();window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close)},[onClose])
  React.useEffect(()=>{setTab(member?.self?null:profile?.initialTab||null)},[member?.id,member?.self,profile?.initialTab])
  if(!member)return null
  const presenceStatus=member.online===false||member.status==='invisible'?'offline':member.status||'online',accent=profileThemeStyle(member.settings?.profileTheme)['--profile-accent']||safeHex(member.accentColor||member.settings?.accentColor,'#625bea'),date=value=>value?localDate(value).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'}):'Unknown'
  if(member.webhook)return <WebhookFullProfile member={member} onClose={onClose} Avatar={UserAvatar}/>;
  if(member.deleted){
    if(mobile)return <MobileProfileSheet onClose={onClose} sheetClass="mobile-profile-sheet-full" label="Deleted User profile">
      <MobileProfilePage member={{displayName:'Deleted User',username:'Deleted User#0000',avatarUrl:DELETED_USER_AVATAR}}>
        <DeletedProfileNotice/>
        <article><h2>Member since</h2><p>{date(DELETED_USER_CREATED_AT)}</p></article>
      </MobileProfilePage>
    </MobileProfileSheet>;
    return <ProfileSurface onClose={onClose}>
      <section className="full-profile-modal deleted-full-profile" aria-label="Deleted User profile" style={{'--profile-accent':DELETED_USER_ACCENT}}>
        <button className="full-profile-close" aria-label="Close profile" onClick={onClose}><X/></button><div className="full-profile-banner" style={{background:DELETED_USER_ACCENT}}/>
        <div className="full-profile-head"><div className="full-profile-avatar-wrap"><UserAvatar user={{displayName:'Deleted User',avatarUrl:DELETED_USER_AVATAR}} className="full-profile-avatar" playAnimation/></div></div>
        <div className="full-profile-identity"><h1 className="profile-display-name">Deleted User</h1><span>Deleted User#0000</span></div>
        <main><DeletedProfileNotice/><section className="full-profile-mooted-since"><b>Mooted member since</b><p>{date(DELETED_USER_CREATED_AT)}</p></section></main>
      </section>
    </ProfileSurface>;
  }
  // Shared by both layouts: two columns on a computer, one column on phones and small windows.
  const banner=<HoverBackground className="full-profile-banner" src={member.bannerUrl} playAnimation style={url=>({background:url?`url(${url}) center/cover`:accent})}/>;
  const avatar=<div className="full-profile-avatar-wrap"><UserAvatar user={member} className="full-profile-avatar" decorationLive playAnimation/><ProfileStatusBubble user={member} text={member.customStatus}/><span className={`full-profile-avatar-shade${member.avatarUrl?' has-image':''}`}>View avatar</span><span className={`full-profile-presence ${presenceStatus}${mobileBadgeClass(member,presenceStatus)}`} role="img" aria-label={presenceStatus==='dnd'?'Do Not Disturb':presenceStatus==='idle'?'Idle':presenceStatus==='offline'?'Offline':'Online'}/></div>;
  const actions=<div className="full-profile-actions">{member.self?<button className="full-profile-edit" onClick={()=>{openProfileEditorFromSheet(onClose)}}><Pencil/>Edit profile</button>:<><button className="primary full-profile-message" onClick={()=>{window.dispatchEvent(new CustomEvent('mooted-open-dm',{detail:member.id}));onClose()}}><MessageCircle/>Message</button>{!member.bot&&<button className={`full-profile-add-friend ${friendState}`} title={friendState==='friends'?'Remove friend':friendState==='pending'?'Cancel friend request':friendState==='incoming'?'Accept friend request':'Add friend'} aria-label={friendState==='friends'?'Remove friend':undefined} disabled={!['none','pending','incoming','friends'].includes(friendState)||friendState==='pending'&&!friendRequest?.id} onClick={friendState==='friends'?()=>setRemoving({}):friendState==='pending'?cancelFriendRequest:addFriend}>{friendState==='friends'?<Users/>:['pending','sending','cancelling'].includes(friendState)?<Clock3/>:<UserPlus/>}</button>}{removing&&<ProfileConfirmation title={`Remove ${member.displayName} as a friend?`} description="You can send them a friend request again later." confirmLabel="Remove friend" busy={removing.busy} error={removing.error||''} onCancel={()=>setRemoving(null)} onConfirm={async()=>{setRemoving({busy:true});try{await removeFriend();setRemoving(null)}catch(error){setRemoving({error:error.message})}}}/>}</>}<button className="full-profile-more-toggle" title="More options" aria-expanded={moreOpen} onClick={()=>setMoreOpen(value=>!value)}><MoreHorizontal/></button>{moreOpen&&<div className="full-profile-more"><button onClick={()=>{navigator.clipboard?.writeText(member.username);setMoreOpen(false)}}><Copy/>Copy username</button>{developerMode()&&<button onClick={()=>{navigator.clipboard?.writeText(String(member.publicId||member.id));setMoreOpen(false)}}><Snowflake/>Copy user ID</button>}{!member.self&&member.botVerified!==2&&<button type="button" className="full-profile-report-menu" onClick={()=>{setMoreOpen(false);window.dispatchEvent(new CustomEvent("mooted-report-target",{detail:{reportedUserId:member.id,targetName:member.displayName,title:"Report profile"}}))}}><Flag/>Report profile</button>}{!member.self&&<ProfileBlock member={member}/>}</div>}</div>;
  const identity=<div className="full-profile-identity"><h1 className="profile-display-name"><NameText user={member}/><ServerTag userId={member.id} interactive/>{Boolean(member.bot)&&<BotTag verified={member.botVerified}/>}<ProfileBadges user={member}/></h1><span>{member.username}{member.pronouns&&` · ${member.pronouns}`}</span></div>;
  const about=member.settings?.aboutMe?.trim()&&<section aria-label="About me"><MessageMarkdown text={String(member.settings.aboutMe||"").trim()}/></section>;
  const since=<>{community?<section><b>Member since</b><div className="full-profile-dates"><span><ProfileSinceIcon className="mooted-member-icon" label="Mooted"><img src="/mooted-profile-logo.png" alt="Mooted"/></ProfileSinceIcon>{date(member.createdAt)}</span><span><ProfileSinceIcon className="community-member-icon" label={community.name}>{community.iconUrl?<img src={community.iconUrl} alt={community.name}/>:community.name?.slice(0,2).toUpperCase()}</ProfileSinceIcon>{date(member.joinedAt)}</span></div></section>:member.createdAt&&<section className="full-profile-mooted-since"><b>Mooted member since</b><p>{date(member.createdAt)}</p></section>}{friendsSince&&<section className="full-profile-mooted-since"><b>Friends since</b><p>{date(friendsSince)}</p></section>}<BotCreator member={member}/></>;
  const connections=<ProfileGitHubConnection connection={member.githubConnection} website={member.websiteConnection} twitch={member.twitchConnection}/>;
  const openFriend=friend=>window.dispatchEvent(new CustomEvent('mooted-open-full-profile',{detail:{member:friend}}));
  // The owner's own order; the first tab opens unless something asked for another one.
  const tabs=normaliseProfileTabs(member.settings?.profileTabs).filter(id=>id==='overview'||(id==='communities'?!member.self:id==='friends'?!member.self&&!member.bot:!member.bot&&member.botVerified!==2)),tab=tabs.includes(chosenTab)?chosenTab:tabs[0];
  const mutualTab=tab==='blog'?<ProfileBlog member={member} Avatar={UserAvatar}/>:tab==='activity'?<RecentGames member={member} visible={canShowStatus(member)}/>:tab==='communities'?<MutualServersScreen userId={member.id} onNavigate={onClose} state={mutualServers}/>:<MutualFriendsScreen state={mutualFriends} onOpen={openFriend}/>;
  if(mobile){
    const rolesSection=community&&(roles.length>0||canManageRoles)?<article><h2>Roles</h2>
      {canManageRoles&&<div className="mobile-profile-role-editor"><MemberRolePicker member={{...member,roleIds:member.roleIds||[]}} roles={allRoles} communityId={community.id} canManage reload={()=>onCommunityChanged?.(community.id)}/></div>}
      {canManageRoles?<ProfileRoleChips member={member} roles={roles} communityId={community.id} canManage reload={()=>onCommunityChanged?.(community.id)}/>:<div className="full-profile-roles">{roles.length?roles.map(role=><span key={role.id} data-role-id={role.id} data-role-name={role.name}><i style={{background:role.color}}/>{role.name}<RoleIcon role={role}/></span>):<em>No roles in this community</em>}</div>}
    </article>:null;
    const tabsNav=tabs.length?<nav className="mobile-profile-tabs" aria-label="Profile">{tabs.map(id=><button type="button" key={id} className={tab===id?'active':''} aria-current={tab===id?'page':undefined} onClick={()=>setTab(id)}>{id==='overview'?'Overview':id==='activity'?'Activity':id==='blog'?'Blog':id==='friends'?`Mutual friends${mutualFriends.loading?'':` (${mutualFriends.friends.length})`}`:`Mutual servers${mutualServers.loading?'':` (${mutualServers.servers.length})`}`}</button>)}</nav>:null;
    const mobileMore=moreOpen&&<div className="full-profile-more mobile-profile-more-list">
      <button type="button" onClick={()=>{navigator.clipboard?.writeText(member.username);setMoreOpen(false)}}><Copy/>Copy username</button>
      {developerMode()&&<button type="button" onClick={()=>{navigator.clipboard?.writeText(String(member.publicId||member.id));setMoreOpen(false)}}><Snowflake/>Copy user ID</button>}
      {!member.self&&member.botVerified!==2&&<button type="button" className="full-profile-report-menu" onClick={()=>{setMoreOpen(false);window.dispatchEvent(new CustomEvent("mooted-report-target",{detail:{reportedUserId:member.id,targetName:member.displayName,title:"Report profile"}}))}}><Flag/>Report profile</button>}
      {!member.self&&<ProfileBlock member={member}/>}
    </div>;
    const controls=<>
      {member.self
        ?<button type="button" className="mobile-edit-profile" onClick={()=>openProfileEditorFromSheet(onClose)}>Edit profile</button>
        :<><button type="button" className="mobile-edit-profile mobile-profile-message" onClick={()=>{window.dispatchEvent(new CustomEvent('mooted-open-dm',{detail:member.id}));onClose()}}>Message</button>
          {!member.bot&&<button type="button" className={`mobile-profile-icon-button full-profile-add-friend ${friendState}`} title={friendState==='friends'?'Remove friend':friendState==='pending'?'Cancel friend request':friendState==='incoming'?'Accept friend request':'Add friend'} aria-label={friendState==='friends'?'Remove friend':undefined} disabled={!['none','pending','incoming','friends'].includes(friendState)||friendState==='pending'&&!friendRequest?.id} onClick={friendState==='friends'?()=>setRemoving({}):friendState==='pending'?cancelFriendRequest:addFriend}>{friendState==='friends'?<Users/>:['pending','sending','cancelling'].includes(friendState)?<Clock3/>:<UserPlus/>}</button>}</>}
      <button type="button" className="mobile-profile-icon-button full-profile-more-toggle" title="More options" aria-expanded={moreOpen} onClick={()=>setMoreOpen(value=>!value)}><MoreHorizontal/></button>
    </>;
    return <>
      <MobileProfileSheet onClose={onClose} sheetClass="mobile-profile-sheet-full" label={`${member.displayName}'s profile`}>
      <MobileProfilePage member={member} controls={controls} tabs={tabsNav} titleExtra={Boolean(member.bot)&&<BotTag verified={member.botVerified}/>} renderBadges={m=><ProfileBadges user={m}/>}>
        {member.self?null:<ProfileLimitedNotice member={member}/>}
        {removing&&<ProfileConfirmation title={`Remove ${member.displayName} as a friend?`} description="You can send them a friend request again later." confirmLabel="Remove friend" busy={removing.busy} error={removing.error||''} onCancel={()=>setRemoving(null)} onConfirm={async()=>{setRemoving({busy:true});try{await removeFriend();setRemoving(null)}catch(error){setRemoving({error:error.message})}}}/>}
        {tab==='overview'?<>
          <article><h2>About me</h2>{member.settings?.aboutMe?.trim()?<MessageMarkdown text={String(member.settings.aboutMe).trim()}/>:<p>No bio yet.</p>}</article>
          <ActivityCard userId={member.id} visible={canShowStatus(member)}/>
          <article><h2>Member since</h2><p>{member.createdAt?localDate(member.createdAt).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}):'Unknown'}</p>{community&&<p className="mobile-profile-meta-line">Joined {community.name} {date(member.joinedAt)}</p>}{friendsSince&&<p className="mobile-profile-meta-line">Friends since {date(friendsSince)}</p>}</article>
          {rolesSection}
          {(member.githubConnection?.length||member.websiteConnection?.length||member.twitchConnection)?<article className="mobile-profile-connections">{connections}</article>:null}
          <ProfileWidgets member={member} state={profileWidgets}/>
        </>:<article className="mobile-profile-tab-content">{mutualTab}</article>}
      </MobileProfilePage>
      </MobileProfileSheet>
      {moreOpen&&createPortal(mobileMore,document.body)}
    </>;
  }
  if(wide&&member.botVerified!==2)return <ProfileSurface onClose={onClose}><section className={"full-profile-modal fpb"+frameClass(member)+profileThemeClass(member.settings?.profileTheme)} aria-label={`${member.displayName}'s profile`} style={{'--profile-accent':accent,...profileThemeStyle(member.settings?.profileTheme)}}><ProfileEffect id={member.decorations?.effect}/><ProfileFrame id={member.decorations?.frame}/>
    <button className="full-profile-close" aria-label="Close profile" onClick={onClose}><X/></button>
    <div className="fpb-side">{banner}
      <div className="full-profile-head">{avatar}</div>
      <div className="full-profile-identity"><h1 className="profile-display-name"><NameText user={member}/><ServerTag userId={member.id} interactive/>{Boolean(member.bot)&&<BotTag verified={member.botVerified}/>}</h1><span>{member.username}{member.pronouns&&` • ${member.pronouns}`}</span><ProfileBadges user={member} className="fpb-badge-row"/></div>
      {actions}
      <ProfileLimitedNotice member={member}/>
      <div className="fpb-about">{about}<ProfileLocalTime user={member}/>{since}{community&&(roles.length>0||canManageRoles)?<section className="fpb-roles"><header><b>Roles</b>{canManageRoles&&<span className="full-profile-role-editor"><MemberRolePicker member={{...member,roleIds:member.roleIds||[]}} roles={allRoles} communityId={community.id} canManage reload={()=>onCommunityChanged?.(community.id)}/></span>}</header>{canManageRoles?<ProfileRoleChips member={member} roles={roles} communityId={community.id} canManage reload={()=>onCommunityChanged?.(community.id)}/>:<div className="full-profile-roles">{roles.length?roles.map(role=><span key={role.id} data-role-id={role.id} data-role-name={role.name}><i style={{background:role.color}}/>{role.name}<RoleIcon role={role}/></span>):<em>No roles in this community</em>}</div>}</section>:null}{connections}</div>
    </div>
    <div className="fpb-main">
      <nav className="fpb-tabs" aria-label="Profile">{tabs.map(id=>[id,{overview:'Board',activity:'Activity',blog:'Blog',friends:mutualFriends.loading?'Mutual friends':mutualFriends.friends.length?`${mutualFriends.friends.length} Mutual ${mutualFriends.friends.length===1?'friend':'friends'}`:'No mutual friends',communities:mutualServers.loading?'Mutual servers':mutualServers.servers.length?`${mutualServers.servers.length} Mutual ${mutualServers.servers.length===1?'server':'servers'}`:'No mutual servers'}[id]]).map(([id,label])=><button type="button" key={id} className={tab===id?'active':''} aria-current={tab===id?'page':undefined} onClick={()=>setTab(id)}>{label}</button>)}</nav>
      <div className="fpb-panel" key={tab}>{tab==='overview'?<ProfileBoard member={member} showActivity={canShowStatus(member)} activity={<ActivityCard userId={member.id} visible={canShowStatus(member)}/>} widgets={profileWidgets}/>:mutualTab}</div>
    </div>
  </section></ProfileSurface>
  return <ProfileSurface onClose={onClose}><section className={"full-profile-modal"+(member.botVerified===2?" official-full-profile":"")+frameClass(member)+profileThemeClass(member.settings?.profileTheme)} style={{'--profile-accent':accent,...profileThemeStyle(member.settings?.profileTheme)}}><ProfileEffect id={member.decorations?.effect}/><ProfileFrame id={member.decorations?.frame}/>
    <button className="full-profile-close" aria-label="Close profile" onClick={onClose}><X/></button>{banner}
    <div className="full-profile-head">{avatar}{actions}</div>
    <ProfileLimitedNotice member={member}/>
    {identity}
    <nav>{tabs.map(id=><button key={id} className={tab===id?'active':''} onClick={()=>setTab(id)}>{id==='overview'?'Overview':id==='activity'?'Activity':id==='blog'?'Blog':id==='friends'?`Mutual friends${mutualFriends.loading?'':` (${mutualFriends.friends.length})`}`:`Mutual servers${mutualServers.loading?'':` (${mutualServers.servers.length})`}`}</button>)}</nav>
    <main>{tab==='overview'?<><ActivityCard userId={member.id} visible={canShowStatus(member)}/>{about}<ProfileLocalTime user={member}/>{since}{community&&<section><div className="community-profile-role-heading"><b>Roles</b>{canManageRoles&&<span className="full-profile-role-editor"><MemberRolePicker member={{...member,roleIds:member.roleIds||[]}} roles={allRoles} communityId={community.id} canManage reload={()=>onCommunityChanged?.(community.id)}/></span>}</div>{canManageRoles?<ProfileRoleChips member={member} roles={roles} communityId={community.id} canManage reload={()=>onCommunityChanged?.(community.id)}/>:<div className="full-profile-roles">{roles.length?roles.map(role=><span key={role.id} data-role-id={role.id} data-role-name={role.name}><i style={{background:role.color}}/>{role.name}<RoleIcon role={role}/></span>):<em>No roles in this community</em>}</div>}</section>}<ProfileWidgets member={member} state={profileWidgets}/>{connections}</>:mutualTab}</main>
  </section></ProfileSurface>
}
