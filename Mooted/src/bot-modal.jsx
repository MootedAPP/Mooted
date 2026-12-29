// Modals opened by bots (mounted once for the whole app): text, menus, radio groups, checkboxes and short notes.
import React from 'react';
import {createPortal} from 'react-dom';
import {Check,X} from 'lucide-react';
import MessageMarkdown from './message-markdown.jsx';
import {ComponentSelect,EmojiLabel,MENU_TYPES,startingValues} from './bot-menus.jsx';
import {validateModalSubmission} from './message-components.js';
import {EmojiFieldButton} from './emoji-field-button.jsx';

const partsOf=modal=>modal.components.map(part=>part.type===18?{input:part.component,label:part.label,description:part.description}:part.type===1?{input:part.components[0],label:part.components[0].label}:{text:part.content});
const starting=input=>input.type===4?input.value||'':input.type===23?input.default:input.type===21?input.options.find(option=>option.default)?.value??null:startingValues(input);

function Choices({input,id,labelId,describedBy,value,onChange}){
 const radio=input.type===21,on=item=>radio?value===item:value.includes(item);
 const pick=item=>radio?onChange(value===item&&!input.required?null:item):onChange(on(item)?value.filter(other=>other!==item):value.length>=input.max_values?value:[...value,item]);
 const move=(event,at)=>{const step={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[event.key];if(!radio||!step)return;event.preventDefault();const next=(at+step+input.options.length)%input.options.length;onChange(input.options[next].value);event.currentTarget.parentElement.children[next].focus()};
 return <div className="bot-choices" id={id} role={radio?'radiogroup':'group'} aria-labelledby={labelId} aria-describedby={describedBy}>{input.options.map((option,at)=><button type="button" key={option.value} role={radio?'radio':'checkbox'} aria-checked={on(option.value)} onClick={()=>pick(option.value)} onKeyDown={event=>move(event,at)}>
  <i className={radio?'round':''}>{on(option.value)&&(radio?<span/>:<Check/>)}</i><EmojiLabel emoji={option.emoji}/><span><b>{option.label}</b>{option.description&&<small>{option.description}</small>}</span>
 </button>)}</div>;
}

/** `open` is the `interaction-modal` event. `onSent` gets the ID of the submit interaction. */
export function BotModal({open,onClose,onSent,EmojiPicker}){
 const parts=React.useMemo(()=>partsOf(open.modal),[open]),[values,setValues]=React.useState(()=>Object.fromEntries(parts.filter(part=>part.input).map(({input})=>[input.custom_id,starting(input)])));
 const [error,setError]=React.useState(''),[busy,setBusy]=React.useState(false),panel=React.useRef(null),where=React.useMemo(()=>({interactionId:open.interactionId}),[open]);
 React.useEffect(()=>{const key=event=>{if(event.key==='Escape'&&!busy)onClose()};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[busy]);
 React.useEffect(()=>{if(!panel.current?.contains(document.activeElement))panel.current?.focus({preventScroll:true})},[]);
 const set=(name,next)=>{setError('');setValues(now=>({...now,[name]:typeof next==='function'?next(now[name]):next}))};
 const submit=async event=>{
  event.preventDefault();if(busy)return;
  try{validateModalSubmission(open.modal,values)}catch(problem){setError(problem.message);return}
  setBusy(true);setError('');
  try{
   const response=await fetch(`/api/interactions/${encodeURIComponent(open.interactionId)}/modal`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:values})}),data=await response.json().catch(()=>({}));
   if(!response.ok)throw Error(data.error||'This interaction failed');onSent(data.id);onClose();
  }catch(problem){setError(problem.message);setBusy(false)}
 };
 const field=({input,label,description},index)=>{
  const id='bot-modal-'+index,value=values[input.custom_id],labelId=id+'-label',describedBy=description?id+'-about':undefined;
  if(input.type===23)return <div className="bot-modal-field" key={index}><div className="bot-choices"><button type="button" id={id} role="checkbox" aria-checked={value} onClick={()=>set(input.custom_id,!value)}><i>{value&&<Check/>}</i><span><b>{label}</b>{description&&<small>{description}</small>}</span></button></div></div>;
  const text={id,value,placeholder:input.placeholder||'',maxLength:input.max_length,'aria-required':input.required,'aria-describedby':describedBy,autoFocus:index===0,onChange:event=>set(input.custom_id,event.target.value)};
  return <div className="bot-modal-field" key={index}>
   <label id={labelId} htmlFor={[21,22].includes(input.type)?undefined:id}>{label}{input.required&&<b aria-hidden="true">*</b>}</label>
   {description&&<p id={describedBy}>{description}</p>}
   {input.type===4?<div className={'bot-modal-input'+(input.emoji_button?' has-emoji':'')}>{input.style===2?<textarea rows={4} {...text}/>:<input type="text" {...text}/>}{input.emoji_button&&<EmojiFieldButton fieldId={id} popup=".bot-modal" Picker={EmojiPicker} label={`Add emoji to ${label}`} value={value} maxLength={input.max_length} onChange={next=>set(input.custom_id,next)}/>}</div>:MENU_TYPES.includes(input.type)?<ComponentSelect form component={input} where={where} id={id} describedBy={describedBy} value={value} onChange={next=>set(input.custom_id,next)}/>:<Choices {...{input,id,labelId,describedBy,value}} onChange={next=>set(input.custom_id,next)}/>}
   {input.type===4&&input.max_length<4000&&<small className="bot-modal-count">{value.length}/{input.max_length}</small>}
  </div>;
 };
 return createPortal(<div className="delete-channel-shade bot-modal-shade" onMouseDown={event=>event.target===event.currentTarget&&!busy&&onClose()}>
  <form ref={panel} tabIndex={-1} className="delete-channel-dialog bot-modal" role="dialog" aria-modal="true" aria-labelledby="bot-modal-title" onSubmit={submit} noValidate>
   <div className="bot-modal-head"><div><h2 id="bot-modal-title">{open.modal.title}</h2>
    {/* Bots choose every label, so the form always names the app that sent it. */}
    {open.app&&<p>From {open.app}</p>}</div><button type="button" aria-label="Close" onClick={onClose} disabled={busy}><X/></button></div>
   <div className="bot-modal-fields">{parts.map((part,index)=>part.input?field(part,index):<div className="bot-modal-text" key={index}><MessageMarkdown text={part.text}/></div>)}</div>
   {error&&<p className="bot-modal-error" role="alert">{error}</p>}
   <div className="bot-modal-foot"><button type="button" onClick={onClose} disabled={busy}>Cancel</button><button type="submit" className="bot-modal-submit" disabled={busy}>{busy?'Submitting…':'Submit'}</button></div>
  </form>
 </div>,document.body);
}
