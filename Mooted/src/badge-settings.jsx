import React from 'react';
import {Eye,EyeOff} from 'lucide-react';
import {badgeDetailFor} from './badge-details.js';
import {normaliseBadgePreferences,orderedBadges} from './badge-preferences.js';
import './badge-settings.css';

const DRAG_START=8;
// Click a badge to hide or show it, hold and drag it (or hold Shift with the arrow keys) to move it.
export function BadgeSettings({user,value,onChange,disabled}){
 const prefs=normaliseBadgePreferences(value),ids=orderedBadges(user.badges,prefs,true).filter(badgeDetailFor);
 const listRef=React.useRef(null),dragRef=React.useRef(null),suppressClick=React.useRef(false);
 const [drag,setDrag]=React.useState(null),[drop,setDrop]=React.useState(null);
 React.useEffect(()=>()=>{dragRef.current=null},[]);
 const move=(id,target,side)=>{if(disabled||id===target)return;const next=ids.filter(item=>item!==id);next.splice(next.indexOf(target)+(side==='after'?1:0),0,id);onChange({...prefs,order:next})};
 const toggle=id=>{if(disabled)return;onChange({...prefs,hidden:prefs.hidden.includes(id)?prefs.hidden.filter(item=>item!==id):[...prefs.hidden,id]})};
 const keys=(event,index)=>{
  const step=event.shiftKey?({ArrowLeft:-1,ArrowRight:1})[event.key]:0,target=ids[index+step];
  if(step&&target){event.preventDefault();move(ids[index],target,step>0?'after':'before')}
 };
 // Where the dragged badge would land among the other tiles, using the pointer's position on screen.
 const insertion=(x,y,id)=>{
  const without=ids.filter(item=>item!==id),list=listRef.current;
  if(!list)return {candidate:[...without,id],changed:false};
  const tiles=[...list.querySelectorAll('.badge-settings-tile')].filter(tile=>tile.dataset.badgeId!==id);
  let slot=without.length;
  for(let i=0;i<tiles.length;i++){
   const rect=tiles[i].getBoundingClientRect();
   if(y<rect.top-4||(y<=rect.bottom+6&&x<rect.left+rect.width/2)){slot=i;break}
  }
  const candidate=[...without];candidate.splice(slot,0,id);
  return {slot,candidate,changed:candidate.some((item,index)=>item!==ids[index]),without};
 };
 const dropFor=(x,y,id)=>{
  const result=insertion(x,y,id),without=result.without||ids.filter(item=>item!==id);
  let next=null;
  if(result.changed)next=result.slot<without.length?{id:without[result.slot],side:'before'}:{id:without[without.length-1],side:'after'};
  setDrop(current=>current?.id===next?.id&&current?.side===next?.side?current:next);
  return result;
 };
 const clearDrag=()=>{dragRef.current=null;setDrag(null);setDrop(null)};
 const start=(event,id)=>{
  if(disabled||ids.length<2||event.button!==0||!event.isPrimary)return;
  try{event.currentTarget.setPointerCapture(event.pointerId)}catch{}
  dragRef.current={id,pointerId:event.pointerId,startX:event.clientX,startY:event.clientY,x:event.clientX,y:event.clientY,active:false,result:null};
 };
 const startDrag=current=>{current.active=true;suppressClick.current=true;setDrag({id:current.id,dx:0,dy:0})};
 const movePointer=event=>{
  const current=dragRef.current;
  if(!current||current.pointerId!==event.pointerId)return;
  current.x=event.clientX;current.y=event.clientY;
  if(!current.active){if(Math.hypot(current.x-current.startX,current.y-current.startY)<DRAG_START)return;startDrag(current)}
  if(event.cancelable)event.preventDefault();
  setDrag({id:current.id,dx:current.x-current.startX,dy:current.y-current.startY});
  current.result=dropFor(current.x,current.y,current.id);
 };
 const endDrag=event=>{
  const current=dragRef.current;
  if(!current||current.pointerId!==event.pointerId)return;
  if(current.active){
   const result=current.result||insertion(event.clientX,event.clientY,current.id);
   if(!disabled&&result.changed)onChange({...prefs,order:result.candidate});
   setTimeout(()=>{suppressClick.current=false},350);
  }
  clearDrag();
 };
 const cancelDrag=event=>{
  const current=dragRef.current;
  if(!current||(event.pointerId!==undefined&&current.pointerId!==event.pointerId))return;
  if(current.active)setTimeout(()=>{suppressClick.current=false},350);
  clearDrag();
 };
 return <section className="badge-settings">
  <h3>Customise your badges</h3>
  {!ids.length?<p>Your badges will appear here when you earn them.</p>:<>
   <p>Hide any badges that you don’t want others to see.{ids.length>1&&' Drag a badge to reorder.'}</p>
   <div className="badge-settings-list" ref={listRef}>{ids.map((id,index)=>{
    const {name,src}=badgeDetailFor(id),hidden=prefs.hidden.includes(id),label=(hidden?'Show ':'Hide ')+name;
    return <button type="button" key={id} data-badge-id={id} className={'badge-settings-tile'+(hidden?' is-hidden':'')+(drag?.id===id?' dragging':'')+(drop?.id===id?' badge-drop-'+drop.side:'')} style={drag?.id===id?{transform:`translate(${drag.dx}px, ${drag.dy}px) scale(1.06)`,willChange:'transform'}:undefined} aria-label={label} title={label} disabled={disabled}
     onClick={event=>{if(suppressClick.current){suppressClick.current=false;event.preventDefault();return}toggle(id)}} onKeyDown={event=>keys(event,index)}
     onPointerDown={event=>start(event,id)} onPointerMove={movePointer} onPointerUp={endDrag} onPointerCancel={cancelDrag} onLostPointerCapture={endDrag}
     onContextMenu={event=>{if(ids.length>1)event.preventDefault()}}><img src={src} alt="" draggable={false}/>{hidden?<EyeOff aria-hidden="true"/>:<Eye aria-hidden="true"/>}</button>;
   })}</div>
   <button type="button" className="badge-settings-view" onClick={()=>window.dispatchEvent(new CustomEvent('mooted-open-badges',{detail:{user,selected:ids[0]}}))}>View badges</button>
  </>}
 </section>;
}
