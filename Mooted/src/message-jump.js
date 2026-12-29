// Carries "show this message" from the search results to whichever chat opens next.
let pending=null;
export const setPendingJump=target=>{pending={...target,at:Date.now()}};
export function takePendingJump(kind,placeId){
 if(!pending||pending.kind!==kind||String(pending.placeId)!==String(placeId)||Date.now()-pending.at>15_000)return null;
 const target=pending;pending=null;return target;
}
export function flashMessage(elementId){
 let tries=0;
 const show=()=>{
  const element=document.getElementById(elementId);
  if(!element){if(++tries<40)setTimeout(show,60);return}
  element.scrollIntoView({block:'center',behavior:'auto'});
  element.classList.remove('inbox-jump-highlight');void element.offsetWidth;element.classList.add('inbox-jump-highlight');
  setTimeout(()=>element.classList.remove('inbox-jump-highlight'),1800);
 };
 requestAnimationFrame(()=>requestAnimationFrame(show));
}
