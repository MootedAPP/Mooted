import {Twemoji} from './twemoji.jsx';
import React from 'react';
import {createPortal} from 'react-dom';
import {Plus} from 'lucide-react';
import {useSheetDrag} from './use-sheet-drag.js';
import {useQuickEmojis,rememberPickedEmoji} from './emoji-picker-rail.jsx';
import './message-action-menu.css';
const NO_EMOJIS=[];
const flatten=children=>React.Children.toArray(children).flatMap(child=>child?.type===React.Fragment?flatten(child.props.children):[child]);
const label=node=>React.Children.toArray(node.props.children).filter(item=>typeof item==='string').join('').trim();
// The emojis at the top of the right-click menu: the ones this person uses most.
export function QuickReactions({customEmojis=NO_EMOJIS,onPick}){
 const quick=useQuickEmojis(customEmojis,4);
 return quick.map(emoji=><button type="button" key={emoji.key} aria-label={`React with ${emoji.name?`:${emoji.name}:`:emoji.token}`} onClick={()=>{onPick(emoji.token);rememberPickedEmoji(emoji)}}>{emoji.imageUrl?<img className="quick-custom-emoji" src={emoji.imageUrl} alt=""/>:<Twemoji>{emoji.token}</Twemoji>}</button>);
}
export function MessageActionMenu({children,className,style,onClose,onReact,anchor,customEmojis=NO_EMOJIS,reactions=NO_EMOJIS}){
 const quick=useQuickEmojis(customEmojis,5);
 const [mobile,setMobile]=React.useState(()=>matchMedia('(max-width:767px), (max-width:1023px) and (pointer:coarse)').matches);
 const drag=useSheetDrag('.mobile-message-action-sheet',onClose,{expandable:true});
 React.useEffect(()=>{const media=matchMedia('(max-width:767px), (max-width:1023px) and (pointer:coarse)'),change=()=>setMobile(media.matches);media.addEventListener('change',change);return()=>media.removeEventListener('change',change)},[]);
 React.useEffect(()=>{if(!mobile)return;const close=event=>{if(event.key==='Escape')onClose()};document.addEventListener('keydown',close);return()=>document.removeEventListener('keydown',close)},[mobile,onClose]);
 const desktopRef=React.useRef(null);
 const [menuPoint,setMenuPoint]=React.useState(null);
 // anchor: {x,y} for a pointer position, or {x,y,alignRight,flipY} to hang the menu off a button (right edges aligned, flipping above it when there is no room below).
 React.useLayoutEffect(()=>{if(mobile||!anchor||!desktopRef.current)return;const rect=desktopRef.current.getBoundingClientRect();let left=anchor.alignRight?anchor.x-rect.width:anchor.x+3,top=anchor.y+3;if(anchor.flipY!=null&&top+rect.height>innerHeight-8)top=anchor.flipY-rect.height-4;setMenuPoint({left:Math.max(8,Math.min(left,innerWidth-rect.width-8)),top:Math.max(8,Math.min(top,innerHeight-rect.height-8))})},[mobile,anchor?.x,anchor?.y,anchor?.alignRight,anchor?.flipY]);
 if(!mobile&&anchor)return createPortal(<div ref={desktopRef} className={className+' pointer-message-menu'} style={{...style,position:'fixed',left:menuPoint?.left??anchor.x+3,top:menuPoint?.top??anchor.y+3,visibility:menuPoint?'visible':'hidden',right:'auto',bottom:'auto',maxHeight:'calc(100vh - 16px)',overflowY:'auto',zIndex:10030}} onMouseDown={event=>event.stopPropagation()} onContextMenu={event=>event.preventDefault()}>{children}</div>,document.body);
 if(!mobile)return <div className={className} style={style} onMouseDown={event=>event.stopPropagation()}>{children}</div>;
 const buttons=flatten(children).filter(node=>node?.type==='button'&&node.props.onClick),find=pattern=>buttons.filter(node=>pattern.test(label(node)));
 const groups=[find(/^Add reaction/),find(/^(Mark as|Reply$|Forward$)/),find(/bookmark/i),find(/^(Copy message link|Copy text|Speak message|Copy message ID)/),find(/^(Edit message|Pin message|Unpin message)/),find(/^(Report message|Delete message)/)];
 const used=new Set(groups.flat());const extra=buttons.filter(node=>!used.has(node));if(extra.length)groups.splice(-1,0,extra);
 const reaction=groups[0][0];
 // The row of emojis at the top already has a + for the full picker.
 if(reaction&&onReact)groups[0]=[];
 return createPortal(<div className="mobile-message-action-backdrop" onMouseDown={event=>{event.stopPropagation();if(event.target===event.currentTarget)onClose()}}><section className="mobile-message-action-sheet" role="dialog" aria-modal="true" aria-label="Message actions" onMouseDown={event=>event.stopPropagation()}><div className="mobile-message-action-grip" aria-label="Drag up to expand or down to close" {...drag}><span/></div><div className="mobile-message-action-scroll">{reaction&&onReact&&<div className="mobile-message-reactions">{quick.map(emoji=><button key={emoji.key} className={reactions.some(item=>item.emoji===emoji.token&&item.reacted)?'on':undefined} aria-label={`React with ${emoji.name?`:${emoji.name}:`:emoji.token}`} onClick={()=>{onReact(emoji.token);onClose();rememberPickedEmoji(emoji)}}>{emoji.imageUrl?<img src={emoji.imageUrl} alt=""/>:<Twemoji>{emoji.token}</Twemoji>}</button>)}<button aria-label="More reactions" onClick={reaction.props.onClick}><Plus/></button></div>}{groups.filter(group=>group.length).map((group,index)=><div className="mobile-message-action-group" key={index}>{group.map((button,index)=>React.cloneElement(button,{key:index,onClick:event=>{button.props.onClick(event);onClose()}}))}</div>)}</div></section></div>,document.body);
}

