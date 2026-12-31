// A usual iPhone status bar, for when the real one cannot be measured.
const STATUS_BAR=59;
// The longest a message box stays hidden when no keyboard opens, such as with a Bluetooth one.
const HOLD_LIMIT=1200;
// How long the iPhone takes to finish sliding the page after the keyboard opens, and when to look again.
const SETTLE=450,RECHECK=[120,300,SETTLE+20,900,1600];

// The boxes that already sit in the space above the keyboard, so the iPhone never has to move the page for them.
const FITTED=':is(.dm-composer,.community-composer) [contenteditable=true],.mobile-picker-dock input,.community-form input';

function statusBarHeight(doc){
 try{
  const probe=doc.createElement('div');probe.style.cssText='position:fixed;top:0;visibility:hidden;pointer-events:none;height:env(safe-area-inset-top,0px)';
  doc.body.appendChild(probe);const height=probe.offsetHeight;probe.remove();return Number.isFinite(height)?height:STATUS_BAR;
 }catch{return STATUS_BAR}
}

export function mobileViewportGeometry({height,innerHeight,layoutHeight=0,offsetTop=0,baseline=0,focused=false,wasKeyboardOpen=false,scale=1}){
 if(Math.abs(scale-1)>.01)return null;
 const visible=Math.max(1,height||innerHeight),full=Math.max(baseline,innerHeight||0,layoutHeight||0,visible);
 const keyboard=(focused||wasKeyboardOpen)&&full-visible>Math.max(120,full*.18);
 return {height:visible,top:Math.max(0,Math.min(offsetTop,full-visible)),keyboard,baseline:full};
}

