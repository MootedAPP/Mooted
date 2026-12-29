import {ComposerScrollbar} from './composer-scrollbar.jsx';
import React from 'react';
const resizeFrames=new WeakMap();
function scheduleResize(element,measure){if(!element||resizeFrames.has(element))return;resizeFrames.set(element,requestAnimationFrame(()=>{resizeFrames.delete(element);if(element.isConnected)measure(element)}))}
// Capture the chat position before changing the editor height. Waiting for a
// ResizeObserver can lose the bottom anchor when the viewport has already shrunk.
function preserveChatBottom(element){
 let parent=element.parentElement,list;
 while(parent&&!list){list=parent.querySelector('.community-messages,.dm-messages,.notes-scroll');parent=parent.parentElement}
 const following=list&&list.scrollHeight-list.scrollTop-list.clientHeight<=16;
 return ()=>{if(following&&list.isConnected)list.scrollTop=list.scrollHeight};
}
export function resizeComposerTextarea(element){scheduleResize(element,measureComposerTextarea)}
function measureComposerTextarea(element){
 if(!element)return;
 const restoreBottom=preserveChatBottom(element);
 const style=getComputedStyle(element),line=parseFloat(style.lineHeight)||24,padding=parseFloat(style.paddingTop)+parseFloat(style.paddingBottom),border=parseFloat(style.borderTopWidth)+parseFloat(style.borderBottomWidth);
 element.style.height='0px';
 const height=Math.min(element.scrollHeight,10*line+padding);
 element.style.height=`${height+(style.boxSizing==='border-box'?border:0)}px`;
 element.style.overflowY=element.scrollHeight>height?'auto':'hidden';
 restoreBottom();
}
export function resizeRichComposer(element){scheduleResize(element,measureRichComposer)}
function measureRichComposer(element){
 if(!element)return;
 const restoreBottom=preserveChatBottom(element);
 const style=getComputedStyle(element),line=parseFloat(style.lineHeight)||24,padding=parseFloat(style.paddingTop)+parseFloat(style.paddingBottom),border=parseFloat(style.borderTopWidth)+parseFloat(style.borderBottomWidth);
 const previousScroll=element.scrollTop;
 element.style.setProperty('min-height',`${line}px`,'important');
 element.style.setProperty('max-height',`${line*10+(style.boxSizing==='border-box'?padding+border:0)}px`,'important');
 element.style.setProperty('height','0px','important');
 const content=Math.max(line,element.scrollHeight-padding),height=Math.min(content,line*10);
 element.style.setProperty('height',`${height+(style.boxSizing==='border-box'?padding+border:0)}px`,'important');
 element.style.setProperty('overflow-y',content>line*10?'auto':'hidden','important');
 element.closest('form')?.style.setProperty('height','auto','important');
 element.scrollTop=previousScroll;
 restoreBottom();
}
export const ComposerTextarea=React.forwardRef(function ComposerTextarea({onInput,...props},forwarded){
 const ref=React.useRef(null);
 React.useLayoutEffect(()=>{resizeComposerTextarea(ref.current)},[props.value]);
 React.useEffect(()=>{const observer=new ResizeObserver(()=>{const node=ref.current;if(node&&node.clientWidth!==width){width=node.clientWidth;resizeComposerTextarea(node)}});let width=ref.current?.clientWidth;observer.observe(ref.current);return()=>observer.disconnect()},[]);
 return <><textarea {...props} ref={node=>{ref.current=node;if(typeof forwarded==='function')forwarded(node);else if(forwarded)forwarded.current=node}} onInput={event=>{resizeComposerTextarea(event.currentTarget);onInput?.(event)}}/><ComposerScrollbar editorRef={ref} value={props.value}/></>;
});
export function composerFormatShortcut(event){
 if(!(event.ctrlKey||event.metaKey)||event.altKey)return false;
 const delimiter={b:'**',i:'*',u:'__'}[event.key.toLowerCase()];if(!delimiter)return false;
 event.preventDefault();const selection=window.getSelection(),text=selection?.toString()||'';
 if(!selection?.rangeCount||!event.currentTarget.contains(selection.anchorNode))return true;
 document.execCommand('insertText',false,delimiter+text+delimiter);
 return true;
}

export function ComposerGifIcon(){
 return <svg className="composer-gif-icon" viewBox="0 0 24 24" aria-hidden="true">
  <path fill="currentColor" stroke="none" fillRule="evenodd" d="M4 3.5h16A2.5 2.5 0 0 1 22.5 6v12a2.5 2.5 0 0 1-2.5 2.5H4A2.5 2.5 0 0 1 1.5 18V6A2.5 2.5 0 0 1 4 3.5Zm6.2 4.2H7.6A1.6 1.6 0 0 0 6 9.3v5.4a1.6 1.6 0 0 0 1.6 1.6h1a1.6 1.6 0 0 0 1.6-1.6v-3.2H8v1.5h.6v1.7h-1V9.3h2.6V7.7Zm1.4 0v8.6h1.6V7.7h-1.6Zm3.2 0v8.6h1.6v-3.5h2.1v-1.5h-2.1V9.2H19V7.7h-4.2Z"/>
 </svg>;
}

export function ComposerEmojiIcon(){
 return <svg className="composer-emoji-icon" viewBox="0 0 24 24" aria-hidden="true">
  <path fill="currentColor" stroke="none" fillRule="evenodd" d="M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20ZM8 9a1.2 1.2 0 1 0 0 2.4A1.2 1.2 0 0 0 8 9Zm8 0a1.2 1.2 0 1 0 0 2.4A1.2 1.2 0 0 0 16 9Zm-7.3 5a.8.8 0 0 0-1.3.9 5.5 5.5 0 0 0 9.2 0 .8.8 0 0 0-1.3-.9 3.9 3.9 0 0 1-6.6 0Z"/>
 </svg>;
}

export function ComposerImageIcon(){
 return <svg className="composer-image-icon" viewBox="0 0 24 24" aria-hidden="true">
  <path fill="currentColor" stroke="none" fillRule="evenodd" d="M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm0 1.5a.5.5 0 0 0-.5.5v12l5.4-5.4 2.2 2.2 3.8-4 3.6 3.7V5a.5.5 0 0 0-.5-.5H5ZM8 7a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z"/>
 </svg>;
}
