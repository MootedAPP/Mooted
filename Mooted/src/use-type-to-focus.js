import React from 'react';
export function useTypeToFocus(ref){
 React.useEffect(()=>{const type=event=>{if(event.defaultPrevented||event.isComposing||event.ctrlKey||event.metaKey||event.altKey||event.key.length!==1)return;const editor=ref.current;if(!editor||!editor.getClientRects().length||editor.getAttribute('contenteditable')==='false')return;if(event.target?.closest?.('input,textarea,select,[contenteditable="true"],[role="dialog"],[role="menu"]')||(event.key===' '&&event.target?.closest?.('button,a,[role="button"]'))||document.querySelector('[aria-modal="true"]')||!window.getSelection()?.isCollapsed)return;editor.focus({preventScroll:true})};window.addEventListener('keydown',type);return()=>window.removeEventListener('keydown',type)},[ref]);
}
