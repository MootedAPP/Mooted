import React from 'react';
import {Eye,EyeOff} from 'lucide-react';
import {badgeDetailFor} from './badge-details.js';
import {normaliseBadgePreferences,orderedBadges} from './badge-preferences.js';
import './badge-settings.css';

// Click a badge to hide or show it, drag it (or hold Shift with the arrow keys) to move it.
export function BadgeSettings({user,value,onChange,disabled}){
 const [dragging,setDragging]=React.useState(null),[drop,setDrop]=React.useState(null);
 const prefs=normaliseBadgePreferences(value),ids=orderedBadges(user.badges,prefs,true).filter(badgeDetailFor);
 const move=(id,target,side)=>{if(disabled||id===target)return;const next=ids.filter(item=>item!==id);next.splice(next.indexOf(target)+(side==='after'?1:0),0,id);onChange({...prefs,order:next})};
 const toggle=id=>onChange({...prefs,hidden:prefs.hidden.includes(id)?prefs.hidden.filter(item=>item!==id):[...prefs.hidden,id]});
 const keys=(event,index)=>{
  const step=event.shiftKey?({ArrowLeft:-1,ArrowRight:1})[event.key]:0,target=ids[index+step];
  if(step&&target){event.preventDefault();move(ids[index],target,step>0?'after':'before')}
 };
 return <section className="badge-settings">
  <h3>Customise your badges</h3>
  {!ids.length?<p>Your badges will appear here when you earn them.</p>:<>
   <p>Hide any badges that you don’t want others to see.{ids.length>1&&' Drag to reorder.'}</p>
   <div className="badge-settings-list">{ids.map((id,index)=>{
    const {name,src}=badgeDetailFor(id),hidden=prefs.hidden.includes(id),label=(hidden?'Show ':'Hide ')+name;
    return <button type="button" key={id} className={'badge-settings-tile'+(hidden?' is-hidden':'')+(dragging===id?' dragging':'')+(drop?.id===id?' badge-drop-'+drop.side:'')} aria-label={label} title={label} disabled={disabled} draggable={!disabled&&ids.length>1}
     onClick={()=>toggle(id)} onKeyDown={event=>keys(event,index)}
     onDragStart={event=>{setDragging(id);event.dataTransfer.setData('text/plain',id);event.dataTransfer.effectAllowed='move'}} onDragEnd={()=>{setDragging(null);setDrop(null)}}
     onDragOver={event=>{if(!dragging||dragging===id||disabled)return;event.preventDefault();event.dataTransfer.dropEffect='move';const box=event.currentTarget.getBoundingClientRect();setDrop({id,side:event.clientX<box.left+box.width/2?'before':'after'})}}
     onDragLeave={event=>{if(!event.currentTarget.contains(event.relatedTarget))setDrop(current=>current?.id===id?null:current)}}
     onDrop={event=>{event.preventDefault();if(dragging&&drop?.id===id)move(dragging,id,drop.side);setDragging(null);setDrop(null)}}><img src={src} alt="" draggable={false}/>{hidden?<EyeOff aria-hidden="true"/>:<Eye aria-hidden="true"/>}</button>;
   })}</div>
   <button type="button" className="badge-settings-view" onClick={()=>window.dispatchEvent(new CustomEvent('mooted-open-badges',{detail:{user,selected:ids[0]}}))}>View badges</button>
  </>}
 </section>;
}
