import React from 'react';
import {messageEditKey} from './message-edit.js';
import {editStep,usesModifier} from './edit-last-message.js';
import {shortcutCombo} from './shortcuts.js';
import {CommunityComposerInput} from './community-composer-input.jsx';
import {TimestampButton} from './timestamp-editor.jsx';
import {ComposerLengthCounter} from './composer-limits.jsx';
import './message-editor.css';

// Arrow keys still move the cursor inside a long message: they only leave it from its first or last line.
function atEdge(editor,step){
 const selection=getSelection();if(!selection.rangeCount||!selection.isCollapsed)return false;
 const all=document.createRange();all.selectNodeContents(editor);
 const lines=[...all.getClientRects()].filter(box=>box.height),caret=selection.getRangeAt(0).getClientRects()[0];
 if(!lines.length)return true;
 if(!caret)return !editor.textContent.includes('\n')&&!editor.querySelector('br+*,br~br');
 const middle=(caret.top+caret.bottom)/2;
 return step<0?middle<=Math.min(...lines.map(box=>box.bottom)):middle>=Math.max(...lines.map(box=>box.top));
}

const phone=()=>matchMedia('(max-width:767px),(max-width:1023px) and (pointer:coarse)').matches;

// Editing uses the same input as the chat bar, so mentions, emojis and timestamps look the way they will in the message.
export function MessageEditor({value,onChange,original='',onSave,onCancel,className='',maxLength=4000,emojis,members,channels,roles,massMentions,onMove}){
 const [busy,setBusy]=React.useState(false),[error,setError]=React.useState('');
 const saving=React.useRef(false),form=React.useRef(null),input=React.useRef(null);
 const text=String(value??''),tooLong=text.length>maxLength;
 const submit=async event=>{event.preventDefault();event.stopPropagation();if(saving.current||tooLong)return;if(text===original){onCancel();return}saving.current=true;setBusy(true);setError('');try{await onSave(text)}catch(reason){setError(reason.message||'Could not save your message.')}finally{saving.current=false;setBusy(false)}};
 React.useEffect(()=>{
  const editor=input.current,range=document.createRange();
  editor.focus({preventScroll:true});range.selectNodeContents(editor);range.collapse(false);getSelection().removeAllRanges();getSelection().addRange(range);
  form.current.scrollIntoView({block:'nearest'});
  // Afterwards you can carry on typing in the chat bar.
  return()=>{if(!phone())setTimeout(()=>{if(document.activeElement===document.body)document.querySelector('form:is(.community-composer,.dm-composer) .community-composer-rich')?.focus({preventScroll:true})})};
 },[]);
 // The edit shortcuts go on to your older or newer message, unless this one has changes to lose.
 const move=event=>{
  const step=onMove&&!event.defaultPrevented&&!saving.current?editStep(event):0;if(!step)return;
  const modifier=usesModifier(shortcutCombo(event));if(!modifier&&(text!==original||!atEdge(input.current,step)))return;
  event.preventDefault();event.stopPropagation();
  if(text!==original){window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:'Save or cancel this edit first',tone:'warning'}}));return}
  if(onMove(step))onCancel();
 };
 return <form ref={form} className={'message-edit-editor '+className} onSubmit={submit} onClick={event=>event.stopPropagation()} onKeyDown={event=>{move(event);if(event.key==='Escape'&&!event.defaultPrevented)messageEditKey(event,{busy,cancel:onCancel})}}>
  <div className="message-edit-box" aria-busy={busy}>
   <CommunityComposerInput inputRef={input} value={text} onChange={next=>{setError('');onChange(next)}} placeholder="Edit message" disabled={busy} emojis={emojis} members={members} channels={channels} roles={roles} massMentions={massMentions}/>
   <ComposerLengthCounter value={text} limit={maxLength}/>
   <TimestampButton editorRef={input} value={text} onChange={onChange} disabled={busy}/>
  </div>
  {error&&<p className="message-edit-error" role="alert">{error}</p>}
  <div className="message-edit-controls"><small><kbd>Esc</kbd> to cancel<i aria-hidden="true">·</i><kbd>Enter</kbd> to save</small><button type="button" disabled={busy} onClick={onCancel}>Cancel</button><button type="submit" disabled={busy||tooLong} className="message-edit-save">{busy?'Saving…':'Save'}</button></div>
 </form>;
}
