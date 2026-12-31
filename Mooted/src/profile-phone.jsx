// Settings › Profile on phones: your profile on top, then one labelled box for everything you can change.
import React from 'react';
import {Ban, ChevronRight, CircleX, ImagePlus, Pencil, Plus, Trash2} from 'lucide-react';
import {AvatarDecoration, ProfileEffect, ProfileFrame, avatarDecorationClass, frameClass, useDecorationPickers} from './decorations.jsx';
import {findDecoration} from './decorations.js';
import {EmojiFieldButton} from './emoji-field-button.jsx';
import {MobileAppSheet} from './mobile-app-sheet.jsx';
import {NameText} from './name-style.jsx';
import {ProfileBadges, profileBadgeList} from './profile-badge.jsx';
import {ProfileLocalTime, ProfileTimeEditor} from './profile-local-time.jsx';
import {ServerTagPicker} from './server-tags.jsx';
import {profileThemeClass} from './colour-themes.js';
import {NAMEPLATES_ENABLED, PROFILE_BANNERS_ENABLED, PROFILE_DECORATIONS_ENABLED, PROFILE_THEMES_ENABLED, SERVER_TAGS_ENABLED} from './features.js';
import './profile-phone.css';

function Field({label, setting = label, children, className = ''}) {
  return <div className={`psf-field ${className}`} data-setting={setting}><h3>{label}</h3>{children}</div>;
}

function Row({label, value, onClick, disabled, children, ...rest}) {
  return <button type="button" className="psf-row" aria-label={`${label}: ${value}. Change`} disabled={disabled} onClick={onClick} {...rest}>{children || <span>{value}</span>}<ChevronRight aria-hidden="true"/></button>;
}

function Colour({label, value, picked = value, disabled, onChange, onRemove}) {
  return <div className="psf-colour">
    <label><i style={{background: value || 'none'}} aria-hidden="true">{!value && <Plus/>}</i><span><b>{label}</b><small>{value ? value.toUpperCase() : 'None'}</small></span>
      <input type="color" aria-label={`${label} colour`} value={picked} disabled={disabled} onChange={event => onChange(event.target.value)}/></label>
    {onRemove && <button type="button" aria-label={`Remove ${label.toLowerCase()} colour`} disabled={disabled} onClick={onRemove}><CircleX aria-hidden="true"/></button>}
  </div>;
}

// Primary alone colours your banner and buttons. Adding an accent blends the two over your whole profile.
function ThemeColours({theme, accent, disabled, change}) {
  const two = PROFILE_THEMES_ENABLED && theme.enabled;
  return <div className="psf-colours">
    <Colour label="Primary" value={two ? theme.primary : accent} disabled={disabled} onChange={value => two ? change('profileTheme', {...theme, primary: value}) : change('accentColor', value)}/>
    {PROFILE_THEMES_ENABLED && <Colour label="Accent" value={two ? theme.secondary : ''} picked={theme.secondary} disabled={disabled} onChange={value => change('profileTheme', {...theme, enabled: true, primary: two ? theme.primary : accent, secondary: value})}
      onRemove={two ? () => change('profileTheme', {...theme, enabled: false}) : null}/>}
  </div>;
}

// With a picture already set, the pencil asks whether to change or remove it. Without one it goes straight to your photos.
function PictureSheet({kind, onPick, onRemove, onClose}) {
  return <MobileAppSheet title={kind === 'banner' ? 'Banner' : 'Avatar'} kind="profile-picture" onClose={onClose}><div className="psf-picture-options">
    <button type="button" onClick={() => { onPick(); onClose(); }}><ImagePlus aria-hidden="true"/>Choose a new picture</button>
    <button type="button" className="danger" onClick={() => { onRemove(); onClose(); }}><Trash2 aria-hidden="true"/>Remove {kind}</button>
  </div></MobileAppSheet>;
}

