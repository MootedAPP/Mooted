// Ctrl + Up and Down step through the messages to reply to, and both keys can be changed.
import assert from 'node:assert/strict';
import {quickReplyTarget,canQuickReply} from '../src/quick-reply.js';
import {shortcutAction,allowedCombo,setShortcutBindings} from '../src/shortcuts.js';
import {wantsEditLastMessage,editStep} from '../src/edit-last-message.js';

const list=[1,2,3].map(id=>({id})),up=now=>quickReplyTarget(list,now,-1),down=now=>quickReplyTarget(list,now,1);
assert.equal(up(null).id,3);assert.equal(up({id:3}).id,2);assert.equal(up({id:1}),undefined,'the oldest message stays chosen');
assert.equal(down({id:1}).id,2);assert.equal(down({id:3}),null,'past the newest message replying stops');assert.equal(down(null),undefined);
assert.equal(up({id:9}).id,3,'a deleted message starts again at the newest');assert.equal(quickReplyTarget([],null,-1),undefined);
const key=message=>(message.post?'post-':'reply-')+message.id;
assert.equal(quickReplyTarget([{id:1,post:true},{id:1}],{id:1},-1,key).post,true,'a forum post and reply with one number are told apart');
for(const message of [{pending:true},{failed:true},{ephemeral:true},{call:{}},{pinTargetId:4},{system:{type:'join'}},{system:{type:'pin'}}])assert.equal(canQuickReply(message),false);
assert.ok(canQuickReply({id:1}));assert.ok(canQuickReply({id:1,system:{type:'command'}}));

const press=(name,extra={})=>({code:name,key:name,ctrlKey:true,metaKey:false,altKey:false,shiftKey:false,...extra});
assert.equal(shortcutAction(press('ArrowUp')),'quickReplyUp');assert.equal(shortcutAction(press('ArrowDown')),'quickReplyDown');
assert.equal(shortcutAction(press('ArrowUp',{repeat:true})),'quickReplyUp');assert.equal(shortcutAction(press('KeyK',{key:'k',repeat:true})),null);
assert.equal(shortcutAction(press('ArrowUp'),{quickReplyUp:'Mod+J'}),null);assert.equal(shortcutAction(press('KeyJ',{key:'j'}),{quickReplyUp:'Mod+J'}),'quickReplyUp');
assert.equal(shortcutAction(press('ArrowUp'),{settings:'Mod+ArrowUp'}),'settings','a key somebody already chose keeps working');
assert.equal(shortcutAction(press('ArrowUp'),{quickReplyUp:''}),null);
// Editing the last message: Up in an empty box by default, or whichever key the account chose.
const plain=(name,extra={})=>press(name,{ctrlKey:false,...extra});
assert.ok(wantsEditLastMessage(plain('ArrowUp'),''));assert.ok(!wantsEditLastMessage(plain('ArrowUp'),'half a message'));assert.ok(!wantsEditLastMessage(press('ArrowUp'),''));
setShortcutBindings({editLast:'Mod+E'});assert.ok(!wantsEditLastMessage(plain('ArrowUp'),''));assert.ok(wantsEditLastMessage(press('KeyE',{key:'e'}),'half a message'));
setShortcutBindings({editLast:''});assert.ok(!wantsEditLastMessage(plain('ArrowUp'),''));setShortcutBindings(undefined);assert.ok(wantsEditLastMessage(plain('ArrowUp'),''));
assert.equal(editStep(plain('ArrowUp')),-1);assert.equal(editStep(plain('ArrowDown')),1);assert.equal(editStep(press('ArrowUp')),0);
assert.ok(allowedCombo('editLast','ArrowUp'));assert.ok(allowedCombo('editNext','PageDown'));assert.ok(allowedCombo('editLast','F2'));assert.ok(allowedCombo('mute','Alt+M'));
for(const [id,combo] of [['editLast','E'],['editLast','Shift+E'],['editLast','Enter'],['editLast','F5'],['mute','ArrowUp']])assert.ok(!allowedCombo(id,combo),id+' '+combo);
console.log('Quick replies and editing: stepping, skipped notices and changeable keys passed.');
