// Download your data, switch accounts and sign out.
import {sendAccountData} from '../account-data.js';
import {validRequestOrigin} from '../production-security.js';
import {passwordQueueFull,sendPasswordBusy} from '../password-hashing.js';

export function registerAccountData({
 db,app,production,siteOrigin,cookieName,tokenHash,accountNotice,confirmIdentity,browserSessions,rememberBrowserSessions,activateBrowserSession,
 currentUser,socketClients,accountMediaDirectories,requireUser
}){
 // Data export. It needs the password again (and the second factor when enabled), so it is a POST with a JSON
 // body; the old GET link only explains that. One export per account and two in total run at a time, and the
 // owner is told by mail.
 const exportsRunning=new Set()
 app.get('/api/me/data.pdf',requireUser,(req,res)=>res.status(403).json({error:'Confirm your password in Account settings to export your data.'}))
 app.post('/api/me/data.pdf',requireUser,async(req,res)=>{
   const userId=req.user.id
   if(exportsRunning.has(userId)||exportsRunning.size>=2)return res.status(429).set('Retry-After','10').json({error:'Another data export is still running. Try again in a moment.'})
   exportsRunning.add(userId)
   try{
     if(!await confirmIdentity(req,res))return
     if(await sendAccountData(db,req.user,accountMediaDirectories,res,siteOrigin,typeof req.body.include==='string'?req.body.include:undefined))accountNotice(req.user,'Your Mooted account data was exported',['A copy of your Mooted account data was just downloaded from Account settings.'])
   }finally{exportsRunning.delete(userId)}
 })

 app.delete('/api/me',requireUser,(req,res)=>res.status(409).json({error:'Schedule account deletion in Account settings.'}));

 app.get('/api/account-switch',(req,res)=>{res.set('Cache-Control','no-store');const active=currentUser(req),saved=browserSessions(req);if(saved.length)rememberBrowserSessions(res,saved);res.json({accounts:saved.map(({user})=>({id:user.id,publicId:user.public_id,username:user.username,displayName:user.display_name,avatarUrl:user.avatar_url||'',active:active?.id===user.id})),limit:8})});
 app.post(['/api/account-switch/switch','/api/account-switch/remove'],(req,res)=>{res.set('Cache-Control','no-store');if(req.get('origin')){try{if(!validRequestOrigin(req.get('origin'),req.get('host'),production,siteOrigin))return res.status(403).json({error:'Invalid request origin.'})}catch{return res.status(403).json({error:'Invalid request origin.'})}}const items=browserSessions(req),target=items.find(i=>i.user.id===Number(req.body.userId));if(!target)return res.status(403).json({error:'Sign into this account before switching to it.'});const activeToken=req.cookies[cookieName];if(req.path.endsWith('/remove')){db.prepare('DELETE FROM sessions WHERE token_hash=?').run(target.tokenHash);const remaining=items.filter(i=>i!==target);rememberBrowserSessions(res,remaining);if(tokenHash(activeToken||'')===target.tokenHash){if(remaining.length)activateBrowserSession(res,remaining[0]);else res.clearCookie(cookieName,{httpOnly:true,sameSite:'lax',secure:production,path:'/'})}for(const socket of socketClients.get(target.user.id)||[])if(socket.sessionHash===target.tokenHash)socket.close(1008,'Signed out');res.json({activeRemoved:tokenHash(activeToken||'')===target.tokenHash,hasAccounts:remaining.length>0});return}activateBrowserSession(res,target);rememberBrowserSessions(res,[target,...items.filter(i=>i!==target)],{rotate:true});const old=currentUser(req);if(activeToken&&tokenHash(activeToken)!==target.tokenHash)db.prepare('DELETE FROM mobile_push_subscriptions WHERE session_id IN (SELECT id FROM sessions WHERE token_hash=?)').run(tokenHash(activeToken));for(const socket of socketClients.get(old?.id)||[])if(socket.sessionHash===tokenHash(activeToken||''))socket.close(1008,'Account switched');res.json({ok:true})});
 // Passwords are hashed in a bounded worker queue (src/password-hashing.js); when it is full, ask the client to retry.
 app.use('/api',(error,req,res,next)=>{if(!passwordQueueFull(error)||res.headersSent)return next(error);sendPasswordBusy(res)})
 app.post('/api/logout',(req,res)=>{
   const saved=browserSessions(req);rememberBrowserSessions(res,saved.filter(i=>i.tokenHash!==tokenHash(req.cookies[cookieName]||'')));
   const token=req.cookies[cookieName]
   if(token){
     // Close the live connections of the session that ends here, so it stops receiving events at once.
     const hash=tokenHash(token),owner=db.prepare('SELECT user_id FROM sessions WHERE token_hash=?').get(hash)
     db.prepare('DELETE FROM sessions WHERE token_hash=?').run(hash)
     if(owner)for(const socket of [...(socketClients.get(owner.user_id)||[])])if(socket.sessionHash===hash)socket.close(1008,'Signed out')
   }
   res.clearCookie(cookieName,{httpOnly:true,sameSite:'lax',secure:production,path:'/'})
   res.status(204).end()
 })
}
