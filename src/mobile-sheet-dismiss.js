import {prefersReducedMotion} from './motion-preference.js';
let closing=false;
export async function dismissMobileSheets(onClose){
 if(closing)return;
 closing=true;
 const finish=()=>{window.dispatchEvent(new Event('mooted-dismiss-mobile-overlays'));window.dispatchEvent(new Event('mooted-close-mini-profiles'));onClose?.();closing=false};
 if(prefersReducedMotion()){finish();return}
 const panels=[...document.querySelectorAll('.mobile-profile-sheet,.moderator-actions-page,.mobile-community-sheet,.mobile-channel-action-sheet,.mobile-message-action-sheet,.mooted-app>.community-members:not(.dm-search-results)')].filter(panel=>panel.getBoundingClientRect().height&&getComputedStyle(panel).display!=='none');
 // Already animated here: mobile-sheet-motion.js must not slide these out again.
 for(const panel of panels){panel.setAttribute('data-m3-dismissed','');panel.closest('[data-m3-open]')?.setAttribute('data-m3-dismissed','')}
 const animations=panels.map(panel=>{const style=getComputedStyle(panel);return panel.animate([{translate:style.translate==='none'?'0 0':style.translate},{translate:`0 ${innerHeight}px`}],{duration:220,easing:'cubic-bezier(.32,0,.67,0)',fill:'forwards'})});
 for(const shade of document.querySelectorAll('.mobile-profile-backdrop,.moderator-actions-shade,.mobile-community-sheet-shade,.mobile-channel-action-backdrop,.mobile-member-sheet-backdrop'))shade.animate([{backgroundColor:getComputedStyle(shade).backgroundColor},{backgroundColor:'transparent'}],{duration:220,fill:'forwards'});
 await Promise.allSettled(animations.map(animation=>animation.finished));
 // Leave the final frames applied until React unmounts the panels.
 finish();
}

// Closes only one sheet (the popup on top), leaving any sheet underneath it open.
const closingPanels=new WeakSet();
export async function dismissMobileSheet(panel,onClose){
 if(!(panel instanceof Element)||!panel.isConnected||prefersReducedMotion()||!panel.getBoundingClientRect().height){onClose?.();return}
 if(closingPanels.has(panel))return;
 closingPanels.add(panel);
 const shade=panel.parentElement;
 // Already animated here: mobile-sheet-motion.js must not slide it out again.
 panel.setAttribute('data-m3-dismissed','');
 panel.closest('[data-m3-open]')?.setAttribute('data-m3-dismissed','');
 const style=getComputedStyle(panel);
 const animation=panel.animate([{translate:style.translate==='none'?'0 0':style.translate},{translate:`0 ${innerHeight}px`}],{duration:220,easing:'cubic-bezier(.32,0,.67,0)',fill:'forwards'});
 if(shade&&shade!==document.body)shade.animate([{backgroundColor:getComputedStyle(shade).backgroundColor},{backgroundColor:'transparent'}],{duration:220,fill:'forwards'});
 await Promise.race([animation.finished.catch(()=>{}),new Promise(resolve=>setTimeout(resolve,400))]);
 closingPanels.delete(panel);
 onClose?.();
}

export function openProfileEditorFromSheet(onClose){
 const open=()=>{onClose?.();window.dispatchEvent(new Event('mooted-open-profile-editor'))};
 if(matchMedia('(max-width:767px), (max-width:1023px) and (pointer:coarse)').matches)return dismissMobileSheets(open);
 open();
}
