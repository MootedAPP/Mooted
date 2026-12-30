// Gift links.
import {hasStaffAccess,isMootedAdmin} from '../admin-access.js';
import crypto from 'node:crypto';
import {BILLING_GIFT_DAYS} from '../plus-perks.js';
import {plusStoreUrl,registerKofiPlus} from '../kofi-plus.js';
import {registerStaffTools} from '../staff-tools-api.js';
import {registerStaffStatistics} from '../staff-statistics-api.js';
import {registerStaffDashboard} from '../staff-dashboard-api.js';
import {registerDataBackup} from '../data-backup.js';
import {registerDesktopReleases} from '../desktop-releases-api.js';
import {installCaseFiles} from '../case-files.js';
import {registerSupport} from '../support-api.js';
import {sendAccountEmail} from '../email-verification.js';
import {registerBugs} from '../bugs-api.js';
import {registerModeratorApplications} from '../moderator-api.js';
import {usersBlocked} from '../block-policy.js';
import {registerTwitchConnections} from '../twitch-connections-api.js';
import {registerRichPresence} from '../rich-presence-api.js';
import {registerProfileBlog} from '../profile-blog-api.js';
import {registerProfileWidgets} from '../profile-widgets-api.js';
import fs from 'node:fs';
import {registerIgdb} from '../igdb-api.js';

