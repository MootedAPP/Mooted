// The favourite game and game list widgets, and the search used to fill them (server: src/igdb-api.js).
import React from 'react';
import {Award, Check, Gamepad2, Meh, Monitor, Plus, Quote, Smartphone, Smile, ThumbsUp, X} from 'lucide-react';
import {MootedSelect} from './mooted-select.jsx';
import './game-widgets.css';

export const GAME_LISTS = {like: 'Games I Like', rotation: 'Games in Rotation', want: 'Want to Play'};
const LEVELS = {casual: 'Casual', regular: 'Regular', competitive: 'Competitive', completionist: 'Completionist'};
const FEELINGS = {love: ['Love it', ThumbsUp], like: ['Like it', Smile], mixed: ['Mixed feelings', Meh]};
const SHOWN = 8, MAX = 20;

export function GameCover({game}) {
  const [failed, setFailed] = React.useState(false);
  return <span className="gw-cover" title={game.name}>{game.cover && !failed ? <img src={`/api/game-covers/${game.cover}.jpg`} alt={game.name} loading="lazy" onError={() => setFailed(true)}/> : <><Gamepad2 aria-hidden="true"/><b>{game.name}</b></>}</span>;
}

export function FavouriteGame({widget}) {
  const game = widget.games[0], [feeling, Icon] = FEELINGS[widget.feeling] || [];
  if (!game) return null;
  return <div className="gw-favourite"><GameCover game={game}/><div><strong>{game.name}</strong>
    {widget.note && <p><Quote aria-hidden="true" fill="currentColor"/><span>{widget.note}<Quote aria-hidden="true" fill="currentColor"/></span></p>}
    {(widget.level || feeling) && <div className="gw-tags">{widget.level && <span><Award aria-hidden="true"/>{LEVELS[widget.level]}</span>}{feeling && <span><Icon aria-hidden="true" fill={widget.feeling === 'love' ? 'currentColor' : 'none'}/>{feeling}</span>}</div>}
  </div></div>;
}

export function GameList({widget}) {
  const [all, setAll] = React.useState(false), games = all ? widget.games : widget.games.slice(0, SHOWN);
  return <><div className="gw-grid">{games.map(game => <GameCover key={game.id} game={game}/>)}</div>
    {widget.games.length > SHOWN && <button type="button" className="gw-more" aria-expanded={all} onClick={() => setAll(value => !value)}>{all ? 'Show less' : 'Show more'}</button>}</>;
}

const PLATFORMS = {computer: [Monitor, 'Computer'], phone: [Smartphone, 'Phone'], console: [Gamepad2, 'Console']};
const WIDTH = 400, HEIGHT = 340;

