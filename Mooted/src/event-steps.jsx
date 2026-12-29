import React from 'react';
import {Check} from 'lucide-react';
import {prefersReducedMotion} from './motion-preference.js';
import './events-flow.css';

// The body of the create window: each step slides in from the side you are heading to, and the window grows or shrinks to fit it.
export function EventSteps({step,children}){
 const outer=React.useRef(null),inner=React.useRef(null),last=React.useRef(step),direction=React.useRef('');
 if(last.current!==step){direction.current=step>last.current?'next':'back';last.current=step}
 React.useLayoutEffect(()=>{
  const box=outer.current,fit=()=>{if(inner.current)box.style.height=`${inner.current.offsetHeight}px`};
  let timer;const watch=new ResizeObserver(()=>{box.dataset.moving='';clearTimeout(timer);timer=setTimeout(()=>delete box.dataset.moving,260);fit()});
  fit();watch.observe(inner.current);box.scrollTop=0;
  return()=>{watch.disconnect();clearTimeout(timer);delete box.dataset.moving};
 },[step]);
 return <div className="ev-steps" ref={outer}><div key={step} ref={inner} className="event-wizard-body" data-from={direction.current||undefined}>{children}</div></div>;
}

export function EventStepper({labels,step,onStep}){
 return <div className="event-stepper">{labels.map((label,index)=><button type="button" key={label} disabled={index>=step} aria-current={index===step?'step':undefined} className={index===step?'active':index<step?'done':''} onClick={()=>onStep(index)}><i/><span>{index<step&&<Check aria-hidden="true"/>}{label}</span></button>)}</div>;
}

// A copy button that says so when it has copied.
export function EventCopyButton({onCopy,children,...rest}){
 const [copied,setCopied]=React.useState(false),timer=React.useRef(0);
 React.useEffect(()=>()=>clearTimeout(timer.current),[]);
 return <button type="button" {...rest} onClick={async()=>{try{await onCopy()}catch{return}setCopied(true);clearTimeout(timer.current);timer.current=setTimeout(()=>setCopied(false),1600)}}>{copied?<span className="ev-copied" role="status"><Check/>Copied</span>:children}</button>;
}

// Folds a deleted event away before the list closes the gap.
export async function foldEvent(node){
 if(!node||prefersReducedMotion())return;
 node.style.overflow='hidden';
 await node.animate([{height:`${node.offsetHeight}px`,opacity:1},{opacity:0,offset:.5},{height:0,marginBottom:0,borderWidth:0,opacity:0}],{duration:220,easing:'cubic-bezier(.2,.8,.25,1)',fill:'forwards'}).finished.catch(()=>{});
}