export function registerGifts({
 root,dataDir,db,app,production,authEmailEnabled,siteOrigin,cookieName,publicStatusOrigin,relayStatus,desktopReleaseDir,tokenHash,subscriptionForUser,
 hasMootedPlus,plusSinceForUser,userBadges,profileBannerFor,publicUser,totpKey,passkeys,accountNotice,confirmIdentity,currentUser,socketClients,
 friendIds,communityPeerIds,notifyUsers,notifyDm,maySeeDetails,notifyProfileUpdated,moderationFor,officialAccount,retireAccount,requireUser,
 githubProfile,knownUser,denyRestricted,purgeDiscardedUploads,communityBannerUpload,compressCommunityImage,reports
}){
 db.exec(`CREATE TABLE IF NOT EXISTS plus_gifts(id INTEGER PRIMARY KEY AUTOINCREMENT,code TEXT UNIQUE NOT NULL,creator_id INTEGER NOT NULL REFERENCES users(id),period TEXT NOT NULL CHECK(period IN ('month','year')),created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,redeemed_by INTEGER REFERENCES users(id),redeemed_at TEXT,revoked_at TEXT)`)
 const requireGiftStaff=(req,res,next)=>hasStaffAccess(req.user)?next():res.status(403).json({error:'Staff access required.'})
 // Each gift is free Plus, so non-administrator staff mint a limited number per day.
 const STAFF_DAILY_GIFTS=20,staffGiftCapReached=(user,quantity=1)=>!isMootedAdmin(user)&&db.prepare("SELECT COUNT(*) AS n FROM plus_gifts WHERE creator_id=? AND duration_days IS NULL AND datetime(created_at)>=datetime('now','-1 day')").get(user.id).n+quantity>STAFF_DAILY_GIFTS,giftCapError={error:'You have reached the daily gift limit. Ask an administrator for more.'}
 if(!db.prepare('PRAGMA table_info(plus_gifts)').all().some(c=>c.name==='inventory_owner_id'))db.exec('ALTER TABLE plus_gifts ADD COLUMN inventory_owner_id INTEGER REFERENCES users(id)');
 // Billing gifts: a free 5-day Plus gift link on every billing date for paying subscribers. Plus that came from a
 // gift (or a staff grant) doesn't earn them. Idempotent per user and billing date; only billing dates after this
 // perk launched count, so existing subscribers don't receive a backlog.
 if(!db.prepare('PRAGMA table_info(plus_gifts)').all().some(c=>c.name==='duration_days'))db.exec('ALTER TABLE plus_gifts ADD COLUMN duration_days INTEGER');
 db.exec('CREATE TABLE IF NOT EXISTS plus_billing_gifts(user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,billing_date TEXT NOT NULL,gift_id INTEGER NOT NULL REFERENCES plus_gifts(id),created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(user_id,billing_date))');
 if(!db.prepare('SELECT 1 FROM app_migrations WHERE name=?').get('plus-billing-gifts-launch'))db.prepare('INSERT INTO app_migrations(name,ran_at) VALUES(?,?)').run('plus-billing-gifts-launch',new Date().toISOString());
 const billingGiftsSince=new Date(db.prepare('SELECT ran_at FROM app_migrations WHERE name=?').get('plus-billing-gifts-launch').ran_at);
 const giftPeriod=gift=>gift.duration_days?`${gift.duration_days}d`:gift.period;
 const addGiftTime=(date,period)=>{const end=new Date(date),days=/^(\d+)d$/.exec(String(period||''));if(days){end.setUTCDate(end.getUTCDate()+Number(days[1]));return end}const day=end.getUTCDate();end.setUTCDate(1);end.setUTCMonth(end.getUTCMonth()+(period==='year'?12:1));end.setUTCDate(Math.min(day,new Date(Date.UTC(end.getUTCFullYear(),end.getUTCMonth()+1,0)).getUTCDate()));return end};
 const latestBillingDate=(startedAt,billingPeriod,now=new Date())=>{const start=new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(startedAt)?startedAt:startedAt+'Z'),step=billingPeriod==='yearly'?12:1;if(Number.isNaN(start.getTime()))return null;let latest=null;for(let n=1;n<=1200;n++){const date=new Date(start),day=date.getUTCDate();date.setUTCDate(1);date.setUTCMonth(date.getUTCMonth()+n*step);date.setUTCDate(Math.min(day,new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).getUTCDate()));if(date>now)break;latest=date}return latest};
 const grantBillingGifts=()=>{
  const subscriptions=db.prepare("SELECT user_id AS userId,billing_period AS billingPeriod,started_at AS startedAt FROM user_subscriptions WHERE status='active' AND started_at IS NOT NULL AND (provider_subscription_id<>'' OR billing_period IN ('monthly','yearly'))").all();
  for(const subscription of subscriptions){
   if(!hasMootedPlus(subscription.userId))continue;
   const date=latestBillingDate(subscription.startedAt,subscription.billingPeriod);if(!date||date<billingGiftsSince)continue;
   const billingDate=date.toISOString(),granted=db.transaction(()=>{if(db.prepare('SELECT 1 FROM plus_billing_gifts WHERE user_id=? AND billing_date=?').get(subscription.userId,billingDate))return null;const gift=db.prepare("INSERT INTO plus_gifts(code,creator_id,period,inventory_owner_id,duration_days) VALUES(?,?,'month',?,?)").run(crypto.randomBytes(16).toString('hex'),subscription.userId,subscription.userId,BILLING_GIFT_DAYS);db.prepare('INSERT INTO plus_billing_gifts(user_id,billing_date,gift_id) VALUES(?,?,?)').run(subscription.userId,billingDate,gift.lastInsertRowid);return Number(gift.lastInsertRowid)})();
   if(granted){notifyUsers([subscription.userId],{type:'plus-billing-gift',giftId:granted,days:BILLING_GIFT_DAYS});notifyUsers([subscription.userId],{type:'state-updated'})}
  }
 };
 setTimeout(()=>{try{grantBillingGifts()}catch(error){console.error('Billing gift check failed',error)}},0);
 setInterval(()=>{try{grantBillingGifts()}catch(error){console.error('Billing gift check failed',error)}},60*1000).unref();
 app.get('/api/gifts/inventory',requireUser,(req,res)=>{const before=Math.max(0,Number(req.query.before)||0),rows=db.prepare('SELECT * FROM plus_gifts WHERE COALESCE(inventory_owner_id,creator_id)=? AND redeemed_by IS NULL AND (?=0 OR id<?) ORDER BY id DESC LIMIT 101').all(req.user.id,before,before);res.json({gifts:rows.slice(0,100).map(giftJson),hasMore:rows.length>100,storeUrl:plusStoreUrl(process.env.KOFI_PLUS_PRODUCT_CODE)})});
 app.delete('/api/gifts/inventory/:id',requireUser,(req,res)=>{const r=db.prepare('UPDATE plus_gifts SET revoked_at=CURRENT_TIMESTAMP WHERE id=? AND COALESCE(inventory_owner_id,creator_id)=? AND redeemed_by IS NULL AND revoked_at IS NULL').run(Number(req.params.id),req.user.id);if(!r.changes)return res.status(409).json({error:'This gift is unavailable.'});res.status(204).end()});
 app.post('/api/gifts/inventory/:id/regenerate',requireUser,(req,res)=>{const gift=db.prepare('SELECT * FROM plus_gifts WHERE id=? AND COALESCE(inventory_owner_id,creator_id)=?').get(Number(req.params.id),req.user.id);if(!gift||gift.redeemed_by||!gift.revoked_at)return res.status(409).json({error:'Only revoked, unclaimed gifts can be regenerated.'});const code=crypto.randomBytes(16).toString('hex');db.transaction(()=>{db.prepare('UPDATE plus_gifts SET code=?,revoked_at=NULL WHERE id=?').run(code,gift.id)})();res.json({gift:giftJson(db.prepare('SELECT * FROM plus_gifts WHERE id=?').get(gift.id))})});
 app.post('/api/staff/users/:id/gifts',requireUser,(req,res,next)=>{if(!hasStaffAccess(req.user))return res.status(403).json({error:'Staff access required.'});next()},(req,res)=>{const id=Number(req.params.id);if(!db.prepare('SELECT id FROM users WHERE id=?').get(id))return res.status(404).json({error:'Account not found.'});if(id===req.user.id&&!isMootedAdmin(req.user))return res.status(403).json({error:'Ask an administrator to add gifts to your own inventory.'});const period=req.body.period,quantity=Number(req.body.quantity??1);if(!['month','year'].includes(period)||!Number.isInteger(quantity)||quantity<1||quantity>20)return res.status(400).json({error:'Choose a month or year and 1–20 gifts.'});if(staffGiftCapReached(req.user,quantity))return res.status(429).json(giftCapError);db.transaction(()=>{for(let n=0;n<quantity;n++)db.prepare('INSERT INTO plus_gifts(code,creator_id,period,inventory_owner_id) VALUES(?,?,?,?)').run(crypto.randomBytes(16).toString('hex'),req.user.id,period,id)})();notifyUsers([id],{type:'state-updated'});res.status(201).json({added:quantity,period})});
 const giftJson=row=>({id:row.id,code:row.code,period:row.duration_days?'days':row.period,durationDays:row.duration_days||null,billingGift:Boolean(row.duration_days),createdAt:row.created_at,redeemedAt:row.redeemed_at,revokedAt:row.revoked_at})
 app.get('/api/staff/gifts',requireUser,requireGiftStaff,(req,res)=>{const before=Math.max(0,Number(req.query.before)||0),rows=db.prepare('SELECT * FROM plus_gifts WHERE creator_id=? AND redeemed_by IS NULL AND (?=0 OR id<?) ORDER BY id DESC LIMIT 101').all(req.user.id,before,before);res.json({gifts:rows.slice(0,100).map(giftJson),hasMore:rows.length>100})})
 app.post('/api/staff/gifts',requireUser,requireGiftStaff,(req,res)=>{const period=req.body.period;if(!['month','year'].includes(period))return res.status(400).json({error:'Choose one month or one year.'});if(staffGiftCapReached(req.user))return res.status(429).json(giftCapError);const code=crypto.randomBytes(16).toString('hex'),result=db.prepare('INSERT INTO plus_gifts(code,creator_id,period) VALUES(?,?,?)').run(code,req.user.id,period);res.status(201).json({gift:giftJson(db.prepare('SELECT * FROM plus_gifts WHERE id=?').get(result.lastInsertRowid))})})
 app.delete('/api/staff/gifts/:id',requireUser,requireGiftStaff,(req,res)=>{const result=db.prepare('UPDATE plus_gifts SET revoked_at=CURRENT_TIMESTAMP WHERE id=? AND creator_id=? AND redeemed_by IS NULL AND revoked_at IS NULL').run(Number(req.params.id),req.user.id);if(!result.changes)return res.status(409).json({error:'This gift is redeemed, revoked, or unavailable.'});res.status(204).end()})
 app.post('/api/staff/gifts/:id/regenerate',requireUser,requireGiftStaff,(req,res)=>{
  const gift=db.prepare('SELECT * FROM plus_gifts WHERE id=? AND creator_id=?').get(Number(req.params.id),req.user.id);
  if(!gift||gift.redeemed_by||!gift.revoked_at)return res.status(409).json({error:'Only your revoked, unclaimed gifts can receive a new link.'});
  if(staffGiftCapReached(req.user))return res.status(429).json(giftCapError);
  const code=crypto.randomBytes(16).toString('hex');
  const replacement=db.transaction(()=>{
   const result=db.prepare('INSERT INTO plus_gifts(code,creator_id,period) VALUES(?,?,?)').run(code,req.user.id,gift.period);
   db.prepare('DELETE FROM plus_gifts WHERE id=? AND creator_id=? AND revoked_at IS NOT NULL AND redeemed_by IS NULL').run(gift.id,req.user.id);
   return giftJson(db.prepare('SELECT * FROM plus_gifts WHERE id=?').get(result.lastInsertRowid));
  })();res.status(201).json({gift:replacement});
 });
 const kofiGiftQuantity=registerKofiPlus({app,db,siteOrigin});
 const giftCode=value=>String(value||'').trim().split(/[?&]gift=|\/gift\//).at(-1).split(/[&#\s)\]]/)[0]
 app.get('/api/gifts/:code',(req,res)=>{const gift=db.prepare('SELECT g.id,g.period,g.duration_days,g.redeemed_at,g.revoked_at,u.display_name FROM plus_gifts g JOIN users u ON u.id=g.creator_id WHERE g.code=?').get(String(req.params.code));if(!gift||gift.revoked_at)return res.status(404).json({error:'This gift is unavailable.'});res.json({period:gift.duration_days?'days':gift.period,durationDays:gift.duration_days||null,sender:kofiGiftQuantity(gift.id)?'Mooted':gift.display_name,purchasedMonths:kofiGiftQuantity(gift.id)||undefined,redeemed:Boolean(gift.redeemed_at)})})
 app.post('/api/gifts/redeem',requireUser,(req,res)=>{const code=giftCode(req.body.code);if(!/^(?:[A-Za-z0-9]{32}|[A-Za-z0-9_-]{24})$/.test(code))return res.status(400).json({error:'Enter a valid gift code or link.'});try{const redeemed=db.transaction(()=>{const gift=db.prepare('SELECT * FROM plus_gifts WHERE code=?').get(code);if(!gift||gift.redeemed_by||gift.revoked_at)throw Error('This gift is invalid, already redeemed, or revoked.');if(gift.duration_days&&gift.creator_id===req.user.id)throw Error('This is your billing gift. Share the link with a friend; it can’t be redeemed on your own account.');const purchasedMonths=kofiGiftQuantity?.(gift.id)||0;if(!purchasedMonths&&!gift.duration_days&&gift.creator_id===req.user.id&&!isMootedAdmin(req.user))throw Error('Staff gifts you created must be redeemed by someone else.');const subscription=subscriptionForUser(req.user.id);if(hasMootedPlus(req.user.id)&&!subscription.endsAt)throw Error('Your account already has unlimited Plus.');const now=new Date(),base=hasMootedPlus(req.user.id)?new Date(subscription.endsAt):new Date(now),day=base.getUTCDate(),creditStartsAt=base.toISOString();for(let period=0;period<(purchasedMonths||1);period++)base.setTime(addGiftTime(base,giftPeriod(gift)).getTime());db.prepare('UPDATE plus_gifts SET redeemed_by=?,redeemed_at=CURRENT_TIMESTAMP WHERE id=? AND redeemed_by IS NULL').run(req.user.id,gift.id);db.prepare("INSERT INTO user_subscriptions(user_id,status,billing_period,started_at,ends_at) VALUES(?,'active',?,?,?) ON CONFLICT(user_id) DO UPDATE SET status='active',billing_period=CASE WHEN user_subscriptions.status='active' AND (user_subscriptions.provider_subscription_id<>'' OR user_subscriptions.billing_period IN ('monthly','yearly')) THEN user_subscriptions.billing_period ELSE excluded.billing_period END,started_at=excluded.started_at,ends_at=excluded.ends_at,updated_at=CURRENT_TIMESTAMP").run(req.user.id,'gift-'+giftPeriod(gift),hasMootedPlus(req.user.id)?subscription.startedAt:now.toISOString(),base.toISOString());db.prepare('INSERT INTO subscription_gift_credits(gift_id,user_id,period,starts_at,ends_at) VALUES(?,?,?,?,?)').run(gift.id,req.user.id,giftPeriod(gift),creditStartsAt,base.toISOString());return {period:giftPeriod(gift),endsAt:base.toISOString(),creatorId:gift.creator_id}})();const updated=db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id);notifyUsers([...new Set([req.user.id,...friendIds(req.user.id),...communityPeerIds(req.user.id)])],{type:'profile-updated',userId:updated.id,badges:userBadges(updated),plusSince:plusSinceForUser(updated.id),bannerUrl:profileBannerFor(updated)});notifyUsers([redeemed.creatorId],{type:'state-updated'});res.json({period:redeemed.period,endsAt:redeemed.endsAt,user:publicUser(updated)})}catch(error){res.status(409).json({error:error.message})}})

 const requireStaff=(req,res,next)=>hasStaffAccess(req.user)?next():res.status(403).json({error:'Staff access required.'})
 if (production) {
   app.get('/status', (_req, res) => res.redirect(302, publicStatusOrigin));
   app.get('/api/status', (req, res) => relayStatus(req, res, '/api/status'));
   app.post('/api/staff/status/incidents', requireUser, requireStaff, (req, res) =>
     relayStatus(req, res, '/api/staff/status/incidents'));
   app.post('/api/staff/status/incidents/:id/updates', requireUser, requireStaff, (req, res) => {
     const id = Number(req.params.id);
     if (!Number.isSafeInteger(id) || id < 1) return res.status(404).json({ error: 'Incident not found.' });
     return relayStatus(req, res, '/api/staff/status/incidents/' + id + '/updates');
   });
 }

 const staffTools=registerStaffTools({app,db,requireUser,requireStaff,moderationFor,reportsClosed:reports.closed});registerStaffStatistics({app,db,requireUser,requireStaff});
 registerStaffDashboard({app,db,describeAction:staffTools.describe,currentUser,hasStaffAccess,requireUser,requireStaff,root,moderationFor,notifyUsers,socketClients,retireAccount,clearPasskeys:passkeys.clear,mailEnabled:authEmailEnabled,siteOrigin});
 registerDataBackup({app,db,dataDir,requireUser,requireStaff,confirmIdentity,accountNotice,sealsTwoFactor:Boolean(totpKey)});
 registerDesktopReleases({app,requireUser,requireStaff,releaseDir:desktopReleaseDir});
 // Support requests (/support) and the public bug board (/bugs).
 const caseFiles=installCaseFiles({db,dataDir});
 const support=registerSupport({app,db,fileReport:reports.fromSupport,currentUser,requireUser,requireStaff,moderationFor,notifyUsers,files:caseFiles,sendEmail:sendAccountEmail,mailEnabled:authEmailEnabled||!production&&Boolean(process.env.MOOTED_RESEND_URL)/* a stand-in, in tests */,siteOrigin,production});
 registerBugs({app,db,currentUser,requireUser,requireStaff,denyRestricted,notifyUsers,files:caseFiles,onStatus:support.bugChanged,origin:siteOrigin,production});
 // Applying for the Verified Moderator badge (/moderators).
 registerModeratorApplications({app,db,requireUser,requireStaff,moderationFor,siteOrigin,isAdmin:isMootedAdmin,
  badgesOf:id=>userBadges(db.prepare('SELECT * FROM users WHERE id=?').get(id)),send:(userId,text)=>notifyDm(officialAccount.send(userId,text)),
  giveBadge:id=>{let badges=[];try{badges=JSON.parse(db.prepare('SELECT badges_json FROM users WHERE id=?').pluck().get(id)||'[]')}catch{}db.prepare('UPDATE users SET badges_json=? WHERE id=?').run(JSON.stringify([...new Set([...badges,'moderator'])]),id);notifyProfileUpdated(db.prepare('SELECT * FROM users WHERE id=?').get(id))}});
 const tidyCases=()=>{try{support.tidy();caseFiles.sweep()}catch(error){console.warn('Support upkeep failed:',error.message)}};
 tidyCases();setInterval(tidyCases,15*60_000).unref();
 const mayViewDetails=(viewerId,id)=>{const row=db.prepare('SELECT * FROM users WHERE id=? AND deleted_at IS NULL').get(id);return Boolean(row)&&!usersBlocked(db,viewerId,id)&&knownUser(viewerId,id)&&maySeeDetails(row,viewerId)};
 const twitch=registerTwitchConnections({app,db,requireUser,siteOrigin,sessionKey:req=>tokenHash(req.cookies[cookieName]),notifyUsers,audience:id=>[...new Set([id,...friendIds(id),...communityPeerIds(id)])],isOnline:id=>socketClients.has(id),isInvisible:id=>db.prepare('SELECT status FROM users WHERE id=?').get(id)?.status==='invisible'});
 const richPresence=registerRichPresence({app,db,streamFor:twitch.streamFor,requireUser,notifyUsers,friendIds,communityPeerIds,socketClients,mayView:mayViewDetails});
 const profileBlog=registerProfileBlog({app,db,requireUser,requireStaff,isStaff:hasStaffAccess,mayView:mayViewDetails,denyRestricted});
 registerProfileWidgets({app,db,requireUser,upload:communityBannerUpload,compress:compressCommunityImage,discard:file=>fs.rm(file.path,{force:true},()=>{}),purge:purgeDiscardedUploads,mayView:mayViewDetails,github:githubProfile,games:registerIgdb({app,requireUser,recentNames:id=>db.prepare('SELECT name FROM recent_games WHERE user_id=? ORDER BY last_played DESC LIMIT 5').all(id).map(row=>row.name)})});
 setInterval(()=>{
   const expired=db.prepare("SELECT user_id FROM user_subscriptions WHERE status='active' AND ends_at IS NOT NULL AND datetime(ends_at)<=datetime('now')").all()
   for(const row of expired){
     db.prepare("UPDATE user_subscriptions SET status='expired',updated_at=CURRENT_TIMESTAMP WHERE user_id=?").run(row.user_id)
     const user=db.prepare('SELECT * FROM users WHERE id=?').get(row.user_id)
     const peers=[...new Set([user.id,...friendIds(user.id),...communityPeerIds(user.id)])]
     notifyUsers(peers,{type:'profile-updated',userId:user.id,badges:userBadges(user),plusSince:plusSinceForUser(user.id),bannerUrl:profileBannerFor(user)})
     notifyUsers(peers,{type:'state-updated'})
   }
 },30000).unref()
 return {requireStaff,twitch,addGiftTime,richPresence,profileBlog,support,staffTools};
}
