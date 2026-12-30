import assert from 'node:assert/strict';
import {DECORATIONS, DECORATION_KINDS, DECORATION_SETS, EMPTY_DECORATIONS, decorationsError, normaliseDecorations} from '../src/decorations.js';
import {PAINTED, paint} from '../src/decoration-scenes.js';

assert.deepEqual(Object.keys(EMPTY_DECORATIONS).sort(), [...DECORATION_KINDS, 'name'].sort(), 'Every kind has an empty value, and so has the name style');
for (const kind of DECORATION_KINDS) assert.equal(new Set(DECORATIONS[kind].map(item => item.id)).size, DECORATIONS[kind].length, `${kind} ids are unique`);
for (const id of PAINTED) for (const kind of ['effect', 'frame', 'avatar', 'nameplate']) assert.ok(DECORATIONS[kind].some(item => item.id === id), `${id} has a ${kind}`);
for (const set of DECORATION_SETS) for (const kind of DECORATION_KINDS) if (set[kind]) assert.ok(DECORATIONS[kind].some(item => item.id === set[kind]), `${set.id} uses a real ${kind}`);
assert.equal(decorationsError({effect: 'pyre'}), '', 'Decorations are free');
assert.equal(decorationsError({effect: 'pyre'}, true), '');
assert.ok(decorationsError({effect: 'not-real'}, true));
assert.equal(normaliseDecorations({effect: 'not-real'}).effect, null);
assert.deepEqual({...normaliseDecorations({frame: 'prism', avatar: 'orbit', nameplate: 'koi'})}, {...EMPTY_DECORATIONS}, 'Retired decorations show as none');
assert.equal(decorationsError({frame: null, avatar: null, nameplate: null}, true, normaliseDecorations({frame: 'prism'})), '');
for (const kind of DECORATION_KINDS) assert.equal(DECORATIONS[kind].length, PAINTED.length, `only the themed ${kind}s are left`);
assert.equal(normaliseDecorations({effect: 'pyre'}).effect, 'pyre');

// Every scene draws at any moment and size, and no effect paints a sheet of colour over the card.
globalThis.Path2D ??= class { constructor() { return new Proxy(this, {get: () => () => {}}); } };
let size = [0, 0], full = 0;
const context = new Proxy({}, {get: (own, key) => key in own ? own[key] : key === 'fillRect' ? (x, y, w, h) => { if (x <= 0 && y <= 0 && w >= size[0] && h >= size[1]) full++; } : /^create/.test(key) ? () => ({addColorStop(at) { assert.ok(at >= 0 && at <= 1); }}) : () => {}, set: (own, key, value) => { own[key] = value; return true; }});
const canvas = {width: 0, height: 0, getContext: () => context};
globalThis.document ??= {createElement: () => ({width: 0, height: 0, getContext: () => context})};
for (const id of PAINTED) for (const t of [0, .2, 1.7, 8.2, 61.3, 4000]) for (const [kind, w, h] of [['effect', 300, 480], ['effect', 960, 740], ['frame', 360, 600], ['frame', 1060, 860], ['frame-inside', 390, 500], ['avatar', 60, 60], ['nameplate', 250, 44]]) {
  size = [w, h]; full = 0; paint(kind, id, canvas, w, h, t, 1);
  if (kind === 'effect') assert.equal(full, 0, `${id} leaves the card's own colours alone`);
}
console.log('Profile effect catalogue, rules and scene drawing checks passed.');