// The search popup beside the + tile. It lists suggestions until something is typed.
function GamePopup({anchor, suggested, has, full, onPick, onClose}) {
  const [query, setQuery] = React.useState(''), [state, setState] = React.useState({games: [], for: '', error: ''}), [box, setBox] = React.useState(null), root = React.useRef(null), wanted = query.trim();
  const close = React.useRef(onClose); close.current = onClose;
  React.useLayoutEffect(() => {
    const place = () => {
      const tile = anchor.current?.getBoundingClientRect(); if (!tile) return;
      const width = Math.min(WIDTH, innerWidth - 24), height = Math.min(HEIGHT, innerHeight - 24), beside = tile.right + 10 + width <= innerWidth - 12;
      const top = beside ? tile.top : tile.bottom + 8 + height <= innerHeight - 12 ? tile.bottom + 8 : tile.top - 8 - height;
      setBox({width, height, left: beside ? tile.right + 10 : Math.max(12, Math.min(tile.left, innerWidth - width - 12)), top: Math.max(12, Math.min(top, innerHeight - height - 12))});
    };
    place(); addEventListener('resize', place); return () => removeEventListener('resize', place);
  }, [anchor]);
  const placed = Boolean(box);
  React.useEffect(() => { if (placed) root.current.querySelector('input').focus(); }, [placed]);
  React.useEffect(() => {
    const away = event => { if (!root.current?.contains(event.target) && !anchor.current?.contains(event.target)) { event.closedPopup = true; close.current(); } };
    document.addEventListener('pointerdown', away, true); return () => document.removeEventListener('pointerdown', away, true);
  }, [anchor]);
  React.useEffect(() => {
    if (wanted.length < 2) return;
    const controller = new AbortController(), timer = setTimeout(async () => {
      try {
        const response = await fetch('/api/games/search?q=' + encodeURIComponent(wanted), {signal: controller.signal}), data = await response.json();
        if (!response.ok) throw Error(data.error);
        setState({games: data.games, for: wanted, error: ''});
      } catch (problem) { if (!controller.signal.aborted) setState({games: [], for: wanted, error: problem.message || 'Could not search. Try again.'}); }
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [wanted]);
  const typed = wanted.length > 1, games = typed ? state.games : suggested, waiting = typed && state.for !== wanted;
  // Escape closes only this popup; the arrow keys walk through the list.
  const keys = event => {
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); setTimeout(() => close.current()); return; }
    if (event.key === 'Enter' && event.target.tagName === 'INPUT') { event.preventDefault(); if (!waiting && games[0] && typed) onPick(games[0]); return; }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const items = [root.current.querySelector('input'), ...root.current.querySelectorAll('.gw-results>button:enabled')], next = items.indexOf(document.activeElement) + (event.key === 'ArrowDown' ? 1 : -1);
    event.preventDefault(); items[Math.max(0, Math.min(items.length - 1, next))]?.focus();
  };
  return <div ref={root} className="gw-pop" role="dialog" aria-label="Choose a game" style={box || {visibility: 'hidden'}} onKeyDown={keys}>
    <input type="search" value={query} maxLength={80} placeholder="Search" aria-label="Search for a game" onChange={event => setQuery(event.target.value)}/>
    <div className="gw-results" aria-busy={waiting}>
      {waiting && !games.length ? <p className="pw-help">Searching…</p> : typed && !waiting && state.error ? <p className="pw-error" role="alert">{state.error}</p> : !games.length ? <p className="pw-help">{typed ? 'No games found.' : 'Type the name of a game.'}</p>
        : games.map(game => <button type="button" key={game.id} title={game.year ? `${game.name} (${game.year})` : game.name} aria-pressed={has(game)} disabled={full && !has(game)} onClick={() => onPick(game)}>
          <GameCover game={game}/><b>{game.name}</b>{has(game) ? <Check aria-hidden="true"/> : <span>{(game.on || []).map(kind => { const [Icon, name] = PLATFORMS[kind]; return <Icon key={kind} role="img" aria-label={name}/>; })}</span>}</button>)}
    </div>
  </div>;
}

function GamePicker({games, max, onChange}) {
  const [open, setOpen] = React.useState(false), [suggested, setSuggested] = React.useState([]), anchor = React.useRef(null), single = max === 1;
  React.useEffect(() => {
    let active = true;
    fetch('/api/games/suggested').then(response => response.ok ? response.json() : {games: []}).then(data => active && setSuggested(data.games)).catch(() => {});
    return () => { active = false; };
  }, []);
  const has = game => games.some(item => item.id === game.id), full = !single && games.length >= max;
  const remove = game => onChange(games.filter(item => item.id !== game.id));
  const pick = game => { if (single) { onChange([game]); setOpen(false); } else if (has(game)) remove(game); else if (!full) onChange([...games, game]); };
  const row = suggested.filter(game => !has(game)).slice(0, 6);
  return <>
    <div className={'gw-chosen' + (single ? ' is-single' : '')}>
      {games.map(game => <div key={game.id}><GameCover game={game}/><button type="button" title={`Remove ${game.name}`} aria-label={`Remove ${game.name}`} onClick={() => remove(game)}><X aria-hidden="true"/></button></div>)}
      {!full && !(single && games.length) && <button ref={anchor} type="button" className="gw-plus" title="Add a game" aria-label="Add a game" aria-expanded={open} onClick={() => setOpen(value => !value)}><Plus aria-hidden="true"/></button>}
      {single && games.length > 0 && <strong>{games[0].name}</strong>}
    </div>
    {full && <p className="pw-help">That's the most a list can hold ({max}). Remove one to add another.</p>}
    {row.length > 0 && !full && !(single && games.length) && <div className="gw-suggested"><b>Suggested for you</b><div>{row.map(game => <button type="button" key={game.id} title={`Add ${game.name}`} aria-label={`Add ${game.name}`} onClick={() => pick(game)}><GameCover game={game}/></button>)}</div></div>}
    {open && <GamePopup anchor={anchor} suggested={suggested} has={has} full={full} onPick={pick} onClose={() => setOpen(false)}/>}
  </>;
}

export function GameFields({draft, set, enabled, lists}) {
  if (!enabled) return <p className="pw-help">Game search isn't set up on this server.</p>;
  const single = draft.type === 'favourite';
  return <>
    {!single && <label className="pw-field">List<MootedSelect value={draft.list} aria-label="List" onChange={event => set({list: event.target.value})}>{Object.entries(GAME_LISTS).filter(([id]) => id === draft.list || lists.includes(id)).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</MootedSelect></label>}
    <GamePicker games={draft.games} max={single ? 1 : MAX} onChange={games => set({games})}/>
    {single && draft.games.length > 0 && <>
      <label className="pw-field">What do you think of it?<input maxLength={80} value={draft.note} placeholder="Optional" onChange={event => set({note: event.target.value})}/></label>
      <div className="gw-pair"><label className="pw-field">How you play<MootedSelect value={draft.level} aria-label="How you play" onChange={event => set({level: event.target.value})}><option value="">Don't show</option>{Object.entries(LEVELS).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</MootedSelect></label>
        <label className="pw-field">How you feel<MootedSelect value={draft.feeling} aria-label="How you feel" onChange={event => set({feeling: event.target.value})}><option value="">Don't show</option>{Object.entries(FEELINGS).map(([id, [name]]) => <option key={id} value={id}>{name}</option>)}</MootedSelect></label></div>
    </>}
    <p className="pw-help gw-credit">Game data from <a href="https://www.igdb.com" target="_blank" rel="noopener noreferrer">IGDB.com</a></p>
  </>;
}
