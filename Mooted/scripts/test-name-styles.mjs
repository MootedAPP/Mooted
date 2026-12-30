// Name styles: only known fonts, effects and plain colours are kept, and they travel with the other decorations.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NAME_COLOURS,NAME_EFFECTS,NAME_FONTS,NAME_SHAPES,OFFERED_FONTS,inkOn,nameLetters,nameStyleError,normaliseNameStyle,randomNameStyle,sameNameStyle} from '../src/name-style.js';
import {decorationsError,normaliseDecorations} from '../src/decorations.js';
const good={font:'pixel',effect:'blend',one:'#FF7AC8',two:'#ffd24a'};
assert.deepEqual(normaliseNameStyle(good),{font:'pixel',shape:'straight',effect:'blend',one:'#ff7ac8',two:'#ffd24a'});
for(const bad of [undefined,'x',[],{},{...good,font:'x"};body{display:none'},{...good,effect:'nope'},{...good,one:'red'},{...good,one:'#fff;color:red'}]){assert.equal(normaliseNameStyle(bad),null);assert.notEqual(nameStyleError(bad),'')}
assert.equal(normaliseNameStyle({...good,two:'url(x)'}).two,'#ff7ac8');assert.equal(nameStyleError(null),'');
assert.deepEqual(normaliseNameStyle({...good,extra:'<b>'}),normaliseNameStyle(good));
assert.ok(sameNameStyle(good,{...good,one:'#ff7ac8'}));
for(let i=0;i<200;i++)assert.equal(nameStyleError(randomNameStyle()),'');
// Changing another decoration keeps the name style, and taking it off works.
const saved=normaliseDecorations({frame:null,name:good});assert.equal(saved.name.font,'pixel');
assert.equal(normaliseDecorations({...saved,effect:null}).name.font,'pixel');assert.equal(normaliseDecorations({...saved,name:null}).name,null);
assert.equal(decorationsError({name:good}),'');assert.equal(decorationsError({name:null}),'');assert.notEqual(decorationsError({name:{font:'x'}}),'');
const css=readFileSync(new URL('../src/name-style.css',import.meta.url),'utf8');for(const effect of NAME_EFFECTS)assert.ok(css.includes('.nm-'+effect.id),effect.id);
// A gradient role must reach letters that are placed one by one, or shaped names turn invisible.
assert.match(css,/\[style\*="background-clip"\] \.nm-role nm-l\{[^}]*rotate:none/);assert.match(css,/:is\(\.nm-role,\.nm-role nm-l\)\{background-image:inherit/);
assert.equal(new Set(NAME_FONTS.map(font=>font.id)).size,NAME_FONTS.length);assert.ok(NAME_COLOURS.every(colour=>/^#[0-9a-f]{6}$/.test(colour)));
// Styles saved before shapes existed still work, and an unknown shape falls back to straight.
assert.equal(normaliseNameStyle({...good,shape:'x"}body{'}).shape,'straight');for(const shape of NAME_SHAPES)assert.equal(normaliseNameStyle({...good,shape:shape.id}).shape,shape.id);
assert.deepEqual(nameLetters('Mo👩‍🚀é'),['M','o','👩‍🚀','é']);assert.equal(nameLetters('سلام'),null);assert.equal(nameLetters('नमस्ते'),null);
assert.equal(inkOn('#ffffff'),'#1b1626');assert.equal(inkOn('#3a2a90'),'#ffffff');
// Font changes: kept within limits, junk dropped, the usual not saved, and anybody on a retired font keeps it.
assert.deepEqual(normaliseNameStyle({...good,bold:99,space:-50,size:500,slant:true,caps:'upper'}),{...normaliseNameStyle(good),bold:8,space:-4,size:120,slant:true,caps:'upper'});
assert.deepEqual(normaliseNameStyle({...good,bold:'9em;}',space:NaN,size:100,slant:'yes',caps:'x;color:red'}),normaliseNameStyle(good));
for(const font of ['story','retro']){assert.equal(normaliseNameStyle({...good,font}).font,font);assert.ok(!OFFERED_FONTS.some(item=>item.id===font))}assert.equal(OFFERED_FONTS.length,12);
console.log('Name styles passed');
