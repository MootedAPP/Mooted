// Phones, in a chat: the emoji, GIF and sticker picker takes the keyboard's place.
// It sits under the composer at about half height and can be swiped up when its content needs a scroll bar.
import React from 'react';
import {createPortal} from 'react-dom';
import {prefersReducedMotion} from './motion-preference.js';
import {shouldDismissSheet} from './use-sheet-drag.js';
import {mountPickerHandoff,holdDockForKeyboard,handOffClosedDock,composerEditing} from './mobile-picker-handoff.js';

const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
const easeOut=t=>1-Math.pow(1-t,3);
const easeIn=t=>t*t;
const offsetOf=panel=>{
 const inline=panel.style.getPropertyValue('translate');
 const value=inline&&inline!=='none'?parseFloat(inline.split(' ')[1]):NaN;
 return Number.isFinite(value)?Math.max(0,value):0;
};
const readFullHeight=()=>{
 const root=document.documentElement;
 const value=parseFloat(getComputedStyle(root).getPropertyValue('--mobile-full-height'));
 return Number.isFinite(value)&&value>0?value:Math.max(window.innerHeight,window.visualViewport?.height||0,1);
};
const headerOf=()=>document.querySelector('.dm-view>header,.community-view>.community-channel-header,.notes-header');
const scrollerOf=panel=>panel.querySelector('.mooted-emoji-picker .mooted-emoji-browser>main,.mooted-emoji-picker .mooted-gif-scroll,.mooted-emoji-picker .mooted-sticker-list');

// How tall the content wants to be, without the space for extra scrolling.
function naturalHeight(panel,picker,scroller){
 if(scroller)return Math.round(panel.clientHeight-scroller.clientHeight+scroller.scrollHeight);
 const note=picker.querySelector('.mooted-sticker-note,.mooted-gif-state');
 if(!note)return panel.clientHeight;
 const browser=picker.querySelector('.mooted-sticker-browser,.mooted-gif-browser'),
       search=browser?.querySelector('.mooted-gif-search'),
       style=getComputedStyle(note),
       heights=[...note.children].map(child=>child.getBoundingClientRect().height),
       gap=parseFloat(style.rowGap)||0,
       content=(parseFloat(style.paddingTop)||0)+(parseFloat(style.paddingBottom)||0)+heights.reduce((sum,height,index)=>sum+height+(index?gap:0),0),
       chrome=panel.clientHeight-(browser?.clientHeight||0);
 return Math.round(chrome+(search?.getBoundingClientRect().height||0)+content+12);
}

