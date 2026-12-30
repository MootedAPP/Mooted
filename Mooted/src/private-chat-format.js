// What is inside a private message once it is opened. Everything here came from someone else's device, so only known
// fields in the expected shape are kept.
import {CHAT_MEDIA_TYPES} from './chat-media.js';
import {VOICE_MESSAGE_TYPES} from './voice-message-format.js';

export const PRIVATE_PLACEHOLDER='🔒 Private message';
export const MAX_PRIVATE_FILES=30;
const words=(value,limit)=>typeof value==='string'?value.slice(0,limit):'';
// Only plain media. A web page or an SVG opened from a private file would run inside Mooted.
export const privateFileType=type=>Object.hasOwn(CHAT_MEDIA_TYPES,type||'')||Object.hasOwn(VOICE_MESSAGE_TYPES,type||'')?type:'';
const size=value=>Number.isFinite(value)&&value>0&&value<=20000?Math.round(value):undefined;

function cleanFile(file){
 const type=privateFileType(file?.type),extension=CHAT_MEDIA_TYPES[type]||VOICE_MESSAGE_TYPES[type];
 if(!type||!/^\/community-uploads\/[0-9a-f]{32}\/locked\.bin$/.test(file.url)||typeof file.info!=='string'||file.info.length>1000)return null;
 // The end of the name decides how the file is shown, so it always matches its type.
 const stem=words(file.name,200).replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').replace(/\.[^.]{1,5}$/,'').slice(0,160)||'file';
 return {url:file.url,info:file.info,type,name:stem+extension,width:size(file.width),height:size(file.height)};
}
const gifAddress=value=>{try{const url=new URL(value);return url.protocol==='https:'&&/(^|\.)klipy\.com$/i.test(url.hostname)?url.href:''}catch{return ''}};

export function cleanPrivateContent(value){
 const files=(Array.isArray(value?.files)?value.files:[]).slice(0,10).map(cleanFile).filter(Boolean);
 const emojis=(Array.isArray(value?.emojis)?value.emojis:[]).slice(0,MAX_PRIVATE_FILES-10).map(emoji=>({communityId:Number(emoji?.communityId)||0,name:words(emoji?.name,32),file:cleanFile(emoji?.file)})).filter(emoji=>emoji.communityId&&/^[a-z0-9_]{2,32}$/i.test(emoji.name)&&emoji.file?.type.startsWith('image/'));
 return {text:words(value?.body,20000),...(files.length?{files}:{}),...(emojis.length?{emojis}:{}),...(gifAddress(value?.gif)?{gif:gifAddress(value.gif)}:{}),...(value?.sticker===true&&files.length===1?{sticker:true}:{})};
}
