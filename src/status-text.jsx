import React from 'react';
import {Twemoji} from './twemoji.jsx';
import './status-text.css';
const cache=new Map();
function resolve(token,community,name){
  if(!cache.has(token)){
    if(cache.size>300)cache.delete(cache.keys().next().value);
    cache.set(token,fetch(`/api/status-emoji/${community}/${encodeURIComponent(name)}`).then(r=>{if(r.ok)return r.json();if(r.status!==404)cache.delete(token);return null}).catch(()=>{cache.delete(token);return null}));
  }
  return cache.get(token);
}
function StatusEmoji({token,community,name}){
  const [emoji,setEmoji]=React.useState(null),[failed,setFailed]=React.useState(false);
  React.useEffect(()=>{let active=true;setEmoji(null);setFailed(false);resolve(token,community,name).then(value=>{if(active)setEmoji(value)});return()=>{active=false}},[token,community,name]);
  return emoji?.imageUrl&&!failed?<img className="status-custom-emoji" src={emoji.imageUrl} alt={`:${name}:`} title={`:${name}:`} onError={()=>setFailed(true)}/>:<span className="status-emoji-fallback" aria-label={name}>☺</span>;
}
export function StatusText({text=''}){
  const value=String(text),nodes=[];let offset=0;
  for(const match of value.matchAll(/:(\d+)_([a-zA-Z0-9_]+):/g)){
    if(match.index>offset)nodes.push(<Twemoji key={`text-${offset}`}>{value.slice(offset,match.index)}</Twemoji>);
    nodes.push(<StatusEmoji key={match.index+match[0]} token={match[0]} community={match[1]} name={match[2]}/>);offset=match.index+match[0].length;
  }
  if(offset<value.length)nodes.push(<Twemoji key={`text-${offset}`}>{value.slice(offset)}</Twemoji>);
  return <>{nodes}</>;
}
