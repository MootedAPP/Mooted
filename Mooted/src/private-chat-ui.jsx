// The lock button in a direct message, the window it opens, the lines above the composer, and files that are being opened.
import React from 'react';
import {createPortal} from 'react-dom';
import {Check,Copy,FileLock2,KeyRound,Lock,LockOpen,TriangleAlert,X} from 'lucide-react';
import {openPrivateFile,setPrivateChat} from './private-chats.js';
import {onFileOpened,openedFile} from './private-files.js';
import {attachmentLabel} from './voice-message-format.js';
import {RECOVERY_LINK_MS} from './private-recovery-link.js';
import './private-chats.css';

function useBusy(){
 const [busy,setBusy]=React.useState(false),[error,setError]=React.useState('');
 const run=async task=>{if(busy)return;setBusy(true);setError('');try{return await task()}catch(problem){setError(problem.message||'Check your connection and try again.')}finally{setBusy(false)}};
 return {busy,error,run};
}

function RecoveryPart({care}){
 const {busy,error,run}=useBusy(),[code,setCode]=React.useState(''),[typed,setTyped]=React.useState(''),[copied,setCopied]=React.useState(false),[replace,setReplace]=React.useState(false);
 const kept=care.keptCode(),until=code||kept?new Date(kept?.until||Date.now()+RECOVERY_LINK_MS).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):'',box=React.useRef(null),opened=React.useRef(null);
 const make=()=>run(async()=>{setCode(await care.makeRecovery());setCopied(false);setReplace(false)});
 // The link in the official message goes straight to the code, and makes one if there is none yet.
 React.useEffect(()=>{
  const link=care.link;if(!link||!care.recovery||opened.current===link)return;opened.current=link;
  requestAnimationFrame(()=>box.current?.scrollIntoView({block:'nearest'}));
  if(kept)setCode(kept.code);else if(!link.expired&&care.recovery==='none')void make();
 },[care.link,care.recovery]);
 return <section ref={box} className="private-chat-part"><h3>Recovery code</h3>
  {code?<><p>Save this somewhere safe, like a password manager. You need it to read your private messages on a new device. You can see it again on this device until {until}. After that nobody can show it, not even Mooted.</p><output className="private-chat-code">{code}</output>
    <div><button type="button" className="primary" onClick={()=>navigator.clipboard?.writeText(code).then(()=>setCopied(true)).catch(()=>{})}>{copied?<Check/>:<Copy/>}{copied?'Copied':'Copy code'}</button><button type="button" onClick={()=>setCode('')}>I’ve saved it</button></div></>
  :care.recovery==='elsewhere'&&!replace?<form onSubmit={event=>{event.preventDefault();if(typed.trim())void run(async()=>{await care.recover(typed);setTyped('')})}}><p>Enter your recovery code to read older private messages on this device.</p>
    <input value={typed} onChange={event=>setTyped(event.target.value)} aria-label="Recovery code" placeholder="Recovery code" autoComplete="off" autoCapitalize="characters" spellCheck={false}/>
    <div><button className="primary" disabled={busy||!typed.trim()}>{busy?'Opening messages…':'Open my messages'}</button><button type="button" disabled={busy} onClick={()=>setReplace(true)}>I lost my code</button></div></form>
  :care.recovery==='elsewhere'?<><p>A new code replaces the lost one. Messages this device can’t open now will stay closed here.</p><div><button type="button" className="danger" disabled={busy} onClick={make}>{busy?'Making a code…':'Make a new code'}</button><button type="button" disabled={busy} onClick={()=>setReplace(false)}>Back</button></div></>
  :care.recovery==='on'?<><p>Your recovery code is set up. New devices can read your private messages once you enter it.{kept?` You can see it here until ${until}.`:care.link?' It can only be shown for an hour after it is made, on the device that made it.':''}</p><div>{kept&&<button type="button" className="primary" onClick={()=>{setCode(kept.code);setCopied(false)}}>Show my code</button>}<button type="button" disabled={busy} onClick={make}>{busy?'Making a code…':'Replace my code'}</button></div></>
  :<><p>{care.link?.expired&&'That link has run out, but you can still get a code here. '}Without one, signing out for good or clearing your browser loses these messages.</p><div><button type="button" className="primary" disabled={busy||!care.recovery} onClick={make}>{busy?'Making a code…':'Get a recovery code'}</button></div></>}
  {error&&<p className="private-chat-error" role="alert">{error}</p>}
 </section>;
}

