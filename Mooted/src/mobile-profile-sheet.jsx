import './mobile-profile-fixes.css';
import {dismissMobileSheet} from './mobile-sheet-dismiss.js';
import {useSheetDrag} from './use-sheet-drag.js';
import {useMobileAppSheet} from './mobile-app-sheet.jsx';
import React from 'react';
import {createPortal} from 'react-dom';
import {X} from 'lucide-react';

const query='(max-width:767px), (max-width:1023px) and (pointer:coarse)';
export function MobileProfileSheet({children,onClose,sheetClass='',label='User profile'}){
 const [mobile,setMobile]=React.useState(()=>matchMedia(query).matches);
 const panel=React.useRef(null),closeRef=React.useRef(onClose);
 closeRef.current=onClose;
 const sheetDrag=useSheetDrag(".mobile-profile-sheet",onClose);
 React.useEffect(()=>{const media=matchMedia(query),change=()=>setMobile(media.matches);media.addEventListener('change',change);return()=>media.removeEventListener('change',change)},[]);
 React.useEffect(()=>{if(!mobile)return;const previous=document.activeElement;panel.current?.focus({preventScroll:true});if(panel.current)panel.current.scrollTop=0;const key=event=>{if(document.querySelector('.moderator-actions-shade,.mobile-app-sheet-backdrop'))return;const sheets=[...document.querySelectorAll('.mobile-profile-sheet')];if(sheets.length&&sheets[sheets.length-1]!==panel.current)return;if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeRef.current()}if(event.key==='Tab'){const items=[...panel.current.querySelectorAll('button:not(:disabled),input,a[href],[tabindex="0"]')];const first=items[0],last=items.at(-1);if(event.shiftKey&&(document.activeElement===first||document.activeElement===panel.current)){event.preventDefault();last?.focus()}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}}};window.addEventListener('keydown',key,true);return()=>{window.removeEventListener('keydown',key,true);previous?.focus?.()}},[mobile]);
 if(!mobile)return children;
 return createPortal(<div className="mobile-profile-backdrop" onMouseDown={event=>{event.stopPropagation();if(event.target===event.currentTarget)dismissMobileSheet(panel.current,()=>closeRef.current())}}><div ref={panel} style={Object.fromEntries(Object.entries(children?.props?.style||{}).filter(([key])=>key.startsWith('--profile-')))} className={'mobile-profile-sheet'+(sheetClass?' '+sheetClass:'')} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>
  <div className="mobile-profile-grip" {...sheetDrag}><span/></div>
  <button className="mobile-profile-dismiss" aria-label="Close profile popout" onClick={()=>dismissMobileSheet(panel.current,()=>closeRef.current())}><X/></button>{children}
 </div></div>,document.body);
}
// Full profiles and webhook profiles: a bottom sheet on phones (same as every other profile), the centred dialog on computers.
export function ProfileSurface({children,onClose}){
 const mobile=useMobileAppSheet();
 if(mobile)return <MobileProfileSheet onClose={onClose} sheetClass="mobile-profile-sheet-full">{children}</MobileProfileSheet>;
 return <div className="full-profile-shade" onMouseDown={event=>event.target===event.currentTarget&&onClose?.()}>{children}</div>;
}
