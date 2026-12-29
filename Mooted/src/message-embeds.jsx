import React from 'react';
import MessageMarkdown from './message-markdown.jsx';
const sameOrigin=src=>{try{return new URL(src,location.href).origin===location.origin}catch{return false}};
const hostOf=src=>{try{return new URL(src).hostname}catch{return 'another site'}};
const proxied=src=>sameOrigin(src)?src:'/api/image-proxy?url='+encodeURIComponent(src);
// Pictures from other sites come through Mooted, so they show straight away without the site seeing who viewed the message.
// Pass a function to draw one: it gets the address to use and what to call if it fails. A picture Mooted cannot fetch, and
// anything passed as plain children (videos), waits for a click instead and then loads from the site itself.
export function OffsiteImageGate({src,trusted=false,className,children}){
 const direct=trusted||sameOrigin(src),draw=typeof children==='function';
 const [state,setState]=React.useState(()=>direct?'direct':draw?'proxied':'ask');
 if(state==='ask')return <button type="button" className={`embed-image-gate ${className||''}`} onClick={event=>{event.preventDefault();event.stopPropagation();setState('direct')}}>Show image from {hostOf(src)}</button>;
 if(!draw)return children;
 return state==='proxied'?children(proxied(src),()=>setState('ask')):children(src);
}
function EmbedImage({src,className,onLoad,onOpen}){
 return <OffsiteImageGate key={src} src={src} className={className}>{(url,failed)=>{
  const open=event=>{if(!onOpen)return;event.preventDefault();event.stopPropagation();onOpen(url)};
  return <img className={className} src={url} alt="" loading="lazy" referrerPolicy="no-referrer" onLoad={onLoad} onError={failed} role={onOpen?'button':undefined} tabIndex={onOpen?0:undefined} aria-label={onOpen?'View embed image':undefined} style={onOpen?{cursor:'zoom-in'}:undefined} onClick={open} onKeyDown={event=>{if(event.key==='Enter'||event.key===' ')open(event)}}/>;
 }}</OffsiteImageGate>;
}
const EmbedIcon=({src})=><img src={proxied(src)} alt="" loading="lazy" referrerPolicy="no-referrer" onError={event=>{event.currentTarget.style.display='none'}}/>;
export function MessageEmbeds({embeds=[],members,roles,channels,onMemberClick,onImageClick}){return <>{embeds.map((embed,index)=><article className="message-rich-embed" key={index} style={{'--embed-color':embed.color===undefined?'#8374b5':'#'+embed.color.toString(16).padStart(6,'0')}}>{embed.author&&<div className="embed-author">{embed.author.icon_url&&<EmbedIcon src={embed.author.icon_url}/>}{embed.author.url?<a href={embed.author.url} target="_blank" rel="noreferrer">{embed.author.name}</a>:<b>{embed.author.name}</b>}</div>}{embed.thumbnail&&<EmbedImage className="embed-thumbnail" src={embed.thumbnail.url} onOpen={onImageClick}/>}{embed.title&&<h3>{embed.url?<a href={embed.url} target="_blank" rel="noreferrer">{embed.title}</a>:embed.title}</h3>}{embed.description&&<MessageMarkdown text={embed.description} members={members} roles={roles} channels={channels} onMemberClick={onMemberClick}/>} {!!embed.fields?.length&&<div className="embed-fields">{embed.fields.map((field,i)=><div key={i} className={field.inline?'inline':''}><b>{field.name}</b><MessageMarkdown text={field.value} members={members} roles={roles} channels={channels} onMemberClick={onMemberClick}/></div>)}</div>}{embed.image&&<EmbedImage className="embed-image" src={embed.image.url} onOpen={onImageClick} onLoad={()=>window.dispatchEvent(new CustomEvent('mooted-link-preview-loaded'))}/>}{embed.footer&&<footer>{embed.footer.icon_url&&<EmbedIcon src={embed.footer.icon_url}/>}{embed.footer.text}</footer>}</article>)}</>}
