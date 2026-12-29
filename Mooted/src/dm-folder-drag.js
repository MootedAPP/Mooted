// Moving chats and folders in the direct messages list. With a mouse: press and drag. With a finger: hold, then slide to
// move it, or lift to open its menu. Done by hand, because browsers' own dragging doesn't work with touch.
const HOLD_MS=330,TOUCH_SLOP=8,MOUSE_SLOP=5,EDGE=56;
const itemAt=target=>{
 if(target.closest?.('.dm-close,.dm-folder-more'))return null;
 const folder=target.closest?.('.dm-folder-toggle')?.closest('[data-dm-folder]');if(folder)return folder.dataset.dmFolder?{node:folder,from:{type:'folder',id:folder.dataset.dmFolder}}:null;
 const chat=target.closest?.('[data-dm-chat]');return chat?{node:chat,from:{type:'chat',id:Number(chat.dataset.dmChat)}}:null;
};

// Each folder's part of the list, from its name down to its last chat. The chats outside folders come last, with no id.
const sections=list=>{
 const found=new Map();
 for(const node of list.querySelectorAll(':scope>[data-dm-folder]:not(.dm-drag-copy)')){const id=node.dataset.dmFolder,box=node.getBoundingClientRect(),own=found.get(id);if(own)own.bottom=Math.max(own.bottom,box.bottom);else found.set(id,{id,left:box.left,width:box.width,top:box.top,bottom:box.bottom})}
 return [...found.values()];
};

// Where letting go at this height would put it, or null when nothing would change.
export function dmDropSpot(list,from,y,folders){
 const all=sections(list);if(!all.length)return null;
 if(from.type==='chat'){
  const to=all.reduce((best,one)=>{const gap=y<one.top?one.top-y:y>one.bottom?y-one.bottom:0;return !best||gap<best.gap?{...one,gap}:best},null),own=folders.find(folder=>folder.chats.includes(from.id))?.id||'';
  if(to.id===own)return null;
  // Only the part of the folder that is on screen lights up.
  const view=(list.closest('.community-sidebar-scroll')||list).getBoundingClientRect(),top=Math.max(to.top,view.top),bottom=Math.min(to.bottom,view.bottom);
  return {folder:to.id,box:{left:to.left,width:to.width,top,height:Math.max(0,bottom-top)}};
 }
 const now=folders.findIndex(folder=>folder.id===from.id),others=all.filter(one=>one.id&&one.id!==from.id),index=others.filter(one=>(one.top+one.bottom)/2<y).length;
 if(now<0||index===now||!others.length)return null;
 const next=others[index],last=others[index-1],place=next||last;return {index,line:{left:place.left,width:place.width,top:next?next.top-6:last.bottom+3}};
}

