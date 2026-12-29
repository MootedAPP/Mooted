import React from 'react';
import {createPortal} from 'react-dom';
import {ArrowDownToLine,X} from 'lucide-react';
import {webAppInstall} from './web-app-install.js';
import './install-app.css';
import {isMootedDesktop} from './client-info.js';
export const useWebAppInstall=()=>React.useSyncExternalStore(webAppInstall.subscribe,webAppInstall.getSnapshot,webAppInstall.getSnapshot);
export function InstallAppButton(){
 const state=useWebAppInstall(),[open,setOpen]=React.useState(false),dialog=React.useRef(null),trigger=React.useRef(null);
 React.useEffect(()=>{if(state.installed)setOpen(false)},[state.installed]);
 React.useEffect(()=>{
  if(!open)return;dialog.current?.querySelector('button')?.focus({preventScroll:true});
  const key=event=>{if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();setOpen(false);trigger.current?.focus()}if(event.key==='Tab'){const buttons=[...dialog.current.querySelectorAll('button:not(:disabled)')],first=buttons[0],last=buttons.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus()}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}}};
  document.addEventListener('keydown',key,true);return()=>document.removeEventListener('keydown',key,true);
 },[open]);
 if(state.installed||isMootedDesktop())return null;
 const ua=navigator.userAgent,ios=/iPhone|iPad|iPod/.test(ua)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
 const steps=ios?['Open Mooted in Safari and tap Share.','Choose Add to Home Screen.','Leave Open as Web App enabled if shown, then tap Add.']:/Android/.test(ua)?['Open your browser menu.','Choose Install app or Add to Home screen.','Confirm to add Mooted to your apps.']:/Macintosh/.test(ua)&&/Safari/.test(ua)&&!/Chrome|Chromium/.test(ua)?['In Safari, open the File menu.','Choose Add to Dock.','Confirm to add Mooted.']:['Look for the install icon in your browser’s address bar or menu.','Choose Install Mooted or Install this site as an app.','Confirm to open Mooted in its own window.'];
 const install=async()=>{if(state.available){const prompted=await webAppInstall.prompt();if(!prompted)setOpen(true)}else setOpen(true)};
 return <><button ref={trigger} type="button" className="server-button ghost install-app-trigger" aria-label="Install Mooted" title="Install Mooted" disabled={state.busy} onClick={install}><ArrowDownToLine/><span className="server-rail-row-copy"><b>Install app</b></span></button>{open&&createPortal(<div className="install-app-shade" onPointerDown={event=>{if(event.target===event.currentTarget){setOpen(false);trigger.current?.focus()}}}><section ref={dialog} className="install-app-dialog" role="dialog" aria-modal="true" aria-labelledby="install-mooted-title"><button type="button" className="install-app-close" aria-label="Close installation instructions" onClick={()=>{setOpen(false);trigger.current?.focus()}}><X/></button><img src="/mooted-app-icon-192.png" alt=""/><h2 id="install-mooted-title">Install Mooted</h2><p>Open Mooted from your home screen, dock or desktop in its own app window.</p>{state.error&&<p role="alert">{state.error}</p>}{!window.isSecureContext?<p>Open Mooted over HTTPS to install the web app.</p>:<ol>{steps.map(step=><li key={step}>{step}</li>)}</ol>}{state.available&&<button type="button" className="install-app-confirm" disabled={state.busy} onClick={install}>{state.busy?'Opening installer…':'Install Mooted'}</button>}<small>If installation isn’t offered, try Chrome, Edge or Safari.</small></section></div>,document.body)}</>;
}
