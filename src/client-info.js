// Browser, OS and build details for the settings footer and bug reports.
/* global __MOOTED_BUILD_TIME__ */
export const buildTime=typeof __MOOTED_BUILD_TIME__==='string'?__MOOTED_BUILD_TIME__:'';

export function formatBuildDate(value=buildTime){
  const date=new Date(value);
  if(!value||Number.isNaN(date.getTime()))return '';
  const pad=number=>String(number).padStart(2,'0');
  return `${pad(date.getDate())}/${pad(date.getMonth()+1)}/${date.getFullYear()}`;
}

function browserFrom(ua){
  const pick=(name,pattern)=>{const match=ua.match(pattern);return match?`${name} ${match[1]}`:null};
  return pick('Microsoft Edge',/Edg(?:A|iOS)?\/([\d.]+)/)||pick('Opera',/OPR\/([\d.]+)/)||pick('Samsung Internet',/SamsungBrowser\/([\d.]+)/)||
    pick('Firefox',/(?:Firefox|FxiOS)\/([\d.]+)/)||pick('Chrome',/(?:Chrome|CriOS)\/([\d.]+)/)||
    (/Safari\//.test(ua)?pick('Safari',/Version\/([\d.]+)/)||'Safari':null)||'Unknown browser';
}

function systemFrom(ua,platform=''){
  const arch=/arm64|aarch64/i.test(ua)?'arm64':/x64|win64|wow64|x86_64|amd64/i.test(ua)?'x64':'';
  let name;
  if(/iPad/.test(ua)||(/Macintosh/.test(ua)&&typeof navigator!=='undefined'&&navigator.maxTouchPoints>1))name='iPadOS';
  else if(/iPhone|iPod/.test(ua))name='iOS';
  else if(/Android/.test(ua))name=`Android${ua.match(/Android ([\d.]+)/)?.[1]?' '+ua.match(/Android ([\d.]+)/)[1]:''}`;
  else if(/CrOS/.test(ua))name='ChromeOS';
  else if(/Windows/.test(ua)||/win/i.test(platform))name='Windows';
  else if(/Mac OS X|Macintosh/.test(ua)||/mac/i.test(platform))name='macOS';
  else if(/Linux/.test(ua))name='Linux';
  else name=platform||'Unknown system';
  return {name,arch};
}

export function isMootedDesktop(host=globalThis.window){
  return Boolean(host?.mootedDesktop || /\bWindows\b.*\bElectron\//i.test(host?.navigator?.userAgent||''));
}

// "Windows app" or "Linux app"; the Windows app is the older of the two and is the fallback.
export const isLinuxDesktop=(host=globalThis.window)=>host?.mootedDesktop?.platform==='linux';
export const desktopAppName=(host=globalThis.window)=>isLinuxDesktop(host)?'Linux app':'Windows app';

export function clientDetails(){
  if(typeof navigator==='undefined')return {browser:'',system:''};
  const ua=navigator.userAgent||'',platform=navigator.userAgentData?.platform||navigator.platform||'';
  const {name,arch}=systemFrom(ua,platform);
  return {browser:browserFrom(ua),system:arch&&!/iOS|iPadOS|Android/.test(name)?`${name} (${arch})`:name};
}

// Windows 11 reports the same user agent as Windows 10; client hints can tell them apart.
export async function refinedSystem(details){
  try{
    const hints=await navigator.userAgentData?.getHighEntropyValues?.(['platformVersion','architecture','bitness']);
    if(!hints)return details.system;
    if(/^Windows/.test(details.system)){
      const major=Number(String(hints.platformVersion||'').split('.')[0]);
      const arch=hints.architecture==='arm'?'arm64':hints.bitness==='64'?'x64':'';
      return `Windows ${major>=13?'11':major>0?'10':''}`.trim()+(arch?` (${arch})`:'');
    }
    if(/^macOS/.test(details.system)&&hints.platformVersion)return `macOS ${hints.platformVersion.split('.').slice(0,2).join('.')}`+(hints.architecture==='arm'?' (Apple silicon)':'');
  }catch{}
  return details.system;
}
