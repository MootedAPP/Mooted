// Touch on chat messages (phones): tap shows the three dots, hold opens the options, swipe left starts a reply.
import React from 'react';
import {installHorizontalSwipe} from './mobile-swipe.js';
import {prefersReducedMotion} from './motion-preference.js';

const MESSAGE='.community-message[id],.dm-message[id]';
const PHONE='(max-width:767px), (max-width:1023px) and (pointer:coarse)';
const HOLD_MS=420,MOVE=10;
// How far the message is pulled before letting go sends it to the reply bar.
export const REPLY_DISTANCE=56;
const FIELDS='input,textarea,select,[contenteditable=true],[role=slider],[data-no-swipe]';
const CONTROLS=FIELDS+',button,a,summary,img,video,audio,[role=button],[data-spoiler]';

// ---- which message shows its three dots -----------------------------------------------------------
let tapped=null;const listeners=new Set();
function setTapped(id){if(tapped===id)return;tapped=id;listeners.forEach(listener=>listener())}
const subscribe=listener=>{listeners.add(listener);return()=>listeners.delete(listener)};
export function useMessageTapped(id){return React.useSyncExternalStore(subscribe,()=>Boolean(id)&&tapped===id,()=>false)}

// ---- replies ---------------------------------------------------------------------------------------
const replies=new Map();
export function useSwipeReply(id,onReply){
 const latest=React.useRef(onReply);latest.current=onReply;
 const available=Boolean(id&&onReply);
 React.useEffect(()=>{if(!available)return;const run=()=>latest.current?.();replies.set(id,run);return()=>{if(replies.get(id)===run)replies.delete(id)}},[id,available]);
}
// The message follows the finger up to the reply point, then resists.
export const pullOffset=travel=>travel<=0?0:travel<=REPLY_DISTANCE?travel:Math.min(REPLY_DISTANCE+(travel-REPLY_DISTANCE)*.25,96);

function replyDrag(doc,article,run){
 const view=doc.defaultView,rect=article.getBoundingClientRect(),list=article.closest('.community-messages,.dm-messages')?.getBoundingClientRect();
 const top=Math.max(rect.top,list?.top??0),bottom=Math.min(rect.bottom,list?.bottom??view.innerHeight);
 const icon=doc.createElement('span');icon.className='message-reply-hint';icon.setAttribute('aria-hidden','true');
 icon.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 7 4 12l5 5"/><path d="M4 12h10a6 6 0 0 1 6 6v1"/></svg>';
 icon.style.top=(top+bottom)/2-18+'px';doc.body.append(icon);
 let offset=0,armed=false;
 const finish=()=>{
  icon.remove();article.style.removeProperty('translate');article.style.removeProperty('will-change');
  if(offset&&!prefersReducedMotion())article.animate([{translate:`${-offset}px 0`},{translate:'0 0'}],{duration:200,easing:'cubic-bezier(.2,.8,.2,1)'});
 };
 article.style.setProperty('will-change','translate');
 return{
  move:dx=>{
   offset=pullOffset(-dx);const ready=-dx>=REPLY_DISTANCE,progress=Math.min(1,offset/REPLY_DISTANCE);
   article.style.setProperty('translate',`${-offset}px 0`,'important');
   icon.style.opacity=progress;icon.style.scale=.6+progress*.4;
   if(ready!==armed){armed=ready;icon.toggleAttribute('data-ready',armed);if(armed)view.navigator.vibrate?.(10)}
  },
  end:()=>{
   finish();setTapped(null);if(!armed)return;
   run();
   // Focus inside the touch itself: iPhones only open the keyboard then.
   doc.querySelector('.community-composer .community-composer-rich,.dm-composer .community-composer-rich,.dm-composer textarea')?.focus();
  },
  cancel:finish,
 };
}

export function installMessageTouch(doc=document){
 const view=doc.defaultView,phone=view.matchMedia(PHONE);
 let timer=0,start=null,held=false,lastTouch=0;
 const cancel=()=>{clearTimeout(timer);start=null};
 const down=event=>{
  cancel();held=false;if(event.pointerType!=='touch'){lastTouch=0;return}
  lastTouch=event.timeStamp;if(!phone.matches||!event.isPrimary)return;
  const article=event.target.closest?.(MESSAGE);if(!article||event.target.closest(FIELDS))return;
  // Holding a reaction shows who reacted instead of the message's options.
  const target=event.target.closest(':is(.community-message-reactions,.dm-reactions)>[aria-pressed]')||article;
  start={x:event.clientX,y:event.clientY};const {x,y}=start;
  timer=setTimeout(()=>{
   start=null;if(!target.isConnected)return;
   held=true;view.getSelection?.()?.removeAllRanges();view.navigator.vibrate?.(10);
   target.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:x,clientY:y}));
  },HOLD_MS);
 };
 const move=event=>{if(start&&Math.hypot(event.clientX-start.x,event.clientY-start.y)>MOVE)cancel()};
 // Android sends its own long-press event too; the hold above already covers it.
 const native=event=>{if(event.isTrusted&&lastTouch&&phone.matches&&event.target.closest?.(MESSAGE)&&!event.target.closest(FIELDS)){event.preventDefault();event.stopImmediatePropagation()}};
 // Lifting the finger after a hold must not also press the link, picture or button underneath.
 const lift=event=>{if(held&&event.cancelable)event.preventDefault()};
 const click=event=>{
  if(held){held=false;if(event.target.closest?.(MESSAGE)){event.preventDefault();event.stopImmediatePropagation();return}}
  if(!phone.matches)return;
  if(event.target.closest?.('.message-tap-more'))return;
  const article=event.target.closest?.(MESSAGE);
  if(!article||event.target.closest(CONTROLS)){setTapped(null);return}
  setTapped(tapped===article.id?null:article.id);
 };
 doc.addEventListener('pointerdown',down,true);doc.addEventListener('pointermove',move,true);doc.addEventListener('pointerup',cancel,true);doc.addEventListener('pointercancel',cancel,true);
 doc.addEventListener('contextmenu',native,true);doc.addEventListener('touchend',lift,{capture:true,passive:false});doc.addEventListener('click',click,true);
 const stop=installHorizontalSwipe(doc,(()=>{let article=null;return{
  canStart:target=>{article=phone.matches?target.closest?.(MESSAGE):null;return Boolean(article&&replies.has(article.id))},
  begin:direction=>{cancel();return direction<0&&article?.isConnected?replyDrag(doc,article,replies.get(article.id)):null},
 }})());
 return()=>{cancel();stop();doc.removeEventListener('pointerdown',down,true);doc.removeEventListener('pointermove',move,true);doc.removeEventListener('pointerup',cancel,true);doc.removeEventListener('pointercancel',cancel,true);doc.removeEventListener('contextmenu',native,true);doc.removeEventListener('touchend',lift,true);doc.removeEventListener('click',click,true)};
}
