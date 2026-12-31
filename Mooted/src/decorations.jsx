import {MootedSelect} from './mooted-select.jsx';
import {PROFILE_DECORATIONS_ENABLED,NAMEPLATES_ENABLED} from './features.js';
import {profileThemeStyle,profileThemeClass} from './colour-themes.js';
import {safeHex} from './safe-colour.js';
import {ProfileBadges} from './profile-badge.jsx';
import MessageMarkdown from './message-markdown.jsx';
import {StatusText} from './status-text.jsx';
import {ActivityCard} from './rich-presence.jsx';
import {canShowStatus} from './status-value.js';
import {localDate} from './local-date.js';
import React from 'react';
import {createPortal} from 'react-dom';
import {Check, Shuffle, Eraser, Eye, X, Ban} from 'lucide-react';
import {DECORATIONS, DECORATION_KINDS, DECORATION_SETS, findDecoration, normaliseDecorations} from './decorations.js';
import {Painting, run} from './decoration-canvas.jsx';
import {FRAME_REACH, frameUnit} from './decoration-size.js';
import {NameStylePicker, NameText} from './name-style.jsx';
import './decorations.css';
import './decoration-canvas.css';
import './decoration-settings.css';

// Particles for the CSS art. <mdec-p>/<mdec-l> are custom elements, so the app's many
// `.some-avatar i` / `span` rules never reach the decoration layers.
// The ids a person shows to others.
export const decorationsOf = user => PROFILE_DECORATIONS_ENABLED ? user?.decorations || null : null;

// Overlay for a round avatar. Render it inside the avatar element and give that element
// the `has-mdec` class. `live` animates all the time (profile cards); otherwise it animates
// while its row is hovered or focused.
export function AvatarDecoration({id, live = false}) {
  if (!PROFILE_DECORATIONS_ENABLED || !findDecoration('avatar', id)) return null;
  return <mdec-l className="mdec-av" aria-hidden="true"><Painting kind="avatar" id={id} live={live} className="mdec-paint-avatar"/></mdec-l>;
}

// Art behind a row: render it as the first child of a row with the `has-mdec-np` class.
export function Nameplate({id, live = false}) {
  if (!PROFILE_DECORATIONS_ENABLED || !NAMEPLATES_ENABLED || !findDecoration('nameplate', id)) return null;
  return <mdec-l className="mdec-np" aria-hidden="true"><Painting kind="nameplate" id={id} live={live} className="mdec-paint-plate"/></mdec-l>;
}

// Cards that scroll keep what is drawn on them in place.
function useFollowScroll(ref, id) {
  React.useLayoutEffect(() => {
    const layer = ref.current, card = layer?.parentElement;
    if (!card) return;
    const follow = () => { for (const item of card.querySelectorAll(':scope>.mdec-pf,:scope>.mdec-scene')) item.style.translate = card.scrollTop ? `0 ${card.scrollTop}px` : ''; };
    follow();
    card.addEventListener('scroll', follow, {passive: true});
    return () => card.removeEventListener('scroll', follow);
  }, [id]);
}

// A see-through scene over a whole profile card. Render it inside the card and give the card the
// `has-mdec-effect` class (frameClass adds it).
export function ProfileEffect({id, live = true}) {
  const ref = React.useRef(null);
  useFollowScroll(ref, id);
  if (!PROFILE_DECORATIONS_ENABLED || !findDecoration('effect', id)) return null;
  return <mdec-l ref={ref} className="mdec-scene" aria-hidden="true"><Painting key={id} kind="effect" id={id} live={live} className="mdec-paint-plate"/></mdec-l>;
}

// How much room there is round a card before something cuts it off.
function roomAround(card) {
  const box = card.getBoundingClientRect(), edge = {left: 0, top: 0, right: innerWidth};
  for (let node = card, style = getComputedStyle(card); style.position !== 'fixed' && (node = node.parentElement) && node !== document.body;) {
    style = getComputedStyle(node);
    if (style.overflowX === 'visible' && style.overflowY === 'visible') continue;
    const clip = node.getBoundingClientRect();
    edge.left = Math.max(edge.left, clip.left); edge.top = Math.max(edge.top, clip.top); edge.right = Math.min(edge.right, clip.right);
  }
  return Math.min(box.left - edge.left, edge.right - box.right) >= 5 && box.top - edge.top >= 12;
}

