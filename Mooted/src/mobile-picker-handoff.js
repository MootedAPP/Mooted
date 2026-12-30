// Phones: the emoji, GIF and sticker dock takes the keyboard's place.
// Put the keyboard away first so the dock does not show above it or fight its closing animation.
const phoneQuery='(max-width:767px), (max-width:1023px) and (pointer:coarse)';
const isPhone=()=>typeof window!=='undefined'&&window.matchMedia?.(phoneQuery).matches;
const root=()=>document.documentElement;
const composerOf=active=>active instanceof Element?active.closest('.community-composer,.dm-composer,.notes-composer'):null;
const editableOf=active=>active instanceof Element&&active.matches('input,textarea,[contenteditable=true]')&&composerOf(active)?active:null;
let handoffOwner=0;
const fullHeight=()=>parseFloat(getComputedStyle(root()).getPropertyValue('--mobile-full-height'))||window.innerHeight||0;
const floorHeight=full=>Math.round(Math.min(430,Math.max(220,full*.45)));

export const composerEditing=active=>Boolean(editableOf(active));

export function blurComposerKeyboard(){
 if(!isPhone())return;
 const active=document.activeElement;
 if(editableOf(active))active.blur();
}

// Reserve the dock's height before the dock mounts, so the chat bar does not drop and bounce.
function setHandoffFloor(height){
 const token=++handoffOwner;
 document.body.classList.add('mobile-picker-handoff');
 root().style.setProperty('--mobile-picker-height',Math.round(height)+'px');
 return token;
}

export function clearPickerHandoff(token){
 if(token!=null&&token!==handoffOwner)return;
 handoffOwner++;
 document.body.classList.remove('mobile-picker-handoff');
 root().style.removeProperty('--mobile-picker-height');
}

// The dock is mounted now, so it owns the layout class and height variable.
export function mountPickerHandoff(){
 handoffOwner++;
 document.body.classList.remove('mobile-picker-handoff');
}

export function closeKeyboardBeforePicker(open){
 if(!isPhone()){open();return}
 blurComposerKeyboard();
 const full=fullHeight();
 const shrunk=()=>{const height=window.visualViewport?.height||window.innerHeight||full;return full>0&&full-height>120};
 const keyboardOpen=()=>document.body.classList.contains('mobile-keyboard-open')||shrunk();
 if(!keyboardOpen()){open();return}
 const owner=setHandoffFloor(floorHeight(full));
 let done=false;
 const finish=()=>{if(done)return;done=true;open()};
 const cancel=()=>{if(done)return;done=true;clearPickerHandoff(owner)};
 const start=performance.now();
 const wait=()=>{
  if(done)return;
  // The person asked for the keyboard again before it closed: do not open the picker over it.
  if(editableOf(document.activeElement)){cancel();return}
  if(!keyboardOpen()||performance.now()-start>700){finish();return}
  window.requestAnimationFrame(wait);
 };
 window.requestAnimationFrame(wait);
}

// The dock closed. Keep the chat at the dock's top edge for one frame: picking an emoji focuses the composer
// on the next frame, and then the same keyboard handoff takes over.
export function handOffClosedDock(fallback=0){
 if(!isPhone())return;
 document.body.classList.remove('mobile-picker-open');
 const token=setHandoffFloor(fallback);
 window.requestAnimationFrame(()=>{
  if(token!==handoffOwner)return;
  if(editableOf(document.activeElement))holdDockForKeyboard(fallback);
  else clearPickerHandoff(token);
 });
}

// The dock closed because the composer was tapped. Keep the chat at the dock's top edge while the keyboard
// opens, then let it follow the keyboard. This stops the chat bar from dropping to the bottom and bouncing up.
export function holdDockForKeyboard(fallback=0){
 if(!isPhone())return;
 const full=fullHeight();
 const existing=parseFloat(root().style.getPropertyValue('--mobile-picker-height'));
 if(!Number.isFinite(existing)||existing<=0)root().style.setProperty('--mobile-picker-height',Math.round(fallback)+'px');
 document.body.classList.remove('mobile-picker-open');
 document.body.classList.add('mobile-picker-handoff');
 const owner=++handoffOwner;
 const viewport=window.visualViewport;
 const start=performance.now();
 let lastResize=start,done=false;
 const onResize=()=>{lastResize=performance.now()};
 viewport?.addEventListener('resize',onResize);
 const release=()=>{
  if(done)return;done=true;
  viewport?.removeEventListener('resize',onResize);
  if(owner!==handoffOwner)return;
  handoffOwner++;
  document.body.classList.remove('mobile-picker-handoff');
  root().style.removeProperty('--mobile-picker-height');
 };
 const wait=()=>{
  if(done)return;
  if(!editableOf(document.activeElement)){release();return}
  const now=performance.now();
  const total=fullHeight()||full||window.innerHeight||0;
  const visible=viewport?.height||window.innerHeight||total;
  const keyboard=document.body.classList.contains('mobile-keyboard-open')||total-visible>120;
  const dockTop=total-(parseFloat(root().style.getPropertyValue('--mobile-picker-height'))||0);
  // A keyboard taller than the dock already moves the chat. Otherwise wait for the keyboard to settle.
  if(keyboard&&(visible<dockTop-1||now-lastResize>90)){release();return}
  if(now-start>800){release();return}
  window.requestAnimationFrame(wait);
 };
 window.requestAnimationFrame(wait);
}
