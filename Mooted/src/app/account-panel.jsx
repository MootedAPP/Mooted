// Your own bar at the bottom left.
import React from 'react';
import {createPortal} from 'react-dom';
import {ArrowRight, X, Users, FileText, Gamepad2, Trash2, Pencil, Smile} from 'lucide-react';
import {useHoverPopout} from '../use-hover-popout.js';
import {canShowStatus, splitStatus, joinStatus} from '../status-value.js';
import {StatusText} from '../status-text.jsx';
import {PresenceStatusMenu} from '../presence-status-menu.jsx';
import {NameText} from '../name-style.jsx';
import {AccountSwitcher} from '../account-switcher.jsx';
import {ActivityLine, ActivityCard, useActivity} from '../rich-presence.jsx';
import {ServerTag} from '../server-tags.jsx';
import {profileThemeStyle,profileThemeClass} from '../colour-themes.js';
import {HoverBackground} from '../animated-media.jsx';
import {ProfileBadges} from '../profile-badge.jsx';
import {ProfileBio} from '../profile-bio.jsx';
import {anchorStatusToolbar} from '../status-toolbar-anchor.js';
import {AccountVoiceMenu} from '../account-voice-menu.jsx';
import {MootedSelect} from '../mooted-select.jsx';
import {safeHex} from '../safe-colour.js';
import {prefersReducedMotion} from '../motion-preference.js';
import {Nameplate, ProfileEffect, ProfileFrame, nameplateClass, frameClass} from '../decorations.jsx';
import {AccountMicIcon, AccountSpeakerIcon, AccountSettingsIcon, AccountTooltip, AccountStatusRoll} from '../account-bar.jsx';
import {UserAvatar} from './user-avatar.jsx';
import {ServerEmojiPicker} from './emoji-picker.jsx';

