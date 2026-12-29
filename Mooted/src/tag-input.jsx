// Tags as small removable pills: type one, then press Enter or comma.
import React from 'react';
import {X} from 'lucide-react';

export function TagInput({tags,onChange,max=5,placeholder,label='Tags'}){
 const [text,setText]=React.useState(''),input=React.useRef(null);
 const add=value=>{
  const next=[...tags];
  for(const tag of value.split(',').map(item=>item.trim().slice(0,32)).filter(Boolean))if(next.length<max&&!next.some(item=>item.toLowerCase()===tag.toLowerCase()))next.push(tag);
  if(next.length!==tags.length)onChange(next);
  setText('');
 };
 return <div className="tag-input" onClick={event=>{if(event.target===event.currentTarget)input.current?.focus()}}>
  {tags.map(tag=><span key={tag}>{tag}<button type="button" aria-label={'Remove '+tag} onClick={()=>{onChange(tags.filter(item=>item!==tag));input.current?.focus()}}><X/></button></span>)}
  <input ref={input} aria-label={label} value={text} maxLength={180} placeholder={tags.length?tags.length>=max?'':'Add another':placeholder} readOnly={tags.length>=max}
   onChange={event=>event.target.value.includes(',')?add(event.target.value):setText(event.target.value)} onBlur={()=>text.trim()&&add(text)}
   onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();add(text)}else if(event.key==='Backspace'&&!text&&tags.length)onChange(tags.slice(0,-1))}}/>
 </div>;
}
