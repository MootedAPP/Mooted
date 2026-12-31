// Settings › Profile: your real profile, edited where you see it. Decoration tiles on the left, the profile in the
// middle and its board on the right. Everything goes through the settings draft and its save bar, except the board,
// whose widgets save by themselves.
import React from 'react';
import {createPortal} from 'react-dom';
import {ArrowUpDown, Ellipsis, MessageCircle, Pencil, Plus, X} from 'lucide-react';
import {AvatarDecoration, DecorationTiles, ProfileEffect, ProfileFrame, avatarDecorationClass, frameClass} from './decorations.jsx';
import {BadgeSettings} from './badge-settings.jsx';
import {EmojiFieldButton} from './emoji-field-button.jsx';
import {ProfileBadges, profileBadgeList} from './profile-badge.jsx';
import {ProfileBlog} from './profile-blog.jsx';
import {ProfileBoard} from './full-profile-board.jsx';
import {ActivityCard} from './rich-presence.jsx';
import {ProfileGitHubConnection} from './github-connections.jsx';
import {ProfileLocalTime, ProfileTimeEditor} from './profile-local-time.jsx';
import {StatusText} from './status-text.jsx';
import {ProfileTabSettings, TAB_NAMES} from './profile-tab-settings.jsx';
import MessageMarkdown from './message-markdown.jsx';
import {NameText} from './name-style.jsx';
import {RecentGames} from './recent-games.jsx';
import {ServerTagPicker} from './server-tags.jsx';
import {canShowStatus} from './status-value.js';
import {localDate} from './local-date.js';
import {normaliseProfileTabs} from './profile-tabs.js';
import {profileThemeStyle,profileThemeClass} from './colour-themes.js';
import {prefersReducedMotion} from './motion-preference.js';
import {useProfileWidgets} from './profile-widgets.jsx';
import {useMobileAppSheet} from './mobile-app-sheet.jsx';
import {PROFILE_BANNERS_ENABLED, PROFILE_THEMES_ENABLED} from './features.js';
import {ProfilePhone} from './profile-phone.jsx';
import './profile-studio.css';

const EASE = 'cubic-bezier(.3,.7,.2,1)';
const play = (node, frames, duration = 180, more) => { if (node?.animate && !prefersReducedMotion()) return node.animate(frames, {duration, easing: EASE, ...more}); };

// Fades the editor's window away, then carries on.
export function fadeProfileWindow(then) {
  const layer = document.querySelector('.ps-layer');
  if (layer?.dataset.closing) return;
  const fade = play(layer, [{opacity: 1}, {opacity: 0}], 170, {fill: 'forwards'});
  if (!fade) return then?.();
  layer.dataset.closing = 'true';
  play(layer.firstElementChild, [{transform: 'none'}, {transform: 'scale(.97)'}], 170, {fill: 'forwards'});
  if (then) { let done = false; const once = () => { if (!done) { done = true; then(); } }; fade.finished.then(once, once); setTimeout(once, 300); }
}

const IMAGES = 'image/png,image/jpeg,image/webp,image/gif';

// Text that turns into a box when clicked. Enter or clicking away keeps it, Escape puts the old text back.
function InPlace({label, value, onChange, children, empty, maxLength, disabled, rows, className = '', extra}) {
  const [before, setBefore] = React.useState(null), box = React.useRef(null), shown = React.useRef(null), editing = before !== null;
  React.useEffect(() => { if (editing) { const field = box.current; field.focus({preventScroll: true}); field.setSelectionRange(field.value.length, field.value.length); } }, [editing]);
  const finish = again => { setBefore(null); if (again) requestAnimationFrame(() => shown.current?.focus({preventScroll: true})); };
  const keys = event => {
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); event.nativeEvent.stopImmediatePropagation(); if (value !== before) onChange(before); finish(true); }
    else if (event.key === 'Enter' && !event.nativeEvent.isComposing && (!rows || event.ctrlKey || event.metaKey)) { event.preventDefault(); finish(true); }
  };
  const Box = rows ? 'textarea' : 'input';
  if (editing) return <div className={`ps-edit ${className}`} data-setting={label} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget) && !document.querySelector('.emoji-field-popout')) finish(); }}>
    <Box ref={box} aria-label={label} value={value} rows={rows} maxLength={maxLength} placeholder={empty} disabled={disabled} onKeyDown={keys} onChange={event => onChange(event.target.value)}/>{extra}
  </div>;
  return <button type="button" ref={shown} className={`ps-text ${className}${value ? '' : ' is-empty'}`} data-setting={label} aria-label={`${label}: ${value || 'not set'}. Edit`} disabled={disabled} onClick={event => { if (!event.target.closest('a')) setBefore(value); }}>
    <span className="ps-shown">{value ? children || value : empty}</span><Pencil aria-hidden="true"/>
  </button>;
}