// A frame round the outside of a profile card. Render it inside the card and give the card the
// `has-mdec-frame` class. It is drawn beside the card, not in it, because most cards cut off what sticks
// out; it follows the card about. Where there is no room outside (phones, side panels) it tucks in.
export function ProfileFrame({id, hover = false}) {
  const ref = React.useRef(null), host = React.useRef(null), [spot, setSpot] = React.useState(null);
  useFollowScroll(ref, id + Boolean(spot?.parent));
  const known = PROFILE_DECORATIONS_ENABLED && Boolean(findDecoration('frame', id));
  React.useLayoutEffect(() => {
    const card = ref.current?.parentElement;
    if (!known || hover || !card) return;
    let before = '', settled = false;
    return run(() => {
      const box = card.getBoundingClientRect(), now = [box.left, box.top, box.width, box.height].map(Math.round).join();
      if (!settled) { // wait until the card has finished opening
        if (now === before && box.width) { settled = true; const style = getComputedStyle(card); setSpot({parent: roomAround(card) ? card.parentElement : null, corner: parseFloat(style.borderTopLeftRadius) || 0, layer: style.zIndex, fixed: style.position === 'fixed'}); }
        before = now; return;
      }
      const layer = host.current;
      if (!layer) return;
      const unit = frameUnit(box.width), top = FRAME_REACH.top * unit, side = FRAME_REACH.side * unit, bottom = FRAME_REACH.bottom * unit;
      const width = Math.round(box.width + side * 2) + 'px', height = Math.round(box.height + top + bottom) + 'px';
      if (layer.style.width !== width) layer.style.width = width;
      if (layer.style.height !== height) layer.style.height = height;
      const at = layer.getBoundingClientRect(), dx = box.left - side - at.left, dy = box.top - top - at.top;
      if (Math.abs(dx) > .4) layer.style.left = (parseFloat(layer.style.left) || 0) + dx + 'px';
      if (Math.abs(dy) > .4) layer.style.top = (parseFloat(layer.style.top) || 0) + dy + 'px';
      if (!layer.classList.contains('is-placed')) layer.classList.add('is-placed');
    });
  }, [id, known, hover]);
  if (!known) return null;
  if (hover) return <mdec-l className="mdec-pf mdec-frame-tile" aria-hidden="true"><Painting key={id} kind="frame" id={id} live={false} corner={12} className="mdec-paint-plate"/></mdec-l>;
  if (spot && !spot.parent) return <mdec-l ref={ref} className="mdec-pf" aria-hidden="true"><Painting key={id} kind="frame-inside" id={id} live corner={spot.corner} className="mdec-paint-plate"/></mdec-l>;
  // A card that floats over the window needs a frame that does too, or the list it opened from cuts the frame off.
  return <><mdec-l ref={ref} hidden aria-hidden="true"/>{spot && createPortal(<mdec-l ref={host} className="mdec-outer" aria-hidden="true" style={{zIndex: spot.layer, position: spot.fixed ? 'fixed' : undefined}}>
    <Painting key={id} kind="frame" id={id} live corner={spot.corner} className="mdec-paint-plate"/></mdec-l>, spot.parent)}</>;
}

// Class helpers for the elements that host a decoration.
export const avatarDecorationClass = user => findDecoration('avatar', decorationsOf(user)?.avatar) ? ' has-mdec' : '';
export const nameplateClass = user => NAMEPLATES_ENABLED && findDecoration('nameplate', decorationsOf(user)?.nameplate) ? ' has-mdec-np' : '';
export const frameClass = user => (findDecoration('frame', decorationsOf(user)?.frame) ? ' has-mdec-frame' : '') + (findDecoration('effect', decorationsOf(user)?.effect) ? ' has-mdec-effect' : '');


// ---------------------------------------------------------------------------------------------
// Settings › Profile › Decorations: a shop-style "Find your style" grid. Every tile previews the
// item where people will see it (a profile card, an avatar, a member-list row; bundles show all
// three). Hovering or focusing a tile tries it on in the stage above; clicking equips it. Plus
// items can still be tried on, with a note on how to unlock them.
// ---------------------------------------------------------------------------------------------
const KIND_LABEL = {effect: 'Profile effect', frame: 'Profile frame', avatar: 'Avatar decoration', nameplate: 'Nameplate'};
const CATEGORIES = [['all', 'All'], ['bundle', 'Bundles'], ['effect', 'Profile effects'], ['frame', 'Profile frames'], ['avatar', 'Avatar decorations'], ...(NAMEPLATES_ENABLED ? [['nameplate', 'Nameplates']] : [])];
const SORTS = [['foryou', 'For you'], ['newest', 'Newest'], ['name', 'Name']];
const KIND_ORDER = DECORATION_KINDS;

