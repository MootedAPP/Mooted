// Making an account and signing in.
import {installUsernameReservations} from '../username-reservations.js';
import {installEmailVerification} from '../email-verification.js';
import {defaultAvatarUrl} from '../default-avatars.js';
import {offensiveName,offensiveNameMessage} from '../name-filter.js';
import {weakPassword,weakPasswordMessage} from '../password-rules.js';
import {ownAddress} from '../refusal-guard.js';
import {securityEvent,addressPrefix} from '../security-log.js';
import {passwords,passwordQueueFull,sendPasswordBusy} from '../password-hashing.js';

export function registerSignIn({
 db,app,production,authEmailEnabled,normalize,tokenHash,publicUser,authFailures,dummyPasswordHash,knownDevice,tooManyCodes,checkSecondFactor,
 makePublicId,setSession,currentUser,takeDeletedSigninNotice,later
}){
 const usernameReservations=installUsernameReservations(db);

 const beginRegistration=installEmailVerification({app,db,production,enabled:authEmailEnabled,setSession,createAccount:payload=>{
  const {email,username,displayName,passwordHash,birthday}=payload,publicId=makePublicId();
  const result=db.prepare('INSERT INTO users (email,username,display_name,password_hash,birthday,public_id) VALUES (?,?,?,?,?,?)').run(email,username,displayName,passwordHash,birthday,publicId);
  const id=Number(result.lastInsertRowid),avatarUrl=defaultAvatarUrl(id);
  db.prepare('UPDATE users SET avatar_url=?,email_verified_at=CASE WHEN ? THEN CURRENT_TIMESTAMP ELSE email_verified_at END WHERE id=?').run(avatarUrl,Number(authEmailEnabled),id);
  later.homeServer.join(id);
  // No automatic Plus: the 19 November migration revoked the beta grant, so new accounts start without it.
  return publicUser(db.prepare('SELECT * FROM users WHERE id=?').get(id));
 }});

 app.post('/api/register',async(req,res)=>{
   const email=normalize(req.body.email).toLowerCase()
   const rawUsername=String(req.body.username||'')
   const username=rawUsername.trim()
   const displayName=normalize(req.body.displayName)
   const password=String(req.body.password||'')
   const birthday=normalize(req.body.birthday)
   if(email.length>254||!/^\S+@\S+\.\S+$/.test(email))return res.status(400).json({error:'Enter a valid email address.'})
   if(rawUsername!==username||username.length<2||username.length>24||!/^[a-z0-9_ ]+$/i.test(username))return res.status(400).json({error:'Username must be 2–24 letters, numbers, spaces, or underscores and cannot start or end with a space.'})
   if(offensiveName(username))return res.status(400).json({error:offensiveNameMessage})
   if(displayName.length<2||displayName.length>32)return res.status(400).json({error:'Display name must be 2–32 characters.'})
   if(offensiveName(displayName))return res.status(400).json({error:offensiveNameMessage})
   if(password.length<8||Buffer.byteLength(password,'utf8')>72)return res.status(400).json({error:'Password must be at least 8 characters and at most 72 UTF-8 bytes.'})
   if(weakPassword(password,username,email))return res.status(400).json({error:weakPasswordMessage})
   const born=new Date(`${birthday}T00:00:00Z`)
   const ageDate=new Date(Date.now()-born.getTime())
   if(!birthday||Number.isNaN(born.getTime())||ageDate.getUTCFullYear()-1970<13)return res.status(400).json({error:'You must be at least 13 years old.'})
   try{
     // Cheap checks come before the hash: a request that cannot succeed must not cost a bcrypt run.
     // Usernames are public handles, so saying that one is taken reveals nothing private. Checking a whole list of them
     // is still stopped: twenty unavailable names in an hour pause sign-up from that address for an hour.
     const address=ownAddress(req),nameThrottle=address&&'register-names:'+tokenHash(address),wait=nameThrottle?authFailures.locked(nameThrottle):0
     if(wait)return res.status(429).set('Retry-After',String(wait)).json({error:`Too many usernames tried. Try again in ${Math.ceil(wait/60)} minute${wait>60?'s':''}.`})
     const unavailable=()=>{if(nameThrottle&&authFailures.fail(nameThrottle,20,60*60000))securityEvent('register-names-paused',{network:addressPrefix(req.ip)});return res.status(409)}
     if(db.prepare('SELECT 1 FROM users WHERE username=?').get(username))return unavailable().json({error:'That username is already in use.'});
     if(usernameReservations.reservedForOther(username))return unavailable().json({error:'That username is temporarily reserved. Choose another username.'});
     const emailTaken=Boolean(db.prepare('SELECT 1 FROM users WHERE email=?').get(email))
     // Without mailed verification (local development) the account is created at once, so a taken address has to be reported.
     if(emailTaken&&!beginRegistration.enabled)return res.status(409).json({error:'That email or username is already in use.'});
     // With mailed verification the answer must not show whether the address has an account: the mail
     // budget is taken first, the password is hashed either way, and a taken address gets the same 202.
     if(!beginRegistration.reserve(req,res,email))return
     const passwordHash=await passwords.hash(password,12)
     return await beginRegistration(req,res,{email,username,displayName,passwordHash,birthday},{emailTaken,reserved:true});
   }catch(error){
     if(passwordQueueFull(error))return sendPasswordBusy(res)
     if(String(error.code).startsWith('SQLITE_CONSTRAINT'))return res.status(409).json({error:'That email or username is already in use.'})
     console.error(error);return res.status(500).json({error:'Could not create the account.'})
   }
 })

 // The last step of every sign-in, by password or passkey: signing in reactivates a disabled account.
 const completeSignIn=(res,user)=>{
   if(user.disabled)db.prepare('UPDATE users SET disabled=0 WHERE id=?').run(user.id)
   setSession(res,user.id)
   res.json({user:publicUser(user)})
 }
 app.post('/api/login',async(req,res)=>{
   // Sign in with either an email address or a username.
   const identifier=normalize(req.body.identifier??req.body.email).toLowerCase().replace(/^@/,'')
   const password=String(req.body.password||'')
   const snapshot=identifier.includes('@')?db.prepare('SELECT * FROM users WHERE email=?').get(identifier):/^[a-z0-9_ .]{2,32}$/.test(identifier)?db.prepare('SELECT * FROM users WHERE username=? COLLATE NOCASE AND is_bot=0').get(identifier):null
   const account=snapshot&&!snapshot.deleted_at?snapshot:null
   // Failed sign-ins are counted per identifier, whatever address they come from: ten in 15 minutes pause sign-in
   // with that identifier for 15 minutes. The count is kept for unknown identifiers too, so it reveals nothing.
   // A browser that signed in to the account before has its own count, so strangers cannot lock the owner out.
   const device=knownDevice(req,account),throttle=device?'login-device:'+device:'login:'+tokenHash(identifier)
   // One address trying a few passwords on many accounts is paused as well: forty wrong ones in an hour, for an hour.
   const address=device?null:ownAddress(req),addressThrottle=address&&'login-address:'+tokenHash(address)
   const wait=Math.max(authFailures.locked(throttle),addressThrottle?authFailures.locked(addressThrottle):0)
   if(wait)return res.status(429).set('Retry-After',String(wait)).json({error:`Too many failed sign-in attempts. Try again in ${Math.ceil(wait/60)} minute${wait>60?'s':''}.`})
   // An unknown identifier costs one comparison as well, so response time does not show whether an account exists.
   const matches=await passwords.compare(password,account?account.password_hash:dummyPasswordHash)
   if(!account||!matches){
     if(await takeDeletedSigninNotice(identifier,password))return res.status(410).json({error:'Account deleted'});
     authFailures.fail(throttle,10,15*60000)
     if(addressThrottle&&authFailures.fail(addressThrottle,40,60*60000))securityEvent('login-address-paused',{network:addressPrefix(req.ip)})
     return res.status(401).json({error:'Email, username or password is incorrect.'});
   }
   authFailures.clear(throttle)
   const user=db.prepare('SELECT * FROM users WHERE id=? AND deleted_at IS NULL').get(snapshot.id);
   if(!user||user.email!==snapshot.email||user.password_hash!==snapshot.password_hash){
     return res.status(401).json({error:'Email, username or password is incorrect.'});
   }
   const secondFactor=req.body.totpCode||req.body.backupCode
   if(user.totp_enabled&&!secondFactor)return res.status(202).json({requiresTwoFactor:true})
   if(user.totp_enabled){const checked=checkSecondFactor(user,secondFactor);if(checked==='locked')return tooManyCodes(res,authFailures.locked('2fa:'+user.id));if(checked!=='ok')return res.status(401).json({error:'That authentication or backup code is invalid.'})}
   completeSignIn(res,user)
 })

 app.get('/api/me',(req,res)=>{
   const user=currentUser(req)
   if(!user)return res.status(401).json({error:'Not authenticated.'})
   res.json({user:publicUser(user)})
 })
 return {usernameReservations,completeSignIn};
}
