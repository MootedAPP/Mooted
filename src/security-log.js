// Structured security event log: one JSON line per event on stderr.
// Callers pass only identifiers and reasons: never secrets, tokens, passwords, message content or full addresses.
const windows=new Map();
// Coarse network for a client address (IPv4 /24, IPv6 /48), so floods can be traced without logging full addresses.
export const addressPrefix=address=>{
 const value=String(address||'').replace(/^::ffff:/i,'');
 if(/^\d{1,3}(?:\.\d{1,3}){3}$/.test(value))return value.split('.').slice(0,3).join('.')+'.0/24';
 if(value.includes(':'))return value.split(':').slice(0,3).join(':')+'::/48';
 return '';
};
// At most 100 lines a minute per event name; the number suppressed is reported when the next window starts.
export function securityEvent(event,fields={},{log=console.warn,now=Date.now()}={}){
 try{
  const name=String(event).slice(0,64);let window=windows.get(name);
  if(!window||window.until<=now){
   if(window?.suppressed)log(JSON.stringify({time:new Date(now).toISOString(),security:name,suppressed:window.suppressed}));
   window={count:0,suppressed:0,until:now+60000};windows.set(name,window);
  }
  if(++window.count>100){window.suppressed++;return false}
  log(JSON.stringify({time:new Date(now).toISOString(),security:name,...fields}));
  return true;
 }catch{return false}
}
