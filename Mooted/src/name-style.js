// Name styles: a font, a shape, an effect and one or two colours for somebody's display name. Shared by the server, which only
// keeps values from these lists. They are saved with the other decorations.
// size evens the fonts out: each one looks at least as big as Mooted's own lettering beside it.
// old: no longer offered, but people who already chose it keep it.
export const NAME_FONTS = [
  {id: 'plain', name: 'Mooted', family: ''},
  {id: 'round', name: 'Marshmallow', family: 'Fredoka', weight: 600, size: 1.06},
  {id: 'comic', name: 'Kapow', family: 'Luckiest Guy', weight: 400, size: 1.02, space: '.03em'},
  {id: 'drip', name: 'Drip', family: 'Rubik Wet Paint', weight: 400, size: 1.06},
  {id: 'pixel', name: 'Arcade', family: 'Silkscreen', weight: 400, size: 1.06},
  {id: 'glitch', name: 'Glitch', family: 'Rubik Glitch', weight: 400, size: 1.08},
  {id: 'space', name: 'Orbit', family: 'Orbitron', weight: 800, size: 1.02},
  {id: 'gothic', name: 'Castle', family: 'Grenze Gotisch', weight: 700, size: 1.24},
  {id: 'spooky', name: 'Haunted', family: 'Creepster', weight: 400, size: 1.16, space: '.03em'},
  {id: 'story', name: 'Storybook', family: 'Cinzel Decorative', weight: 700, size: .95, old: true},
  {id: 'script', name: 'Postcard', family: 'Lobster', weight: 400, size: 1.15},
  {id: 'retro', name: 'Diner', family: 'Righteous', weight: 400, size: 1.07, old: true},
  {id: 'brush', name: 'Paintbrush', family: 'Caveat Brush', weight: 400, size: 1.3},
  {id: 'type', name: 'Typewriter', family: 'Special Elite', weight: 400, size: 1.14},
];
export const OFFERED_FONTS = NAME_FONTS.filter(font => !font.old);
// What somebody can change about their font. Only changes from the usual are saved. Size stays small enough for lists.
export const NAME_TUNING = [
  {id: 'bold', name: 'Boldness', min: 0, max: 8, usual: 0},
  {id: 'space', name: 'Spacing', min: -4, max: 24, usual: 0},
  {id: 'size', name: 'Size', min: 85, max: 120, usual: 100},
];
export const NAME_CASES = [{id: '', name: 'As typed'}, {id: 'upper', name: 'ABC'}, {id: 'lower', name: 'abc'}];
function tuning(value) {
  const kept = {};
  for (const {id, min, max, usual} of NAME_TUNING) {
    const amount = Number.isFinite(value[id]) ? Math.round(Math.min(max, Math.max(min, value[id]))) : usual;
    if (amount !== usual) kept[id] = amount;
  }
  if (value.slant === true) kept.slant = true;
  if (value.caps === 'upper' || value.caps === 'lower') kept.caps = value.caps;
  return kept;
}
// How the letters sit. own: the shape paints each letter itself, so there is no effect to choose.
export const NAME_SHAPES = [
  {id: 'straight', name: 'Straight'},
  {id: 'bounce', name: 'Bounce'},
  {id: 'wave', name: 'Wave'},
  {id: 'wonky', name: 'Wonky'},
  {id: 'swell', name: 'Swell'},
  {id: 'beads', name: 'Beads', own: true},
  {id: 'keys', name: 'Keys', own: true},
  {id: 'cutout', name: 'Cut-out', own: true},
];
// two: the effect blends or pairs a second colour.
export const NAME_EFFECTS = [
  {id: 'solid', name: 'Solid'},
  {id: 'blend', name: 'Blend', two: true},
  {id: 'glow', name: 'Glow'},
  {id: 'sticker', name: 'Sticker'},
  {id: 'shadow', name: 'Shadow', two: true},
  {id: 'split', name: 'Split', two: true},
  {id: 'jelly', name: 'Jelly'},
  {id: 'stripes', name: 'Stripes', two: true},
  {id: 'ember', name: 'Ember', two: true},
  {id: 'chrome', name: 'Chrome'},
  {id: 'hollow', name: 'Hollow'},
  {id: 'echo', name: 'Echo', two: true},
  {id: 'rainbow', name: 'Rainbow', fixed: true},
  {id: 'galaxy', name: 'Galaxy', fixed: true},
];
export const NAME_COLOURS = ['#8f86ff', '#5ab8ff', '#3fd6b0', '#7ddc5c', '#ffd24a', '#ff9a4a', '#ff6b7d', '#ff7ac8', '#c58bff', '#ffffff'];
const HEX = /^#[0-9a-f]{6}$/i, has = (list, id) => list.some(item => item.id === id);

export const findNameFont = id => NAME_FONTS.find(font => font.id === id) || null;
export const findNameShape = id => NAME_SHAPES.find(shape => shape.id === id) || NAME_SHAPES[0];
export const findNameEffect = id => NAME_EFFECTS.find(effect => effect.id === id) || null;

export function normaliseNameStyle(value) {
  if (!value || typeof value !== 'object' || !has(NAME_FONTS, value.font) || !has(NAME_EFFECTS, value.effect) || !HEX.test(value.one)) return null;
  return {font: value.font, shape: findNameShape(value.shape).id, effect: value.effect, one: value.one.toLowerCase(), two: HEX.test(value.two) ? value.two.toLowerCase() : value.one.toLowerCase(), ...tuning(value)};
}
export function nameStyleError(value) {
  return value === null || normaliseNameStyle(value) ? '' : 'Choose a valid name style.';
}
export const sameNameStyle = (a, b) => JSON.stringify(normaliseNameStyle(a)) === JSON.stringify(normaliseNameStyle(b));

export function randomNameStyle(random = Math.random) {
  const pick = list => list[Math.floor(random() * list.length)], one = pick(NAME_COLOURS);
  return {font: pick(OFFERED_FONTS).id, shape: pick(NAME_SHAPES).id, effect: pick(NAME_EFFECTS).id, one, two: pick(NAME_COLOURS.filter(colour => colour !== one))};
}

// The letters of a name, or null when it has to stay in one piece: joined-up scripts break when their letters are split.
const JOINED = /[\p{Script=Arabic}\p{Script=Syriac}\p{Script=Mongolian}\p{Script=Nko}\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Gurmukhi}\p{Script=Gujarati}\p{Script=Tamil}\p{Script=Telugu}\p{Script=Kannada}\p{Script=Malayalam}\p{Script=Sinhala}\p{Script=Tibetan}\p{Script=Myanmar}\p{Script=Khmer}]/u;
let segmenter;
export function nameLetters(text) {
  if (JOINED.test(text)) return null;
  if (!globalThis.Intl?.Segmenter) return [...text];
  segmenter ||= new Intl.Segmenter(undefined, {granularity: 'grapheme'});
  return Array.from(segmenter.segment(text), part => part.segment);
}
// Dark or white lettering, whichever is easier to read on a colour.
export function inkOn(colour) {
  const [r, g, b] = [1, 3, 5].map(at => parseInt(colour.slice(at, at + 2), 16) / 255).map(part => part <= .04045 ? part / 12.92 : ((part + .055) / 1.055) ** 2.4);
  return .2126 * r + .7152 * g + .0722 * b > .3 ? '#1b1626' : '#ffffff';
}