// Your custom status: a speech bubble on the banner that turns into a text box when clicked.
function StatusInPlace({value, disabled, onChange}) {
  const [before, setBefore] = React.useState(null), box = React.useRef(null), shown = React.useRef(null), editing = before !== null;
  React.useEffect(() => { if (editing) { const field = box.current; field.focus({preventScroll: true}); field.setSelectionRange(field.value.length, field.value.length); } }, [editing]);
  const finish = again => { setBefore(null); if (again) requestAnimationFrame(() => shown.current?.focus({preventScroll: true})); };
  const keys = event => {
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); event.nativeEvent.stopImmediatePropagation(); if (value !== before) onChange(before); finish(true); }
    else if (event.key === 'Enter' && !event.nativeEvent.isComposing) { event.preventDefault(); finish(true); }
  };
  if (editing) return <div className="ps-edit ps-status-edit" data-setting="Status" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) finish(); }}>
    <input ref={box} aria-label="Custom status" value={value} maxLength={80} placeholder="Set a status" disabled={disabled} onKeyDown={keys} onChange={event => onChange(event.target.value)}/>
  </div>;
  return <button type="button" ref={shown} className={`profile-status-bubble ps-status-field${value ? '' : ' is-empty'}`} data-setting="Status" aria-label={`Custom status: ${value || 'not set'}. Edit`} disabled={disabled} onClick={() => setBefore(value)}>
    <span>{value ? <StatusText text={value}/> : 'Set a status'}</span><Pencil aria-hidden="true"/>
  </button>;
}

// Floats over the profile, so opening it moves nothing. Clicking away or Escape closes it.
function BadgesPopout({onClose, children}) {
  const phone = useMobileAppSheet(), box = React.useRef(null), close = React.useRef(onClose); close.current = onClose;
  React.useEffect(() => {
    const away = event => { if (!box.current?.contains(event.target) && !event.target.closest?.('.ps-badge-button')) close.current(); };
    const keys = event => { if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); close.current(); document.querySelector('.ps-badge-button')?.focus({preventScroll: true}); } };
    const opened = () => close.current();
    document.addEventListener('pointerdown', away, true); window.addEventListener('keydown', keys, true); window.addEventListener('mooted-open-badges', opened);
    return () => { document.removeEventListener('pointerdown', away, true); window.removeEventListener('keydown', keys, true); window.removeEventListener('mooted-open-badges', opened); };
  }, []);
  const panel = <div ref={box} className="ps-badges-popout" role="dialog" aria-modal={phone || undefined} aria-label="Customise your badges">{children}</div>;
  return phone ? createPortal(panel, document.body) : panel;
}

function Tile({label, onClick, onRemove, disabled, filled, wide, children, className = ''}) {
  return <span className={`ps-tile${wide ? ' is-wide' : ''}${filled ? ' is-filled' : ''} ${className}`}>
    <button type="button" className="ps-tile-open" aria-label={`Change ${label}`} title={`Change ${label}`} disabled={disabled} onClick={onClick}>{children}<i className="ps-plus" aria-hidden="true">{filled ? <Pencil/> : <Plus/>}</i></button>
    {onRemove && <button type="button" className="ps-tile-clear" aria-label={`Remove ${label}`} title={`Remove ${label}`} disabled={disabled} onClick={onRemove}><X aria-hidden="true"/></button>}
  </span>;
}

function Dot({label, value, disabled, onChange}) {
  return <label className="ps-dot" title={label} style={{'--ps-colour': value}}><input type="color" aria-label={label} value={value} disabled={disabled} onChange={event => onChange(event.target.value)}/></label>;
}

