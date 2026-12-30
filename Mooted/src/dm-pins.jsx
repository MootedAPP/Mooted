import {MobileAppSheet} from './mobile-app-sheet.jsx';
import {PinnedMessageCard,PinsEmpty} from './pinned-messages.jsx';
import {localDate} from './local-date.js';
import {useOpenedMessages} from './private-chats.js';
import React from 'react';
import {createPortal} from 'react-dom';
import {Pin,X,ArrowUpRight,FileText,RefreshCw} from 'lucide-react';
import './dm-pins.css';
// Loads a conversation's pins and unpins them. Shared by the pins popout and the mobile DM details sheet.
function useDmPins(conversationId,refreshKey,account){
  const [stored,setMessages]=React.useState([]),[loading,setLoading]=React.useState(true),[error,setError]=React.useState(''),[refresh,setRefresh]=React.useState(0),[busy,setBusy]=React.useState(null);
  React.useEffect(()=>{const controller=new AbortController();setLoading(true);fetch(`/api/dms/${conversationId}/pins`,{signal:controller.signal}).then(async response=>{const data=await response.json();if(!response.ok)throw Error(data.error||'Could not load pins.');return data}).then(data=>{setMessages(data.messages||[]);setError('')}).catch(error=>{if(error.name!=='AbortError')setError(error.message)}).finally(()=>{if(!controller.signal.aborted)setLoading(false)});return()=>controller.abort()},[conversationId,refresh,refreshKey]);
  const unpin=async message=>{setBusy(message.id);try{const response=await fetch(`/api/dm-messages/${message.id}`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({pinned:false})});if(!response.ok)throw Error('Could not unpin this message.');setMessages(current=>current.filter(item=>item.id!==message.id));setRefresh(value=>value+1);return true}catch(error){setError(error.message);return false}finally{setBusy(null)}};
  const messages=useOpenedMessages(stored,account);
  return {messages,loading,error,busy,unpin};
}
function DmPinsBody({pins,onJump}){
  const {messages,loading,error,busy,unpin}=pins;
  return <>{error&&<p role="alert">{error}</p>}{loading&&!messages.length?<p role="status">Loading pins…</p>:messages.length?messages.map(message=><PinnedMessageCard key={message.id} message={message} busy={busy===message.id} onJump={onJump} onUnpin={unpin}/>):<PinsEmpty where="conversation"/>}</>;
}
export function DmPinsList({conversationId,onJump,refreshKey,account}){
  const pins=useDmPins(conversationId,refreshKey,account);
  return <div className="dm-pins-list"><DmPinsBody pins={pins} onJump={onJump}/></div>;
}
export function DmPins({closing,conversationId,anchor,onClose,onJump,refreshKey,account}){
  const pins=useDmPins(conversationId,refreshKey,account),[box,setBox]=React.useState({right:16,top:70});const panel=React.useRef(null);
  React.useLayoutEffect(()=>{const position=()=>{const rect=anchor?.getBoundingClientRect(),width=Math.min(380,innerWidth-16),top=Math.min(rect?.bottom+8||70,Math.max(8,innerHeight-220));setBox({left:Math.max(8,Math.min((rect?.right||innerWidth-8)-width,innerWidth-width-8)),top,width,maxHeight:innerHeight-top-8})};position();window.addEventListener('resize',position);return()=>window.removeEventListener('resize',position)},[anchor]);
  React.useEffect(()=>{const close=event=>{if(event.type==='keydown'&&event.key==='Escape')onClose();else if(event.type==='mousedown'&&!event.target.closest?.('.pin-confirm-layer')&&!panel.current?.contains(event.target)&&!anchor?.contains(event.target))onClose()};document.addEventListener('mousedown',close);document.addEventListener('keydown',close);return()=>{document.removeEventListener('mousedown',close);document.removeEventListener('keydown',close)}},[onClose,anchor]);
  return createPortal(<MobileAppSheet title="Pinned messages" kind="pins" header={false} onClose={onClose}><section ref={panel} className="dm-pins-popout pin-popout-fade" data-closing={closing||undefined} inert={closing} style={box} role="dialog" aria-label="Pinned messages"><header><Pin/><h3>Pinned Messages</h3><button type="button" aria-label="Close pins" onClick={onClose}><X/></button></header><main><DmPinsBody pins={pins} onJump={onJump}/></main></section></MobileAppSheet>,document.body);
}
