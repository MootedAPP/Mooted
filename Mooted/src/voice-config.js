import crypto from 'node:crypto';
// ICE configuration for voice:
// - MOOTED_STUN_URLS sets the STUN servers ("none" for none). Without it, a configured TURN relay's plain turn: hosts are
//   also used for STUN, so no third party is contacted; Google's public STUN server is only the default without a relay.
// - TURN credentials are only issued when the caller may use voice somewhere (options.turn).
// - MOOTED_VOICE_RELAY_ONLY=1 asks clients to send media through the relay only (iceTransportPolicy 'relay'), which hides
//   participants' addresses from each other. It needs a TURN relay.
export function voiceConfiguration(environment,userId,now=Date.now(),{turn=true}={}){
 const list=value=>String(value||'').split(',').map(item=>item.trim()).filter(Boolean);
 const urls=list(environment.MOOTED_TURN_URLS),stunSetting=String(environment.MOOTED_STUN_URLS||'').trim();
 if(urls.length){
  if(urls.some(url=>!/^turns?:[a-z0-9.-]+(?::\d{1,5})?(?:\?transport=(?:udp|tcp))?$/i.test(url)))throw Error('Invalid MOOTED_TURN_URLS.');
  if(String(environment.MOOTED_TURN_SECRET||'').length<32)throw Error('MOOTED_TURN_SECRET must be at least 32 characters.');
 }
 const stun=stunSetting.toLowerCase()==='none'?[]:stunSetting?list(stunSetting):urls.length?[...new Set(urls.filter(url=>/^turn:/i.test(url)).map(url=>url.replace(/^turn:/i,'stun:').replace(/\?.*$/,'')))]:['stun:stun.l.google.com:19302'];
 if(stun.some(url=>!/^stuns?:[a-z0-9.-]+(?::\d{1,5})?$/i.test(url)))throw Error('Invalid MOOTED_STUN_URLS.');
 const iceServers=stun.length?[{urls:stun.length===1?stun[0]:stun}]:[];
 if(urls.length&&turn){
  const username=`${Math.floor(now/1000)+3600}:${userId}`;
  const credential=crypto.createHmac('sha1',environment.MOOTED_TURN_SECRET).update(username).digest('base64');
  iceServers.push({urls,username,credential});
 }
 return urls.length&&turn&&/^(1|true|yes)$/i.test(String(environment.MOOTED_VOICE_RELAY_ONLY||''))?{iceServers,iceTransportPolicy:'relay'}:{iceServers};
}

// Cloudflare's hosted relay, for servers that cannot run coturn themselves: MOOTED_CLOUDFLARE_TURN_KEY_ID and
// MOOTED_CLOUDFLARE_TURN_TOKEN (Cloudflare dashboard, Realtime > TURN Server). The token stays on this server; callers get
// credentials for one day. If Cloudflare cannot be reached, calls fall back to the configuration above.
export function createVoiceRelay(environment,{fetcher=fetch,log=console.error}={}){
 const key=String(environment.MOOTED_CLOUDFLARE_TURN_KEY_ID||'').trim(),token=String(environment.MOOTED_CLOUDFLARE_TURN_TOKEN||'').trim(),issued=new Map();
 if(Boolean(key)!==Boolean(token))throw Error('Set both MOOTED_CLOUDFLARE_TURN_KEY_ID and MOOTED_CLOUDFLARE_TURN_TOKEN, or neither.');
 return async(userId,{turn=true}={})=>{
  const fallback=voiceConfiguration(environment,userId,Date.now(),{turn});
  if(!key||!turn)return fallback;
  const now=Date.now();for(const [id,item] of issued)if(item.until<=now)issued.delete(id);
  let servers=issued.get(userId)?.servers;
  if(!servers)try{
   const response=await fetcher(`https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(key)}/credentials/generate-ice-servers`,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({ttl:86400}),signal:AbortSignal.timeout(4000)});
   if(!response.ok)throw Error('status '+response.status);
   const data=await response.json();servers=Array.isArray(data.iceServers)?data.iceServers:[data.iceServers].filter(Boolean);
   if(!servers.some(server=>server.credential))throw Error('no relay in the answer');
   issued.set(userId,{servers,until:now+3600000});
  }catch(error){log('Cloudflare voice relay is unavailable: '+error.message);return fallback}
  return /^(1|true|yes)$/i.test(String(environment.MOOTED_VOICE_RELAY_ONLY||''))?{iceServers:servers,iceTransportPolicy:'relay'}:{iceServers:servers};
 };
}
