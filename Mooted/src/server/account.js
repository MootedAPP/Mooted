// Your own account: profile, settings, password, two-factor and devices.
import {THEMES_ENABLED,PROFILE_THEMES_ENABLED,PROFILE_DECORATIONS_ENABLED} from '../features.js';
import {normaliseBadgePreferences} from '../badge-preferences.js';
import {normaliseProfileTabs} from '../profile-tabs.js';
import {validProfileTheme,normaliseProfileTheme,validColourTheme,cleanColourTheme,matchingColourPreset} from '../colour-themes.js';
import {normaliseDecorations,decorationsError} from '../decorations.js';
import {offensiveName,offensiveNameMessage} from '../name-filter.js';
import {presenceDurations,setPresenceTimer} from '../presence-timers.js';
import crypto from 'node:crypto';
import {weakPassword,weakPasswordMessage} from '../password-rules.js';
import {passwords} from '../password-hashing.js';
import QRCode from 'qrcode';
import {registerPasskeys} from '../passkeys.js';

export function registerAccount({
 db,app,production,siteOrigin,cookieName,normalize,tokenHash,defaultSettings,hasMootedPlus,plusEntitlements,invalidSetting,publicUser,base32Encode,
 sealTotp,totpStep,backupCodes,authFailures,accountNotice,confirmPassword,confirmIdentity,rememberDevice,tooManyCodes,checkSecondFactor,currentUser,
 socketClients,onMobile,friendIds,communityPeerIds,notifyUsers,notifyProfileUpdated,moderationFor,requireUser,usernameReservations,completeSignIn,later
}){
 app.patch('/api/me',(req,res)=>{
   const user=currentUser(req)
   if(!user)return res.status(401).json({error:'Not authenticated.'})
   const displayName=normalize(req.body.displayName??user.display_name)
   const pronouns=normalize(req.body.pronouns??user.pronouns)
   const customStatus=normalize(req.body.customStatus??user.custom_status)
   const status=normalize(req.body.status??user.status)
   const theme=THEMES_ENABLED?normalize(req.body.theme??user.theme):'dark'
   const settings=JSON.parse(user.settings_json||'{}')
   if(req.body.profileTimeZone!==undefined){try{if(req.body.profileTimeZone)new Intl.DateTimeFormat('en',{timeZone:req.body.profileTimeZone});settings.profileTimeZone=String(req.body.profileTimeZone||'')}catch{return res.status(400).json({error:'Choose a valid time zone.'})}}
   if(req.body.badgePreferences!==undefined)settings.badgePreferences=normaliseBadgePreferences(req.body.badgePreferences)
   if(req.body.profileTabs!==undefined)settings.profileTabs=normaliseProfileTabs(req.body.profileTabs)
   delete settings.customBadge;
   if(req.body.profileTimeEnabled!==undefined)settings.profileTimeEnabled=Boolean(req.body.profileTimeEnabled)
   if(PROFILE_THEMES_ENABLED&&req.body.profileTheme!==undefined){if(!validProfileTheme(req.body.profileTheme))return res.status(400).json({error:'Choose a valid profile theme.'});settings.profileTheme=normaliseProfileTheme(req.body.profileTheme)}
   if(PROFILE_DECORATIONS_ENABLED&&req.body.decorations!==undefined){const saved=normaliseDecorations(settings.decorations),error=decorationsError(req.body.decorations);if(error)return res.status(400).json({error});settings.decorations=normaliseDecorations({...saved,...req.body.decorations})}
   if(req.body.aboutMe!==undefined)settings.aboutMe=String(req.body.aboutMe).trim().slice(0,plusEntitlements(user.id).maxBioLength)
   if(req.body.accentColor!==undefined&&/^#[0-9a-f]{6}$/i.test(req.body.accentColor)&&req.body.accentColorMode!=='auto'){settings.accentColor=req.body.accentColor;settings.accentColorMode='manual'}
   if(displayName.length<2||displayName.length>32)return res.status(400).json({error:'Display name must be 2–32 characters.'})
   if(offensiveName(displayName))return res.status(400).json({error:offensiveNameMessage})
   if(pronouns.length>30||customStatus.length>80)return res.status(400).json({error:'Profile text is too long.'})
   if(!['online','idle','dnd','invisible'].includes(status))return res.status(400).json({error:'Invalid status.'})
   if(req.body.statusDurationSeconds!=null&&(!presenceDurations.includes(req.body.statusDurationSeconds)||status==="online"))return res.status(400).json({error:"Choose a valid status duration."})
   if(!['dark','midnight','light'].includes(theme))return res.status(400).json({error:'Invalid theme.'})
   db.prepare('UPDATE users SET display_name=?,pronouns=?,custom_status=?,status=?,theme=?,settings_json=? WHERE id=?').run(displayName,pronouns,customStatus,status,theme,JSON.stringify(settings),user.id)
   if(req.body.status!==undefined)setPresenceTimer(db,user.id,status,req.body.statusDurationSeconds??null)
   later.botPresenceObserver(user.id)
   const updated=db.prepare('SELECT * FROM users WHERE id=?').get(user.id)
   notifyProfileUpdated(updated)
   // Switching to/from offline mode changes online counts, so peers refresh them.
   if(req.body.status!==undefined&&status!==user.status)notifyUsers([...new Set([user.id,...friendIds(user.id),...communityPeerIds(user.id)])],{type:'presence-updated',userId:user.id,online:socketClients.has(user.id)&&status!=='invisible',mobile:onMobile(user.id,status)})
   res.json({user:publicUser(updated)})
 })

 db.exec('CREATE TABLE IF NOT EXISTS shared_colour_themes(code TEXT PRIMARY KEY,theme_json TEXT NOT NULL)');
 // Shared theme links are bounded: 50 per account (the least recently used one makes room), 50,000 in
 // total, and a link nobody has opened or re-shared for 180 days is removed. Rows from before this change count
 // as used on the day the columns were added.
 for(const [name,definition] of [['user_id','INTEGER'],['used_at','INTEGER NOT NULL DEFAULT 0']])if(!db.prepare('PRAGMA table_info(shared_colour_themes)').all().some(column=>column.name===name))db.exec(`ALTER TABLE shared_colour_themes ADD COLUMN ${name} ${definition}`)
 db.prepare('UPDATE shared_colour_themes SET used_at=? WHERE used_at=0').run(Date.now())
 const sharedThemeLimits={perUser:50,total:50000,idleMs:180*864e5}
 const pruneSharedThemes=()=>{try{db.prepare('DELETE FROM shared_colour_themes WHERE used_at<?').run(Date.now()-sharedThemeLimits.idleMs);db.prepare('DELETE FROM shared_colour_themes WHERE code IN (SELECT code FROM shared_colour_themes ORDER BY used_at DESC,code LIMIT -1 OFFSET ?)').run(sharedThemeLimits.total)}catch(error){console.error('Could not prune shared themes:',error.message)}}
 if(THEMES_ENABLED){pruneSharedThemes();setInterval(pruneSharedThemes,3600000).unref()}
 app.post('/api/themes/share',requireUser,(req,res)=>{if(!THEMES_ENABLED)return res.sendStatus(404);if(!req.body.theme||!validColourTheme(req.body.theme))return res.status(400).json({error:'Choose a valid theme.'});const theme=cleanColourTheme(req.body.theme),json=JSON.stringify(theme),code=crypto.createHash('sha256').update(json).digest('hex').slice(0,12);db.transaction(()=>{if(!db.prepare('SELECT 1 FROM shared_colour_themes WHERE code=?').get(code))db.prepare('DELETE FROM shared_colour_themes WHERE code IN (SELECT code FROM shared_colour_themes WHERE user_id=? ORDER BY used_at DESC,code LIMIT -1 OFFSET ?)').run(req.user.id,sharedThemeLimits.perUser-1);db.prepare('INSERT INTO shared_colour_themes(code,theme_json,user_id,used_at) VALUES(?,?,?,?) ON CONFLICT(code) DO UPDATE SET used_at=excluded.used_at').run(code,json,req.user.id,Date.now())})();res.json({code})});
 app.get('/api/themes/shared/:code',(req,res)=>{if(!THEMES_ENABLED)return res.sendStatus(404);if(!/^[a-f0-9]{12}$/.test(req.params.code))return res.status(404).json({error:'Theme not found.'});const row=db.prepare('SELECT theme_json,used_at FROM shared_colour_themes WHERE code=?').get(req.params.code);if(!row)return res.status(404).json({error:'Theme not found.'});if(row.used_at<Date.now()-864e5)db.prepare('UPDATE shared_colour_themes SET used_at=? WHERE code=?').run(Date.now(),req.params.code);res.json({theme:JSON.parse(row.theme_json)})});
 app.patch('/api/settings',requireUser,(req,res)=>{
   if(!THEMES_ENABLED&&req.body)for(const key of ['colourTheme','customColourThemes'])delete req.body[key];
   if(!PROFILE_THEMES_ENABLED&&req.body)delete req.body.profileTheme;

   if(req.body.profileTimeZone){try{new Intl.DateTimeFormat('en',{timeZone:req.body.profileTimeZone})}catch{return res.status(400).json({error:'Choose a valid time zone.'})}}
   if(Object.hasOwn(req.body,'dateFormat')&&!['auto','iso','dayFirst','monthFirst'].includes(req.body.dateFormat))return res.status(400).json({error:'Choose a valid date format.'});
   if(Object.hasOwn(req.body,'colourTheme')&&!validColourTheme(req.body.colourTheme))return res.status(400).json({error:'Choose 2–5 valid colours, an angle from 0–360 and intensity from 0–100.'});
   if(Object.hasOwn(req.body,'customColourThemes')&&(!Array.isArray(req.body.customColourThemes)||req.body.customColourThemes.length>20||!req.body.customColourThemes.every(value=>value!==null&&validColourTheme(value))||new Set(req.body.customColourThemes.map(value=>value.id)).size!==req.body.customColourThemes.length))return res.status(400).json({error:'Save up to 20 valid, uniquely named theme entries.'});
   if(Object.hasOwn(req.body,'colourTheme'))req.body.colourTheme=cleanColourTheme(req.body.colourTheme);
   if(Object.hasOwn(req.body,'customColourThemes'))req.body.customColourThemes=req.body.customColourThemes.map(cleanColourTheme);
   if(Object.hasOwn(req.body,'profileTheme')&&!validProfileTheme(req.body.profileTheme))return res.status(400).json({error:'Choose a valid profile theme.'});
   const oldThemes=JSON.parse(req.user.settings_json||'{}').customColourThemes||[];
   const addsCustom=Array.isArray(req.body.customColourThemes)&&req.body.customColourThemes.some(theme=>!oldThemes.some(old=>JSON.stringify(old)===JSON.stringify(theme)));
   if(!hasMootedPlus(req.user.id)&&(addsCustom||(req.body.colourTheme&&!matchingColourPreset(req.body.colourTheme))))return res.status(403).json({error:'Custom colour themes require Mooted Plus.'});
   if(req.body.colourTheme){const appearance=matchingColourPreset(req.body.colourTheme)?.appearance||req.body.colourTheme.appearance;if(appearance)db.prepare('UPDATE users SET theme=? WHERE id=?').run(appearance,req.user.id)}
   if(Object.hasOwn(req.body,'accentColor')&&req.body.accentColorMode!=='auto')req.body.accentColorMode='manual'
   if(req.body.accentColorMode==='auto')delete req.body.accentColor
   if(Object.hasOwn(req.body,"chatFontSize") && ![0,12,13,14,16,18,20,22,24].includes(req.body.chatFontSize))return res.status(400).json({error:"Choose a supported chat font size."});
   if(Object.hasOwn(req.body,'groupInvites')&&!['friends','nobody'].includes(req.body.groupInvites))return res.status(400).json({error:'Choose who can add you to group chats.'});
   if(Object.hasOwn(req.body,'messageGroupSpacing')&&![null,0,4,8,12,16,24].includes(req.body.messageGroupSpacing))return res.status(400).json({error:'Choose a supported message spacing.'})
   if(Object.hasOwn(req.body,'channelTypingDisplay')&&!['avatars','dots','hidden'].includes(req.body.channelTypingDisplay))return res.status(400).json({error:'Choose a supported typing indicator.'})
   if(Object.hasOwn(req.body,'chatMediaSaturation')&&![0,25,50,75,100].includes(req.body.chatMediaSaturation))return res.status(400).json({error:'Choose a supported saturation value.'});
   // Every key is checked against the shape the client uses. The values are parsed on each profile build and
   // some (accent colour, profile theme) are shown to other users, so nothing free-form or oversized is stored.
   if(invalidSetting(req.body))return res.status(400).json({error:'That setting value is not valid.'})
   const allowed=Object.keys(defaultSettings)
   // Store only values the user has actually set, so unset keys keep following defaultSettings.
   const current=JSON.parse(req.user.settings_json||'{}')
   for(const key of allowed)if(Object.hasOwn(req.body,key))current[key]=key==='aboutMe'?String(req.body[key]).trim().slice(0,plusEntitlements(req.user.id).maxBioLength):key==='profileTheme'?normaliseProfileTheme(req.body[key]):key==='shortcuts'?Object.fromEntries(Object.entries(req.body[key])):req.body[key]
   db.prepare('UPDATE users SET settings_json=? WHERE id=?').run(JSON.stringify(current),req.user.id)
   if(req.body.showRecentGames===false)later.richPresence.forgetRecentGames(req.user.id)
   const updated=db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id)
   if(['profileTheme','accentColor','aboutMe','profileVisibility'].some(key=>Object.hasOwn(req.body,key)))notifyProfileUpdated(updated);
   // The account's other open apps and tabs pick the change up straight away.
   notifyUsers([updated.id],{type:'settings-updated'})
   res.json({user:publicUser(updated)})
 })

 app.get('/api/account/standing',(req,res)=>{const user=currentUser(req);if(!user)return res.status(401).json({error:'Not authenticated.'});const moderation=moderationFor(user.id),restrictions=moderation?.restrictions||{},count=Object.values(restrictions).filter(Boolean).length,level=['suspended','banned'].includes(moderation?.status)?4:count>=2?2:count?1:0;res.json({level,restrictions,restrictionExpiries:moderation?.restrictionExpiries||{},reason:level?moderation?.reason||'':'',expiresAt:moderation?.expires_at||null,status:moderation?.status||'active',violations:db.prepare('SELECT id,action,reason,expires_at AS expiresAt,cleared_at AS clearedAt,created_at AS createdAt FROM account_violations WHERE user_id=? ORDER BY id DESC').all(user.id)})})

 app.patch('/api/account',requireUser,async(req,res)=>{
   const email=req.user.email;
   if(req.body.email!==undefined&&normalize(req.body.email).toLowerCase()!==email.toLowerCase()){
     return res.status(400).json({error:'Verify both email addresses using Change email in Account settings.'});
   }
   const rawUsername=String(req.body.username??req.user.username)
   const username=rawUsername.trim()
   if(email.length>254||!/^\S+@\S+\.\S+$/.test(email))return res.status(400).json({error:'Enter a valid email address.'})
   if(rawUsername!==username||username.length<2||username.length>24||!/^[a-z0-9_ ]+$/i.test(username))return res.status(400).json({error:'Username must be 2–24 letters, numbers, spaces, or underscores and cannot start or end with a space.'})
   if(offensiveName(username))return res.status(400).json({error:offensiveNameMessage})
   const duplicate=db.prepare('SELECT id FROM users WHERE (email=? OR username=?) AND id!=?').get(email,username,req.user.id)
   if(duplicate)return res.status(409).json({error:'That email address or username is already in use.'})
   if(usernameReservations.reservedForOther(username,req.user.id))return res.status(409).json({error:'That username is temporarily reserved. Choose another username.'})
   usernameReservations.change(req.user.id,username,email)
   const updated=db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id)
   notifyProfileUpdated(updated)
   res.json({user:publicUser(updated)})
 })

 app.patch('/api/account/password',requireUser,async(req,res)=>{
   const newPassword=String(req.body.newPassword||'')
   // Validate first: a request that cannot succeed must not cost a bcrypt run.
   if(newPassword.length<8||Buffer.byteLength(newPassword,'utf8')>72)return res.status(400).json({error:'New password must be at least 8 characters and at most 72 UTF-8 bytes.'})
   if(weakPassword(newPassword,req.user.username,req.user.email))return res.status(400).json({error:weakPasswordMessage})
   if(!await confirmPassword(req,res,req.body.currentPassword))return
   const passwordHash=await passwords.hash(newPassword,12)
   db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(passwordHash,req.user.id)
   rememberDevice(res,{id:req.user.id,password_hash:passwordHash})
   accountNotice(req.user,'Your Mooted password was changed',['The password of your Mooted account was just changed in Account settings. Your other devices were signed out.'])
   const currentHash=tokenHash(req.cookies[cookieName]||'')
   db.prepare('DELETE FROM sessions WHERE user_id=? AND token_hash!=?').run(req.user.id,currentHash)
   for(const socket of socketClients.get(req.user.id)||[])if(socket.sessionHash!==currentHash)socket.close(1008,'Password changed')
   res.status(204).end()
 })

 app.post('/api/account/2fa/setup',requireUser,async(req,res)=>{
   if(req.user.totp_enabled)return res.status(409).json({error:'Disable existing two-factor authentication before setting it up again.'})
   // Enrolment needs the password: otherwise a stolen session could add its own authenticator and lock the owner out.
   if(!await confirmPassword(req,res,req.body.password))return
   const secret=base32Encode(crypto.randomBytes(20))
   db.prepare('UPDATE users SET totp_secret=?,totp_enabled=0,totp_last_step=0 WHERE id=?').run(sealTotp(secret),req.user.id)
   const label=encodeURIComponent(`Mooted:${req.user.email}`),issuer=encodeURIComponent('Mooted')
   const uri=`otpauth://totp/${label}?secret=${secret}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`
   const qrCode=await QRCode.toDataURL(uri,{width:240,margin:1,color:{dark:'#111018',light:'#ffffff'}})
   res.json({secret,uri,qrCode})
 })

 app.post('/api/account/2fa/enable',requireUser,(req,res)=>{
   const fresh=db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id)
   if(fresh.totp_enabled)return res.status(409).json({error:'Two-factor authentication is already enabled.'})
   // The code that confirms enrolment is spent too, so it cannot be replayed at sign-in.
   const key='2fa-enrol:'+req.user.id
   const wait=authFailures.locked(key)
   if(wait)return tooManyCodes(res,wait)
   const step=totpStep(fresh.totp_secret,req.body.code)
   if(!step){
     if(authFailures.fail(key,5,15*60000))return tooManyCodes(res,authFailures.locked(key))
     return res.status(400).json({error:'Enter a valid 6-digit authentication code.'})
   }
   const codes=db.transaction(()=>{db.prepare('UPDATE users SET totp_enabled=1,totp_last_step=? WHERE id=?').run(step,req.user.id);authFailures.clear(key);authFailures.clear('2fa:'+req.user.id);return backupCodes.generate(req.user.id)})()
   accountNotice(fresh,'Two-factor authentication was turned on for your Mooted account',['Two-factor authentication was just turned on for your Mooted account. Signing in now needs a code from your authenticator app or a backup code.'])
   res.json({user:publicUser(db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id)),backupCodes:codes})
 })

 app.post('/api/account/2fa/disable',requireUser,async(req,res)=>{
   if(!await confirmPassword(req,res,req.body.password))return
   const checked=checkSecondFactor(req.user,req.body.code)
   if(checked==='locked')return tooManyCodes(res,authFailures.locked('2fa:'+req.user.id))
   if(checked!=='ok')return res.status(400).json({error:'Authentication or backup code is invalid.'})
   db.transaction(()=>{db.prepare("UPDATE users SET totp_enabled=0,totp_secret='' WHERE id=?").run(req.user.id);backupCodes.clear(req.user.id)})()
   accountNotice(req.user,'Two-factor authentication was turned off for your Mooted account',['Two-factor authentication was just turned off for your Mooted account. Signing in now needs only your password.'])
   res.json({user:publicUser(db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id))})
 })

 // Backup codes: remaining count, and regeneration confirmed by the current password or an authenticator code.
 app.get('/api/account/2fa/backup-codes',requireUser,(req,res)=>{
   res.json({enabled:Boolean(req.user.totp_enabled),remaining:req.user.totp_enabled?backupCodes.remaining(req.user.id):0,total:backupCodes.total})
 })
 app.post('/api/account/2fa/backup-codes',requireUser,async(req,res)=>{
   if(!req.user.totp_enabled)return res.status(400).json({error:'Turn on two-factor authentication first.'})
   const password=String(req.body.password||''),code=String(req.body.code||'')
   if(password){if(!await confirmPassword(req,res,password))return}
   else{
     const checked=code?checkSecondFactor(req.user,code,{backup:false}):''
     if(checked==='locked')return tooManyCodes(res,authFailures.locked('2fa:'+req.user.id))
     if(checked!=='ok')return res.status(403).json({error:'Enter your current password or a valid 6-digit authentication code.'})
   }
   const codes=backupCodes.generate(req.user.id)
   res.json({backupCodes:codes,remaining:codes.length,total:backupCodes.total})
 })

 registerPasskeys({app,db,requireUser,confirmIdentity,confirmPassword,completeSignIn,accountNotice,production,siteOrigin})

 app.get('/api/account/sessions',requireUser,(req,res)=>{
   const token=req.cookies[cookieName],hash=token?tokenHash(token):''
   const sessions=db.prepare('SELECT id,created_at,expires_at,token_hash,user_agent,last_active_at,location FROM sessions WHERE user_id=? AND expires_at>? ORDER BY COALESCE(last_active_at,created_at) DESC,id DESC').all(req.user.id,new Date().toISOString())
   res.json({sessions:sessions.map(session=>({id:session.id,createdAt:session.created_at,expiresAt:session.expires_at,lastActiveAt:session.last_active_at||null,location:session.location||'',userAgent:session.user_agent,current:session.token_hash===hash}))})
 })

 app.delete('/api/account/sessions',requireUser,(req,res)=>{
   db.prepare('DELETE FROM sessions WHERE user_id=?').run(req.user.id)
   res.clearCookie(cookieName,{path:'/'})
   for(const socket of socketClients.get(req.user.id)||[])socket.close(1008,'Signed out')
   res.status(204).end()
 })

 app.delete('/api/account/sessions/:id',requireUser,(req,res)=>{
   const token=req.cookies[cookieName],hash=token?tokenHash(token):''
   const target=db.prepare('SELECT token_hash FROM sessions WHERE id=? AND user_id=? AND token_hash!=?').get(Number(req.params.id),req.user.id,hash)
   db.prepare('DELETE FROM sessions WHERE id=? AND user_id=? AND token_hash!=?').run(Number(req.params.id),req.user.id,hash)
   if(target)for(const socket of socketClients.get(req.user.id)||[])if(socket.sessionHash===target.token_hash)socket.close(1008,'Signed out')
   res.status(204).end()
 })

 app.post('/api/account/disable',requireUser,async(req,res)=>{
   if(!await confirmPassword(req,res,req.body.password))return
   db.prepare('UPDATE users SET disabled=1 WHERE id=?').run(req.user.id)
   db.prepare('DELETE FROM sessions WHERE user_id=?').run(req.user.id)
   // Every session ended, so every live connection of the account ends too.
   for(const socket of [...(socketClients.get(req.user.id)||[])])socket.close(1008,'Account disabled')
   res.clearCookie(cookieName,{path:'/'});res.status(204).end()
 })
}
