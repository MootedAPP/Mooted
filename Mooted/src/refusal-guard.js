import {clientKey} from './api-protection.js';
import {securityEvent,addressPrefix} from './security-log.js';

// Pauses whoever keeps getting refused: somebody trying addresses, ids and made-up keys until one works. Visitors count per
// address, signed-in accounts per account, so nobody is held up by a stranger on the same connection once they sign in.
const minute=60_000,REFUSED=new Set([401,403,404]);
export const REFUSAL_LIMITS={visitor:{limit:80,windowMs:5*minute,pauses:[10*minute,60*minute,1440*minute]},account:{limit:300,windowMs:5*minute,pauses:[5*minute]}};

// Whether req.ip is really the visitor. Behind a proxy the app was not told to trust, every visitor has the proxy's address,
// and pausing it would pause everyone.
export function ownAddress(req){
  const ip=clientKey(req.ip||''),header=name=>String(req.headers?.[name]||'').trim();
  if(!ip||ip==='unknown'||/^127\./.test(ip)||ip==='0:0:0:0::/64')return null;
  if(header('cf-connecting-ip')&&clientKey(header('cf-connecting-ip'))!==ip)return null;
  if(header('x-forwarded-for')&&clientKey(req.socket?.remoteAddress||'')===ip)return null;
  return ip;
}
// Signing in, making an account and getting help have limits of their own and always stay open. "Who am I" answers 401 to
// every visitor, and webhooks are called by services that share one address.
const open=/^\/(?:me|health|status|logout|webhooks\/.*|account\/standing|support\/.*|(?:login|register|account\/recovery|account-switch)(?:\/.*)?)\/?$/i;

export function createRefusalGuard({knownKey=()=>false,isStaff=()=>false,now=Date.now,limits=REFUSAL_LIMITS,maxKeys=20_000,event=securityEvent}={}){
  const entries=new Map(),strikeMs=1440*minute;let nextSweep=0;
  const sweep=time=>{for(const [key,entry] of entries)if(entry.until<=time&&entry.pausedUntil<=time&&entry.forgetAt<=time)entries.delete(key);nextSweep=time+minute};
  return (req,res,next)=>{
    if(open.test(req.path)||isStaff(req.user))return next();
    const kind=req.user?'account':'visitor',id=req.user?.id??ownAddress(req);
    if(id==null)return next();
    const key=kind+':'+id,rule=limits[kind],time=now(),entry=entries.get(key);
    if(time>=nextSweep)sweep(time);
    // A working bot or website on the same machine as the person poking about keeps working.
    if(entry?.pausedUntil>time&&!(kind==='visitor'&&knownKey(req)))return res.status(429).set('Retry-After',String(Math.ceil((entry.pausedUntil-time)/1000))).json({error:'Too many refused requests. Try again later.'});
    res.once('finish',()=>{
      if(!REFUSED.has(res.statusCode))return;
      const at=now();let current=entries.get(key);
      if(!current){if(entries.size>=maxKeys)entries.delete(entries.keys().next().value);current={count:0,until:0,pausedUntil:0,strikes:0,forgetAt:0};entries.set(key,current)}
      if(current.pausedUntil>at)return;
      if(current.forgetAt<=at)current.strikes=0;
      if(current.until<=at){current.count=0;current.until=at+rule.windowMs}
      if(++current.count<rule.limit)return;
      const pause=rule.pauses[Math.min(current.strikes,rule.pauses.length-1)];
      current.strikes++;current.count=0;current.until=0;current.pausedUntil=at+pause;current.forgetAt=current.pausedUntil+strikeMs;
      event('refusals-paused',{...(kind==='account'?{userId:id}:{network:addressPrefix(req.ip)}),minutes:Math.round(pause/minute),strike:current.strikes});
    });
    next();
  };
}
