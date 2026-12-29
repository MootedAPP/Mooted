import assert from 'node:assert/strict';
import {encodeDmMentions} from '../src/dm-mentions.js';
assert.equal(encodeDmMentions('Hello there'), 'Hello there');
assert.equal(encodeDmMentions('Hi @Alex!',[{username:'Alex',publicId:'123'}]),'Hi <@123>!');
assert.equal(encodeDmMentions('@Alex Smith hello @Alex',[{displayName:'Alex Smith',publicId:'456'},{username:'Alex',publicId:'123'}]),'<@456> hello <@123>');
assert.equal(encodeDmMentions('email@example.com @unknown',[]),'email@example.com @unknown');
console.log('DM mention encoding regression checks passed.');
