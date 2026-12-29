import React from 'react';
import {AvatarImage} from './animated-media.jsx';
import './bot-creator.css';

// Who made a bot, on every kind of bot profile. The server names nobody when the owner turned this off.
const known=new Map();
export function BotCreator({member}){
 const id=member?.bot&&member.botVerified!==2?member.id:null,[creator,setCreator]=React.useState(()=>known.get(id)||null);
 React.useEffect(()=>{
  setCreator(known.get(id)||null);if(!id)return;
  let active=true;
  fetch(`/api/bots/${id}/creator`).then(response=>response.ok?response.json():null).then(data=>{const found=data?.creator||null;known.set(id,found);if(active)setCreator(found)}).catch(()=>{});
  return()=>{active=false};
 },[id]);
 if(!creator)return null;
 return <section className="bot-creator"><b>Created by</b><button type="button" aria-label={`View ${creator.displayName}’s profile`} onClick={()=>window.dispatchEvent(new CustomEvent('mooted-open-full-profile',{detail:{member:creator}}))}><span>{creator.avatarUrl?<AvatarImage src={creator.avatarUrl} alt="" hoverTarget=".bot-creator button"/>:creator.displayName.slice(0,1).toUpperCase()}</span><em>{creator.displayName}</em></button></section>;
}
