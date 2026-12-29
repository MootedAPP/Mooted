import React from 'react';
import {createPortal} from 'react-dom';
export function ComposerScrollbar({editorRef,value}){
 const [metrics,setMetrics]=React.useState(null),track=React.useRef(null),drag=React.useRef(null);
 React.useLayoutEffect(()=>{
  const editor=editorRef.current,form=editor?.closest('form');if(!editor||!form)return;
  form.classList.add('has-composer-scrollbar');
  let frame;
  const measure=()=>{frame=null;const range=editor.scrollHeight-editor.clientHeight;setMetrics(current=>{const next={form,range,ratio:Math.min(1,editor.clientHeight/Math.max(1,editor.scrollHeight)),progress:range>0?editor.scrollTop/range:0};return current&&Object.keys(next).every(key=>next[key]===current[key])?current:next})};
  const update=()=>{if(frame==null)frame=requestAnimationFrame(measure)};
  update();editor.addEventListener('scroll',update);editor.addEventListener('input',update);
  const resize=new ResizeObserver(update);resize.observe(editor);
  const mutation=new MutationObserver(update);mutation.observe(editor,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['style']});
  return()=>{editor.removeEventListener('scroll',update);editor.removeEventListener('input',update);resize.disconnect();mutation.disconnect();cancelAnimationFrame(frame);form.classList.remove('has-composer-scrollbar')};
 },[editorRef]);
 if(!metrics||metrics.range<=1)return null;
 const height=Math.max(12,metrics.ratio*100),top=metrics.progress*(100-height);
 const scrollTo=event=>{const box=track.current.getBoundingClientRect(),thumbHeight=box.height*height/100,travel=box.height-thumbHeight;editorRef.current.scrollTop=Math.max(0,Math.min(1,(event.clientY-box.top-thumbHeight/2)/travel))*metrics.range};
 return createPortal(<div ref={track} className="composer-custom-scrollbar" role="scrollbar" aria-label="Scroll message draft" aria-orientation="vertical" aria-valuemin={0} aria-valuemax={Math.round(metrics.range)} aria-valuenow={Math.round(metrics.progress*metrics.range)} tabIndex={0} onPointerDown={event=>{event.preventDefault();event.stopPropagation();if(event.target===event.currentTarget)scrollTo(event);drag.current={y:event.clientY,scroll:editorRef.current.scrollTop};event.currentTarget.setPointerCapture(event.pointerId)}} onPointerMove={event=>{if(!drag.current)return;event.preventDefault();const box=event.currentTarget.getBoundingClientRect();editorRef.current.scrollTop=drag.current.scroll+(event.clientY-drag.current.y)*metrics.range/(box.height*(1-height/100))}} onPointerUp={()=>{drag.current=null}} onPointerCancel={()=>{drag.current=null}} onKeyDown={event=>{const editor=editorRef.current;if(['ArrowDown','ArrowUp','PageDown','PageUp','Home','End'].includes(event.key)){event.preventDefault();editor.scrollTop=event.key==='Home'?0:event.key==='End'?metrics.range:editor.scrollTop+(event.key.includes('Down')?1:-1)*(event.key.startsWith('Page')?editor.clientHeight:24)}}}><span style={{height:`${height}%`,top:`${top}%`}}/></div>,metrics.form);
}
