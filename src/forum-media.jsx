import {ChatMedia} from './chat-video.jsx';
import './forum-media-preview.css';
import React from 'react';
import {CHAT_MEDIA_ACCEPT,chatMediaError,isVideoMedia,isPdfMedia,isMp3Media} from './chat-media.js';
import {Image,X,Play,FileText,Music} from 'lucide-react';
// `file` is passed when the form also takes pasted files, so both show the same one.
export function ForumMedia({fileRef,compact=false,onChange,user,file:given}){
 const input=React.useRef(null),[chosen,setFile]=React.useState(fileRef.current||null),[error,setError]=React.useState(''),file=given===undefined?chosen:given;
 return <div className={`forum-media-control${compact?' compact':''}`}><input hidden type="file" ref={input} accept={CHAT_MEDIA_ACCEPT} onChange={event=>{const selected=event.target.files[0];event.target.value='';if(!selected)return;const mediaError=chatMediaError(selected,user);if(mediaError){setError(mediaError);return}fileRef.current=selected;setFile(selected);onChange?.(selected);setError('')}}/><button type="button" title="Add media" aria-label="Add media" onClick={()=>input.current?.click()}><Image/>{!compact&&'Add Media'}</button>{file&&<span>{file.name}<button type="button" aria-label="Remove attachment" onClick={()=>{fileRef.current=null;setFile(null);onChange?.(null)}}><X/></button></span>}{error&&<small role="alert">{error}</small>}</div>
}

// Cards show compact attachment previews; playback belongs inside the opened post.
export function ForumCardMedia({src}){
 if(isVideoMedia(src))return <span className="forum-card-image forum-card-media-preview" aria-label="Video attachment"><video src={src} muted playsInline preload="metadata" tabIndex={-1} aria-hidden="true"/><span className="forum-card-media-label"><Play fill="currentColor"/>Video</span></span>;
 if(isPdfMedia(src)||isMp3Media(src))return <span className="forum-card-image forum-card-media-preview forum-card-file-preview" aria-label={isPdfMedia(src)?'PDF attachment':'Audio attachment'}>{isPdfMedia(src)?<FileText/>:<Music/>}<span>{isPdfMedia(src)?'PDF':'Audio'}</span></span>;
 return <ChatMedia className="forum-card-image" src={src} alt="Post attachment"/>;
}
