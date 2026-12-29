import {hour12Preference} from './date-format.js';

// <t:SECONDS:STYLE>, shown to each reader in their own time zone. The styles are in the order the editor lists them.
export const TIMESTAMP_STYLES=['F','f','D','S','s','d','T','t','R'];
export const timestampToken=(seconds,style)=>`<t:${seconds}:${style}>`;
export function parseTimestampToken(token){const match=/^<t:(-?\d+)(?::([tTdDfFRsS]))?>$/.exec(token||'');return match&&{seconds:Number(match[1]),style:match[2]||'f'}}
// "8:32", "0832", "08:32:12" or "8.32 pm" as [hours, minutes, seconds]; null when it is not a time.
export function parseTimeText(text){
 const match=/^(\d{1,2})(?:[:.]?(\d{2}))?(?:[:.](\d{2}))?\s*([ap])?\.?m?\.?$/i.exec(String(text).trim());if(!match)return null;
 let hours=Number(match[1]);const minutes=Number(match[2]||0),seconds=Number(match[3]||0),half=match[4]?.toLowerCase();
 if(half){if(hours<1||hours>12)return null;hours=hours%12+(half==='p'?12:0)}
 return hours<24&&minutes<60&&seconds<60?[hours,minutes,seconds]:null;
}
export function timeZoneLabel(date,locale='en-GB'){
 const name=new Intl.DateTimeFormat(locale,{timeZoneName:'long'}).formatToParts(date).find(part=>part.type==='timeZoneName')?.value||'Local time';
 const offset=-date.getTimezoneOffset(),size=Math.abs(offset),pad=value=>String(value).padStart(2,'0');
 return `${name} (UTC${offset<0?'-':'+'}${pad(Math.floor(size/60))}:${pad(Math.floor(size%60))})`;
}
export function timestampDate(seconds){const value=Number(seconds);if(!Number.isSafeInteger(value))return null;const date=new Date(value*1000);return Number.isNaN(date.getTime())?null:date}
export function formatTimestamp(seconds,style='f',locale='en-GB',now=Date.now()){
 const date=timestampDate(seconds);if(!date)return 'Invalid date';
 if(style==='R'){const delta=(date.getTime()-now)/1000,absolute=Math.abs(delta);const [unit,size]=absolute>=31536000?['year',31536000]:absolute>=2592000?['month',2592000]:absolute>=604800?['week',604800]:absolute>=86400?['day',86400]:absolute>=3600?['hour',3600]:absolute>=60?['minute',60]:['second',1];return new Intl.RelativeTimeFormat(locale,{numeric:'always'}).format(Math.round(delta/size)||0,unit)}
 const options={t:{hour:'numeric',minute:'2-digit'},T:{hour:'numeric',minute:'2-digit',second:'2-digit'},d:{year:'numeric',month:'2-digit',day:'2-digit'},s:{year:'numeric',month:'2-digit',day:'2-digit',hour:'numeric',minute:'2-digit'},S:{year:'numeric',month:'2-digit',day:'2-digit',hour:'numeric',minute:'2-digit',second:'2-digit'},D:{year:'numeric',month:'long',day:'numeric'},f:{year:'numeric',month:'long',day:'numeric',hour:'numeric',minute:'2-digit'},F:{weekday:'long',year:'numeric',month:'long',day:'numeric',hour:'numeric',minute:'2-digit'}};
 const chosen=options[style]||options.f,hour12=chosen.hour?hour12Preference():undefined;
 return new Intl.DateTimeFormat(locale,hour12===undefined?chosen:{...chosen,hour12}).format(date);
}
