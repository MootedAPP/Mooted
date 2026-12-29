import React from 'react';
import {createPortal} from 'react-dom';
import {Check, Dices, Pipette, X} from 'lucide-react';
import {NAME_CASES, NAME_COLOURS, NAME_EFFECTS, NAME_SHAPES, NAME_TUNING, OFFERED_FONTS, findNameEffect, findNameFont, findNameShape, inkOn, nameLetters, normaliseNameStyle, randomNameStyle, sameNameStyle} from './name-style.js';
import {PROFILE_DECORATIONS_ENABLED} from './features.js';
import './name-style.css';

// A font is only fetched once somebody using it is on screen. Fonts asked for together share one request.
const asked = new Set();
let waiting = [];
function askForFonts(ids) {
  if (!globalThis.document) return;
  for (const id of ids) {
    const font = findNameFont(id);
    if (!font?.family || asked.has(id)) continue;
    asked.add(id);
    if (waiting.push(font) > 1) continue;
    queueMicrotask(() => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?' + waiting.map(item => `family=${item.family.replace(/ /g, '+')}${item.weight === 400 ? '' : `:wght@${item.weight}`}`).join('&') + '&display=swap';
      waiting = [];
      document.head.append(link);
    });
  }
}
const EMOJI = /(\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic}|\p{Emoji_Modifier})*|\p{Regional_Indicator}{2})/u;
// Cut-out letters come from different "magazines".
const CUTTINGS = ['type', 'comic', 'story', 'round', 'retro', 'gothic'];
const fontStyle = font => ({'--nm-font': `"${font.family}"`, '--nm-weight': font.weight, '--nm-size': `${font.size || 1}em`, '--nm-space': font.space || 'normal'});

// Browsers can lose a letter that is both tilted and filled with a picture, so with these the letters only move and grow.
const FILLED = new Set(['blend', 'split', 'jelly', 'stripes', 'ember', 'chrome', 'rainbow', 'galaxy']);
// Where one letter sits, how big it is and how far it leans.
function place(shape, index, count, level) {
  if (shape === 'bounce') return {'--nm-y': index % 2 ? '.07em' : '-.07em'};
  if (shape === 'wave') return {'--nm-y': `${(Math.sin(index * .95) * -.13).toFixed(3)}em`, ...!level && {'--nm-turn': `${(Math.cos(index * .95) * -7).toFixed(1)}deg`}};
  if (shape === 'wonky' && level) return {'--nm-y': `${[0, -.1, .08, -.05, .06][index % 5]}em`, '--nm-grow': [1, 1.16, .9, 1.08, .86, 1.12, .96][index % 7]};
  if (shape === 'wonky') return {'--nm-y': `${[0, -.05, .06, -.03, .04][index % 5]}em`, '--nm-turn': `${[-9, 7, -4, 11, -7, 5, 9][index % 7]}deg`};
  if (shape === 'swell') return {'--nm-grow': (.84 + .4 * Math.sin(Math.PI * (index + .5) / count)).toFixed(3)};
  if (shape === 'cutout') return {'--nm-turn': `${[-6, 4, -2, 7, -4, 2, 5][index % 7]}deg`, '--nm-y': `${[0, -.04, .04][index % 3]}em`};
  return {};
}