function StudioAvatar({user, id, size, live = true}) {
  const initial = (user.displayName || user.username || '?')[0].toUpperCase();
  return <span className={`deco-avatar${id ? ' has-mdec' : ''}`} style={{'--deco-size': `${size}px`}}>
    {user.avatarUrl ? <img src={user.avatarUrl} alt=""/> : initial}
    {id && <AvatarDecoration id={id} live={live}/>}
  </span>;
}

function MiniCard({user, effect, frame, avatar, hover}) {
  return <span className={`deco-mini-card${frame ? ' has-mdec-frame' : ''}${effect ? ' has-mdec-effect' : ''}`}>
    <span className="deco-stage-banner"/>
    <span className="deco-mini-card-avatar"><StudioAvatar user={user} id={avatar} size={52} live={!hover}/></span>
    <span className="deco-stage-lines"><i/><i/></span>
    {effect && <ProfileEffect id={effect} live={!hover}/>}
    {frame && <ProfileFrame id={frame} hover={hover}/>}
  </span>;
}

function MemberRow({user, nameplate, avatar, live = false}) {
  if(!NAMEPLATES_ENABLED)nameplate=null;
  return <span className={`deco-member-row${nameplate ? ' has-mdec-np' : ''}`}>
    {nameplate && <Nameplate id={nameplate} live={live}/>}
    <StudioAvatar user={user} id={avatar} size={28} live={live}/>
    <span><b>{user.displayName || user.username}</b></span>
  </span>;
}

function Stage({user, look, wearing, trying, onRemove}) {
  const name = user.displayName || user.username;
  return <div className="deco-stage" aria-label="Preview of your decorations">
    {trying && <span className="deco-stage-ribbon"><Eye aria-hidden="true"/>Trying on {trying}</span>}
    <div className={`deco-stage-card${look.frame ? ' has-mdec-frame' : ''}${look.effect ? ' has-mdec-effect' : ''}`}>
      <span className="deco-stage-banner"/>
      <span className="deco-stage-card-avatar"><StudioAvatar user={user} id={look.avatar} size={64}/></span>
      <b className="deco-stage-name">{name}</b>
      <small className="deco-stage-handle">{user.username}</small>
      <span className="deco-stage-lines"><i/><i/><i/></span>
      {look.effect && <ProfileEffect id={look.effect}/>}{look.frame && <ProfileFrame id={look.frame}/>}
    </div>
    <div className="deco-stage-scenes">
      <span className="deco-stage-caption">Member list</span>
      <div className="deco-stage-row ghost"><span className="deco-ghost-dot"/><span><i/></span></div>
      <div className={`deco-stage-row${look.nameplate ? ' has-mdec-np' : ''}`}>
        {look.nameplate && <Nameplate id={look.nameplate} live/>}
        <StudioAvatar user={user} id={look.avatar} size={30}/>
        <span><b>{name}</b></span>
      </div>
      <span className="deco-stage-caption">Chat</span>
      <div className="deco-stage-message">
        <StudioAvatar user={user} id={look.avatar} size={36}/>
        <span><b>{name} <time>Today at 12:48</time></b><span>new look, what do you think?</span></span>
      </div>
      <span className="deco-wearing">
        {KIND_ORDER.map(kind => {
          const item = findDecoration(kind, wearing[kind]);
          return <span key={kind} className={`deco-wearing-chip${item ? '' : ' empty'}`}>
            <small>{KIND_LABEL[kind]}</small><b>{item ? item.name : 'None'}</b>
            {item && onRemove && <button type="button" aria-label={`Remove ${KIND_LABEL[kind]}`} title="Remove" onClick={() => onRemove(kind)}><X aria-hidden="true"/></button>}
          </span>;
        })}
      </span>
    </div>
  </div>;
}