function SafetyPart({care,name}){
 const {busy,error,run}=useBusy(),safety=care.safety;if(!safety?.code)return null;
 return <section className="private-chat-part"><h3>Safety check{safety.checked&&!safety.changed&&<small>Checked</small>}</h3>
  {safety.changed&&<p className="private-chat-warning"><TriangleAlert/><span>{safety.theirs&&safety.mine?<>You and <b>{name}</b> both have a new device</>:safety.theirs?<><b>{name}</b> has a new device</>:'You have a new device'} that can read this chat. If you didn’t expect that, ask before you carry on.</span></p>}
  <p>Compare these numbers with <b>{name}</b> in person or on a call. If they match, nobody else’s device is reading along.</p>
  <output className="private-chat-code is-numbers">{safety.code.split(' ').map((part,index)=><span key={index}>{part}</span>)}</output>
  <div><button type="button" className="primary" disabled={busy||safety.checked&&!safety.changed} onClick={()=>run(()=>care.accept(true))}><Check/>They match</button>{safety.changed&&<button type="button" disabled={busy} onClick={()=>run(()=>care.accept(false))}>I know about this device</button>}</div>
  {error&&<p className="private-chat-error" role="alert">{error}</p>}
 </section>;
}

export function PrivateChatButton({chat,care,conversation,account,name,onChanged}){
 const {open,setOpen}=care,{busy,error,run}=useBusy(),panel=React.useRef(null),label=chat.on?'Private chat is on':'Private chat',waiting=chat.state==='asked'&&chat.mine;
 const change=on=>run(async()=>{await setPrivateChat(account,conversation.id,on);setOpen(false);await onChanged()});
 React.useEffect(()=>setOpen(false),[conversation.id]);
 React.useEffect(()=>{if(!open)return;panel.current?.focus();const close=event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();setOpen(false)}};window.addEventListener('keydown',close,true);return()=>window.removeEventListener('keydown',close,true)},[open]);
 return <><button type="button" className={`dm-header-icon private-chat-button${chat.on?' is-on':''}`} title={label} aria-label={label} onClick={()=>setOpen(true)}>{chat.on?<Lock/>:<LockOpen/>}</button>
  {open&&createPortal(<div className="private-chat-shade" onMouseDown={event=>event.target===event.currentTarget&&setOpen(false)}>
   <section className="private-chat-window" role="dialog" aria-modal="true" aria-label="Private chat" tabIndex={-1} ref={panel}>
    <header><h2>Private chat <small>Beta</small></h2><button type="button" aria-label="Close" onClick={()=>setOpen(false)}><X/></button></header>
    <div className="private-chat-body">
     <p>{chat.on?<>New messages and photos here are locked on your device. Only you and <b>{name}</b> can open them. Mooted can’t.</>:<>Lock new messages and photos so only you and <b>{name}</b> can open them. Mooted can’t. <b>{name}</b> has to agree first.</>}</p>
     {chat.on&&<><SafetyPart care={care} name={name}/><RecoveryPart care={care}/></>}
     <details open={!chat.on}><summary>Good to know{chat.on&&<small/>}</summary><ul>
      <li>Bot commands, link previews and forwarding are off here.</li>
      <li>Notifications don’t show what these messages say. Search runs on your device.</li>
      <li>Mooted can still see who you message and when, the size of files, and reactions.</li>
      <li>GIFs load from KLIPY, so KLIPY can see that your device opened one.</li>
      <li>If you report a message, what it says is sent to Mooted’s safety team.</li>
     </ul></details>
     {error&&<p className="private-chat-error" role="alert">{error}</p>}
    </div>
    <footer><button type="button" onClick={()=>setOpen(false)}>Close</button>
     {chat.on||waiting?<button type="button" className="danger" disabled={busy} onClick={()=>change(false)}>{waiting?'Cancel request':'Turn off'}</button>
      :<button type="button" className="primary" disabled={busy} onClick={()=>change(true)}>{busy?'Setting up…':chat.state==='asked'?'Turn on':`Ask ${name}`}</button>}
    </footer>
   </section></div>,document.body)}</>;
}

