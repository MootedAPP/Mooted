// Quick replies: Ctrl + Up replies to the newest message and then steps up to older ones, Ctrl + Down steps back down,
// and stepping past the newest one stops replying. The keys are the quickReplyUp and quickReplyDown shortcuts.
import React from 'react';

const notices=new Set(['pin','poll-closed','join','thinking']);
export const canQuickReply=message=>Boolean(message)&&!message.pending&&!message.failed&&!message.ephemeral&&!message.call&&!message.pinTargetId&&!notices.has(message.system?.type);

// The message to reply to next, null to stop replying, or undefined to leave everything as it is.
// Forum posts and their replies are numbered separately, so messages are compared by element id.
export function quickReplyTarget(messages,current,step,elementId=message=>message.id){
 if(!messages.length)return undefined;
 const index=current?messages.findIndex(message=>elementId(message)===elementId(current)):-1;
 if(index<0)return step<0?messages.at(-1):current?null:undefined;
 const next=index+step;
 return next<0?undefined:next>=messages.length?null:messages[next];
}

// `elementId` gives a message's element id: only messages on the page can be stepped to.
export function useQuickReply({messages,replyingTo,onReply,onClear,elementId,skip,ready}){
 const latest=React.useRef(null);latest.current={messages,replyingTo,onReply,onClear,elementId,skip,ready};
 React.useEffect(()=>{
  const move=event=>{
   const now=latest.current;if(!now.ready())return;
   const list=now.messages.filter(message=>canQuickReply(message)&&!now.skip?.(message)&&document.getElementById(now.elementId(message)));
   const target=quickReplyTarget(list,now.replyingTo,event.detail,now.elementId);
   if(target===undefined)return;
   if(!target){now.onClear();return}
   now.onReply(target);
   requestAnimationFrame(()=>requestAnimationFrame(()=>document.getElementById(now.elementId(target))?.scrollIntoView({block:'nearest'})));
  };
  window.addEventListener('mooted-quick-reply',move);return()=>window.removeEventListener('mooted-quick-reply',move);
 },[]);
}
