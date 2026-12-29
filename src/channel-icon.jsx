import React from 'react';
import {Volume2,Link2,MessageCircle,Hash,BookOpen,CalendarDays,RadioTower,Images} from 'lucide-react';
import {AnnouncementIcon} from './announcement-icon.jsx';
import {CHANNEL_ICONS_ENABLED} from './features.js';
import './channel-icon.css';
export function ChannelIcon({channel,rules=false,defaultIcon}){
 const kind=rules?'rules':channel.announcement?'announcement':channel.stage?'stage':channel.media?'media':channel.kind||'text';
 const Icon=({voice:Volume2,link:Link2,forum:MessageCircle,rules:BookOpen,announcement:AnnouncementIcon,events:CalendarDays,stage:RadioTower,media:Images})[kind]||Hash;
 const glyph=rules&&defaultIcon?defaultIcon:<Icon/>;
 const custom=CHANNEL_ICONS_ENABLED&&channel.iconUrl;
 return <span className={"mooted-channel-tile"+(custom?" has-custom-icon":"")} aria-hidden="true">{custom?<><img className="mooted-channel-main-image" src={channel.iconUrl} alt=""/><span className="mooted-channel-icon-badge">{glyph}</span></>:glyph}</span>;
}
export function ChannelIconEditor(props){return CHANNEL_ICONS_ENABLED?<ChannelIconEditorPanel {...props}/>:null}
function ChannelIconEditorPanel({channel}){
 const [url,setUrl]=React.useState(channel.iconUrl||''),[busy,setBusy]=React.useState(false),[error,setError]=React.useState('');
 React.useEffect(()=>setUrl(channel.iconUrl||''),[channel.id,channel.iconUrl]);
 const update=async file=>{if(file&&(!['image/png','image/jpeg','image/webp','image/gif'].includes(file.type)||file.size>3*1024*1024)){setError('Choose a PNG, JPG, WebP or GIF up to 3 MB.');return}setBusy(true);setError('');try{const body=new FormData();if(file)body.append('icon',file);const response=await fetch('/api/channels/'+channel.id+'/icon',{method:file?'POST':'DELETE',...(file?{body}:{})});const data=await response.json();if(!response.ok)throw Error(data.error||'Could not update channel icon.');setUrl(data.iconUrl||'')}catch(e){setError(e.message)}finally{setBusy(false)}};
 return <section className="channel-icon-editor"><ChannelIcon channel={{...channel,iconUrl:url}}/><div><b>Channel icon</b><p>Give this channel its own look. PNG, JPG, WebP or GIF, up to 3 MB.</p><label className="channel-icon-upload">{busy?'Saving…':'Upload icon'}<input hidden type="file" accept="image/png,image/jpeg,image/webp,image/gif" disabled={busy} onChange={e=>{const file=e.target.files[0];if(file)update(file);e.target.value=''}}/></label>{url&&<button type="button" disabled={busy} onClick={()=>update(null)}>Use default</button>}{error&&<p role="alert">{error}</p>}</div></section>;
}
