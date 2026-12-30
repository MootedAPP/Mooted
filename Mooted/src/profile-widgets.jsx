// Widgets on a profile's Board, and the window their owner adds and edits them in (server: src/profile-widgets-api.js).
import React from 'react';
import {createPortal, flushSync} from 'react-dom';
import {ArrowDown, ArrowUp, ExternalLink, GripVertical, ImagePlus, Pencil, Plus, Trash2, X} from 'lucide-react';
import {MootedSelect} from './mooted-select.jsx';
import {RecentGames} from './recent-games.jsx';
import {FavouriteGame, GAME_LISTS, GameFields, GameList} from './game-widgets.jsx';
import {prefersReducedMotion} from './motion-preference.js';
import {useMobileAppSheet} from './mobile-app-sheet.jsx';
import './profile-widgets.css';

const KINDS = {
  favourite: {name: 'Favourite Game', text: 'One game, and what you think of it.'},
  gamelist: {name: 'Game list', text: 'Games you like, play now or want to play.'},
  github: {name: 'GitHub stats', text: 'Repositories, followers and a year of contributions.'},
  games: {name: 'Recent games', text: 'The last three games you played.'},
  countdown: {name: 'Countdown', text: 'Counts the days to a date you choose.'},
  custom: {name: 'Custom widget', text: 'Your own title, picture, text, stats and links.'},
};

const KINDS_LEFT = widgets => {
  const lists = Object.keys(GAME_LISTS).filter(list => !widgets.some(widget => widget.list === list));
  return {lists, kinds: Object.keys(KINDS).filter(type => type === 'gamelist' ? lists.length : !widgets.some(widget => widget.type === type))};
};
const number = value => value.toLocaleString('en-GB');
const plural = (count, word) => `${number(count)} ${word}${count === 1 ? '' : 's'}`;
const day = value => new Date(value + 'T00:00:00');
const longDate = value => day(value).toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric'});

export function useProfileWidgets(member) {
  const id = member && !member.bot && !member.deleted && !member.webhook ? member.id : null;
  const [state, setState] = React.useState({widgets: [], loading: true});
  React.useEffect(() => {
    setState({widgets: [], loading: id != null});
    if (id == null) return;
    let active = true;
    fetch(`/api/users/${encodeURIComponent(id)}/widgets`).then(response => response.ok ? response.json() : {widgets: []}).catch(() => ({widgets: []}))
      .then(data => active && setState({...data, loading: false}));
    return () => { active = false; };
  }, [id, member?.profileLimited]);
  const save = async widgets => {
    const picture = widgets.find(widget => widget.file)?.file, list = widgets.map(({data, file, ...widget}) => file ? {...widget, image: 'new'} : widget);
    let options = {headers: {'Content-Type': 'application/json'}, body: JSON.stringify({widgets: list})};
    if (picture) { const body = new FormData(); body.append('widgets', JSON.stringify(list)); body.append('image', picture); options = {body}; }
    const response = await fetch('/api/me/widgets', {method: 'PUT', ...options}).catch(() => null);
    const data = await response?.json().catch(() => null);
    if (!response?.ok) throw Error(data?.error || 'Could not save. Check your connection and try again.');
    setState({...data, loading: false});
  };
  // Shows the new order at once, and puts the old one back if it could not be saved.
  const reorder = async widgets => { const before = state; setState({...state, widgets}); try { await save(widgets); } catch (error) { setState(before); throw error; } };
  return {...state, save, reorder};
}

export const moved = (list, from, to) => { const next = [...list]; next.splice(to, 0, ...next.splice(from, 1)); return next; };