export function ProfilePhone({user, shown, draft, change, changeTime, saving, avatar, banner, hasAvatar, themed, limit, links, pickAvatar, pickBanner, onRemoveAvatar, onRemoveBanner, tag, onTag, onUsername, onConnections, EmojiPicker, Select, status, badges, openBadges, children}) {
  const [picture, setPicture] = React.useState(null), look = draft.decorations, name = draft.displayName || user.username;
  const {open, picker} = useDecorationPickers({user: shown, value: look, onChange: value => change('decorations', value)});
  const badgeUser = {...user, settings: {...user.settings, badgePreferences: draft.badgePreferences}}, hasBadges = profileBadgeList(badgeUser).length > 0;
  const connected = [links.githubConnection?.length && 'GitHub', links.twitchConnection && 'Twitch', links.websiteConnection?.length && 'Website'].filter(Boolean).join(', ') || 'None';
  const decoration = (kind, label) => { const item = findDecoration(kind, look?.[kind]); return <Field label={label}><Row label={label} value={item?.name || 'None'} disabled={saving} onClick={() => open(kind)}>{item ? null : <Ban className="psf-none" aria-hidden="true"/>}<span>{item?.name || 'None'}</span></Row></Field>; };
  return <>
    <section className={`ps-card psf-hero${frameClass(shown)}${profileThemeClass(draft.profileTheme)}`} aria-label="Your profile" style={themed}>
      <ProfileEffect id={look?.effect}/><ProfileFrame id={look?.frame}/>
      <div className="ps-banner" style={banner ? {background: `url(${JSON.stringify(banner)}) center/cover`} : undefined}/>
      {PROFILE_BANNERS_ENABLED && <button type="button" className="psf-pencil is-banner" data-setting="Banner" aria-label="Change your banner" disabled={saving} onClick={() => banner ? setPicture('banner') : pickBanner()}><Pencil aria-hidden="true"/></button>}
      <div className="ps-face">
        <button type="button" className={avatarDecorationClass(shown).trim() || undefined} data-setting="Avatar" aria-label="Change your avatar" disabled={saving} onClick={() => hasAvatar ? setPicture('avatar') : pickAvatar()}>
          {avatar ? <img src={avatar} alt=""/> : name[0]}<AvatarDecoration id={look?.avatar} live/><span className="psf-pencil" aria-hidden="true"><Pencil/></span>
        </button>
        <div className="ps-status-wrap">{status}</div>
      </div>
      <h2 className="psf-name is-name"><NameText name={name} look={look?.name}/></h2>
      <div className="psf-handle"><span>{user.username}{draft.pronouns ? ` · ${draft.pronouns}` : ''}</span><ProfileBadges user={badgeUser}/>
        {!hasBadges && <button type="button" className="ps-pill ps-badge-button" aria-label="Customise your badges" onClick={openBadges}><Plus aria-hidden="true"/>Badges</button>}</div>
    </section>

    <section className="psf-form" aria-label="Edit your profile">
      <Field label="Display name"><div className="psf-input"><input aria-label="Display name" value={draft.displayName} placeholder={user.username} disabled={saving} autoComplete="off" onChange={event => change('displayName', event.target.value)}/>
        {draft.displayName && <button type="button" aria-label="Clear display name" disabled={saving} onPointerDown={event => event.preventDefault()} onClick={() => change('displayName', '')}><CircleX aria-hidden="true"/></button>}</div></Field>
      {PROFILE_DECORATIONS_ENABLED && <Field label="Name style"><Row label="Name style" value={look?.name ? 'Set' : 'None'} disabled={saving} onClick={() => open('name')}><span className="psf-name-art ps-name-art"><NameText name={name} look={look?.name}/></span></Row></Field>}
      <Field label="Username"><Row label="Username" value={user.username} onClick={onUsername}/></Field>
      <Field label="Pronouns"><div className="psf-input"><input aria-label="Pronouns" value={draft.pronouns || ''} maxLength={30} placeholder="Add pronouns" disabled={saving} autoComplete="off" onChange={event => change('pronouns', event.target.value)}/></div></Field>
      <Field label="Badges" setting="Customise your badges"><button type="button" className="psf-row ps-badge-button" aria-label="Customise your badges" disabled={saving} onClick={openBadges}>{hasBadges ? <ProfileBadges user={badgeUser}/> : <span className="is-empty">No badges showing</span>}<ChevronRight aria-hidden="true"/></button></Field>
      <Field label="About me" className="psf-bio"><div className="psf-input"><textarea aria-label="About me" rows={5} value={draft.aboutMe} maxLength={limit} placeholder="Tell people a little about yourself" disabled={saving} onChange={event => change('aboutMe', event.target.value)}/>
        <EmojiFieldButton label="Add emoji to About me" Picker={EmojiPicker} selector=".psf-bio textarea" value={draft.aboutMe} maxLength={limit} onChange={value => change('aboutMe', value)}/><small aria-label={`${limit - draft.aboutMe.length} characters left`}>{limit - draft.aboutMe.length}</small></div></Field>
      {PROFILE_DECORATIONS_ENABLED && <>{decoration('avatar', 'Avatar decoration')}{decoration('effect', 'Profile effect')}{decoration('frame', 'Profile frame')}{NAMEPLATES_ENABLED && decoration('nameplate', 'Nameplate')}</>}
      {SERVER_TAGS_ENABLED && <Field label="Server tag" className="psf-tag"><ServerTagPicker compact value={tag} disabled={saving} onChange={onTag}/></Field>}
      <Field label={PROFILE_THEMES_ENABLED ? 'Profile theme' : 'Profile colour'} setting="Profile theme" className="psf-theme"><ThemeColours theme={draft.profileTheme} accent={draft.accentColor} disabled={saving} change={change}/></Field>
      <Field label="Local time" setting="Profile local time" className="psf-time"><div className="psf-row ps-facts">{draft.profileTimeEnabled ? <ProfileLocalTime user={user} previewSettings={{profileTimeZone: draft.profileTimeZone, profileTimeEnabled: true}}/> : <span className="is-empty">Hidden</span>}<ProfileTimeEditor compact user={{...user, settings: shown.settings}} Select={Select} onSave={changeTime}/></div></Field>
      <Field label="Connections"><Row label="Connections" value={connected} onClick={onConnections}/></Field>
    </section>
    {badges}{picker}{children}
    {picture && <PictureSheet kind={picture} onPick={picture === 'banner' ? pickBanner : pickAvatar} onRemove={picture === 'banner' ? onRemoveBanner : onRemoveAvatar} onClose={() => setPicture(null)}/>}
  </>;
}