function MobilePickerDock({title,onClose,children}){
 const panelRef=React.useRef(null);
 const closeRef=React.useRef(onClose);
 closeRef.current=onClose;
 const stateRef=React.useRef({collapsed:0,max:0,expandable:false});

 React.useLayoutEffect(()=>{
  const panel=panelRef.current;
  if(!panel)return;
  // Put the keyboard away before the dock takes its place.
  const active=document.activeElement;
  if(active?.matches?.('input,textarea,[contenteditable=true]')&&active.closest?.('.community-composer,.dm-composer,.notes-composer'))active.blur();
  const root=document.documentElement;
  mountPickerHandoff();
  panel.setAttribute('data-m3-open','');
  let frame=0,motionFrame=0,closed=false,appliedHeight='',appliedRoot='',drag=null,touchGesture=null,animating=false,motion=0;
  const writeRoot=(visible)=>{
   const value=Math.round(Math.max(0,visible))+'px';
   if(appliedRoot===value)return;
   appliedRoot=value;
   if(root.style.getPropertyValue('--mobile-picker-height')!==value)root.style.setProperty('--mobile-picker-height',value);
  };
  const applyHeight=(height,writeRootFlag)=>{
   const value=Math.round(height)+'px';
   if(appliedHeight!==value||panel.style.height!==value)panel.style.height=value;
   appliedHeight=value;
   if(writeRootFlag)writeRoot(height);
  };
  // Height and slide move together. The chat shell follows the visible top edge of the dock.
  const writeGeometry=(height,translate)=>{
   const h=Math.max(0,Math.round(height)),t=Math.max(0,Math.round(translate));
   const value=h+'px';
   if(appliedHeight!==value||panel.style.height!==value)panel.style.height=value;
   appliedHeight=value;
   if(t>0)panel.style.setProperty('translate',`0 ${t}px`,'important');
   else if(panel.style.getPropertyValue('translate'))panel.style.removeProperty('translate');
   writeRoot(h-t);
  };
  const paint=()=>{
   frame=0;
   // Do not fight a finger drag or the snap animation: changing the height here would strobe the picker.
   if(closed||!panel.isConnected||drag||animating)return;
   const picker=panel.querySelector('.mooted-emoji-picker');
   if(!picker)return;
   const full=readFullHeight(),
         collapsedMax=Math.round(Math.min(430,Math.max(220,full*.45))),
         header=headerOf(),
         headerBottom=header?.getBoundingClientRect().bottom||80,
         maxHeight=Math.round(Math.max(collapsedMax,full-headerBottom-10));
   stateRef.current.max=maxHeight;
   const expanded=panel.dataset.expanded==='true';
   // Measure overflow at the small height, then keep the panel only as tall as its content if nothing scrolls.
   if(!expanded&&Math.abs(panel.getBoundingClientRect().height-collapsedMax)>1)applyHeight(collapsedMax,false);
   const scroller=scrollerOf(panel);
   const overflowing=Boolean(scroller&&scroller.scrollHeight>scroller.clientHeight+1);
   // Stickers load over the network. Do not shrink to the one-line loading note and bounce back up.
   const loading=Boolean(picker.querySelector('.mooted-sticker-note[role="status"],.mooted-gif-loading'));
   let collapsed=collapsedMax,expandable=overflowing;
   if(!overflowing){
    if(loading){
     collapsed=clamp(Math.round(panel.getBoundingClientRect().height),150,collapsedMax);
     expandable=false;
    }else{
     const natural=Math.max(150,naturalHeight(panel,picker,scroller));
     // A tiny gap (1-2px) can flip between "fits" and "scrolls" every frame; keep the normal small size for it.
     if(natural<collapsedMax-2){collapsed=Math.round(natural)}
     else{expandable=natural>collapsedMax+1}
    }
   }
   collapsed=clamp(collapsed,150,collapsedMax);
   stateRef.current.collapsed=collapsed;
   stateRef.current.expandable=expandable;
   panel.dataset.expandable=String(expandable);
   if(expanded&&!expandable){
    // The new content fits the small dock (for example an empty Stickers tab): shrink back down.
    panel.dataset.expanded='false';
    panel.style.removeProperty('translate');
    applyHeight(collapsed,true);
   }else if(!expanded){
    panel.style.removeProperty('translate');
    applyHeight(collapsed,true);
   }
  };
  const schedule=()=>{if(!frame)frame=window.requestAnimationFrame(paint)};

  // The picker content changes (tabs, searches, loaded stickers) can change whether it needs to scroll.
  const resizeObserver=typeof ResizeObserver==='undefined'?null:new ResizeObserver(schedule);
  resizeObserver?.observe(panel);
  const mutationObserver=new MutationObserver(schedule);
  mutationObserver.observe(panel,{childList:true,subtree:true,attributes:true,attributeFilter:['data-picker-tab']});

  // Swipe the grip or the picker up to cover the screen, down to shrink back, and further down to close.
  const grip=panel.querySelector('.mobile-picker-dock-grip');
  const cancelMotion=()=>{if(motionFrame){window.cancelAnimationFrame(motionFrame);motionFrame=0}};
  const stop=()=>{motion++;cancelMotion();animating=false;for(const animation of panel.getAnimations?.()||[])animation.cancel()};
  // A short frame-by-frame motion keeps the dock height, its slide, and the chat bar in step.
  const tween=(from,to,duration,ease,finish)=>{
   const token=++motion;
   animating=true;
   cancelMotion();
   const start=performance.now();
   const step=now=>{
    motionFrame=0;
    if(closed||!panel.isConnected||token!==motion)return;
    const raw=duration<=0?1:Math.min(1,(now-start)/duration);
    const eased=ease(raw);
    writeGeometry(from.height+(to.height-from.height)*eased,from.translate+(to.translate-from.translate)*eased);
    if(raw<1){motionFrame=window.requestAnimationFrame(step);return}
    animating=false;
    finish(token);
   };
   motionFrame=window.requestAnimationFrame(step);
  };
  const settle=(target,expandedFlag)=>{
   const fromHeight=panel.getBoundingClientRect().height,fromTranslate=offsetOf(panel);
   panel.dataset.expanded=String(expandedFlag);
   const finish=()=>{
    if(closed||!panel.isConnected)return;
    animating=false;
    writeGeometry(target,0);
    schedule();
   };
   if(prefersReducedMotion()){
    motion++;
    cancelMotion();
    writeGeometry(target,0);
    finish();
    return;
   }
   tween({height:fromHeight,translate:fromTranslate},{height:target,translate:0},220,easeOut,finish);
  };
  const slideAway=()=>{
   const fromHeight=panel.getBoundingClientRect().height,fromTranslate=offsetOf(panel);
   const finish=()=>{if(closed)return;animating=false;closed=true;closeRef.current?.()};
   const to=Math.max(window.innerHeight-panel.getBoundingClientRect().top+24,fromHeight+40);
   if(prefersReducedMotion()){
    motion++;
    cancelMotion();
    writeGeometry(fromHeight,to);
    finish();
    return;
   }
   tween({height:fromHeight,translate:fromTranslate},{height:fromHeight,translate:to},200,easeIn,finish);
  };
  const begin=point=>{
   stop();
   drag={id:point.id,y:point.y,time:point.time??performance.now(),height:panel.getBoundingClientRect().height,expanded:panel.dataset.expanded==='true',expandable:stateRef.current.expandable};
   panel.dataset.dragging='true';
  };
  const moveTo=clientY=>{
   if(!drag)return;
   const state=stateRef.current,dy=clientY-drag.y,collapsed=state.collapsed,max=state.max;
   let height=drag.height,translate=0;
   if(drag.expandable){
    if(drag.expanded){
     height=clamp(drag.height-dy,collapsed,max);
     if(dy>drag.height-collapsed)translate=dy-(drag.height-collapsed);
    }else{
     if(dy<0)height=clamp(drag.height-dy,collapsed,max);
     else{height=Math.min(drag.height,collapsed);translate=dy}
    }
   }else if(dy>0)translate=dy;
   writeGeometry(height,translate);
  };
  const endDrag=clientY=>{
   const current=drag;if(!current)return;
   drag=null;
   panel.removeAttribute('data-dragging');
   const state=stateRef.current,dy=clientY-current.y,elapsed=Math.max(1,performance.now()-current.time),velocity=dy/elapsed,
         translate=offsetOf(panel),collapsed=state.collapsed,max=state.max;
   if(!current.expandable){
    const distance=Math.max(0,translate,dy),dismiss=Math.max(translate,dy)>0&&shouldDismissSheet(distance,elapsed,collapsed);
    if(dismiss)slideAway();else settle(current.height,false);
    return;
   }
   const travel=Math.min(72,Math.max(36,(max-collapsed)*.2));
   if(!current.expanded){
    if(dy>0){
     if(dy>=Math.min(96,collapsed*.2)||(dy>32&&velocity>.65)){slideAway();return}
     settle(collapsed,false);return;
    }
    const expand=(-dy)>=travel||(velocity<-.28&&-dy>16);
    settle(expand?max:collapsed,expand);
   }else{
    if(dy>0&&translate>0&&(translate>=Math.min(96,collapsed*.2)||(translate>32&&velocity>.65))){slideAway();return}
    const collapse=dy>=travel||(velocity>.28&&dy>16);
    settle(collapse?collapsed:max,!collapse);
   }
  };
  const cancelDrag=()=>{
   if(!drag)return;drag=null;panel.removeAttribute('data-dragging');
   settle(panel.dataset.expanded==='true'?stateRef.current.max:stateRef.current.collapsed,panel.dataset.expanded==='true');
  };

  // Grip: pointer drag (also used by the automated checks).
  const down=event=>{
   if(drag||(event.pointerType==='mouse'&&event.button!==0))return;
   event.preventDefault();event.stopPropagation();
   begin({id:event.pointerId,y:event.clientY});
   try{grip.setPointerCapture(event.pointerId)}catch{}
  };
  const move=event=>{
   if(!drag||event.pointerId!==drag.id)return;
   event.preventDefault();event.stopPropagation();
   moveTo(event.clientY);
  };
  const up=event=>{
   if(!drag||event.pointerId!==drag.id)return;
   event.preventDefault();event.stopPropagation();
   endDrag(event.clientY);
  };
  grip?.addEventListener('pointerdown',down);
  grip?.addEventListener('pointermove',move);
  grip?.addEventListener('pointerup',up);
  grip?.addEventListener('pointercancel',cancelDrag);

  // Touch anywhere in the picker: scrolling up from the small dock opens it first.
  // Once open, the emoji area scrolls as usual; pulling down at its top moves the dock down.
  const panelTouchStart=event=>{
   if(drag||touchGesture||event.touches.length!==1)return;
   const touch=event.touches[0],target=event.target;
   if(!(target instanceof Element))return;
   if(target.closest('.mobile-picker-dock-grip,input,textarea,select,[contenteditable="true"]'))return;
   const scroller=scrollerOf(panel);
   const inScroller=Boolean(scroller&&scroller.contains(target));
   touchGesture={id:touch.identifier,x:touch.clientX,y:touch.clientY,time:performance.now(),atTop:!inScroller||!scroller||scroller.scrollTop<=0};
  };
  const panelTouchMove=event=>{
   const gesture=touchGesture;
   if(!gesture)return;
   if(drag){
    const touch=[...event.touches].find(item=>item.identifier===gesture.id);
    if(!touch)return;
    if(event.cancelable)event.preventDefault();
    event.stopPropagation();
    moveTo(touch.clientY);
    return;
   }
   if(event.touches.length!==1){touchGesture=null;return}
   const touch=event.touches[0];
   if(touch.identifier!==gesture.id){touchGesture=null;return}
   const dx=touch.clientX-gesture.x,dy=touch.clientY-gesture.y;
   if(Math.hypot(dx,dy)<7)return;
   if(Math.abs(dx)>Math.abs(dy)*1.05){touchGesture=null;return}
   const state=stateRef.current,expanded=panel.dataset.expanded==='true',expandable=state.expandable;
   let intercept=false;
   if(expandable){
    if(!expanded){
     if(dy<0)intercept=true;
     else intercept=gesture.atTop;
    }else intercept=dy>0&&gesture.atTop;
   }else intercept=dy>0&&gesture.atTop;
   if(!intercept){touchGesture=null;return}
   gesture.intercepting=true;
   begin({id:gesture.id,y:gesture.y,time:gesture.time});
   if(event.cancelable)event.preventDefault();
   event.stopPropagation();
   moveTo(touch.clientY);
  };
  const panelTouchEnd=event=>{
   const gesture=touchGesture;touchGesture=null;
   if(!gesture?.intercepting||!drag)return;
   const touch=[...(event.changedTouches||[])].find(item=>item.identifier===gesture.id);
   if(event.cancelable)event.preventDefault();
   event.stopPropagation();
   if(touch)endDrag(touch.clientY);else cancelDrag();
  };
  const panelTouchCancel=()=>{
   const gesture=touchGesture;touchGesture=null;
   if(gesture?.intercepting&&drag)cancelDrag();
  };
  panel.addEventListener('touchstart',panelTouchStart,{passive:true});
  panel.addEventListener('touchmove',panelTouchMove,{passive:false});
  panel.addEventListener('touchend',panelTouchEnd,{passive:false});
  panel.addEventListener('touchcancel',panelTouchCancel,{passive:true});

  // Tapping the composer gives the keyboard back and closes the dock.
  const focusIn=event=>{
   const target=event.target;
   const field=target instanceof Element?target.closest('input,textarea,[contenteditable],.community-composer-rich'):null;
   if(field?.closest('.community-composer,.dm-composer,.notes-composer'))closeRef.current?.();
  };
  document.addEventListener('focusin',focusIn,true);
  window.addEventListener('resize',schedule);
  window.visualViewport?.addEventListener('resize',schedule);

  document.body.classList.add('mobile-picker-open');
  panel.style.height=Math.round(Math.min(430,Math.max(220,readFullHeight()*.45)))+'px';
  paint();
  // Open by raising the dock from the bottom edge.
  if(!prefersReducedMotion()){
   let animation;try{animation=panel.animate([{translate:'0 100%'},{translate:'0 0'}],{duration:200,easing:'cubic-bezier(.2,.8,.2,1)'})}catch{}
   if(animation)setTimeout(()=>{try{animation.cancel()}catch{}},260);
  }

  return()=>{
   closed=true;window.cancelAnimationFrame(frame);cancelMotion();
   resizeObserver?.disconnect();mutationObserver.disconnect();
   grip?.removeEventListener('pointerdown',down);grip?.removeEventListener('pointermove',move);grip?.removeEventListener('pointerup',up);grip?.removeEventListener('pointercancel',cancelDrag);
   panel.removeEventListener('touchstart',panelTouchStart);panel.removeEventListener('touchmove',panelTouchMove);panel.removeEventListener('touchend',panelTouchEnd);panel.removeEventListener('touchcancel',panelTouchCancel);
   document.removeEventListener('focusin',focusIn,true);
   window.removeEventListener('resize',schedule);
   window.visualViewport?.removeEventListener('resize',schedule);
   const raw=parseFloat(root.style.getPropertyValue('--mobile-picker-height'));
   const visible=Number.isFinite(raw)?raw:(stateRef.current.collapsed||0);
   if(composerEditing(document.activeElement)){
    const floor=stateRef.current.collapsed?Math.min(visible,stateRef.current.collapsed):visible;
    holdDockForKeyboard(floor);
   }else{
    // Keep the bar in place for one frame; picking an emoji focuses the composer on that frame.
    handOffClosedDock(visible);
   }
  };
 },[]);

 return createPortal(
  <section ref={panelRef} className="mobile-picker-dock" role="dialog" aria-label={title} tabIndex={-1} data-expanded="false">
   <div className="mobile-picker-dock-grip" aria-label="Drag up to expand or down to close"><span/></div>
   <div className="mobile-picker-dock-content">{children}</div>
  </section>,document.body);
}
export default MobilePickerDock;
