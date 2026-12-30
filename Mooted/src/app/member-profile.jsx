// The small profile card of a member.
import React from 'react';
import {ChevronRight, Settings, Pencil} from 'lucide-react';
import {WebhookCard} from '../webhook-profile.jsx';
import {DeletedProfile} from '../deleted-profile.jsx';
import {ProfileRoleChips} from '../profile-role-chips.jsx';
import {localDate} from '../local-date.js';
import {openProfileEditorFromSheet} from '../mobile-sheet-dismiss.js';
import {ModeratorActions} from '../moderator-actions.jsx';
import {canShowStatus} from '../status-value.js';
import {ProfileStatusBubble} from '../profile-status-bubble.jsx';
import {MiniProfileMessage} from '../mini-profile-message.jsx';
import {ProfileLimitedNotice} from '../profile-limited-notice.jsx';
import {NameText} from '../name-style.jsx';
import {ActivityCard} from '../rich-presence.jsx';
import {MutualServers} from '../mutual-servers.jsx';
import {ServerTag} from '../server-tags.jsx';
import {BotTag} from '../bot-verification.jsx';
import {profileThemeStyle,profileThemeClass} from '../colour-themes.js';
import {HoverBackground} from '../animated-media.jsx';
import {MobileProfileSheet} from '../mobile-profile-sheet.jsx';
import {ProfileBadges} from '../profile-badge.jsx';
import {ProfileSinceIcon} from '../profile-since-icon.jsx';
import {ProfileBio} from '../profile-bio.jsx';
import {BotCreator} from '../bot-creator.jsx';
import {MemberRolePicker} from '../member-role-picker.jsx';
import {ProfileLocalTime} from '../profile-local-time.jsx';
import {safeHex} from '../safe-colour.js';
import {ProfileEffect, ProfileFrame, frameClass} from '../decorations.jsx';
import {UserAvatar} from './user-avatar.jsx';
import {ServerEmojiPicker} from './emoji-picker.jsx';

function useLiveProfileMember(original){const [patch,setPatch]=React.useState(null);React.useEffect(()=>{setPatch(null);const changed=event=>{if(String(event.detail?.id)===String(original.id))setPatch(event.detail)};window.addEventListener('mooted-profile-updated',changed);return()=>window.removeEventListener('mooted-profile-updated',changed)},[original.id]);return patch?{...original,...patch,settings:{...original.settings,...patch.settings}}:original}

// Somebody who wrote here but isn't in the server (they left, say) is not in its member list, so their profile is loaded.
function useProfileOutsideServer(member){
  const outside=!member.webhook&&!member.deleted&&!member.joinedAt,[loaded,setLoaded]=React.useState(null);
  React.useEffect(()=>{
    setLoaded(null);if(!outside)return;
    let active=true;fetch(`/api/users/${encodeURIComponent(member.id)}/profile`).then(response=>response.ok?response.json():null).then(data=>{if(active)setLoaded(data?.user||{id:member.id,profileLimited:true,stranger:true})}).catch(()=>{});
    return()=>{active=false};
  },[member.id,outside]);
  if(!outside||String(loaded?.id)!==String(member.id))return member;
  const known=Object.fromEntries(Object.entries(member).filter(([,value])=>value!==undefined&&value!==null&&value!==''));
  return {...loaded,...known,settings:{...loaded.settings,...member.settings}};
}

