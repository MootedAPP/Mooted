// Phones: small movements that need script. Everything else is in phone-motion.css.
//  - a message that has just been sent or received grows into place
//  - a new reaction pops in
//  - a short buzz when press-and-hold opens a menu (Android; iPhones ignore it)
import {prefersReducedMotion} from './motion-preference.js';

const phone=globalThis.matchMedia?.('(max-width:767px), (max-width:1023px) and (pointer:coarse)');
const LISTS='.community-messages,.dm-messages,.notes-scroll',REACTIONS='.community-message-reactions,.dm-reactions,.note-reactions';
const EASE='cubic-bezier(.22,.9,.24,1)';

// The one new message at the end of a chat, or null: history loading, a channel switch, or a sent message being swapped
// for the saved one (something is removed at the same time) must not animate.
export function newestMessage(records){
 const added=[];
 for(const record of records){
  for(const node of record.removedNodes)if(node.nodeName==='ARTICLE')return null;
  for(const node of record.addedNodes)if(node.nodeName==='ARTICLE'&&node.isConnected)added.push(node);
  else if(node.childElementCount&&node.querySelector?.('article'))return null;
  if(added.length>1)return null;
 }
 const message=added[0],list=message?.closest(LISTS);
 if(!list)return null;
 const all=list.querySelectorAll('article');
 return all.length>1&&all[all.length-1]===message?message:null;
}

export function installPhoneMotion(){
 if(!phone||window.__mootedPhoneMotion)return;window.__mootedPhoneMotion=true;
 new MutationObserver(records=>{
  if(!phone.matches||prefersReducedMotion())return;
  // Scaling (not sliding) keeps the chat's scroll height the same while it moves.
  newestMessage(records)?.animate([{opacity:0,transform:'scale(.94)',transformOrigin:'0 100%'},{opacity:1,transform:'none',transformOrigin:'0 100%'}],{duration:240,easing:EASE});
  const chips=records.flatMap(record=>record.target.matches?.(REACTIONS)?[...record.addedNodes].filter(node=>node instanceof Element):[]);
  if(chips.length===1)chips[0].animate([{opacity:0,scale:.5},{opacity:1,scale:1.12,offset:.6},{opacity:1,scale:1}],{duration:260,easing:'ease-out'});
 }).observe(document.body,{childList:true,subtree:true});
 let touched=0;
 document.addEventListener('touchstart',()=>{touched=performance.now()},{passive:true});
 document.addEventListener('contextmenu',()=>{if(phone.matches&&performance.now()-touched<1500)try{navigator.vibrate?.(10)}catch{}});
}
