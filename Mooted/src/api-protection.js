import net from 'node:net';

// Rate-limit identity of a client address: the address itself for IPv4, the /64 network for IPv6. A single
// subscriber or server routinely controls a whole /64, so per-address keys would hand one sender 2^64 buckets.
export function clientKey(address){
  let value=String(address||'unknown');
  const zone=value.indexOf('%');if(zone>=0)value=value.slice(0,zone);
  if(!net.isIPv6(value))return value;
  const [left,right='']=value.split('::'),tail=right?right.split(':'):[],head=left?left.split(':'):[];
  const ipv4=part=>{const bytes=part.split('.').map(Number);return [(bytes[0]<<8|bytes[1]).toString(16),(bytes[2]<<8|bytes[3]).toString(16)]};
  const expand=parts=>parts.flatMap(part=>part.includes('.')?ipv4(part):[part]);
  const first=expand(head),last=expand(tail),groups=value.includes('::')?[...first,...Array(Math.max(0,8-first.length-last.length)).fill('0'),...last]:first;
  const words=groups.map(group=>parseInt(group,16)||0);
  // IPv4-mapped addresses (::ffff:a.b.c.d) are IPv4 clients.
  if(words.slice(0,5).every(word=>word===0)&&words[5]===0xffff)return `${words[6]>>8}.${words[6]&255}.${words[7]>>8}.${words[7]&255}`;
  return words.slice(0,4).map(word=>word.toString(16)).join(':')+'::/64';
}
const requestKey=req=>clientKey(req.ip||req.socket?.remoteAddress);

// Limits are shared across routes, so changing IDs or query strings cannot
// evade them. Keep this before body parsing and expensive route handlers.
export function createApiLimiter({limit,windowMs=60_000,maxKeys=50_000,now=Date.now,key=requestKey}={}){
  const buckets=new Map();let nextSweep=0;
  const sweep=time=>{for(const [id,bucket] of buckets)if(bucket.until<=time)buckets.delete(id);nextSweep=time+windowMs};
  return (req,res,next)=>{
    const time=now();
    if(time>=nextSweep)sweep(time);
    const id=key(req);
    if(id==null)return next();
    let bucket=buckets.get(id);
    if(!bucket||bucket.until<=time){
      // Memory stays bounded, but a full table must not lock out clients that have sent nothing yet: drop expired
      // buckets, then the oldest one. (Rejecting unseen keys let one sender with many addresses block everyone.)
      if(!bucket&&buckets.size>=maxKeys){sweep(time);if(buckets.size>=maxKeys)buckets.delete(buckets.keys().next().value)}
      // Re-inserting keeps the map ordered by window start, so the first key is always the oldest window.
      buckets.delete(id);bucket={count:0,until:time+windowMs};buckets.set(id,bucket);
    }
    if(++bucket.count>limit)return res.status(429).set('Retry-After',String(Math.max(1,Math.ceil((bucket.until-time)/1000)))).json({error:'Too many requests. Try again shortly.'});
    next();
  };
}

// People who are signed in each have their own allowance. Counting by address alone made everybody behind one school,
// phone network or proxy share it, and a busy chat then ran out for all of them at once.
export function installApiIngressLimits(app,{accountOf=()=>null,addressOf=()=>null}={}){
  const own=createApiLimiter({limit:900,key:req=>{const account=accountOf(req);return account?'account:'+account:requestKey(req)}});
  // Still a ceiling for one connection with many accounts, when the address is really the visitor's.
  const connection=createApiLimiter({limit:4500,key:addressOf});
  app.use('/api',connection,own);
  const auth=createApiLimiter({limit:30,key:req=>{
    const path=req.path.toLowerCase();
    const family=path.startsWith('/account/recovery/')?'recovery':path.startsWith('/register')?'registration':path==='/login/passkey/options'?'passkey':path.startsWith('/login')?'login':path.startsWith('/account-switch')?'switch':'account';
    return requestKey(req)+':'+family;
  }});
  app.use('/api',(req,res,next)=>{
    const path=req.path.toLowerCase();
    if(!['GET','HEAD','OPTIONS'].includes(req.method)&&/^\/(?:login(?:\/|$)|register(?:\/|$)|account(?:\/|$)|account-switch(?:\/|$))/.test(path))return auth(req,res,next);
    next();
  });
}

// The bug board can be read without an account. Support works by email for people who cannot sign in: those routes check
// the request's own cookie (src/support-api.js) and answer 401 or 404 without one.
function isPublicBoardRequest(path,method){
  path=path.replace(/\/$/,'');
  if(['GET','HEAD'].includes(method))return path==='/bugs'||path==='/support/email'||/^\/bugs\/(?:similar|log|\d+(?:\/history)?|files\/[\w-]+)$/.test(path)||/^\/support\/(?:tickets\/\d+|files\/[\w-]+)$/.test(path);
  if(method==='POST')return ['/support/guest/tickets','/support/guest/open','/support/guest/link','/support/articles/vote','/support/uploads','/support/email/events'].includes(path)||/^\/support\/tickets\/\d+\/(?:messages|solve|rating)$/.test(path);
  return method==='DELETE'&&/^\/support\/uploads\/\d+$/.test(path);
}

