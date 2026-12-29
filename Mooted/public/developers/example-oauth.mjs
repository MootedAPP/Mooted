// Node.js 20+. Set MOOTED_URL, MOOTED_CLIENT_ID, MOOTED_CLIENT_SECRET.
// Register http://127.0.0.1:3001/callback in your application's OAuth2 page.
import http from 'node:http';
import crypto from 'node:crypto';
const base=(process.env.MOOTED_URL||'https://mooted.app').replace(/\/$/,''),clientId=process.env.MOOTED_CLIENT_ID,clientSecret=process.env.MOOTED_CLIENT_SECRET;
if(!clientId)throw Error('Set MOOTED_CLIENT_ID first.');
const port=Number(process.env.OAUTH_EXAMPLE_PORT||3001),redirect='http://127.0.0.1:'+port+'/callback',pending=new Map();
const escape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Content-Type','text/html; charset=utf-8');res.setHeader('Content-Security-Policy',"default-src 'none'; base-uri 'none'; frame-ancestors 'none'");
 const url=new URL(req.url,'http://127.0.0.1:'+port);
 try{
  if(url.pathname==='/'){
   const state=crypto.randomBytes(32).toString('base64url'),verifier=crypto.randomBytes(32).toString('base64url');
   for(const [key,value] of pending)if(value.expires<Date.now())pending.delete(key);
   if(pending.size>=1000){res.writeHead(429);res.end('Try again later.');return}
   pending.set(state,{verifier,expires:Date.now()+300000});
   res.setHeader('Set-Cookie','oauth_state='+state+'; HttpOnly; SameSite=Lax; Path=/; Max-Age=300');
   const params=new URLSearchParams({client_id:clientId,response_type:'code',redirect_uri:redirect,scope:'identify',state,code_challenge:crypto.createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'S256'});
   res.end('<h1>Connect with Mooted</h1><a href="'+escape(base+'/developers/oauth2/authorize?'+params)+'">Sign in with Mooted</a>');return;
  }
  if(url.pathname!=='/callback'){res.writeHead(404);res.end('Not found');return}
  const state=url.searchParams.get('state'),cookie=String(req.headers.cookie||'').split(';').map(part=>part.trim()).find(part=>part.startsWith('oauth_state='))?.slice(12),attempt=pending.get(state);
  if(!state||state!==cookie||!attempt||attempt.expires<Date.now()){res.writeHead(400);res.end('Invalid or expired authorization state.');return}
  pending.delete(state);res.setHeader('Set-Cookie','oauth_state=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0');
  if(url.searchParams.has('error')){res.writeHead(400);res.end('Authorization cancelled.');return}
  const body=new URLSearchParams({grant_type:'authorization_code',client_id:clientId,redirect_uri:redirect,code:url.searchParams.get('code')||'',code_verifier:attempt.verifier});
  if(clientSecret)body.set('client_secret',clientSecret);
  const response=await fetch(base+'/api/oauth2/token',{method:'POST',body,signal:AbortSignal.timeout(10000)});
  if(!response.ok)throw Error('Token exchange failed.');
  const token=await response.json();
  const identity=await fetch(base+'/api/oauth2/users/@me',{headers:{Authorization:'Bearer '+token.access_token},signal:AbortSignal.timeout(10000)});
  if(!identity.ok)throw Error('Profile request failed.');
  const user=await identity.json();
  // In your application, create a server-side session for this Mooted user ID.
  // This example displays the profile only. Never send OAuth tokens to page markup.
  res.end('<h1>Connected as '+escape(user.displayName)+'</h1><p>Mooted user ID: '+escape(user.id)+'</p>');
 }catch{res.writeHead(502);res.end('Could not complete authorization. Return to the home page and try again.')}
}).listen(port,'127.0.0.1',()=>console.log('OAuth example: http://127.0.0.1:'+port));
