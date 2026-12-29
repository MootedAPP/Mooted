import React from 'react';
import {createPortal} from 'react-dom';
import {X,Hash,Volume2,Send,Slash} from 'lucide-react';
import {commandFieldArguments} from './command-structure.js';
import {useCommandSuggestions} from './command-suggestions.js';
import {RoleMark} from './role-icon.jsx';
import './command-fields.css';

function initialValues(command,draft){
 const args=draft.slice(command.displayName.length+2).trim(),tokens=args.match(/"[^"]*"|\S+/g)||[],values={};
 for(let index=0;index<(command.options||[]).length;index++){
  const option=command.options[index];if(tokens[index]===undefined)break;
  values[option.name]=option.type==='string'&&index===command.options.length-1?tokens.slice(index).join(' ').replace(/^"(.*)"$/s,'$1'):tokens[index].replace(/^"(.*)"$/s,'$1');
 }
 return values;
}
// The emoji picker sits outside the command bar; this lets it type into the box that was last used.
let typeIntoBox=null;
export const insertIntoCommand=text=>typeIntoBox?typeIntoBox(text):false;

const idOf=item=>String(item.publicId||item.id),YES_NO=[{name:'True',value:'true'},{name:'False',value:'false'}];
const choicesOf=option=>option.choices||(option.type==='boolean'?YES_NO:null);
/** What a box shows for a stored value: "@Sam" for a mention, a choice's name for its value. */
function labelFor(option,value,{members,channels,roles}){
 const raw=String(value??''),choice=choicesOf(option)?.find(item=>String(item.value)===raw);if(choice)return choice.name;
 const [,kind,id]=raw.match(/^<(@&|@|#)(\d+)>$/)||[];if(!id)return '';
 const found=(kind==='#'?channels:kind==='@&'?roles:members).find(item=>idOf(item)===id||String(item.id)===id);
 return found?(kind==='#'?'#'+found.name:'@'+(found.displayName||found.name)):'';
}

/** A slash command being filled in: the current box explained on top, the command and its boxes below. */
export function CommandFields({command,draft,members=[],channels=[],roles=[],Avatar,disabled,suggestUrl,onPayload,onCancel}){
 const [values,setValues]=React.useState(()=>initialValues(command,draft));
 // Picked values are stored as IDs but shown by name; typing in the box again turns it back into plain text.
 const [labels,setLabels]=React.useState(()=>Object.fromEntries(Object.entries(values).map(([name,value])=>[name,labelFor(command.options.find(option=>option.name===name),value,{members,channels,roles})])));
 const [added,setAdded]=React.useState(()=>Object.keys(values)),[active,setActive]=React.useState(null),[moreOpen,setMoreOpen]=React.useState(false),[dismissed,setDismissed]=React.useState(false),[index,setIndex]=React.useState(0),[box,setBox]=React.useState(null);
 const root=React.useRef(null),menu=React.useRef(null),menuId=React.useId(),inputs=React.useRef(new Map()),payload=React.useRef(onPayload),last=React.useRef(null);payload.current=onPayload;
 const defs=command.options||[],visible=defs.filter(option=>option.required||added.includes(option.name)),available=defs.filter(option=>!option.required&&!added.includes(option.name)),focused=visible.find(option=>option.name===active);
 const textOf=name=>labels[name]||String(values[name]??''),empty=option=>!String(values[option.name]??'').trim();
 const suggestions=useCommandSuggestions(suggestUrl,command,focused&&!dismissed&&!labels[focused.name]?focused:null,values);
 const candidates=React.useMemo(()=>{
  if(!focused||dismissed||labels[focused.name])return [];
  const query=String(values[focused.name]??'').replace(/^[@#]/,'').toLowerCase(),has=(...parts)=>parts.join(' ').toLowerCase().includes(query),choices=choicesOf(focused);
  if(focused.autocomplete)return suggestions.map((item,at)=>({key:'suggestion-'+at,group:'Suggestions',label:item.name,value:item.value}));
  if(choices)return choices.filter(item=>has(item.name,item.value)).map(item=>({key:'choice-'+item.value,group:'Choices',label:item.name,value:item.value}));
  const people=['user','mentionable'].includes(focused.type)?members.filter(member=>has(member.displayName,member.username,idOf(member))).slice(0,25).map(member=>({key:'user-'+member.id,group:'Members',label:member.displayName,detail:member.username,shown:'@'+member.displayName,value:'<@'+idOf(member)+'>',member})):[];
  const places=focused.type==='channel'?channels.filter(channel=>channel.kind!=='category'&&has(channel.name,idOf(channel))).slice(0,25).map(channel=>({key:'channel-'+channel.id,group:'Channels',label:channel.name,shown:'#'+channel.name,value:'<#'+idOf(channel)+'>',channel})):[];
  const ranks=['role','mentionable'].includes(focused.type)?roles.filter(role=>role.name!=='@everyone'&&has(role.name,role.id)).slice(0,25).map(role=>({key:'role-'+role.id,group:'Roles',label:role.name,shown:'@'+role.name,value:'<@&'+role.id+'>',role})):[];
  return [...people,...places,...ranks];
 },[focused,dismissed,values,labels,members,channels,roles,suggestions]);
 const menuOpen=moreOpen||candidates.length>0;
 const focus=name=>inputs.current.get(name)?.focus({preventScroll:true});
 React.useLayoutEffect(()=>{
  const clean=Object.fromEntries(Object.entries(values).filter(([name,value])=>value!==''&&value!=null&&visible.some(option=>option.name===name)));
  payload.current?.({applicationId:command.applicationId,name:command.name,options:clean,arguments:commandFieldArguments(command,clean)});
 },[values,added,command]);
 React.useLayoutEffect(()=>{const first=(visible.find(empty)||visible[0])?.name;requestAnimationFrame(()=>first?focus(first):root.current?.querySelector('.command-more')?.focus({preventScroll:true}));return()=>payload.current?.(null)},[]);
 React.useEffect(()=>{setIndex(0)},[active,values]);
 React.useEffect(()=>{const away=event=>{if(!root.current?.contains(event.target)&&!menu.current?.contains(event.target)){setMoreOpen(false);setActive(null)}};document.addEventListener('pointerdown',away);return()=>document.removeEventListener('pointerdown',away)},[]);
 React.useEffect(()=>{menu.current?.querySelector('[aria-selected=true]')?.scrollIntoView({block:'nearest'})},[index]);
 // Nothing is sent until every required box is filled: go to the first empty one instead.
 const state=React.useRef();state.current={visible,values,labels,empty};
 React.useEffect(()=>{
  const form=root.current?.closest('form');if(!form)return;
  const check=event=>{const missing=state.current.visible.find(option=>option.required&&state.current.empty(option));if(!missing)return;event.preventDefault();event.stopPropagation();setMoreOpen(false);focus(missing.name)};
  form.addEventListener('submit',check);return()=>form.removeEventListener('submit',check);
 },[]);
 const write=(name,value,label='')=>{setValues(now=>({...now,[name]:value}));setLabels(now=>({...now,[name]:label}))};
 React.useEffect(()=>{
  const type=text=>{
   const {visible,values,labels}=state.current,option=visible.find(item=>item.name===last.current&&item.type==='string'&&!item.choices)||visible.find(item=>item.type==='string'&&!item.choices);if(!option)return true;
   const input=inputs.current.get(option.name),now=labels[option.name]||String(values[option.name]??''),at=input?.selectionStart??now.length,end=input?.selectionEnd??at;
   write(option.name,now.slice(0,at)+text+now.slice(end));requestAnimationFrame(()=>{input?.focus({preventScroll:true});input?.setSelectionRange(at+text.length,at+text.length)});return true;
  };
  typeIntoBox=type;return()=>{if(typeIntoBox===type)typeIntoBox=null};
 },[]);
 React.useLayoutEffect(()=>{
  const form=root.current?.closest('form');if(!menuOpen||!form){setBox(null);return}
  const place=()=>{const rect=form.getBoundingClientRect(),view=window.visualViewport,top=view?.offsetTop||0,above=rect.top-top-16,below=top+(view?.height||innerHeight)-rect.bottom-16,up=above>=120||above>=below;setBox({left:rect.left,width:rect.width,maxHeight:Math.max(90,Math.min(380,up?above:below)),...(up?{bottom:innerHeight-rect.top+8}:{top:rect.bottom+8})})};
  place();const observer=new ResizeObserver(place);observer.observe(form);
  const targets=[[window,'resize'],[window,'scroll'],[window.visualViewport,'resize'],[window.visualViewport,'scroll']];targets.forEach(([target,name])=>target?.addEventListener(name,place,true));
  return()=>{observer.disconnect();targets.forEach(([target,name])=>target?.removeEventListener(name,place,true))};
 },[menuOpen]);
 const pick=item=>{const name=active,next=visible.find(option=>option.name!==name&&option.required&&empty(option));write(name,item.value,item.shown||item.label);focus(next?.name||name)};
 const add=option=>{setAdded(now=>[...now,option.name]);setMoreOpen(false);requestAnimationFrame(()=>focus(option.name))};
 const remove=name=>{const at=visible.findIndex(option=>option.name===name),next=visible[at-1]||visible[at+1];setAdded(now=>now.filter(item=>item!==name));write(name,'');if(next)focus(next.name);else setActive(null)};
 const openMore=()=>{setActive(null);setMoreOpen(true);requestAnimationFrame(()=>requestAnimationFrame(()=>menu.current?.querySelector('button')?.focus({preventScroll:true})))};
 const key=(event,option)=>{
  if(event.nativeEvent.isComposing)return;
  const at=visible.indexOf(option),input=event.currentTarget,move=step=>{const next=visible[at+step];if(!next)return false;event.preventDefault();focus(next.name);return true};
  if(event.key==='Escape'){event.preventDefault();event.stopPropagation();if(candidates.length)setDismissed(true);else onCancel();return}
  if(candidates.length&&['ArrowDown','ArrowUp'].includes(event.key)){event.preventDefault();setIndex(now=>(now+(event.key==='ArrowDown'?1:candidates.length-1))%candidates.length);return}
  if(event.key==='Enter'||event.key==='Tab'&&!event.shiftKey&&candidates.length&&!empty(option)){
   event.preventDefault();event.stopPropagation();if(event.repeat)return;
   // An optional box left empty does not hold up the command.
   if(candidates.length&&(option.required||!empty(option)))pick(candidates[index]||candidates[0]);else root.current.closest('form')?.requestSubmit();
   return;
  }
  if(event.key==='Tab'&&!event.shiftKey&&!visible[at+1]&&available.length){event.preventDefault();openMore();return}
  const start=input.selectionStart===0&&input.selectionEnd===0,end=input.selectionStart===input.value.length&&input.selectionEnd===input.value.length;
  if(event.key==='ArrowLeft'&&start)move(-1);
  if(event.key==='ArrowRight'&&end)move(1);
  if(event.key==='Backspace'&&!input.value&&!event.repeat){if(!option.required){event.preventDefault();remove(option.name)}else if(!move(-1)&&visible.every(empty)){event.preventDefault();onCancel()}}
 };
 const menuKey=event=>{
  const items=[...menu.current.querySelectorAll('button')],at=items.indexOf(document.activeElement);
  if(['ArrowDown','ArrowUp'].includes(event.key)){event.preventDefault();items[(at+(event.key==='ArrowDown'?1:items.length-1))%items.length]?.focus()}
  if(event.key==='Escape'||event.key==='Tab'){event.preventDefault();event.stopPropagation();setMoreOpen(false);focus(last.current||visible[0]?.name)}
 };
 return <><header className="command-head"><b>{focused?.name||'/'+command.displayName}</b><span>{focused?.description||command.description}</span>{focused&&!focused.required&&<small>Optional</small>}<button type="button" aria-label="Cancel command" title="Cancel" onClick={onCancel}><X/></button></header>
 <div className="command-fields" ref={root} role="group" aria-label={`Options for /${command.displayName}`}>
  <span className="command-app" title={command.applicationName||undefined}>{command.applicationIconUrl?<img src={command.applicationIconUrl} alt=""/>:<Slash/>}</span>
  <div className="command-row"><b className="command-path">/{command.displayName}</b>{visible.map(option=>{
   const text=textOf(option.name),on=active===option.name,number=['integer','number'].includes(option.type);
   return <label className={`command-box${on?' focused':option.required&&empty(option)?' missing':''}`} key={option.name}><span>{option.name}</span><span className={`command-value${labels[option.name]&&option.type!=='boolean'&&!option.choices&&!option.autocomplete?' mention':''}`}><i aria-hidden="true">{text}</i><input ref={element=>element?inputs.current.set(option.name,element):inputs.current.delete(option.name)} value={text} autoComplete="off" spellCheck={false} role="combobox" aria-autocomplete="list" aria-expanded={on&&candidates.length>0} aria-controls={on&&candidates.length?menuId:undefined} aria-activedescendant={on&&candidates.length?menuId+'-'+index:undefined} aria-required={option.required} aria-label={`${option.name}: ${option.description}${option.required?'':' (optional)'}`} disabled={disabled} inputMode={number?'decimal':undefined} enterKeyHint={visible.some(item=>item!==option&&item.required&&empty(item))?'next':'send'} onFocus={()=>{last.current=option.name;setActive(option.name);setDismissed(false);setMoreOpen(false)}} onChange={event=>{setDismissed(false);write(option.name,event.target.value)}} onKeyDown={event=>key(event,option)}/></span></label>;
  })}{available.length>0&&<button type="button" className="command-more" disabled={disabled} aria-haspopup="menu" aria-expanded={moreOpen} onClick={()=>moreOpen?setMoreOpen(false):openMore()}>+{available.length} {visible.length?'more':'optional'}</button>}</div>
  <button type="submit" className="command-run" disabled={disabled} aria-label="Run command"><Send/></button>
 </div>
 {moreOpen&&box&&createPortal(<div ref={menu} className="command-menu" style={box} role="menu" aria-label="Optional boxes" onKeyDown={menuKey}><header>Optional</header>{available.map(option=><button type="button" role="menuitem" key={option.name} onClick={()=>add(option)}><b>{option.name}</b><small>{option.description}</small></button>)}</div>,document.body)}
 {!moreOpen&&candidates.length>0&&box&&createPortal(<div ref={menu} id={menuId} style={box} className="command-menu" role="listbox" aria-label={`Values for ${active}`}>{candidates.map((item,at)=><React.Fragment key={item.key}>{item.group!==candidates[at-1]?.group&&<header>{item.group}</header>}<button type="button" role="option" id={menuId+'-'+at} aria-selected={index===at} onMouseDown={event=>event.preventDefault()} onPointerMove={()=>setIndex(at)} onClick={()=>pick(item)}>{item.member?Avatar&&<Avatar user={item.member} className="command-person" presence/>:item.channel?item.channel.kind==='voice'?<Volume2/>:<Hash/>:item.role?<RoleMark role={item.role} colour={item.role.color||'#99aab5'}/>:null}<b>{item.label}</b>{item.detail&&<small>{item.detail}</small>}</button></React.Fragment>)}</div>,document.body)}</>;
}