// Only intentionally public flows bypass the session gate. Their handlers
// still validate verification codes, saved-session cookies or share tokens.
export function isPublicApiRequest(req){
  const path=req.path.toLowerCase(),method=req.method;
  if(isPublicBoardRequest(path,method))return true;
  if(['GET','HEAD'].includes(method))return path==='/health'||path==='/status'||path==='/account-switch'||path==='/register/verification'||path==='/bot-discovery'||path==='/moderator-application/open'||/^\/(?:themes\/shared|gifts)\/[^/]+\/?$/.test(path)||/^\/invites\/[^/]+\/preview\/?$/.test(path);
  if(method==='POST')return ['/login','/login/passkey','/login/passkey/options','/register','/register/verify','/register/resend','/logout','/account-switch/switch','/account-switch/remove','/account/recovery/start','/account/recovery/verify','/account/recovery/finish'].includes(path.replace(/\/$/,''));
  return false;
}

// Routes that authenticate with a bot token, OAuth bearer/client credentials or a webhook token instead of a
// session cookie. Each of these handlers performs its own authentication and rate limiting.
export function isTokenApiRequest(req){
  const path=req.path.toLowerCase(),method=req.method;
  if(/^\/v1(?:\/|$)/.test(path))return true;
  if(method==='OPTIONS'&&/^\/oauth2\//.test(path))return true;
  if(method==='POST'&&/^\/oauth2\/token(?:\/revoke)?\/?$/.test(path))return true;
  if(method==='GET'&&/^\/oauth2\/users\/@me(?:\/|$)/.test(path))return true;
  if(['GET','POST'].includes(method)&&/^\/webhooks\/[\w-]+\/?$/.test(path))return true;
  if(['GET','PATCH','DELETE'].includes(method)&&/^\/webhooks\/[\w-]+\/messages\/\d+\/?$/.test(path))return true;
  return false;
}

export function installApiSessionProtection(app,{currentUser,hasStaffAccess,refusals}){
  const account=createApiLimiter({limit:900,key:req=>req.user?.id??null});
  const writes=createApiLimiter({limit:180,key:req=>['GET','HEAD','OPTIONS'].includes(req.method)?null:req.user?.id??null});
  // Each expensive family has its own bucket so GIF browsing or link previews can never block an upload.
  // Reading or changing the viewer's GIF favourites is a cheap database call and is not limited here.
  const expensiveFamily=req=>{
    const path=req.path,write=!['GET','HEAD','OPTIONS'].includes(req.method);
    if(/^\/gifs\/favourites(?:\/|$)/i.test(path))return null;
    if(/^\/link-preview(?:\/|$)/i.test(path))return 'link-preview';
    if(/^\/gifs(?:\/|$)/i.test(path))return 'gifs';
    if(/^\/games\/search\/?$/i.test(path))return 'games';
    if(write&&/\/(?:image|avatar|banner|icon|widgets|data\.pdf)(?:\/|$)/i.test(path))return 'upload';
    return null;
  };
  const expensiveLimits={'link-preview':120,gifs:60,games:60,upload:30};
  const expensiveBuckets=Object.fromEntries(Object.entries(expensiveLimits).map(([family,limit])=>[family,createApiLimiter({limit,key:req=>expensiveFamily(req)===family?req.user?.id??requestKey(req):null})]));
  const expensive=(req,res,next)=>{const family=expensiveFamily(req);return family?expensiveBuckets[family](req,res,next):next()};
  const exports=createApiLimiter({limit:5,key:req=>/^\/me\/data\.pdf\/?$/i.test(req.path)?req.user?.id??requestKey(req):null});
  app.use('/api',(req,res,next)=>{
    const user=currentUser(req);
    if(user)req.user=user;
    if(refusals)return refusals(req,res,()=>gate(user,req,res,next));
    gate(user,req,res,next);
  });
  function gate(user,req,res,next){
    if(!user&&!isPublicApiRequest(req)&&!isTokenApiRequest(req))return res.status(401).json({error:'Not authenticated.'});
    if(/^\/staff(?:\/|$)/i.test(req.path)&&!hasStaffAccess(user))return res.status(403).json({error:'Staff access required.'});
    next();
  }
  // Signed-out invite landing pages look up one invite each; cap invite-code guessing per address.
  const invitePreviews=createApiLimiter({limit:30,key:req=>!req.user&&['GET','HEAD'].includes(req.method)&&/^\/invites\/[^/]+\/preview\/?$/i.test(req.path)?requestKey(req):null});
  app.use('/api',account,writes,expensive,exports,invitePreviews);
}