const laterKey=account=>`mooted-private:${account}:recovery-later`;
export function PrivateChatBar({chat,care,conversation,account,name,onChanged}){
 const {busy,error,run}=useBusy(),[later,setLater]=React.useState(()=>{try{return localStorage.getItem(laterKey(account))==='1'}catch{return false}});
 const change=on=>run(async()=>{await setPrivateChat(account,conversation.id,on);await onChanged()}),problem=error&&<em role="alert">{error}</em>;
 if(chat.state==='asked'&&chat.mine)return <div className="private-chat-bar"><Lock/><span>Waiting for <b>{name}</b> to agree to a private chat. Messages are still normal until then.{problem}</span><button type="button" disabled={busy} onClick={()=>change(false)}>Cancel</button></div>;
 if(chat.state==='asked')return <div className="private-chat-bar"><Lock/><span><b>{name}</b> wants to make this chat private, so only the two of you can read new messages.{problem}</span><button type="button" disabled={busy} onClick={()=>change(false)}>Not now</button><button type="button" className="primary" disabled={busy} onClick={()=>change(true)}>{busy?'Setting up…':'Turn on'}</button></div>;
 if(chat.turnedOff)return <div className="private-chat-bar is-warning"><LockOpen/><span>Private chat was turned off{chat.by?<> by <b>{chat.by===account?'you':name}</b></>:''}. New messages here won’t be locked.</span><button type="button" onClick={chat.acceptOff}>OK</button></div>;
 if(!chat.on)return null;
 if(care.safety?.changed)return <div className="private-chat-bar is-warning"><TriangleAlert/><span>{care.safety.theirs?<><b>{name}</b> has</>:'You have'} a new device that can read this chat.{problem}</span><button type="button" disabled={busy} onClick={()=>run(()=>care.accept(false))}>OK</button><button type="button" className="primary" onClick={()=>care.setOpen(true)}>Check</button></div>;
 if(care.recovery==='elsewhere')return <div className="private-chat-bar"><KeyRound/><span>Enter your recovery code to read older private messages on this device.</span><button type="button" className="primary" onClick={()=>care.setOpen(true)}>Enter code</button></div>;
 if(care.recovery==='none'&&!later)return <div className="private-chat-bar"><KeyRound/><span>Get a recovery code so you don’t lose your private messages.</span><button type="button" onClick={()=>{try{localStorage.setItem(laterKey(account),'1')}catch{}setLater(true)}}>Later</button><button type="button" className="primary" onClick={()=>care.setOpen(true)}>Get code</button></div>;
 return null;
}

// Stands in for files until they are opened, at the size they will have, so the chat does not jump.
export function PrivateFiles({files,account}){
 const box=React.useRef(null),[,redraw]=React.useReducer(value=>value+1,0),failed=files.some(file=>openedFile(file)?.error);
 const open=React.useCallback(()=>files.forEach(file=>openPrivateFile(account,file)),[files,account]);
 React.useEffect(()=>onFileOpened(redraw),[]);
 React.useEffect(()=>{const watch=new IntersectionObserver(entries=>{if(entries.some(entry=>entry.isIntersecting)){watch.disconnect();open()}},{rootMargin:'600px'});watch.observe(box.current);return()=>watch.disconnect()},[open]);
 const first=files[0],width=Math.min(first.width||260,360),label=files.length>1?files.length+' files':attachmentLabel(first.name);
 return <div ref={box} className={`private-file${first.width?' has-size':''}`} style={first.width?{width,aspectRatio:`${first.width} / ${first.height}`}:undefined}><FileLock2/>{failed?<><span>This file couldn’t be opened.</span><button type="button" onClick={open}>Try again</button></>:<span>Opening {label==='Image attachment'?'photo':label.toLowerCase()}…</span>}</div>;
}
