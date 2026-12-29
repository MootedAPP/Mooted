import {openVoiceMemberMenu} from './voice-participant-menu.jsx';
import React from 'react';
import {createPortal} from 'react-dom';
import {Phone,PhoneOff} from 'lucide-react';
import {formatMessageTime} from './message-time.js';
import {formatDateTime} from './date-format.js';
import './dm-calls.css';
const eventName='mooted-dm-call-updated';
function duration(seconds){if(seconds<60)return 'a few seconds';const minutes=Math.floor(seconds/60);return minutes+' '+(minutes===1?'minute':'minutes')}
export function DmCallMessage({message,onJoin}){
 const call=message.call;
 const startedAt=call.startedAt||message.createdAt;
 return <div className={'dm-call-message'+(call.missed?' missed':'')} id={'dm-message-'+message.id}><span aria-hidden="true">{call.missed?<PhoneOff/>:<Phone/>}</span><p>{call.missed?<>You missed a call from <b>{message.displayName}</b>.</>:call.endedAt?<><b>{message.displayName}</b> started a call. {call.answered?'Lasted '+duration(call.durationSeconds)+'.':'No answer.'}</>:<><b>{message.displayName}</b> started a call. <button onClick={onJoin}>Join the call</button></>} <time title={formatDateTime(startedAt)}>{formatMessageTime(startedAt)}</time></p></div>;
}
// A call you have not joined yet.
function CallPanel({call,members=[],onJoin,onDismiss}){
 const people=call.participants?.length?call.participants:members.filter(member=>member.id===call.starterId);
 const context=(event,person)=>openVoiceMemberMenu(event,person,null,{id:'dm:'+call.conversationId});
 return <section className="dm-call-popdown" aria-label="Incoming call"><div className="dm-call-avatars">{people.slice(0,6).map(person=><span key={person.peerId||person.id} title={person.displayName} onContextMenu={event=>context(event,person)}>{person.avatarUrl?<img src={person.avatarUrl} alt={person.displayName}/>:person.displayName?.[0]||'M'}</span>)}{people.length>6&&<span>+{people.length-6}</span>}</div><div className="dm-call-popdown-actions"><button className="join" onClick={onJoin}><Phone/>Join call</button><button className="decline" onClick={onDismiss}><PhoneOff/>Dismiss</button></div></section>;
}
// The call you are in: the same page as a server's voice channel, above the messages. Drag the strip under it (or use the
// arrow keys) to make it taller or shorter; double-click puts it back. Screen sharing remembers its own height.
const HEIGHT_KEYS={call:'mooted:dm-call-height',screen:'mooted:dm-call-screen-height'},MIN_HEIGHT=220;
const savedHeight=mode=>{try{const value=Number(localStorage.getItem(HEIGHT_KEYS[mode]));return value>=MIN_HEIGHT?value:null}catch{return null}};
function LiveCall({sharing,children}){
 const [heights,setHeights]=React.useState(()=>({call:savedHeight('call'),screen:savedHeight('screen')})),drag=React.useRef(null);
 const mode=sharing?'screen':'call',height=heights[mode];
 const save=value=>{setHeights(current=>({...current,[mode]:value}));try{value?localStorage.setItem(HEIGHT_KEYS[mode],value):localStorage.removeItem(HEIGHT_KEYS[mode])}catch{}};
 const measure=handle=>{const panel=handle.parentElement,view=panel.parentElement,scale=panel.getBoundingClientRect().height/panel.offsetHeight||1;return {scale,height:panel.offsetHeight,max:Math.max(MIN_HEIGHT,view.clientHeight-panel.offsetTop-140)}};
 const resize=(value,max)=>save(Math.round(Math.max(MIN_HEIGHT,Math.min(max,value))));
 return <div className={'dm-call-live'+(sharing?' sharing':'')} style={height?{height}:undefined}>{children}
  <div className="dm-call-resizer" role="separator" aria-orientation="horizontal" aria-label="Resize call" aria-valuemin={MIN_HEIGHT} aria-valuenow={height||undefined} tabIndex={0}
   onPointerDown={event=>{if(event.button!==0)return;event.preventDefault();try{event.currentTarget.setPointerCapture(event.pointerId)}catch{}drag.current={...measure(event.currentTarget),y:event.clientY}}}
   onPointerMove={event=>{const start=drag.current;if(start)resize(start.height+(event.clientY-start.y)/start.scale,start.max)}}
   onPointerUp={()=>{drag.current=null}} onPointerCancel={()=>{drag.current=null}} onLostPointerCapture={()=>{drag.current=null}}
   onDoubleClick={()=>save(null)}
   onKeyDown={event=>{const step={ArrowUp:-24,ArrowDown:24}[event.key];if(!step)return;event.preventDefault();const now=measure(event.currentTarget);resize(now.height+step,now.max)}}/>
 </div>;
}
export function DmCallPanel({conversation,onJoin,inCall,liveCall,sharing}){
 const [call,setCall]=React.useState(null),[dismissed,setDismissed]=React.useState(null);
 React.useEffect(()=>{let active=true;setCall(null);fetch('/api/dms/'+conversation.id+'/call').then(async r=>{const d=await r.json();if(active&&r.ok)setCall(d.call)}).catch(()=>{});const update=e=>{if(String(e.detail.conversationId)===String(conversation.id))setCall(e.detail.call)};const show=e=>{if(String(e.detail.conversationId)===String(conversation.id))setDismissed(null)};window.addEventListener('mooted-dm-call-show',show);window.addEventListener(eventName,update);return()=>{active=false;window.removeEventListener(eventName,update);window.removeEventListener('mooted-dm-call-show',show)}},[conversation.id]);
 if(inCall&&liveCall)return <LiveCall sharing={sharing}>{liveCall}</LiveCall>;
 if(!call||dismissed===call.id)return null;
 return <CallPanel call={call} members={conversation.members} onJoin={onJoin} onDismiss={()=>setDismissed(call.id)}/>;
}
export function IncomingDmCalls({user,conversations,activeConversationId,voiceConversationId,onJoin}){
 const [calls,setCalls]=React.useState([]),[dismissed,setDismissed]=React.useState([]);
 React.useEffect(()=>{let active=true;fetch('/api/dm-calls/active').then(async r=>{const d=await r.json();if(active&&r.ok)setCalls(d.calls||[])}).catch(()=>{});const update=e=>{const data=e.detail;setCalls(current=>[...current.filter(call=>String(call.conversationId)!==String(data.conversationId)),...(data.call?[data.call]:[])])};window.addEventListener(eventName,update);return()=>{active=false;window.removeEventListener(eventName,update)}},[user.id]);
 const call=calls.find(call=>call.ring!==false&&call.starterId!==user.id&&!dismissed.includes(call.id)&&String(call.conversationId)!==String(activeConversationId)&&String(call.conversationId)!==String(voiceConversationId));
 const conversation=call&&conversations.find(item=>String(item.id)===String(call.conversationId));
 if(!call||!conversation)return null;
 return createPortal(<div className="dm-incoming-call" role="dialog" aria-label="Incoming voice call"><h2>{conversation.name||conversation.members.filter(member=>member.id!==user.id).map(member=>member.displayName).join(', ')}</h2><CallPanel call={call} members={conversation.members} onJoin={()=>onJoin(conversation)} onDismiss={()=>setDismissed(current=>[...current,call.id])}/></div>,document.body);
}
