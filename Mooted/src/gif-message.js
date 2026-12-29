// Message media from this origin or a known GIF provider loads automatically; any other host waits for a
// click, so a sender cannot log who viewed the message.
export const knownGifHost=src=>{try{const url=new URL(src,location.href);return url.origin===location.origin||url.protocol==='https:'&&/(^|\.)(klipy\.com|giphy\.com|tenor\.com|imgur\.com)$/i.test(url.hostname)}catch{return false}};

// Keep captions and ordinary links; hide a resolved GIF's redundant share URL.
export function visibleMessageText(message){
 const text=String(message?.content||'');
 if(!message?.imageUrl)return text;
 return text.replace(/https?:\/\/[^\s<>()]+/gi,raw=>{
  try{const url=new URL(raw.replace(/[.,!?:;]+$/,''));
   return url.href===message.imageUrl||(/(^|\.)(klipy\.com|giphy\.com|tenor\.com)$/.test(url.hostname)&&/^\/(gifs?|view)\//.test(url.pathname))?'':raw;
  }catch{return raw}
 }).trim();
}
