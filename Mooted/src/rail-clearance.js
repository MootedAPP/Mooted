import React from 'react';
// The voice and "playing" panels lie over the foot of the server list. This gives the list the same amount of extra
// space at its end, whatever height the panel has, so its last buttons can always be scrolled into view.
// The space stays put while the panel updates: taking it away, even for one frame, shortens the list and throws
// somebody who had scrolled to the end back up.
let shown=null;
export function useRailClearance(panel){
 const watched=React.useRef(null);
 const stop=React.useCallback(()=>{
  const current=watched.current;if(!current)return;current.watch.disconnect();watched.current=null;
  if(shown===current.node){shown=null;document.documentElement.style.removeProperty('--rail-panel')}
 },[]);
 // Runs after every update because the panel comes and goes, but only acts when it is another element.
 React.useLayoutEffect(()=>{
  const node=panel.current;if(node===(watched.current?.node||null))return;
  stop();if(!node||typeof ResizeObserver==='undefined')return;
  const measure=()=>{if(node.offsetHeight&&shown===node)document.documentElement.style.setProperty('--rail-panel',Math.ceil(node.offsetHeight)+'px')};
  const watch=new ResizeObserver(measure);watched.current={node,watch};shown=node;measure();watch.observe(node);
 });
 React.useLayoutEffect(()=>stop,[stop]);
}
