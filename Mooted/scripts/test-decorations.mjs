// Every profile decoration in the picker has a drawing behind it, and every ready-made set uses real ones.
import assert from 'node:assert/strict';
import {DECORATIONS, DECORATION_SETS, normaliseDecorations} from '../src/decorations.js';
const noop = () => {}, area = new Proxy({}, {get: (_, key) => key === 'measureText' ? () => ({width: 1}) : /create(Linear|Radial|Conic)Gradient|createPattern/.test(key) ? () => ({addColorStop: noop, setTransform: noop}) : noop, set: () => true});
globalThis.Path2D ??= class { constructor() { return new Proxy(this, {get: () => noop}); } };
globalThis.OffscreenCanvas ??= class { constructor(width, height) { Object.assign(this, {width, height}); } getContext() { return area; } };
globalThis.document ??= {createElement: () => ({width: 0, height: 0, getContext: () => area})};
const {SCENES} = await import('../src/decoration-scenes.js');
const draws = {effect: 'effect', frame: 'frame', avatar: 'avatar', nameplate: 'plate'};
let count = 0;
for (const [kind, list] of Object.entries(DECORATIONS)) {
  assert.equal(new Set(list.map(item => item.id)).size, list.length, `${kind} ids are unique`);
  assert.equal(new Set(list.map(item => item.name)).size, list.length, `${kind} names are unique`);
  for (const item of list) {
    assert.ok(item.name && item.description, `${kind} ${item.id} has words`);
    assert.equal(typeof SCENES[item.id]?.[draws[kind]], 'function', `${kind} ${item.id} has a drawing`);
    assert.equal(normaliseDecorations({[kind]: item.id})[kind], item.id, `${kind} ${item.id} can be saved`); count++;
  }
}
for (const set of DECORATION_SETS) for (const kind of Object.keys(DECORATIONS)) assert.ok(DECORATIONS[kind].some(item => item.id === set[kind]), `${set.id} uses a real ${kind}`);
console.log(`Decorations: all ${count} have drawings and all ${DECORATION_SETS.length} sets are complete.`);
