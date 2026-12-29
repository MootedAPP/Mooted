import React from 'react';
import {createPortal} from 'react-dom';
import {Check,ChevronDown,Search} from 'lucide-react';
import {LANGUAGES} from './i18n.js';

// English names shown next to each native name ("Deutsch · German"). Language names stay
// untranslated (translate="no"), so the list reads the same in every interface language.
const ENGLISH_NAMES={
 'en-GB':'United Kingdom','en-US':'United States',cs:'Czech',da:'Danish',de:'German',es:'Spanish',fr:'French',it:'Italian',
 nl:'Dutch',nb:'Norwegian',pl:'Polish','pt-PT':'Portuguese (Portugal)','pt-BR':'Portuguese (Brazil)',ro:'Romanian',sv:'Swedish',
 el:'Greek',ru:'Russian',uk:'Ukrainian',ar:'Arabic',hi:'Hindi','zh-CN':'Chinese (Simplified)',ja:'Japanese',
};
const OPTIONS=LANGUAGES.map(([value,code,flag])=>({value,code,flag,english:ENGLISH_NAMES[code]||''}));
const fold=text=>String(text||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const matches=(option,query)=>!query||[option.value,option.english,option.code].some(text=>fold(text).includes(query));

export function LanguagePicker({value,onChange,disabled}){
 const triggerRef=React.useRef(null),menuRef=React.useRef(null),searchRef=React.useRef(null),listRef=React.useRef(null);
 const id=React.useId().replace(/:/g,'');
 const [open,setOpen]=React.useState(false),[box,setBox]=React.useState(null),[query,setQuery]=React.useState(''),[active,setActive]=React.useState(0);
 const selected=OPTIONS.find(option=>option.value===value)||OPTIONS[0];
 const folded=fold(query.trim()),visible=OPTIONS.filter(option=>matches(option,folded));

 const position=React.useCallback(()=>{
  const rect=triggerRef.current?.getBoundingClientRect();if(!rect)return;
  const margin=12,below=window.innerHeight-rect.bottom-margin,above=rect.top-margin;
  const ideal=Math.min(420,OPTIONS.length*44+64),placeAbove=below<Math.min(ideal,260)&&above>below;
  const height=Math.max(160,Math.min(ideal,placeAbove?above:below));
  const width=Math.min(Math.max(rect.width,280),window.innerWidth-16),left=Math.max(8,Math.min(rect.left,window.innerWidth-width-8));
  setBox({left,width,maxHeight:height,...(placeAbove?{bottom:window.innerHeight-rect.top+6}:{top:rect.bottom+6})});
 },[]);
 const close=React.useCallback((refocus=true)=>{setOpen(false);setQuery('');if(refocus)triggerRef.current?.focus()},[]);
 const openMenu=()=>{if(disabled)return;position();setActive(Math.max(0,OPTIONS.indexOf(selected)));setOpen(true)};

 React.useEffect(()=>{
  if(!open)return;
  const outside=event=>{if(!triggerRef.current?.contains(event.target)&&!menuRef.current?.contains(event.target))close(false)};
  // Follow the trigger rather than close: on phones the on-screen keyboard resizes/scrolls the viewport.
  const scrolled=event=>{if(!menuRef.current?.contains(event.target))position()};
  const resized=()=>position();
  document.addEventListener('mousedown',outside);window.addEventListener('scroll',scrolled,true);window.addEventListener('resize',resized);
  // Type-to-filter straight away with a mouse/keyboard; on touch screens don't pop the keyboard up.
  if(window.matchMedia?.('(pointer:fine)').matches!==false)searchRef.current?.focus({preventScroll:true});else menuRef.current?.focus({preventScroll:true});
  return()=>{document.removeEventListener('mousedown',outside);window.removeEventListener('scroll',scrolled,true);window.removeEventListener('resize',resized)};
 },[open,close,position]);
 React.useEffect(()=>{if(open)listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({block:'nearest'})},[open,active]);
 React.useEffect(()=>{setActive(0)},[query]);

 const choose=option=>{if(!option)return;if(option.value!==value)onChange?.(option.value);close()};
 const triggerKey=event=>{if(['ArrowDown','ArrowUp','Enter',' '].includes(event.key)){event.preventDefault();if(open)close(false);else openMenu()}};
 const menuKey=event=>{
  if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close();return}
  if(event.key==='Tab'){close(false);return}
  if(!visible.length)return;
  if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();setActive(current=>(current+(event.key==='ArrowDown'?1:-1)+visible.length)%visible.length)}
  else if(event.key==='Home'||event.key==='End'){event.preventDefault();setActive(event.key==='Home'?0:visible.length-1)}
  else if(event.key==='Enter'){event.preventDefault();choose(visible[active])}
 };
 const flag=option=><img className="language-picker-flag" src={`/flags/${option.flag}.svg`} alt="" draggable="false"/>;

 return <>
  <button ref={triggerRef} type="button" className="language-picker-trigger" aria-label="Language" aria-haspopup="listbox" aria-expanded={open} aria-controls={open?`${id}-list`:undefined} disabled={disabled} onClick={()=>open?close(false):openMenu()} onKeyDown={triggerKey}>
   {flag(selected)}<span className="language-picker-name" translate="no">{selected.value}</span><ChevronDown className="language-picker-chevron" aria-hidden="true"/>
  </button>
  {open&&box&&createPortal(<div ref={menuRef} className="language-picker-menu" style={box} tabIndex={-1} onKeyDown={menuKey}>
   <label className="language-picker-search"><Search aria-hidden="true"/><input ref={searchRef} type="text" role="combobox" aria-expanded="true" aria-controls={`${id}-list`} aria-activedescendant={visible[active]?`${id}-${visible[active].code}`:undefined} aria-autocomplete="list" placeholder="Search languages" value={query} onChange={event=>setQuery(event.target.value)} autoComplete="off" spellCheck="false"/></label>
   <div ref={listRef} id={`${id}-list`} className="language-picker-list" role="listbox" aria-label="Language" translate="no">
    {visible.map((option,index)=>{const isSelected=option.value===selected.value;return <div id={`${id}-${option.code}`} key={option.code} data-index={index} role="option" aria-selected={isSelected} className={`language-picker-option${isSelected?' selected':''}${index===active?' active':''}`} onMouseMove={()=>{if(index!==active)setActive(index)}} onMouseDown={event=>event.preventDefault()} onClick={()=>choose(option)}>
     {flag(option)}<span className="language-picker-label"><b lang={option.code}>{option.value}</b>{option.english&&<small>{option.english}</small>}</span>{isSelected&&<Check className="language-picker-check" aria-hidden="true"/>}
    </div>})}
   </div>
   {!visible.length&&<p className="language-picker-empty">No languages found</p>}
  </div>,document.body)}
 </>;
}
