import React from 'react';
import {useDraft} from './channel-draft.js';
import {rememberApplicationCommand} from './community-composer-input.jsx';
export function useDmCommands(conversationId,userId,draftStore){
 const [commands,setCommands]=React.useState([]),[selected,setSelected]=React.useState(null);
 const slash=useDraft(draftStore,text=>text.startsWith('/'));
 React.useEffect(()=>{
  let active=true,revision=0;setCommands([]);setSelected(null);
  const load=async()=>{const current=++revision;try{const response=await fetch(`/api/dms/${conversationId}/application-commands`),data=await response.json();if(active&&current===revision)setCommands(response.ok?data.commands||[]:[])}catch{if(active&&current===revision)setCommands([])}};
  void load();window.addEventListener('mooted-user-apps-updated',load);window.addEventListener('focus',load);
  return()=>{active=false;window.removeEventListener('mooted-user-apps-updated',load);window.removeEventListener('focus',load)};
 },[conversationId,userId,slash]);
 const parse=text=>text.trim().match(/^\/([a-z][a-z0-9_-]*)(?:\s+([\s\S]*))?$/i);
 const command=useDraft(draftStore,text=>{const match=parse(text),matching=match?commands.filter(command=>command.name===match[1].toLowerCase()):[];return matching.find(item=>item.applicationId===selected)||matching[0]||null});
 const run=async fields=>{
  if(!command)return false;
  const match=parse(draftStore.read());
  const response=await fetch(`/api/dms/${conversationId}/interactions`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({applicationId:command.applicationId,name:command.name,arguments:fields?.applicationId===command.applicationId?fields.arguments:match?.[2]||'',...(fields?.applicationId===command.applicationId?{options:fields.options}:{})})}),data=await response.json();
  if(!response.ok)throw Error(data.error||'Could not run command.');
  rememberApplicationCommand(userId,command);setSelected(null);return true;
 };
 return {commands,command,selected,select:command=>setSelected(command.applicationId),run};
}
