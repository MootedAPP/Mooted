// Lines in the message box: pasted and typed text must keep exactly its own line breaks.
import assert from 'node:assert/strict';
import {composerText, pastedLines} from '../src/composer-text.js';
const text = value => ({nodeType: 3, nodeName: '#text', textContent: value, childNodes: []});
const element = name => (...children) => ({nodeType: 1, nodeName: name, dataset: {}, childNodes: children.map(child => typeof child === 'string' ? text(child) : child)});
const div = element('DIV'), span = element('SPAN'), br = () => element('BR')(), chip = token => ({...span('shown'), dataset: {token}});
const read = (...children) => composerText(div(...children), true);
assert.equal(read('one', div('two'), div('three')), 'one\ntwo\nthree', 'the first block starts a new line');
assert.equal(read('one', div(br()), div('two'), div(br()), div('three')), 'one\n\ntwo\n\nthree', 'an empty block is one blank line');
assert.equal(read('one', div(br()), div(br()), div('two')), 'one\n\n\ntwo');
assert.equal(read(div('one'), div('two')), 'one\ntwo'); assert.equal(read(div('one'), 'two'), 'one\ntwo');
assert.equal(read('one', br(), 'two', br(), br(), 'three'), 'one\ntwo\n\nthree', 'Shift+Enter lines');
assert.equal(read('one', br(), div('two')), 'one\ntwo'); assert.equal(read('one', br(), br()), 'one\n', 'the last break only holds the caret');
assert.equal(read(div('one'), div(br())), 'one\n'); assert.equal(read(br()), ''); assert.equal(read(), '');
assert.equal(read('hi ', chip('<@12>'), ' ', span('**', 'a', '**'), '\u200b', div(chip(':1_x:'))), 'hi <@12> **a**\n:1_x:');
assert.equal(composerText(div('one', br())), 'one\n', 'text before the caret keeps its last break');
assert.equal(pastedLines('a\r\nb\r\rc\n<b>&amp; "x"'), 'a<br>b<br><br>c<br>&lt;b&gt;&amp;amp; "x"', 'pasted text is never treated as HTML');
console.log('Message box line break checks passed.');
