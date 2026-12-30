import {THEMES_ENABLED,PROFILE_THEMES_ENABLED,PROFILE_DECORATIONS_ENABLED,PROFILE_BANNERS_ENABLED} from './src/features.js';
import {createStageStore} from './src/stage-api.js';
import {installVideoRetention,videoExpiry} from './src/video-retention.js';
import {installMemberReadStart} from './src/member-read-start.js';
import {registerStatus} from './status/server.mjs';
import {createDmCalls,registerDmCalls} from './src/dm-calls.js';
import {createVoiceModerationStore,effectiveVoiceState,registerVoiceModeration} from './src/voice-moderation.js';
import {securityEvent,addressPrefix} from './src/security-log.js';
import {effectiveModeration,expireRestrictions} from './src/moderation-state.js';
import {browserSessionVault} from './src/browser-session-vault.js';
import {installMobilePush} from './src/mobile-push.js';
import {installApiIngressLimits,installApiSessionProtection,clientKey} from './src/api-protection.js';
import {createRefusalGuard,ownAddress} from './src/refusal-guard.js';
import {installAccountVerification} from './src/account-verification.js';
import {eraseAccountData,purgeErasedMedia} from './src/account-data.js';
import {installMessageSoundEvents} from './src/message-sound-events.js';
import {offensiveName} from './src/name-filter.js';
import {GAMES as ACTIVITY_GAMES} from './src/activities/games.js';
import {createVoiceActivityStore} from './src/activities/voice-activity-store.js';
import {createChessRatings} from './src/chess-ratings.js';
import {createChessGames} from './src/chess-games.js';
import {createChessOnline} from './src/chess-online.js';
import {sendAccountEmail} from './src/email-verification.js';
import {createVoiceRelay,voiceConfiguration} from './src/voice-config.js';
import {publicOrigin,installSecurityHeaders,validRequestOrigin,installRequestEncodingProtection,installProductionAssetProtection} from './src/production-security.js';
import compression from 'compression';
import {registerAppDiscovery} from './src/app-discovery.js';
import {registerThemeGallery} from './src/theme-gallery.js';
import {registerMemberModView} from './scripts/member-mod-view.mjs';
import {installPresenceTimers,expirePresenceTimers} from './src/presence-timers.js';
import {normaliseBadgePreferences} from './src/badge-preferences.js';
import {plusLimits,BOT_MESSAGE_LENGTH} from './src/plus-perks.js';
import {usersBlocked,dmBlocked} from './src/block-policy.js';
import {refreshAvatarAccent,defaultAvatarAccents} from './src/avatar-accent.js';
import {defaultAvatarUrl} from './src/default-avatars.js';
import {installStaffAudit} from './src/staff-dashboard-api.js';
import {trackLastSeen} from './src/prune-api.js';
import {registerBotVerification} from './src/bot-verification.js';
import {installBotInactivity} from './src/bot-inactivity.js';
import {welcomeText,randomWelcomeIndex,welcomeEnabled} from './src/welcome-messages.js';
import {normaliseDecorations} from './src/decorations.js';
import {OFFLINE_MEMBERS_LIMIT} from './src/row-window.js';
import {defaultProfileTheme,normaliseProfileTheme,validProfileTheme,validColourTheme} from './src/colour-themes.js';
import {registerOAuthRoutes} from './src/oauth-api.js';
import {givenBadges,staffBadgeForShow} from './src/badge-preferences.js';
import {normaliseProfileTabs} from './src/profile-tabs.js';
import {registerBotRoutes} from './src/bot-api.js';
import {MOOTED_PERMISSIONS} from './src/bot-permissions.js';
import {registerDeveloperRoutes} from './src/developer-api.js';
import {installBackupCodes} from './src/two-factor-recovery.js';
import {installOfficialAccount,OFFICIAL_LEVEL} from './src/official-account.js';
import {installPasskeys} from './src/passkeys.js';
import {passwords} from './src/password-hashing.js';
import express from 'express'
import cookieParser from 'cookie-parser'
import Database from 'better-sqlite3'
import crypto from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import fs from 'node:fs'
import {WebSocketServer} from 'ws'
import {hasStaffAccess,configureAdminAccounts,configureStaffAccounts,configureBackupOwner} from './src/admin-access.js'
import {installHomeServer} from './src/home-server.js'
import {liveInvalidationMiddleware} from './scripts/live-invalidation.js'
// The routes and their helpers, by subject. They are switched on further down, in the order that matters to Express.
import {installSchema} from './src/server/schema.js';
import {registerPeople} from './src/server/people.js';
import {installPrivateChats,privateChatsEnabled} from './src/server/private-chats.js';
import {registerGifs} from './src/server/gifs.js';
import {installAutomod} from './src/server/automod.js';
import {installUploads} from './src/server/uploads.js';
import {registerSignIn} from './src/server/sign-in.js';
import {registerSubscription} from './src/server/subscription.js';
import {registerAccount} from './src/server/account.js';
import {registerProfilePictures} from './src/server/profile-pictures.js';
import {registerAccountData} from './src/server/account-data.js';
import {installServerTemplates} from './src/server/server-templates.js';
import {registerServerList} from './src/server/server-list.js';
import {registerActivities} from './src/server/activities.js';
import {registerJoining} from './src/server/joining.js';
import {registerServerDetails} from './src/server/server-details.js';
import {registerEvents} from './src/server/events.js';
import {registerTemplateLinks} from './src/server/template-links.js';
import {registerServerSettings} from './src/server/server-settings.js';
import {registerPreferences} from './src/server/preferences.js';
import {registerChannels} from './src/server/channels.js';
import {registerForum} from './src/server/forum.js';
import {registerChannelSettings} from './src/server/channel-settings.js';
import {registerPermissions} from './src/server/permissions.js';
import {registerRoles} from './src/server/roles.js';
import {registerMembers} from './src/server/members.js';
import {registerInvitesAndBans} from './src/server/invites-and-bans.js';
import {registerExpressions} from './src/server/expressions.js';
import {registerWebhooks} from './src/server/webhooks.js';
import {registerChannelMessages} from './src/server/channel-messages.js';
import {registerBlocking} from './src/server/blocking.js';
import {registerGifts} from './src/server/gifts.js';
import {registerStaff} from './src/server/staff.js';
import {registerInbox} from './src/server/inbox.js';
import {registerDirectMessages} from './src/server/direct-messages.js';
import {registerDirectMessageChat} from './src/server/direct-message-chat.js';
import {registerFriends} from './src/server/friends.js';

try{process.loadEnvFile?.()}catch{}
if(process.env.NODE_ENV==='production'||process.env.MOOTED_ADMIN_IDS!==undefined)configureAdminAccounts(process.env.MOOTED_ADMIN_IDS)
configureBackupOwner(process.env.MOOTED_BACKUP_OWNER_ID)
// The only way to become staff. Names are case sensitive on Linux, so the usual capitals work as well.
const staffList=process.env.MOOTED_PURPLE||process.env.Mooted_Purple||'',badStaffIds=configureStaffAccounts(staffList)
if(badStaffIds.length)console.warn(`MOOTED_PURPLE has ${badStaffIds.length} entr${badStaffIds.length===1?'y that is not an account ID and was':'ies that are not account IDs and were'} ignored.`)