function StyledText({look, text, fontOnly}) {
  const font = findNameFont(look.font), styled = Boolean(font?.family), shape = findNameShape(look.shape);
  const letters = React.useMemo(() => shape.id === 'straight' ? null : nameLetters(text), [shape, text]);
  const cuttings = Boolean(letters) && shape.id === 'cutout' && !fontOnly;
  React.useEffect(() => {if (cuttings) askForFonts(CUTTINGS); else if (styled) askForFonts([look.font])}, [styled, cuttings, look.font]);
  const style = {'--nm-one': look.one, '--nm-two': look.two};
  if (styled) Object.assign(style, fontStyle(font));
  // Their own changes to the font: these stay when a role paints the name.
  const {bold, space, size = 100, slant, caps} = look, tuned = Boolean(bold || space || slant || caps || size !== 100);
  if (tuned) Object.assign(style, {'--nm-size': `${((font?.size || 1) * size / 100).toFixed(3)}em`, '--nm-space': `calc(${font?.space || '0em'} + ${(space || 0) / 100}em)`, '--nm-gap': `${(space || 0) / 100}em`, '--nm-bold': `${(bold || 0) / 100}em`, '--nm-slant': slant ? 'italic' : 'normal', '--nm-caps': caps ? `${caps}case` : 'none'});
  const kind = `${styled ? ' nm-font' : ''}${tuned ? ' nm-tuned' : ''}${bold ? ' nm-bold' : ''}`;
  const paint = fontOnly ? '' : ` nm-${look.effect}`;
  // Custom elements, so the app's many "span" and "b" rules never reach the lettering. Emoji keep their own colours.
  if (!letters) return <nm-t class={`nm${kind}${paint}`} style={style}>{fontOnly || !EMOJI.test(text) ? text : text.split(EMOJI).map((part, index) => index % 2 ? <nm-e key={index}>{part}</nm-e> : part)}</nm-t>;
  if (shape.own && !fontOnly) Object.assign(style, {'--nm-ink-one': inkOn(look.one), '--nm-ink-two': inkOn(look.two)});
  return <nm-t class={`nm nm-shaped nm-${shape.id}${kind}${fontOnly ? ' nm-role' : ''}`} style={style}>{letters.map((letter, index) => {
    if (!letter.trim()) return letter;
    const emoji = EMOJI.test(letter), spot = {...place(shape.id, index, letters.length, !fontOnly && FILLED.has(look.effect)), '--nm-at': letters.length > 1 ? index / (letters.length - 1) : 0, '--nm-count': letters.length};
    if (cuttings && !emoji) Object.assign(spot, fontStyle(findNameFont(CUTTINGS[(index * 5 + letters.length) % CUTTINGS.length])));
    return <nm-l key={index} class={emoji ? 'nm-emoji' : `${shape.own ? index % 2 ? 'nm-odd' : '' : paint.trim()}${cuttings ? ` nm-font nm-cut-${index % 3}` : ''}`} style={spot}>{letter}</nm-l>;
  })}</nm-t>;
}

// Somebody's name as they styled it. In a server, a role colour comes first: the font and shape stay and the role paints them.
export const NameText = React.memo(function NameText({user, name, roleColour, look: given}) {
  const text = String(name ?? user?.displayName ?? user?.username ?? '');
  const look = PROFILE_DECORATIONS_ENABLED && !user?.deleted ? normaliseNameStyle(given === undefined ? user?.decorations?.name : given) : null;
  return look && text ? <StyledText look={look} text={text} fontOnly={Boolean(roleColour)}/> : text;
});

const START = {font: 'plain', shape: 'straight', effect: 'solid', one: NAME_COLOURS[0], two: NAME_COLOURS[7]};

function Colours({label, value, onChange}) {
  const custom = !NAME_COLOURS.includes(value);
  return <><h3>{label}</h3><div className="nm-colours" role="radiogroup" aria-label={label}>
    {NAME_COLOURS.map(colour => <button key={colour} type="button" role="radio" aria-checked={value === colour} aria-label={colour === '#ffffff' ? 'White' : colour} style={{'--nm-swatch': colour}} onClick={() => onChange(colour)}>{value === colour && <Check aria-hidden="true"/>}</button>)}
    <label className={custom ? 'selected' : ''} title="Your own colour" style={{'--nm-swatch': custom ? value : undefined}}><Pipette aria-hidden="true"/><input type="color" aria-label={`${label}: your own`} value={value} onChange={event => onChange(event.target.value)}/></label>
  </div></>;
}

