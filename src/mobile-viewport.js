export function mobileViewportGeometry({height,innerHeight,layoutHeight,offsetTop=0,baseline=0,focused=false,wasKeyboardOpen=false,scale=1}){
 if(Math.abs(scale-1)>.01)return null;
 const visible=Math.max(1,height||innerHeight),full=Math.max(baseline,innerHeight,layoutHeight,visible);
 const keyboard=(focused||wasKeyboardOpen)&&full-visible>Math.max(120,full*.18);
 return {height:visible,top:Math.max(0,Math.min(offsetTop,full-visible)),keyboard,baseline:full};
}

export function installMobileViewport(win,doc){
 const viewport=win.visualViewport,root=doc.documentElement;
 const standalone=!!win.navigator?.standalone||!!win.matchMedia?.('(display-mode: standalone)').matches;let frame=0,baseline=0,width=win.innerWidth,keyboard=false;
 const update=()=>{
  frame=0;
  if(Math.abs(win.innerWidth-width)>80){baseline=0;keyboard=false;width=win.innerWidth}
  const focused=!!doc.activeElement?.matches('textarea,input:not([type=checkbox]):not([type=radio]),[contenteditable=true]');
  const geometry=mobileViewportGeometry({height:viewport?.height,innerHeight:win.innerHeight,layoutHeight:root.clientHeight,offsetTop:viewport?.offsetTop,scale:viewport?.scale,baseline,focused,wasKeyboardOpen:keyboard&&(!standalone||focused)});
  if(!geometry)return;
  baseline=geometry.baseline;keyboard=geometry.keyboard;
  const forumComposing=!!doc.activeElement?.closest?.('.forum-post-composer');
  const liftChat=standalone&&keyboard&&!forumComposing;
  // Home-screen WebKit can retain Safari's shorter visualViewport after launch.
  // CSS dynamic viewport units describe the standalone window correctly.
  // In the installed app, keep the full chat height and lift the entire shell
  // by the keyboard occlusion. Its bottom stays at the visible viewport edge;
  // the header naturally moves out of view instead of squeezing the messages.
  // The forum form starts at the top, so fit it inside the visible viewport.
  root.style.setProperty('--mobile-height',liftChat?geometry.baseline+'px':standalone&&!keyboard?'100dvh':geometry.height+'px');
  root.style.setProperty('--mobile-top',keyboard?(geometry.top-(liftChat?geometry.baseline-geometry.height:0))+'px':'0px');
  doc.body.classList.toggle('mobile-keyboard-open',keyboard);
  // Safari can retain document scrolling after focusing an input, even though
  // the app itself is fixed. Only the chat's inner scroller should move.
  if(!standalone&&!focused&&!keyboard&&(win.scrollY||win.scrollX))win.scrollTo(0,0);
 };
 const schedule=()=>{if(!frame)frame=win.requestAnimationFrame(update)};
 // Resize/scroll events already describe each frame of the native keyboard
 // animation. Delayed retries made the header jump again after it settled.
 const recover=()=>{if(frame){win.cancelAnimationFrame(frame);frame=0}update()};
 viewport?.addEventListener('resize',schedule);viewport?.addEventListener('scroll',schedule);
 win.addEventListener('resize',schedule);win.addEventListener('orientationchange',recover);win.addEventListener('scroll',schedule);win.addEventListener('pageshow',recover);
 doc.addEventListener('visibilitychange',recover);
 doc.addEventListener('focusin',recover);doc.addEventListener('focusout',recover);
 update();
 return()=>{win.cancelAnimationFrame(frame);viewport?.removeEventListener('resize',schedule);viewport?.removeEventListener('scroll',schedule);win.removeEventListener('resize',schedule);win.removeEventListener('orientationchange',recover);win.removeEventListener('scroll',schedule);win.removeEventListener('pageshow',recover);doc.removeEventListener('visibilitychange',recover);doc.removeEventListener('focusin',recover);doc.removeEventListener('focusout',recover);root.style.removeProperty('--mobile-height');root.style.removeProperty('--mobile-top');doc.body.classList.remove('mobile-keyboard-open')};
}