const root=path.dirname(fileURLToPath(import.meta.url))
const dataDir=path.resolve(process.env.MOOTED_DATA_DIR||path.join(root,'data'))
fs.mkdirSync(dataDir,{recursive:true})
const uploadDir=path.join(dataDir,'uploads')
fs.mkdirSync(uploadDir,{recursive:true})
const noteUploadDir=path.join(dataDir,'note-uploads')
fs.mkdirSync(noteUploadDir,{recursive:true})
const communityUploadDir=path.join(dataDir,'community-uploads')
fs.mkdirSync(communityUploadDir,{recursive:true})
const db=new Database(path.join(dataDir,'mooted.db'))
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')
db.pragma('secure_delete = ON')
const numericPublicId=()=>String(crypto.randomInt(10000000000000,99999999999999))
const uniquePublicId=table=>{let value;do value=numericPublicId();while(db.prepare(`SELECT 1 FROM ${table} WHERE public_id=?`).get(value));return value}
const inviteCode=(length=7)=>{const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',bytes=crypto.randomBytes(length);return [...bytes].map(byte=>alphabet[byte%alphabet.length]).join('')}
// The database tables, and the columns added to them over time.
const {defaultRolePermissions}=installSchema({
 db,uniquePublicId
});
for(const row of db.prepare('SELECT id,avatar_url FROM users').all()){const file=row.avatar_url?.startsWith('/uploads/')?storedMediaPath(uploadDir,row.avatar_url):undefined;try{await refreshAvatarAccent(db,row.id,file)}catch{}}

const app=express()
const port=Number(process.env.PORT||4173)
const production=process.env.NODE_ENV==='production'
const serverHost=process.env.MOOTED_HOST||(process.env.MOOTED_LAN==='1'?'0.0.0.0':'127.0.0.1')
const authEmailEnabled=production||!['127.0.0.1','localhost','::1'].includes(serverHost)
// Without this list nobody is staff, so say how to fill it.
if(!staffList)console.log('Nobody can open the staff dashboard. Set MOOTED_PURPLE in .env to your account ID (node scripts/admin-account-id.mjs YOUR_EMAIL prints it).')
const siteOrigin=publicOrigin(production,process.env.PUBLIC_ORIGIN)
voiceConfiguration(process.env,0) // Validate relay configuration before accepting requests.
const voiceRelay=createVoiceRelay(process.env)
// Trust only a configured proxy, never arbitrary forwarded client headers.
if(process.env.TRUST_PROXY)app.set('trust proxy',process.env.TRUST_PROXY.split(',').map(value=>value.trim()))
installSecurityHeaders(app,production)
installApiIngressLimits(app,{addressOf:ownAddress,accountOf:req=>{const token=/(?:^|;\s*)mooted_session=([^;]+)/.exec(String(req.headers.cookie||''))?.[1];return token?db.prepare('SELECT user_id FROM sessions WHERE token_hash=? AND expires_at>?').get(tokenHash(token),new Date().toISOString())?.user_id:null}})
const cookieName='mooted_session'
const sessionDays=30

app.disable('x-powered-by')
installRequestEncodingProtection(app)
installProductionAssetProtection(app,production)
// Bot API bodies are larger (embeds, components, an avatar as a data URI), so they are read in registerBotRoutes only
// after the bot token has been checked: an anonymous request to /api/v1 is answered without buffering or parsing its body.
const sessionJson=express.json({limit:'32kb',inflate:false})
// A webhook message can hold ten embeds and five rows of buttons, which does not fit in 32 KB.
const webhookJson=express.json({limit:'128kb',inflate:false})
// Locked messages and keys are longer than what they hold.
const lockedBody=privateChatsEnabled(process.env)?/^\/api\/(?:private\/|dms\/\d+\/messages\/?$|dm-messages\/\d+\/?$|reports\/?$)/i:/$^/
// The game being played comes with its icon (64 KB at most, sent as text). Only for that one address.
app.use((req,res,next)=>/^\/api\/v1(?:\/|$)/i.test(req.path)||/^\/api\/support\/email\/events\/?$/i.test(req.path)/* signed: needs the exact bytes */?next():(/^\/api\/webhooks\/[\w-]{20,64}(?:\/|$)/i.test(req.path)||/^\/api\/me\/activity\/?$/i.test(req.path)||lockedBody.test(req.path)?webhookJson:sessionJson)(req,res,next))
app.use((req,res,next)=>{req.body ||= {};next()})
app.use(cookieParser())
// cookie-parser turns a value such as j:{"a":1} into an object. Every cookie this server reads is a plain string,
// so anything else is treated as absent instead of reaching code that hashes or pattern-matches it.
app.use((req,_res,next)=>{for(const name of Object.keys(req.cookies))if(typeof req.cookies[name]!=='string')delete req.cookies[name];next()})
// Reject cross-site cookie-authenticated writes, including multipart uploads.
// Express routes ignore case and one trailing slash, so guards that compare the path must do the same.
const routePath=req=>{const path=String(req.path||'').toLowerCase();return path.length>1&&path.endsWith('/')?path.slice(0,-1):path}
app.use('/api',(req,res,next)=>{
  const path=routePath(req)
  if(!['GET','HEAD','OPTIONS'].includes(req.method)&&(req.cookies[cookieName]||req.cookies[cookieName+'_accounts']||(path==='/login'||path.startsWith('/login/')||path.startsWith('/register')||path.startsWith('/account/recovery/')))){
    const origin=req.get('origin')
    if(req.get('sec-fetch-site')==='cross-site')return res.status(403).json({error:'Invalid request origin.'})
    if(origin){try{if(!validRequestOrigin(origin,req.get('host'),production,siteOrigin))return res.status(403).json({error:'Invalid request origin.'})}catch{return res.status(403).json({error:'Invalid request origin.'})}}
  }
  next()
})
const authAttempts=new Map()
app.use('/api',(req,res,next)=>{
  const path=routePath(req)
  const readBackupCodes=req.method==='GET'&&path==='/account/2fa/backup-codes'
  if(!readBackupCodes&&(!['POST','PATCH','DELETE'].includes(req.method)||!/^\/(login(?:\/passkey(?:\/options)?)?|register(?:\/verify|\/resend)?|account(?:\/password|\/2fa\/(?:setup|enable|disable|backup-codes)|\/passkeys(?:\/.+)?)?)$/.test(path)))return next()
  const now=Date.now(),key=clientKey(req.ip)+':'+req.method+':'+path
  let bucket=authAttempts.get(key)
  if(!bucket||bucket.until<=now){if(!bucket&&authAttempts.size>=50000)authAttempts.delete(authAttempts.keys().next().value);authAttempts.delete(key);bucket={count:0,until:now+60000};authAttempts.set(key,bucket)}
  if(++bucket.count>20)return res.status(429).set('Retry-After',String(Math.ceil((bucket.until-now)/1000))).json({error:'Too many attempts. Try again shortly.'})
  next()
})
setInterval(()=>{for(const [key,bucket] of authAttempts)if(bucket.until<=Date.now())authAttempts.delete(key)},60000).unref()
// The staff recipient set is cached instead of scanning every account on each write. It is refreshed every minute.
let liveStaffIds=null,liveStaffIdsAt=0
const liveStaffRecipients=()=>{if(!liveStaffIds||Date.now()-liveStaffIdsAt>60000){liveStaffIds=db.prepare('SELECT id,public_id,is_bot FROM users WHERE deleted_at IS NULL').all().filter(hasStaffAccess).map(user=>user.id);liveStaffIdsAt=Date.now()}return liveStaffIds}
const liveCommunityId=path=>Number(path.match(/^\/(?:staff\/)?communities\/(\d+)(?:\/|$)/)?.[1])||0
const liveCommunityMembers=communityId=>db.prepare('SELECT user_id FROM community_members WHERE community_id=?').all(communityId).map(row=>row.user_id)
app.use('/api',liveInvalidationMiddleware({
  notify:(users,payload)=>notifyUsers(users,payload),
  // Members before the write, so people removed by it (deleted community, kick, ban, leave) still refresh.
  snapshot:({path})=>{const communityId=liveCommunityId(path);return communityId?liveCommunityMembers(communityId):undefined},
  recipients:req=>{
    const privateChange=/^\/gifs(\/|$)/.test(req.path)||req.path.startsWith('/account/sessions')||req.path.startsWith('/account/email')||req.path.startsWith('/account/passkeys')||req.path.startsWith('/account/deletion')||req.path.startsWith('/staff/gifts')||/^\/communities\/(?:reorder|\d+\/preferences)$/.test(req.path)
    // Community writes reach that community's members, not every friend and peer of the caller.
    const communityId=privateChange?0:liveCommunityId(req.path)
    const users=new Set(privateChange||communityId?[req.user.id]:[req.user.id,...friendIds(req.user.id),...communityPeerIds(req.user.id)])
    if(/^\/staff\/users\/\d+\/badges/.test(req.path))liveStaffIds=null
    // Staff views reflect reports and applications; responses still enforce access.
    if(!privateChange)for(const id of liveStaffRecipients())users.add(id)
    if(communityId){for(const id of [...(req.before||[]),...liveCommunityMembers(communityId)])users.add(id);const target=Number(req.path.match(/^\/communities\/\d+\/(?:members|bans)\/(\d+)/)?.[1]);if(target)users.add(target)}
    const applicationId=req.path.match(/^\/staff\/discovery-applications\/(\d+)/)?.[1]
    if(applicationId){const application=db.prepare('SELECT community_id FROM discovery_applications WHERE id=?').get(Number(applicationId));if(application)for(const id of liveCommunityMembers(application.community_id))users.add(id)}
    const dmId=req.path.match(/^\/dms\/(\d+)/)?.[1]
    if(dmId)for(const id of dmMemberIds(Number(dmId)))users.add(id)
    const dmMessageId=req.path.match(/^\/dm-messages\/(\d+)/)?.[1]
    if(dmMessageId){const message=db.prepare('SELECT conversation_id FROM direct_messages WHERE id=?').get(Number(dmMessageId));if(message)for(const id of dmMemberIds(message.conversation_id))users.add(id)}
    const targetId=req.path.match(/^\/staff\/users\/(\d+)/)?.[1]
    if(targetId){users.add(Number(targetId));for(const id of [...friendIds(Number(targetId)),...communityPeerIds(Number(targetId))])users.add(id)}
    return [...users]
  },
}))
app.get('/api/health',(_req,res)=>{try{db.prepare('SELECT 1').get();res.json({ok:true})}catch{res.status(503).json({ok:false})}});
const publicStatusOrigin = 'https://status.mooted.app';
async function relayStatus(req, res, endpoint) {
  const publishing = req.method === 'POST';
  const key = process.env.STATUS_PUBLISH_KEY;
  if (publishing && !key) return res.status(503).json({ error: 'Status publishing is not configured.' });
  res.set('Cache-Control', 'no-store');
  try {
    const upstream = await fetch(publicStatusOrigin + endpoint, {
      method: req.method,
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
      ...(publishing ? {
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
        body: JSON.stringify(req.body || {}),
      } : {}),
    });
    res.status(upstream.status).json(await upstream.json());
  } catch {
    res.status(502).json({ error: 'The public status service is temporarily unavailable.' });
  }
}

const startStatus = production ? null : registerStatus({
  app, db, host:serverHost, port, production,
  requireUser:(req,res,next)=>requireUser(req,res,next),
  requireStaff:(req,res,next)=>requireStaff(req,res,next),
});
// Documents keep their original bytes; transfer compression is reversible.
app.use(['/uploads','/note-uploads','/community-uploads'],compression({threshold:1024,level:6,filter:(req,res)=>!req.headers.range&&String(res.getHeader('Content-Type')||'').startsWith('application/pdf')}));
// Uploaded files are served from the app's own origin. Opened directly they run sandboxed (no scripts, no same-origin
// access), and anything that is not an image, video, audio file or PDF downloads instead of rendering. PDFs stay
// inline and unsandboxed because the browser's PDF reader and the in-app PDF viewer (src/pdf-viewer.jsx) need that.
const uploadHeaders=(res,file)=>{const extension=path.extname(file).toLowerCase();res.set('X-Content-Type-Options','nosniff');if(extension==='.pdf')return;res.set('Content-Security-Policy',`${res.getHeader('Content-Security-Policy')||"default-src 'none'"}; sandbox`);if(!/^\.(?:png|jpe?g|gif|webp|avif|mp4|m4v|mov|webm|weba|ogg|ogv|oga|mp3|m4a|wav|opus)$/.test(extension))res.set('Content-Disposition','attachment')}
app.use('/uploads',express.static(uploadDir,{fallthrough:false,maxAge:'1d',setHeaders:uploadHeaders}))
app.use('/note-uploads',(req,res,next)=>{
  const user=currentUser(req);if(!user)return res.status(401).json({error:'Not authenticated.'});
  const url='/note-uploads'+req.path;
  const owned=db.prepare('SELECT 1 FROM personal_notes WHERE user_id=? AND image_url=?').get(user.id,url);
  const forwarded=db.prepare("SELECT 1 FROM direct_messages d JOIN direct_conversation_members m ON m.conversation_id=d.conversation_id WHERE m.user_id=? AND m.request_state='accepted' AND d.image_url=?").get(user.id,url);
  if(!owned&&!forwarded)return res.status(404).end();
  res.set('Cache-Control','private, no-store');next();
},express.static(noteUploadDir,{fallthrough:false,cacheControl:false,setHeaders:uploadHeaders}))
app.use('/community-uploads',express.static(communityUploadDir,{fallthrough:false,maxAge:'1d',setHeaders:uploadHeaders}))
// Desktop apps: installers and the auto-update feeds (latest.yml for Windows, latest-linux.yml for Linux), uploaded to <data dir>/desktop on the host.
// The feeds must not be cached, or installed apps would miss a new release; installer names include the version.
const desktopReleaseDir=path.join(dataDir,'desktop')
// /desktop/download (or ?format=msi, ?platform=linux, ?platform=linux&format=deb) sends people to the current installer
// named in the feed, so the download page
// never needs editing for a release. 404 until a release has been uploaded.
app.get('/desktop/download',(req,res)=>{
  const linux=req.query.platform==='linux'
  let installer=''
  try{installer=(fs.readFileSync(path.join(desktopReleaseDir,linux?'latest-linux.yml':'latest.yml'),'utf8').match(linux?/^path:\s*['"]?([A-Za-z0-9._-]+\.AppImage)['"]?\s*$/m:/^path:\s*['"]?([A-Za-z0-9._-]+\.exe)['"]?\s*$/m)||[])[1]||''}catch{}
  if(installer&&linux&&req.query.format==='deb')installer=installer.replace(/\.AppImage$/,'.deb')
  if(installer&&!linux&&req.query.format==='msi')installer=installer.replace(/\.exe$/,'.msi')
  if(!installer||!fs.existsSync(path.join(desktopReleaseDir,installer)))return res.status(404).json({error:'No desktop release is available yet.'})
  res.set('Cache-Control','no-store')
  res.redirect(302,'/desktop/'+encodeURIComponent(installer))
})
app.use('/desktop',express.static(desktopReleaseDir,{fallthrough:false,index:false,dotfiles:'deny',setHeaders:(res,file)=>{res.set('X-Content-Type-Options','nosniff');res.set('Cache-Control',/\.ya?ml$/i.test(file)?'no-cache':'public, max-age=3600')}}))

const normalize=value=>String(value||'').trim()
const tokenHash=token=>crypto.createHash('sha256').update(token).digest('hex')
const defaultSettings={profileTheme:defaultProfileTheme,colourTheme:null,customColourThemes:[],shortcuts:{},friendRequests:'everyone',groupInvites:'friends',directMessages:'everyone',showActivity:true,showMutualFriends:true,showRecentGames:true,profileVisibility:'communities',notifyMentions:true,notifyDMs:true,notifyReactions:true,notifyFriendRequests:true,notifyEvents:true,desktopNotifications:true,notificationSounds:true,emailNotifications:false,quietHours:false,compactMode:false,messageGroupSpacing:null,channelTypingDisplay:'avatars',showActiveNow:true,reducedMotion:false,followSystemMotion:true,composerFocusRing:false,announceMessageNotifications:false,chatMediaSaturation:100,chatFontSize:0,highContrast:false,underlineMessageLinks:false,dimStrikethrough:false,language:'English (UK)',timeFormat:'auto',dateFormat:'auto',profileTimeZone:'',profileTimeEnabled:false,inputMode:'voice-activity',pushToTalkKey:'Backquote',inputDevice:'Default',outputDevice:'Default',cameraDevice:'Default',inputVolume:100,outputVolume:100,noiseCancellation:true,echoCancellation:true,autoGainControl:true,cameraQuality:'1080p',screenShareQuality:'1080p',screenShareFrameRate:'30',mirrorCamera:true,aboutMe:'',accentColor:'#6c63ff',accentColorMode:'auto',developerMode:false,hardwareAcceleration:true,telemetry:false,showTabBar:true,allowedCallers:'everyone',dmPreviews:null,confirmCalls:false,confirmVoiceJoin:false,notificationTone:'',notificationVolume:100,showUnreadCount:true,showReactions:true,showDmBanners:true,spoilerDisplay:'click',hideBlockedMessages:false,convertEmoticons:false,stripLinkTracking:false,doubleClickMessages:false,trustAllLinks:false,spellcheck:true,showTimestampButton:true,showGifButton:true,showStickerButton:true,showEmojiButton:true,systemFont:false,showPlusButton:true,showDownloadButton:true,showFavouritesButton:true,streamingPrivacy:false,streamingHideDetails:true,streamingHideInvites:true,streamingMuteSounds:true,streamingAuto:true,streamingQuiet:true,sensitiveMedia:true,spamFilter:true,messageRequests:true,renderEmbeds:true,gifAutoplay:false,emojiAnimations:true}
if(!db.prepare('PRAGMA table_info(user_subscriptions)').all().some(column=>column.name==='cancel_at_end'))db.exec('ALTER TABLE user_subscriptions ADD COLUMN cancel_at_end INTEGER NOT NULL DEFAULT 0');
db.exec('CREATE TABLE IF NOT EXISTS subscription_gift_credits(gift_id INTEGER PRIMARY KEY REFERENCES plus_gifts(id),user_id INTEGER NOT NULL REFERENCES users(id),period TEXT NOT NULL,starts_at TEXT NOT NULL,ends_at TEXT NOT NULL)');
db.prepare("UPDATE user_subscriptions SET started_at=? WHERE status='active' AND (started_at IS NULL OR datetime(started_at) IS NULL)").run(new Date().toISOString());
// Repair gift redemptions whose start date was accidentally moved to the end of the gifted period.
db.prepare("UPDATE user_subscriptions SET started_at=strftime('%Y-%m-%dT%H:%M:%fZ',ends_at,CASE billing_period WHEN 'gift-year' THEN '-12 months' ELSE '-1 month' END) WHERE billing_period IN ('gift-month','gift-year') AND started_at IS NOT NULL AND ends_at IS NOT NULL AND started_at=ends_at").run();
const subscriptionForUser=userId=>db.prepare("SELECT plan,status,billing_period AS billingPeriod,started_at AS startedAt,ends_at AS endsAt,cancel_at_end AS cancelAtEnd FROM user_subscriptions WHERE user_id=?").get(userId)||{plan:'plus',status:'inactive',billingPeriod:'monthly',startedAt:null,endsAt:null}
const hasMootedPlus=userId=>{const subscription=subscriptionForUser(userId);return subscription.status==='active'&&(!subscription.endsAt||new Date(subscription.endsAt.endsWith("Z")?subscription.endsAt:`${subscription.endsAt}Z`)>new Date())}
// One-time (19 Nov 2026): every non-staff account loses Mooted Plus. Previous rows are kept in
// plus_revocation_backup so the change can be reviewed or restored; the migration never runs twice.
db.exec('CREATE TABLE IF NOT EXISTS app_migrations(name TEXT PRIMARY KEY,ran_at TEXT NOT NULL)')
installMemberReadStart(db)
// Onboarding was removed. Setups that servers saved stay in their tables, but new members no longer start as "pending".
db.exec('DROP TRIGGER IF EXISTS onboarding_member_join;DROP TRIGGER IF EXISTS onboarding_member_leave;')
db.exec('CREATE TABLE IF NOT EXISTS plus_revocation_backup(user_id INTEGER NOT NULL,plan TEXT,status TEXT,billing_period TEXT,started_at TEXT,ends_at TEXT,cancel_at_end INTEGER,revoked_at TEXT NOT NULL)')
if(!db.prepare('SELECT 1 FROM app_migrations WHERE name=?').get('revoke-plus-non-staff-2026-11-19'))db.transaction(()=>{
  const now=new Date().toISOString(),backup=db.prepare('INSERT INTO plus_revocation_backup(user_id,plan,status,billing_period,started_at,ends_at,cancel_at_end,revoked_at) VALUES(?,?,?,?,?,?,?,?)'),revoke=db.prepare("UPDATE user_subscriptions SET status='inactive',ends_at=?,cancel_at_end=0,updated_at=CURRENT_TIMESTAMP WHERE user_id=?")
  for(const row of db.prepare("SELECT s.*,u.id AS id,u.username,u.public_id,u.badges_json FROM user_subscriptions s JOIN users u ON u.id=s.user_id WHERE s.status='active'").all()){
    if(hasStaffAccess(row))continue
    backup.run(row.user_id,row.plan,row.status,row.billing_period,row.started_at,row.ends_at,row.cancel_at_end,now);revoke.run(now,row.user_id)
  }
  db.prepare('INSERT INTO app_migrations(name,ran_at) VALUES(?,?)').run('revoke-plus-non-staff-2026-11-19',now)
})()
// One-time (20 Nov 2026): usage analytics is now off by default. Older saves wrote every default into
// settings_json, so a stored telemetry:true can't be told apart from a real opt-in; switch it off once.
try{if(!db.prepare('SELECT 1 FROM app_migrations WHERE name=?').get('telemetry-default-off-2026-11-20'))db.transaction(()=>{
  const update=db.prepare('UPDATE users SET settings_json=? WHERE id=?')
  // The same goes for GIF autoplay, which was stored as true but never did anything before; it's now off by default on desktop.
  for(const row of db.prepare("SELECT id,settings_json FROM users WHERE settings_json LIKE '%\"telemetry\":true%' OR settings_json LIKE '%\"gifAutoplay\":true%'").all()){
    try{const settings=JSON.parse(row.settings_json||'{}');settings.telemetry=false;settings.gifAutoplay=false;update.run(JSON.stringify(settings),row.id)}catch{}
  }
  db.prepare('INSERT INTO app_migrations(name,ran_at) VALUES(?,?)').run('telemetry-default-off-2026-11-20',new Date().toISOString())
})()}catch(error){console.warn('Could not switch usage analytics off by default',error.message)}
const plusSinceForUser=userId=>hasMootedPlus(userId)?subscriptionForUser(userId).startedAt:null;
const imageExpiryForUser=(userId,files=[])=>files.length&&files.every(file=>file.mimetype.startsWith('video/'))?videoExpiry(hasMootedPlus(userId)):new Date(Date.now()+plusLimits(hasMootedPlus(userId)).imageRetentionDays*864e5).toISOString()
const videoRetention=installVideoRetention(db,{removeFile:url=>removeUnreferencedMedia(url),onChange:(table,id)=>{
 if(table==='direct_messages'){const row=db.prepare('SELECT conversation_id FROM direct_messages WHERE id=?').get(id);if(row)notifyDm(row.conversation_id)}
 else if(table==='personal_notes'){const row=db.prepare('SELECT user_id FROM personal_notes WHERE id=?').get(id);if(row)notifyUsers([row.user_id],{type:'notes-updated'})}
 else {const row=table==='community_messages'?db.prepare('SELECT ch.community_id FROM community_messages m JOIN community_channels ch ON ch.id=m.channel_id WHERE m.id=?').get(id):table==='community_forum_posts'?db.prepare('SELECT ch.community_id FROM community_forum_posts p JOIN community_channels ch ON ch.id=p.channel_id WHERE p.id=?').get(id):db.prepare('SELECT ch.community_id FROM community_forum_replies r JOIN community_forum_posts p ON p.id=r.post_id JOIN community_channels ch ON ch.id=p.channel_id WHERE r.id=?').get(id);if(row)notifyCommunity(row.community_id,{type:'communities-updated',communityId:row.community_id})}
}})
// Mooted Plus perks (see src/plus-perks.js). Banners and animated avatars/banners are free for everyone;
// Discovery requirements are the same on every plan.
const payingSubscription=userId=>Boolean(db.prepare("SELECT 1 FROM user_subscriptions WHERE user_id=? AND status='active' AND (provider_subscription_id<>'' OR billing_period IN ('monthly','yearly'))").get(userId))
const plusEntitlements=userId=>{const active=hasMootedPlus(userId),limits=plusLimits(active);return {active,maxCommunities:limits.maxCommunities,personalImageRetentionDays:limits.imageRetentionDays,imageRetentionDays:limits.imageRetentionDays,mediaUploadMB:limits.mediaUploadMB,maxBioLength:limits.maxBioLength,maxMessageLength:limits.maxMessageLength,customThemes:active,billingGiftLinks:active&&payingSubscription(userId),discoveryMemberRequirement:20,discoveryAgeRequirementDays:7,profileBanner:true,profileBadge:active}}
const messageLimitForUser=user=>user?.is_bot?BOT_MESSAGE_LENGTH:plusLimits(hasMootedPlus(user.id)).maxMessageLength
const messageLengthError=(user,content)=>{const limit=messageLimitForUser(user);return String(content||'').length>limit?`Messages can be up to ${limit.toLocaleString('en-GB')} characters${limit<4000?' (4,000 with Mooted Plus)':''}.`:''}
// Verifying a bot gives its owner the Bot Developer badge. Staff can also give or take it by hand, which is kept here.
db.exec('CREATE TABLE IF NOT EXISTS user_badge_overrides(user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,badge TEXT NOT NULL,enabled INTEGER NOT NULL,PRIMARY KEY(user_id,badge))');
const isBotDeveloper=id=>{const choice=db.prepare("SELECT enabled FROM user_badge_overrides WHERE user_id=? AND badge='bot-developer'").get(id);return choice?Boolean(choice.enabled):Boolean(db.prepare('SELECT 1 FROM developer_applications a JOIN developer_bots b ON b.application_id=a.id JOIN users u ON u.id=b.user_id WHERE a.owner_id=? AND a.deleted_at IS NULL AND u.bot_verified=1 LIMIT 1').get(id))};
const savedBadges=row=>{try{const saved=JSON.parse(row?.badges_json||row?.badgesJson||'[]');return Array.isArray(saved)?saved:[]}catch{return []}}
const userBadges=row=>{const saved=savedBadges(row),badges=saved.filter(badge=>givenBadges.includes(badge));if(row?.id&&isBotDeveloper(row.id))badges.push('bot-developer');if(row?.id&&hasMootedPlus(row.id))badges.push('plus');if(saved.includes(staffBadgeForShow)||hasStaffAccess(row)||liveStaffRecipients().includes(row?.id)||row?.is_bot&&row.bot_verified===OFFICIAL_LEVEL)badges.push('staff');return [...new Set(badges)]}
// Profile banners (including animated ones) are free for everyone.
// Profile decorations other people see.
const decorationsFor=row=>{if(!PROFILE_DECORATIONS_ENABLED)return normaliseDecorations(null);let saved;try{saved=JSON.parse(row.settings_json||row.settingsJson||'{}').decorations}catch{}return normaliseDecorations(saved)}
const profileBannerFor=row=>{if(!PROFILE_BANNERS_ENABLED)return '';try{return JSON.parse(row.settings_json||row.settingsJson||'{}').profileBannerUrl||''}catch{return ''}}
const profileLocalTimeFor=row=>{try{const settings=JSON.parse(row.settings_json||row.settingsJson||'{}');const zone=settings.profileTimeZone;if(!zone||!settings.profileTimeEnabled)return null;const offset=new Intl.DateTimeFormat('en',{timeZone:zone,timeZoneName:'longOffset'}).formatToParts(new Date()).find(part=>part.type==='timeZoneName')?.value;const match=offset?.match(/GMT([+-])(\d{2}):(\d{2})/);return match?(match[1]==='-'?-1:1)*(Number(match[2])*60+Number(match[3])):0}catch{return null}}
db.exec(`CREATE TABLE IF NOT EXISTS server_tags(community_id INTEGER PRIMARY KEY REFERENCES communities(id) ON DELETE CASCADE,name TEXT NOT NULL,badge TEXT NOT NULL,color TEXT NOT NULL); CREATE TABLE IF NOT EXISTS user_server_tags(user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,community_id INTEGER NOT NULL REFERENCES communities(id) ON DELETE CASCADE)`)
const serverTagFor=userId=>db.prepare('SELECT t.name,t.badge,t.color,c.id AS communityId,c.name AS communityName,c.icon_url AS iconUrl FROM user_server_tags u JOIN server_tags t ON t.community_id=u.community_id JOIN communities c ON c.id=t.community_id JOIN community_members m ON m.community_id=c.id AND m.user_id=u.user_id WHERE u.user_id=?').get(userId)||null
// The profile accent ends up in a CSS custom property on other people's screens: only ever serve a hex colour.
const safeAccent=value=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value)?value:''
// Shape of every user setting, matching what the client sends. Keys without a rule are booleans.
const settingChoice=(...values)=>value=>values.includes(value)
const settingText=(max,pattern=/^[^\x00-\x1f\x7f]*$/)=>value=>typeof value==='string'&&value.length<=max&&pattern.test(value)
const settingRules={
  profileTheme:validProfileTheme,
  colourTheme:validColourTheme,
  customColourThemes:value=>Array.isArray(value)&&value.length<=20&&value.every(theme=>theme!==null&&validColourTheme(theme)),
  // Shortcut bindings: action id (or "<id>Previous") to a key combination such as "Mod+Shift+K"; "" means disabled.
  shortcuts:value=>{if(!value||typeof value!=='object'||Array.isArray(value))return false;const entries=Object.entries(value);return entries.length<=80&&entries.every(([key,combo])=>/^[A-Za-z][A-Za-z0-9]{0,39}$/.test(key)&&typeof combo==='string'&&combo.length<=64&&!/[\x00-\x1f\x7f]/.test(combo))},
  friendRequests:settingChoice('everyone','friends of friends','community members','friends of friends and community members','nobody'),
  groupInvites:settingChoice('friends','nobody'),
  allowedCallers:settingChoice('everyone','friends','nobody'),
  dmPreviews:settingChoice(null,'all','unread','none'),
  spoilerDisplay:settingChoice('click','moderate','always'),
  notificationTone:settingText(40,/^(?:|classic|soft|bright|pulse|drop|custom:[A-Za-z0-9-]{1,32})$/),
  notificationVolume:value=>Number.isFinite(value)&&value>=0&&value<=100,
  directMessages:settingChoice('everyone','friends','nobody'),
  profileVisibility:settingChoice('communities','small-communities','friends'),
  messageGroupSpacing:settingChoice(null,0,4,8,12,16,24),
  channelTypingDisplay:settingChoice('avatars','dots','hidden'),
  chatMediaSaturation:settingChoice(0,25,50,75,100),
  chatFontSize:settingChoice(0,12,13,14,16,18,20,22,24),
  language:value=>settingText(40)(value)&&value.length>0,
  timeFormat:settingChoice('auto','12','24'),
  dateFormat:settingChoice('auto','iso','dayFirst','monthFirst'),
  profileTimeZone:settingText(64,/^[A-Za-z0-9_+\-/]*$/),
  inputMode:settingChoice('voice-activity','push-to-talk'),
  pushToTalkKey:settingText(32,/^[A-Za-z0-9]*$/),
  inputDevice:settingText(128),
  outputDevice:settingText(128),
  cameraDevice:settingText(128),
  inputVolume:value=>Number.isFinite(value)&&value>=0&&value<=100,
  outputVolume:value=>Number.isFinite(value)&&value>=0&&value<=100,
  cameraQuality:settingText(8,/^(?:\d{3,4}p|\dK)$/),
  screenShareQuality:settingText(8,/^(?:\d{3,4}p|\dK)$/),
  screenShareFrameRate:settingText(3,/^\d{1,3}$/),
  aboutMe:value=>typeof value==='string',
  accentColor:value=>safeAccent(value)!=='',
  accentColorMode:settingChoice('auto','manual'),
}
const invalidSetting=body=>Object.keys(defaultSettings).find(key=>Object.hasOwn(body,key)&&!(settingRules[key]?settingRules[key](body[key]):typeof body[key]===typeof defaultSettings[key]))
// One-time: values stored before the checks above existed. Only values no version of the client could have
// saved are removed (a non-hex accent colour, the wrong type, an oversized string, a malformed theme or shortcut
// map); the key then follows its default again. Older option values of the right type are left alone. Routes
// outside the profile helpers in this file read settings_json directly, so the stored rows are cleaned as well.
const storedSettingBroken=(key,value)=>{
  if(['accentColor','profileTheme','colourTheme','shortcuts'].includes(key))return !settingRules[key](value)
  const standard=defaultSettings[key]
  if(standard===null)return value!==null&&typeof value!=='number'
  return typeof value!==typeof standard||(typeof value==='string'&&value.length>(key==='aboutMe'?4000:256))
}
try{if(!db.prepare('SELECT 1 FROM app_migrations WHERE name=?').get('settings-shape-audit-l1'))db.transaction(()=>{
  const update=db.prepare('UPDATE users SET settings_json=? WHERE id=?');let repaired=0
  for(const row of db.prepare("SELECT id,settings_json FROM users WHERE settings_json IS NOT NULL AND settings_json NOT IN ('','{}')").all()){
    let settings;try{settings=JSON.parse(row.settings_json)}catch{continue}
    if(!settings||typeof settings!=='object'||Array.isArray(settings))continue
    let changed=false
    for(const key of Object.keys(defaultSettings)){
      if(!Object.hasOwn(settings,key))continue
      if(key==='customColourThemes'){if(!settingRules.customColourThemes(settings[key])){settings[key]=(Array.isArray(settings[key])?settings[key]:[]).filter(theme=>theme!==null&&validColourTheme(theme)).slice(0,20);changed=true}}
      else if(storedSettingBroken(key,settings[key])){delete settings[key];changed=true}
    }
    if(changed){update.run(JSON.stringify(settings),row.id);repaired++}
  }
  db.prepare('INSERT INTO app_migrations(name,ran_at) VALUES(?,?)').run('settings-shape-audit-l1',new Date().toISOString())
  if(repaired)console.warn(`Removed settings values with an unexpected shape from ${repaired} account(s).`)
})()}catch(error){console.warn('Could not check stored settings',error.message)}
// Disabled appearance features (app themes, decorations) are hidden when accounts are read and
// refused when saved; stored values are kept so a feature can be switched back on without loss.

const publicUser=row=>{
  const settings={...defaultSettings,...JSON.parse(row.settings_json||'{}')};
  settings.accentColor=safeAccent(settings.accentColor)||defaultSettings.accentColor;
  delete settings.customBadge;
  if(!THEMES_ENABLED){settings.colourTheme=null;settings.customColourThemes=[];}
  if(!PROFILE_THEMES_ENABLED)settings.profileTheme=defaultProfileTheme;
  if(!PROFILE_DECORATIONS_ENABLED)delete settings.decorations;
  
  return {id:row.id,bot:Boolean(row.is_bot),botVerified:Boolean(row.is_bot&&row.bot_verified),publicId:row.public_id,staffAccess:hasStaffAccess(row),email:row.email,username:row.username,displayName:row.display_name,createdAt:row.created_at,status:row.status||'online',customStatus:row.custom_status||'',pronouns:row.pronouns||'',theme:THEMES_ENABLED?(row.theme||'dark'):'dark',avatarUrl:row.avatar_url||'',badges:userBadges(row),plusSince:plusSinceForUser(row.id),decorations:decorationsFor(row),bannerUrl:profileBannerFor(row),localTimeOffset:profileLocalTimeFor(row),twoFactorEnabled:Boolean(row.totp_enabled),accountStatus:moderationFor(row.id)?.status||'active',subscription:subscriptionForUser(row.id),entitlements:plusEntitlements(row.id),settings};
}
const base32Alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
const base32Encode=buffer=>{let bits='',out='';for(const byte of buffer)bits+=byte.toString(2).padStart(8,'0');for(let i=0;i<bits.length;i+=5)out+=base32Alphabet[parseInt(bits.slice(i,i+5).padEnd(5,'0'),2)];return out}
const base32Decode=value=>{let bits='';for(const char of value.replace(/=+$/,'').toUpperCase())bits+=base32Alphabet.indexOf(char).toString(2).padStart(5,'0');return Buffer.from((bits.match(/.{8}/g)||[]).map(byte=>parseInt(byte,2)))}
const totpAt=(secret,counter)=>{const buffer=Buffer.alloc(8);buffer.writeBigUInt64BE(BigInt(counter));const digest=crypto.createHmac('sha1',base32Decode(secret)).update(buffer).digest();const offset=digest[digest.length-1]&15;return String((digest.readUInt32BE(offset)&0x7fffffff)%1000000).padStart(6,'0')}
// Authenticator secrets are encrypted at rest when MOOTED_TOTP_KEY is set: AES-256-GCM with a key
// derived from that variable, stored as "enc:v1:<iv, tag, ciphertext>". Rows written before the key existed are
// plain base32; they are read as they are and encrypted at the next start with a key. Without the variable
// nothing changes (and production says so at start-up). Losing or changing the key makes the stored secrets
// unreadable: those accounts can then only sign in with a backup code, or after staff turn 2FA off for them.
const totpKeySource=process.env.MOOTED_TOTP_KEY||''
if(totpKeySource&&totpKeySource.length<32)throw new Error('MOOTED_TOTP_KEY must be at least 32 characters (for example: openssl rand -base64 48).')
const totpKey=totpKeySource?Buffer.from(crypto.hkdfSync('sha256',totpKeySource,'','mooted-totp-secret-v1',32)):null
const totpSealed=value=>String(value||'').startsWith('enc:v1:')
const sealTotp=secret=>{if(!totpKey||!secret||totpSealed(secret))return secret;const iv=crypto.randomBytes(12),cipher=crypto.createCipheriv('aes-256-gcm',totpKey,iv),body=Buffer.concat([cipher.update(String(secret),'utf8'),cipher.final()]);return 'enc:v1:'+Buffer.concat([iv,cipher.getAuthTag(),body]).toString('base64url')}
// Returns the base32 secret, or '' when the stored value cannot be read (no key, wrong key or damaged data).
const openTotp=stored=>{const value=String(stored||'');if(!totpSealed(value))return value;if(!totpKey)return '';try{const raw=Buffer.from(value.slice(7),'base64url'),decipher=crypto.createDecipheriv('aes-256-gcm',totpKey,raw.subarray(0,12));decipher.setAuthTag(raw.subarray(12,28));return Buffer.concat([decipher.update(raw.subarray(28)),decipher.final()]).toString('utf8')}catch{return ''}}
{
  const sealedRow=db.prepare("SELECT totp_secret FROM users WHERE totp_secret LIKE 'enc:v1:%' LIMIT 1").get()
  // Starting without the key (or with another one) would silently lock every 2FA user out, so refuse instead.
  if(sealedRow&&!openTotp(sealedRow.totp_secret))throw new Error(totpKey?'MOOTED_TOTP_KEY does not match the key the stored two-factor secrets were encrypted with.':'The database holds encrypted two-factor secrets, but MOOTED_TOTP_KEY is not set. Set it to the value used before.')
  if(totpKey){
    const plain=db.prepare("SELECT id,totp_secret FROM users WHERE totp_secret<>'' AND totp_secret NOT LIKE 'enc:v1:%'").all(),seal=db.prepare('UPDATE users SET totp_secret=? WHERE id=? AND totp_secret=?')
    if(plain.length){db.transaction(()=>{for(const row of plain)seal.run(sealTotp(row.totp_secret),row.id,row.totp_secret)})();console.log(`Encrypted ${plain.length} stored two-factor secret(s) with MOOTED_TOTP_KEY.`)}
  }else if(process.env.NODE_ENV==='production')console.warn('MOOTED_TOTP_KEY is not set: two-factor secrets are stored unencrypted in the database. Set it to a long random value (and keep a copy outside the server) to encrypt them at rest.')
}
// The 30-second step whose code matches (one step of clock drift either way), or 0. Takes the stored secret.
const totpStep=(stored,code)=>{const secret=openTotp(stored),value=String(code||'').replace(/\s/g,''),now=Math.floor(Date.now()/30000);if(!secret||!/^\d{6}$/.test(value))return 0;for(const window of [1,0,-1])if(totpAt(secret,now+window)===value)return now+window;return 0}
const verifyTotp=(secret,code)=>totpStep(secret,code)>0
if(!db.prepare('PRAGMA table_info(users)').all().some(column=>column.name==='totp_last_step'))db.exec('ALTER TABLE users ADD COLUMN totp_last_step INTEGER NOT NULL DEFAULT 0')
// An authenticator code works once: only a step newer than the last accepted one is taken, so a code that was
// observed or intercepted cannot be replayed from another client.
const consumeTotp=(user,code)=>{const step=totpStep(user.totp_secret,code);return step>0&&db.prepare('UPDATE users SET totp_last_step=? WHERE id=? AND totp_last_step<?').run(step,user.id,step).changes===1}
const backupCodes=installBackupCodes(db)
const passkeys=installPasskeys(db)
// Failure budgets per account (not per address), kept in SQLite so a restart or a pool of addresses does not reset them.
db.exec('CREATE TABLE IF NOT EXISTS auth_failures(key TEXT PRIMARY KEY,count INTEGER NOT NULL,until INTEGER NOT NULL,locked_until INTEGER NOT NULL DEFAULT 0)')
const authFailures={
  // Seconds until the key is usable again, or 0.
  locked:key=>{const row=db.prepare('SELECT locked_until FROM auth_failures WHERE key=?').get(key),now=Date.now();return row&&row.locked_until>now?Math.ceil((row.locked_until-now)/1000):0},
  // Records one failure; returns true when this failure starts a lockout.
  fail:(key,limit,windowMs,lockMs=windowMs)=>{const now=Date.now();db.prepare('INSERT INTO auth_failures(key,count,until) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN until<=? THEN 1 ELSE count+1 END,until=CASE WHEN until<=? THEN excluded.until ELSE until END').run(key,now+windowMs,now,now);return db.prepare('UPDATE auth_failures SET locked_until=?,count=0,until=? WHERE key=? AND count>=?').run(now+lockMs,now+lockMs,key,limit).changes===1},
  clear:key=>{db.prepare('DELETE FROM auth_failures WHERE key=?').run(key)},
}
setInterval(()=>{try{const now=Date.now();db.prepare('DELETE FROM auth_failures WHERE until<=? AND locked_until<=?').run(now,now)}catch{}},600000).unref()
// Security notices to the account owner. Sending is best effort: without a mail provider it is skipped silently.
const accountNotice=(user,subject,lines)=>{if(!user?.email||user.is_bot)return;void sendAccountEmail(user.email,subject,['Hello,',...lines,'If this was not you, reset your password from the sign-in page and review your devices in Account settings.']).catch(()=>{})}
// Password confirmation for signed-in actions. Wrong passwords are counted per account (ten in 15 minutes pause
// confirmation for 15 minutes), so a stolen session cannot be used to guess the password. Answers the request
// and returns false when the password is not confirmed.
const confirmPassword=async(req,res,password,message='Current password is incorrect.')=>{
  const key='reauth:'+req.user.id,wait=authFailures.locked(key)
  if(wait){res.status(429).set('Retry-After',String(wait)).json({error:'Too many incorrect passwords. Try again in 15 minutes.'});return false}
  if(typeof password==='string'&&password&&Buffer.byteLength(password,'utf8')<=72&&await passwords.compare(password,req.user.password_hash)){authFailures.clear(key);return true}
  authFailures.fail(key,10,15*60000)
  res.status(403).json({error:message});return false
}
// Sensitive account actions (2FA enrolment, deletion scheduling, data export) need more than a session
//: the password again, and a current second factor when two-factor authentication is on.
// Answers the request and returns false when the identity is not confirmed.
const confirmIdentity=async(req,res,message='Current password is incorrect.')=>{
  if(!await confirmPassword(req,res,req.body.password,message))return false
  if(!req.user.totp_enabled)return true
  const checked=req.body.code?checkSecondFactor(req.user,req.body.code):'missing'
  if(checked==='ok')return true
  if(checked==='locked')tooManyCodes(res,authFailures.locked('2fa:'+req.user.id))
  else res.status(403).json({error:checked==='missing'?'Enter a code from your authenticator app or a backup code.':'That authentication or backup code is invalid.',requiresTwoFactor:true})
  return false
}
// Compared against when a sign-in names no account, so unknown identifiers take as long as known ones.
const dummyPasswordHash=await passwords.hash(crypto.randomBytes(24).toString('base64url'),12)
// Proof that this browser completed a sign-in to the account before: a random value plus an HMAC keyed with the
// account's password hash (so it ends with a password change). It only selects which failed-sign-in counter applies.
const deviceCookie='mooted_device'
const deviceProof=(user,nonce)=>crypto.createHmac('sha256',String(user.password_hash)).update('known-device:'+user.id+':'+nonce).digest('base64url')
const knownDevice=(req,user)=>{const [nonce,proof]=String(req.cookies[deviceCookie]||'').split('.');if(!user?.password_hash||!/^[\w-]{22}$/.test(nonce||'')||!proof)return '';const expected=Buffer.from(deviceProof(user,nonce)),given=Buffer.from(proof);return given.length===expected.length&&crypto.timingSafeEqual(given,expected)?nonce:''}
const rememberDevice=(res,user)=>{const nonce=crypto.randomBytes(16).toString('base64url');res.cookie(deviceCookie,nonce+'.'+deviceProof(user,nonce),{httpOnly:true,sameSite:'strict',secure:production,path:'/api/login',maxAge:400*864e5})}
const tooManyCodes=(res,seconds)=>res.status(429).set('Retry-After',String(seconds)).json({error:'Too many incorrect codes. Try again in 15 minutes.'})
// Accepts a current authenticator code, or consumes one unused backup code. Five wrong codes in 15 minutes lock
// second-factor checks for the account for 15 minutes, whatever address the guesses come from.
// Returns 'ok', 'invalid' or 'locked'.
const checkSecondFactor=(user,code,{backup=true}={})=>{
  const key='2fa:'+user.id
  if(authFailures.locked(key))return 'locked'
  if(user.totp_enabled&&consumeTotp(user,code)){authFailures.clear(key);return 'ok'}
  if(user.totp_enabled&&backup&&backupCodes.consume(user.id,code)){authFailures.clear(key);officialAccount.backupCodeUsed(user.id,backupCodes.remaining(user.id));return 'ok'}
  if(authFailures.fail(key,5,15*60000))accountNotice(user,'Two-factor sign-in was locked on your Mooted account',['Someone entered five incorrect authentication codes for your Mooted account after entering your password, so two-factor codes are locked for 15 minutes.'])
  return 'invalid'
}
// Deleting a server or giving it away asks for a current code when two-factor is on. Wrong codes count towards the same lock as
// signing in, and a code works once. A missing code is a question, not a guess.
const currentCode=(req,res,extra={})=>{
  if(!req.user.totp_enabled)return true
  const checked=req.body?.totpCode?checkSecondFactor(req.user,String(req.body.totpCode),{backup:false}):'missing'
  if(checked==='ok')return true
  if(checked==='locked')tooManyCodes(res,authFailures.locked('2fa:'+req.user.id))
  else res.status(401).json({...extra,error:'Enter a valid 6-digit authentication code.'})
  return false
}
const makePublicId=()=>{let id;do{id=String(crypto.randomInt(100000000000,1000000000000))}while(db.prepare('SELECT 1 FROM users WHERE public_id=?').get(id));return id}
for(const row of db.prepare('SELECT id FROM users WHERE public_id IS NULL').all())db.prepare('UPDATE users SET public_id=? WHERE id=?').run(makePublicId(),row.id)
if(!db.prepare('PRAGMA table_info(sessions)').all().some(column=>column.name==='user_agent'))db.exec("ALTER TABLE sessions ADD COLUMN user_agent TEXT NOT NULL DEFAULT ''")
// Devices page: when each session was last used, and a coarse location from the proxy's geolocation headers (Cloudflare), when present.
for(const [name,definition] of [['last_active_at','TEXT'],['location',"TEXT NOT NULL DEFAULT ''"]])if(!db.prepare('PRAGMA table_info(sessions)').all().some(column=>column.name===name))db.exec(`ALTER TABLE sessions ADD COLUMN ${name} ${definition}`)
// Cloudflare's location headers can be forged by anyone reaching the origin directly, so only read them behind a trusted proxy.
const sessionLocation=req=>{if(!process.env.TRUST_PROXY)return '';const header=name=>{const value=String(req.headers[name]||'').trim();try{return decodeURIComponent(value)}catch{return value}};const country=header('cf-ipcountry').toUpperCase();return [header('cf-ipcity'),header('cf-region'),/^[A-Z]{2}$/.test(country)&&!['XX','T1'].includes(country)?country:''].filter(Boolean).join(', ').replace(/[\u0000-\u001f]/g,'').slice(0,120)}
const sessionTouches=new Map()
let seen=null // set below, once every table it starts from exists
// IP bans were taken out again; clear the scrambled addresses they had stored.
db.exec('DROP TABLE IF EXISTS account_addresses;DROP TABLE IF EXISTS banned_addresses');fs.rmSync(path.join(dataDir,'address-key'),{force:true})
const touchSession=(req,hash)=>{const now=Date.now();if(now-(sessionTouches.get(hash)||0)<60000)return;if(sessionTouches.size>20000)sessionTouches.clear();sessionTouches.set(hash,now);const location=sessionLocation(req);try{db.prepare("UPDATE sessions SET last_active_at=?,location=CASE WHEN ?<>'' THEN ? ELSE location END WHERE token_hash=?").run(new Date(now).toISOString(),location,location,hash);(seen||=trackLastSeen(db))(hash,now)}catch{}}
const {sessions:browserSessions,trusted:trustedBrowserSessions,remember:rememberBrowserSessions,activate:activateBrowserSession}=browserSessionVault({db,cookieName,production,sessionDays,tokenHash});
const setSession=(res,userId)=>{
  const token=crypto.randomBytes(32).toString('base64url')
  const expires=new Date(Date.now()+sessionDays*864e5)
  db.prepare('INSERT INTO sessions (user_id, token_hash, expires_at,user_agent,last_active_at,location) VALUES (?, ?, ?, ?, ?, ?)').run(userId,tokenHash(token),expires.toISOString(),String(res.req.headers['user-agent']||'').slice(0,500),new Date().toISOString(),sessionLocation(res.req))
  res.cookie(cookieName,token,{httpOnly:true,sameSite:'lax',secure:production,path:'/',maxAge:sessionDays*864e5});
  const owner=db.prepare('SELECT id,password_hash FROM users WHERE id=?').get(userId);if(owner)rememberDevice(res,owner)
  // Signing in always starts a new account-switcher vault key; saved accounts are carried over only from a vault
  // this browser has proved it belongs to.
  rememberBrowserSessions(res,[{token},...trustedBrowserSessions(res.req).filter(item=>item.user.id!==userId)],{rotate:true})
}
const currentUser=req=>{
  const token=req.cookies[cookieName]
  if(!token)return null
  const hash=tokenHash(token),user=db.prepare(`SELECT users.* FROM sessions JOIN users ON users.id=sessions.user_id WHERE sessions.token_hash=? AND sessions.expires_at > ?`).get(hash,new Date().toISOString())||null
  if(user)touchSession(req,hash)
  return user
}
const socketClients=new Map()
// Bots connect through the gateway rather than a websocket; one that polled in the last minute counts as connected.
const botRecentlySeen=userId=>{try{return Boolean(db.prepare('SELECT 1 FROM developer_bots WHERE user_id=? AND last_seen>? AND token_hash IS NOT NULL').get(userId,Date.now()-60000))}catch{return false}}
const isConnected=userId=>socketClients.has(userId)||botRecentlySeen(userId)
// Phone status badge: a user is "on mobile" while every open socket of theirs comes from a phone (any desktop session wins).
// Clients report it with ?mobile=1 on /ws or a client-info event. Never exposed for invisible or offline users.
const onMobile=(userId,status)=>{if(status==='invisible')return false;const group=socketClients.get(Number(userId));if(!group?.size)return false;for(const socket of group)if(!socket.mobile)return false;return true}
const voicePeers=new Map()
const dmCalls=createDmCalls(db)
let notifyDmCall=()=>{};
const voiceModeration=createVoiceModerationStore(db)
const voiceRooms=new Map()
// Voice activities (Mooted Chess / WordGuess): several per voice channel, server-authoritative.
const chessRatings=createChessRatings(db)
const chessGames=createChessGames(db)
const voiceActivities=createVoiceActivityStore({games:ACTIVITY_GAMES,onChange:activity=>{try{chessRatings.settle(activity.state);chessGames.record(activity.state)}catch(error){console.error('Chess game not saved:',error?.message)}chessOnline.sync(activity)},decorate:(activity,view)=>({...chessRatings.decorate(activity,view),...(activity.game==='chess'&&{seeking:chessOnline.seeking(activity)})})})
const chessOnline=createChessOnline({store:voiceActivities,person:id=>db.prepare('SELECT id,display_name AS displayName,avatar_url AS avatarUrl FROM users WHERE id=?').get(id),blocked:(a,b)=>Boolean(db.prepare('SELECT 1 FROM user_blocks WHERE (blocker_id=? AND blocked_id=?) OR (blocker_id=? AND blocked_id=?)').get(a,b,b,a)),changed:(channelId,activityId)=>broadcastActivity(channelId,String(channelId).startsWith('dm:')?null:db.prepare('SELECT community_id AS id FROM community_channels WHERE id=?').get(channelId)?.id,activityId)})
// Keep avatar/name of people already in a call in sync after they edit their profile.
const refreshVoiceProfile=userId=>{const touched=new Set();for(const peer of voicePeers.values()){if(peer.userId!==userId)continue;const fresh=voiceParticipant(userId,peer.peerId,peer.muted,peer.deafened);peer.participant={...peer.participant,...fresh,muted:peer.muted,deafened:peer.deafened,cameraOn:peer.participant?.cameraOn,sharingScreen:peer.participant?.sharingScreen};const message=JSON.stringify({type:'voice-participant-profile',peerId:peer.peerId,participant:peer.participant});for(const other of voiceRooms.get(peer.channelId)?.values()||[])if(other.socket.readyState===1)other.socket.send(message);touched.add(peer)}for(const peer of touched){if(peer.communityId)notifyVoiceRooms(peer.communityId,peer.channelId);else if(peer.dmId)notifyUsers(dmMemberIds(peer.dmId),{type:'dm-voice-updated',conversationId:peer.dmId})}};
const voiceParticipant=(userId,peerId,muted=false,deafened=false)=>{const user=db.prepare('SELECT id,public_id AS publicId,username,display_name AS displayName,avatar_url AS avatarUrl,status,settings_json AS settingsJson FROM users WHERE id=?').get(userId),settings={...defaultSettings,...JSON.parse(user.settingsJson||'{}')};return {id:user.id,publicId:user.publicId,username:user.username,displayName:user.displayName,avatarUrl:user.avatarUrl,status:user.status,accentColor:/^#[0-9a-f]{6}$/i.test(settings.accentColor)?settings.accentColor:defaultSettings.accentColor,peerId,muted:Boolean(muted),deafened:Boolean(deafened),online:true}}
const leaveVoicePeer=socket=>{const peer=socket.voicePeer;if(!peer)return;voicePeers.delete(peer.peerId);if(peer.communityId)botVoiceObserver({communityId:peer.communityId,userId:peer.userId,channelId:null,previousChannelId:peer.channelId});const room=voiceRooms.get(peer.channelId);room?.delete(peer.peerId);if(![...(room?.values()||[])].some(other=>other.userId===peer.userId))stages.drop(peer.channelId,peer.userId);if(room?.size===0){voiceRooms.delete(peer.channelId);stages.clear(peer.channelId);voiceActivities.clear(peer.channelId)}else if(voiceActivities.has(peer.channelId)&&!voiceRoomUserIds(peer.channelId).includes(peer.userId)){voiceActivities.dropUser(peer.channelId,peer.userId);broadcastActivity(peer.channelId,peer.communityId)}const message=JSON.stringify({type:'voice-peer-left',peerId:peer.peerId});for(const other of room?.values()||[])if(other.socket.readyState===1)other.socket.send(message);socket.voicePeer=null;if(peer.communityId)notifyVoiceRooms(peer.communityId,peer.channelId);else if(peer.dmId){if(!room?.size)dmCalls.end(peer.dmId);notifyDmCall(peer.dmId);notifyDm(peer.dmId);notifyUsers(dmMemberIds(peer.dmId),{type:'dm-voice-updated',conversationId:peer.dmId})}}
// Members without Speak join and stay server-muted. Audio is peer-to-peer, so this is enforced by clients.
// Stage channels: only speakers may talk; the audience stays server-muted until a moderator invites them to speak.
const stageChannelQuery=db.prepare('SELECT stage FROM community_channels WHERE id=?'),stages=createStageStore({isStage:id=>stageChannelQuery.get(id)?.stage})
const voiceFlags=(peer,flags=voiceModeration.get(peer.communityId,peer.userId))=>peer.communityId&&(!can(peer.communityId,peer.userId,'speak',peer.channelId)||(stages.isStage(peer.channelId)&&!stages.isSpeaker(peer.channelId,peer.userId)))?{...flags,serverMuted:true}:flags
// Server-side voice eviction. The peer leaves the room on the server; the disconnect notice only tidies up honest clients.
const evictVoicePeer=(peer,reason)=>{if(!peer||peer.socket.voicePeer!==peer)return false;if(peer.socket.readyState===1)peer.socket.send(JSON.stringify({type:'voice-force-state',action:'disconnect'}));leaveVoicePeer(peer.socket);securityEvent('voice-evicted',{userId:peer.userId,communityId:peer.communityId,dmId:peer.dmId,channelId:peer.channelId,reason});return true}
// Removes a member's peers (userId null: everyone; channelId: only that room) from a community's voice rooms.
const evictVoice=(communityId,userId=null,channelId=null,reason='removed')=>{let count=0;for(const peer of [...voicePeers.values()])if(peer.communityId===Number(communityId)&&(userId==null||peer.userId===Number(userId))&&(channelId==null||peer.channelId===Number(channelId))&&evictVoicePeer(peer,reason))count++;return count}
// Voice rights are re-checked lazily (at most every 2 s per peer, and on every heartbeat), so bans, kicks, leaving, timeouts,
// role and override changes and DM blocks end voice access without each of those routes having to know about voice.
const voicePeerAllowed=peer=>{if(['banned','suspended'].includes(moderationFor(peer.userId)?.status))return false;if(peer.dmId)return Boolean(dmMembership(peer.dmId,peer.userId)&&messageRequests.canSend(peer.dmId,peer.userId)&&!deletedDm(peer.dmId)&&!personalNotes.is(peer.dmId)&&!dmBlocked(db,peer.dmId,peer.userId));return can(peer.communityId,peer.userId,'connect',peer.channelId)}
// TURN credentials only go to accounts that may join voice somewhere: an accepted DM, or a voice channel with Connect.
const mayUseVoice=userId=>!['banned','suspended'].includes(moderationFor(userId)?.status)&&(Boolean(db.prepare("SELECT 1 FROM direct_conversation_members WHERE user_id=? AND request_state='accepted' LIMIT 1").get(userId))||db.prepare("SELECT ch.id,ch.community_id AS communityId FROM community_channels ch JOIN community_members m ON m.community_id=ch.community_id AND m.user_id=? WHERE ch.kind='voice'").all(userId).some(channel=>can(channel.communityId,userId,'connect',channel.id)))
// voice-rooms-updated is coalesced per community: at most one event per 250 ms however many joins, leaves and state changes.
const voiceRoomUpdates=new Map()
// It only goes to members who can see one of the changed channels.
const notifyVoiceRooms=(communityId,channelId)=>{if(!communityId)return;let pending=voiceRoomUpdates.get(communityId);if(!pending){pending=new Set();voiceRoomUpdates.set(communityId,pending);const timer=setTimeout(()=>{voiceRoomUpdates.delete(communityId);const users=new Set();for(const id of pending)for(const user of cachedChannelViewerIds(communityId,id))users.add(user);notifyUsers([...users],{type:'voice-rooms-updated',communityId})},250);timer.unref?.()}pending.add(channelId)}
// Members who may see a channel. When @everyone has View Channel and no override denies it, that is every member;
// otherwise channelViewerIds resolves all members in one pass and the result is cached for 3 s, since typing and message events are frequent.
const channelViewerCache=new Map()
const cachedChannelViewerIds=(communityId,channelId)=>{
  communityId=Number(communityId);channelId=Number(channelId)
  const members=db.prepare('SELECT user_id AS id FROM community_members WHERE community_id=?').all(communityId).map(row=>row.id)
  const everyone=JSON.parse(db.prepare("SELECT permissions_json AS permissions FROM community_roles WHERE community_id=? AND name='@everyone'").get(communityId)?.permissions||'{}')||{}
  const denies=[...db.prepare('SELECT deny_json AS deny FROM community_channel_overrides WHERE channel_id=?').all(channelId),...db.prepare('SELECT deny_json AS deny FROM community_channel_member_overrides WHERE channel_id=?').all(channelId)].some(row=>JSON.parse(row.deny||'{}')?.viewChannel)
  if((everyone.viewChannel===true||everyone.administrator===true)&&!denies)return members
  const key=communityId+':'+channelId,cached=channelViewerCache.get(key)
  if(cached&&cached.until>Date.now())return cached.ids
  if(channelViewerCache.size>1000)channelViewerCache.clear()
  const ids=channelViewerIds(communityId,channelId);channelViewerCache.set(key,{ids,until:Date.now()+3000});return ids
}
// Only well-formed SDP descriptions and ICE candidates of bounded size are relayed between peers.
const voiceText=(value,max)=>value===undefined||value===null||typeof value==='string'&&value.length<=max
const voiceSignalPayload=({description,candidate})=>{
  if(description&&!candidate&&typeof description==='object'&&['offer','answer','pranswer','rollback'].includes(description.type)&&voiceText(description.sdp,40000))return {description:{type:description.type,sdp:description.sdp}}
  if(candidate&&!description&&typeof candidate==='object'&&typeof candidate.candidate==='string'&&candidate.candidate.length<=2048&&voiceText(candidate.sdpMid,64)&&voiceText(candidate.usernameFragment,256)&&(candidate.sdpMLineIndex===undefined||candidate.sdpMLineIndex===null||Number.isInteger(candidate.sdpMLineIndex)&&candidate.sdpMLineIndex>=0&&candidate.sdpMLineIndex<1024))return {candidate:{candidate:candidate.candidate,sdpMid:candidate.sdpMid,sdpMLineIndex:candidate.sdpMLineIndex,usernameFragment:candidate.usernameFragment}}
  return null
}
const checkVoicePeer=(peer,force=false)=>{if(!peer)return false;const now=Date.now();if(!force&&peer.checkedAt&&now-peer.checkedAt<2000)return true;if(voicePeerAllowed(peer)){peer.checkedAt=now;return true}evictVoicePeer(peer,'access-revoked');return false}
const friendIds=userId=>db.prepare('SELECT CASE WHEN user_one_id=? THEN user_two_id ELSE user_one_id END AS id FROM friendships WHERE user_one_id=? OR user_two_id=?').all(userId,userId,userId).map(row=>row.id)

const communityPeerIds=userId=>db.prepare('SELECT DISTINCT peer.user_id AS id FROM community_members mine JOIN community_members peer ON peer.community_id=mine.community_id WHERE mine.user_id=? AND peer.user_id<>?').all(userId,userId).map(row=>row.id)
let botPresenceObserver=()=>{};
// Voice joins and leaves are reported to bots as VOICE_STATE_UPDATE gateway events.
let botVoiceObserver=()=>{};
// Online changes carry the status, so apps can show them without asking for the whole member list. Invisible people always look offline.
const presenceDetails=payload=>{const status=db.prepare('SELECT status FROM users WHERE id=?').get(payload.userId)?.status;return payload.online&&status!=='invisible'?{...payload,status}:{...payload,online:false,mobile:false}};
const notifyUsers=(userIds,payload)=>{if(payload.type==='presence-updated'){botPresenceObserver(payload.userId);payload=presenceDetails(payload)}if(payload.type==='profile-updated'&&payload.userId)refreshVoiceProfile(Number(payload.userId));const message=JSON.stringify(payload);for(const id of new Set(userIds)){for(const socket of socketClients.get(id)||[]){if(socket.readyState===1)socket.send(message)}}}
const notifyFriendChange=(...userIds)=>notifyUsers(userIds,{type:'friends-updated'})
const dmMemberIds=conversationId=>db.prepare('SELECT user_id AS id FROM direct_conversation_members WHERE conversation_id=?').all(conversationId).map(row=>row.id)
// deletedIds lets open search results drop messages deleted in another window or by someone else.
const notifyDm=(conversationId,deletedIds)=>notifyUsers(dmMemberIds(conversationId),{type:'dms-updated',conversationId,deletedIds})
const dmMembership=(conversationId,userId)=>db.prepare("SELECT * FROM direct_conversation_members WHERE conversation_id=? AND user_id=? AND request_state='accepted'").get(conversationId,userId)
// profileVisibility decides who sees someone's full profile: friends and everyone they share a community with, only friends and
// communities of up to 200 members, or friends alone. Everyone else gets it without the details below. profileFor() applies that
// for one viewer; fullDmUser() is only for the person, their friends and staff.
const smallCommunitySize=200
const profileVisibility=row=>{try{const value=JSON.parse(row.settings_json||row.settingsJson||'{}').profileVisibility;return settingRules.profileVisibility(value)?value:'communities'}catch{return 'friends'}}
const withoutLimitedDetails=profile=>({...profile,profileLimited:true,localTimeOffset:null,settings:{...profile.settings,aboutMe:''}})
const areFriends=(one,two)=>Boolean(db.prepare('SELECT 1 FROM friendships WHERE user_one_id=? AND user_two_id=?').get(Math.min(one,two),Math.max(one,two)))
const smallCommunityPeerIds=userId=>db.prepare('SELECT DISTINCT peer.user_id AS id FROM community_members mine JOIN community_members peer ON peer.community_id=mine.community_id WHERE mine.user_id=? AND peer.user_id<>? AND (SELECT COUNT(*) FROM community_members size WHERE size.community_id=mine.community_id)<=?').all(userId,userId,smallCommunitySize).map(row=>row.id)
const shareCommunity=(one,two,maxSize)=>Boolean(db.prepare('SELECT 1 FROM community_members a JOIN community_members b ON b.community_id=a.community_id WHERE a.user_id=? AND b.user_id=? AND (? IS NULL OR (SELECT COUNT(*) FROM community_members size WHERE size.community_id=a.community_id)<=?) LIMIT 1').get(one,two,maxSize,maxSize))
const maySeeDetails=(row,viewerId)=>{
  if(row.is_bot||row.id===viewerId||areFriends(row.id,viewerId))return true
  const visibility=profileVisibility(row)
  return visibility!=='friends'&&shareCommunity(row.id,viewerId,visibility==='small-communities'?smallCommunitySize:null)
}
// Strangers (not friends, no server in common) always get the limited profile, whatever its owner chose.
const profileFor=(row,viewerId)=>maySeeDetails(row,viewerId)?fullDmUser(row):{...withoutLimitedDetails(fullDmUser(row)),stranger:!shareCommunity(row.id,viewerId,null)}
const notifyProfileUpdated=row=>{
  const visibility=row.is_bot?'communities':profileVisibility(row),peers=communityPeerIds(row.id),full=fullDmUser(row)
  const allowed=new Set([row.id,...friendIds(row.id),...(visibility==='communities'?peers:visibility==='small-communities'?smallCommunityPeerIds(row.id):[])])
  notifyUsers([...allowed],{type:'profile-updated',userId:row.id,user:full})
  const others=peers.filter(id=>!allowed.has(id));if(others.length)notifyUsers(others,{type:'profile-updated',userId:row.id,user:withoutLimitedDetails(full)})
}
// Becoming or no longer being friends can change how much of a profile each side sees, so open views are refreshed.
const notifyFriendProfiles=(one,two)=>{for(const [id,viewerId] of [[one,two],[two,one]]){const row=db.prepare('SELECT * FROM users WHERE id=? AND deleted_at IS NULL').get(id);if(row)notifyUsers([viewerId],{type:'profile-updated',userId:id,user:profileFor(row,viewerId)})}}
// botVerified is 2 for the official Mooted account, which shows an Official tag instead of a bot one.
const fullDmUser=row=>{const settings={...defaultSettings,...JSON.parse(row.settings_json||'{}')};return {id:row.id,bot:Boolean(row.is_bot),botVerified:row.is_bot&&row.bot_verified===OFFICIAL_LEVEL?OFFICIAL_LEVEL:Boolean(row.is_bot&&row.bot_verified),publicId:row.public_id,serverTag:serverTagFor(row.id),username:row.username,displayName:row.display_name,avatarUrl:row.avatar_url||'',badges:userBadges(row),plusSince:plusSinceForUser(row.id),decorations:decorationsFor(row),bannerUrl:profileBannerFor(row),localTimeOffset:profileLocalTimeFor(row),status:row.status==='invisible'?'offline':row.status||'online',customStatus:row.custom_status||'',pronouns:row.pronouns||'',profileLimited:false,createdAt:row.created_at,online:isConnected(row.id)&&row.status!=='invisible',mobile:onMobile(row.id,row.status),accentColor:safeAccent(settings.accentColor)||defaultSettings.accentColor,settings:{badgePreferences:normaliseBadgePreferences(settings.badgePreferences),profileTabs:normaliseProfileTabs(settings.profileTabs),profileTheme:PROFILE_THEMES_ENABLED?normaliseProfileTheme(settings.profileTheme):defaultProfileTheme,aboutMe:String(settings.aboutMe||''),accentColor:safeAccent(settings.accentColor)||defaultSettings.accentColor}}}
if(!db.prepare('PRAGMA table_info(user_moderation)').all().some(c=>c.name==='restriction_expiries_json'))db.exec("ALTER TABLE user_moderation ADD COLUMN restriction_expiries_json TEXT NOT NULL DEFAULT '{}'");
const moderationFor=userId=>effectiveModeration(db.prepare('SELECT * FROM user_moderation WHERE user_id=?').get(userId))
setInterval(()=>expireRestrictions(db,notifyUsers),15000).unref();
const deletedAvatar='/default-avatars/orange.webp'; // the orange Mooted logo
const unavailableProfile=db.prepare(`SELECT 1 FROM users u LEFT JOIN user_moderation m ON m.user_id=u.id
  WHERE u.id=? AND (u.deleted_at IS NOT NULL OR (m.status='banned'
    AND (m.expires_at IS NULL OR datetime(m.expires_at)>CURRENT_TIMESTAMP)
    AND datetime(COALESCE(m.banned_at,m.updated_at))<=datetime('now','-14 days')))`);
const isDeletedProfile=id=>Boolean(unavailableProfile.get(id));
const webhookAccount={get:id=>db.prepare("SELECT id,display_name AS name,avatar_url AS avatarUrl,settings_json AS settingsJson FROM users WHERE id=? AND is_bot=1 AND email LIKE 'webhook-%@webhooks.mooted.invalid'").get(id)};
// A webhook can use another name and picture for one message. Outside pictures go through the image proxy.
const webhookLookRow=(messageId,userId)=>db.prepare("SELECT webhook_name AS name,webhook_avatar_url AS picture FROM community_messages WHERE id=? AND user_id=? AND (webhook_name<>'' OR webhook_avatar_url<>'')").get(Number(messageId)||0,Number(userId)||0);
const webhookLook=(messageId,userId)=>{
  const row=webhookLookRow(messageId,userId);if(!row)return null
  return {...(row.name?{displayName:row.name,username:row.name}:{}),...(row.picture?{avatarUrl:row.picture.startsWith(siteOrigin+'/')?row.picture.slice(siteOrigin.length):'/api/image-proxy?url='+encodeURIComponent(row.picture)}:{})}
};
const isWebhookAccount=id=>Boolean(webhookAccount.get(Number(id)||0));
const officialAccount=installOfficialAccount({db,passwordHash:dummyPasswordHash,makePublicId,notifyDm,origin:siteOrigin});
const dmHasDeletedPeer=db.prepare(`SELECT m.user_id FROM direct_conversation_members m
  JOIN direct_conversations c ON c.id=m.conversation_id WHERE c.id=? AND c.is_group=0`);
const deletedDm=id=>dmHasDeletedPeer.all(id).some(member=>isDeletedProfile(member.user_id)||isWebhookAccount(member.user_id)||officialAccount.is(member.user_id));

const accountMediaDirectories={'uploads':uploadDir,'note-uploads':noteUploadDir,'community-uploads':communityUploadDir};
db.exec(`CREATE TABLE IF NOT EXISTS deleted_account_signins (
  id INTEGER PRIMARY KEY AUTOINCREMENT, email_digest TEXT NOT NULL,
  username_digest TEXT NOT NULL, password_hash TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS deleted_signins_email ON deleted_account_signins(email_digest);
CREATE INDEX IF NOT EXISTS deleted_signins_username ON deleted_account_signins(username_digest);`);
// These rows hold a password hash and identifier digests of an account that no longer exists, only to answer
// "Account deleted" once. They now expire after 30 days; rows from before get 30 days from the first
// start with this change.
if(!db.prepare('PRAGMA table_info(deleted_account_signins)').all().some(column=>column.name==='expires'))db.exec('ALTER TABLE deleted_account_signins ADD COLUMN expires INTEGER NOT NULL DEFAULT 0')
const deletedSigninDays=30
db.prepare('UPDATE deleted_account_signins SET expires=? WHERE expires=0').run(Date.now()+deletedSigninDays*864e5)
const pruneDeletedSignins=()=>{try{db.prepare('DELETE FROM deleted_account_signins WHERE expires<=?').run(Date.now())}catch(error){console.error('Could not prune deleted sign-in notices:',error.message)}}
pruneDeletedSignins();setInterval(pruneDeletedSignins,3600000).unref()
const deletedSigninDigest=identifier=>tokenHash('deleted-account-signin:'+identifier.toLowerCase());
async function takeDeletedSigninNotice(identifier,password){
  if(!identifier||!password||Buffer.byteLength(password,'utf8')>72)return false;
  const digest=deletedSigninDigest(identifier);
  const entries=db.prepare('SELECT id,password_hash FROM deleted_account_signins WHERE (email_digest=? OR username_digest=?) AND expires>? ORDER BY id DESC').all(digest,digest,Date.now());
  for(const entry of entries){
    if(await passwords.compare(password,entry.password_hash)){
      return Boolean(db.prepare('DELETE FROM deleted_account_signins WHERE id=?').run(entry.id).changes);
    }
  }
  return false;
}
function retireAccount(user,{staffDeletion=false}={}){
  eraseAccountData(db,user,accountMediaDirectories,uniquePublicId,()=>{
    if(staffDeletion){
      if(user.password_hash&&!user.is_bot)db.prepare('INSERT INTO deleted_account_signins(email_digest,username_digest,password_hash,expires) VALUES(?,?,?,?)')
        .run(deletedSigninDigest(user.email),deletedSigninDigest(user.username),user.password_hash,Date.now()+deletedSigninDays*864e5);
    }else{
      db.prepare('INSERT INTO account_deletion_receipts(email,expires) VALUES(?,?)').run(user.email,Date.now()+7*86400000);
    }
  },{purgeContent:staffDeletion});
  for(const socket of socketClients.get(user.id)||[])socket.close(1008,'Account deleted');
  if(staffDeletion)notifyUsers([...socketClients.keys()],{type:'communities-updated'});
  notifyUsers([...socketClients.keys()],{type:'state-updated'});
}

// Mask public identity payloads without changing stored message history or staff records.
app.use('/api',(req,res,next)=>{
  if(req.path.startsWith('/staff/')||req.path==='/me'||req.path.startsWith('/me/'))return next();
  const json=res.json.bind(res);
  res.json=payload=>{
    const checked=new Map(),webhooks=new Map();
    const deleted=id=>{
      if(!Number.isSafeInteger(id)||id<=0)return false;
      if(!checked.has(id))checked.set(id,isDeletedProfile(id));
      return checked.get(id);
    };
    const mask=value=>{
      if(!value||typeof value!=='object')return;
      if(Array.isArray(value)){value.forEach(mask);return}
      if(typeof value.displayName==='string'){
        const id=Number(value.userId??value.id);
        if(Number.isSafeInteger(id)&&id>0){
          if(!webhooks.has(id))webhooks.set(id,webhookAccount.get(id)||null);
          const hook=webhooks.get(id);
          if(hook){const avatarUrl=hook.avatarUrl||defaultAvatarUrl(id),accent=safeAccent(JSON.parse(hook.settingsJson||'{}').accentColor)||defaultAvatarAccents[avatarUrl]||'#625bea';
            Object.assign(value,{webhook:true,bot:true,botVerified:false,displayName:hook.name,username:hook.name,avatarUrl,accentColor:accent,badges:[],bannerUrl:'',pronouns:'',customStatus:'',...('content' in value?{}:{createdAt:undefined,joinedAt:undefined}),serverTag:null,settings:{accentColor:accent,profileTheme:{enabled:false},aboutMe:''}});
            if('content' in value)Object.assign(value,webhookLook(value.id,id));
          }
        }
      }
      if(typeof value.displayName==='string'&&deleted(value.userId??value.id)){
        Object.assign(value,{displayName:'Deleted User',avatarUrl:deletedAvatar,deleted:true});
        for(const [key,replacement] of Object.entries({username:'Deleted User#0000',status:'offline',online:false,settings:{},settingsJson:'{}',badges:[],badgesJson:'[]',bannerUrl:'',customStatus:'',pronouns:'',roleIds:[],bot:false,botVerified:false})){
          if(key in value)value[key]=replacement;
        }
      }
      if(value.replyToId&&value.replyUserId&&typeof value.replyDisplayName==='string'){const look=webhookLook(value.replyToId,value.replyUserId);if(look?.displayName)value.replyDisplayName=value.replyUsername=look.displayName;if(look?.avatarUrl)value.replyAvatarUrl=look.avatarUrl}
      if(deleted(value.replyUserId)){
        value.replyDisplayName='Deleted User';value.replyUsername='Deleted User#0000';value.replyAvatarUrl=deletedAvatar;
      }
      Object.values(value).forEach(mask);
      // Bot API messages keep their author in an object of its own.
      if('content' in value&&value.author?.webhook){const look=webhookLookRow(value.id,value.author.id);if(look?.name)value.author.displayName=value.author.username=look.name;if(look?.picture)value.author.avatarUrl=look.picture}
    };
    mask(payload);
    return json(payload);
  };
  next();
});
const requireUser=(req,res,next)=>{const user=currentUser(req);if(!user)return res.status(401).json({error:'Not authenticated.'});const moderation=moderationFor(user.id);if(['suspended','banned'].includes(moderation?.status))return res.status(403).json({error:moderation.status==='banned'?'This account has been banned.':'This account is temporarily suspended.'});req.user=user;req.moderation=moderation;next()}
// Whether a request carries a bot or sign-in key that works. Only asked while its address is paused.
const knownApiKey=req=>{const [,kind,value]=/^(Bot|Bearer) (m(?:bot|access)_[\w-]{20,100})$/.exec(String(req.headers.authorization||''))||[];if(!value)return false;const hash=crypto.createHash('sha256').update(value).digest('hex');return kind==='Bot'?Boolean(db.prepare('SELECT 1 FROM developer_bots WHERE token_hash=?').get(hash)):Boolean(db.prepare('SELECT 1 FROM oauth_tokens WHERE access_hash=? AND revoked=0 AND expires>?').get(hash,Date.now()))}
installApiSessionProtection(app,{currentUser,hasStaffAccess,refusals:createRefusalGuard({knownKey:knownApiKey,isStaff:hasStaffAccess})});
if(!db.prepare('PRAGMA table_info(reports)').all().some(c=>c.name==='direct_message_id'))db.exec('ALTER TABLE reports ADD COLUMN direct_message_id INTEGER REFERENCES direct_messages(id) ON DELETE SET NULL');
for(const [name,type] of [['report_kind',"TEXT NOT NULL DEFAULT ''"],['message_snapshot',"TEXT NOT NULL DEFAULT ''"]])if(!db.prepare('PRAGMA table_info(reports)').all().some(c=>c.name===name))db.exec('ALTER TABLE reports ADD COLUMN '+name+' '+type);
installStaffAudit({app,db,currentUser});
app.use('/api',(req,res,next)=>{const user=currentUser(req);if(!user||!['banned','suspended'].includes(moderationFor(user.id)?.status))return next();const allowed=(req.method==='GET'&&['/me','/account/standing','/account-switch'].includes(req.path))||(req.method==='POST'&&['/login','/logout','/account-switch/switch','/account-switch/remove'].includes(req.path))/* Appeals: their own support requests, and the bug board anyone can read. */||/^\/support\//i.test(req.path)||(req.method==='GET'&&/^\/bugs(?:\/|$)/i.test(req.path));if(allowed)return next();return res.status(403).json({error:'This account can only access its account status.'})});

// Before every other direct message route, so a private chat can turn down what it does not support.
const privateChats=installPrivateChats({app,db,requireUser,sessionHash:req=>tokenHash(req.cookies[cookieName]||''),notifyUsers,notifyDm,dmMembership,deletedDm,fileDir:communityUploadDir,hasMootedPlus,officialAccount,siteOrigin,onNotice:id=>emitMessageSound('dm',id),deleteMessage:message=>deleteDirectMessage(message)});

// Profiles of other people, server tags and mentions.
const {knownUser,githubProfile}=registerPeople({
 db,app,siteOrigin,voiceRelay,cookieName,tokenHash,serverTagFor,mayUseVoice,friendIds,communityPeerIds,notifyUsers,maySeeDetails,profileFor,
 isDeletedProfile,requireUser,
 later:{get communityMembership(){return communityMembership},get inDiscovery(){return inDiscovery},get invitesPaused(){return invitesPaused},get communityLiveCounts(){return communityLiveCounts},get can(){return can},get twitch(){return twitch},get denyPermission(){return denyPermission},get blockedCommunityName(){return blockedCommunityName},get notifyCommunity(){return notifyCommunity}}
});

// GIF search, favourite GIFs, link previews and the image proxy.
const {gifEmbedFromText,safeKlipyUrl}=registerGifs({
 db,app,notifyUsers,requireUser
});
const denyRestricted=(req,res,feature)=>req.moderation?.restrictions?.[feature]?res.status(403).json({error:`This account is currently restricted from ${feature==='messaging'?'sending messages':'creating communities'}.`}):null
const messageRateLimits=new Map()
const enforceMessageRateLimit=(req,res)=>{const now=Date.now(),current=messageRateLimits.get(req.user.id)||{sent:[],lockedUntil:0};if(current.lockedUntil>now){const retryAfter=Math.ceil((current.lockedUntil-now)/1000);res.set('X-Mooted-Message-Rate-Limit',String(retryAfter));res.status(429).json({code:'MESSAGE_RATE_LIMIT',error:`You are sending messages too quickly. Try again in ${retryAfter} seconds.`,retryAfter});return true}current.sent=current.sent.filter(time=>now-time<20000);if(current.sent.length>=15){current.sent=[];current.lockedUntil=now+20000;messageRateLimits.set(req.user.id,current);res.set('X-Mooted-Message-Rate-Limit','20');res.status(429).json({code:'MESSAGE_RATE_LIMIT',error:'You are sending messages too quickly. Try again in 20 seconds.',retryAfter:20});return true}current.sent.push(now);messageRateLimits.set(req.user.id,current);return false}
// One definition of an @everyone/@here mention, shared by the permission check and the mention-count SQL. The SQL used to
// count any "@everyone" substring, so "hi.@everyone" raised every member's mention badge without the permission.
const everyoneMentionPattern=/(^|\s)@(everyone|here)\b/i
db.function('mentions_everyone',{deterministic:true},text=>everyoneMentionPattern.test(String(text??''))?1:0)
// Copies of text that someone else wrote (forwards, announcement deliveries) stay readable but can never ping @everyone.
// The zero-width space goes after the @: placed after the word, both the pattern above and the old LIKE still matched.
const neutraliseEveryone=text=>String(text??'').replace(/@(everyone|here)\b/gi,'@​$1')
const communityMembership=(communityId,userId)=>db.prepare('SELECT m.*,c.owner_id FROM community_members m JOIN communities c ON c.id=m.community_id WHERE m.community_id=? AND m.user_id=?').get(Number(communityId),userId)
const communityPermissions=(communityId,userId,channelId=null)=>{
  const membership=communityMembership(communityId,userId)
  if(!membership)return null
  if(membership.owner_id===userId)return new Proxy({administrator:true},{get:(target,key)=>key in target?target[key]:true})
  const permissions=Object.create(null)
  const roles=db.prepare("SELECT r.id,r.name,r.permissions_json FROM community_roles r WHERE r.community_id=? AND (r.name='@everyone' OR r.id IN (SELECT role_id FROM community_member_roles WHERE community_id=r.community_id AND user_id=?)) ORDER BY CASE WHEN r.name='@everyone' THEN 0 ELSE 1 END,r.id").all(Number(communityId),userId)
  for(const role of roles)grantPermissions(permissions,role.permissions_json)
  if(permissions.administrator)return new Proxy(permissions,{get:(target,key)=>key in target?target[key]:true})
  if(channelId){
    const apply=override=>{for(const [key,value] of Object.entries(JSON.parse(override?.denyJson||'{}')))if(value)permissions[key]=false;for(const [key,value] of Object.entries(JSON.parse(override?.allowJson||'{}')))if(value)permissions[key]=true};
    const overrides=roles.map(role=>({...db.prepare('SELECT allow_json AS allowJson,deny_json AS denyJson FROM community_channel_overrides WHERE channel_id=? AND role_id=?').get(Number(channelId),role.id),everyone:role.name==='@everyone'}));
    for(const override of overrides.filter(o=>o.everyone))apply(override);
    // Role overrides are combined: apply every deny before every allow.
    const assigned=overrides.filter(o=>!o.everyone);
    for(const override of assigned)apply({...override,allowJson:'{}'});
    for(const override of assigned)apply({...override,denyJson:'{}'});
    // The member's own override is applied last and wins over every role override.
    apply(db.prepare('SELECT allow_json AS allowJson,deny_json AS denyJson FROM community_channel_member_overrides WHERE channel_id=? AND user_id=?').get(Number(channelId),userId));
  }
  if(channelId&&!permissions.viewChannel)for(const key of Object.keys(permissions))permissions[key]=false
  if(membership.timeout_until&&new Date(membership.timeout_until)>new Date())for(const key of ['sendMessages','createForumPosts','sendForumMessages','addReactions','connect','speak','stream','createInvites'])permissions[key]=false

  return permissions
}
// Role permissions are JSON that members with Manage Roles can write. Only a literal true grants anything, and resolved
// permission maps have no prototype, so a stored key such as __proto__ or constructor can never read as a permission.
const grantPermissions=(permissions,json)=>{for(const [key,value] of Object.entries(JSON.parse(json||'{}')||{}))if(value===true&&!(key in Object.prototype))permissions[key]=true;return permissions}
// Category headings use the same resolution with the category's own role and member overrides.
const categoryPermissions=(communityId,userId,categoryId)=>{
  const membership=communityMembership(communityId,userId)
  if(!membership)return null
  if(membership.owner_id===userId)return new Proxy({administrator:true},{get:(target,key)=>key in target?target[key]:true})
  const permissions=Object.create(null)
  const roles=db.prepare("SELECT r.id,r.name,r.permissions_json FROM community_roles r WHERE r.community_id=? AND (r.name='@everyone' OR r.id IN (SELECT role_id FROM community_member_roles WHERE community_id=r.community_id AND user_id=?))").all(Number(communityId),userId)
  for(const role of roles)grantPermissions(permissions,role.permissions_json)
  if(permissions.administrator)return new Proxy(permissions,{get:(target,key)=>key in target?target[key]:true})
  const apply=override=>{for(const [key,value] of Object.entries(JSON.parse(override?.denyJson||'{}')))if(value)permissions[key]=false;for(const [key,value] of Object.entries(JSON.parse(override?.allowJson||'{}')))if(value)permissions[key]=true}
  const overrides=roles.map(role=>({...db.prepare('SELECT allow_json AS allowJson,deny_json AS denyJson FROM community_category_overrides WHERE category_id=? AND role_id=?').get(Number(categoryId),role.id),everyone:role.name==='@everyone'}))
  for(const override of overrides.filter(o=>o.everyone))apply(override)
  const assigned=overrides.filter(o=>!o.everyone)
  for(const override of assigned)apply({...override,allowJson:'{}'})
  for(const override of assigned)apply({...override,denyJson:'{}'})
  apply(db.prepare('SELECT allow_json AS allowJson,deny_json AS denyJson FROM community_category_member_overrides WHERE category_id=? AND user_id=?').get(Number(categoryId),userId))
  return permissions
}
const communityRolePreviewPermissions=(communityId,roleId,channelId=null)=>{
  const roles=db.prepare("SELECT id,name,permissions_json AS permissionsJson FROM community_roles WHERE community_id=? AND (name='@everyone' OR id=?) ORDER BY CASE WHEN name='@everyone' THEN 0 ELSE 1 END").all(Number(communityId),Number(roleId))
  if(!roles.some(role=>role.id===Number(roleId)))return null
  const permissions=Object.create(null)
  for(const role of roles)grantPermissions(permissions,role.permissionsJson)
  if(permissions.administrator)return new Proxy(permissions,{get:(target,key)=>key in target?target[key]:true})
  if(channelId){
    for(const role of roles){
      const override=db.prepare('SELECT allow_json AS allowJson,deny_json AS denyJson FROM community_channel_overrides WHERE channel_id=? AND role_id=?').get(Number(channelId),role.id)
      if(!override)continue
      const deny=JSON.parse(override.denyJson||'{}'),allow=JSON.parse(override.allowJson||'{}')
      for(const key of Object.keys(deny))if(deny[key])permissions[key]=false
      for(const key of Object.keys(allow))if(allow[key])permissions[key]=true
    }
  }
  return permissions
}
const can=(communityId,userId,permission,channelId=null)=>Boolean(communityPermissions(communityId,userId,channelId)?.[permission])
// All management entry points must enforce hierarchy, not only the Mod View UI.
const memberRank=(communityId,userId)=>db.prepare("SELECT COALESCE(MAX(r.position),0) AS rank FROM community_roles r JOIN community_member_roles m ON m.role_id=r.id AND m.community_id=r.community_id WHERE m.community_id=? AND m.user_id=? AND r.name!='@everyone'").get(communityId,userId).rank
const mayManageMember=(community,userId,targetId)=>targetId!==community.owner_id&&targetId!==userId&&Boolean(communityMembership(community.id,targetId))&&(userId===community.owner_id||memberRank(community.id,userId)>memberRank(community.id,targetId))
const mayManageRole=(communityId,userId,role)=>{const community=db.prepare('SELECT owner_id FROM communities WHERE id=?').get(communityId);return community?.owner_id===userId||role.name==='@everyone'||role.position<memberRank(communityId,userId)}
// Kick, ban and leave all remove a member here. Roles, personal channel/category overrides and the community profile go with the
// membership; otherwise rejoining (or an unban) silently gave back everything the member held before.
// The membership row goes first so the bots' MEMBER_REMOVE event still carries the roles the member had.
const removeCommunityMember=(communityId,userId)=>db.transaction(()=>{
  db.prepare('DELETE FROM community_members WHERE community_id=? AND user_id=?').run(communityId,userId)
  db.prepare('DELETE FROM community_member_roles WHERE community_id=? AND user_id=?').run(communityId,userId)
  db.prepare('DELETE FROM community_channel_member_overrides WHERE user_id=? AND channel_id IN (SELECT id FROM community_channels WHERE community_id=?)').run(userId,communityId)
  db.prepare('DELETE FROM community_category_member_overrides WHERE user_id=? AND category_id IN (SELECT id FROM community_categories WHERE community_id=?)').run(userId,communityId)
  db.prepare('DELETE FROM community_user_preferences WHERE community_id=? AND user_id=?').run(communityId,userId)
})()
// Messages the server writes itself (welcome messages, AutoMod alerts) quote text chosen by a member: a display name of "@everyone" or a
// blocked message full of mentions. They are stored with an empty allowed-mentions list, which every mention counter and notification
// already honours for bot messages, so they can never ping anyone.
const noMentions=JSON.stringify({users:[],roles:[],everyone:false})
// "Require 2FA for moderation" was saved and shown in the settings but never checked. When the owner has turned it on,
// kicking, banning, unbanning and timing out are refused unless the moderator's own account has two-factor authentication.
// Answers the request and returns true when it is refused, so routes call it after their own permission checks.
const denyModeration2fa=(req,res,communityId)=>{
  if(req.user.totp_enabled)return false
  let required=false;try{required=Boolean(JSON.parse(db.prepare('SELECT settings_json FROM communities WHERE id=?').get(Number(communityId))?.settings_json||'{}').requireModerator2fa)}catch{}
  if(required)res.status(403).json({code:'MODERATION_2FA_REQUIRED',error:'This server requires two-factor authentication for moderation. Turn it on in your account settings first.'})
  return required
}
// New members get the community's auto roles and, unless turned off, a random welcome message in the system channel.
function welcomeNewMember(communityId,userId){
  const community=db.prepare('SELECT settings_json FROM communities WHERE id=?').get(communityId);if(!community)return
  const settings=JSON.parse(community.settings_json||'{}')
  const assign=db.prepare('INSERT OR IGNORE INTO community_member_roles(community_id,user_id,role_id) VALUES(?,?,?)')
  for(const roleId of Array.isArray(settings.autoRoleIds)?settings.autoRoleIds:[]){const role=db.prepare("SELECT id FROM community_roles WHERE id=? AND community_id=? AND name<>'@everyone'").get(Number(roleId),communityId);if(role)assign.run(communityId,userId,role.id)}
  if(!welcomeEnabled(settings))return
  const channel=(settings.systemChannelId&&db.prepare("SELECT id FROM community_channels WHERE id=? AND community_id=? AND kind='text'").get(Number(settings.systemChannelId),communityId))||db.prepare("SELECT id FROM community_channels WHERE community_id=? AND kind='text' AND announcement=0 ORDER BY position,id LIMIT 1").get(communityId)
  if(!channel)return
  const user=db.prepare('SELECT display_name,username FROM users WHERE id=?').get(userId),template=randomWelcomeIndex()
  db.prepare('INSERT INTO community_messages(channel_id,user_id,content,system_json,allowed_mentions_json) VALUES(?,?,?,?,?)').run(channel.id,userId,welcomeText(template,user?.display_name||user?.username),JSON.stringify({type:'join',template}),noMentions)
  notifyCommunity(communityId,{type:'community-messages-updated',communityId,channelId:channel.id})
}
// New channels inside a category start with the category's overrides, so they are synced with it.
const syncChannelWithCategory=(channelId,categoryId)=>{
  const category=db.prepare('SELECT ch.community_id FROM community_channels ch JOIN community_categories cat ON cat.id=? AND cat.community_id=ch.community_id WHERE ch.id=?').get(Number(categoryId),Number(channelId));if(!category)return
  for(const row of db.prepare('SELECT role_id,allow_json,deny_json FROM community_category_overrides WHERE category_id=?').all(Number(categoryId)))db.prepare('INSERT OR REPLACE INTO community_channel_overrides(channel_id,role_id,allow_json,deny_json) VALUES(?,?,?,?)').run(Number(channelId),row.role_id,row.allow_json,row.deny_json)
  for(const row of db.prepare('SELECT user_id,allow_json,deny_json FROM community_category_member_overrides WHERE category_id=?').all(Number(categoryId)))db.prepare('INSERT OR REPLACE INTO community_channel_member_overrides(channel_id,user_id,allow_json,deny_json) VALUES(?,?,?,?)').run(Number(channelId),row.user_id,row.allow_json,row.deny_json)
}
// What a role may store: known permission names with a literal true/false. Anything else in a request is dropped.
const cleanPermissions=value=>{const clean={};if(value&&typeof value==='object'&&!Array.isArray(value))for(const key of MOOTED_PERMISSIONS)if(Object.hasOwn(value,key)&&typeof value[key]==='boolean')clean[key]=value[key];return clean}
// Channel resolution treats any truthy override entry as set, so entries stored before overrides were validated are read the same way here.
const overrideFlags=json=>{const flags=Object.create(null);for(const [key,value] of Object.entries((typeof json==='string'?JSON.parse(json||'{}'):json)||{}))if(value)flags[key]=true;return flags}
// Compares own keys only: an inherited property (constructor, __proto__) must never count as an unchanged permission.
const mayChangePermissions=(communityId,userId,before,after,channelId=null)=>{const held=(map,key)=>Boolean(map)&&Object.hasOwn(map,key)&&map[key]===true;return [...new Set([...Object.keys(before||{}),...Object.keys(after||{})])].every(key=>held(before,key)===held(after,key)||can(communityId,userId,key,channelId))}
// Roles saved before permissions were validated may hold unknown keys or non-boolean values (including a planted __proto__).
// Rewrite those rows on startup so stored data matches what the role editor can now save.
{const scrubbed=[];for(const role of db.prepare('SELECT id,permissions_json AS permissionsJson FROM community_roles').all()){
  let stored=null;try{stored=JSON.parse(role.permissionsJson||'{}')}catch{}
  const plain=Boolean(stored)&&typeof stored==='object'&&!Array.isArray(stored),clean=cleanPermissions(stored)
  // cleanPermissions only ever removes entries, so an equal key count means the row is already valid.
  if(plain&&Object.keys(stored).length===Object.keys(clean).length)continue
  db.prepare('UPDATE community_roles SET permissions_json=? WHERE id=?').run(JSON.stringify(clean),role.id);scrubbed.push(role.id)}
if(scrubbed.length)console.warn(`Removed unknown or invalid permission entries from ${scrubbed.length} role(s): ${scrubbed.slice(0,50).join(', ')}`)}
// Kicks and bans used to leave the member's roles and personal overrides behind, and a rejoin picked them up again.
// Remove what is left over from people who are no longer members; this finds nothing once it has run.
{const orphaned=db.transaction(()=>db.prepare('DELETE FROM community_member_roles WHERE NOT EXISTS (SELECT 1 FROM community_members m WHERE m.community_id=community_member_roles.community_id AND m.user_id=community_member_roles.user_id)').run().changes
  +db.prepare('DELETE FROM community_channel_member_overrides WHERE NOT EXISTS (SELECT 1 FROM community_channels ch JOIN community_members m ON m.community_id=ch.community_id WHERE ch.id=community_channel_member_overrides.channel_id AND m.user_id=community_channel_member_overrides.user_id)').run().changes
  +db.prepare('DELETE FROM community_category_member_overrides WHERE NOT EXISTS (SELECT 1 FROM community_categories cat JOIN community_members m ON m.community_id=cat.community_id WHERE cat.id=community_category_member_overrides.category_id AND m.user_id=community_category_member_overrides.user_id)').run().changes)()
if(orphaned)console.warn(`Removed ${orphaned} role assignment(s) and personal permission override(s) left behind by former community members.`)}
// Member routes that the bot API runs as the bot (src/bot-extras.js).
const memberActions={}
const denyPermission=(res,permission)=>res.status(403).json({error:`You need the ${permission} permission to do that.`})
const deniedMentionPermission=(communityId,userId,channelId,content)=>{
  const value=String(content||'')
  if(everyoneMentionPattern.test(value)&&!can(communityId,userId,'mentionEveryone',channelId))return 'mentionEveryone'
  if(can(communityId,userId,'mentionRoles',channelId))return ''
  const escapePattern=text=>String(text).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
  const blocked=db.prepare("SELECT id,name,mentionable FROM community_roles WHERE community_id=? AND name<>'@everyone'").all(communityId).some(role=>!role.mentionable&&(value.includes(`<@&${role.id}>`)||new RegExp(`(^|\\s)@${escapePattern(role.name)}(?=\\s|$|[.,!?;:])`,'i').test(value)))
  return blocked?'mentionRoles':''
}
// AutoMod: the rules, matching keywords, and what happens to a message that matches.
const {enforceAutomod,activeCommunityTimeout}=installAutomod({
 db,can,noMentions,
 later:{get notifyCommunity(){return notifyCommunity},get disconnectCommunityVoice(){return disconnectCommunityVoice},get auditCommunity(){return auditCommunity}}
});
// Resolve both legacy flat URLs and new collision-safe filename folders.
function storedMediaPath(directory,url){try{const relative=decodeURIComponent(String(url).replace(/^\/(?:community-uploads|note-uploads|uploads)\//,''));const target=path.resolve(directory,relative);return target.startsWith(path.resolve(directory)+path.sep)?target:path.join(directory,'__invalid__')}catch{return path.join(directory,'__invalid__')}};
// Uploaded files: receiving, checking, storing and removing them.
const {removeUnreferencedMedia,upload,purgeDiscardedUploads,communityBannerUpload,compressCommunityImage,communityIconUpload,communityMessageUpload,
 chatUploadError,expressionUpload,profileBannerSql,mediaReferenceColumns,trackDiscardedUpload}=installUploads({
 uploadDir,noteUploadDir,communityUploadDir,db,hasMootedPlus,videoRetention,storedMediaPath
});

// Making an account and signing in.
const {usernameReservations,completeSignIn}=registerSignIn({
 db,app,production,authEmailEnabled,normalize,tokenHash,publicUser,authFailures,dummyPasswordHash,knownDevice,tooManyCodes,checkSecondFactor,
 makePublicId,setSession,currentUser,takeDeletedSigninNotice,
 later:{get homeServer(){return homeServer}}
});

app.get('/api/friends/activity',requireUser,(req,res)=>{
 const friends=new Set(friendIds(req.user.id)),groups=new Map();
 for(const peer of voicePeers.values()){
  if(!peer.communityId||!friends.has(peer.userId)||!communityMembership(peer.communityId,req.user.id)||!can(peer.communityId,req.user.id,'viewChannel',peer.channelId))continue;
  const user=db.prepare('SELECT * FROM users WHERE id=?').get(peer.userId);
  if(!user||user.status==='invisible'||JSON.parse(user.settings_json||'{}').showActivity===false)continue;
  if(db.prepare('SELECT 1 FROM user_blocks WHERE (blocker_id=? AND blocked_id=?) OR (blocker_id=? AND blocked_id=?)').get(req.user.id,user.id,user.id,req.user.id))continue;
  const channel=db.prepare('SELECT id,name FROM community_channels WHERE id=?').get(peer.channelId),community=db.prepare('SELECT id,name,icon_url AS iconUrl FROM communities WHERE id=?').get(peer.communityId);
  if(!channel||!community)continue;
  if(!groups.has(channel.id))groups.set(channel.id,{channel,community,friends:[]});
  const group=groups.get(channel.id);if(!group.friends.some(friend=>friend.id===user.id))group.friends.push({id:user.id,displayName:user.display_name,username:user.username,avatarUrl:user.avatar_url||''});
 }
 res.json({activities:[...groups.values()]});
})

// Your own Mooted Plus subscription.
registerSubscription({
 db,app,subscriptionForUser,hasMootedPlus,plusSinceForUser,plusEntitlements,userBadges,publicUser,friendIds,communityPeerIds,notifyUsers,requireUser,
 later:{get addGiftTime(){return addGiftTime}}
});

installPresenceTimers(db);
app.post('/api/me/voice-warning',requireUser,(req,res)=>{
  const settings=JSON.parse(req.user.settings_json||'{}');
  if(settings.peerVoiceWarningAcknowledged!==true){
    settings.peerVoiceWarningAcknowledged=true;
    db.prepare('UPDATE users SET settings_json=? WHERE id=?').run(JSON.stringify(settings),req.user.id);
    notifyUsers([req.user.id],{type:'state-updated'});
  }
  res.status(204).end();
});

// Your own account: profile, settings, password, two-factor and devices.
registerAccount({
 db,app,production,siteOrigin,cookieName,normalize,tokenHash,defaultSettings,hasMootedPlus,plusEntitlements,invalidSetting,publicUser,base32Encode,
 sealTotp,totpStep,backupCodes,authFailures,accountNotice,confirmPassword,confirmIdentity,rememberDevice,tooManyCodes,checkSecondFactor,currentUser,
 socketClients,onMobile,friendIds,communityPeerIds,notifyUsers,notifyProfileUpdated,moderationFor,requireUser,usernameReservations,completeSignIn,
 later:{get botPresenceObserver(){return botPresenceObserver},get richPresence(){return richPresence}}
});

// Your avatar and banner.
registerProfilePictures({
 db,app,publicUser,notifyProfileUpdated,requireUser,purgeDiscardedUploads,upload,communityBannerUpload,compressCommunityImage
});

// Download your data, switch accounts and sign out.
registerAccountData({
 db,app,production,siteOrigin,cookieName,tokenHash,accountNotice,confirmIdentity,browserSessions,rememberBrowserSessions,activateBrowserSession,
 currentUser,socketClients,accountMediaDirectories,requireUser
});

const communityIdsForUser=userId=>db.prepare('SELECT community_id AS id FROM community_members WHERE user_id=?').all(userId).map(row=>row.id)
try{db.exec("ALTER TABLE communities ADD COLUMN vanity_code TEXT NOT NULL DEFAULT ''")}catch{}
// What a community object carries depends on the viewer. Managers get every setting (AutoMod word lists, auto roles);
// other members get the few the client shows them; people who are not members (Discovery, staff views) get the public flags only and no
// owner ID. The permanent invite code goes only to members who may create invites: it used to reach every member and could never be changed.
const memberCommunitySettings=['rulesChannelId','updatesChannelId','systemChannelId','welcomeMessages','hideJoinMessages','defaultNotifications','verification','requireModerator2fa','invitesPaused','hideOfflineMembers']
// From this many members, offline members are always left out of the member list. The server's own choice is kept for if it shrinks again.
const offlineMembersLocked=communityId=>db.prepare('SELECT COUNT(*) AS count FROM community_members WHERE community_id=?').get(communityId).count>=OFFLINE_MEMBERS_LIMIT
const communitySummary=(row,userId,permissions=communityPermissions(row.id,userId))=>{
  const settings=JSON.parse(row.settings_json||'{}'),member=Boolean(permissions),manager=Boolean(permissions?.manageCommunity)
  const visible=manager?settings:{...Object.fromEntries((member?memberCommunitySettings:[]).filter(key=>Object.hasOwn(settings,key)).map(key=>[key,settings[key]])),discoverable:Boolean(settings.discoverable)}
  const locked=member&&offlineMembersLocked(row.id);if(locked)visible.hideOfflineMembers=true
  return{id:row.id,publicId:row.public_id,name:row.name,description:row.description||'',iconUrl:row.icon_url,bannerUrl:row.banner_url||'',inviteBackgroundUrl:row.invite_background_url||'',inviteCode:manager||permissions?.createInvites?row.invite_code:'',vanityCode:row.vanity_code||'',ownerId:member?row.owner_id:null,owner:row.owner_id===userId,verified:Boolean(row.verified),discoverable:Boolean(settings.discoverable),createdAt:row.created_at,offlineMembersLocked:locked,settings:visible}}
// Replaces the permanent invite code; the old one stops working at once. Codes are unique across permanent, custom and ordinary invites.
// While invites are paused nobody new gets in, through a link or Discovery. Members keep access and bans still answer first.
const invitesPaused=community=>JSON.parse(community.settings_json||'{}').invitesPaused===true
const denyPausedInvites=(req,res,community)=>{if(!invitesPaused(community)||communityMembership(community.id,req.user.id))return false;res.status(403).json({error:'This server has paused invites. Try again later.',code:'INVITES_PAUSED'});return true}
const resetCommunityInviteCode=(communityId,actorId)=>{
  let code=inviteCode();while(db.prepare("SELECT 1 FROM communities WHERE invite_code=? OR (vanity_code<>'' AND vanity_code=? COLLATE NOCASE)").get(code,code)||db.prepare('SELECT 1 FROM community_invites WHERE code=?').get(code))code=inviteCode()
  db.prepare('UPDATE communities SET invite_code=? WHERE id=?').run(code,communityId);auditCommunity(communityId,actorId,'INVITE_CODE_RESET','Permanent invite code');notifyCommunity(communityId,{type:'communities-updated',communityId})
  return code
}
// Member and online counts of a community from two queries. Connected members who set themselves to offline (invisible) do not count as
// online; a bot counts while its gateway polled in the last minute. This used to ask the database about every member without an open
// socket, one query each, for every community in /api/communities, Discovery and invite previews.
const communityLiveCounts=communityId=>{
  const members=db.prepare('SELECT m.user_id AS id,u.status FROM community_members m JOIN users u ON u.id=m.user_id WHERE m.community_id=?').all(communityId)
  const online=new Set(members.filter(member=>member.status!=='invisible'&&socketClients.has(member.id)).map(member=>member.id))
  try{for(const bot of db.prepare("SELECT m.user_id AS id FROM community_members m JOIN developer_bots b ON b.user_id=m.user_id JOIN users u ON u.id=m.user_id WHERE m.community_id=? AND b.last_seen>? AND b.token_hash IS NOT NULL AND u.status IS NOT 'invisible'").all(communityId,Date.now()-60000))online.add(bot.id)}catch{}
  return{memberCount:members.length,onlineCount:online.size}}
const blockedCommunityName=value=>{const compact=String(value||'').toLowerCase().replace(/[^a-z0-9]/g,'').replace(/0/g,'o').replace(/[1!|]/g,'i').replace(/3/g,'e').replace(/4/g,'a').replace(/5/g,'s').replace(/7/g,'t');return /n[i1]gg(?:er|a)|f[a4]gg[o0]t|k[i1]ke|ch[i1]nk/.test(compact)}
// Events about one channel (new messages, typing) only reach members who can see it.
const notifyCommunity=(communityId,payload)=>notifyUsers(payload?.channelId?cachedChannelViewerIds(communityId,payload.channelId):db.prepare('SELECT user_id FROM community_members WHERE community_id=?').all(communityId).map(row=>row.user_id),payload)
const emitMessageSound=installMessageSoundEvents({app,db,notifyUsers,can,usersBlocked,isConnected:id=>socketClients.has(id)});
const auditCommunity=(communityId,actorId,action,target='',details='')=>db.prepare('INSERT INTO community_audit_log(community_id,actor_id,action,target,details) VALUES(?,?,?,?,?)').run(communityId,actorId,action,target,details)
const broadcastVoiceModeration=(communityId,userId,flags)=>{
  for(const target of voicePeers.values())if(target.communityId===communityId&&target.userId===userId){
    target.participant=effectiveVoiceState(target,voiceFlags(target,flags));target.muted=target.participant.muted;target.deafened=target.participant.deafened;
    const message=JSON.stringify({type:'voice-participant-state',peerId:target.peerId,...target.participant});
    for(const peer of voiceRooms.get(target.channelId)?.values()||[])if(peer.socket.readyState===1)peer.socket.send(message);
  }
  notifyCommunity(communityId,{type:'voice-rooms-updated',communityId});
};
registerVoiceModeration(app,{db,requireUser,can,mayManageMember,store:voiceModeration,broadcast:broadcastVoiceModeration,auditCommunity,denyModeration2fa});
// Drops a member's sockets from the community's voice rooms on the server (kick, ban, leave, timeout) instead of only asking the client to leave.
const disconnectCommunityVoice=(communityId,userId)=>{for(const client of socketClients.get(userId)||[])if(client.voicePeer?.communityId===communityId){client.send(JSON.stringify({type:'voice-force-state',action:'disconnect'}));leaveVoicePeer(client)}}
registerMemberModView(app,{db,requireUser,communityPermissions,can,defaultRolePermissions,auditCommunity,notifyCommunity,notifyUsers,disconnectMember:disconnectCommunityVoice,removeMember:removeCommunityMember,denyModeration2fa});
const ownedCommunity=(id,userId)=>db.prepare('SELECT * FROM communities WHERE id=? AND owner_id=?').get(Number(id),userId)
// Copying a server: templates and importing from Discord.
const {channelMentionCount,communityTemplateSnapshot,createCommunityFromSnapshot,cleanAutomodSettings,communityNotificationDefaults,
 communityVerificationLevels,defaultNotificationLevel,validRoleEmoji,allowedMentionSql,channelUnreadCount}=installServerTemplates({
 db,uniquePublicId,inviteCode,defaultRolePermissions,app,normalize,plusEntitlements,notifyUsers,requireUser,denyRestricted,communitySummary,
 blockedCommunityName,auditCommunity
});

// The list of servers, reading them, Discovery and making a new one.
const {inDiscovery,channelPosition,notifyChannelReads}=registerServerList({
 db,uniquePublicId,inviteCode,defaultRolePermissions,app,normalize,plusEntitlements,voiceRooms,notifyUsers,requireUser,denyRestricted,
 communityMembership,communityPermissions,can,welcomeNewMember,communityIconUpload,compressCommunityImage,communityIdsForUser,communitySummary,
 denyPausedInvites,communityLiveCounts,blockedCommunityName,notifyCommunity,auditCommunity,channelMentionCount
});

// Games in voice channels and calls.
const {broadcastActivity,voiceRoomUserIds,activitySummary}=registerActivities({
 db,app,voiceRooms,chessRatings,chessGames,voiceActivities,chessOnline,notifyUsers,dmMembership,deletedDm,requireUser,can,notifyCommunity,
 later:{get messageRequests(){return messageRequests},get personalNotes(){return personalNotes}}
});

// Joining a server with an invite.
registerJoining({
 db,app,normalize,plusEntitlements,currentUser,requireUser,communityMembership,can,welcomeNewMember,denyPermission,communitySummary,invitesPaused,
 denyPausedInvites,communityLiveCounts,blockedCommunityName,notifyCommunity,auditCommunity
});

// Everything a member needs to open a server, and its audit log.
registerServerDetails({
 db,defaultRolePermissions,app,defaultSettings,plusSinceForUser,userBadges,decorationsFor,profileBannerFor,profileLocalTimeFor,socketClients,onMobile,
 voiceRooms,voiceActivities,stages,friendIds,profileVisibility,withoutLimitedDetails,smallCommunityPeerIds,requireUser,communityPermissions,
 categoryPermissions,communityRolePreviewPermissions,can,memberRank,denyPermission,communitySummary,channelMentionCount,activitySummary
});

// Server events.
registerEvents({
 db,app,requireUser,communityMembership,can,memberActions,denyPermission,notifyCommunity,auditCommunity
});

// Links that make a new server from a template.
registerTemplateLinks({
 db,app,normalize,plusEntitlements,notifyUsers,requireUser,denyRestricted,can,denyPermission,communitySummary,auditCommunity,communityTemplateSnapshot,
 createCommunityFromSnapshot
});

// Server settings, pictures, Discovery applications, leaving and handing over.
registerServerSettings({
 communityUploadDir,db,app,normalize,plusEntitlements,currentCode,evictVoice,notifyUsers,requireUser,communityMembership,can,mayManageRole,
 removeCommunityMember,denyPermission,storedMediaPath,purgeDiscardedUploads,communityIconUpload,communityBannerUpload,compressCommunityImage,
 offlineMembersLocked,communitySummary,blockedCommunityName,notifyCommunity,auditCommunity,disconnectCommunityVoice,ownedCommunity,cleanAutomodSettings,
 communityNotificationDefaults,communityVerificationLevels
});

// Your own notification settings and favourite channels.
registerPreferences({
 db,app,notifyUsers,requireUser,can,blockedCommunityName,defaultNotificationLevel
});

// Categories, and making and copying channels.
const {forumChannel,forumPostJson,mayToggleChannelReaction}=registerChannels({
 db,uniquePublicId,app,normalize,requireUser,communityMembership,can,mayManageRole,syncChannelWithCategory,denyPermission,notifyCommunity,auditCommunity
});
// Forum posts and replies.
const {createForumPost,createForumReply}=registerForum({
 db,app,imageExpiryForUser,notifyUsers,requireUser,gifEmbedFromText,denyRestricted,communityMembership,can,memberActions,denyPermission,enforceAutomod,
 communityMessageUpload,chatUploadError,notifyCommunity,emitMessageSound,mayToggleChannelReaction,forumChannel,forumPostJson
});

// Changing, ordering and deleting channels, and moving people between voice channels.
const {channelSyncState,truthyKeys,keepChannelsSynced}=registerChannelSettings({
 communityUploadDir,db,app,normalize,voicePeers,voiceRooms,leaveVoicePeer,evictVoice,requireUser,can,mayManageMember,syncChannelWithCategory,
 memberActions,denyPermission,storedMediaPath,communityIconUpload,compressCommunityImage,notifyCommunity,auditCommunity
});

// Permissions of categories and channels.
registerPermissions({
 db,app,requireUser,communityMembership,can,mayManageMember,mayManageRole,syncChannelWithCategory,cleanPermissions,overrideFlags,mayChangePermissions,
 denyPermission,notifyCommunity,auditCommunity,truthyKeys,channelSyncState,keepChannelsSynced
});

// Roles.
registerRoles({
 communityUploadDir,db,app,normalize,requireUser,can,memberRank,mayManageRole,cleanPermissions,mayChangePermissions,denyPermission,purgeDiscardedUploads,
 communityIconUpload,notifyCommunity,auditCommunity,validRoleEmoji
});

seen||=trackLastSeen(db);
// Roles and nicknames of members, and kicking.
registerMembers({
 db,app,notifyUsers,requireUser,communityMembership,communityPermissions,can,mayManageMember,mayManageRole,removeCommunityMember,denyModeration2fa,
 mayChangePermissions,denyPermission,activeCommunityTimeout,blockedCommunityName,notifyCommunity,auditCommunity,disconnectCommunityVoice
});

// The invites and bans pages of a server.
registerInvitesAndBans({
 db,app,normalize,notifyUsers,requireUser,communityMembership,can,mayManageMember,removeCommunityMember,denyModeration2fa,denyPermission,
 removeUnreferencedMedia,invitesPaused,resetCommunityInviteCode,notifyCommunity,auditCommunity,disconnectCommunityVoice,ownedCommunity
});

// Custom emoji and stickers.
const {hydrateMessageEmojis,validateSentEmojis}=await registerExpressions({
 communityUploadDir,db,app,normalize,requireUser,communityMembership,can,memberActions,denyPermission,storedMediaPath,removeUnreferencedMedia,
 expressionUpload,compressCommunityImage,notifyCommunity,auditCommunity
});
// Webhooks and followed channels.
const {webhookUrl,webhookTarget,MAX_WEBHOOKS_PER_COMMUNITY,WEBHOOK_CHANNEL_KINDS,webhookUser,webhookLimited}=registerWebhooks({
 communityUploadDir,db,uniquePublicId,app,siteOrigin,normalize,requireUser,can,denyPermission,storedMediaPath,communityIconUpload,compressCommunityImage,
 auditCommunity
});

// Messages in channels.
const {channelViewerIds,deleteCommunityMessage,forwardIntoChannel,polls}=registerChannelMessages({
 db,app,imageExpiryForUser,messageLimitForUser,messageLengthError,currentUser,voiceModeration,stages,notifyVoiceRooms,notifyDm,dmMembership,deletedDm,
 requireUser,safeKlipyUrl,gifEmbedFromText,denyRestricted,enforceMessageRateLimit,neutraliseEveryone,communityMembership,can,denyModeration2fa,
 memberActions,denyPermission,deniedMentionPermission,enforceAutomod,removeUnreferencedMedia,communityMessageUpload,chatUploadError,notifyCommunity,
 broadcastVoiceModeration,channelPosition,notifyChannelReads,voiceRoomUserIds,mayToggleChannelReaction,hydrateMessageEmojis,validateSentEmojis,
 later:{get messageRequests(){return messageRequests},privateChats}
});

// Inviting friends to a server, and blocking people.
const {reports}=registerBlocking({
 db,inviteCode,app,production,siteOrigin,notifyUsers,notifyFriendChange,notifyDm,dmMembership,notifyFriendProfiles,isDeletedProfile,isWebhookAccount,
 officialAccount,requireUser,communityMembership,can,denyPermission,auditCommunity,forumChannel,
 later:{get profileBlog(){return profileBlog},get support(){return support}}
});

// Gift links.
const {requireStaff,twitch,addGiftTime,richPresence,profileBlog,support,staffTools}=registerGifts({
 root,dataDir,db,app,production,authEmailEnabled,siteOrigin,cookieName,publicStatusOrigin,relayStatus,desktopReleaseDir,tokenHash,subscriptionForUser,
 hasMootedPlus,plusSinceForUser,userBadges,profileBannerFor,publicUser,totpKey,passkeys,accountNotice,confirmIdentity,currentUser,socketClients,
 friendIds,communityPeerIds,notifyUsers,notifyDm,maySeeDetails,notifyProfileUpdated,moderationFor,officialAccount,retireAccount,requireUser,
 githubProfile,knownUser,denyRestricted,purgeDiscardedUploads,communityBannerUpload,compressCommunityImage,reports
});
// The staff dashboard.
const {inboxRows,inboxChannels}=registerStaff({
 db,app,subscriptionForUser,hasMootedPlus,plusSinceForUser,plusEntitlements,isBotDeveloper,savedBadges,userBadges,profileBannerFor,socketClients,
 friendIds,communityPeerIds,notifyUsers,fullDmUser,moderationFor,requireUser,can,purgeDiscardedUploads,communitySummary,invitesPaused,notifyCommunity,
 auditCommunity,defaultNotificationLevel,allowedMentionSql,deleteCommunityMessage,reports,requireStaff,staffTools,
 later:{get deleteDirectMessage(){return deleteDirectMessage}}
});
// The inbox and unread counts.
const {messageRequests,personalNotes,dmFolders}=registerInbox({
 communityUploadDir,db,app,notifyUsers,notifyDm,requireUser,can,allowedMentionSql,channelMentionCount,channelUnreadCount,notifyChannelReads,
 inboxChannels,inboxRows
});
// The list of direct messages, and groups and their members.
registerDirectMessages({
 communityUploadDir,db,app,defaultSettings,friendIds,notifyUsers,notifyDm,dmMembership,profileFor,isDeletedProfile,isWebhookAccount,officialAccount,
 requireUser,storedMediaPath,communityIconUpload,compressCommunityImage,dmFolders,privateChats
});

notifyDmCall=registerDmCalls(app,{db,requireUser,dmMembership,canSend:(id,userId)=>messageRequests.canSend(id,userId)&&!deletedDm(id)&&!personalNotes.is(id),calls:dmCalls,mayRing:(starterId,userId)=>{let allowed='everyone';try{allowed=JSON.parse(db.prepare('SELECT settings_json FROM users WHERE id=?').get(userId)?.settings_json||'{}').allowedCallers||'everyone'}catch{}return allowed==='everyone'||allowed==='friends'&&areFriends(starterId,userId)},participants:id=>[...(voiceRooms.get('dm:'+id)?.values()||[])].map(peer=>peer.participant),notifyUsers,dmMemberIds});
// Messages in direct messages.
const {deleteDirectMessage}=registerDirectMessageChat({
 db,app,imageExpiryForUser,messageLimitForUser,messageLengthError,dmCalls,notifyDm,dmMembership,requireUser,safeKlipyUrl,gifEmbedFromText,denyRestricted,
 denyPermission,removeUnreferencedMedia,communityMessageUpload,chatUploadError,hydrateMessageEmojis,validateSentEmojis,forwardIntoChannel,
 messageRequests,privateChats
});

// Friends and friend requests.
registerFriends({
 db,app,normalize,videoRetention,userBadges,isConnected,friendIds,notifyUsers,notifyFriendChange,notifyDm,profileFor,notifyFriendProfiles,
 isDeletedProfile,requireUser,mediaReferenceColumns,profileBannerSql,removeUnreferencedMedia,trackDiscardedUpload,notifyCommunity
});

app.get(['/developers/docs','/developers/docs/'],(req,res)=>res.redirect(302,'/docs/'+(req.originalUrl.includes('?')?'?'+req.originalUrl.split('?')[1]:'')))
// Retired website pages.
app.get('/moderator',(req,res)=>res.redirect(301,'/moderators'+new URL(req.originalUrl,'http://localhost').search))
app.get(['/roadmap','/changelog','/blog','/press','/partners'],(req,res)=>res.redirect(302,'/'))
registerDeveloperRoutes({app,db,requireUser,iconUpload:communityIconUpload,compressIcon:compressCommunityImage,onCreate:application=>botPlatform.createBot(application),onDelete:id=>{botPlatform.deleteApplication(id);oauthPlatform.revoke(id)},onChange:(id,before)=>botPlatform.syncApplication(id,before),onReplaced:url=>botPlatform.removeUnusedUpload(url)});
const oauthPlatform=registerOAuthRoutes({app,db,requireUser,moderationFor,can,communityPermissions,notifyUsers,siteOrigin});
const botPlatform=registerBotRoutes({member:{...memberActions,createForumPost,createForumReply},pollFor:polls.pollFor,voicePeers:()=>[...voicePeers.values()],webhooks:{url:webhookUrl,target:webhookTarget,max:MAX_WEBHOOKS_PER_COMMUNITY,kinds:WEBHOOK_CHANNEL_KINDS,user:webhookUser,limited:webhookLimited,picture:url=>url.startsWith(siteOrigin+'/')?url.slice(siteOrigin.length):'/api/image-proxy?url='+encodeURIComponent(url)},app,db,requireUser,can,communityPermissions,categoryPermissions,syncChannelWithCategory,keepChannelsSynced,mayManageRole,notifyCommunity,notifyUsers,notifyDm,dmMemberIds,emitMessageSound,usersBlocked,friendIds,defaultSettings,siteOrigin,uploadDir:communityUploadDir,uniquePublicId,enforceAutomod,deniedMentionPermission,moderationFor,iconUpload:communityIconUpload,compressIcon:compressCommunityImage,auditCommunity,memberRank,mayManageMember,disconnectChannel:channelId=>{for(const peer of [...voicePeers.values()])if(peer.channelId===channelId){peer.socket.send(JSON.stringify({type:'voice-force-state',action:'disconnect'}));leaveVoicePeer(peer.socket)}},disconnectVoice:(communityId,userId)=>{for(const socket of socketClients.get(userId)||[])if(socket.voicePeer?.communityId===communityId){socket.send(JSON.stringify({type:'voice-force-state',action:'disconnect'}));leaveVoicePeer(socket)}},isUserOnline:userId=>socketClients.has(userId)||Boolean(db.prepare('SELECT 1 FROM developer_bots WHERE user_id=? AND last_seen>? AND token_hash IS NOT NULL').get(userId,Date.now()-60000))});
if(THEMES_ENABLED)registerThemeGallery({app,db,requireUser,requireStaff,hasPlus:hasMootedPlus,isStaff:hasStaffAccess,badName:name=>offensiveName(name)||blockedCommunityName(name)});
registerAppDiscovery({app,db,requireUser,imageUpload:communityBannerUpload,compressImage:compressCommunityImage});
registerBotVerification({app,db,requireUser,requireStaff,notify:id=>{const row=db.prepare('SELECT * FROM users WHERE id=?').get(id);notifyProfileUpdated(row)}});
const botInactivity=installBotInactivity({db,siteOrigin,send:(userId,text)=>notifyDm(officialAccount.send(userId,text)),notify:id=>notifyProfileUpdated(db.prepare('SELECT * FROM users WHERE id=?').get(id))});
botInactivity.check();setInterval(botInactivity.check,3600000).unref();
botPresenceObserver=botPlatform.recordPresence;botVoiceObserver=botPlatform.recordVoice;

// Apply full erasure to accounts marked deleted by the earlier deletion flow.
purgeErasedMedia(db);
purgeDiscardedUploads();
for(const account of db.prepare("SELECT * FROM users WHERE deleted_at IS NOT NULL AND email<>'placeholder@deleted.invalid'").all()){
  if(!db.prepare('SELECT 1 FROM communities WHERE owner_id=?').get(account.id)){
    eraseAccountData(db,account,accountMediaDirectories,uniquePublicId);
  }
}
setInterval(()=>{purgeErasedMedia(db);purgeDiscardedUploads()},60_000).unref();

installAccountVerification({
  app,db,requireUser,currentUser,publicUser,setSession,siteOrigin,recoveryEmailEnabled:authEmailEnabled,
  sessionKey:req=>tokenHash(req.cookies[cookieName]||''),confirmIdentity,
  revokeSessions:userId=>{for(const socket of socketClients.get(userId)||[])socket.close(1008,'Account credentials changed')},
  clearPasskeys:passkeys.clear,
  deleteAccount:retireAccount,
  deletionConflict:userId=>{
    if(db.prepare('SELECT 1 FROM communities WHERE owner_id=?').get(userId))return 'Transfer ownership of your servers before deleting your account.';
    if(db.prepare("SELECT 1 FROM user_subscriptions WHERE user_id=? AND COALESCE(provider_subscription_id,'')<>''").get(userId))return 'Resolve your payment-provider subscription before deleting your account.';
    return null;
  },
});

// A chat counts as being viewed while one of the user's sockets reports it open and visible (heartbeat every 15s).
// Active-device checks expire quickly so a phone alert is never held back by an app that closed or went to the background.
const liveWindow=20000;
const userViewingChat=(userId,key)=>{for(const socket of socketClients.get(userId)||[])if(socket.readyState===1&&socket.activeChat?.key===key&&Date.now()-socket.activeChat.at<liveWindow)return true;return false};
const userAppVisible=userId=>{for(const socket of socketClients.get(userId)||[])if(socket.readyState===1&&socket.appVisibleAt&&Date.now()-socket.appVisibleAt<liveWindow)return true;return false};
const sessionSockets=hash=>{const list=[];for(const sockets of socketClients.values())for(const socket of sockets)if(socket.sessionHash===hash&&socket.readyState===1)list.push(socket);return list};
const sessionVisible=hash=>sessionSockets(hash).some(socket=>socket.appVisibleAt&&Date.now()-socket.appVisibleAt<liveWindow);
const sessionViewingChat=(hash,key)=>sessionSockets(hash).some(socket=>socket.activeChat?.key===key&&Date.now()-socket.activeChat.at<liveWindow);
installMobilePush({app,db,requireUser,can,moderationFor,viewingChat:userViewingChat,appVisible:userAppVisible,sessionVisible,sessionViewingChat,sessionHash:req=>tokenHash(req.cookies[cookieName]||''),blocked:(sender,recipient)=>usersBlocked(db,sender,recipient)});
app.use('/api',(req,res)=>res.status(404).json({error:'API route not found.'}));
if(production){
  app.get('/company',(req,res)=>res.redirect(301,'/about'+new URL(req.originalUrl,'http://localhost').search))
  // Built files carry a hash of their contents in their name, so a device can keep them for good. The page itself and
  // the service worker are checked every time, which is how a new version is picked up.
  app.use(compression({threshold:1024}))
  app.use('/assets',express.static(path.join(root,'dist','assets'),{immutable:true,maxAge:'1y',index:false,redirect:false}),(req,res)=>res.status(404).set('Cache-Control','no-store').end())
  // The site also answers on www, so every page names its main address for search engines.
  const mainAddress=req=>`<https://mooted.app${req.path==='/index.html'?'/':encodeURI(decodeURI(req.path)).replace(/(.)\/+$/,'$1')}>; rel="canonical"`;
  app.use(express.static(path.join(root,'dist'),{setHeaders:(res,file)=>{if(file===path.join(root,'dist','index.html'))res.set('Link',mainAddress(res.req));if(/(?:\.html|[\\/]sw\.js|\.webmanifest)$/.test(file))res.set('Cache-Control','no-cache')}}))
  const canonicalHeader=req=>{try{return {Link:mainAddress(req)}}catch{return {}}};
  app.use((req,res,next)=>req.method==='GET'?res.sendFile(path.join(root,'dist','index.html'),{headers:{'Cache-Control':'no-cache',...canonicalHeader(req)}}):next())
}
app.use((error,req,res,next)=>{
  if(res.headersSent)return next(error);
  const status=Number(error.status||error.statusCode)||500;
  if(status>=500)console.error('Request failed:',error.message);
  res.status(status>=400&&status<600?status:500).json({error:status===413?'Request too large.':status===400?'Invalid request.':status===415?'Unsupported request encoding.':'Request failed.'});
});
const homeServer=installHomeServer({db,welcome:welcomeNewMember,audit:auditCommunity,notify:notifyCommunity,paused:invitesPaused,invite:process.env.MOOTED_HOME_INVITE})
{const added=homeServer.addEveryoneOnce();if(added)console.log(`Added ${added} existing account(s) to the Mooted server. This only happens once.`)}
const httpServer=app.listen(port,serverHost,error=>{
  // Express calls this for a failed start too, for example when the port is in use.
  if(error){console.error(`Mooted could not start on http://${serverHost}:${port}: ${error.message}`);process.exit(1)}
  console.log(`Mooted server listening on http://${serverHost}:${port}`)
})
startStatus?.(httpServer);
const wss=new WebSocketServer({server:httpServer,path:'/ws',maxPayload:64*1024})
// Connection attempts are throttled per client address and per account. The upgrade bypasses the Express limiters;
// the address is resolved like req.ip (TRUST_PROXY). Code 1013 makes clients retry with backoff instead of giving up.
const wsAttempts=new Map()
const wsClientAddress=request=>{const trust=app.get('trust proxy fn')||(()=>false),chain=[request.socket?.remoteAddress||'',...String(request.headers['x-forwarded-for']||'').split(',').map(value=>value.trim()).filter(Boolean).reverse()];let index=0;while(index<chain.length-1&&trust(chain[index],index))index++;return chain[index]}
const wsThrottled=(key,limit)=>{const now=Date.now();if(wsAttempts.size>20000)for(const [name,bucket] of wsAttempts)if(bucket.until<=now)wsAttempts.delete(name);let bucket=wsAttempts.get(key);if(!bucket||bucket.until<=now){if(wsAttempts.size>50000)return false;bucket={count:0,until:now+60000};wsAttempts.set(key,bucket)}return ++bucket.count>limit}
wss.on('connection',(socket,request)=>{
  socket.on('error',()=>socket.terminate())
  const address=wsClientAddress(request)
  if(request.headers.origin){try{if(!validRequestOrigin(request.headers.origin,request.headers.host,production,siteOrigin)){securityEvent('ws-rejected',{reason:'origin',network:addressPrefix(address)});socket.close(1008,'Invalid request origin');return}}catch{securityEvent('ws-rejected',{reason:'origin',network:addressPrefix(address)});socket.close(1008,'Invalid request origin');return}}
  if(wsThrottled('address:'+address,300)){securityEvent('ws-rejected',{reason:'address-throttled',network:addressPrefix(address)});socket.close(1013,'Too many connection attempts');return}
  // The status monitor checks the upgrade without joining the authenticated realtime gateway.
  if(request.url==='/ws?probe=status'){socket.close(1008,'Authentication required');return}
  socket.isAlive=true
  socket.on('pong',()=>{socket.isAlive=true})
  // Only the session cookie is decoded, so a malformed escape in an unrelated cookie on the domain cannot block the connection.
  let token=''
  const sessionCookie=(request.headers.cookie||'').split(';').map(part=>part.trim()).find(part=>part.startsWith(cookieName+'='))
  if(sessionCookie)try{token=decodeURIComponent(sessionCookie.slice(cookieName.length+1))}catch{securityEvent('ws-rejected',{reason:'invalid-cookie',network:addressPrefix(address)});socket.close(1008,'Invalid cookies');return}
  const session=token?db.prepare('SELECT user_id FROM sessions WHERE token_hash=? AND expires_at>?').get(tokenHash(token),new Date().toISOString()):null
  if(!session){securityEvent('ws-rejected',{reason:token?'invalid-session':'no-session',network:addressPrefix(address)});socket.close(1008,'Authentication required');return}
  if(['banned','suspended'].includes(moderationFor(session.user_id)?.status)){securityEvent('ws-rejected',{reason:'account-restricted',userId:session.user_id});socket.close(1008,'Account restricted');return}
  const userId=session.user_id
  if(wsThrottled('user:'+userId,30)){securityEvent('ws-rejected',{reason:'user-throttled',userId});socket.close(1013,'Too many connection attempts');return}
  if((socketClients.get(userId)?.size||0)>=10){securityEvent('ws-rejected',{reason:'too-many-sockets',userId});socket.close(1008,'Too many connections');return}
  socket.sessionHash=tokenHash(token);socket.userId=userId
  socket.mobile=/[?&]mobile=1(?:&|$)/.test(request.url||'')
  if(!socketClients.has(userId))socketClients.set(userId,new Set())
  socketClients.get(userId).add(socket)
  socket.send(JSON.stringify({type:'ready'}))
  let messageWindow=Date.now(),messageCount=0,voiceWindow=Date.now(),voiceFrames=0,voiceBytes=0
  const presenceStatus=()=>db.prepare('SELECT status FROM users WHERE id=?').get(userId)?.status
  const mobilePresence=()=>onMobile(userId,presenceStatus())
  // Invisible users look offline to everyone else, so their connections are never announced as online.
  if(presenceStatus()!=='invisible')notifyUsers([...friendIds(userId),...communityPeerIds(userId)],{type:'presence-updated',userId,online:true,mobile:mobilePresence()})
  socket.on('message',raw=>{try{
    if(Date.now()-messageWindow>=1000){messageWindow=Date.now();messageCount=0}
    if(++messageCount>100){securityEvent('ws-closed',{reason:'message-rate',userId});socket.close(1008,'Too many messages');return}
    if(!db.prepare('SELECT 1 FROM sessions WHERE token_hash=? AND user_id=? AND expires_at>?').get(socket.sessionHash,userId,new Date().toISOString())||['banned','suspended'].includes(moderationFor(userId)?.status)){securityEvent('ws-closed',{reason:'session-ended',userId});socket.close(1008,'Session expired or revoked');return}
    const event=JSON.parse(String(raw))
    // Voice frames have their own, lower budget per socket: 10 control frames and 256 KB of signalling a second; excess frames are dropped.
    if(typeof event?.type==='string'&&event.type.startsWith('voice-')){if(Date.now()-voiceWindow>=1000){voiceWindow=Date.now();voiceFrames=0;voiceBytes=0}if(event.type==='voice-signal'?(voiceBytes+=raw.length)>256*1024:++voiceFrames>10)return}
    if(event.type==='ping')socket.send(JSON.stringify({type:'pong'}))
    if(event.type==='client-info'&&typeof event.mobile==='boolean'&&event.mobile!==socket.mobile){const before=mobilePresence();socket.mobile=event.mobile;const after=mobilePresence();if(after!==before)notifyUsers([...friendIds(userId),...communityPeerIds(userId)],{type:'presence-updated',userId,online:true,mobile:after})}
    if(event.type==='active-chat'){const chat=typeof event.chat==='string'&&/^(dm|channel):\d{1,20}$/.test(event.chat)?event.chat:null;socket.activeChat=chat?{key:chat,at:Date.now()}:null;socket.appVisibleAt=event.visible===true?Date.now():0}
    if(event.type==='profile-draft'){const safe={displayName:String(event.draft?.displayName||'').slice(0,32),pronouns:String(event.draft?.pronouns||'').slice(0,40),customStatus:String(event.draft?.customStatus||'').slice(0,80),settings:{profileTheme:PROFILE_THEMES_ENABLED?normaliseProfileTheme(event.draft?.settings?.profileTheme):defaultProfileTheme,aboutMe:String(event.draft?.settings?.aboutMe||'').slice(0,300),accentColor:/^#[0-9a-f]{6}$/i.test(event.draft?.settings?.accentColor)?event.draft.settings.accentColor:'#6c63ff'},decorations:normaliseDecorations(event.draft?.decorations)};for(const peer of socketClients.get(userId)||[])if(peer!==socket&&peer.readyState===1)peer.send(JSON.stringify({type:'profile-draft',draft:safe}))}
    if(event.type==='dm-typing'){
      const conversationId=Number(event.conversationId);
      if(dmMembership(conversationId,userId)&&!['banned','suspended','limited_messaging'].includes(moderationFor(userId)?.status)){
        const recipients=db.prepare('SELECT user_id AS userId FROM direct_conversation_members WHERE conversation_id=? AND user_id<>?').all(conversationId,userId).map(row=>row.userId).filter(id=>!db.prepare('SELECT 1 FROM user_blocks WHERE (blocker_id=? AND blocked_id=?) OR (blocker_id=? AND blocked_id=?)').get(userId,id,id,userId));
        const user=db.prepare("SELECT id,CASE WHEN status='invisible' THEN 'offline' ELSE status END AS status,display_name AS displayName,avatar_url AS avatarUrl FROM users WHERE id=?").get(userId);
        notifyUsers(recipients,{type:'dm-typing',conversationId,user,active:Boolean(event.active)});
      }
    }
    if(event.type==='community-typing'){
      const channel=db.prepare("SELECT ch.id,ch.community_id AS communityId FROM community_channels ch JOIN community_members m ON m.community_id=ch.community_id AND m.user_id=? WHERE ch.id=? AND ch.kind='text'").get(userId,Number(event.channelId))
      if(channel&&can(channel.communityId,userId,'viewChannel',channel.id)&&can(channel.communityId,userId,'sendMessages',channel.id)){
        const typingUser=db.prepare("SELECT id,username,CASE WHEN status='invisible' THEN 'offline' ELSE status END AS status,display_name AS displayName,avatar_url AS avatarUrl FROM users WHERE id=?").get(userId)
        // Only members who can see the channel learn that someone is typing in it.
        const recipients=channelViewerIds(channel.communityId,channel.id).filter(id=>id!==userId)
        notifyUsers(recipients,{type:'community-typing',communityId:channel.communityId,channelId:channel.id,user:typingUser,active:Boolean(event.active)})
      }
    }
    if(event.type==='voice-join'){
      leaveVoicePeer(socket)
      const dmMatch=String(event.channelId||'').match(/^dm:(\d+)$/),dmId=dmMatch?Number(dmMatch[1]):null
      // DM calls follow the DM text rules: no calls across a block or from a messaging-restricted account.
      const moderation=dmId?moderationFor(userId):null
      const channel=dmId?(dmMembership(dmId,userId)&&messageRequests.canSend(dmId,userId)&&!deletedDm(dmId)&&!personalNotes.is(dmId)&&!dmBlocked(db,dmId,userId)&&!moderation?.restrictions?.messaging&&moderation?.status!=='limited_messaging'?{id:`dm:${dmId}`,communityId:null,voiceUserLimit:10,dmId}:null):db.prepare("SELECT ch.id,ch.community_id AS communityId,ch.voice_user_limit AS voiceUserLimit FROM community_channels ch JOIN community_members m ON m.community_id=ch.community_id AND m.user_id=? WHERE ch.id=? AND ch.kind='voice'").get(userId,Number(event.channelId))
      if(!channel||(!dmId&&communityPermissions(channel.communityId,userId,channel.id)?.viewChannel===false)){socket.send(JSON.stringify({type:'voice-error',error:'You cannot join this voice channel.'}));return}
      if(!dmId&&activeCommunityTimeout(channel.communityId,userId)){socket.send(JSON.stringify({type:'voice-error',error:'You cannot join voice while timed out in this community.'}));return}
      // Seeing a voice channel is not enough: joining needs Connect.
      if(!dmId&&!can(channel.communityId,userId,'connect',channel.id)){socket.send(JSON.stringify({type:'voice-error',error:'You cannot join this voice channel.'}));return}
      const peerId=String(event.peerId||'').slice(0,80)
      if(!/^[a-zA-Z0-9-]{8,80}$/.test(peerId)||voicePeers.has(peerId)){socket.send(JSON.stringify({type:'voice-error',error:'Could not create a secure voice session.'}));return}
      // Peers who lost access since their last check leave before the newcomer is told who is in the room.
      for(const other of [...(voiceRooms.get(channel.id)?.values()||[])])checkVoicePeer(other,true)
      const room=voiceRooms.get(channel.id)||new Map(),existing=[...room.values()]
      if(channel.voiceUserLimit>0&&existing.length>=channel.voiceUserLimit&&!can(channel.communityId,userId,'moveMembers',channel.id)){socket.send(JSON.stringify({type:'voice-error',error:`This voice channel is full (${channel.voiceUserLimit} people).`}));return}
      if(!existing.some(peer=>peer.userId===userId))stages.drop(channel.id,userId);
      const flags=voiceFlags({communityId:channel.communityId,userId,channelId:channel.id});
      const self=effectiveVoiceState({participant:{...voiceParticipant(userId,peerId),cameraOn:false,sharingScreen:false}},flags)
      socket.voicePeer={peerId,channelId:channel.id,communityId:channel.communityId,dmId:channel.dmId||null,userId,socket,selfMuted:false,selfDeafened:false,muted:self.muted,deafened:self.deafened,participant:self}
      if(channel.dmId)dmCalls.join(channel.dmId,userId);
      socket.send(JSON.stringify({type:'voice-participants',self,participants:existing.map(item=>item.participant)}))
      for(const other of existing)if(other.socket.readyState===1)other.socket.send(JSON.stringify({type:'voice-peer-joined',participant:self}))
      room.set(peerId,socket.voicePeer);voiceRooms.set(channel.id,room);voicePeers.set(peerId,socket.voicePeer);if(channel.communityId)botVoiceObserver({communityId:channel.communityId,userId,channelId:channel.id});if(channel.communityId)notifyVoiceRooms(channel.communityId,channel.id);else {notifyDmCall(channel.dmId);notifyDm(channel.dmId);notifyUsers(dmMemberIds(channel.dmId),{type:'dm-voice-updated',conversationId:channel.dmId})}
    }
    // Both ends must still be allowed in the room (membership, Connect, DM access) before signalling is relayed.
    if(event.type==='voice-signal'&&socket.voicePeer){const self=socket.voicePeer,target=voicePeers.get(String(event.targetPeerId||''));const payload=voiceSignalPayload(event);if(payload&&target&&target.channelId===self.channelId&&checkVoicePeer(self)&&checkVoicePeer(target)&&target.socket.readyState===1)target.socket.send(JSON.stringify({type:'voice-signal',fromPeerId:self.peerId,...payload}))}
    // State frames are only broadcast when the visible state really changes.
    if(event.type==='voice-state'&&socket.voicePeer&&checkVoicePeer(socket.voicePeer)){const peer=socket.voicePeer,before=peer.participant;peer.selfMuted=Boolean(event.muted);peer.selfDeafened=Boolean(event.deafened);peer.participant=effectiveVoiceState(peer,voiceFlags(peer));peer.muted=peer.participant.muted;peer.deafened=peer.participant.deafened;if(['muted','deafened','serverMuted','serverDeafened'].every(key=>Boolean(before?.[key])===Boolean(peer.participant[key])))return;const message=JSON.stringify({type:'voice-participant-state',peerId:peer.peerId,...peer.participant});for(const other of voiceRooms.get(peer.channelId)?.values()||[])if(other.socket.readyState===1)other.socket.send(message);notifyVoiceRooms(peer.communityId,peer.channelId)}
    if(event.type==='voice-media-state'&&socket.voicePeer&&checkVoicePeer(socket.voicePeer)){if(Boolean(socket.voicePeer.participant?.cameraOn)===Boolean(event.cameraOn)&&Boolean(socket.voicePeer.participant?.sharingScreen)===Boolean(event.sharingScreen))return;socket.voicePeer.participant={...socket.voicePeer.participant,cameraOn:Boolean(event.cameraOn),sharingScreen:Boolean(event.sharingScreen)};const message=JSON.stringify({type:'voice-participant-media',peerId:socket.voicePeer.peerId,cameraOn:Boolean(event.cameraOn),sharingScreen:Boolean(event.sharingScreen)});for(const peer of voiceRooms.get(socket.voicePeer.channelId)?.values()||[])if(peer.socket.readyState===1)peer.socket.send(message);notifyVoiceRooms(socket.voicePeer.communityId,socket.voicePeer.channelId)}
    if(event.type==='voice-moderate'&&socket.voicePeer){const target=voicePeers.get(String(event.targetPeerId||'')),action=String(event.action||'');if(target&&target.channelId===socket.voicePeer.channelId&&action==='disconnect'){const permission=action==='disconnect'?'moveMembers':action==='deafen'?'deafenMembers':'muteMembers';const community=db.prepare('SELECT * FROM communities WHERE id=?').get(socket.voicePeer.communityId);if(community&&mayManageMember(community,userId,target.userId)&&can(community.id,userId,permission,socket.voicePeer.channelId))evictVoicePeer(target,'moderator-disconnect')}}
    if(event.type==='voice-leave')leaveVoicePeer(socket)
  }catch{}})
  socket.on('close',()=>{leaveVoicePeer(socket);const group=socketClients.get(userId),wasMobile=group?.has(socket)?mobilePresence():false;group?.delete(socket);if(group?.size===0){socketClients.delete(userId);if(presenceStatus()!=='invisible')notifyUsers([...friendIds(userId),...communityPeerIds(userId)],{type:'presence-updated',userId,online:false,mobile:false})}else if(group&&mobilePresence()!==wasMobile)notifyUsers([...friendIds(userId),...communityPeerIds(userId)],{type:'presence-updated',userId,online:true,mobile:!wasMobile})})
})
const expireTimedStatuses=()=>{for(const id of expirePresenceTimers(db)){botPresenceObserver(id);notifyUsers([id,...friendIds(id),...communityPeerIds(id)],{type:'profile-updated',userId:id});notifyUsers([id],{type:'state-updated'});notifyUsers([...friendIds(id),...communityPeerIds(id)],{type:'presence-updated',userId:id,online:socketClients.has(id),mobile:onMobile(id,db.prepare('SELECT status FROM users WHERE id=?').get(id)?.status)})}};
expireTimedStatuses();setInterval(expireTimedStatuses,10000).unref();
// Sockets whose session was signed out, revoked or expired, or whose account was banned or suspended, are closed here even if
// the client never sends a frame. Idle voice peers are re-checked too, so a timeout or permission change ends their voice access.
const socketSessionValid=(hash,userId,now)=>Boolean(db.prepare('SELECT 1 FROM sessions WHERE token_hash=? AND user_id=? AND expires_at>?').get(hash,userId,now))&&!['banned','suspended'].includes(moderationFor(userId)?.status)
const socketHeartbeat=setInterval(()=>{const now=new Date().toISOString(),checked=new Map();for(const socket of wss.clients){if(socket.isAlive===false){socket.terminate();continue}if(socket.sessionHash){const key=socket.sessionHash+':'+socket.userId;if(!checked.has(key))checked.set(key,socketSessionValid(socket.sessionHash,socket.userId,now));if(!checked.get(key)){securityEvent('ws-closed',{reason:'session-ended',userId:socket.userId});socket.close(1008,'Session expired or revoked');continue}}if(socket.voicePeer)checkVoicePeer(socket.voicePeer,true);socket.isAlive=false;socket.ping()}},30000)
socketHeartbeat.unref?.()
