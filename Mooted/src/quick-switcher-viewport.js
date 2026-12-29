import React from 'react';
export function switcherViewport(viewport,height){return {top:Math.max(0,viewport?.offsetTop||0),height:Math.max(1,viewport?.height||height)}}
export function useQuickSwitcherViewport(){
 const [viewport,setViewport]=React.useState(()=>switcherViewport(window.visualViewport,window.innerHeight));
 React.useLayoutEffect(()=>{
  let frame;const update=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>setViewport(switcherViewport(window.visualViewport,window.innerHeight)))};
  const visible=window.visualViewport;visible?.addEventListener('resize',update);visible?.addEventListener('scroll',update);window.addEventListener('resize',update);update();
  return()=>{cancelAnimationFrame(frame);visible?.removeEventListener('resize',update);visible?.removeEventListener('scroll',update);window.removeEventListener('resize',update)};
 },[]);
 return {'--quick-switcher-top':viewport.top+'px','--quick-switcher-height':viewport.height+'px'};
}