export function installMobileViewport(win,doc){
 const viewport=win.visualViewport,root=doc.documentElement;
 // iPhones zoom the page into any text box with small text, which also hides the keyboard from the sums below. This stops
 // that zoom, and an iPhone still lets people pinch to zoom. Other phones would lose pinch zoom, so leave them alone.
 const meta='standalone' in (win.navigator||{})?doc.querySelector?.('meta[name=viewport]'):null,metaBefore=meta?.content;
 if(meta&&!/maximum-scale/.test(metaBefore))meta.content=metaBefore+', maximum-scale=1';
 const standalone=!!win.navigator?.standalone||!!win.matchMedia?.('(display-mode: standalone)').matches;const statusBar=standalone?statusBarHeight(doc):0;let opened=0,rechecks=[],frame=0,baseline=0,width=win.innerWidth,keyboard=false,shownKeyboard=null,shownHeight='',shownTop='',shownFull='';
 const write=(name,value,last)=>{if(value===last)return last;root.style.setProperty(name,value);return value};
 const now=()=>win.performance?.now?.()??Date.now();
 const stopRechecks=()=>{for(const timer of rechecks)win.clearTimeout(timer);rechecks=[]};
 // No event says when the iPhone has finished moving the page, so look a few more times.
 const recheck=()=>{stopRechecks();rechecks=RECHECK.map(delay=>win.setTimeout(()=>schedule(),delay))};
 const update=()=>{
  frame=0;
  if(Math.abs(win.innerWidth-width)>80){baseline=0;keyboard=false;width=win.innerWidth}
  const focused=!!doc.activeElement?.matches('textarea,input:not([type=checkbox]):not([type=radio]),[contenteditable=true]');
  // Read no layout property here: focus and keyboard resize events must not force a full reflow of the chat.
  const wasOpen=keyboard;
  const geometry=mobileViewportGeometry({height:viewport?.height,innerHeight:win.innerHeight,offsetTop:viewport?.offsetTop,scale:viewport?.scale,baseline,focused,wasKeyboardOpen:keyboard});
  if(!geometry)return;
  baseline=geometry.baseline;keyboard=geometry.keyboard;
  // Android's Back button hides the keyboard but leaves the text box selected, with its focus border and no caret.
  // Deselect it once the keyboard is gone, unless the app moved focus on purpose.
  if(wasOpen&&!keyboard&&focused&&doc.activeElement?.blur)doc.activeElement.blur();
  // Keep the whole shell (chat header, messages, composer) inside the part of the screen the keyboard leaves visible.
  // Home-screen WebKit can retain Safari's shorter visualViewport after launch, so CSS dynamic viewport units describe
  // the standalone window correctly while no keyboard is open. While typing, the shell fits the visible area and its
  // top edge follows the visual viewport, so the channel or DM header never scrolls away behind the status bar.
  shownHeight=write('--mobile-height',standalone&&!keyboard?'100dvh':geometry.height+'px',shownHeight);
  let top=geometry.top;
  if(standalone&&keyboard){
   // For other text boxes the installed iPhone app slides the page up, reports that slide before it has happened and
   // counts the status bar in it. Follow it only once it has settled. Never scroll the page back here: the iPhone
   // slides it again each time, which shows as a jump and lag.
   if(!wasOpen){opened=now();recheck();if(held){win.clearTimeout(holdTimer);holdTimer=win.setTimeout(release,60)}}
   const left=Math.min(viewport?.offsetTop||0,geometry.baseline-geometry.height)-statusBar;
   // A few pixels left over is only the status bar measured differently, not a slide.
   top=now()-opened<SETTLE||left<24?0:left;
  }else if(wasOpen)stopRechecks();
  shownTop=write('--mobile-top',keyboard?top+'px':'0px',shownTop);
  shownFull=write('--mobile-full-height',geometry.baseline+'px',shownFull);
  if(shownKeyboard!==keyboard){shownKeyboard=keyboard;doc.body.classList.toggle('mobile-keyboard-open',keyboard)}
  // Safari can retain document scrolling after focusing an input, even though the app itself is fixed. Only the chat's
  // inner scroller should move.
  if(!standalone&&!focused&&!keyboard&&(win.scrollY||win.scrollX))win.scrollTo(0,0);
 };
 const schedule=()=>{if(!frame)frame=win.requestAnimationFrame(update)};
 // A keyboard resize is already at the end of the frame: update at once so the chat bar keeps up with it.
 const direct=()=>{if(frame){win.cancelAnimationFrame(frame);frame=0}update()};
 const recover=direct;
 viewport?.addEventListener('resize',direct);viewport?.addEventListener('scroll',direct);
 win.addEventListener('resize',direct);win.addEventListener('orientationchange',recover);win.addEventListener('scroll',schedule);win.addEventListener('pageshow',recover);
 doc.addEventListener('visibilitychange',recover);
 // The iPhone slides the whole page up when a focused text box would be under the keyboard, but leaves it alone for a
 // box it cannot see. Hide the message box until the keyboard is open: a tap opens it at once, a reply can take most of
 // a second. The shell then shrinks to fit the keyboard.
 let held=null,holdTimer=0;
 const release=()=>{win.clearTimeout(holdTimer);holdTimer=0;if(held){held.style.opacity='';held=null}};
 const focusIn=event=>{
  const box=event?.target;
  if(standalone&&!keyboard&&box?.matches?.(FITTED)){release();held=box;box.style.opacity='0';holdTimer=win.setTimeout(release,HOLD_LIMIT)}
  schedule();
 };
 const focusOut=event=>{if(held&&event?.target===held)release();schedule()};
 // Focus can start or end the keyboard; let the frame loop batch the class change instead of blocking the focus event.
 doc.addEventListener('focusin',focusIn);doc.addEventListener('focusout',focusOut);
 update();
 return()=>{if(meta)meta.content=metaBefore;stopRechecks();release();win.cancelAnimationFrame(frame);viewport?.removeEventListener('resize',direct);viewport?.removeEventListener('scroll',direct);win.removeEventListener('resize',direct);win.removeEventListener('orientationchange',recover);win.removeEventListener('scroll',schedule);win.removeEventListener('pageshow',recover);doc.removeEventListener('visibilitychange',recover);doc.removeEventListener('focusin',focusIn);doc.removeEventListener('focusout',focusOut);root.style.removeProperty('--mobile-height');root.style.removeProperty('--mobile-top');root.style.removeProperty('--mobile-full-height');doc.body.classList.remove('mobile-keyboard-open')};
}
