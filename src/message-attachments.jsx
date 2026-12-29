import React from 'react';
import AttachmentDraft from './attachment-draft.jsx';
import {ChatMedia} from './chat-video.jsx';
export const attachmentItems=draft=>draft?(draft.items||[draft]):[];
export function appendAttachment(current,file){
 const items=attachmentItems(current);
 if(items.length>=10)return current;
 const item={file,name:file.name||'image.png',url:URL.createObjectURL(file)};
 const next=[...items,item];return {...next[0],items:next};
}
export function useAttachmentCleanup(draft){
 const urls=React.useRef(new Set());
 React.useEffect(()=>{const next=new Set(attachmentItems(draft).map(item=>item.url));for(const url of urls.current)if(!next.has(url))URL.revokeObjectURL(url);urls.current=next},[draft]);
 React.useEffect(()=>()=>{for(const url of urls.current)URL.revokeObjectURL(url)},[]);
}
export function AttachmentDrafts({draft,onChange,onPreview}){
 return <div className="attachment-draft-list">{attachmentItems(draft).map((item,index)=><AttachmentDraft key={item.url} attachment={item} onPreview={()=>onPreview(item.url)} onRename={name=>onChange(current=>{const items=attachmentItems(current).map((entry,i)=>i===index?{...entry,name}:entry);return {...items[0],items}})} onRemove={()=>onChange(current=>{const items=attachmentItems(current).filter(entry=>entry.url!==item.url);return items.length?{...items[0],items}:null})}/>)}</div>;
}
export function messageAttachmentUrls(message){
 try{const urls=JSON.parse(message.attachmentsJson||'[]');if(Array.isArray(urls)&&urls.length)return urls.filter(url=>typeof url==='string')}catch{}
 return message.imageUrl?[message.imageUrl]:[];
}

export function ExtraMessageAttachments({message,onPreview}){return messageAttachmentUrls(message).slice(1).map(url=><div className="chat-image-attachment" key={url}><ChatMedia className="community-message-image" src={url} alt="Message attachment" onClick={event=>{event.stopPropagation();onPreview(url)}}/></div>)}
