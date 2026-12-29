import React from 'react';
import {Hash,Volume2,MessageCircle,ChevronRight} from 'lucide-react';
import './cross-server-mention.css';
const requests=new Map();
export function CrossServerMention({channelId,messageId}){
 const [channel,setChannel]=React.useState(null);
 React.useEffect(()=>{let active=true;if(!requests.has(channelId))requests.set(channelId,fetch('/api/channel-mentions/'+channelId).then(r=>r.ok?r.json():null).catch(()=>null));requests.get(channelId).then(d=>{if(active)setChannel(d?.channel||null)});return()=>{active=false}},[channelId]);
 if(!channel)return <span className="message-channel-mention unavailable">#unknown-channel</span>;
 const Icon=channel.kind==='voice'?Volume2:channel.kind==='forum'?MessageCircle:Hash;
 return <button type="button" className="message-channel-mention cross-server-mention" title={channel.communityName+' › '+channel.name} aria-label={'Open '+channel.name+' in '+channel.communityName} onClick={()=>window.dispatchEvent(new CustomEvent('mooted-open-cross-server-channel',{detail:{...channel,messageId}}))}>{channel.communityIcon?<img src={channel.communityIcon} alt=""/>:<span className="cross-server-initial">{channel.communityName.slice(0,1)}</span>}<span>{channel.communityName}</span><ChevronRight/><Icon/><span>{channel.name}</span></button>;
}