export function NameStylePicker({user, value, avatar, onApply, onClose}) {
  const saved = normaliseNameStyle(value);
  const [look, setLook] = React.useState(saved || START);
  const [backdrop, setBackdrop] = React.useState(() => document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
  const [tab, setTab] = React.useState('font'), own = Boolean(findNameShape(look.shape).own), tabs = [['font', 'Font'], ['shape', 'Shape'], ...(own ? [] : [['effect', 'Effect']]), ['colour', 'Colour']];
  const bare = {effect: look.effect, one: look.one, two: look.two}, changed = Boolean(look.slant || look.caps || NAME_TUNING.some(item => (look[item.id] ?? item.usual) !== item.usual));
  const two = own || findNameEffect(look.effect)?.two, name = user.displayName || user.username, effect = findNameEffect(look.effect), change = patch => setLook(current => ({...current, ...patch}));
  React.useEffect(() => {
    askForFonts(OFFERED_FONTS.map(font => font.id));
    const key = event => {if (event.key === 'Escape') {event.stopImmediatePropagation(); event.preventDefault(); onClose()}};
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [onClose]);
  return createPortal(<div className="deco-picker-shade" onMouseDown={event => event.target === event.currentTarget && onClose()}>
    <section className="deco-picker nm-picker" role="dialog" aria-modal="true" aria-label="Change name style">
      <header><h2>Change name style</h2><button type="button" className="deco-picker-close" aria-label="Close" onClick={onClose}><X aria-hidden="true"/></button></header>
      <div className="nm-body">
        <div className={`nm-preview is-${backdrop}`}>
          <div className="nm-stage"><NameText name={name} look={look}/></div>
          <div className="nm-line">{avatar}<span><span className="nm-line-name"><NameText name={name} look={look}/><time>Today at 10:46</time></span><span className="nm-line-text">does anyone read this?</span></span></div>
          <div className="nm-backdrops" role="group" aria-label="Preview background"><button type="button" aria-pressed={backdrop === 'dark'} onClick={() => setBackdrop('dark')}>Dark</button><button type="button" aria-pressed={backdrop === 'light'} onClick={() => setBackdrop('light')}>Light</button></div>
        </div>
        <div className="nm-options">
          <div className="nm-tabs" role="tablist" aria-label="What to change">{tabs.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>{label}</button>)}</div>
          {tab === 'font' && <div className="nm-grid is-fonts" role="radiogroup" aria-label="Font">{OFFERED_FONTS.map(font => <button key={font.id} type="button" role="radio" aria-checked={look.font === font.id} onClick={() => change({font: font.id})}><NameText name={font.name} look={{...bare, font: font.id}} roleColour="none"/></button>)}</div>}
          {tab === 'font' && <section className="nm-tune" aria-label="Customise your font">
            <header><h3>Make it yours</h3>{changed && <button type="button" onClick={() => setLook(({bold, space, size, slant, caps, ...rest}) => rest)}>Reset</button>}</header>
            {NAME_TUNING.map(({id, name: label, min, max, usual}) => <label key={id}><span>{label}</span><input type="range" min={min} max={max} disabled={id === 'bold' && !own && ['sticker', 'hollow'].includes(look.effect)} value={look[id] ?? usual} onChange={event => change({[id]: Number(event.target.value)})}/></label>)}
            <div className="nm-tune-row"><span>Letters</span><div role="group" aria-label="Letters">
              {NAME_CASES.map(item => <button key={item.id} type="button" aria-pressed={(look.caps || '') === item.id} onClick={() => change({caps: item.id})}>{item.name}</button>)}
              <button type="button" className="is-slant" aria-pressed={Boolean(look.slant)} onClick={() => change({slant: !look.slant})}>Slant</button>
            </div></div>
          </section>}
          {tab === 'font' && look.shape === 'cutout' && <p className="nm-note">Cut-out mixes its own fonts. Choose another shape to use one of these.</p>}
          {tab === 'shape' && <div className="nm-grid is-shapes" role="radiogroup" aria-label="Shape">{NAME_SHAPES.map(item => <button key={item.id} type="button" role="radio" aria-checked={look.shape === item.id} onClick={() => change({shape: item.id})}><NameText name={item.name} look={{...bare, font: 'round', shape: item.id, effect: 'solid'}}/></button>)}</div>}
          {tab === 'effect' && <div className="nm-grid" role="radiogroup" aria-label="Effect">{NAME_EFFECTS.map(item => <button key={item.id} type="button" role="radio" aria-checked={look.effect === item.id} onClick={() => change({effect: item.id})}><NameText name={item.name} look={{...bare, font: 'round', effect: item.id}}/></button>)}</div>}
          {tab === 'colour' && (!own && effect?.fixed ? <p className="nm-note">{effect.name} brings its own colours.</p> : <Colours label={two ? 'First colour' : 'Colour'} value={look.one} onChange={one => change({one})}/>)}
          {tab === 'colour' && two && <Colours label="Second colour" value={look.two} onChange={two => change({two})}/>}
          <p className="nm-note">In servers, a role colour replaces your colours. Your font and shape stay.</p>
        </div>
      </div>
      <footer>
        <button type="button" className="deco-picker-cancel nm-surprise" onClick={() => setLook(randomNameStyle())}><Dices aria-hidden="true"/>Surprise me</button>
        <button type="button" className="deco-picker-cancel" onClick={onClose}>Cancel</button>
        <button type="button" className="deco-picker-apply" disabled={sameNameStyle(look, saved)} onClick={() => {onApply(look); onClose()}}>Apply</button>
      </footer>
    </section>
  </div>, document.body);
}
