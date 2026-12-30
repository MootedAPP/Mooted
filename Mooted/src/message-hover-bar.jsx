// The bar that appears over a hovered message: three quick reactions, then the main actions.
// Holding Shift shows the rest (copy link, pin, delete and so on).
import React from 'react';
import {createPortal} from 'react-dom';
import {Link2,MailOpen,Pin,Snowflake} from 'lucide-react';
import {Twemoji} from './twemoji.jsx';
import {useQuickEmojis} from './emoji-picker-rail.jsx';
import {useMobileAppSheet} from './mobile-app-sheet.jsx';
import {registerMessageActions} from './message-navigation.js';
import {useMessageTapped,useSwipeReply} from './message-touch.js';
import './message-hover-bar.css';
import './message-touch.css';

if(typeof window!=='undefined'){
 const setHeld=held=>{const root=document.documentElement;if(held)root.dataset.shiftHeld='';else delete root.dataset.shiftHeld};
 window.addEventListener('keydown',event=>{if(event.key==='Shift'&&!event.repeat)setHeld(true)},true);
 window.addEventListener('keyup',event=>{if(event.key==='Shift')setHeld(false)},true);
 // A key-up in another window never reaches this one, so the pointer puts it right.
 window.addEventListener('pointermove',event=>{if(!event.shiftKey&&'shiftHeld' in document.documentElement.dataset)setHeld(false)},{passive:true});
 window.addEventListener('blur',()=>setHeld(false));
}

const Solid=({children})=><svg viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd" aria-hidden="true">{children}</svg>;
const SmileIcon=()=><Solid><path d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19ZM8.6 8.3a1.35 1.35 0 1 1 0 2.7 1.35 1.35 0 0 1 0-2.7Zm6.8 0a1.35 1.35 0 1 1 0 2.7 1.35 1.35 0 0 1 0-2.7ZM8.1 13.7a.8.8 0 0 0-1.35.85A6.2 6.2 0 0 0 12 17.6a6.2 6.2 0 0 0 5.25-3.05.8.8 0 0 0-1.35-.85A4.6 4.6 0 0 1 12 16a4.6 4.6 0 0 1-3.9-2.3Z"/></Solid>;
const EditIcon=()=><Solid><path d="M15.3 3.5a1.8 1.8 0 0 1 2.55 0l2.65 2.65a1.8 1.8 0 0 1 0 2.55L9.4 19.8c-.3.3-.75.5-1.2.5H4.7a1 1 0 0 1-1-1v-3.5c0-.45.2-.9.5-1.2L15.3 3.5Zm-2.2 4.3 3.1 3.1 1-1-3.1-3.1-1 1Z"/></Solid>;
const BentArrow=()=><><path d="M9.3 4.9 3.9 10l5.4 5.1Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/><path d="M9 10h3.6a7.6 7.6 0 0 1 7.6 7.6v1" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></>;
const ReplyIcon=()=><Solid><BentArrow/></Solid>;
const ForwardIcon=()=><Solid><g transform="matrix(-1 0 0 1 24 0)"><BentArrow/></g></Solid>;
export const TrashIcon=()=><Solid><path d="M9.6 2.5h4.8a2 2 0 0 1 2 2v.6h3.4a.85.85 0 0 1 0 1.7h-.7v12.7a2 2 0 0 1-2 2H6.9a2 2 0 0 1-2-2V6.8h-.7a.85.85 0 0 1 0-1.7h3.4v-.6a2 2 0 0 1 2-2Zm-.3 2.6h5.4v-.5a.4.4 0 0 0-.4-.4H9.7a.4.4 0 0 0-.4.4v.5Zm.4 4.6a.8.8 0 0 0-.8.8v6a.8.8 0 0 0 1.6 0v-6a.8.8 0 0 0-.8-.8Zm4.6 0a.8.8 0 0 0-.8.8v6a.8.8 0 0 0 1.6 0v-6a.8.8 0 0 0-.8-.8Z"/></Solid>;
const MoreIcon=()=><Solid><circle cx="5.4" cy="12" r="1.65"/><circle cx="12" cy="12" r="1.65"/><circle cx="18.6" cy="12" r="1.65"/></Solid>;

// Phones never build this bar: it would be about four fifths of every message. A tapped message gets the three dots
// instead; holding opens the options and swiping left replies (message-touch.js).
export function MessageHoverBar(props){
 const latest=React.useRef(props);latest.current=props;
 React.useEffect(()=>registerMessageActions(props.messageKey,()=>latest.current),[props.messageKey]);
 return useMobileAppSheet()?<TouchActions messageKey={props.messageKey} onReply={props.onReply} onMore={props.onMore}/>:<HoverBar {...props}/>;
}
function TouchActions({messageKey,onReply,onMore}){
 useSwipeReply(messageKey,onReply);
 return useMessageTapped(messageKey)&&onMore?<button type="button" className="message-tap-more" aria-label="Message options" onClick={onMore}><MoreIcon/></button>:null;
}
function HoverBar({as:Tag='div',className='',own=false,open=false,pinned=false,deleting=false,customEmojis=[],onReact,onPickReaction,onReply,onEdit,onForward,onMore,onCopyId,onCopyLink,onMarkUnread,onPin,onDelete}){
 const quick=useQuickEmojis(customEmojis);
 const [tip,setTip]=React.useState(null);
 const show=event=>{const button=event.target.closest?.('button');if(!button||event.pointerType==='touch')return;const rect=button.getBoundingClientRect();setTip({label:button.getAttribute('aria-label'),left:Math.max(70,Math.min(rect.left+rect.width/2,innerWidth-70)),top:rect.top-8})};
 const item=(label,icon,onClick,{extra=false,className:name='',...rest}={})=>onClick&&<button type="button" key={label} className={`${extra?'hover-extra ':''}${name}`} aria-label={label} onClick={event=>{setTip(null);onClick(event)}} {...rest}>{icon}</button>;
 return <Tag className={`message-hover-bar ${className}`} role="group" aria-label="Message actions" data-open={open||undefined} onPointerOver={show} onPointerLeave={()=>setTip(null)}>
  {onReact&&<>{quick.map(emoji=>item(`React with ${emoji.name?`:${emoji.name}:`:emoji.token}`,emoji.imageUrl?<img src={emoji.imageUrl} alt=""/>:<Twemoji>{emoji.token}</Twemoji>,()=>onReact(emoji.token),{className:'hover-quick'}))}<i className="hover-divider" aria-hidden="true"/></>}
  {item('Copy message ID',<Snowflake/>,onCopyId,{extra:true})}
  {item('Copy message link',<Link2/>,onCopyLink,{extra:true})}
  {item('Mark as unread',<MailOpen/>,onMarkUnread,{extra:true})}
  {item(pinned?'Unpin message':'Pin message',<Pin fill="currentColor"/>,onPin,{extra:true})}
  {own&&item('Reply',<ReplyIcon/>,onReply,{extra:true})}
  {item('Add reaction',<SmileIcon/>,onPickReaction)}
  {own?item('Edit message',<EditIcon/>,onEdit):item('Reply',<ReplyIcon/>,onReply)}
  {item('Forward',<ForwardIcon/>,onForward)}
  {item(deleting?'Deleting…':'Delete message',<TrashIcon/>,onDelete,{extra:true,className:'hover-danger',disabled:deleting})}
  {item('More',<MoreIcon/>,onMore,{className:'dm-more'})}
  {tip&&createPortal(<span className="message-hover-tip" role="tooltip" style={{left:tip.left,top:tip.top}}>{tip.label}</span>,document.body)}
 </Tag>;
}
