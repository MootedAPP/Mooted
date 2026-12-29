import React from 'react';
import {BotInstallDialog} from './bot-install-dialog.jsx';
import {botInstallLink} from './bot-install-links.js';
export function InAppBotInstall({initial}){
 const [bot,setBot]=React.useState(initial);
 const close=React.useCallback(()=>{setBot(null);const url=new URL(location.href);for(const key of ['install_bot','install_community','install_permissions'])url.searchParams.delete(key);history.replaceState(history.state,'',url.pathname+url.search+url.hash)},[]);
 React.useEffect(()=>{
  const click=event=>{
   if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
   const anchor=event.target.closest?.('a[href]');if(!anchor||anchor.matches('.app-discovery-install,.bot-detail-add'))return;
   const intent=botInstallLink(anchor.href);if(!intent)return;
   event.preventDefault();event.stopImmediatePropagation();setBot(intent);
  };
  document.addEventListener('click',click,true);return()=>document.removeEventListener('click',click,true);
 },[]);
 return bot?<BotInstallDialog bot={bot} installOptions={bot} onClose={close}/>:null;
}
