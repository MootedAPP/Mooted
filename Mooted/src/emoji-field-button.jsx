import React from 'react';
import {createPortal} from 'react-dom';
import {Smile} from 'lucide-react';
import './emoji-field-button.css';

const EDGE=8,GAP=10,WIDTH=340,HEIGHT=420;
/** Where the picker goes: next to the pop-up the field is in when there is room, else under or over the field. It never covers the field. */
export function placePicker(field,popup,view){
 const width=Math.min(WIDTH,view.width-EDGE*2),tall=Math.min(HEIGHT,view.height-EDGE*2);
 if(popup){
  const left=popup.right+GAP+width+EDGE<=view.width?popup.right+GAP:popup.left-GAP-width>=EDGE?popup.left-GAP-width:null;
  if(left!==null)return {left,top:Math.max(EDGE,Math.min(field.top,view.height-tall-EDGE)),width,height:tall};
 }
 const below=view.height-field.bottom-GAP-EDGE,above=field.top-GAP-EDGE,under=below>=tall||below>=above,height=Math.max(0,Math.min(tall,under?below:above));
 return {left:Math.max(EDGE,Math.min(field.left,view.width-width-EDGE)),top:under?field.bottom+GAP:field.top-GAP-height,width,height};
}

/** The emoji button inside a text box. `fieldId` or `selector` finds the box, `popup` the pop-up around it, `Picker` is the emoji picker. */
export function EmojiFieldButton({fieldId,selector,popup,value,maxLength,onChange,Picker,label='Add emoji',className=''}){
 const [open,setOpen]=React.useState(false),[groups,setGroups]=React.useState([]),[place,setPlace]=React.useState(null),button=React.useRef(null),popout=React.useRef(null),selection=React.useRef(null);
 const field=React.useCallback(()=>fieldId?document.getElementById(fieldId):document.querySelector(selector),[fieldId,selector]);
 React.useEffect(()=>{
  const box=field();if(!box)return;
  const remember=()=>{selection.current=[box.selectionStart,box.selectionEnd]},events=['select','keyup','pointerup','input'];
  events.forEach(name=>box.addEventListener(name,remember));return()=>events.forEach(name=>box.removeEventListener(name,remember));
 },[field]);
 const position=React.useCallback(()=>{const box=field();if(box)setPlace(placePicker(box.getBoundingClientRect(),popup&&box.closest(popup)?.getBoundingClientRect(),{width:window.innerWidth,height:window.innerHeight}))},[field,popup]);
 React.useEffect(()=>{
  if(!open)return;
  let active=true;fetch('/api/emoji-picker').then(response=>response.ok?response.json():{groups:[]}).then(data=>{if(active)setGroups(data.groups||[])}).catch(()=>{});
  const away=event=>{if(!popout.current?.contains(event.target)&&!button.current?.contains(event.target)&&!event.target.closest?.('.emoji-favourite-menu,.mobile-app-sheet'))setOpen(false)};
  // Escape closes the picker first, not the pop-up behind it.
  const key=event=>{if(event.key!=='Escape')return;event.stopPropagation();event.preventDefault();setOpen(false);field()?.focus({preventScroll:true})};
  const moved=event=>{if(!popout.current?.contains(event.target))position()};
  document.addEventListener('mousedown',away);window.addEventListener('keydown',key,true);window.addEventListener('scroll',moved,true);window.addEventListener('resize',position);
  return()=>{active=false;document.removeEventListener('mousedown',away);window.removeEventListener('keydown',key,true);window.removeEventListener('scroll',moved,true);window.removeEventListener('resize',position)};
 },[open,field,position]);
 const insert=emoji=>{
  if(!emoji)return;
  const text=String(value||''),[start,end]=selection.current||[text.length,text.length],next=text.slice(0,start)+emoji+text.slice(end);
  setOpen(false);
  // Half of a server emoji would only show as broken text, so it goes in whole or not at all.
  if(maxLength&&next.length>maxLength){window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:'No room for that emoji',message:'Shorten the text first.',tone:'warning'}}));return}
  onChange(next);const caret=start+emoji.length;selection.current=[caret,caret];
  requestAnimationFrame(()=>{const box=field();if(box){box.focus({preventScroll:true});box.setSelectionRange(caret,caret)}});
 };
 if(!Picker)return null;
 return <>
  <button type="button" ref={button} className={('emoji-field-button '+className).trim()} aria-label={label} data-tooltip="Add emoji" aria-haspopup="dialog" aria-expanded={open} onMouseDown={event=>event.preventDefault()} onClick={event=>{event.preventDefault();event.stopPropagation();position();setOpen(!open)}}><Smile/></button>
  {open&&place&&createPortal(<div ref={popout} className="emoji-field-popout" style={{left:place.left,top:place.top,width:place.width,height:place.height}} role="dialog" aria-label="Choose an emoji">
   <Picker emojiOnly groups={groups} className="emoji-field-picker" onClose={()=>setOpen(false)} onPick={(emoji,meta)=>{if(!meta?.gif)insert(emoji)}}/>
  </div>,document.body)}
 </>;
}
