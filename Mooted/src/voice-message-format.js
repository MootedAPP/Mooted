import {isSticker} from './stickers.js';
// A voice message is an ordinary chat attachment whose file name carries its length and waveform:
//   voice-message-d12.4-w0f3k….m4a
// The URL travels with forwards, exports and snapshots, so the player always knows both without extra storage.
// The extensions are audio-only on purpose: .webm and .mp4 mean video everywhere else in the app.
export const VOICE_MESSAGE_TYPES={'audio/mp4':'.m4a','audio/webm':'.weba','audio/ogg':'.oga'};
export const VOICE_MESSAGE_MAX_SECONDS=300;
export const VOICE_WAVEFORM_BARS=48;
const NAME=/^voice-message-d(\d{1,3}(?:\.\d)?)-w([0-9a-z]{8,64})\.(?:m4a|weba|oga)$/;

export function voiceMessageName(seconds,levels,type){
  const length=Math.min(VOICE_MESSAGE_MAX_SECONDS,Math.max(.1,Number(seconds)||0)).toFixed(1);
  return `voice-message-d${length}-w${waveform(levels)}${VOICE_MESSAGE_TYPES[type]||'.weba'}`;
}

// Loudest sample per bar, scaled so a quiet recording still shows its shape. Silence stays flat.
export function waveform(levels=[],bars=VOICE_WAVEFORM_BARS){
  const peaks=Array.from({length:bars},(_,index)=>{
    const from=Math.floor(index*levels.length/bars),to=Math.max(from+1,Math.floor((index+1)*levels.length/bars));
    return Math.max(0,...levels.slice(from,to));
  }),top=Math.max(.02,...peaks);
  return peaks.map(peak=>Math.round(Math.min(1,peak/top)*35).toString(36)).join('');
}

export function parseVoiceMessage(url){
  const address=String(url||'');let name=(address.startsWith('blob:')?address:address.split(/[?#]/)[0]).split('/').pop();
  try{name=decodeURIComponent(name)}catch{}
  const match=name.match(NAME);
  if(!match)return null;
  return {seconds:Math.min(VOICE_MESSAGE_MAX_SECONDS,Number(match[1])),bars:[...match[2]].map(char=>parseInt(char,36)/35)};
}

export const isVoiceMessage=url=>Boolean(parseVoiceMessage(url));
export const isVoiceUpload=(type,name)=>Object.hasOwn(VOICE_MESSAGE_TYPES,type||'')&&String(name||'').endsWith(VOICE_MESSAGE_TYPES[type])&&isVoiceMessage(name);
// The text shown where a message has no words: replies, forwards, pins and confirmations.
export const attachmentLabel=url=>isVoiceMessage(url)?'Voice message':isSticker(url)?'Sticker':'Image attachment';

export function validVoiceHeader(type,head){
  if(type==='audio/webm')return head.subarray(0,4).equals(Buffer.from([0x1a,0x45,0xdf,0xa3]));
  if(type==='audio/ogg')return head.toString('ascii',0,4)==='OggS';
  return type==='audio/mp4'&&head.toString('ascii',4,8)==='ftyp';
}