export function installDmDrag(list,{move,drop,stop}){
 let hold=null,timer=0,frame=0;
 const scroller=list.closest('.community-sidebar-scroll')||list;
 const clear=()=>{
  clearTimeout(timer);cancelAnimationFrame(frame);frame=0;document.documentElement.classList.remove('dm-dragging');if(!hold)return;
  hold.node.classList.remove('dm-held','dm-moving');hold.copy?.remove();hold=null;
 };
 const cancel=()=>{if(!hold)return;const moving=hold.copy;clear();if(moving)stop()};
 const place=()=>{hold.copy.style.setProperty('translate',`0 ${hold.y-hold.startY}px`);move(hold.from,hold.y)};
 // Near the top or bottom the list scrolls along, so everything in it can be reached.
 const scroll=()=>{
  if(!hold?.copy)return;const box=scroller.getBoundingClientRect(),step=hold.y<box.top+EDGE?-1:hold.y>box.bottom-EDGE?1:0;
  if(step){const before=scroller.scrollTop;scroller.scrollTop+=step*7;if(scroller.scrollTop!==before)move(hold.from,hold.y)}
  frame=requestAnimationFrame(scroll);
 };
 const lift=()=>{
  const box=hold.node.getBoundingClientRect(),copy=hold.node.cloneNode(true),fix=(name,value)=>copy.style.setProperty(name,value,'important');
  copy.classList.remove('dm-held');copy.classList.add('dm-drag-copy');for(const name of ['data-dm-folder','data-dm-chat','aria-label','id'])copy.removeAttribute(name);copy.setAttribute('aria-hidden','true');copy.inert=true;
  fix('width',box.width+'px');fix('height',box.height+'px');fix('left','0px');fix('top','0px');
  // Kept inside the list so its styles still apply. A moved panel shifts where "fixed" starts, so measure and correct.
  list.append(copy);const at=copy.getBoundingClientRect();fix('left',box.left-at.left+'px');fix('top',box.top-at.top+'px');
  hold.copy=copy;hold.node.classList.remove('dm-held');hold.node.classList.add('dm-moving');document.documentElement.classList.add('dm-dragging');place();frame=requestAnimationFrame(scroll);
 };
 const begin=(event,x,y)=>{const item=itemAt(event.target);if(item)hold={...item,x,y,startX:x,startY:y,armed:false,copy:null};return Boolean(item)};
 const finish=()=>{const {from,y}=hold;clear();drop(from,y)};

 const down=event=>{cancel();if(event.button===0&&!event.ctrlKey&&begin(event,event.clientX,event.clientY))hold.mouse=true};
 const mouseMove=event=>{
  if(!hold?.mouse)return;if(!(event.buttons&1)){cancel();return}
  hold.x=event.clientX;hold.y=event.clientY;
  if(hold.copy){event.preventDefault();place()}else if(Math.hypot(hold.x-hold.startX,hold.y-hold.startY)>MOUSE_SLOP)lift();
 };
 const up=event=>{
  if(!hold?.mouse||event.button!==0)return;if(!hold.copy){clear();return}
  // Letting go must not also open the chat.
  const eat=click=>{click.preventDefault();click.stopPropagation()};window.addEventListener('click',eat,{capture:true,once:true});setTimeout(()=>window.removeEventListener('click',eat,true),0);
  finish();
 };
 const start=event=>{
  if(hold||event.touches.length!==1){cancel();return}
  const {clientX,clientY}=event.touches[0];if(!begin(event,clientX,clientY))return;
  timer=setTimeout(()=>{if(!hold)return;hold.armed=true;hold.node.classList.add('dm-held');try{navigator.vibrate?.(12)}catch{}},HOLD_MS);
 };
 const touchMove=event=>{
  if(!hold||hold.mouse)return;const {clientX,clientY}=event.touches[0],far=Math.hypot(clientX-hold.startX,clientY-hold.startY)>TOUCH_SLOP;
  if(!hold.armed){if(far)clear();return}
  if(event.cancelable)event.preventDefault();hold.x=clientX;hold.y=clientY;if(hold.copy)place();else if(far)lift();
 };
 const touchEnd=event=>{
  if(!hold||hold.mouse)return;if(!hold.armed){clear();return}
  if(event.cancelable)event.preventDefault();if(hold.copy){finish();return}
  const {node,x,y}=hold;clear();node.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:x,clientY:y}));
 };
 const native=event=>{if(event.isTrusted&&hold){if(hold.mouse)cancel();else{event.preventDefault();event.stopPropagation()}}},noDrag=event=>event.preventDefault(),noSelect=event=>{if(hold)event.preventDefault()},key=event=>{if(event.key==='Escape'&&hold?.copy){event.preventDefault();event.stopPropagation();cancel()}};
 const wires=[[list,'mousedown',down],[window,'mousemove',mouseMove],[window,'mouseup',up,true],[list,'touchstart',start,{passive:true}],[list,'touchmove',touchMove,{passive:false}],[list,'touchend',touchEnd,{passive:false}],[list,'touchcancel',cancel],[list,'contextmenu',native,true],[list,'dragstart',noDrag],[document,'selectstart',noSelect],[window,'blur',cancel],[window,'keydown',key,true]];
 for(const [node,...wire] of wires)node.addEventListener(...wire);
 return()=>{cancel();for(const [node,...wire] of wires)node.removeEventListener(...wire)};
}