function TileArt({entry, user}) {
  if (entry.type === 'bundle') {
    const {set} = entry;
    return <span className="deco-tile-bundle">
      <span className="deco-mini-scale"><MiniCard user={user} effect={set.effect} frame={set.frame} avatar={set.avatar} hover/></span>
      <MemberRow user={user} nameplate={set.nameplate} avatar={set.avatar}/>
    </span>;
  }
  const {kind, item} = entry;
  if (kind === 'effect') return <span className="deco-mini-scale"><MiniCard user={user} effect={item.id} hover/></span>;
  if (kind === 'frame') return <span className="deco-mini-scale"><MiniCard user={user} frame={item.id} hover/></span>;
  if (kind === 'avatar') return <StudioAvatar user={user} id={item.id} size={78} live={false}/>;
  return <span className="deco-tile-rows">
    <span className="deco-member-row ghost"><span className="deco-ghost-dot"/><i/></span>
    <MemberRow user={user} nameplate={item.id} avatar={null}/>
    <span className="deco-member-row ghost"><span className="deco-ghost-dot"/><i/></span>
  </span>;
}

// One shop tile. Memoised so hovering (which re-renders the stage) doesn't redraw ~100 tiles of SVG art.
const ShopTile = React.memo(function ShopTile({entry, user, selected, disabled, actions}) {
  const description = entry.type === 'bundle' ? KIND_ORDER.map(kind => findDecoration(kind, entry.set[kind])?.name).filter(Boolean).join(' · ') : entry.item.description;
  return <button type="button" aria-pressed={selected} disabled={disabled}
    className={`deco-tile deco-tile-${entry.type === 'bundle' ? 'bundle' : entry.kind}${selected ? ' equipped' : ''}`}
    onMouseEnter={() => actions.current.hover(entry)} onMouseLeave={() => actions.current.unhover(entry)}
    onFocus={() => actions.current.preview(entry)} onBlur={() => actions.current.preview(null)}
    onClick={() => actions.current.equip(entry)} title={description}>
    <span className="deco-tile-art"><TileArt entry={entry} user={user}/></span>
    <span className="deco-tile-meta">
      <span><b>{entry.name}</b><small>{entry.type === 'bundle' ? 'Bundle · 3 items' : KIND_LABEL[entry.kind]}</small></span>
      {selected ? <em className="deco-tag equipped"><Check aria-hidden="true"/>Wearing</em>
        : null}
    </span>
  </button>;
});