// The dots beside a widget's title: hold and drag to move it, click to edit it, or use the arrow keys.
export function DragHandle({name, index, count, onMove, onEdit, item: row = '.pw-card'}) {
  const dragged = React.useRef(false), stop = React.useRef(null);
  React.useEffect(() => () => stop.current?.(), []);
  const start = event => {
    if (event.button || !event.isPrimary || count < 2) return;
    dragged.current = false;
    const handle = event.currentTarget, id = event.pointerId, card = handle.closest(row), cards = [...card.parentElement.querySelectorAll(':scope>' + row)];
    let scroller = card.parentElement;
    while (scroller && !(scroller.scrollHeight > scroller.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(scroller).overflowY))) scroller = scroller.parentElement;
    const scale = card.getBoundingClientRect().height / card.offsetHeight || 1, from = scroller?.scrollTop || 0, startY = event.clientY;
    const boxes = cards.map(item => { const box = item.getBoundingClientRect(); return {top: box.top, height: box.height}; }), step = index + 1 < count ? boxes[index + 1].top - boxes[index].top : boxes[index].top - boxes[index - 1].top - boxes[index - 1].height + boxes[index].height;
    let y = startY, to = index, frame = 0;
    const draw = () => {
      const shift = y - startY + ((scroller?.scrollTop || 0) - from) * scale, middle = boxes[index].top + boxes[index].height / 2 + shift;
      to = index;
      boxes.forEach((box, place) => { const centre = box.top + box.height / 2; if (place > index && middle > centre) to = Math.max(to, place); if (place < index && middle < centre) to = Math.min(to, place); });
      cards.forEach((item, place) => { item.style.transform = place === index ? `translateY(${shift / scale}px)` : place > index && place <= to ? `translateY(${-step / scale}px)` : place < index && place >= to ? `translateY(${step / scale}px)` : ''; });
    };
    // Holding a widget near the top or bottom edge scrolls the profile.
    const glide = () => {
      if (scroller) { const box = scroller.getBoundingClientRect(), speed = y < box.top + 50 ? -9 : y > box.bottom - 50 ? 9 : 0; if (speed) { scroller.scrollTop += speed; draw(); } }
      frame = requestAnimationFrame(glide);
    };
    const move = next => {
      if (next.pointerId !== id) return;
      y = next.clientY;
      if (!dragged.current) { if (Math.abs(y - startY) < 5) return; dragged.current = true; card.classList.add('is-dragging'); card.parentElement.classList.add('pw-sorting'); glide(); }
      draw();
    };
    const end = next => {
      if (next && next.pointerId !== id) return;
      stop.current = null; cancelAnimationFrame(frame);
      handle.removeEventListener('pointermove', move); handle.removeEventListener('pointerup', end); handle.removeEventListener('pointercancel', cancel);
      card.classList.remove('is-dragging'); card.parentElement?.classList.remove('pw-sorting');
      cards.forEach(item => { item.style.transform = ''; });
      if (next && dragged.current && to !== index) flushSync(() => onMove(index, to));
    };
    const cancel = () => end();
    try { handle.setPointerCapture(id); } catch {}
    handle.addEventListener('pointermove', move); handle.addEventListener('pointerup', end); handle.addEventListener('pointercancel', cancel);
    stop.current = cancel;
  };
  const keys = event => {
    const to = index + (event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0);
    if (to === index || to < 0 || to >= count) return;
    event.preventDefault(); onMove(index, to);
  };
  return <button type="button" className="pw-grip" aria-label={onEdit ? `Move or edit ${name}` : `Move ${name}`} onPointerDown={start} onKeyDown={keys} onContextMenu={event => event.preventDefault()} onClick={() => { if (dragged.current) dragged.current = false; else onEdit?.(); }}>
    <GripVertical aria-hidden="true"/><span role="tooltip">{count > 1 && <><b>Hold and drag</b> to move</>}{onEdit && <>{count > 1 && <br/>}<b>Click</b> to manage</>}</span></button>;
}

async function askGitHub(stats) {
  const response = await fetch('/api/connections/github/start', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({stats})}).catch(() => null);
  const data = await response?.json().catch(() => null);
  if (!response?.ok) throw Error(data?.error || 'GitHub could not be reached. Try again.');
  location.assign(data.url);
}