// One tile in your colours. The dots pick them; the plus adds a second colour and the X goes back to one.
function ThemeTile({theme, accent, disabled, onTheme, onAccent}) {
  const two = PROFILE_THEMES_ENABLED && theme.enabled;
  return <span className="ps-tile is-filled is-theme">
    <span className="ps-theme" style={{background: two ? `linear-gradient(${theme.primary}, ${theme.secondary})` : accent}}>
      {two ? <Dot label="Top colour" value={theme.primary} disabled={disabled} onChange={primary => onTheme({...theme, primary})}/> : <Dot label="Accent colour" value={accent} disabled={disabled} onChange={onAccent}/>}
      {two ? <Dot label="Bottom colour" value={theme.secondary} disabled={disabled} onChange={secondary => onTheme({...theme, secondary})}/>
        : PROFILE_THEMES_ENABLED && <button type="button" className="ps-dot-add" aria-label="Add a second colour" title="Add a second colour" disabled={disabled} onClick={() => onTheme({...theme, enabled: true, primary: accent})}><Plus aria-hidden="true"/></button>}
    </span>
    {two && <button type="button" className="ps-tile-clear" aria-label="Use one colour" title="Use one colour" disabled={disabled} onClick={() => onTheme({...theme, enabled: false})}><X aria-hidden="true"/></button>}
  </span>;
}

