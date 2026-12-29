import assert from 'node:assert/strict';
import {visibleMessageText} from '../src/gif-message.js';
assert.equal(visibleMessageText({content:'https://klipy.com/gifs/sticker-yung-joc-crying',imageUrl:'https://media.klipy.com/cry.gif'}),'');
assert.equal(visibleMessageText({content:'caption https://klipy.com/gifs/cry',imageUrl:'https://media.klipy.com/cry.gif'}),'caption');
assert.equal(visibleMessageText({content:'https://example.com',imageUrl:'https://media.klipy.com/cry.gif'}),'https://example.com');
assert.equal(visibleMessageText({content:'https://klipy.com/gifs/cry'}),'https://klipy.com/gifs/cry');
assert.equal(visibleMessageText({content:'https://evilklipy.com/gifs/cry',imageUrl:'x'}),'https://evilklipy.com/gifs/cry');
assert.equal(visibleMessageText({content:'https://media.klipy.com/cry.gif',imageUrl:'https://media.klipy.com/cry.gif'}),'');
console.log('Resolved GIF messages hide only redundant media links and preserve captions and other links.');