export function DecorationSettings(props) {return PROFILE_DECORATIONS_ENABLED ? <DecorationSettingsPanel {...props}/> : null}
function DecorationSettingsPanel({user: liveUser, value, onChange, disabled}) {
  // The parent builds a fresh user object every render; keep one per look so memoised tiles hold.
  const user = React.useMemo(() => liveUser, [liveUser.displayName, liveUser.username, liveUser.avatarUrl]);
  const current = normaliseDecorations(value);
  const [category, setCategory] = React.useState('all');
  const [sort, setSort] = React.useState('foryou');
  const [hovered, setHovered] = React.useState(null); // {key, name, patch} while a tile is hovered/focused
  const look = hovered ? {...current, ...hovered.patch} : current;
  const wearing = patch => Object.entries(patch).every(([kind, id]) => current[kind] === id);
  const trying = hovered && !wearing(hovered.patch) ? hovered.name : null;

  const entries = React.useMemo(() => {
    const out = [];
    if (category === 'all' || category === 'bundle') for (const set of DECORATION_SETS) {
      const patch = {effect: set.effect || null, frame: set.frame, avatar: set.avatar, ...(NAMEPLATES_ENABLED ? {nameplate:set.nameplate} : {})};
      out.push({type: 'bundle', key: `set:${set.id}`, set, name: set.name, patch, art: true, rank: 0});
    }
    for (const kind of KIND_ORDER) if (category === 'all' || category === kind) DECORATIONS[kind].forEach((item, index) => {
      out.push({type: 'item', key: `${kind}:${item.id}`, kind, item, name: item.name, patch: {[kind]: item.id},
        rank: index});
    });
    const kindIndex = entry => entry.type === 'bundle' ? -1 : KIND_ORDER.indexOf(entry.kind);
    // "For you" leads with bundles and the newest illustrated pieces, mixing the three kinds.
    const byForYou = (a, b) => (b.type === 'bundle') - (a.type === 'bundle') || a.rank - b.rank || kindIndex(a) - kindIndex(b);
    const sorters = {
      foryou: byForYou,
      newest: (a, b) => b.rank - a.rank || kindIndex(a) - kindIndex(b),
      name: (a, b) => a.name.localeCompare(b.name),
    };
    return out.sort(sorters[sort]);
  }, [category, sort]);

  const equip = entry => {
    if (disabled) return;
    onChange({...current, ...entry.patch});
  };
  const clear = kind => onChange({...current, [kind]: null});
  const shuffle = () => {
    const next = {};
    for (const kind of KIND_ORDER) {
      const pool = DECORATIONS[kind].map(item => item.id);
      next[kind] = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
    }
    onChange(next);
  };
  const grid = React.useRef(null);
  const hoverTimer = React.useRef(0);
  const actions = React.useRef(null);
  actions.current = {
    equip,
    preview: entry => { clearTimeout(hoverTimer.current); setHovered(entry ? {key: entry.key, name: entry.name, patch: entry.patch} : null); },
    hover: entry => { clearTimeout(hoverTimer.current); hoverTimer.current = setTimeout(() => actions.current.preview(entry), 140); },
    unhover: () => clearTimeout(hoverTimer.current),
  };
  React.useEffect(() => () => clearTimeout(hoverTimer.current), []);
  const onKey = event => {
    const buttons = [...(grid.current?.querySelectorAll('.deco-tile') || [])];
    const index = buttons.indexOf(document.activeElement);
    if (index < 0) return;
    const columns = Math.max(1, Math.round(grid.current.clientWidth / (buttons[0]?.offsetWidth || 1)));
    const step = {ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns}[event.key];
    if (!step) return;
    event.preventDefault();
    buttons[Math.min(buttons.length - 1, Math.max(0, index + step))]?.focus();
  };
  const total = KIND_ORDER.reduce((sum, kind) => sum + DECORATIONS[kind].length, 0);
  return <section className="deco-studio">
    <header className="deco-studio-head">
      <span className="deco-studio-title"><span><b>Find your style</b><small>{total} decorations, all free.</small></span></span>
      <span className="deco-studio-actions">
        <button type="button" className="deco-ghost-button" disabled={disabled || (KIND_ORDER.every(kind => !current[kind]))} onClick={() => onChange(Object.fromEntries(KIND_ORDER.map(kind=>[kind,null])))}><Eraser aria-hidden="true"/>Remove all</button>
        <button type="button" className="deco-shuffle-button" disabled={disabled} onClick={shuffle}><Shuffle aria-hidden="true"/>Shuffle!</button>
      </span>
    </header>
    <Stage user={user} look={look} wearing={current} trying={trying} onRemove={disabled ? null : clear}/>
    <div className="deco-shop-bar">
      <div className="deco-categories" role="tablist" aria-label="Decoration type">
        {CATEGORIES.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={category === id} className={`deco-category${category === id ? ' active' : ''}`} onClick={() => setCategory(id)}>{label}</button>)}
      </div>
      <div className="deco-shop-tools">
        <label className="deco-sort"><span>Sort by</span>
          <MootedSelect value={sort} onChange={event => setSort(event.target.value)}>{SORTS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</MootedSelect>
        </label>
      </div>
    </div>
    <div ref={grid} className="deco-shop-grid" onKeyDown={onKey} onMouseLeave={() => actions.current.preview(null)}>
      {entries.map(entry => <ShopTile key={entry.key} entry={entry} user={user} selected={wearing(entry.patch)}
        disabled={disabled} actions={actions}/>)}
      {!entries.length && <p className="deco-empty">Nothing here yet.</p>}
    </div>
  </section>;
}

// ---------------------------------------------------------------------------------------------
// Settings › Profile › Customise: "Change profile frame" (and avatar decoration, nameplate) buttons
// that open a picker dialog with a grid on the left and a live profile preview on the right.
// ---------------------------------------------------------------------------------------------
const PICKER_TEXT = {
  effect: {change: 'Change profile effect', remove: 'Remove profile effect', yours: 'Your profile effects'},
  frame: {change: 'Change profile frame', remove: 'Remove profile frame', yours: 'Your profile frames'},
  avatar: {change: 'Change avatar decoration', remove: 'Remove avatar decoration', yours: 'Your avatar decorations'},
  nameplate: {change: 'Change nameplate', remove: 'Remove nameplate', yours: 'Your nameplates'},
};

