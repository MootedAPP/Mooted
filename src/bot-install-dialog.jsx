import React from 'react';
import {createPortal} from 'react-dom';
import {X} from 'lucide-react';
import {BotInstallPage} from './developer-bot-panel.jsx';
import './developer-portal.css';
import './bot-install-dialog.css';

export function BotInstallDialog({bot,onClose,installOptions}){
 const panel=React.useRef(null),busyRef=React.useRef(false);
 const [busy,setBusy]=React.useState(false);
 busyRef.current=busy;
 React.useEffect(()=>{
  const previous=document.activeElement;panel.current?.focus();
  const key=event=>{
   if(event.key==='Escape'&&panel.current?.querySelector('.mooted-select[aria-expanded=true]'))return;
   if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();if(!busyRef.current)onClose()}
   if(event.key==='Tab'){
    const buttons=[...panel.current.querySelectorAll('button:not(:disabled),a[href],select,input:not(:disabled)')].filter(node=>node.getClientRects().length);
    if(!buttons.length)return;
    if(event.shiftKey&&(document.activeElement===buttons[0]||document.activeElement===panel.current)){event.preventDefault();buttons.at(-1).focus()}
    else if(!event.shiftKey&&(document.activeElement===buttons.at(-1)||document.activeElement===panel.current)){event.preventDefault();buttons[0].focus()}
   }
  };
  window.addEventListener('keydown',key,true);
  return()=>{window.removeEventListener('keydown',key,true);if(previous?.isConnected)previous.focus()};
 },[onClose]);
 return createPortal(<div className="bot-install-dialog-shade" onMouseDown={event=>{if(event.target===event.currentTarget&&!busyRef.current)onClose()}}><section className="bot-install-dialog" ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label={`Add ${bot.name} to Mooted`}><button className="bot-install-close" type="button" aria-label="Close" disabled={busy} onClick={onClose}><X/></button><BotInstallPage installOptions={installOptions} previewBot={bot} onBusyChange={setBusy} applicationId={bot.id} onClose={onClose} onNavigate={path=>{onClose();location.assign(path)}}/></section></div>,document.body);
}
