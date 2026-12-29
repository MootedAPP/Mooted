import React from 'react';
export function inPopoutBridge(point,trigger,popup){
 if(!trigger||!popup)return false;
 const left=Math.min(trigger.right,popup.right),right=Math.max(trigger.left,popup.left);
 return left<=right&&point.x>=left-4&&point.x<=right+4&&point.y>=Math.min(trigger.top,popup.top)-8&&point.y<=Math.max(trigger.bottom,popup.bottom)+8;
}
export function useHoverPopout({open,onClose,triggerRef,popupRef,extraSelector}){
 const pinned=React.useRef(false),timer=React.useRef(null),closeRef=React.useRef(onClose);
 closeRef.current=onClose;
 const cancel=()=>{clearTimeout(timer.current);timer.current=null};
 React.useEffect(()=>{
  if(!open){pinned.current=false;cancel();return}
  const contains=target=>triggerRef.current?.contains(target)||popupRef.current?.contains(target)||(extraSelector&&target.closest?.(extraSelector));
  const move=event=>{
   if(pinned.current)return;
   if(contains(event.target)||inPopoutBridge({x:event.clientX,y:event.clientY},triggerRef.current?.getBoundingClientRect(),popupRef.current?.getBoundingClientRect())){cancel();return}
   if(!timer.current)timer.current=setTimeout(()=>{timer.current=null;closeRef.current()},160);
  };
  const outside=event=>{if(!contains(event.target)){cancel();pinned.current=false;closeRef.current()}};
  document.addEventListener('pointermove',move,true);document.addEventListener('pointerdown',outside,true);
  return()=>{cancel();document.removeEventListener('pointermove',move,true);document.removeEventListener('pointerdown',outside,true)};
 },[open,triggerRef,popupRef,extraSelector]);
 return {hover:callback=>{cancel();if(!open){pinned.current=false;callback()}},pin:callback=>{cancel();pinned.current=true;callback()},isPinned:()=>pinned.current};
}