function PickerTileArt({kind, id, user}) {
  if (kind === 'effect') return <span className="deco-pick-card-scale"><MiniCard user={user} effect={id} hover/></span>;
  if (kind === 'frame') return <span className="deco-pick-card-scale"><MiniCard user={user} frame={id} hover/></span>;
  if (kind === 'avatar') return <StudioAvatar user={user} id={id} size={50} live={false}/>;
  return <MemberRow user={user} nameplate={id} avatar={null}/>;
}

export function DecorationPicker({kind, user, value, onApply, onClose}) {
  const current = normaliseDecorations(value);
  const [selected, setSelected] = React.useState(current[kind]);
  const [mobilePanel,setMobilePanel]=React.useState('browse');
  const [hovered, setHovered] = React.useState(undefined);
  const shown = hovered === undefined ? selected : hovered;
  const look = {...current, [kind]: shown};
  const item = findDecoration(kind, shown);
  const items = DECORATIONS[kind];
  const sections = [
    {title: PICKER_TEXT[kind].yours, items, lead: true},
  ];
  React.useEffect(() => {
    const onKey = event => { if (event.key === 'Escape') { event.stopImmediatePropagation(); event.preventDefault(); onClose(); } };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);
  const name = user.displayName || user.username;
  const tile = (id, content, label, extra = '') => <button key={id ?? label} type="button" role="radio" aria-checked={selected === id} aria-label={label} title={label}
    className={`deco-pick-tile${selected === id ? ' selected' : ''}${extra}`} onClick={() => {setSelected(id);setHovered(undefined)}}
    onMouseEnter={() => setHovered(id)} onMouseLeave={() => setHovered(undefined)} onFocus={() => setHovered(id)} onBlur={() => setHovered(undefined)}>{content}</button>;
  return createPortal(<div className="deco-picker-shade" onMouseDown={event => event.target === event.currentTarget && onClose()}>
    <section className="deco-picker" data-kind={kind} data-mobile-panel={mobilePanel} role="dialog" aria-modal="true" aria-label={PICKER_TEXT[kind].change}>
      <header><h2>{PICKER_TEXT[kind].change}</h2><button type="button" className="deco-picker-close" aria-label="Close" onClick={onClose}><X aria-hidden="true"/></button></header>
      <nav className="deco-picker-mobile-tabs" aria-label="Decoration view"><button type="button" aria-pressed={mobilePanel==='browse'} onClick={()=>setMobilePanel('browse')}>Decorations</button><button type="button" aria-pressed={mobilePanel==='preview'} onClick={()=>{setHovered(undefined);setMobilePanel('preview')}}>Preview</button></nav>
      <div className="deco-picker-body">
        <div className={`deco-picker-list kind-${kind}`} role="radiogroup" aria-label={KIND_LABEL[kind]}>
          {sections.filter(section => section.lead || section.items.length).map(section => <React.Fragment key={section.title}>
            <h3>{section.title}</h3>
            <div className="deco-picker-grid">
              {section.lead && tile(null, <span className="deco-pick-icon"><Ban aria-hidden="true"/><small>None</small></span>, 'None', ' plain')}
              {section.items.map(entry => tile(entry.id, <PickerTileArt kind={kind} id={entry.id} user={user}/>, entry.name))}
            </div>
          </React.Fragment>)}
        </div>
        <div className="deco-picker-preview">
          <div className={`deco-picker-card${look.frame ? ' has-mdec-frame' : ''}${look.effect ? ' has-mdec-effect' : ''}${profileThemeClass(user.settings?.profileTheme)}`} style={{'--profile-accent':safeHex(user.settings?.accentColor,'#625bea'),...profileThemeStyle(user.settings?.profileTheme)}}>
            <span className="deco-stage-banner" style={{background:user.bannerUrl?`url(${JSON.stringify(user.bannerUrl)}) center/cover`:'var(--profile-accent)'}}/>
            <span className="deco-picker-card-avatar"><StudioAvatar user={user} id={look.avatar} size={72}/></span>
            <b className="deco-preview-name"><NameText user={user} name={name} look={current.name}/><ProfileBadges user={user}/></b><small>{user.username}{user.pronouns?` · ${user.pronouns}`:''}</small>
            <div className="deco-preview-details">
              {canShowStatus(user)&&user.customStatus&&<p className="deco-preview-status"><StatusText text={user.customStatus}/></p>}
              <ActivityCard userId={user.id} visible={canShowStatus(user)}/>
              {user.settings?.aboutMe?.trim()&&<section><h3>About me</h3><MessageMarkdown text={user.settings.aboutMe}/></section>}
              {user.createdAt&&<section><h3>Member since</h3><p>{localDate(user.createdAt).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})}</p></section>}
            </div>
            {look.effect && <ProfileEffect id={look.effect}/>}{look.frame && <ProfileFrame id={look.frame}/>}
          </div>
          {kind === 'nameplate' && <div className="deco-picker-rows">
            <span className="deco-member-row ghost"><span className="deco-ghost-dot"/><i/></span>
            <MemberRow user={user} nameplate={look.nameplate} avatar={look.avatar} live/>
            <span className="deco-member-row ghost"><span className="deco-ghost-dot"/><i/></span>
          </div>}
          <p className="deco-picker-caption"><b>{item ? item.name : 'None'}</b>{item && <span>{item.description}</span>}</p>
        </div>
      </div>
      <footer>
        <button type="button" className="deco-picker-cancel" onClick={onClose}>Cancel</button>
        <button type="button" className="deco-picker-apply" disabled={selected === current[kind]} onClick={() => { onApply({...current, [kind]: selected}); onClose(); }}>Apply</button>
      </footer>
    </section>
  </div>, document.body);
}

