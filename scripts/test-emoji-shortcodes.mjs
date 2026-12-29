import assert from 'node:assert/strict';
import {renderEmojiShortcodes as render} from '../src/emoji-shortcodes.js';
assert.equal(render('Ell da goat :fire:'),'Ell da goat 🔥');
assert.equal(render(':FIRE: :fire:'),'🔥 🔥');
assert.equal(render(':not_a_real_emoji: :12_custom:'),':not_a_real_emoji: :12_custom:');
assert.equal(render('already 🔥'),'already 🔥');
console.log('Emoji shortcode rendering passed.');
