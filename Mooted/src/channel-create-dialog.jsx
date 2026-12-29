import React from 'react';
import {createPortal} from 'react-dom';
import {Hash,Volume2,Link2,MessagesSquare,X,Check,Lock,RadioTower,Images} from 'lucide-react';
import {AnnouncementIcon} from './announcement-icon.jsx';
import {MobileAppSheet,useMobileAppSheet} from './mobile-app-sheet.jsx';
import './channel-create-dialog.css';
// [value, label, description, icon]
export const CHANNEL_TYPES=[
 ['text','Text','Send messages, images, GIFs and emoji',Hash],
 ['voice','Voice','Hang out with voice, video and screen share',Volume2],
 ['stage','Stage','Host talks and events for a large audience',RadioTower],
 ['announcement','Announcement','Post updates other communities can follow',AnnouncementIcon],
 ['link','Link','Shortcut to an external website',Link2],
 ['forum','Forum','Posts organised by topic and tags',MessagesSquare],
 ['media','Media','Posts built around images and videos',Images],
];
export function ChannelCreateDialog({kind,setKind,name,setName,url,setUrl,isPrivate=false,setPrivate,detail,error,onClose,onSubmit}){
 const [busy,setBusy]=React.useState(false),[submitError,setSubmitError]=React.useState('');
 const selected=CHANNEL_TYPES.find(type=>type[0]===kind)||CHANNEL_TYPES[0],Icon=selected[3];
 // On mobile the dialog is a bottom sheet (like the server menu sheet).
 const mobile=useMobileAppSheet(),close=()=>{if(!busy)onClose()};
 React.useEffect(()=>{if(mobile)return;const key=e=>{if(e.key==='Escape'&&!busy)onClose()};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[busy,onClose,mobile]);
 const form=<form className="channel-create-dialog ccd-v2" role={mobile?undefined:'dialog'} aria-modal={mobile?undefined:'true'} aria-labelledby="channel-create-title" onSubmit={async e=>{if(busy){e.preventDefault();return}setBusy(true);setSubmitError('');try{await onSubmit(e)}catch{setSubmitError('Could not create this channel. Please try again.')}finally{setBusy(false)}}}>
  <header><h2 id="channel-create-title">Create channel</h2><button type="button" className="ccd-close" aria-label="Close" disabled={busy} onClick={close}><X size={22}/></button></header>
  <main>
   <h3 className="ccd-label">Channel type</h3>
   <div className="ccd-types" role="radiogroup" aria-label="Channel type">
    {CHANNEL_TYPES.map(([value,label,help,TypeIcon])=><label key={value} className={`ccd-type${kind===value?' selected':''}`}>
     <input type="radio" name="channel-kind" value={value} checked={kind===value} disabled={busy} onChange={()=>setKind(value)}/>
     <span className="ccd-radio" aria-hidden="true"/>
     <span className="ccd-type-icon" aria-hidden="true"><TypeIcon/></span>
     <span className="ccd-type-copy"><b>{label}</b><small>{help}</small></span>
    </label>)}
   </div>
   <label className="ccd-label" htmlFor="channel-create-name">Channel name</label>
   <div className="ccd-name"><Icon aria-hidden="true"/><input id="channel-create-name" autoFocus required maxLength={100} value={name} onChange={e=>setName(e.target.value)} placeholder="new-channel" disabled={busy}/></div>
   {kind==='link'&&<><label className="ccd-label" htmlFor="channel-create-url">Website URL</label><div className="ccd-name"><Link2 aria-hidden="true"/><input id="channel-create-url" type="url" required value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://example.com" disabled={busy}/></div></>}
   {setPrivate&&<div className="ccd-private"><div><b><Lock aria-hidden="true"/>Private channel</b><p>Only selected members and roles will be able to view this channel.</p></div>
    <button type="button" role="switch" aria-checked={isPrivate} aria-label="Private channel" className={`ccd-switch${isPrivate?' on':''}`} disabled={busy} onClick={()=>setPrivate(!isPrivate)}><span>{isPrivate?<Check/>:<X/>}</span></button></div>}
   {(error||submitError)&&<p className="channel-create-error" role="alert">{error||submitError}</p>}
  </main>
  <footer><button type="button" className="ccd-cancel" disabled={busy} onClick={close}>Cancel</button><button className="ccd-submit" disabled={busy||!name.trim()}>{busy?'Creating…':'Create channel'}</button></footer>
 </form>;
 if(mobile)return <MobileAppSheet title="Create channel" kind="create-channel" header={false} onClose={close}>{form}</MobileAppSheet>;
 return createPortal(<div className="channel-create-shade" onMouseDown={e=>{if(e.target===e.currentTarget&&!busy)onClose()}}>{form}</div>,document.body);
}
