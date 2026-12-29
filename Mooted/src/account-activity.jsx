// The game you are playing, above the account bar. It makes way for the voice panel while you are in a call.
// Its button shares your screen: pick where, and sharing starts once you have joined.
import React from 'react';
import {createPortal} from 'react-dom';
import {Phone,ScreenShare,Volume2} from 'lucide-react';
import {GamePicture,useActivity} from './rich-presence.jsx';
import {useRailClearance} from './rail-clearance.js';
import './account-voice-menu.css';
import './account-activity.css';

const canShare=Boolean(globalThis.navigator?.mediaDevices?.getDisplayMedia);

// It shares the voice panel's classes so both sit in the same place, in every theme and sidebar width.
export function AccountActivity({userId,visible,channels,conversation,onShare}){
 const activity=useActivity(userId),[open,setOpen]=React.useState(false),trigger=React.useRef(null),panel=React.useRef(null);
 useRailClearance(panel);
 if(!visible||!activity)return null;
 return <section ref={panel} className="voice-connection-panel voice-popout-v2 account-game" aria-label="Your activity">
  <GamePicture activity={activity}/>
  <b title={activity.name}>{activity.name}</b>
  {canShare&&<button ref={trigger} type="button" aria-label="Share your screen" title={open?undefined:'Share your screen'} aria-haspopup="menu" aria-expanded={open} onClick={()=>setOpen(value=>!value)}><ScreenShare/></button>}
  {open&&<ShareMenu trigger={trigger} channels={channels} conversation={conversation} onClose={()=>setOpen(false)} onShare={target=>{setOpen(false);onShare(target)}}/>}
 </section>;
}

function ShareMenu({trigger,channels,conversation,onClose,onShare}){
 const root=React.useRef(null),[spot,setSpot]=React.useState(null);
 React.useLayoutEffect(()=>{const put=()=>{const at=trigger.current?.getBoundingClientRect(),box=root.current?.getBoundingClientRect();if(at&&box)setSpot({left:Math.max(8,Math.min(at.right-box.width,innerWidth-box.width-8)),bottom:innerHeight-at.top+10})};put();window.addEventListener('resize',put);return()=>window.removeEventListener('resize',put)},[trigger]);
 React.useEffect(()=>{root.current?.querySelector('button')?.focus({preventScroll:true})},[]);
 React.useEffect(()=>{
  const away=event=>{if(!root.current?.contains(event.target)&&!trigger.current?.contains(event.target))onClose()};
  const key=event=>{
   if(event.key==='Escape'){event.preventDefault();event.stopPropagation();onClose();trigger.current?.focus();return}
   const step={ArrowDown:1,ArrowUp:-1}[event.key],items=[...root.current?.querySelectorAll('button')||[]];if(!step||!items.length)return;
   event.preventDefault();items[(items.indexOf(document.activeElement)+step+items.length)%items.length].focus();
  };
  document.addEventListener('pointerdown',away,true);document.addEventListener('keydown',key,true);
  return()=>{document.removeEventListener('pointerdown',away,true);document.removeEventListener('keydown',key,true)};
 });
 const empty=!conversation&&!channels.length;
 return createPortal(<div ref={root} className="voice-pop account-game-menu" role="menu" aria-label="Share your screen" style={spot||{visibility:'hidden',left:0,bottom:0}}><div className="voice-pop-main">
  <h3>Share your screen in</h3>
  {conversation&&<button type="button" role="menuitem" onClick={()=>onShare({conversation})}><Phone/><span><b>Call {conversation.title}</b></span></button>}
  {channels.map(channel=><button type="button" role="menuitem" key={channel.id} onClick={()=>onShare({channel})}><Volume2/><span><b>{channel.name}</b></span></button>)}
  {empty&&<p>Open a server with a voice channel, or a direct message, first.</p>}
 </div></div>,document.body);
}
