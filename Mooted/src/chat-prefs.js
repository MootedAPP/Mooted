import React from 'react';

// Chat choices from Settings that individual messages need. App copies them here while it renders,
// so a message only redraws when one of the choices it uses changes.
const defaults={embeds:true,animateEmoji:true,hideBlocked:false,spoilers:'click',moderating:false,trustLinks:false,spellcheck:true,emoticons:false,cleanLinks:false,doubleClick:false,dmBanners:true};
let prefs=defaults;
const listeners=new Set();
export function setChatPrefs(settings={},moderating=false){
  const next={
    embeds:settings.renderEmbeds!==false,
    animateEmoji:settings.emojiAnimations!==false,
    hideBlocked:settings.hideBlockedMessages===true,
    spoilers:settings.spoilerDisplay||'click',
    moderating:Boolean(moderating),
    trustLinks:settings.trustAllLinks===true,
    spellcheck:settings.spellcheck!==false,
    emoticons:settings.convertEmoticons===true,
    cleanLinks:settings.stripLinkTracking===true,
    doubleClick:settings.doubleClickMessages===true,
    dmBanners:settings.showDmBanners!==false,
  };
  if(Object.keys(next).every(key=>next[key]===prefs[key]))return;
  prefs=next;
  queueMicrotask(()=>listeners.forEach(listener=>listener()));
}
export const chatPrefs=()=>prefs;
const subscribe=listener=>{listeners.add(listener);return()=>listeners.delete(listener)};
export const useChatPref=key=>React.useSyncExternalStore(subscribe,()=>prefs[key],()=>defaults[key]);
export const spoilersOpen=(display,moderating)=>display==='always'||display==='moderate'&&moderating;

const emoticons={':)':'🙂',':-)':'🙂',':D':'😄',':-D':'😄',';)':'😉',';-)':'😉',':(':'🙁',':-(':'🙁',":'(":'😢',':P':'😛',':-P':'😛',':p':'😛',':-p':'😛',':O':'😮',':o':'😮',':-O':'😮',':|':'😐',':-|':'😐',':/':'😕',':-/':'😕','B)':'😎','B-)':'😎','XD':'😆','xD':'😆','<3':'❤️','</3':'💔','>:(':'😠'};
const tracking=/^(?:utm_[a-z_]+|fbclid|gclid|dclid|gbraid|wbraid|msclkid|igshid|igsh|mc_cid|mc_eid|twclid|ttclid|yclid|vero_id|_hsenc|_hsmi|mkt_tok|ref_src)$/i;
const shareId=/(?:^|\.)(?:youtube\.com|youtu\.be|spotify\.com)$/i;
export function cleanLink(link){
  const start=link.indexOf('?');if(start<0)return link;
  let host;try{host=new URL(link).hostname}catch{return link}
  const hash=link.indexOf('#',start),end=hash<0?link.length:hash,parts=link.slice(start+1,end).split('&');
  const kept=parts.filter(part=>{const name=part.split('=')[0];return !tracking.test(name)&&!(name==='si'&&shareId.test(host))});
  return kept.length===parts.length?link:link.slice(0,start)+(kept.length?'?'+kept.join('&'):'')+link.slice(end);
}
/** Applies the sender's own text choices. Code and slash commands are left exactly as typed. */
export function prepareOutgoing(text,choices=prefs){
  if(!choices.emoticons&&!choices.cleanLinks||/^\/[a-z]/i.test(text))return text;
  return text.split(/(```[\s\S]*?```|`[^`\n]*`)/).map((part,index)=>{
    if(index%2)return part;
    if(choices.cleanLinks)part=part.replace(/https?:\/\/[^\s<>)]+/gi,cleanLink);
    if(choices.emoticons)part=part.replace(/(^|\s)(\S{2,4})(?=\s|$)/g,(match,space,token)=>Object.hasOwn(emoticons,token)?space+emoticons[token]:match);
    return part;
  }).join('');
}
/** Whether a double-click landed on the message itself, not on a link, picture or button in it. */
export const messageDoubleClicked=event=>prefs.doubleClick&&!event.target.closest('button,a,input,textarea,select,img,video,audio,pre,[contenteditable=true],[role=button],[role=dialog]');
