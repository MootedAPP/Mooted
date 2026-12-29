import React from 'react';
import {EmojiText} from './emoji-text.jsx';
export function replyPreviewParts(text,members=[]){return String(text||'').split(/(<@\d+>|@everyone\b|@here\b)/g).filter(Boolean).map(value=>{const match=value.match(/^<@(\d+)>$/);if(match){const member=members.find(item=>String(item.publicId)===match[1]||String(item.id)===match[1]);return {text:'@'+(member?.displayName||member?.username||'unknown-user'),mention:true}}return {text:value,mention:/^@(everyone|here)$/.test(value)}})}
export function ReplyPreviewText({text,members}){return <>{replyPreviewParts(text,members).map((part,index)=>part.mention?<span className="message-mention" key={index}>{part.text}</span>:<EmojiText key={index} text={part.text}/>)}</>}
