import React from 'react';
import {createPortal} from 'react-dom';
import {placePicker} from './emoji-field-button.jsx';
import {Twemoji} from './twemoji.jsx';
import {memberIconRole,roleIconIsImage} from './role-icon.js';
import './role-icon.css';

const Mark=({icon})=>roleIconIsImage(icon)?<img src={icon} alt="" draggable={false} decoding="async"/>:<Twemoji>{icon}</Twemoji>;

/** The icon beside a member's name. Pointing at it shows the role's name. */
export function MemberRoleIcon({roles,member}){
 const role=memberIconRole(roles,member),[box,setBox]=React.useState(null),tip=React.useRef(null);
 React.useLayoutEffect(()=>{
  if(!box||!tip.current)return;
  // Centred over the icon, but never past the edge of the window; the arrow keeps pointing at the icon.
  const element=tip.current,half=element.offsetWidth/2,middle=box.left+box.width/2,left=Math.max(8+half,Math.min(innerWidth-8-half,middle)),under=box.top<element.offsetHeight+16;
  element.style.left=left-half+'px';element.style.top=(under?box.bottom+9:box.top-element.offsetHeight-9)+'px';
  element.style.setProperty('--role-tip-arrow',half+middle-left+'px');element.toggleAttribute('data-under',under);
 },[box,role?.name]);
 React.useEffect(()=>{if(!box)return;const hide=()=>setBox(null);window.addEventListener('scroll',hide,true);window.addEventListener('resize',hide);return()=>{window.removeEventListener('scroll',hide,true);window.removeEventListener('resize',hide)}},[box]);
 if(!role)return null;
 return <span className="member-role-icon" role="img" aria-label={`${role.name} role`} onPointerEnter={event=>{if(event.pointerType==='mouse')setBox(event.currentTarget.getBoundingClientRect())}} onPointerLeave={()=>setBox(null)} onClick={event=>{event.preventDefault();event.stopPropagation()}}><Mark icon={role.icon}/>{box&&createPortal(<span ref={tip} className="role-icon-tip" aria-hidden="true">{role.name}</span>,document.body)}</span>;
}
/** The mark before a role's name in lists: its icon, or its colour when it has none. */
export function RoleMark({role,colour}){
 return role.icon?<i className="role-mark-icon" aria-hidden="true"><Mark icon={role.icon}/></i>:<i style={{background:colour}}/>;
}

/** After a role's name on its label: colour dot, name, then this. */
export const RoleIcon=({role})=>role.icon?<i className="role-mark-icon" aria-hidden="true"><Mark icon={role.icon}/></i>:null;

/** Role settings: pick a picture or an emoji. A picture is only uploaded once the changes are saved. */
export function RoleIconField({icon,disabled,Picker,onEmoji,onFile,onRemove}){
 const [place,setPlace]=React.useState(null),[error,setError]=React.useState('');
 const button=React.useRef(null),popout=React.useRef(null),input=React.useRef(null);
 React.useEffect(()=>{
  if(!place)return;
  const outside=event=>{if(!popout.current?.contains(event.target)&&!button.current?.contains(event.target)&&!event.target.closest?.('.emoji-favourite-menu,.mobile-app-sheet'))setPlace(null)};
  const key=event=>{if(event.key==='Escape'){event.stopPropagation();setPlace(null)}};
  const close=()=>setPlace(null);
  document.addEventListener('mousedown',outside);document.addEventListener('keydown',key,true);window.addEventListener('resize',close);
  return()=>{document.removeEventListener('mousedown',outside);document.removeEventListener('keydown',key,true);window.removeEventListener('resize',close)};
 },[place]);
 const toggle=()=>{
  if(place)return setPlace(null);
  setError('');setPlace(placePicker(button.current.getBoundingClientRect(),null,{width:innerWidth,height:innerHeight}));
 };
 const choose=event=>{
  const file=event.target.files[0];event.target.value='';if(!file)return;
  if(!['image/png','image/jpeg','image/webp','image/gif'].includes(file.type)||file.size>3*1024*1024)return setError('Choose a PNG, JPG, WebP or GIF up to 3 MB.');
  setError('');onFile(file);
 };
 return <div className="role-icon-field">
  <span className="role-colour-label">Role icon</span>
  <small>Shows beside names in chat and next to the role in lists. Members use their highest role with an icon.</small>
  <div className="role-icon-row">
   <span className={`role-icon-preview${icon?'':' empty'}`} aria-hidden="true">{icon?<Mark icon={icon}/>:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3l7 3v5c0 4.6-2.9 8.2-7 10-4.1-1.8-7-5.4-7-10V6z"/></svg>}</span>
   <button type="button" disabled={disabled} onClick={()=>{setPlace(null);input.current.click()}}>Upload image</button>
   <button type="button" ref={button} disabled={disabled} aria-haspopup="dialog" aria-expanded={Boolean(place)} onClick={toggle}>Choose emoji</button>
   {icon&&<button type="button" className="role-icon-remove" disabled={disabled} onClick={()=>{setError('');onRemove()}}>Remove</button>}
   <input ref={input} hidden type="file" accept="image/png,image/jpeg,image/webp,image/gif" aria-label="Role icon image" onChange={choose}/>
  </div>
  {error&&<p className="role-icon-error" role="alert">{error}</p>}
  {place&&createPortal(<div ref={popout} className="emoji-field-popout" role="dialog" aria-label="Choose a role icon" style={place}>
   <Picker emojiOnly groups={[]} className="emoji-field-picker" onClose={()=>setPlace(null)} onPick={emoji=>{if(/^:\d+_/.test(emoji))setError('Server emojis can’t be used here. Upload the picture instead.');else if(emoji)onEmoji(emoji);setPlace(null)}}/>
  </div>,document.body)}
 </div>;
}
