// Phones: hold a server or folder in the server list. Lifting the finger opens its menu; sliding first moves it instead.
const HOLD_MS=380,SLOP=8,EDGE=70;
const itemAt=target=>{
 const folder=target.closest?.('.rail-folder-button');if(folder)return {node:folder,from:{type:'folder',id:folder.closest('[data-rail-folder]').dataset.railFolder}};
 const server=target.closest?.('[data-rail-server]');return server?{node:server,from:{type:'server',id:server.dataset.railServer}}:null;
};
const scrollerOf=node=>{for(let one=node.parentElement;one;one=one.parentElement)if(one.scrollHeight>one.clientHeight+1&&/auto|scroll/.test(getComputedStyle(one).overflowY))return one;return null};

export function installRailTouch(rail,{move,drop,stop}){
 let hold=null,timer=0,frame=0;
 const clear=()=>{
  clearTimeout(timer);cancelAnimationFrame(frame);frame=0;if(!hold)return;
  hold.node.classList.remove('rail-held','rail-moving');hold.copy?.remove();hold=null;
 };
 const place=()=>{hold.copy.style.left=hold.x-hold.width/2+'px';hold.copy.style.top=hold.y-hold.height/2+'px';move(hold.from,hold.y)};
 // Near the top or bottom of the list it scrolls along, so far away servers can be reached.
 const scroll=()=>{
  if(!hold?.copy)return;const box=hold.scroller?.getBoundingClientRect();
  if(box){const step=hold.y<box.top+EDGE?-1:hold.y>box.bottom-EDGE?1:0;if(step){const before=hold.scroller.scrollTop;hold.scroller.scrollTop+=step*7;if(hold.scroller.scrollTop!==before)move(hold.from,hold.y)}}
  frame=requestAnimationFrame(scroll);
 };
 const lift=()=>{
  const box=hold.node.getBoundingClientRect(),copy=hold.node.cloneNode(true);
  copy.className+=' rail-touch-copy';copy.classList.remove('rail-held');for(const name of ['data-rail-server','aria-label','id'])copy.removeAttribute(name);
  copy.setAttribute('aria-hidden','true');copy.inert=true;copy.style.width=box.width+'px';copy.style.height=box.height+'px';
  // Kept inside the list so its styles still apply.
  rail.append(copy);Object.assign(hold,{copy,width:box.width,height:box.height,scroller:scrollerOf(hold.node)});
  hold.node.classList.remove('rail-held');hold.node.classList.add('rail-moving');place();frame=requestAnimationFrame(scroll);
 };
 const start=event=>{
  if(hold){const moving=hold.copy;clear();if(moving)stop();return}
  if(event.touches.length!==1)return;const item=itemAt(event.target);if(!item)return;
  const {clientX:x,clientY:y}=event.touches[0];hold={...item,x,y,startX:x,startY:y,armed:false};
  timer=setTimeout(()=>{if(!hold)return;hold.armed=true;hold.node.classList.add('rail-held');try{navigator.vibrate?.(12)}catch{}},HOLD_MS);
 };
 const moved=event=>{
  if(!hold)return;const {clientX:x,clientY:y}=event.touches[0],far=Math.hypot(x-hold.startX,y-hold.startY)>SLOP;
  if(!hold.armed){if(far)clear();return}
  if(event.cancelable)event.preventDefault();hold.x=x;hold.y=y;
  if(hold.copy)place();else if(far)lift();
 };
 const end=event=>{
  if(!hold)return;if(!hold.armed){clear();return}
  // The lift must not also press the button.
  if(event.cancelable)event.preventDefault();
  const {node,from,x,y,copy}=hold;clear();
  if(copy)drop(from,y);else node.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:x,clientY:y}));
 };
 const cancel=()=>{if(!hold)return;const moving=hold.copy;clear();if(moving)stop()};
 // Android's own long-press event; the hold above covers it.
 const native=event=>{if(event.isTrusted&&hold){event.preventDefault();event.stopPropagation()}};
 rail.addEventListener('touchstart',start,{passive:true});rail.addEventListener('touchmove',moved,{passive:false});rail.addEventListener('touchend',end,{passive:false});rail.addEventListener('touchcancel',cancel);rail.addEventListener('contextmenu',native,true);
 return()=>{cancel();rail.removeEventListener('touchstart',start);rail.removeEventListener('touchmove',moved);rail.removeEventListener('touchend',end);rail.removeEventListener('touchcancel',cancel);rail.removeEventListener('contextmenu',native,true)};
}