export function BottomAccountPanel({
  user,
  saveProfile,
  logout,
  openSettings,
  openVoiceSettings,
  onUser,
  voiceActive = false,
  voiceState = {},
}) {
  const playing=Boolean(useActivity(user.id))&&!voiceActive&&canShowStatus(user);
  const [open, setOpen] = React.useState(false);
  const [statusOpen, setStatusOpen] = React.useState(false);
  const [accountFlyout,setAccountFlyout]=React.useState(false);
  const saveVoiceSettings=async changes=>{const response=await fetch('/api/settings',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(changes)});if(!response.ok)throw Error('Could not save settings.');onUser((await response.json()).user)};
  const statusTrigger=React.useRef(null),statusPopup=React.useRef(null),accountTrigger=React.useRef(null),accountPopup=React.useRef(null);
  const statusHover=useHoverPopout({open:statusOpen,onClose:()=>setStatusOpen(false),triggerRef:statusTrigger,popupRef:statusPopup,extraSelector:'.presence-duration-menu'});
  const accountHover=useHoverPopout({open:accountFlyout,onClose:()=>setAccountFlyout(false),triggerRef:accountTrigger,popupRef:accountPopup});

  const [manageOpen, setManageOpen] = React.useState(false);
  const [customStatusOpen, setCustomStatusOpen] = React.useState(false);
  const [statusEmojiOpen, setStatusEmojiOpen] = React.useState(false);
  const [statusEmojiGroups,setStatusEmojiGroups]=React.useState([]);
  const statusFormRef=React.useRef(null),manageDialogRef=React.useRef(null);
  React.useEffect(()=>{
    if(!customStatusOpen&&!manageOpen)return;
    const previous=document.activeElement;
    const roots=Array.from(document.querySelectorAll('.mooted-app'));
    const states=roots.map(root=>root.inert);roots.forEach(root=>{root.inert=true});
    const frame=requestAnimationFrame(()=>{const dialog=manageOpen?manageDialogRef.current:statusFormRef.current;dialog?.querySelector(manageOpen?'button':'input')?.focus()});
    return()=>{cancelAnimationFrame(frame);roots.forEach((root,index)=>{root.inert=states[index]});if(previous?.isConnected)previous.focus?.({preventScroll:true})};
  },[customStatusOpen,manageOpen]);
  const [statusPickerPosition,setStatusPickerPosition]=React.useState({left:12,top:12});
  React.useLayoutEffect(()=>{if(!statusEmojiOpen)return;const position=()=>{const box=statusFormRef.current?.getBoundingClientRect();if(!box)return;const width=Math.min(360,innerWidth-24),height=Math.min(480,innerHeight-24);setStatusPickerPosition({left:Math.max(12,box.left-width-12),top:Math.max(12,Math.min(box.top,innerHeight-height-12))})};position();window.addEventListener('resize',position);return()=>window.removeEventListener('resize',position)},[statusEmojiOpen]);
  React.useEffect(()=>{if(!customStatusOpen)return;let active=true;fetch("/api/emoji-picker").then(r=>r.ok?r.json():Promise.reject()).then(d=>{if(active)setStatusEmojiGroups(d.groups||[])}).catch(()=>{});return()=>{active=false}},[customStatusOpen]);
  const [statusDraft, setStatusDraft] = React.useState(()=>splitStatus(user.customStatus).text);
  const [statusEmoji,setStatusEmoji]=React.useState(()=>splitStatus(user.customStatus).emoji);
  const statusEmojiImage=statusEmojiGroups.flatMap(group=>group.emojis||[]).find(emoji=>`:${emoji.communityId}_${emoji.name}:`===statusEmoji);
  const [accountActionsOpen, setAccountActionsOpen] = React.useState(false);
  const root = React.useRef(null);
  // The profile card fades out before it unmounts (it fades in through CSS).
  const closeProfileCard = React.useCallback(() => {
    setStatusOpen(false);
    const card = root.current?.querySelector(".moot-user-card");
    if (!card || card.classList.contains("profile-card-closing") || prefersReducedMotion()) {
      if (!card?.classList.contains("profile-card-closing")) setOpen(false);
      return;
    }
    card.classList.add("profile-card-closing");
    let done = false;
    const finish = () => { if (!done) { done = true; setOpen(false); } };
    card.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: "ease-in", fill: "forwards" })
      .finished.then(finish, finish);
    setTimeout(finish, 260); // never leave the card stuck if animations are paused
  }, [setOpen]);
  React.useEffect(() => {
    const dismiss = (e) => {
      if (open && !root.current?.contains(e.target)) closeProfileCard();
    };
    document.addEventListener("mousedown", dismiss);
    return () => document.removeEventListener("mousedown", dismiss);
  }, [open]);
  React.useEffect(() => {
    const dismiss = (e) => {
      if (
        statusEmojiOpen &&
        !e.target.closest?.('.status-emoji-popout,[aria-label="Choose emoji"]')
      )
        setStatusEmojiOpen(false);
    };
    document.addEventListener("pointerdown", dismiss, true);
    return () => document.removeEventListener("pointerdown", dismiss, true);
  }, [statusEmojiOpen]);
  React.useEffect(() => {
    const escape = (e) => {
      if (e.key !== "Escape") return;
      if (statusEmojiOpen) setStatusEmojiOpen(false);
      else if (customStatusOpen) setCustomStatusOpen(false);
      else if (manageOpen) setManageOpen(false);
      else if (open) closeProfileCard();
      else setStatusOpen(false);
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [manageOpen, customStatusOpen, statusEmojiOpen, open, closeProfileCard]);
  const copy = async (value) => {
    try {
      await navigator.clipboard.writeText(String(value));
    } catch {}
  };
  const statusLabel =
    user.status === "dnd"
      ? "Do not disturb"
      : user.status[0].toUpperCase() + user.status.slice(1);
  return (
    <div className={"account-strip"+(nameplateClass(user)?" has-account-nameplate":"")} ref={root} style={{ "--account-accent": safeHex(user.settings?.accentColor, "#625bea") }}>
      {nameplateClass(user) && <span className="account-nameplate has-mdec-np" aria-hidden="true"><Nameplate id={user.decorations?.nameplate}/></span>}
      <button
        className="account-identity"
        aria-label={`Open user menu for ${user.displayName}`}
        aria-expanded={open}
        onClick={() => {
          if (open) closeProfileCard();
          else {
            setOpen(true);
            setStatusOpen(false);
          }
        }}
      >
        <UserAvatar user={user} presence />
        <div className="account-name">
          <div className="account-display-name"><b><NameText user={user}/></b><ServerTag userId={user.id}/></div>
          <AccountStatusRoll username={user.username}>{playing?<span className="account-playing"><Gamepad2 aria-hidden="true"/><span><StatusText text={user.customStatus||statusLabel}/></span></span>:<ActivityLine userId={user.id} customStatus={user.customStatus} visible={canShowStatus(user)} className="account-activity"><span><StatusText text={(canShowStatus(user)&&user.customStatus) || statusLabel}/></span></ActivityLine>}</AccountStatusRoll>
        </div>
      </button>
      <button
        className={voiceState.muted ? "voice-control-active" : ""}
        aria-label={voiceState.muted ? "Unmute microphone" : "Mute microphone"}
        onClick={() => window.dispatchEvent(new Event("mooted-voice-mute"))}
      >
        <AccountMicIcon muted={voiceState.muted}/>
        <AccountTooltip label={voiceState.muted ? "Unmute microphone" : "Mute microphone"} shortcut="mute" bindings={user?.settings?.shortcuts}/>
      </button>
      <AccountVoiceMenu kind="input" active={voiceState.muted} settings={user.settings} onSave={saveVoiceSettings} onOpenSettings={openVoiceSettings}/>
      <button
        className={voiceState.deafened ? "voice-control-active" : ""}
        aria-label={voiceState.deafened ? "Undeafen" : "Deafen"}
        onClick={() => window.dispatchEvent(new Event("mooted-voice-deafen"))}
      >
        <AccountSpeakerIcon deafened={voiceState.deafened}/>
        <AccountTooltip label={voiceState.deafened ? "Undeafen" : "Deafen"} shortcut="deafen" bindings={user?.settings?.shortcuts}/>
      </button>
      <AccountVoiceMenu kind="output" active={voiceState.deafened} settings={user.settings} onSave={saveVoiceSettings} onOpenSettings={openVoiceSettings}/>
      <button aria-label="User settings" onClick={openSettings}>
        <AccountSettingsIcon/>
        <AccountTooltip label="User settings" shortcut="settings" bindings={user?.settings?.shortcuts}/>
      </button>
      {open && (
        <div role="dialog" aria-label="Your profile and account" className={"moot-user-card"+frameClass(user)+profileThemeClass(user.settings?.profileTheme)} style={{ "--profile-accent": safeHex(user.settings?.accentColor, "#625bea"),...profileThemeStyle(user.settings?.profileTheme) }}>
          <ProfileEffect id={user.decorations?.effect}/><ProfileFrame id={user.decorations?.frame}/>
          <HoverBackground className={`moot-user-banner${user.bannerUrl ? " has-banner" : ""}`} src={user.bannerUrl} playAnimation style={url=>url ? { "--account-banner": `url("${url}")` } : undefined}/>
          <UserAvatar user={user} className="moot-user-avatar profile-full-trigger" playAnimation presence decorationLive role="button" tabIndex={0} aria-label="View your full profile" onClick={()=>{setOpen(false);window.dispatchEvent(new CustomEvent('mooted-open-full-profile',{detail:{member:{...user,self:true}}}))}} onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();setOpen(false);window.dispatchEvent(new CustomEvent('mooted-open-full-profile',{detail:{member:{...user,self:true}}}))}}}/>
            <button
              className={`account-status-bubble${user.customStatus ? " has-status" : ""}`}
              aria-label={user.customStatus ? "Edit your status" : "Set your status"}
              onClick={() => {
                setStatusDraft(splitStatus(user.customStatus).text);
                setStatusEmoji(splitStatus(user.customStatus).emoji);
                setCustomStatusOpen(true);
                setOpen(false);
              }}
            >
              <span>{!user.customStatus&&<Pencil className="account-status-pencil" aria-hidden="true"/>}<StatusText text={user.customStatus || "What are you currently obsessed with?"}/></span>
            </button>
            {user.customStatus&&<div ref={anchorStatusToolbar} className="account-status-toolbar" role="group" aria-label="Status actions">
              <button type="button" aria-label="Edit status" title="Edit status" onClick={()=>{setStatusDraft(splitStatus(user.customStatus).text);setStatusEmoji(splitStatus(user.customStatus).emoji);setCustomStatusOpen(true);setOpen(false)}}><Pencil size={17}/></button>
              <button type="button" aria-label="Clear status" title="Clear status" onClick={async()=>{await saveProfile({customStatus:''});setStatusDraft('');setStatusEmoji('')}}><Trash2 size={17}/></button>
            </div>}
          <div className="moot-user-content">
            <h2 className="moot-user-name"><span><NameText user={user}/></span><ServerTag userId={user.id} interactive/></h2>
            <div className="moot-username mini-username-row">
              <span>{user.username}</span><ProfileBadges user={user}/>
            </div>
            {user.pronouns&&<p className="moot-pronouns">{user.pronouns}</p>}
            <ActivityCard userId={user.id} visible={canShowStatus(user)}/>

            {user.settings.aboutMe && (
              <section className="moot-about">
                <ProfileBio text={user.settings.aboutMe} onView={()=>{setOpen(false);window.dispatchEvent(new CustomEvent('mooted-open-full-profile',{detail:{member:{...user,self:true}}}))}}/>
              </section>
            )}
            <div className="moot-action-group">
              <button ref={statusTrigger} aria-haspopup="menu" aria-expanded={statusOpen} onMouseEnter={()=>{if(!accountHover.isPinned())statusHover.hover(()=>{setStatusOpen(true);setAccountFlyout(false)})}} onFocus={()=>{if(!accountHover.isPinned())statusHover.hover(()=>{setStatusOpen(true);setAccountFlyout(false)})}} onClick={()=>statusHover.pin(()=>{setStatusOpen(true);setAccountFlyout(false)})}>
                <i className={`presence-dot status-${user.status}`} />
                <span>{statusLabel}</span>
                <ArrowRight />
              </button>
              <button
                ref={accountTrigger} aria-haspopup="dialog" aria-expanded={accountFlyout}
                onMouseEnter={()=>{if(!statusHover.isPinned())accountHover.hover(()=>{setAccountFlyout(true);setStatusOpen(false)})}}
                onFocus={()=>{if(!statusHover.isPinned())accountHover.hover(()=>{setAccountFlyout(true);setStatusOpen(false)})}}
                onClick={()=>accountHover.pin(()=>{setAccountFlyout(true);setStatusOpen(false)})}
              >
                <Users />
                <span>Switch accounts</span>
                <ArrowRight />
              </button>
              <button onMouseEnter={()=>{if(!statusHover.isPinned())setStatusOpen(false);if(!accountHover.isPinned())setAccountFlyout(false)}} onClick={() => copy(user.publicId, "User ID copied")}>
                <FileText />
                <span>Copy user ID</span>
              </button>
            </div>
            <button
              className="moot-edit-profile"
              onClick={() => {
                openSettings();
                setOpen(false);
              }}
            >
              <Pencil />
              Edit profile
            </button>
          </div>
          {accountFlyout&&<div ref={accountPopup} className="account-switch-hover-menu" role="dialog" aria-label="Switch accounts" onKeyDown={event=>{if(event.key==='Escape'){event.stopPropagation();setAccountFlyout(false)}}}><AccountSwitcher user={user} compact onManage={()=>{setAccountFlyout(false);setManageOpen(true);setOpen(false);setStatusOpen(false)}}/></div>}
          {statusOpen&&<PresenceStatusMenu menuRef={statusPopup} saveProfile={saveProfile} onClose={()=>setStatusOpen(false)}/>}
        </div>
      )}
      {manageOpen && createPortal(
        <div
          className="manage-accounts-shade manage-accounts-layer"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setManageOpen(false);
              setAccountActionsOpen(false);
            }
          }}
        >
          <div ref={manageDialogRef} className="manage-accounts-modal" role="dialog" aria-modal="true" aria-labelledby="manage-accounts-title">
            <header>
              <h3 id="manage-accounts-title">Manage accounts</h3>
              <button type="button" aria-label="Close manage accounts" onClick={() => setManageOpen(false)}>
                <X />
              </button>
            </header>
            <AccountSwitcher user={user}/>
          </div>
        </div>
      ,document.body)}
      {customStatusOpen && createPortal(
        <div
          className="status-editor-shade status-editor-layer"
          onMouseDown={(e) =>
            e.target === e.currentTarget && setCustomStatusOpen(false)
          }
        >
          <form
            ref={statusFormRef} className="status-editor-modal" role="dialog" aria-modal="true" aria-label="Set your status"
            onSubmit={async (e) => {
              e.preventDefault();
              await saveProfile({ customStatus: joinStatus(statusEmoji,statusDraft) });
              setStatusEmojiOpen(false);
              setCustomStatusOpen(false);
            }}
          >
            <header>
              <h2>Set your status</h2>
              <button
                type="button"
                onClick={() => {
                  setStatusEmojiOpen(false);
                  setCustomStatusOpen(false);
                }}
              >
                <X />
              </button>
            </header>
            <div className="status-profile-preview" style={{ "--status-accent": safeHex(user.settings?.accentColor, "#7168f5") }}>
              <div className="status-preview-banner" style={user.bannerUrl ? { backgroundImage: "url(" + user.bannerUrl + ")" } : undefined} />
              <UserAvatar user={user} className="status-preview-avatar" presence />
              <div className="status-preview-identity">
                <h3>{user.displayName}<ServerTag userId={user.id} /></h3>
                <ProfileBadges user={user} />
              </div>
              <span>{user.username}{user.pronouns && <> {"\u00b7"} {user.pronouns}</>}</span>
              {(statusEmoji || statusDraft) && (
                <p className="status-preview-live">
                  {statusEmoji && (
                    <span className="status-selected-emoji">
                      {statusEmojiImage ? <img src={statusEmojiImage.imageUrl} alt={":" + statusEmojiImage.name + ":"} /> : statusEmoji.startsWith(":") ? <Smile size={18} /> : statusEmoji}
                    </span>
                  )}
                  {statusDraft}
                </p>
              )}
            </div>
            <div className="status-field-heading"><label htmlFor="custom-status-text">Status</label><span className="status-count">{joinStatus(statusEmoji,statusDraft).length}/128</span></div>
            <label className="status-input">
              <button
                type="button"
                aria-label="Choose emoji"
                onClick={() => setStatusEmojiOpen((value) => !value)}
              >
                {statusEmojiImage?<img className="status-selected-image" src={statusEmojiImage.imageUrl} alt={`:${statusEmojiImage.name}:`}/>:statusEmoji&&!statusEmoji.startsWith(":")?statusEmoji:<Smile size={24}/>}
              </button>
              <input
                autoFocus
                id="custom-status-text"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                data-ms-editor="false"
                maxLength="128"
                value={statusDraft}
                onChange={(e) => {const parts=splitStatus(e.target.value);if(parts.emoji)setStatusEmoji(parts.emoji);setStatusDraft(parts.text)}}
                placeholder="What’s happening?"
              />
            </label>
            {statusEmoji&&<button type="button" className="status-remove-emoji" onClick={()=>setStatusEmoji('')}>Remove emoji</button>}
            {statusEmojiOpen && createPortal(<div className="status-emoji-picker status-emoji-popout" style={statusPickerPosition} role="dialog" aria-label="Choose status emoji"><ServerEmojiPicker onClose={()=>setStatusEmojiOpen(false)} groups={statusEmojiGroups} emojiOnly onPick={emoji=>{setStatusEmoji(emoji);setStatusEmojiOpen(false)}}/></div>,document.body)}
            <footer className="status-editor-footer"><label className="status-clear">
              <span>Clear after</span>
              <MootedSelect aria-label="Clear status after" defaultValue="24 hours">
                <option>24 hours</option>
                <option>4 hours</option>
                <option>1 hour</option>
                <option>Never</option>
              </MootedSelect>
            </label>
            <button type="submit" className="status-update">Save</button></footer>
          </form>
        </div>
      ,document.body)}
    </div>
  );
}
