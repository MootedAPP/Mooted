// Moving through a chat with the keyboard: the "Move into messages" shortcut goes to the message box, Up steps into the
// messages from there, and a selected message can be replied to, edited, pinned, copied or deleted with one key.
import {messageShortcut} from './shortcuts.js';

const actions=new Map();
// Each message's action bar registers what can be done with it. `read` returns its newest actions.
export function registerMessageActions(key,read){
 actions.set(key,read);
 return()=>{if(actions.get(key)===read)actions.delete(key)};
}

const visible=element=>Boolean(element?.getClientRects().length);
const forms=()=>[...document.querySelectorAll('form.community-composer')].filter(form=>visible(form.querySelector('.community-composer-rich')));
export const currentComposer=()=>{const all=forms();return all.find(form=>form.contains(document.activeElement))||all[0]||null};
const editorOf=form=>form?.querySelector('.community-composer-rich');
const isMessage=element=>element instanceof Element&&actions.has(element.id);

// The messages of the chat that a message box belongs to, oldest first.
function messagesFor(form){
 for(let area=form?.parentElement;area;area=area.parentElement){
  const found=[...area.querySelectorAll('article[id]')].filter(item=>isMessage(item)&&visible(item));
  if(found.length)return found;
 }
 return [];
}

let ready=null;
function setReady(form){
 if(ready&&ready!==form)delete ready.dataset.chatNavigation;
 ready=form;if(form)form.dataset.chatNavigation='';
}
function toComposer(form=currentComposer()){
 if(!form)return false;
 editorOf(form).focus({preventScroll:true});setReady(form);
 return true;
}
function select(message){
 setReady(null);
 message.tabIndex=-1;message.focus({preventScroll:true});message.scrollIntoView({block:'nearest'});
}

// Returns whether the key was used. Somebody already moving through buttons with Tab keeps doing that.
export function moveIntoMessages(event){
 const form=currentComposer(),target=document.activeElement;
 if(!form||document.querySelector('[aria-modal="true"]'))return false;
 const inside=editorOf(form).contains(target);
 if(inside&&ready===form){setReady(null);return false}
 if(event.key==='Tab'&&!inside&&!isMessage(target)&&target&&target!==document.body&&target.matches(':focus-visible'))return false;
 return toComposer(form);
}

// After a pin or delete popup closes, the selection goes back to the message, or to the one beside it once the message is gone.
function followPopup(message,neighbour){
 const gone=()=>!message.isConnected,free=()=>!document.activeElement||document.activeElement===document.body;
 const settle=()=>{if(!free())return;if(!gone())select(message);else if(neighbour?.isConnected)select(neighbour);else toComposer()};
 let opened=false,checks=0;
 const timer=setInterval(()=>{
  if(document.querySelector('.delete-message-shade,.delete-channel-shade,.pin-confirm-layer')){opened=true;return}
  if(!opened&&!gone()&&++checks<20)return;
  settle();
  if(gone()||++checks>40)clearInterval(timer);
 },60);
}

const quietEvent=element=>({shiftKey:false,currentTarget:element,target:element,preventDefault(){},stopPropagation(){}});
function runAction(id,message,event){
 const item=actions.get(message.id)?.();if(!item)return false;
 if(id==='messageCopy'){
  // Text that has been highlighted is copied the usual way.
  if(!getSelection().isCollapsed||!item.copyText)return false;
  navigator.clipboard?.writeText(item.copyText).then(()=>window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:'Message copied'}})),()=>{});
  return true;
 }
 const run={messageReply:item.onReply,messageEdit:item.own?item.onEdit:null,messagePin:item.onPin,messageDelete:item.deleting?null:item.onDelete}[id];
 if(!run)return true;
 if(id==='messageDelete'||id==='messagePin'){const all=messagesFor(currentComposer()),at=all.indexOf(message);followPopup(message,all[at+1]||all[at-1])}
 run(quietEvent(message),event);
 if(id==='messageReply')requestAnimationFrame(()=>editorOf(currentComposer())?.focus({preventScroll:true}));
 return true;
}

function keydown(event){
 if(event.isComposing||event.defaultPrevented)return;
 const target=event.target,stop=()=>{event.preventDefault();event.stopImmediatePropagation()};
 if(ready&&ready.contains(target)){
  if(['Control','Shift','Alt','Meta'].includes(event.key))return;
  const action=messageShortcut(event);
  if(action==='messageUp'){const newest=messagesFor(ready).at(-1);if(newest){stop();select(newest);return}}
  if(action==='messageDown'){stop();return}
  // Tab is left to the "Move into messages" shortcut; anything else is typing.
  if(event.key!=='Tab')setReady(null);
  return;
 }
 if(!isMessage(target))return;
 if(event.key==='Escape'){stop();toComposer();setReady(null);return}
 const action=messageShortcut(event);if(!action)return;
 if(action==='messageUp'||action==='messageDown'){
  stop();
  const all=messagesFor(currentComposer()),next=all[all.indexOf(target)+(action==='messageUp'?-1:1)];
  if(next)select(next);
  else if(action==='messageDown')toComposer();
  // At the oldest message on the page, scrolling to the very top brings in more.
  else{let list=target.parentElement;while(list&&!(list.scrollHeight>list.clientHeight&&/auto|scroll/.test(getComputedStyle(list).overflowY)))list=list.parentElement;if(list)list.scrollTop=0}
  return;
 }
 if(!event.repeat&&!runAction(action,target,event))return;
 stop();
}
if(typeof window!=='undefined'){
 window.addEventListener('keydown',keydown,true);
 window.addEventListener('pointerdown',()=>setReady(null),true);
 window.addEventListener('focusin',event=>{if(ready&&!ready.contains(event.target))setReady(null)},true);
}
