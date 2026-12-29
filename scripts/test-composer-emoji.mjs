import assert from 'node:assert/strict';
import {emojiSuggestions,replaceComposerEmojiShortcodes,chooseEmojiSuggestion} from '../src/composer-emoji.js';
import {canMarkDmRead} from '../src/dm-read-state.js';
assert.equal(replaceComposerEmojiShortcodes('Hello :sob: :fire:'),'Hello 😭 🔥');assert.equal(replaceComposerEmojiShortcodes('`:sob:` and \\:sob:'),'`:sob:` and \\:sob:');assert.equal(replaceComposerEmojiShortcodes(':not_a_real_emoji:'),':not_a_real_emoji:');
const custom=[{id:1,communityId:3,name:'private_test_emoji',imageUrl:'/emoji.png'}];assert.equal(replaceComposerEmojiShortcodes(':private_test_emoji:',custom),':3_private_test_emoji:');assert.equal(emojiSuggestions(':private_test_emoji',[]).length,0);assert.equal(emojiSuggestions(':private_test_emoji',custom)[0].token,':3_private_test_emoji:');
const sob=emojiSuggestions(':sob')[0];assert.equal(sob.name,'sob');assert.equal(sob.token,'😭');assert.equal(chooseEmojiSuggestion('Hi :sob',sob),'Hi 😭 ');assert.ok(emojiSuggestions(':so').some(item=>item.name==='sos'));assert.equal(emojiSuggestions('hello').length,0);
const page={visibilityState:'visible',hasFocus:()=>true};assert.equal(canMarkDmRead(page,true),true);assert.equal(canMarkDmRead(page,false),false);assert.equal(canMarkDmRead({...page,visibilityState:'hidden'},true),false);assert.equal(canMarkDmRead({...page,hasFocus:()=>false},true),false);
console.log('Standard/custom emoji suggestions, shortcode conversion, code preservation and focused/read-position DM policy passed.');
