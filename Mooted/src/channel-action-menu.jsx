import React from 'react';
import {createPortal} from 'react-dom';
import {Link2,UserPlus,X} from 'lucide-react';
import {useSheetDrag} from './use-sheet-drag.js';
// Children of nested fragments get keys like ".1" again, so prefix them with their fragment's key to keep them unique.
const flatten=(children,prefix='')=>React.Children.toArray(children).flatMap(child=>child?.type===React.Fragment?flatten(child.props.children,prefix+child.key+'/'):[prefix&&React.isValidElement(child)?React.cloneElement(child,{key:prefix+child.key}):child]);
export function ChannelActionMenu({channel,communityId,position,onClose,onInvite,extras,children}){
 const [mobile,setMobile]=React.useState(()=>matchMedia('(max-width:767px), (max-width:1023px) and (pointer:coarse)').matches);
 const drag=useSheetDrag('.mobile-channel-action-sheet',onClose,{expandable:true});
 React.useEffect(()=>{const media=matchMedia('(max-width:767px), (max-width:1023px) and (pointer:coarse)'),change=()=>setMobile(media.matches);media.addEventListener('change',change);return()=>media.removeEventListener('change',change)},[]);
 React.useEffect(()=>{if(!mobile)return;const key=event=>{if(event.key==='Escape')onClose()};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[mobile,onClose]);
 const menuRef=React.useRef(null);
 React.useLayoutEffect(()=>{const menu=menuRef.current;if(!menu||mobile)return;const rect=menu.getBoundingClientRect(),top=Math.max(8,Math.min(position?.top||0,innerHeight-rect.height-8));menu.style.left=`${Math.max(8,Math.min(position?.left||0,innerWidth-rect.width-8))}px`;menu.style.top=`${top}px`;menu.style.maxHeight=`${innerHeight-top-8}px`},[mobile,position,extras]);
 const groups=[[]];for(const child of flatten(children)){if(child?.type==='hr'){groups.push([])}else if(child?.type==='button')groups.at(-1).push(child)}
 const label=child=>React.Children.toArray(child.props.children).filter(value=>typeof value==='string').join('').trim();
 const copy=groups.flat().filter(child=>label(child)==='Copy channel ID');
 const rest=groups.map(group=>group.filter(child=>!copy.includes(child))).filter(group=>group.length);
 if(!mobile)return createPortal(<div ref={menuRef} className="server-context-menu" style={{...position,zIndex:10000}} onMouseDown={event=>event.stopPropagation()}>{extras}{rest.map((group,index)=><React.Fragment key={index}>{index>0&&<hr/>}{group}</React.Fragment>)}{!!copy.length&&<><hr/>{copy}</>}</div>,document.body);
 return createPortal(<div className="mobile-channel-action-backdrop" onMouseDown={event=>{event.stopPropagation();if(event.target===event.currentTarget)onClose()}}><section className="mobile-channel-action-sheet server-context-menu" role="dialog" aria-modal="true" aria-label={`${channel.name} actions`} onMouseDown={event=>event.stopPropagation()}>
  <div className="mobile-channel-action-grip" {...drag}><span/></div><header><h2>{channel.name}</h2><button aria-label="Close channel menu" onClick={onClose}><X/></button></header>
  <main>
   {rest.flat().filter(child=>label(child)==='Open channel').map((child,index)=><div className="mobile-channel-action-group mobile-channel-open" key={'open-'+index}>{child}</div>)}
   {React.isValidElement(extras)?React.cloneElement(extras,{mobile:true}):extras}
   {rest.flat().filter(child=>label(child)==='Edit channel').map((child,index)=><div className="mobile-channel-action-group" key={'edit-'+index}>{child}</div>)}
  </main>
 </section></div>,document.body);
}
