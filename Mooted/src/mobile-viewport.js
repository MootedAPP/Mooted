// The tallest iPhone status bar, with room to spare.
const STATUS_BAR=70;

export function mobileViewportGeometry({height,innerHeight,layoutHeight=0,offsetTop=0,baseline=0,focused=false,wasKeyboardOpen=false,scale=1}){
 if(Math.abs(scale-1)>.01)return null;
 const visible=Math.max(1,height||innerHeight),full=Math.max(baseline,innerHeight||0,layoutHeight||0,visible);
 const keyboard=(focused||wasKeyboardOpen)&&full-visible>Math.max(120,full*.18);
 return {height:visible,top:Math.max(0,Math.min(offsetTop,full-visible)),keyboard,baseline:full};
}

export function installMobileViewport(win,doc){
 const viewport=win.visualViewport,root=doc.documentElement;
 const standalone=!!win.navigator?.standalone||!!win.matchMedia?.('(display-mode: standalone)').matches;let frame=0,baseline=0,width=win.innerWidth,keyboard=false,shownKeyboard=null,shownHeight='',shownTop='',shownFull='';
 const write=(name,value,last)=>{if(value===last)return last;root.style.setProperty(name,value);return value};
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
  // The installed iPhone app can keep reporting a shift as tall as the status bar after the page has moved back.
  // Following it would push the message box behind the keyboard, and the shell already fits without moving.
  const top=standalone&&geometry.top<=STATUS_BAR?0:geometry.top;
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
 // Focus can start or end the keyboard; let the frame loop batch the class change instead of blocking the focus event.
 doc.addEventListener('focusin',schedule);doc.addEventListener('focusout',schedule);
 update();
 return()=>{win.cancelAnimationFrame(frame);viewport?.removeEventListener('resize',direct);viewport?.removeEventListener('scroll',direct);win.removeEventListener('resize',direct);win.removeEventListener('orientationchange',recover);win.removeEventListener('scroll',schedule);win.removeEventListener('pageshow',recover);doc.removeEventListener('visibilitychange',recover);doc.removeEventListener('focusin',schedule);doc.removeEventListener('focusout',schedule);root.style.removeProperty('--mobile-height');root.style.removeProperty('--mobile-top');root.style.removeProperty('--mobile-full-height');doc.body.classList.remove('mobile-keyboard-open')};
}
