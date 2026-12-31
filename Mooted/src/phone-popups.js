// Phones: menus and small popouts slide up from the bottom of the screen instead of floating beside what opened them.
// mobile-sheet-motion.js does the same for dialogs. Uses the Web Animations API because quiet-motion.css turns CSS
// animations off.
import {prefersReducedMotion} from './motion-preference.js';
import './phone-popups.css';

const phone=globalThis.matchMedia?.('(max-width:767px), (max-width:1023px) and (pointer:coarse)');
export const PHONE_POPUPS=[
 '.server-context-menu','.voice-member-menu','.server-composer-menu','.dm-composer-popover','.channel-bell-menu',
 '.mooted-event-menu','.member-row-menu','.members-popover','.member-table-role-menu','.forum-thread-menu','.forum-sort-menu',
 '.moot-status-menu','.emoji-favourite-menu','.image-context-menu','.mooted-video-menu','.full-profile-more','.srv-results-menu',
 '.mooted-select-menu','.discovery-select-menu','.community-channel-options','.stage-menu','.rail-folder-menu',
 '.server-tag-menu','.server-tag-popover','.ps-badges-popout','.profile-tab-settings',
].join(',');
// Already part of a slide-up sheet, or a closing copy of one.
const HOSTS='.mobile-message-action-sheet,.mobile-channel-action-sheet,.mobile-community-sheet,.voice-options-menu,[data-m3-ghost],[data-phone-popup-ghost]';
const open=new Map();
const OPEN={duration:260,easing:'cubic-bezier(.2,.8,.2,1)'},CLOSE={duration:180,easing:'ease-in',fill:'forwards'};
const GHOST='[data-m3-ghost],[data-surface-ghost],[data-phone-popup-ghost]';
const offsets=new WeakMap();

// Remember the menu's position before a tap removes it; a detached element can no longer be measured.
function rememberOffsets(){
 for(const menu of open.keys()){
  if(!menu.isConnected)continue;
  const computed=getComputedStyle(menu),
        inline=menu.style.getPropertyValue('translate');
  let value=inline&&inline!=='none'?parseFloat(inline.split(' ')[1]):NaN;
  if(!Number.isFinite(value)&&computed.translate&&computed.translate!=='none')value=parseFloat(computed.translate.split(' ')[1]);
  if(!Number.isFinite(value)&&computed.transform&&computed.transform!=='none'){const match=computed.transform.match(/matrix\(([^)]+)\)/);if(match){const parts=match[1].split(',').map(parseFloat);if(parts.length===6)value=parts[5]}}
  if(Number.isFinite(value))offsets.set(menu,value);
 }
}

// How far down the menu is right now, including a slide-up or drag still in progress.
function currentOffset(menu){
 const inline=menu.style.getPropertyValue('translate');
 if(inline&&inline!=='none'){const value=parseFloat(inline.split(' ')[1]);if(Number.isFinite(value))return value}
 let offset=null;
 try{
  for(const animation of menu.getAnimations?.()||[]){
   const frames=animation.effect?.getKeyframes?.(),progress=animation.effect?.getComputedTiming?.()?.progress;
   if(!frames?.length||progress==null)continue;
   const read=frame=>{const part=String(frame.translate||'0 0').split(' ')[1],value=parseFloat(part);return Number.isFinite(value)?(part.endsWith('%')?value/100*menu.offsetHeight:value):null};
   const first=read(frames[0]),last=read(frames[frames.length-1]);
   if(first==null||last==null)continue;
   offset=first+(last-first)*progress;break;
  }
 }catch{}
 if(offset!=null)return offset;
 const computed=getComputedStyle(menu).translate;
 const value=computed&&computed!=='none'?parseFloat(computed.split(' ')[1]):NaN;
 return Number.isFinite(value)?value:0;
}

