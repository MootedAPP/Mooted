// Escape should only reach the chat or search results when nothing is open on top of them. This looks before any
// other Escape handler runs, because the window in front may already be closed by the time the chat asks.
const CHAT='.srv-results,.community-messages,.dm-messages';
let covered=null;
const isCovered=element=>{
 const box=element.getBoundingClientRect(),left=Math.max(box.left,0),right=Math.min(box.right,innerWidth),top=Math.max(box.top,0),bottom=Math.min(box.bottom,innerHeight);
 if(right<=left||bottom<=top)return false;
 const front=document.elementFromPoint((left+right)/2,(top+bottom)/2);
 return Boolean(front&&!element.contains(front)&&!front.contains(element));
};
if(typeof window!=='undefined')window.addEventListener('keydown',event=>{
 if(event.key==='Escape')covered={event,value:[...document.querySelectorAll(CHAT)].some(isCovered)};
},true);
export const windowInFront=event=>covered?.event===(event.nativeEvent||event)&&covered.value;
