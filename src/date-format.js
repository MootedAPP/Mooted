import {localDate} from './local-date.js';

// Shared date formatting for the "Date format" setting (Settings › Date & Time).
//   auto       – the usual format for the app's language (24/11/2026, 14:30 in English UK)
//   iso        – 2026-11-24 14:30
//   dayFirst   – 24/11/2026 14:30
//   monthFirst – 11/24/2026 14:30
// i18n.js routes Date.prototype.toLocaleDateString/toLocaleString through
// localisedDateString(), so every date the app formats with the default locale follows it.
export const DATE_FORMATS=['auto','iso','dayFirst','monthFirst'];

let preference='auto';
let locale='en-GB';

export function setDateFormatPreference(value){
  preference=DATE_FORMATS.includes(value)?value:'auto';
  if(typeof document!=='undefined')document.documentElement.dataset.dateFormat=preference;
}
export const dateFormatPreference=()=>preference;
export function setDateLocale(code){locale=code||'en-GB'}

export const hour12Preference=()=>{
  const format=typeof document!=='undefined'?document.documentElement.dataset.timeFormat:'';
  return format==='12'?true:format==='24'?false:undefined;
};

const cache=new Map();
const intl=options=>{
  const key=`${locale||''}|${JSON.stringify(options)}`;
  let formatter=cache.get(key);
  if(!formatter){formatter=new Intl.DateTimeFormat(locale,options);if(cache.size>200)cache.clear();cache.set(key,formatter)}
  return formatter;
};
const pad=value=>String(value).padStart(2,'0');
const valid=date=>date instanceof Date&&!Number.isNaN(date.getTime());

function numericDate(date,format,withYear=true){
  const day=pad(date.getDate()),month=pad(date.getMonth()+1),year=date.getFullYear();
  if(format==='iso')return `${year}-${month}-${day}`;
  const parts=format==='monthFirst'?[month,day]:[day,month];
  return withYear?[...parts,year].join('/'):parts.join('/');
}

function timeText(date,options={}){
  const {hour='numeric',minute='2-digit',second,hour12=hour12Preference(),hourCycle}=options;
  const settings={hour,minute,...(second?{second}:{}),...(hourCycle&&hour12===undefined?{hourCycle}:{hour12})};
  return clockSpacing(intl(settings).format(date));
}

// Hook used by the patched Date.prototype methods (see i18n.js). Returns null to fall back to native.
export function localisedDateString(date,method,options){
  if(preference==='auto'||method==='toLocaleTimeString'||!valid(date))return null;
  const opts=options||{};
  if(opts.timeZone||opts.dateStyle||opts.timeStyle||opts.weekday||opts.era)return null;
  const asksDate=Boolean(opts.year||opts.month||opts.day),asksTime=Boolean(opts.hour||opts.minute||opts.second);
  let dateText,separator=' ';
  if(!asksDate){
    if(asksTime)return null;// a time-only request
    dateText=numericDate(date,preference);
  }else{
    if(!opts.month||!opts.day)return null;// "Nov 2026", "24" etc. keep their native wording
    const textMonth=!['numeric','2-digit'].includes(opts.month);
    if(preference==='iso'||!textMonth)dateText=numericDate(date,preference,preference==='iso'||Boolean(opts.year));
    else{
      const month=intl({month:opts.month}).format(date),day=opts.day==='2-digit'?pad(date.getDate()):String(date.getDate()),year=opts.year?date.getFullYear():'';
      dateText=preference==='monthFirst'?`${month} ${day}${year?`, ${year}`:''}`:`${day} ${month}${year?` ${year}`:''}`;
      separator=', ';
    }
  }
  const withTime=method==='toLocaleString'&&(asksTime||!asksDate);
  if(!withTime)return dateText;
  const time=asksTime?timeText(date,opts):timeText(date,{second:'2-digit'});
  return `${dateText}${separator}${time}`;
}

// Numeric date + time in the chosen format ("24/11/2026, 14:30" in Auto for en-GB).
export function formatDateTime(value,format=preference){
  const date=localDate(value);
  if(!valid(date))return '';
  if(format==='auto')return clockSpacing(intl({day:'2-digit',month:'2-digit',year:'numeric',hour:'numeric',minute:'2-digit',hour12:hour12Preference()}).format(date));
  return `${numericDate(date,format)} ${timeText(date)}`;
}

// Numeric date only, in the chosen format.
export function formatDate(value,format=preference){
  const date=localDate(value);
  if(!valid(date))return '';
  if(format==='auto')return intl({day:'2-digit',month:'2-digit',year:'numeric'}).format(date);
  return numericDate(date,format);
}

export function formatTime(value){
  const date=localDate(value);
  return valid(date)?timeText(date):'';
}

function clockSpacing(text){
  if(locale && !/^en\b/i.test(locale)) return text;
  return text.replace(/(\d)\s*([ap])\.?m\.?(?!\p{L})/giu, (_, digit, period) => digit + ' ' + period.toUpperCase() + 'M');
}

const sameDay=(a,b)=>a.getFullYear()===b.getFullYear()&&a.getMonth()===b.getMonth()&&a.getDate()===b.getDate();

// Message header timestamp: "Today at 20:50", "Yesterday at 8:50 PM", otherwise "28/10/2026, 21:28".
export function formatRelativeMessageTime(value,now=new Date()){
  const date=localDate(value);
  if(!valid(date))return '';
  if(sameDay(date,now))return `Today at ${timeText(date)}`;
  const yesterday=new Date(now.getFullYear(),now.getMonth(),now.getDate()-1);
  if(sameDay(date,yesterday))return `Yesterday at ${timeText(date)}`;
  return formatDateTime(date);
}
