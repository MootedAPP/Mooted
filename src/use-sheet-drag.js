import React from 'react';
import {prefersReducedMotion} from './motion-preference.js';

export function shouldDismissSheet(distance,elapsed,height){
 return distance>=Math.min(96,height*.2)||(distance>32&&distance/Math.max(elapsed,1)>.65);
}
export function useSheetDrag(selector,onClose,options={}){
 const gesture=React.useRef(null),timer=React.useRef(null),close=React.useRef(onClose);
 close.current=onClose;
 React.useEffect(()=>()=>clearTimeout(timer.current),[]);
 const finish=(event,cancelled=false)=>{
  const drag=gesture.current;if(!drag||drag.id!==event.pointerId)return;
  event.stopPropagation();gesture.current=null;
  if(options.expandable){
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
   gesture.current={panel,height:panel.getBoundingClientRect().height,id:event.pointerId,y:event.clientY,time:performance.now(),styles:['transform','transition'].map(name=>[name,panel.style.getPropertyValue(name),panel.style.getPropertyPriority(name)])};
   panel.style.setProperty('transition','none','important');event.currentTarget.setPointerCapture(event.pointerId);
  },
  onPointerMove:event=>{const drag=gesture.current;if(!drag||drag.id!==event.pointerId)return;event.preventDefault();event.stopPropagation();if(options.expandable){const height=Math.min(innerHeight*.75,Math.max(120,drag.height-(event.clientY-drag.y)));drag.panel.style.setProperty('max-height','75dvh','important');drag.panel.style.setProperty('height',`${height}px`,'important')}else drag.panel.style.setProperty('transform',`translateY(${Math.max(0,event.clientY-drag.y)}px)`,'important')},
  onPointerUp:event=>finish(event),
  onPointerCancel:event=>finish(event,true),
 };
}
