import {EmojiText} from './emoji-text.jsx';
import {attachmentLabel} from './voice-message-format.js';
import React from 'react';
import {Bell,MessageCircle,AtSign,Check} from 'lucide-react';

export function CalendarNotifications({selected,conversations,userId,onOpen}){
 const [filter,setFilter]=React.useState('all'),[page,setPage]=React.useState({key:'',items:[],next:null}),[loading,setLoading]=React.useState(false),[error,setError]=React.useState(''),[offset,setOffset]=React.useState(0);
 const key=`${selected}:${filter}`;
 React.useEffect(()=>setOffset(0),[key]);
 React.useEffect(()=>{
  const controller=new AbortController();
  const load=async()=>{setLoading(true);setError('');try{const [year,month,day]=selected.split('-').map(Number),start=new Date(year,month,day),end=new Date(year,month,day+1),params=new URLSearchParams({start:start.toISOString(),end:end.toISOString(),kind:filter,offset:String(offset)});const response=await fetch(`/api/calendar/notifications?${params}`,{signal:controller.signal});if(!response.ok)throw new Error();const data=await response.json();if(controller.signal.aborted)return;setPage(previous=>({key,items:offset&&previous.key===key?[...previous.items,...data.notifications]:data.notifications,next:data.nextOffset}));}catch{if(!controller.signal.aborted)setError('Could not load notifications. Please try again.')}finally{if(!controller.signal.aborted)setLoading(false)}};
  load();return()=>controller.abort();
 },[key,offset,selected,filter]);
 const items=page.key===key?page.items:[];
 const date=new Date(...selected.split('-').map(Number)).toLocaleDateString(undefined,{month:'short',day:'numeric'});
 return <section className="calendar-notifications" aria-label="Notifications"><header><Bell/><h2>Notifications · {date}</h2></header><div className="calendar-notification-filters" aria-label="Notification filters">{[['all','All'],['mentions','Mentions'],['dm','Messages']].map(([value,label])=><button key={value} aria-pressed={filter===value} onClick={()=>{setOffset(0);setFilter(value)}}>{label}</button>)}</div><div className="calendar-notification-list" tabIndex={0} aria-label={`Notifications for ${date}`} key={key}>{items.map(item=>{
  const conversation=conversations.find(chat=>String(chat.id)===String(item.dmId)),peers=conversation?.members?.filter(member=>String(member.id)!==String(userId))||[];
  const name=item.kind==='dm'?(conversation?.name||peers.map(member=>member.displayName).join(', ')||item.authorName):`# ${item.channelName}`;
  return <button className="calendar-notification-card" key={`${item.kind}:${item.id}`} onClick={()=>onOpen(item.kind==='dm'?{kind:'dm',key:`dm:${item.dmId}`,dmId:item.dmId}:{kind:'community',key:`community:${item.communityId}`,communityId:item.communityId,channelId:item.channelId})}>{item.icon?<img src={item.icon} alt=""/>:<span className="calendar-notification-icon">{item.kind==='dm'?<MessageCircle/>:<AtSign/>}</span>}<span className="calendar-notification-content"><b>{name}</b><small>{item.kind==='mention'?`${item.communityName} · `:''}{item.authorName} · {new Date(item.createdAt.endsWith('Z')||item.createdAt.includes('T')?item.createdAt:item.createdAt.replace(' ','T')+'Z').toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'})}</small><p>{item.content?<EmojiText text={item.content}/>:(item.imageUrl?attachmentLabel(item.imageUrl):'Message')}</p></span>{item.unread&&<em>New</em>}</button>
 })}{loading&&<p role="status">Loading notifications…</p>}{error&&<p role="alert">{error}</p>}{!loading&&!error&&!items.length&&<div className="calendar-notifications-empty"><Check/><p>No {filter==='mentions'?'mentions':filter==='dm'?'messages':'notifications'} for this day</p></div>}{page.key===key&&page.next!==null&&<button className="calendar-notification-more" disabled={loading} onClick={()=>setOffset(page.next)}>Load more</button>}</div></section>;
}
