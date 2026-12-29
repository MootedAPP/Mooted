import React from 'react';
import {createPortal} from 'react-dom';
import {CalendarDays,ChevronDown,ChevronLeft,ChevronRight,X} from 'lucide-react';
import {composerText} from './composer-text.js';
import {caretPoint} from './composer-formatting.js';
import {TIMESTAMP_STYLES,formatTimestamp,parseTimeText,parseTimestampToken,timeZoneLabel,timestampDate,timestampToken} from './message-timestamp.js';
import './channel-settings.css';
import './timestamp-editor.css';

const OPEN='mooted-open-timestamp',seconds=date=>Math.floor(date.getTime()/1000);
const sameDay=(a,b)=>a.getFullYear()===b.getFullYear()&&a.getMonth()===b.getMonth()&&a.getDate()===b.getDate();
const onDay=(day,time)=>{const next=new Date(time);next.setFullYear(day.getFullYear(),day.getMonth(),day.getDate());return next};
const clock=date=>formatTimestamp(seconds(date),date.getSeconds()?'T':'t');
// Where a point in the editor falls in the message text, counting chips as the text they stand for.
const textBefore=(editor,node,offset)=>{const range=document.createRange();range.selectNodeContents(editor);range.setEnd(node,offset);return composerText(range.cloneContents()).length};

const CalendarFilled=()=><svg className="ts-calendar-icon" viewBox="0 0 24 24" aria-hidden="true"><path fillRule="evenodd" d="M8 1.8a1.1 1.1 0 0 1 1.1 1.1V4h5.8V2.9a1.1 1.1 0 0 1 2.2 0V4H18a3 3 0 0 1 3 3v1.6H3V7a3 3 0 0 1 3-3h.9V2.9A1.1 1.1 0 0 1 8 1.8ZM3 10.4h18V18a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3Zm4 2.4v1.9h2v-1.9Zm4 0v1.9h2v-1.9Zm4 0v1.9h2v-1.9Zm-8 3.5v1.9h2v-1.9Zm4 0v1.9h2v-1.9Z"/></svg>;

// The button in the chat bar. It adds a timestamp where the cursor is, and opens again when a timestamp in the bar is clicked.
export function TimestampButton({editorRef,value,onChange,disabled,onOpen}){
 const [target,setTarget]=React.useState(null),text=String(value||'');
 const openNew=()=>{
  const editor=editorRef.current,selection=getSelection();let start=text.length,end=start;
  if(editor&&selection?.rangeCount&&editor.contains(selection.anchorNode)&&editor.contains(selection.focusNode)){
   const range=selection.getRangeAt(0);start=textBefore(editor,range.startContainer,range.startOffset);end=textBefore(editor,range.endContainer,range.endOffset);
  }
  onOpen?.();setTarget({start:Math.min(start,text.length),end:Math.min(end,text.length)});
 };
 const latest=React.useRef(openNew),opened=React.useRef(onOpen);latest.current=openNew;opened.current=onOpen;
 React.useEffect(()=>{
  const click=event=>{
   const chip=event.target.closest?.('.composer-timestamp'),editor=editorRef.current;if(!chip||!editor?.contains(chip))return;
   const index=[...chip.parentNode.childNodes].indexOf(chip),start=textBefore(editor,chip.parentNode,index);
   opened.current?.();setTarget({start,end:start+chip.dataset.token.length,token:chip.dataset.token});
  },request=event=>{if(event.detail===editorRef.current)latest.current()};
  document.addEventListener('click',click);window.addEventListener(OPEN,request);
  return()=>{document.removeEventListener('click',click);window.removeEventListener(OPEN,request)};
 },[editorRef]);
 const finish=token=>{
  let caret=token?null:target.end;
  if(token){
   const before=text.slice(0,target.start),after=text.slice(target.end),gap=target.token||/^\s/.test(after)?'':' ';
   onChange(before+token+gap+after);caret=before.length+token.length+(gap||/^\s/.test(after)?1:0);
  }
  setTarget(null);
  // The chat bar redraws from its text first, then the cursor goes after the timestamp.
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   const editor=editorRef.current;if(!editor)return;
   editor.focus({preventScroll:true});getSelection().collapse(...caretPoint(editor,caret,true));
  }));
 };
 return <>
  <button type="button" className={`composer-gif-button composer-timestamp-button${target?' composer-picker-active':''}`} aria-label="Timestamp" data-composer-tooltip="Timestamp" aria-haspopup="dialog" disabled={disabled} onMouseDown={event=>event.preventDefault()} onClick={openNew}><CalendarFilled/></button>
  {target&&createPortal(<TimestampEditor token={target.token} onClose={()=>finish()} onSave={finish}/>,document.body)}
 </>;
}

