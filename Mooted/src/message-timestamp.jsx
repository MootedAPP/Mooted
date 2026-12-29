import React from 'react';
import {createPortal} from 'react-dom';
import {TIMESTAMP_STYLES,formatTimestamp,timeZoneLabel,timestampDate} from './message-timestamp.js';
import './channel-settings.css';
import './message-timestamp.css';

const NAMES={F:'Full',f:'Date and time',D:'Long date',S:'Short, with seconds',s:'Short',d:'Short date',T:'Time with seconds',t:'Time',R:'Relative'};

export function MessageTimestamp({seconds,style='f'}){
 const [now,setNow]=React.useState(Date.now),[open,setOpen]=React.useState(false),trigger=React.useRef(null),ticking=style==='R'||open;
 React.useEffect(()=>{if(!ticking)return;setNow(Date.now());const interval=setInterval(()=>setNow(Date.now()),open?1000:10000);return()=>clearInterval(interval)},[seconds,ticking,open]);
 const date=timestampDate(seconds),label=formatTimestamp(seconds,style,undefined,now),title=date?new Intl.DateTimeFormat('en-GB',{dateStyle:'full',timeStyle:'long'}).format(date):'Invalid date';
 const toggle=event=>{if(!date)return;event.preventDefault();event.stopPropagation();setOpen(value=>!value)};
 return <><time ref={trigger} className="message-timestamp" dateTime={date?.toISOString()} title={open?undefined:title} tabIndex={0} role={date?'button':undefined} aria-expanded={date?open:undefined} aria-label={`${label}. ${title}`} onClick={toggle} onKeyDown={event=>{if(event.key==='Enter'||event.key===' ')toggle(event)}}>{label}</time>
  {open&&createPortal(<TimestampFormats trigger={trigger} date={date} seconds={seconds} now={now} onClose={()=>setOpen(false)}/>,document.body)}</>;
}

// The same moment written in every way a timestamp can be.
function TimestampFormats({trigger,date,seconds,now,onClose}){
 const root=React.useRef(null),[place,setPlace]=React.useState({visibility:'hidden'});
 React.useLayoutEffect(()=>{
  const at=trigger.current.getBoundingClientRect(),{offsetWidth:width,offsetHeight:height}=root.current,above=at.top-height-8;
  setPlace({left:Math.max(8,Math.min(at.left,innerWidth-width-8)),top:Math.max(8,above>=8?above:Math.min(at.bottom+8,innerHeight-height-8))});
 },[]);
 const latest=React.useRef(onClose);latest.current=onClose;
 React.useEffect(()=>{
  const close=()=>latest.current(),away=event=>{if(!root.current?.contains(event.target)&&!trigger.current?.contains(event.target))close()};
  const key=event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();trigger.current?.focus()}};
  const scroll=event=>{if(!root.current?.contains(event.target))close()};
  document.addEventListener('mousedown',away);document.addEventListener('keydown',key,true);window.addEventListener('resize',close);window.addEventListener('scroll',scroll,true);
  return()=>{document.removeEventListener('mousedown',away);document.removeEventListener('keydown',key,true);window.removeEventListener('resize',close);window.removeEventListener('scroll',scroll,true)};
 },[]);
 return <div ref={root} className="chset timestamp-formats" role="dialog" aria-label="Timestamp in every format" style={place} onClick={event=>event.stopPropagation()}>
  <dl>{TIMESTAMP_STYLES.map(style=><div key={style}><dt>{NAMES[style]}</dt><dd>{formatTimestamp(seconds,style,undefined,now)}</dd></div>)}</dl>
  <p>Your time: {timeZoneLabel(date)}</p>
 </div>;
}