function Calendar({data}) {
  const start = day(data.start), offset = start.getDay(), columns = Math.ceil((data.counts.length + offset) / 7);
  return <svg className="pw-calendar" viewBox={`0 0 ${columns * 12 - 2} 82`} role="img" aria-label={`${plural(data.contributions, 'contribution')} in the last year`}>
    {data.counts.map((count, index) => {
      const place = index + offset, date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index);
      return <rect key={index} x={Math.floor(place / 7) * 12} y={place % 7 * 12} width="10" height="10" rx="2.5" data-level={data.levels[index]}><title>{`${count ? plural(count, 'contribution') : 'No contributions'} on ${date.toLocaleDateString('en-GB', {day: 'numeric', month: 'long'})}`}</title></rect>;
    })}
  </svg>;
}

function GitHubWidget({widget, own, account, onStats}) {
  const data = widget.data;
  if (!data) return <p className="pw-note">{own ? 'This GitHub account is disconnected or hidden, so only you can see this widget. Check Connections in Settings.' : ''}</p>;
  const stats = [[data.repos, data.repos === 1 ? 'Public repository' : 'Public repositories'], [data.privateRepos, data.privateRepos === 1 ? 'Private repository' : 'Private repositories'], [data.contributions, 'Contributions in 12 months'], [data.followers, data.followers === 1 ? 'Follower' : 'Followers']].filter(([value]) => value != null);
  return <>
    {stats.length ? <dl className="pw-stats">{stats.map(([value, label]) => <div key={label}><dt>{label}</dt><dd>{number(value)}</dd></div>)}</dl> : <p className="pw-note">GitHub's numbers aren't available right now.</p>}
    {data.counts && <Calendar data={data}/>}
    {own && account && !account.detailed && (widget.showContributions || widget.showPrivate) && <button type="button" className="pw-quiet" onClick={onStats}>Allow contributions and private counts</button>}
  </>;
}