export function CommunityMemberProfile({
  member: originalMember,
  allRoles,
  community,
  permissions,
  currentUser,
  position,
  reloadCommunity,
  close,
}) {
  const member=useProfileOutsideServer(useLiveProfileMember(originalMember)),inServer=Boolean(member.joinedAt);
  const [moderatorActions,setModeratorActions]=React.useState(false);
  const accent = profileThemeStyle(member.settings?.profileTheme)["--profile-accent"]||safeHex(member.settings?.accentColor, "#7168f5"),
    self = member.id === currentUser.id;
  const roles=(allRoles||[]).filter(role=>(member.roleIds||[]).some(id=>String(id)===String(role.id))&&role.name!=="@everyone");
  const date = (value) =>
    localDate(value).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  if(member.webhook)return <WebhookCard member={member} position={position} onClose={close} Avatar={UserAvatar} onOpen={()=>window.dispatchEvent(new CustomEvent('mooted-open-full-profile',{detail:{member,community,roles:[]}}))}/>;
  return (
    <MobileProfileSheet onClose={close}><div
      className={"note-author-card community-member-profile"+frameClass(member)+profileThemeClass(member.settings?.profileTheme)}
      style={{
        "--profile-accent": accent,...profileThemeStyle(member.settings?.profileTheme),
        "--profile-left": `${position.left}px`,
        "--profile-top": `${position.top}px`,
      }}
    >
      {!member.deleted&&<><ProfileEffect id={member.decorations?.effect}/><ProfileFrame id={member.decorations?.frame}/></>}
      {member.deleted?<DeletedProfile formatDate={date}/>:<>
      <HoverBackground className="note-author-banner" src={member.bannerUrl} playAnimation style={url=>({ background: url ? `url(${url}) center/cover` : accent })} />
      <UserAvatar user={member} className="note-author-avatar profile-full-trigger" playAnimation presence={inServer||member.online!==undefined} decorationLive onClick={()=>window.dispatchEvent(new CustomEvent('mooted-open-full-profile',{detail:{member,community,roles}}))}/>
      <ProfileLimitedNotice member={member}/>
      <h2 className="profile-full-trigger" onClick={()=>window.dispatchEvent(new CustomEvent('mooted-open-full-profile',{detail:{member,community,roles}}))}><NameText user={member}/><ServerTag userId={member.id} interactive/>{Boolean(member.bot)&&<BotTag verified={member.botVerified}/>}</h2>
      <div className="note-author-username">
        <div className="mini-username-row"><span>{member.username}</span><ProfileBadges user={member}/></div>{member.pronouns && <span className="mini-profile-pronouns">{member.pronouns}</span>}
      </div>
      {member.customStatus && <ProfileStatusBubble user={member} text={member.customStatus}/>}
      <ActivityCard userId={member.id} visible={canShowStatus(member)}/>
      <MutualServers userId={member.id} member={member} community={community} roles={roles} self={self}/>
      <section>
        {member.settings?.aboutMe && (
          <>
            <b className="mini-profile-about-heading">About me</b>
            <ProfileBio text={member.settings.aboutMe} onView={()=>window.dispatchEvent(new CustomEvent('mooted-open-full-profile',{detail:{member,community,roles}}))}/>
          </>
        )}
        <ProfileLocalTime user={member}/>{(member.createdAt||inServer)&&<><b>Member since</b>
        <div className="community-member-since">
          {member.createdAt&&<span>
            <ProfileSinceIcon className="mooted-member-icon" label="Mooted">
              <img src="/mooted-profile-logo.png" alt="Mooted" />
            </ProfileSinceIcon>
            {date(member.createdAt)}
          </span>}
          {inServer&&<span>
            <ProfileSinceIcon className="community-member-icon" label={community.name}>
              {community.iconUrl ? (
                <img src={community.iconUrl} alt={community.name} />
              ) : (
                community.name.slice(0, 2).toUpperCase()
              )}
            </ProfileSinceIcon>
            {date(member.joinedAt)}
          </span>}
        </div></>}
        <BotCreator member={member}/>
        {!inServer&&<p className="community-profile-outside">Not in this server</p>}
        {inServer&&<>
        <div className="community-profile-role-heading">
          <b>Roles</b>
          <span className="desktop-profile-role-editor"><MemberRolePicker member={{...member,roleIds:member.roleIds||[]}} roles={allRoles||[]} communityId={community.id} canManage={Boolean(community.owner||permissions?.manageRoles)} reload={reloadCommunity}/></span>

        </div>
        <ProfileRoleChips member={member} roles={roles} communityId={community.id} canManage={Boolean(community.owner||permissions?.manageRoles)} reload={reloadCommunity}/>
        </>}
        {inServer&&(community.owner||permissions?.manageRoles||permissions?.manageNicknames||permissions?.moderateMembers)&&<button type="button" className="mobile-moderator-actions-button" onClick={()=>setModeratorActions(true)}><Settings/>Moderator actions<ChevronRight/></button>}
        {moderatorActions&&<ModeratorActions member={member} community={community} onClose={()=>setModeratorActions(false)} onUpdated={reloadCommunity}/>}

      </section>
      <footer>
        {self ? (
          <button
            className="note-edit-profile"
            onClick={() => {
              openProfileEditorFromSheet(close);
            }}
          >
            <Pencil />
            Edit profile
          </button>
        ) : (
          <MiniProfileMessage member={member} onClose={close} EmojiPanel={ServerEmojiPicker} communityId={community.id}/>
        )}
      </footer>
          </>}
</div></MobileProfileSheet>
  );
}
