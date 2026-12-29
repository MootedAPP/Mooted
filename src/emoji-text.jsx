// Plain text with its custom emojis drawn as pictures, for one-line places such as reply previews and reactions.
// Works for everyone who can see the text, including people outside the emoji's server.
import React from 'react';
import {useCustomEmojiLookup} from './custom-emoji-lookup.js';
import './emoji-text.css';

const TOKEN=/(:\d+_[a-z0-9_]+:)/gi;

export function EmojiText({text='',emojis,className='emoji-text-image',children}){
  const value=String(text??''),list=useCustomEmojiLookup(value,emojis)||[];
  if(!/:\d+_[a-z0-9_]+:/i.test(value))return children??value;
  return <>{value.split(TOKEN).map((part,index)=>{
    if(index%2===0)return part;
    const emoji=list.find(item=>`:${item.communityId}_${item.name}:`.toLowerCase()===part.toLowerCase());
    // Until it loads (or if it was deleted) show its name, never the internal code.
    return emoji?<img className={className} src={emoji.imageUrl} alt={`:${emoji.name}:`} title={`:${emoji.name}:`} key={index}/>:<React.Fragment key={index}>{part.replace(/^:\d+_/,':')}</React.Fragment>;
  })}</>;
}

const NONE=[];
// The viewer's own emojis plus any others used in this message's reactions.
export function useReactionEmojis(message,emojis=NONE){
  const tokens=(message.reactions||NONE).map(item=>item.emoji).join(' ');
  return useCustomEmojiLookup(tokens,emojis);
}