function show(menu){
 if(open.has(menu)||menu.matches(HOSTS)||menu.parentElement?.closest(HOSTS)||menu.parentElement?.closest('[data-phone-popup]'))return;
 const shade=document.createElement('div');shade.className='phone-popup-shade';shade.setAttribute('aria-hidden','true');
 // Dismissing: the shade can sit inside the bar that owns the menu, so the press is repeated on the page itself for the
 // menu's own "pressed outside" listener. Menus without one get Escape instead.
 shade.addEventListener('click',()=>{for(const [Type,name] of [[PointerEvent,'pointerdown'],[MouseEvent,'mousedown']])document.body.dispatchEvent(new Type(name,{bubbles:true}))});
 shade.addEventListener('click',()=>setTimeout(()=>{if(menu.isConnected&&open.get(menu)===shade)(menu.contains(document.activeElement)?document.activeElement:menu).dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',code:'Escape',bubbles:true,cancelable:true}))},30));
 // A menu opened over a sheet or another menu sits above whatever is open right now.
 let top=1100059;
 for(const node of document.querySelectorAll('[data-m3-open],.phone-popup-shade,[data-phone-popup],[data-phone-popup-ghost]')){
  if(node===menu||node.contains(menu)||menu.contains(node))continue;
  const value=parseFloat(getComputedStyle(node).zIndex);
  if(Number.isFinite(value)&&value>top)top=value;
 }
 top=Math.ceil(top);
 shade.style.setProperty('z-index',String(top+1),'important');
 menu.style.setProperty('z-index',String(top+2),'important');
 menu.before(shade);menu.setAttribute('data-phone-popup','');open.set(menu,shade);
 if(prefersReducedMotion())return;
 shade.animate([{opacity:0},{opacity:1}],{duration:200,easing:'ease-out'});
 // A percentage, so the page does not have to be measured before the menu can move.
 menu.animate([{translate:'0 100%'},{translate:'0 0'}],OPEN);
}
function hide(menu,parent){
 const shade=open.get(menu);open.delete(menu);if(!shade)return;
 // The dimmed layer stays for a moment, so the same tap cannot also press what is under it.
 const done=()=>shade.remove();setTimeout(done,CLOSE.duration+80);
 if(prefersReducedMotion()||!parent?.isConnected)return;
 shade.animate([{opacity:1},{opacity:0}],CLOSE);
 const pulled=parseFloat(menu.dataset.phonePopupPull),seen=offsets.get(menu);offsets.delete(menu);
 const start=Math.max(0,Number.isFinite(pulled)?pulled:(seen??currentOffset(menu)));
 const ghost=menu.cloneNode(true);ghost.setAttribute('data-phone-popup-ghost','');ghost.setAttribute('aria-hidden','true');ghost.inert=true;ghost.removeAttribute('id');
 // mobile-sheet-pull.js leaves an inline translate from the drag; the closing copy animates from that distance instead.
 ghost.style.removeProperty('translate');
 shade.after(ghost);
 ghost.animate([{translate:`0 ${start}px`},{translate:`0 ${start+Math.max(ghost.offsetHeight,80)}px`}],CLOSE);setTimeout(()=>ghost.remove(),CLOSE.duration+40);
}

export function installPhonePopups(){
 if(!phone||window.__mootedPhonePopups)return;window.__mootedPhonePopups=true;
 for(const type of ['pointerdown','mousedown','click','keydown'])document.addEventListener(type,rememberOffsets,true);
 new MutationObserver(records=>{
  if(!phone.matches&&!open.size)return;
  for(const record of records)for(const node of record.addedNodes)if(phone.matches&&node instanceof Element){
   if(node.matches(PHONE_POPUPS))show(node);else if(node.childElementCount)node.querySelectorAll(PHONE_POPUPS).forEach(show);
  }
  for(const menu of [...open.keys()])if(!menu.isConnected)hide(menu,open.get(menu).parentElement);
 }).observe(document.body,{childList:true,subtree:true});
 phone.addEventListener?.('change',()=>{if(!phone.matches)for(const [menu,shade] of [...open]){menu.removeAttribute('data-phone-popup');shade.remove();open.delete(menu)}});
}