// For lists that open the pickers themselves: open(kind) shows one, and `picker` is what to draw.
export function useDecorationPickers({user, value, onChange}) {
  const [kind, open] = React.useState(null), current = normaliseDecorations(value), close = React.useCallback(() => open(null), []);
  return {open, picker: kind === 'name' ? <NameStylePicker user={user} value={current.name} avatar={<StudioAvatar user={user} id={current.avatar} size={36} live={false}/>} onApply={name => onChange({...current, name})} onClose={close}/>
    : kind && <DecorationPicker kind={kind} user={user} value={current} onApply={onChange} onClose={close}/>};
}

// The tiles beside your profile in Settings. Each shows what you wear and opens its picker. `avatar` and `banner` are
// the two tiles that are not decorations, so everything stays in one order.
export function DecorationTiles({user, value, disabled, onChange, Tile, avatar, banner}) {
  const current = normaliseDecorations(value), [open, setOpen] = React.useState(null), close = React.useCallback(() => setOpen(null), []);
  if (!PROFILE_DECORATIONS_ENABLED) return <><section data-setting="Avatar"><h3>Avatar</h3><div className="ps-pair">{avatar}</div></section>{banner}</>;
  const tile = (kind, wide, art) => <Tile label={KIND_LABEL[kind].toLowerCase()} wide={wide} filled={Boolean(current[kind])} className={'is-' + kind} disabled={disabled} onClick={() => setOpen(kind)} onRemove={current[kind] ? () => onChange({...current, [kind]: null}) : null}>{art}</Tile>;
  return <>
    {NAMEPLATES_ENABLED && <section data-setting="Nameplate"><h3>Nameplate</h3>{tile('nameplate', true, <MemberRow user={user} nameplate={current.nameplate} avatar={null}/>)}</section>}
    <section data-setting="Avatar decoration"><h3>Avatar &amp; decoration</h3><div className="ps-pair">{avatar}{tile('avatar', false, <StudioAvatar user={user} id={current.avatar} size={52} live={false}/>)}</div></section>
    {banner}
    <section data-setting="Profile effect"><h3>Profile effect &amp; frame</h3><div className="ps-pair">{['effect', 'frame'].map(kind => <React.Fragment key={kind}>{tile(kind, false, <span className="ps-mini"><MiniCard user={user} {...{[kind]: current[kind]}} hover/></span>)}</React.Fragment>)}</div></section>
    <section data-setting="Name style"><h3>Name style</h3><Tile label="name style" wide filled={Boolean(current.name)} className="is-name" disabled={disabled} onClick={() => setOpen('name')} onRemove={current.name ? () => onChange({...current, name: null}) : null}><span className="ps-name-art"><NameText name={user.displayName || user.username} look={current.name}/></span></Tile></section>
    {open === 'name' && <NameStylePicker user={user} value={current.name} avatar={<StudioAvatar user={user} id={current.avatar} size={36} live={false}/>} onApply={name => onChange({...current, name})} onClose={close}/>}
    {open && open !== 'name' && <DecorationPicker kind={open} user={user} value={current} onApply={onChange} onClose={close}/>}
  </>;
}
