// Typing must stay quick: a key may only redraw the chat bar, never the whole chat.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {channelDraftStore,localDraftStore} from '../src/channel-draft.js';
const src=new URL('../src/',import.meta.url),read=name=>readFileSync(new URL(name,src),'utf8');

for(const store of [channelDraftStore('test'),localDraftStore()]){
 let told=0;const stop=store.subscribe(()=>told++);
 store.set('hi');store.set('hi');store.set(text=>text+'!');
 assert.deepEqual([store.read(),told],['hi!',2]);
 store.set('');stop();store.set('later');
 assert.deepEqual([store.read(),told],['later',3]);
}
const close=channelDraftStore('kept').open();channelDraftStore('kept').set('unsent');close();
assert.equal(channelDraftStore('kept').read(),'unsent');assert.equal(channelDraftStore('other').read(),'');
channelDraftStore('kept').open();

// The chat views hold the text in a store, and only DraftScope follows it.
for(const file of ['app/community-view.jsx','dm.jsx']){
 assert.match(read(file),/<DraftScope store=\{draftStore\}/,file);
 assert.doesNotMatch(read(file),/useMentionCaret\(|\[draft, ?setDraft\] ?= ?useChannelDraft|useDraft\(draftStore\)/,file);
}
// These made the browser restyle the whole page on every key (125 ms a key).
for(const file of readdirSync(src).filter(name=>name.endsWith('.css'))){
 const css=read(file).replace(/\/\*[\s\S]*?\*\//g,'');
 assert.doesNotMatch(css,/:has\([^()]*(?::not\(:empty\)|\[name="?username"?\])/,file);
}
console.log('Typing only redraws the chat bar');
process.exit(0);