function Countdown({widget}) {
  const now = new Date(), days = Math.round((day(widget.date) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
  return <div className="pw-countdown"><strong>{days ? number(Math.abs(days)) : 'Today'}</strong><span>{days ? `${Math.abs(days) === 1 ? 'day' : 'days'} ${days > 0 ? 'to go' : 'ago'}` : ''}<small>{longDate(widget.date)}</small></span></div>;
}

function Custom({widget}) {
  return <>
    {widget.image && <img className="pw-image" src={widget.image} alt=""/>}
    {widget.text && <p className="pw-text">{widget.text}</p>}
    {widget.rows.length > 0 && <dl className="pw-stats">{widget.rows.map((row, index) => <div key={index}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}</dl>}
    {widget.links.length > 0 && <div className="pw-links">{widget.links.map((link, index) => <a key={index} href={link.url} target="_blank" rel="noopener noreferrer nofollow">{link.label}<ExternalLink aria-hidden="true"/></a>)}</div>}
  </>;
}

export function ProfileWidgets({member, state}) {
  const [editing, setEditing] = React.useState(null), [error, setError] = React.useState('');
  const own = Boolean(member.self), {widgets} = state;
  if (state.loading || !own && !widgets.length) return null;
  const allow = () => { setError(''); askGitHub(true).catch(problem => setError(problem.message)); };
  const move = (from, to) => { setError(''); state.reorder(moved(widgets, from, to)).catch(problem => setError(problem.message)); };
  return <>
    {widgets.map((widget, index) => {
      const name = widget.type === 'gamelist' ? GAME_LISTS[widget.list] : KINDS[widget.type].name, login = widget.data?.login;
      return <section key={widget.id} className={`fpb-card pw-card is-${widget.type}`}>
        {(own || widget.type !== 'custom' || widget.title) && <header>{own && <DragHandle name={widget.title || name} index={index} count={widgets.length} onMove={move} onEdit={() => setEditing(widget)}/>}{(widget.type !== 'custom' || widget.title) && <h2>{widget.type === 'github' && login ? <a href={`https://github.com/${encodeURIComponent(login)}`} target="_blank" rel="noopener noreferrer" data-github-connection="">GitHub · {login}</a> : <span>{widget.title || name}</span>}</h2>}
          {own && <button type="button" className="pw-edit" title="Edit widget" aria-label={`Edit ${widget.title || name}`} onClick={() => setEditing(widget)}><Pencil aria-hidden="true"/></button>}</header>}
        {widget.type === 'github' ? <GitHubWidget widget={widget} own={own} account={state.github?.accounts.find(item => item.id === widget.githubId)} onStats={allow}/>
          : widget.type === 'favourite' ? <FavouriteGame widget={widget}/> : widget.type === 'gamelist' ? <GameList widget={widget}/>
          : widget.type === 'games' ? <RecentGames member={member} compact/>
          : widget.type === 'countdown' ? <Countdown widget={widget}/> : <Custom widget={widget}/>}
      </section>;
    })}
    {error && <p className="pw-error" role="alert">{error}</p>}
    {own && widgets.length < state.limit && KINDS_LEFT(widgets).kinds.length > 0 && <button type="button" className="pw-add" onClick={() => setEditing({})}><Plus aria-hidden="true"/>Add widget</button>}
    {editing && <WidgetEditor widget={editing} state={state} onClose={() => setEditing(null)}/>}
  </>;
}

function Switch({label, hint, checked, onChange}) {
  return <label className="pw-switch"><span><b>{label}</b>{hint && <small>{hint}</small>}</span><input type="checkbox" role="switch" checked={checked} onChange={event => onChange(event.target.checked)}/></label>;
}

function PictureField({draft, set, onError}) {
  const input = React.useRef(null), [preview, setPreview] = React.useState('');
  React.useEffect(() => { if (!draft.file) return setPreview(''); const url = URL.createObjectURL(draft.file); setPreview(url); return () => URL.revokeObjectURL(url); }, [draft.file]);
  const src = draft.file ? preview : draft.image;
  const pick = event => {
    const file = event.target.files[0]; event.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) return onError('Choose a JPG, PNG, WebP or GIF image.');
    if (file.size > 8 * 1024 * 1024) return onError('Choose an image up to 8 MB.');
    onError(''); set({file});
  };
  return <fieldset><legend>Picture</legend>
    <input ref={input} type="file" hidden accept="image/png,image/jpeg,image/webp,image/gif" aria-label="Picture" onChange={pick}/>
    {src && <img className="pw-image" src={src} alt="Your picture"/>}
    <div className="pw-picture"><button type="button" className="pw-more" onClick={() => input.current.click()}><ImagePlus aria-hidden="true"/>{src ? 'Change picture' : 'Add a picture'}</button>
      {src && <button type="button" className="pw-more" onClick={() => set({file: null, image: ''})}><X aria-hidden="true"/>Remove</button>}</div>
  </fieldset>;
}

function WidgetEditor({widget, state, onClose: closed}) {
  const phone = useMobileAppSheet();
  // Fades out before it goes away on computers; phones use the bottom-sheet close motion.
  const closing = React.useRef(false), dialog = React.useRef(null), onClose = () => {
    if (closing.current) return;
    if (phone || prefersReducedMotion() || !dialog.current) return closed();
    closing.current = true; dialog.current.dataset.closing = 'true'; setTimeout(closed, 150);
  };
  const title = React.useId(), existing = state.widgets.findIndex(item => item.id === widget.id && widget.id);
  const left = KINDS_LEFT(state.widgets.filter(item => item.id !== widget.id || !widget.id));
  const accounts = (state.github?.accounts || []).filter(account => account.visible);
  const fresh = type => ({type, title: '', text: '', date: '', rows: [], links: [], githubId: accounts[0]?.id || '', showPrivate: false, showContributions: true, games: [], list: left.lists[0] || 'like', note: '', level: '', feeling: ''});
  const [draft, setDraft] = React.useState(() => widget.id ? {...fresh(widget.type), ...widget} : null), [busy, setBusy] = React.useState(false), [error, setError] = React.useState('');
  const live = React.useRef({}); live.current = {busy, onClose};
  React.useEffect(() => {
    const previous = document.activeElement, node = dialog.current;
    node?.focus({preventScroll: true});
    const key = event => {
      if (event.key === 'Escape' && !live.current.busy && !node?.querySelector('.gw-pop')) { event.preventDefault(); event.stopPropagation(); live.current.onClose(); }
    };
    window.addEventListener('keydown', key, true);
    return () => { window.removeEventListener('keydown', key, true); if (previous?.isConnected) previous.focus?.({preventScroll: true}); };
  }, []);
  const set = values => setDraft(value => ({...value, ...values}));
  const run = async (job, close = true) => {
    setBusy(true); setError('');
    try { await job(); if (close) onClose(); } catch (problem) { setError(problem.message); }
    setBusy(false);
  };
  const next = () => existing >= 0 ? state.widgets.map(item => item.id === draft.id ? draft : item) : [...state.widgets, draft];
  const move = step => run(() => { const list = [...state.widgets]; [list[existing], list[existing + step]] = [list[existing + step], list[existing]]; return state.save(list); }, false);
  const edit = (key, index, values) => set({[key]: draft[key].map((item, place) => place === index ? {...item, ...values} : item)});
  const account = accounts.find(item => item.id === draft?.githubId), picksGames = draft?.type === 'favourite' || draft?.type === 'gamelist', needsAccess = draft?.type === 'github' && account && !account.detailed && (draft.showPrivate || draft.showContributions);
  const turnOff = () => run(async () => {
    const response = await fetch(`/api/connections/github/${encodeURIComponent(account.id)}/stats`, {method: 'DELETE'}).catch(() => null);
    if (!response?.ok) throw Error('Could not remove access. Try again.');
    await state.save(state.widgets);
  }, false);
  const list = (key, limit, add, blank, fields) => <fieldset><legend>{key === 'rows' ? 'Stats' : 'Links'}</legend>
    {draft[key].map((item, index) => <div className="pw-row" key={index}>{fields.map(([field, placeholder, max]) => <input key={field} type={field === 'url' ? 'url' : 'text'} value={item[field]} maxLength={max} placeholder={placeholder} aria-label={`${placeholder} ${index + 1}`} onChange={event => edit(key, index, {[field]: event.target.value})}/>)}
      <button type="button" title="Remove" aria-label={`Remove ${key === 'rows' ? 'stat' : 'link'} ${index + 1}`} onClick={() => set({[key]: draft[key].filter((_, place) => place !== index)})}><X aria-hidden="true"/></button></div>)}
    {draft[key].length < limit && <button type="button" className="pw-more" onClick={() => set({[key]: [...draft[key], blank]})}><Plus aria-hidden="true"/>{add}</button>}
  </fieldset>;
  const backdrop = event => { event.stopPropagation(); if (event.target === event.currentTarget && !busy && !dialog.current?.querySelector('.gw-pop')) onClose(); };
  return createPortal(<div className="pw-dialog-shade" onMouseDown={backdrop} onPointerDown={event => { event.stopPropagation(); if (event.target === event.currentTarget && !busy && !event.nativeEvent.closedPopup && !dialog.current?.querySelector('.gw-pop')) onClose(); }}>
    <section ref={dialog} tabIndex={-1} className="pw-dialog" role="dialog" aria-modal="true" aria-labelledby={title} onKeyDown={event => event.stopPropagation()} onMouseDown={event => event.stopPropagation()} onClick={event => event.stopPropagation()}>
    <form onSubmit={event => { event.preventDefault(); if (draft && !busy) run(async () => { await state.save(next()); if (needsAccess) await askGitHub(true); }); }}>
      <header><h2 id={title}>{draft ? existing >= 0 ? `Edit ${KINDS[draft.type].name.toLowerCase().replace('github', 'GitHub')}` : KINDS[draft.type].name : 'Add a widget'}</h2><button type="button" aria-label="Close" disabled={busy} onClick={onClose}><X aria-hidden="true"/></button></header>
      <div className="pw-body">
        {!draft && <div className="pw-kinds">{Object.entries(KINDS).filter(([type]) => left.kinds.includes(type)).map(([type, {name, text}]) => <button type="button" key={type} onClick={() => { setError(''); setDraft(fresh(type)); }}><span><b>{name}</b><small>{text}</small></span></button>)}</div>}
        {draft?.type === 'github' && (accounts.length ? <>
          {accounts.length > 1 && <label className="pw-field">Account<MootedSelect value={draft.githubId} aria-label="GitHub account" onChange={event => set({githubId: event.target.value})}>{accounts.map(item => <option key={item.id} value={item.id}>{item.login}</option>)}</MootedSelect></label>}
          <p className="pw-help">Public repositories and followers are always shown.</p>
          <Switch label="Contributions" hint="Your total for the last year, with the calendar." checked={draft.showContributions} onChange={showContributions => set({showContributions})}/>
          <Switch label="Private repositories" hint="Only how many you have, never their names." checked={draft.showPrivate} onChange={showPrivate => set({showPrivate})}/>
          {needsAccess && <p className="pw-help">GitHub will ask you to let Mooted read your profile. Mooted can't see your code.</p>}
          {account?.detailed && <button type="button" className="pw-quiet" disabled={busy} onClick={turnOff}>Remove Mooted's access to these numbers</button>}
        </> : <p className="pw-help">{!state.github?.enabled ? "GitHub isn't set up on this server." : state.github.accounts.length ? 'Your GitHub account is hidden. Turn on Display on profile in Settings, under Connections.' : 'Connect your GitHub account first. You can come back here afterwards.'}</p>)}
        {picksGames && <GameFields draft={draft} set={set} enabled={state.games} lists={left.lists}/>}
        {draft?.type === 'games' && <p className="pw-help">Shows your last three games. It uses the same list as your Activity tab, so it's empty if you turned that off.</p>}
        {(draft?.type === 'countdown' || draft?.type === 'custom') && <>
          <label className="pw-field">{draft.type === 'custom' ? 'Title (optional)' : 'Title'}<input autoFocus required={draft.type !== 'custom'} maxLength={40} value={draft.title} placeholder={draft.type === 'countdown' ? 'New Year' : 'My setup'} onChange={event => set({title: event.target.value})}/></label>
          {draft.type === 'countdown' && <label className="pw-field">Date<input type="date" required min="1900-01-01" max="9999-12-31" value={draft.date} onChange={event => set({date: event.target.value})}/></label>}
          {draft.type === 'custom' && <>
            <label className="pw-field">Text<textarea rows={3} maxLength={300} value={draft.text} placeholder="Optional" onChange={event => set({text: event.target.value})}/></label>
            <PictureField draft={draft} set={set} onError={setError}/>
            {list('rows', 6, 'Add a stat', {label: '', value: ''}, [['label', 'Name', 24], ['value', 'Value', 40]])}
            {list('links', 3, 'Add a link', {label: '', url: ''}, [['label', 'Name', 30], ['url', 'https://', 500]])}
          </>}
        </>}
        {error && <p className="pw-error" role="alert">{error}</p>}
      </div>
      {draft && <footer>
        {existing >= 0 && <span className="pw-tools"><button type="button" title="Delete widget" aria-label="Delete widget" disabled={busy} onClick={() => run(() => state.save(state.widgets.filter(item => item.id !== draft.id)))}><Trash2 aria-hidden="true"/></button><button type="button" title="Move up" aria-label="Move up" disabled={busy || existing === 0} onClick={() => move(-1)}><ArrowUp aria-hidden="true"/></button><button type="button" title="Move down" aria-label="Move down" disabled={busy || existing === state.widgets.length - 1} onClick={() => move(1)}><ArrowDown aria-hidden="true"/></button></span>}
        {existing < 0 && <button type="button" disabled={busy} onClick={() => { setError(''); setDraft(null); }}>Back</button>}
        {draft.type === 'github' && !accounts.length ? state.github?.enabled && !state.github.accounts.length && <button type="button" className="is-main" disabled={busy} onClick={() => run(() => askGitHub(true), false)}>Connect GitHub</button>
          : <button type="submit" className="is-main" disabled={busy || picksGames && !draft.games.length}>{busy ? 'Saving…' : needsAccess ? 'Save and allow on GitHub' : existing >= 0 ? 'Save' : 'Add widget'}</button>}
      </footer>}
    </form>
    </section>
  </div>, document.body);
}
