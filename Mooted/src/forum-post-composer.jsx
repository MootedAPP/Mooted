import React from 'react';
import {X,Tag,Smile,MessageCircle} from 'lucide-react';
import {ForumMedia} from './forum-media.jsx';
import {MediaPostDrop,isMediaPostFile} from './media-post-drop.jsx';
import {chatMediaError} from './chat-media.js';
import {acceptChatFiles} from './chat-file-drop.js';
// media: a media channel post (an image or video is required; title and caption are optional).
export function ForumPostComposer({initialTitle='',tags=[],requireTag=false,fileRef,onCreate,onClose,error,EmojiPanel,emojiGroups=[],communityId,user,media=false,memory={}}){
 const draft=memory.compose;
 const [title,setTitle]=React.useState(draft?.title??initialTitle),[content,setContent]=React.useState(draft?.content||''),[selected,setSelected]=React.useState(draft?.selected||[]),[file,setFile]=React.useState(draft?.file||null),[emojiOpen,setEmojiOpen]=React.useState(false),[busy,setBusy]=React.useState(false),[pasteError,setPasteError]=React.useState('');
 // Pasting a picture or another file attaches it. Copied text, even with a picture beside it, pastes as text.
 const paste=event=>{const pasted=event.clipboardData.files[0];if(!pasted||busy||event.clipboardData.getData('text/plain'))return;event.preventDefault();take(pasted)};
 const take=pasted=>{const problem=media&&!isMediaPostFile(pasted)?'Media posts take an image or a video.':chatMediaError(pasted,user);setPasteError(problem);if(!problem){fileRef.current=pasted;setFile(pasted)}};
 const attach=next=>{setPasteError('');setFile(next)};
 const textarea=React.useRef(null),fileDrop=React.useRef(null);
 React.useLayoutEffect(()=>{fileDrop.current={node:textarea.current,disabled:busy,add:take}});
 React.useEffect(()=>acceptChatFiles(fileDrop),[]);
 React.useEffect(()=>{memory.compose={title,content,selected,file}},[memory,title,content,selected,file]);
 React.useEffect(()=>{if(!emojiOpen)return;const close=event=>{if(event.type==='keydown'&&event.key!=='Escape')return;if(event.type!=='keydown'&&event.target.closest('.forum-create-emoji-wrap'))return;setEmojiOpen(false)};document.addEventListener('mousedown',close);window.addEventListener('keydown',close);return()=>{document.removeEventListener('mousedown',close);window.removeEventListener('keydown',close)}},[emojiOpen]);
 const valid=(media?Boolean(file):title.trim()&&(content.trim()||file))&&(!requireTag||selected.length);
 return <form className={`forum-create forum-inline-form forum-post-composer${media?' media-post-composer':''}`} onPaste={paste} onSubmit={async event=>{event.preventDefault();if(!valid||busy)return;setBusy(true);try{await onCreate(event)}finally{setBusy(false)}}}>
   <div className="forum-post-compose-body"><button type="button" className="forum-compose-close" aria-label="Cancel post" disabled={busy} onClick={()=>{fileRef.current=null;onClose()}}><X/></button><div className="forum-compose-fields">{media&&<MediaPostDrop user={user} fileRef={fileRef} file={file} onChange={attach} disabled={busy}/>}<input aria-label="Post title" name="title" autoFocus={!media} required={!media} maxLength="100" value={title} onChange={event=>setTitle(event.target.value)} placeholder={media?'Title (optional)':'Title'} disabled={busy}/><textarea aria-label="Post message" ref={textarea} name="content" maxLength="4000" value={content} onChange={event=>setContent(event.target.value)} placeholder={media?'Add a caption… (optional)':'Enter a message…'} disabled={busy}/></div>{!media&&<div className="forum-compose-media"><ForumMedia user={user} fileRef={fileRef} file={file} onChange={attach} compact/></div>}</div>
   {!(media&&!tags.length)&&<fieldset className="forum-compose-tags"><legend>{requireTag?'Tags · choose at least one':'Tags · optional'}</legend><Tag/>{tags.length?tags.map(tag=><label key={tag}><input type="checkbox" name="tags" value={tag} checked={selected.includes(tag)} disabled={busy||(!selected.includes(tag)&&selected.length>=5)} onChange={event=>setSelected(current=>event.target.checked?[...current,tag]:current.filter(value=>value!==tag))}/><span>{tag}</span></label>):<small>No tags configured for this forum.</small>}</fieldset>}
   {(pasteError||error)&&<p className="forum-error" role="alert">{pasteError||error}</p>}
   <footer><div className="forum-create-emoji-wrap"><button type="button" aria-label="Add emoji to post" aria-expanded={emojiOpen} disabled={busy} onClick={()=>setEmojiOpen(value=>!value)}><Smile/></button>{emojiOpen&&<EmojiPanel onClose={()=>setEmojiOpen(false)} className="forum-post-emoji-picker" groups={emojiGroups} communityId={communityId} onPick={(emoji,meta)=>{if(meta?.gif)return;const input=textarea.current,start=input?.selectionStart??content.length,end=input?.selectionEnd??start;setContent(value=>value.slice(0,start)+emoji+value.slice(end));setEmojiOpen(false);requestAnimationFrame(()=>{input?.focus();input?.setSelectionRange(start+emoji.length,start+emoji.length)})}}/>}</div><small className="forum-compose-tag-count">{selected.length>0?`${selected.length}/5 tags`:''}</small><button type="submit" disabled={!valid||busy}><MessageCircle/>{busy?'Posting…':'Post'}</button></footer>
 </form>;
}