// On computers this is a window of its own: decorations down the left, the profile in the middle, its board on the right.
export function ProfileStudio({windowed = false, onClose, saveBar, user, draft, change, changeTime, saving, avatar, banner, hasAvatar, onImage, onRemoveAvatar, onRemoveBanner, tag, onTag, onUsername, onConnections, EmojiPicker, Select, Avatar}) {
  const avatarInput = React.useRef(null), bannerInput = React.useRef(null);
  const [badges, setBadges] = React.useState(false), [arranging, setArranging] = React.useState(false), [chosen, setChosen] = React.useState(null);
  const limit = user.entitlements?.maxBioLength || (user.entitlements?.active ? 300 : 150), look = draft.decorations, theme = draft.profileTheme;
  const settings = {...user.settings, ...draft};
  const shown = {...user, displayName: draft.displayName || user.username, avatarUrl: avatar, bannerUrl: banner, pronouns: draft.pronouns, decorations: look, settings};
  const member = React.useMemo(() => ({...user, self: true}), [user]), widgets = useProfileWidgets(member);
  // Mutual friends and servers are for visitors: they never show on your own profile.
  const tabs = normaliseProfileTabs(draft.profileTabs).filter(id => !['friends', 'communities'].includes(id)), tab = tabs.includes(chosen) ? chosen : tabs[0];
  // The signed-in user comes without connections, so they are read from the profile other people see.
  const [links, setLinks] = React.useState({});
  React.useEffect(() => { const stop = new AbortController(); fetch(`/api/users/${user.id}/profile`, {signal: stop.signal}).then(response => response.ok ? response.json() : null).then(data => { const found = data?.user || data; if (found) setLinks(found); }).catch(() => {}); return () => stop.abort(); }, [user.id]);
  const badgeUser = {...user, settings: {...user.settings, badgePreferences: draft.badgePreferences}}, hasBadges = profileBadgeList(badgeUser).length > 0;
  const file = (ref, type) => <input ref={ref} hidden type="file" accept={IMAGES} disabled={saving} onChange={event => { onImage(event.target.files[0], type); event.target.value = ''; }}/>;
  const frame = React.useRef(null), board = React.useRef(null);
  React.useLayoutEffect(() => { if (windowed) play(frame.current, [{transform: 'scale(.96)'}, {transform: 'none'}], 240); }, [windowed]);
  React.useEffect(() => { if (!windowed) return; const before = document.activeElement; frame.current?.focus({preventScroll: true}); return () => before?.isConnected && before.focus?.({preventScroll: true}); }, [windowed]);
  const shownTab = React.useRef(tab);
  React.useLayoutEffect(() => { if (shownTab.current !== tab) { shownTab.current = tab; play(board.current, [{opacity: 0, transform: 'translateY(5px)'}, {opacity: 1, transform: 'none'}], 200); } }, [tab]);
  // In the window both halves sit on one themed sheet, exactly like the big profile; on phones the profile on top carries the theme itself.
  const themed = {'--profile-accent': draft.accentColor, ...profileThemeStyle(theme)}, art = <><ProfileEffect id={look?.effect}/><ProfileFrame id={look?.frame}/></>;
  const boardSection = <section className="ps-board fpb" aria-label="Your board">
    <nav className="fpb-tabs" aria-label="Profile tabs">{tabs.map(id => <button type="button" key={id} className={tab === id ? 'active' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => setChosen(id)}>{TAB_NAMES[id]}</button>)}
      <button type="button" className="ps-arrange" data-setting="Profile tabs" aria-label="Reorder tabs" title="Reorder tabs" aria-expanded={arranging} onClick={() => setArranging(!arranging)}>{arranging ? <X aria-hidden="true"/> : <ArrowUpDown aria-hidden="true"/>}<span>Reorder</span></button></nav>
    {arranging && <ProfileTabSettings value={draft.profileTabs} disabled={saving} onChange={value => change('profileTabs', value)} onClose={() => setArranging(false)}/>}
    <div className="fpb-panel" key={tab} ref={board}>
      {tab === 'overview' ? <ProfileBoard member={member} showActivity={canShowStatus(user)} activity={<ActivityCard userId={user.id} visible={canShowStatus(user)}/>} widgets={widgets}/> : tab === 'activity' ? <RecentGames member={member} visible={canShowStatus(user)}/> : <ProfileBlog member={member} Avatar={Avatar}/>}
    </div>
  </section>;
  if (!windowed) return <div className="ps is-phone"><div className="ps-loose">
    <ProfilePhone {...{user, shown, draft, change, changeTime, saving, avatar, banner, hasAvatar, themed, limit, links, onRemoveAvatar, onRemoveBanner, tag, onTag, onUsername, onConnections, EmojiPicker, Select}} pickAvatar={() => avatarInput.current.click()} pickBanner={() => bannerInput.current.click()}
      status={<StatusInPlace value={draft.customStatus || ''} disabled={saving} onChange={value => change('customStatus', value)}/>}
      openBadges={() => setBadges(!badges)} badges={badges && <BadgesPopout onClose={() => setBadges(false)}><BadgeSettings user={user} value={draft.badgePreferences} disabled={saving} onChange={value => change('badgePreferences', value)}/></BadgesPopout>}>
      {boardSection}{file(avatarInput, 'icon')}{file(bannerInput, 'banner')}
    </ProfilePhone>
  </div></div>;
  const page = <div className="ps is-window">
    <aside className="ps-side" aria-label="Decorate your profile">
      <header><h2>Main profile</h2></header>
      <div className="ps-tiles">
      <DecorationTiles Tile={Tile} user={shown} value={look} disabled={saving} onChange={value => change('decorations', value)}
        avatar={<Tile label="avatar" filled className="is-avatar" disabled={saving} onClick={() => avatarInput.current.click()} onRemove={hasAvatar ? onRemoveAvatar : null}>{avatar ? <img src={avatar} alt=""/> : <b>{(draft.displayName || user.username || '?')[0]}</b>}</Tile>}
        banner={PROFILE_BANNERS_ENABLED && <section data-setting="Banner"><h3>Banner</h3><Tile label="banner" wide filled={Boolean(banner)} className="is-banner" disabled={saving} onClick={() => bannerInput.current.click()} onRemove={banner ? onRemoveBanner : null}><span className="ps-banner-art" style={{background: banner ? `url(${JSON.stringify(banner)}) center/cover` : PROFILE_THEMES_ENABLED && theme.enabled ? theme.primary : draft.accentColor}}/></Tile></section>}/>
      <section data-setting="Profile theme"><h3>{PROFILE_THEMES_ENABLED ? 'Profile theme' : 'Profile colour'}</h3>
        <ThemeTile theme={theme} accent={draft.accentColor} disabled={saving} onTheme={value => change('profileTheme', value)} onAccent={value => change('accentColor', value)}/>
      </section>
      </div>
      {file(avatarInput, 'icon')}{file(bannerInput, 'banner')}
    </aside>
    <div className="ps-main">
    <div className={`ps-sheet${frameClass(shown)}${profileThemeClass(theme)}`} style={themed}>
    {art}
    <section className={`ps-card${profileThemeClass(theme)}`} aria-label="Your profile" style={themed}>
      <div className="ps-banner" style={banner ? {background: `url(${JSON.stringify(banner)}) center/cover`} : undefined}/>
      <div className="ps-face">
        <button type="button" className={avatarDecorationClass(shown).trim() || undefined} data-setting="Avatar" aria-label="Change your avatar" title="Change avatar" disabled={saving} onClick={() => avatarInput.current.click()}>
          {avatar ? <img src={avatar} alt=""/> : (draft.displayName || user.username || '?')[0]}<AvatarDecoration id={look?.avatar} live/><i className={`ps-status is-${user.status || 'online'}`} aria-hidden="true"/><Pencil className="ps-face-edit" aria-hidden="true"/>
        </button>
        <div className="ps-status-wrap"><StatusInPlace value={draft.customStatus || ''} disabled={saving} onChange={value => change('customStatus', value)}/></div>
      </div>
      <div className="ps-line is-first">
      <InPlace label="Display name" className="is-name" value={draft.displayName} empty={user.username} disabled={saving} onChange={value => change('displayName', value)}><NameText name={draft.displayName || user.username} look={look?.name}/></InPlace>
      <div className="ps-tags"><ServerTagPicker compact value={tag} disabled={saving} onChange={onTag}/></div>
      </div>
      <div className="ps-line">
      <div className="ps-handle">
        <button type="button" className="ps-text" data-setting="Username" aria-label={`Username: ${user.username}. Change`} onClick={onUsername}><span className="ps-shown">{user.username}</span><Pencil aria-hidden="true"/></button><span aria-hidden="true">•</span>
        <InPlace label="Pronouns" value={draft.pronouns || ''} empty="Add pronouns" maxLength={30} disabled={saving} onChange={value => change('pronouns', value)}/>
      </div>
      <div className="ps-tags">
        <ProfileBadges user={badgeUser}/>
        <button type="button" className={`ps-pill ps-badge-button${hasBadges ? ' is-round' : ''}`} data-setting="Customise your badges" aria-label="Customise your badges" title="Customise your badges" aria-expanded={badges} onClick={() => setBadges(!badges)}>{hasBadges ? <Pencil aria-hidden="true"/> : <><Plus aria-hidden="true"/>Badges</>}</button>
        {badges && <BadgesPopout onClose={() => setBadges(false)}><BadgeSettings user={user} value={draft.badgePreferences} disabled={saving} onChange={value => change('badgePreferences', value)}/></BadgesPopout>}
      </div>
      </div>
      <div className="ps-actions" aria-hidden="true"><span><MessageCircle/>Message</span><span><Ellipsis/></span></div>
      <div className="ps-panels">
        <section className="ps-panel is-about"><h3>About me</h3><InPlace label="About me" className="is-bio" rows={5} value={draft.aboutMe} empty="Tell people a little about yourself" maxLength={limit} disabled={saving} onChange={value => change('aboutMe', value)}
          extra={<><EmojiFieldButton label="Add emoji to About me" Picker={EmojiPicker} selector=".ps-edit.is-bio textarea" value={draft.aboutMe} maxLength={limit} onChange={value => change('aboutMe', value)}/><small><span>Links, emoji and Markdown work here.</span><span>{draft.aboutMe.length} / {limit}</span></small></>}><MessageMarkdown text={draft.aboutMe.trim()}/></InPlace></section>
        <section className="ps-panel ps-facts">
          <div data-setting="Profile local time"><h3>Local time</h3>{draft.profileTimeEnabled ? <ProfileLocalTime user={user} previewSettings={{profileTimeZone: draft.profileTimeZone, profileTimeEnabled: true}}/> : <p className="is-off">Hidden</p>}
            <ProfileTimeEditor compact user={{...user, settings}} Select={Select} onSave={changeTime}/></div>
          <div><h3>Mooted member since</h3><p>{localDate(user.createdAt).toLocaleDateString(undefined, {day: 'numeric', month: 'short', year: 'numeric'})}</p></div>
        </section>
        <section className="ps-panel ps-connections"><header><h3>Connections</h3></header>
          <ProfileGitHubConnection connection={links.githubConnection} website={links.websiteConnection} twitch={links.twitchConnection}/>
          <button type="button" className="ps-link" onClick={onConnections}><Plus aria-hidden="true"/>Add connection</button></section>
      </div>
    </section>

    {boardSection}
    </div>
    </div>
  </div>;
  return createPortal(<div className="ps-layer" onPointerDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div ref={frame} className={`ps-window${themed['--profile-theme-bg'] ? ' is-themed' : ''}${/has-mdec-frame/.test(frameClass(shown)) ? ' is-framed' : ''}`} role="dialog" aria-modal="true" aria-label="Edit your profile" tabIndex={-1}>
      {page}
      <button type="button" className="ps-close" aria-label="Close" title="Close" onClick={onClose}><X aria-hidden="true"/></button>
      {saveBar && <div className="ps-dock">{saveBar}</div>}
    </div>
  </div>, document.body);
}
