// <@id> for someone outside the current member list: looks the person up once and shows their name.
import React from 'react';
const requests=new Map();
export function lookupMentionedUser(id){
 if(!requests.has(id))requests.set(id,fetch('/api/user-mentions/'+id).then(response=>{if(response.ok)return response.json();if(response.status!==404)requests.delete(id);return null}).then(data=>data?.user||null).catch(()=>{requests.delete(id);return null}));
 return requests.get(id);
}
export function LookedUpUserMention({userId}){
 const [user,setUser]=React.useState(undefined);
 React.useEffect(()=>{let active=true;lookupMentionedUser(userId).then(found=>{if(active)setUser(found)});return()=>{active=false}},[userId]);
 if(!user)return <span className="message-user-mention unavailable">{user===null?'@unknown-user':'@…'}</span>;
 const open=()=>window.dispatchEvent(new CustomEvent('mooted-open-full-profile',{detail:{member:user}}));
 return <span className="message-user-mention clickable" role="button" tabIndex={0} title={'@'+user.username} onClick={open} onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();open()}}}>@{user.displayName}</span>;
}