// Phones have no room for the button, so the plus menu opens the same editor.
export function TimestampMenuItem({editorRef,onClick}){
 return <button type="button" className="timestamp-menu-item" onClick={()=>{onClick?.();window.dispatchEvent(new CustomEvent(OPEN,{detail:editorRef.current}))}}><CalendarFilled/>Add timestamp</button>;
}

function TimestampEditor({token,onClose,onSave}){
 const existing=parseTimestampToken(token),titleId=React.useId(),root=React.useRef(null);
 const [date,setDate]=React.useState(()=>{const start=existing&&timestampDate(existing.seconds);if(start)return start;const now=new Date();now.setSeconds(0,0);return now});
 const [style,setStyle]=React.useState(existing?.style||'f'),[timeText,setTimeText]=React.useState(()=>clock(date)),[menu,setMenu]=React.useState('');
 const typed=parseTimeText(timeText),valid=Boolean(typed);
 const setTime=(hours,minutes,secs)=>setDate(current=>{const next=new Date(current);next.setHours(hours,minutes,secs,0);return next});
 const editTime=text=>{setTimeText(text);const time=parseTimeText(text);if(time)setTime(...time)};
 React.useEffect(()=>{root.current?.focus()},[]);
 React.useEffect(()=>{if(!menu)return;const close=event=>{if(!event.target.closest?.('.ts-field'))setMenu('')};document.addEventListener('mousedown',close);return()=>document.removeEventListener('mousedown',close)},[menu]);
 const keyDown=event=>{
  event.stopPropagation();
  if(event.key==='Escape'){event.preventDefault();if(menu)setMenu('');else onClose()}
  if(event.key==='Enter'&&event.target.matches('input')&&valid){event.preventDefault();onSave(timestampToken(seconds(date),style))}
  if(event.key!=='Tab')return;
  const items=[...root.current.querySelectorAll('button:not(:disabled),input')].filter(item=>item.tabIndex>=0&&(item.type!=='radio'||item.checked)),edge=event.shiftKey?items[0]:items.at(-1);
  if(document.activeElement===edge||event.shiftKey&&document.activeElement===root.current){event.preventDefault();(event.shiftKey?items.at(-1):items[0]).focus()}
 };
 return <div className="chset chset-shade ts-shade" onKeyDown={keyDown} onMouseDown={event=>{event.stopPropagation();if(event.target===event.currentTarget)onClose()}}>
  <section ref={root} tabIndex={-1} className="ts-editor" role="dialog" aria-modal="true" aria-labelledby={titleId}>
   <header><h2 id={titleId}>{existing?'Edit timestamp':'Add timestamp'}</h2><button type="button" className="chset-icon-button" aria-label="Close" onClick={onClose}><X/></button></header>
   <div className="ts-body">
    <div className="ts-fields">
     <div className="ts-field"><span className="ts-label">Date <i aria-hidden="true">*</i></span>
      <button type="button" className="ts-input" aria-label={`Date, ${formatTimestamp(seconds(date),'D')}`} aria-haspopup="dialog" aria-expanded={menu==='date'} onClick={()=>setMenu(menu==='date'?'':'date')}><span>{formatTimestamp(seconds(date),'D')}</span><CalendarDays/></button>
      {menu==='date'&&<Calendar value={date} onPick={day=>{setDate(onDay(day,date));setMenu('')}}/>}
     </div>
     <div className="ts-field"><label className="ts-label" htmlFor={titleId+'-time'}>Time <i aria-hidden="true">*</i></label>
      <div className={`ts-input${valid?'':' invalid'}`}><input id={titleId+'-time'} value={timeText} autoComplete="off" spellCheck={false} aria-invalid={!valid} onFocus={()=>setMenu('')} onChange={event=>editTime(event.target.value)} onBlur={()=>valid&&setTimeText(clock(date))}/><button type="button" aria-label="Choose a time" aria-expanded={menu==='time'} onClick={()=>setMenu(menu==='time'?'':'time')}><ChevronDown/></button></div>
      {menu==='time'&&<TimeList date={date} onPick={next=>{setTime(next.getHours(),next.getMinutes(),0);setTimeText(clock(next));setMenu('')}}/>}
     </div>
    </div>
    <p className={`ts-note${valid?'':' ts-error'}`} role={valid?undefined:'alert'}>{valid?`${timeZoneLabel(date)} · Everyone sees this in their own local time`:'Type a time such as 08:32 or 8:32 PM.'}</p>
    <fieldset className="ts-formats"><legend>Format</legend>
     {TIMESTAMP_STYLES.map(item=><label key={item}><input type="radio" name={titleId} value={item} checked={style===item} onChange={()=>setStyle(item)}/><i aria-hidden="true"/><span>{formatTimestamp(seconds(date),item)}</span></label>)}
    </fieldset>
   </div>
   <footer><button type="button" className="chset-button" onClick={onClose}>Cancel</button><button type="button" className="chset-button primary" disabled={!valid} onClick={()=>onSave(timestampToken(seconds(date),style))}>{existing?'Save':'Add'}</button></footer>
  </section>
 </div>;
}

