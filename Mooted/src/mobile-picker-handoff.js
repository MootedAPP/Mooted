// Phones: the emoji, GIF and sticker dock takes the keyboard's place.
// Put the keyboard away first so the dock does not show above it or fight its closing animation.
const phoneQuery='(max-width:767px), (max-width:1023px) and (pointer:coarse)';
const isPhone=()=>typeof window!=='undefined'&&window.matchMedia?.(phoneQuery).matches;
const composerOf=active=>active instanceof Element?active.closest('.community-composer,.dm-composer,.notes-composer'):null;
const editableOf=active=>active instanceof Element&&active.matches('input,textarea,[contenteditable=true]')&&composerOf(active)?active:null;

export function blurComposerKeyboard(){
 if(!isPhone())return;
 const active=document.activeElement;
 if(editableOf(active))active.blur();
}

export function closeKeyboardBeforePicker(open){
 if(!isPhone()){open();return}
 blurComposerKeyboard();
 const full=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--mobile-full-height'))||window.innerHeight||0;
 const shrunk=()=>{const height=window.visualViewport?.height||window.innerHeight||full;return full>0&&full-height>120};
 const keyboardOpen=()=>document.body.classList.contains('mobile-keyboard-open')||shrunk();
 if(!keyboardOpen()){open();return}
 let done=false;
 const finish=()=>{if(done)return;done=true;open()};
 const start=performance.now();
 const wait=()=>{
  if(done)return;
  // The person asked for the keyboard again before it closed: do not open the picker over it.
  if(editableOf(document.activeElement)){done=true;return}
  if(!keyboardOpen()||performance.now()-start>700){finish();return}
  window.requestAnimationFrame(wait);
 };
 window.requestAnimationFrame(wait);
}
