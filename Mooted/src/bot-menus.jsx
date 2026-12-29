// Select menus from bots: a list the bot wrote, or people, roles and channels that Mooted fills in and lets you search.
// On a message, choosing sends the answer; in a modal (`form`), the choice is kept until the form is submitted.
import React from 'react';
import {Check,ChevronDown,Hash,MessagesSquare,Search,Volume2} from 'lucide-react';
import {Twemoji} from './twemoji.jsx';

export const MENU_TYPES=[3,5,6,8];
const WORDS={3:'Make a selection',5:'Choose people',6:'Choose roles',8:'Choose channels'},ONE={5:'Choose a person',6:'Choose a role',8:'Choose a channel'};
export const EmojiLabel=({emoji})=>emoji?.name?<span className="bot-component-emoji"><Twemoji>{emoji.name}</Twemoji></span>:null;
export const startingValues=component=>component.type===3||component.type===22?component.options.filter(option=>option.default).map(option=>option.value):(component.default_values||[]).map(item=>item.id);
const fromServer=(type,item)=>({value:item.id,label:item.name,description:type===5?'@'+item.username:'',item});
function Mark({type,option}){
 const {item}=option;
 if(type===3)return <EmojiLabel emoji={option.emoji}/>;
 if(type===5)return <span className="bot-select-person">{item.avatarUrl?<img src={item.avatarUrl} alt=""/>:item.name[0]?.toUpperCase()}</span>;
 if(type===6)return <i className="bot-select-role" style={item.color&&item.color!=='#ffffff'?{background:item.color}:undefined}/>;
 return item.kind==='voice'?<Volume2/>:item.kind==='forum'?<MessagesSquare/>:<Hash/>;
}

export function ComponentSelect({component,busy,where,onChoose,form=false,value,onChange,id,describedBy}){
 const kind=JSON.stringify(component),filled=component.type!==3,single=component.max_values===1;
 const initial=React.useMemo(()=>startingValues(component),[kind]);
 const [open,setOpen]=React.useState(false),[own,setOwn]=React.useState(initial),[query,setQuery]=React.useState(''),[found,setFound]=React.useState(null),[problem,setProblem]=React.useState('');
 // Everything the server has named so far, so a choice keeps its name after the search changes.
 const known=React.useRef(new Map()),root=React.useRef(null),selected=form?value:own,setSelected=form?onChange:setOwn;
 React.useEffect(()=>{if(!form)setOwn(initial)},[initial]);
 const place=JSON.stringify(where||null),needed=filled&&where&&(open||initial.length>0&&!known.current.size);
 React.useEffect(()=>{
  if(!needed)return;let stopped=false;
  const timer=setTimeout(async()=>{
   try{
    const response=await fetch('/api/interactions/options',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...where,customId:component.custom_id,query})}),data=await response.json().catch(()=>({}));
    if(stopped)return;if(!response.ok)throw Error(data.error||'Could not load this list.');
    for(const item of [...data.selected,...data.options])known.current.set(item.id,fromServer(component.type,item));
    // The bot may have chosen something this person cannot pick, such as a deleted role.
    const usable=new Set(data.selected.map(item=>item.id)),gone=initial.filter(item=>!usable.has(item));if(gone.length)setSelected(now=>now.filter(item=>!gone.includes(item)));
    setFound(data.options.map(item=>fromServer(component.type,item)));setProblem('');
   }catch(error){if(!stopped){setFound([]);setProblem(error.message)}}
  },query?200:0);
  return()=>{stopped=true;clearTimeout(timer)};
 },[needed,query,place,kind]);
 const options=filled?found||[]:component.options,labels=filled?selected.map(item=>known.current.get(item)).filter(Boolean):component.options.filter(option=>selected.includes(option.value));
 const shut=()=>{setOpen(false);setQuery('')};
 const finish=values=>{shut();if(!form&&values.length>=component.min_values&&values.length<=component.max_values&&JSON.stringify(values)!==JSON.stringify(initial))onChoose(values)};
 React.useEffect(()=>{
  if(!open)return;
  const away=event=>{if(!root.current?.contains(event.target))finish(selected)},key=event=>{if(event.key!=='Escape')return;event.preventDefault();event.stopImmediatePropagation();shut();if(!form)setOwn(initial);root.current?.querySelector('.bot-select-trigger')?.focus()};
  document.addEventListener('mousedown',away);window.addEventListener('keydown',key,true);return()=>{document.removeEventListener('mousedown',away);window.removeEventListener('keydown',key,true)};
 });
 React.useEffect(()=>{if(open)root.current?.querySelector('.bot-select-menu')?.scrollIntoView?.({block:'nearest'})},[open,Boolean(found)]); // and again once the list has arrived
 const toggle=item=>{
  if(single){const next=form&&selected.includes(item)?[]:[item];setSelected(form?()=>next:next);finish(next);return}
  setSelected(now=>now.includes(item)?now.filter(other=>other!==item):now.length>=component.max_values?now:[...now,item]);
 };
 const least=form&&component.required?Math.max(1,component.min_values):component.min_values;
 return <div className={`bot-select${open?' open':''}${form?' in-form':''}`} ref={root}>
  <button type="button" id={id} className="bot-select-trigger" disabled={component.disabled||busy} aria-haspopup="listbox" aria-expanded={open} aria-describedby={describedBy} onClick={()=>open?finish(selected):setOpen(true)}>
   <span className={labels.length?'':'placeholder'}>{labels.length?labels.map(option=>option.label).join(', '):component.placeholder||(single&&ONE[component.type])||WORDS[component.type]}</span>{busy?<i className="bot-button-spinner" aria-hidden="true"/>:<ChevronDown aria-hidden="true"/>}
  </button>
  {open&&<div className="bot-select-menu">
   {filled&&<div className="bot-select-search"><Search aria-hidden="true"/><input type="text" value={query} maxLength={100} placeholder="Search" aria-label="Search this list" autoFocus={!globalThis.matchMedia?.('(pointer:coarse)').matches} autoComplete="off" onChange={event=>setQuery(event.target.value)} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();if(options[0])toggle(options[0].value)}}}/></div>}
   <div className="bot-select-list" role="listbox" aria-multiselectable={!single||undefined}>
    {options.map(option=>{const on=selected.includes(option.value);return <button type="button" role="option" aria-selected={on} key={option.value} className={on?'selected':''} onClick={()=>toggle(option.value)}>
     <Mark type={component.type} option={option}/><span><b>{option.label}</b>{option.description&&<small>{option.description}</small>}</span>{!single&&<i className="bot-select-check">{on&&<Check/>}</i>}
    </button>})}
    {filled&&!options.length&&<p>{problem||(found?'Nothing found':'Loading…')}</p>}
   </div>
   {!single&&<div className="bot-select-done"><small>{selected.length} chosen · {least===component.max_values?`choose ${least}`:`up to ${component.max_values}`}</small><button type="button" disabled={selected.length<component.min_values&&!form} onClick={()=>finish(selected)}>Done</button></div>}
  </div>}
 </div>;
}