function Calendar({value,onPick}){
 const [month,setMonth]=React.useState(()=>new Date(value.getFullYear(),value.getMonth(),1)),today=new Date();
 const move=(years,months)=>setMonth(new Date(month.getFullYear()+years,month.getMonth()+months,1));
 const first=new Date(month);first.setDate(1-(first.getDay()+6)%7);
 const days=Array.from({length:42},(_,index)=>{const day=new Date(first);day.setDate(first.getDate()+index);return day});
 return <div className="ts-menu ts-calendar" role="dialog" aria-label="Choose a date">
  <div className="ts-month">
   <button type="button" aria-label="Previous year" onClick={()=>move(-1,0)}><ChevronLeft/><ChevronLeft/></button><button type="button" aria-label="Previous month" onClick={()=>move(0,-1)}><ChevronLeft/></button>
   <b aria-live="polite">{month.toLocaleDateString(undefined,{month:'long',year:'numeric'})}</b>
   <button type="button" aria-label="Next month" onClick={()=>move(0,1)}><ChevronRight/></button><button type="button" aria-label="Next year" onClick={()=>move(1,0)}><ChevronRight/><ChevronRight/></button>
  </div>
  <div className="ts-days">
   {days.slice(0,7).map(day=><small key={day.getDay()} aria-hidden="true">{day.toLocaleDateString(undefined,{weekday:'narrow'})}</small>)}
   {days.map(day=><button type="button" key={day.getTime()} className={[day.getMonth()!==month.getMonth()&&'outside',sameDay(day,today)&&'today',sameDay(day,value)&&'selected'].filter(Boolean).join(' ')} aria-pressed={sameDay(day,value)} aria-label={formatTimestamp(seconds(day),'D')} onClick={()=>onPick(day)}>{day.getDate()}</button>)}
  </div>
 </div>;
}

function TimeList({date,onPick}){
 const list=React.useRef(null),slots=Array.from({length:48},(_,index)=>{const slot=new Date(date);slot.setHours(Math.floor(index/2),index%2*30,0,0);return slot});
 const near=date.getHours()*2+(date.getMinutes()>=30?1:0);
 React.useLayoutEffect(()=>{list.current.scrollTop=list.current.children[near].offsetTop-60},[]);
 return <div className="ts-menu ts-times" ref={list} aria-label="Times">{slots.map((slot,index)=><button type="button" key={index} className={slot.getTime()===date.getTime()?'selected':''} onClick={()=>onPick(slot)}>{clock(slot)}</button>)}</div>;
}
