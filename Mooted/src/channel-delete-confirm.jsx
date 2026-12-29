import React from 'react';
import {createRoot} from 'react-dom/client';
import {X} from 'lucide-react';
import './channel-delete-confirm.css';

function DeleteConfirm({title,text,action=title,safe=false,onResolve}){
 const cancel=React.useRef(null),id=React.useId();
 React.useEffect(()=>{
  cancel.current?.focus();
  const key=event=>{
   if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();onResolve(false)}
   if(event.key==='Tab'){
    const buttons=[...cancel.current.closest('section').querySelectorAll('button')];
    if(event.shiftKey&&document.activeElement===buttons[0]){event.preventDefault();buttons.at(-1).focus()}
    else if(!event.shiftKey&&document.activeElement===buttons.at(-1)){event.preventDefault();buttons[0].focus()}
   }
  };
  window.addEventListener('keydown',key,true);return()=>window.removeEventListener('keydown',key,true);
 },[onResolve]);
 return <div className="delete-channel-shade channel-delete-confirm-shade" onMouseDown={event=>{if(event.target===event.currentTarget)onResolve(false)}}><section className="delete-channel-dialog channel-delete-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby={id} aria-describedby={`${id}-description`}><header><h2 id={id}>{title}</h2><button type="button" aria-label="Close" onClick={()=>onResolve(false)}><X/></button></header><p id={`${id}-description`}>{text}</p><footer><button ref={cancel} type="button" onClick={()=>onResolve(false)}>Cancel</button><button type="button" className={safe?"primary":"danger"} onClick={()=>onResolve(true)}>{action}</button></footer></section></div>;
}

// The confirmation outlives the context menu that opened it.
export const confirmChannelDeletion=channel=>confirmDeletion({title:'Delete channel',text:<>Are you sure you want to delete the channel <b>“{channel.name}”</b>? Its messages will be permanently deleted.</>});
// `channels` is how many channels the category holds; the server keeps them, without a category.
export const confirmCategoryDeletion=(name,channels,inside=0)=>confirmDeletion({title:'Delete category',text:<>Are you sure you want to delete the category <b>“{name}”</b>? {!channels?'It has no channels inside.':channels===1?'The channel inside will be moved to the top of the channel list.':`The ${channels} channels inside will be moved to the top of the channel list.`}{inside>0&&(inside===1?' The category inside will stay, on its own.':` The ${inside} categories inside will stay, on their own.`)}</>});
// Asks first, then deletes. Resolves to true once the category is gone.
export async function deleteCategory(category,channels,inside=0){
 if(!await confirmCategoryDeletion(category.name,channels,inside))return false;
 const response=await fetch(`/api/categories/${category.id}`,{method:'DELETE'}).catch(()=>null);
 if(response?.ok)return true;
 const data=await response?.json().catch(()=>null);
 window.dispatchEvent(new CustomEvent('mooted-toast',{detail:{title:'Could not delete the category',message:data?.error||'Check your connection and try again.',tone:'warning'}}));
 return false;
}
// The same dialog for a choice that destroys nothing.
export const confirmAction=options=>confirmDeletion({...options,safe:true});
export function confirmDeletion({title,text,action,safe}){
 return new Promise(resolve=>{
  const previous=document.activeElement,host=document.createElement('div');host.className='channel-delete-confirm-layer';document.body.append(host);
  const root=createRoot(host);let resolved=false;
  const finish=value=>{if(resolved)return;resolved=true;root.unmount();host.remove();if(previous?.isConnected)previous.focus();resolve(value)};
  root.render(<DeleteConfirm title={title} text={text} action={action} safe={safe} onResolve={finish}/>);
 });
}
