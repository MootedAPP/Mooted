// Phones: the browser's own Back button and edge swipe. The list (Home with the server and channel lists) is the bottom
// step, and whatever is open over it (a chat, Friends, Notifications, You) is one step above. Going back inside Mooted
// removes that step again instead of adding another, so Back on the list never reopens an old chat.
export const ownBack={pending:false}; // a Back that Mooted asked for itself; popups must not swallow it
export const historyIgnore={count:0}; // programmatic history steps (Settings cleanup) must not close the popup underneath
export function ignoreHistoryPop(){historyIgnore.count++}
const isList=screen=>screen.page==='home'&&screen.drawer;

export function createMobileHistory(win,{screen,restore}){
 let started=false,owed=false,timer=0;
 const state=()=>win.history.state||{},save=(above,push)=>win.history[push?'pushState':'replaceState']({...state(),mootedMobile:{...screen(),above}},'',win.location.href);
 // Make the browser's history match what is on screen.
 const sync=()=>{
  if(ownBack.pending)return; // finished when that Back arrives
  if(!started){started=true;save(false);return}
  if(state().mootedMobileSettings){owed=true;return} // settings owns the current step; catch up once it is closed
  const above=Boolean(state().mootedMobile?.above);
  if(!isList(screen()))save(true,!above);
  else if(above){ownBack.pending=true;clearTimeout(timer);timer=setTimeout(()=>{ownBack.pending=false},1000);win.history.back()}
  else save(false);
 };
 const back=event=>{
  if(historyIgnore.count>0){historyIgnore.count--;return}
  if(ownBack.pending){ownBack.pending=false;clearTimeout(timer);sync();return}
  if(event.state?.mootedMobileSettings)return;
  if(owed){owed=false;sync();return}
  const target=event.state?.mootedMobile,page=['home','friends','you','notifications'].includes(target?.page)?target.page:'home';
  restore({page,drawer:target?.drawer??true},Boolean(event.hasUAVisualTransition));
 };
 win.addEventListener('popstate',back);
 return {sync,stop(){win.removeEventListener('popstate',back);clearTimeout(timer);ownBack.pending=false}};
}

// iPhones slide the page themselves when a swipe starts at the edge; Mooted's own swipe must leave those alone.
export const browserSwipe=(win,x)=>'standalone' in win.navigator&&(x<30||x>win.innerWidth-30);
