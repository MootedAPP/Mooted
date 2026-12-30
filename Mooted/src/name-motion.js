// Gradient roles and some name styles move while the pointer is on their row, then finish their turn and rest.
// One listener for the whole app and nothing runs in between, so long chats and member lists stay quick.
import {prefersReducedMotion} from './motion-preference.js';

const ROWS = '.community-member-row,.community-message,.dm-message,.dm-conversation-list>*,.friend-row,.account-identity,.note-author-card,.moot-user-card,.dm-profile-card,.dm-member-profile-card,.dm-person-panel,.full-profile-modal,.ps-card,.ps-tile-open,.nm-preview,.nm-grid>button,.deco-member-row,.role-gradient-picker,.a11y-preview';
const NAMES = '.nm,[style*="background-clip"]';
const LIMIT = 8;
let row = null, playing = [];

// Moves a picture along by exactly one repeat, so the end meets the start.
function flow(node, style, duration) {
  const size = parseFloat(style.backgroundSize) / 100, from = parseFloat(style.backgroundPositionX) || 0;
  if (!(size > 1)) return null;
  return node.animate([{backgroundPosition: `${from}% 0`}, {backgroundPosition: `${from + size / (size - 1) * 100}% 0`}], {duration, iterations: Infinity});
}
const swing = (node, frames, duration, delay = 0) => node.animate(frames, {duration, delay, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out'});
const EFFECTS = {
  blend: (node, style) => flow(node, style, 2600),
  rainbow: (node, style) => flow(node, style, 3600),
  galaxy: (node, style) => style.backgroundImage.includes('radial') ? node.animate([{backgroundPosition: '0 0,0 0,0 0'}, {backgroundPosition: '1.4em -.8em,-1.1em .7em,0 0'}], {duration: 4200, iterations: Infinity}) : flow(node, style, 3600),
  stripes: node => node.animate([{backgroundPosition: '0 0'}, {backgroundPosition: '100% 0'}], {duration: 900, iterations: Infinity}),
  chrome: node => node.animate([{backgroundPosition: '100% 0,0 0'}, {backgroundPosition: '0% 0,0 0', offset: .6}, {backgroundPosition: '0% 0,0 0'}], {duration: 1900, iterations: Infinity, easing: 'ease-in-out'}),
  ember: node => swing(node, [{filter: 'drop-shadow(0 -.04em .2em color-mix(in srgb,var(--nm-one) 50%,transparent))'}, {filter: 'drop-shadow(0 -.1em .2em var(--nm-one)) brightness(1.12)', offset: .4}, {filter: 'drop-shadow(0 -.04em .14em var(--nm-one)) brightness(1.02)', offset: .65}, {filter: 'drop-shadow(0 -.16em .3em var(--nm-one)) brightness(1.22)'}], 620),
  glow: (node, style) => swing(node, [{textShadow: style.textShadow}, {textShadow: '0 0 .4em color-mix(in srgb,var(--nm-one) 85%,transparent),0 0 1.1em color-mix(in srgb,var(--nm-one) 75%,transparent)'}], 800),
  echo: node => swing(node, [{textShadow: '.1em 0 0 color-mix(in srgb,var(--nm-b) 60%,transparent),.2em 0 0 color-mix(in srgb,var(--nm-b) 28%,transparent)'}, {textShadow: '-.1em 0 0 color-mix(in srgb,var(--nm-b) 60%,transparent),-.2em 0 0 color-mix(in srgb,var(--nm-b) 28%,transparent)'}], 700),
};
// Letters move one after another. A row's own tilt and height stay as they are at rest.
const hop = (height, step) => (letter, index, style) => {
  const y = parseFloat(style.translate.split(' ')[1]) || 0, em = parseFloat(style.fontSize);
  return letter.animate([{translate: `0 ${y}px`, easing: 'ease-out'}, {translate: `0 ${y - em * height}px`, offset: .22, easing: 'ease-in'}, {translate: `0 ${y}px`, offset: .46}, {translate: `0 ${y}px`}], {duration: 1300, delay: index * step, iterations: Infinity});
};
const SHAPES = {
  wave: hop(.2, 80), bounce: hop(.24, 110), beads: hop(.16, 70), keys: hop(-.07, 90),
  wonky: (letter, index, style) => { const turn = parseFloat(style.rotate) || 0; return turn ? swing(letter, [{rotate: `${turn}deg`}, {rotate: `${-turn}deg`}], 420, index * 40) : null; },
};

function start(name) {
  const style = getComputedStyle(name), painted = name.matches('[style*="background-clip"]');
  if (painted) return name.querySelector('.nm-role') ? [] : [flow(name, style, 2600)];
  const moves = [], letters = [...name.querySelectorAll('nm-l:not(.nm-emoji)')];
  for (const node of letters.length ? letters : [name]) {
    const effect = [...node.classList].map(name => EFFECTS[name.slice(3)]).find(Boolean);
    if (effect) moves.push(effect(node, getComputedStyle(node)));
    else if (letters.length && name.closest('[style*="background-clip"]')) moves.push(flow(node, getComputedStyle(node), 2600));
  }
  const shape = [...name.classList].map(name => SHAPES[name.slice(3)]).find(Boolean);
  if (shape) letters.forEach((letter, index) => moves.push(shape(letter, index, getComputedStyle(letter))));
  return moves;
}
// Finishes the turn it is on, so nothing jumps.
function rest(animation) {
  const timing = animation.effect?.getComputedTiming();
  if (!timing || timing.currentIteration === null) return animation.cancel();
  let turns = timing.currentIteration + 1;
  if (timing.direction === 'alternate' && turns % 2) turns++;
  animation.effect.updateTiming({iterations: turns});
}
function enter(next) {
  if (next === row) return;
  playing.forEach(rest);
  playing = []; row = next;
  if (!next || prefersReducedMotion()) return;
  const names = next.matches(NAMES) ? [next] : [...next.querySelectorAll(NAMES)].slice(0, LIMIT);
  playing = names.filter(name => !name.closest('[data-surface-ghost]')).flatMap(start).filter(Boolean);
}

export function installNameMotion() {
  if (typeof document === 'undefined' || !window.matchMedia?.('(hover:hover)').matches) return;
  document.addEventListener('pointerover', event => { if (event.pointerType !== 'touch') enter(event.target.closest?.(ROWS) || event.target.closest?.(NAMES) || null); }, {passive: true});
  document.documentElement.addEventListener('pointerleave', () => enter(null));
}
