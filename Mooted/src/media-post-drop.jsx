import React from 'react';
import {ImagePlus,X,Play} from 'lucide-react';
import {CHAT_MEDIA_TYPES,chatMediaError,chatMediaType} from './chat-media.js';
import './media-channel.css';

// Media channels only take images and videos.
export const MEDIA_POST_ACCEPT=Object.keys(CHAT_MEDIA_TYPES).filter(type=>/^(image|video)\//.test(type)).join(',');
export const isMediaPostFile=file=>/^(image|video)\//.test(chatMediaType(file?.type,file?.name)||file?.type||'');

// Drop zone + preview at the top of a media post: click or drag an image/video in, see it, remove it.
export function MediaPostDrop({fileRef,file,onChange,user,disabled=false}){
 const input=React.useRef(null),[error,setError]=React.useState(''),[dragging,setDragging]=React.useState(false);
 const url=React.useMemo(()=>file?URL.createObjectURL(file):'',[file]);
 React.useEffect(()=>()=>{if(url)URL.revokeObjectURL(url)},[url]);
 const choose=selected=>{if(!selected)return;if(!isMediaPostFile(selected)){setError('Media posts take an image (PNG, JPG, WebP, GIF) or a video (MP4, WebM, MOV).');return}const problem=chatMediaError(selected,user);if(problem){setError(problem);return}setError('');fileRef.current=selected;onChange(selected)};
 const clear=()=>{fileRef.current=null;onChange(null)};
 const video=file&&String(file.type).startsWith('video/');
 return <div className="media-post-drop-wrap">
  <input hidden className="media-post-file-input" style={{display:"none"}} type="file" ref={input} accept={MEDIA_POST_ACCEPT} onChange={event=>{choose(event.target.files[0]);event.target.value=''}}/>
  {file?<div className="media-post-preview">{video?<><video src={url} muted playsInline preload="metadata"/><span className="media-post-preview-badge"><Play fill="currentColor"/>Video</span></>:<img src={url} alt=""/>}
    <button type="button" className="media-post-remove" aria-label="Remove media" disabled={disabled} onClick={clear}><X/></button>
    <span className="media-post-name">{file.name}</span></div>
  :<button type="button" className={`media-post-drop${dragging?' dragging':''}`} disabled={disabled} onClick={()=>input.current?.click()}
     onDragOver={event=>{event.preventDefault();setDragging(true)}} onDragLeave={()=>setDragging(false)} onDrop={event=>{event.preventDefault();setDragging(false);choose(event.dataTransfer.files[0])}}>
    <ImagePlus aria-hidden="true"/><b>Add an image or video</b><small>Drag it here or click to choose</small></button>}
  {error&&<small className="media-post-error" role="alert">{error}</small>}
 </div>;
}
