// The Windows app's game overlay: tells it who is in the call, and carries out the buttons and replies pressed in it.
// Older versions of the app have no window.mootedDesktop.overlay, and then none of this runs.
import React from 'react';
import {refusePrivateChat} from './private-chat-pin.js';

const bridge=()=>typeof window==='undefined'?null:window.mootedDesktop?.overlay||null;
const id=value=>/^[\w-]{1,64}$/.test(String(value??''))?String(value):'';

// What the overlay shows for a call, or null when not in one.
export function overlayVoice(state,call){
  if(!call||state?.status!=='In voice chat')return null;
  return {
    channel:call.dmId?call.channel?.name||call.name||'Voice call':[call.channel?.name,call.community?.name].filter(Boolean).join(', '),
    muted:Boolean(state.muted),deafened:Boolean(state.deafened),
    people:(state.participants||[]).slice(0,50).map(person=>({
      id:String(person.peerId||person.id),name:person.displayName||person.username||'Someone',avatar:person.avatarUrl||'',
      speaking:Boolean(person.speaking),muted:Boolean(person.muted),deafened:Boolean(person.deafened),
    })),
  };
}

export function replyAddress(target){
  if(target?.type==='channel')return !target.forum&&id(target.channelId)&&`/api/channels/${id(target.channelId)}/messages`;
  return id(target?.conversationId)&&`/api/dms/${id(target.conversationId)}/messages`;
}

async function sendReply(target,text){
  const address=replyAddress(target);
  if(!address)throw Error('Open Mooted to reply to this one.');
  if(target.type!=='channel')refusePrivateChat(target.conversationId);
  const response=await fetch(address,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({content:text})});
  if(!response.ok)throw Error((await response.json().catch(()=>null))?.error||'Could not send. Try again.');
}

export function useDesktopOverlay(state,call,onLeave){
  const leave=React.useRef(onLeave);leave.current=onLeave;
  const voice=JSON.stringify(bridge()?overlayVoice(state,call):null);
  React.useEffect(()=>{bridge()?.voice(JSON.parse(voice))},[voice]);
  React.useEffect(()=>{
    const overlay=bridge();
    if(!overlay)return;
    const stop=overlay.onAction(action=>{
      if(action?.type==='mute')window.dispatchEvent(new Event('mooted-voice-mute'));
      else if(action?.type==='deafen')window.dispatchEvent(new Event('mooted-voice-deafen'));
      else if(action?.type==='leave')leave.current();
      else if(action?.type==='reply')sendReply(action.target,String(action.text||'')).then(()=>overlay.replied(action.id,true,''),error=>overlay.replied(action.id,false,error.message));
    });
    return()=>{overlay.voice(null);stop?.()};
  },[]);
}
