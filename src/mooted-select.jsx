import React from 'react';
import {createPortal} from 'react-dom';
import {Check,ChevronDown} from 'lucide-react';
import {prefersReducedMotion} from './motion-preference.js';
import './dropdowns.css';

const text=node=>typeof node==='string'||typeof node==='number'?String(node):Array.isArray(node)?node.map(text).join(''):node?.props?text(node.props.children):'';
// A modal dialog or a full-screen element covers everything outside it, so the menu has to open inside it.
const menuHost=trigger=>{
  const full=document.fullscreenElement;
  return trigger?.closest('dialog[open]')||(full?.contains(trigger)?full:null)||document.body;
};

/** Mooted's dropdown. Takes the same options, value and onChange as a plain <select>. */
export function MootedSelect({children,value,defaultValue,onChange,disabled,required,name,className="",ariaLabel,'aria-label':label,autoComplete,...rest}){
  const triggerRef=React.useRef(null),menuRef=React.useRef(null),typed=React.useRef({text:'',at:0});
  const listId=React.useId();
  const controlled=value!==undefined,[internal,setInternal]=React.useState(defaultValue);
  const [open,setOpen]=React.useState(false),[box,setBox]=React.useState(null),[active,setActive]=React.useState(0);
  const collectOptions=nodes=>React.Children.toArray(nodes).flatMap(child=>{if(!React.isValidElement(child))return[];if(child.type==="option")return[{value:child.props.value??text(child.props.children),label:child.props.children,disabled:Boolean(child.props.disabled)}];return collectOptions(child.props.children)});
  const options=collectOptions(children);
  const selectedValue=controlled?value:internal??options[0]?.value??"";
  const selectedIndex=Math.max(0,options.findIndex(option=>String(option.value)===String(selectedValue))),selected=options[selectedIndex];
  const position=()=>{
    const rect=triggerRef.current?.getBoundingClientRect();if(!rect)return;
    const row=matchMedia('(pointer:coarse)').matches?44:32,height=Math.min(320,options.length*row+12);
    const below=window.innerHeight-rect.bottom-12,above=rect.top-12,up=below<Math.min(height,180)&&above>below;
    const width=Math.min(Math.max(rect.width,140),window.innerWidth-16);
    setBox({left:Math.max(8,Math.min(rect.left,window.innerWidth-width-8)),width,maxHeight:Math.max(96,Math.min(320,up?above:below)),...(up?{bottom:window.innerHeight-rect.top+5}:{top:rect.bottom+5}),up});
  };
  React.useEffect(()=>{
    if(!open)return;
    setActive(selectedIndex);
    const close=event=>{if(!triggerRef.current?.contains(event.target)&&!menuRef.current?.contains(event.target))setOpen(false)};
    const reposition=event=>{if(event.type==="scroll"&&menuRef.current?.contains(event.target))return;setOpen(false)};
    document.addEventListener("mousedown",close,true);window.addEventListener("resize",reposition);window.addEventListener("scroll",reposition,true);
    return()=>{document.removeEventListener("mousedown",close,true);window.removeEventListener("resize",reposition);window.removeEventListener("scroll",reposition,true)};
  },[open,selectedIndex]);
  React.useLayoutEffect(()=>{
    if(open&&!prefersReducedMotion())menuRef.current?.animate?.([{opacity:0,transform:`translateY(${box?.up?4:-4}px)`},{opacity:1,transform:'none'}],{duration:110,easing:'ease-out'});
  },[open]);
  React.useEffect(()=>{if(open)menuRef.current?.querySelectorAll('[role="option"]')[active]?.scrollIntoView({block:"nearest"})},[open,active]);
  const choose=option=>{
    if(!option||option.disabled)return;
    setOpen(false);triggerRef.current?.focus();
    if(String(option.value)===String(selectedValue))return;
    if(!controlled)setInternal(option.value);
    const target={value:String(option.value),name};onChange?.({target,currentTarget:target});
  };
  const show=()=>{position();setOpen(true)};
  const step=(from,by)=>{let next=from;do next=(next+by+options.length)%options.length;while(options[next]?.disabled&&next!==from);return next};
  // Typing letters jumps to the option that starts with them, like a plain dropdown.
  const find=key=>{
    const now=Date.now();typed.current={text:(now-typed.current.at<700?typed.current.text:'')+key.toLowerCase(),at:now};
    return options.findIndex(option=>!option.disabled&&text(option.label).toLowerCase().startsWith(typed.current.text));
  };
  const keyDown=event=>{
    if(disabled||!options.length)return;
    const letter=event.key.length===1&&event.key!==' '&&!event.ctrlKey&&!event.metaKey&&!event.altKey;
    if(!open){
      if(["Enter"," ","ArrowDown","ArrowUp"].includes(event.key)){event.preventDefault();show()}
      else if(letter){const index=find(event.key);if(index>=0)choose(options[index])}
      return;
    }
    if(event.key==="Escape"){event.preventDefault();event.stopPropagation();setOpen(false)}
    else if(event.key==="Tab")setOpen(false);
    else if(event.key==="ArrowDown"||event.key==="ArrowUp"){event.preventDefault();setActive(step(active,event.key==="ArrowDown"?1:-1))}
    else if(event.key==="Home"){event.preventDefault();setActive(step(options.length-1,1))}
    else if(event.key==="End"){event.preventDefault();setActive(step(0,-1))}
    else if(event.key==="Enter"||event.key===" "){event.preventDefault();choose(options[active])}
    else if(letter){const index=find(event.key);if(index>=0)setActive(index)}
  };
  return <>
    <button {...rest} ref={triggerRef} type="button" className={`mooted-select ${className}`} data-empty={String(selectedValue)===""||undefined} aria-label={ariaLabel||label} aria-haspopup="listbox" aria-expanded={open} aria-controls={open?listId:undefined} aria-activedescendant={open?`${listId}-${active}`:undefined} aria-required={required||undefined} disabled={disabled} onClick={()=>open?setOpen(false):show()} onKeyDown={keyDown}><span>{selected?.label??"Select"}</span><ChevronDown aria-hidden="true"/></button>
    {name&&<input type="hidden" name={name} value={selectedValue}/>}
    {open&&box&&createPortal(<div ref={menuRef} id={listId} className="mooted-select-menu" role="listbox" aria-label={ariaLabel||label} style={{left:box.left,top:box.top??'auto',bottom:box.bottom??'auto',width:box.width,maxHeight:box.maxHeight}} onClick={event=>event.stopPropagation()}>{options.map((option,index)=><button type="button" role="option" id={`${listId}-${index}`} tabIndex={-1} aria-selected={index===selectedIndex} className={`mooted-select-option ${index===selectedIndex?"selected ":""}${index===active?"active":""}`} disabled={option.disabled} key={`${option.value}-${index}`} onMouseEnter={()=>setActive(index)} onClick={()=>choose(option)}><Check aria-hidden="true"/><span>{option.label}</span></button>)}</div>,menuHost(triggerRef.current))}
  </>;
}
