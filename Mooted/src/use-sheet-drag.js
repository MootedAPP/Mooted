import React from 'react';
import {prefersReducedMotion} from './motion-preference.js';

export function shouldDismissSheet(distance,elapsed,height){
 return distance>=Math.min(96,height*.2)||(distance>32&&distance/Math.max(elapsed,1)>.65);
}
// Swipe down on the sheet itself (not only its grip) while its content is scrolled to the top.
// Listening to touch events (passive:false) lets the sheet follow the finger before the browser starts a scroll.
export function useSheetSwipe(panelRef,onClose,active=true){
 const close=React.useRef(onClose);close.current=onClose;
 React.useEffect(()=>{
  const panel=panelRef.current;
  if(!panel||!active)return;
  let drag=null;
  const reset=()=>{panel.removeAttribute('data-sheet-dragging');panel.style.removeProperty('translate')};
  const start=event=>{
   if(drag||event.touches.length!==1)return;
   if(event.target.closest?.('.mobile-profile-grip,[data-m3-grip],input,textarea,select,[contenteditable="true"],[data-no-swipe]'))return;
   if(panel.scrollTop>0)return;
   const touch=event.touches[0];
   drag={id:touch.identifier,x:touch.clientX,y:touch.clientY,time:performance.now(),height:panel.getBoundingClientRect().height,axis:null};
  };
  const move=event=>{
   if(!drag)return;
   const touch=Array.prototype.find.call(event.touches,item=>item.identifier===drag.id);
   if(event.touches.length!==1||!touch){drag=null;reset();return}
   const dx=touch.clientX-drag.x,dy=touch.clientY-drag.y;
   if(!drag.axis){
    if(Math.hypot(dx,dy)<6)return;
    // A downward pull at the top of the sheet starts the drag; scrolling up or sideways stays with the page.
    if(dy<=0||Math.abs(dx)*1.15>dy||panel.scrollTop>0){drag=null;return}
    drag.axis='y';panel.setAttribute('data-sheet-dragging','');
   }
   if(event.cancelable)event.preventDefault();
   panel.style.setProperty('translate',`0 ${Math.max(0,dy)}px`,'important');
  };
  const finish=event=>{
   const current=drag;drag=null;
   if(!current||current.axis!=='y')return;
   panel.removeAttribute('data-sheet-dragging');
   const touch=Array.prototype.find.call(event.changedTouches||[],item=>item.identifier===current.id);
   const distance=Math.max(0,touch?touch.clientY-current.y:0);
   const dismiss=event.type==='touchend'&&shouldDismissSheet(distance,performance.now()-current.time,current.height);
   if(prefersReducedMotion()){reset();if(dismiss)close.current?.();return}
   if(dismiss){
    // Same handshake as the grip drag: the sheet slides away, then closes; mobile-sheet-motion.js only fades the backdrop.
    panel.setAttribute('data-m3-dismissed','');
    const animation=panel.animate([{translate:`0 ${distance}px`},{translate:`0 ${innerHeight}px`}],{duration:200,easing:'cubic-bezier(.32,0,.67,0)',fill:'forwards'});
    let done=false;
    const finishClose=()=>{if(done)return;done=true;close.current?.();setTimeout(()=>{if(panel.isConnected){reset();panel.removeAttribute('data-m3-dismissed')}},400)};
    Promise.race([animation.finished.catch(()=>{}),new Promise(resolve=>setTimeout(resolve,260))]).then(finishClose);
   }else{
    const animation=panel.animate([{translate:`0 ${distance}px`},{translate:'0 0'}],{duration:180,easing:'ease-out'});
    const settleBack=()=>reset();
    Promise.race([animation.finished.catch(()=>{}),new Promise(resolve=>setTimeout(resolve,260))]).then(settleBack);
   }
  };
  const cancel=()=>{if(!drag)return;drag=null;reset()};
  panel.addEventListener('touchstart',start,{passive:true});
  panel.addEventListener('touchmove',move,{passive:false});
  panel.addEventListener('touchend',finish,{passive:true});
  panel.addEventListener('touchcancel',cancel,{passive:true});
  return()=>{drag=null;panel.removeEventListener('touchstart',start);panel.removeEventListener('touchmove',move);panel.removeEventListener('touchend',finish);panel.removeEventListener('touchcancel',cancel)};
 },[panelRef,active]);
}
// A sheet may only grow to full screen when its content needs a scroll bar at the smaller height.
function sheetOverflows(panel){
 if(panel.scrollHeight>panel.clientHeight+1)return true;
 for(const node of panel.querySelectorAll('*')){
  if(node.scrollHeight<=node.clientHeight+1)continue;
  const overflow=getComputedStyle(node).overflowY;
  if(overflow==='auto'||overflow==='scroll'||overflow==='overlay')return true;
 }
 return false;
}
export function useSheetDrag(selector,onClose,options={}){
 const gesture=React.useRef(null),timer=React.useRef(null),close=React.useRef(onClose);
 close.current=onClose;
 React.useEffect(()=>()=>clearTimeout(timer.current),[]);
 const finish=(event,cancelled=false)=>{
  const drag=gesture.current;if(!drag||drag.id!==event.pointerId)return;
  event.stopPropagation();gesture.current=null;
  if(drag.expandable){
   const delta=event.clientY-drag.y,elapsed=performance.now()-drag.time;
   const expanded=drag.panel.dataset.expanded==='true';
   const dismiss=!cancelled&&!expanded&&shouldDismissSheet(Math.max(0,delta),elapsed,drag.height);
   const expand=cancelled?expanded:delta < -40 ? true : delta > 40 ? false : expanded;
   drag.panel.dataset.expanded=String(expand);
   drag.panel.style.removeProperty('height');drag.panel.style.removeProperty('max-height');drag.panel.style.removeProperty('transition');
   if(dismiss)close.current?.();return;
  }
  const distance=Math.max(0,event.clientY-drag.y),dismiss=!cancelled&&shouldDismissSheet(distance,performance.now()-drag.time,drag.panel.offsetHeight);
  const reset=()=>{for(const [name,value,priority] of drag.styles){if(value)drag.panel.style.setProperty(name,value,priority);else drag.panel.style.removeProperty(name)}};
  if(prefersReducedMotion()){reset();if(dismiss)close.current?.();return}
  drag.panel.style.setProperty('transition','transform 180ms ease-out','important');
  drag.panel.style.setProperty('transform',`translateY(${dismiss?innerHeight:0}px)`,'important');
  // A dismissed sheet stays where it slid to until React removes it (mobile-sheet-motion.js
 // then only fades the backdrop); put it back if it is still open shortly after.
 timer.current=setTimeout(()=>{if(!dismiss){reset();return}const panel=drag.panel;panel.setAttribute('data-m3-dismissed','');close.current?.();setTimeout(()=>{if(panel.isConnected){reset();panel.removeAttribute('data-m3-dismissed')}},400)},180);
 };
 return {
  onPointerDown:event=>{
   if(!event.isPrimary||event.button!==0||!matchMedia('(max-width:767px), (max-width:1023px) and (pointer:coarse)').matches)return;
   const panel=event.currentTarget.closest(selector);if(!panel)return;
   event.preventDefault();event.stopPropagation();clearTimeout(timer.current);
   gesture.current={panel,height:panel.getBoundingClientRect().height,id:event.pointerId,y:event.clientY,time:performance.now(),expandable:Boolean(options.expandable&&(panel.dataset.expanded==='true'||sheetOverflows(panel))),styles:['transform','transition'].map(name=>[name,panel.style.getPropertyValue(name),panel.style.getPropertyPriority(name)])};
   panel.style.setProperty('transition','none','important');event.currentTarget.setPointerCapture(event.pointerId);
  },
  onPointerMove:event=>{const drag=gesture.current;if(!drag||drag.id!==event.pointerId)return;event.preventDefault();event.stopPropagation();if(drag.expandable){const height=Math.min(innerHeight*.75,Math.max(120,drag.height-(event.clientY-drag.y)));drag.panel.style.setProperty('max-height','75dvh','important');drag.panel.style.setProperty('height',`${height}px`,'important')}else drag.panel.style.setProperty('transform',`translateY(${Math.max(0,event.clientY-drag.y)}px)`,'important')},
  onPointerUp:event=>finish(event),
  onPointerCancel:event=>finish(event,true),
 };
}
