// The staff dashboard.
import {hasStaffAccess,isMootedAdmin} from '../admin-access.js';
import {givenBadges,staffBadgeForShow} from '../badge-preferences.js';

export function registerStaff({
 db,app,subscriptionForUser,hasMootedPlus,plusSinceForUser,plusEntitlements,isBotDeveloper,savedBadges,userBadges,profileBannerFor,socketClients,
 friendIds,communityPeerIds,notifyUsers,fullDmUser,moderationFor,requireUser,can,purgeDiscardedUploads,communitySummary,invitesPaused,notifyCommunity,
 auditCommunity,defaultNotificationLevel,allowedMentionSql,deleteCommunityMessage,reports,requireStaff,staffTools,later
}){
 app.get('/api/staff/users',requireUser,requireStaff,(req,res)=>{
   const users=db.prepare('SELECT id,public_id AS publicId,username,display_name AS displayName,avatar_url AS avatarUrl,badges_json AS badgesJson,is_bot AS bot,created_at AS createdAt FROM users WHERE deleted_at IS NULL AND bot_verified<>2 AND email NOT LIKE \'webhook-%@webhooks.mooted.invalid\' ORDER BY display_name COLLATE NOCASE,id').all().map(user=>({...user,bot:Boolean(user.bot),staff:hasStaffAccess(user),standing:staffTools.standing(user.id),badges:userBadges(user),plusSince:plusSinceForUser(user.id),subscription:subscriptionForUser(user.id),entitlements:plusEntitlements(user.id),badgesJson:undefined}))
   res.json({users})
 })
 // Staff cannot grant themselves Plus and get only the public profile of the target back.
 app.post('/api/staff/users/:id/plus',requireUser,requireStaff,(req,res)=>{const id=Number(req.params.id),user=db.prepare('SELECT * FROM users WHERE id=?').get(id);if(!user)return res.status(404).json({error:'Account not found.'});if(id===req.user.id&&!isMootedAdmin(req.user))return res.status(403).json({error:'Ask an administrator to change your own Plus membership.'});const provider=db.prepare('SELECT provider_subscription_id FROM user_subscriptions WHERE user_id=?').get(id);if(provider?.provider_subscription_id)return res.status(409).json({error:'This membership must be managed through its payment provider.'});const action=req.body.action,subscription=subscriptionForUser(id),active=hasMootedPlus(id);if(['cancel','resume'].includes(action)){if(!active||!subscription.endsAt)return res.status(409).json({error:'There is no finite active membership to update.'});db.prepare('UPDATE user_subscriptions SET cancel_at_end=?,updated_at=CURRENT_TIMESTAMP WHERE user_id=?').run(action==='cancel'?1:0,id)}else if(action==='remove'){db.prepare("UPDATE user_subscriptions SET status='inactive',cancel_at_end=0,updated_at=CURRENT_TIMESTAMP WHERE user_id=?").run(id)}else if(['month','year'].includes(action)){if(active&&!subscription.endsAt)return res.status(409).json({error:'This account already has permanent Plus.'});const now=new Date(),end=active?new Date(subscription.endsAt):new Date(now),day=end.getUTCDate();end.setUTCDate(1);end.setUTCMonth(end.getUTCMonth()+(action==='year'?12:1));end.setUTCDate(Math.min(day,new Date(Date.UTC(end.getUTCFullYear(),end.getUTCMonth()+1,0)).getUTCDate()));db.prepare("INSERT INTO user_subscriptions(user_id,status,billing_period,started_at,ends_at,cancel_at_end) VALUES(?,'active','staff-grant',?,?,0) ON CONFLICT(user_id) DO UPDATE SET status='active',billing_period='staff-grant',started_at=excluded.started_at,ends_at=excluded.ends_at,cancel_at_end=0,updated_at=CURRENT_TIMESTAMP").run(id,active?subscription.startedAt:now.toISOString(),end.toISOString())}else return res.status(400).json({error:'Choose a valid Plus action.'});const updated=db.prepare('SELECT * FROM users WHERE id=?').get(id);notifyUsers([...new Set([id,...friendIds(id),...communityPeerIds(id)])],{type:'profile-updated',userId:id,badges:userBadges(updated),plusSince:plusSinceForUser(id)});notifyUsers([id],{type:'state-updated'});res.json({subscription:subscriptionForUser(id),user:fullDmUser(updated)})});
 app.patch('/api/staff/users/:id/subscription',requireUser,requireStaff,(req,res)=>{
   const user=db.prepare('SELECT * FROM users WHERE id=?').get(Number(req.params.id));if(!user)return res.status(404).json({error:'User not found.'})
   if(user.id===req.user.id&&!isMootedAdmin(req.user))return res.status(403).json({error:'Ask an administrator to change your own Plus membership.'})
   if(db.prepare('SELECT provider_subscription_id FROM user_subscriptions WHERE user_id=?').get(user.id)?.provider_subscription_id)return res.status(409).json({error:'This membership must be managed through its payment provider.'})
   if(typeof req.body.active!=='boolean')return res.status(400).json({error:'Choose whether Plus is active.'})
   const days=req.body.days===undefined?null:Number(req.body.days)
   if(days!==null&&(!Number.isInteger(days)||days<1||days>3650))return res.status(400).json({error:'Duration must be 1–3650 days.'})
   const startedAt=new Date().toISOString(),endsAt=req.body.active&&days?new Date(Date.now()+days*864e5).toISOString():null
   db.prepare("INSERT INTO user_subscriptions(user_id,status,billing_period,started_at,ends_at) VALUES(?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET status=excluded.status,billing_period=excluded.billing_period,started_at=excluded.started_at,ends_at=excluded.ends_at,updated_at=CURRENT_TIMESTAMP").run(user.id,req.body.active?'active':'inactive','staff-grant',startedAt,endsAt)
   notifyUsers([...new Set([user.id,...friendIds(user.id),...communityPeerIds(user.id)])],{type:'profile-updated',userId:user.id,badges:userBadges(user),plusSince:plusSinceForUser(user.id),bannerUrl:profileBannerFor(user)})
   res.json({user:fullDmUser(user),subscription:subscriptionForUser(user.id)})
 })
 app.patch('/api/staff/users/:id/badges',requireUser,requireStaff,(req,res)=>{
   const user=db.prepare('SELECT id,public_id,badges_json AS badgesJson FROM users WHERE id=?').get(Number(req.params.id));if(!user)return res.status(404).json({error:'User not found.'})
   if(!Array.isArray(req.body.badges)||req.body.badges.some(b=>![...givenBadges,'bot-developer','plus','staff'].includes(b)))return res.status(400).json({error:'Choose valid profile badges.'});const requested=req.body.badges,badges=[...new Set(requested.filter(badge=>givenBadges.includes(badge)))]
   // Only administrators may edit their own badges.
   if(user.id===req.user.id&&!isMootedAdmin(req.user))return res.status(403).json({error:'Ask an administrator to change your own badges.'})
   // The staff badge given here is only a picture on the profile. Real staff wear it anyway, so theirs is left as it is.
   const hadStaffBadge=savedBadges(user).includes(staffBadgeForShow),wantsStaffBadge=hasStaffAccess(user)?hadStaffBadge:requested.includes('staff')
   if(wantsStaffBadge!==hadStaffBadge&&!isMootedAdmin(req.user))return res.status(403).json({error:'Only an administrator can give or remove the staff badge.'})
   if(wantsStaffBadge)badges.push(staffBadgeForShow)
   db.transaction(()=>{db.prepare('UPDATE users SET badges_json=? WHERE id=?').run(JSON.stringify(badges),user.id);const developer=requested.includes('bot-developer');if(developer!==isBotDeveloper(user.id))db.prepare("INSERT INTO user_badge_overrides(user_id,badge,enabled) VALUES(?,'bot-developer',?) ON CONFLICT(user_id,badge) DO UPDATE SET enabled=excluded.enabled").run(user.id,Number(developer))})();purgeDiscardedUploads();const effective=userBadges({...user,badgesJson:JSON.stringify(badges)});notifyUsers([...new Set([user.id,...friendIds(user.id),...communityPeerIds(user.id)])],{type:'profile-updated',userId:user.id,badges:effective});res.json({badges:effective})
 })
 app.get('/api/staff/community-updates',requireUser,requireStaff,(req,res)=>{
   const updates=db.prepare(`SELECT update_log.id,update_log.content,update_log.delivered_count AS deliveredCount,update_log.created_at AS createdAt,user.display_name AS authorName
    FROM staff_community_updates update_log JOIN users user ON user.id=update_log.author_id ORDER BY update_log.id DESC LIMIT 30`).all()
   const reach=db.prepare("SELECT COUNT(*) AS n FROM communities c JOIN community_channels ch ON ch.id=CAST(json_extract(c.settings_json,'$.updatesChannelId') AS INTEGER) AND ch.community_id=c.id AND ch.kind='text'").get().n
   res.json({updates,reach})
 })
 app.post('/api/staff/community-updates',requireUser,requireStaff,(req,res)=>{
   const content=String(req.body.content||'').trim()
   if(!content||content.length>2000)return res.status(400).json({error:'Updates must be between 1 and 2,000 characters.'})
   const destinations=db.prepare("SELECT c.id AS communityId,ch.id AS channelId FROM communities c JOIN community_channels ch ON ch.id=CAST(json_extract(c.settings_json,'$.updatesChannelId') AS INTEGER) AND ch.community_id=c.id AND ch.kind='text'").all()
   db.transaction(()=>{
     const insert=db.prepare('INSERT INTO community_messages(channel_id,user_id,content) VALUES(?,?,?)')
     for(const destination of destinations){insert.run(destination.channelId,req.user.id,content);auditCommunity(destination.communityId,req.user.id,'COMMUNITY_SYSTEM_UPDATE','Mooted Community Update')}
     db.prepare('INSERT INTO staff_community_updates(author_id,content,delivered_count) VALUES(?,?,?)').run(req.user.id,content,destinations.length)
   })()
   for(const destination of destinations)notifyCommunity(destination.communityId,{type:'community-messages-updated',communityId:destination.communityId,channelId:destination.channelId})
   res.status(201).json({deliveredCount:destinations.length})
 })
 app.get('/api/staff/communities',requireUser,requireStaff,(req,res)=>{
   const communities=db.prepare(`SELECT c.id,c.public_id AS publicId,c.name,c.icon_url AS iconUrl,c.verified,c.settings_json AS settingsJson,c.created_at AS createdAt,
    u.display_name AS ownerName,u.username AS ownerUsername,COUNT(m.user_id) AS memberCount
    FROM communities c JOIN users u ON u.id=c.owner_id LEFT JOIN community_members m ON m.community_id=c.id
    GROUP BY c.id ORDER BY c.verified DESC,c.name COLLATE NOCASE`).all().map(community=>{const settings=JSON.parse(community.settingsJson||'{}');return{...community,settingsJson:undefined,verified:Boolean(community.verified),discoverable:Boolean(settings.discoverable)}})
   res.json({communities})
 })
 app.patch('/api/staff/communities/:id',requireUser,requireStaff,(req,res)=>{
   const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id))
   if(!community)return res.status(404).json({error:'Community not found.'})
   const verified=req.body.verified===undefined?Boolean(community.verified):Boolean(req.body.verified),settings={...JSON.parse(community.settings_json||'{}')}
   if(req.body.discoverable!==undefined)settings.discoverable=Boolean(req.body.discoverable)
   // Staff can stop new people joining during a raid. The server's own managers can start invites again.
   const pause=typeof req.body.invitesPaused==='boolean'&&req.body.invitesPaused!==invitesPaused(community)?req.body.invitesPaused:null
   if(pause)settings.invitesPaused=true;else if(pause===false)delete settings.invitesPaused
   db.transaction(()=>{
     if(pause!==null)auditCommunity(community.id,req.user.id,pause?'INVITES_PAUSE':'INVITES_RESUME',community.name)
     db.prepare('UPDATE communities SET verified=?,settings_json=? WHERE id=?').run(Number(verified),JSON.stringify(settings),community.id)
     // Discovery listing follows the latest application, which only staff can approve, not the owner-writable settings flag.
     if(req.body.discoverable===false){const latest=db.prepare('SELECT id,status FROM discovery_applications WHERE community_id=? ORDER BY id DESC LIMIT 1').get(community.id);if(latest&&latest.status!=='denied')db.prepare("UPDATE discovery_applications SET status='denied',staff_note=?,reviewer_id=?,reviewed_at=CURRENT_TIMESTAMP WHERE id=?").run('Removed from Discovery by staff',req.user.id,latest.id)}
     if(settings.discoverable&&db.prepare('SELECT status FROM discovery_applications WHERE community_id=? ORDER BY id DESC LIMIT 1').get(community.id)?.status!=='approved')db.prepare("INSERT INTO discovery_applications(community_id,applicant_id,community_type,description,primary_language,tags_json,accepted_terms,status,staff_note,reviewer_id,reviewed_at) VALUES(?,?,? ,?,?,?,1,'approved','Granted directly through Server Management',?,CURRENT_TIMESTAMP)").run(community.id,community.owner_id,'other',community.description||`${community.name} community`,'English','[]',req.user.id)
   })()
   notifyCommunity(community.id,{type:'communities-updated',communityId:community.id})
   res.json({community:communitySummary(db.prepare('SELECT * FROM communities WHERE id=?').get(community.id),req.user.id)})
 })
 app.get('/api/staff/discovery-applications',requireUser,requireStaff,(req,res)=>{
   const applications=db.prepare(`SELECT da.id,da.community_id AS communityId,da.community_type AS communityType,da.description,da.primary_language AS primaryLanguage,da.tags_json AS tagsJson,da.status,da.staff_note AS staffNote,da.created_at AS createdAt,da.reviewed_at AS reviewedAt,c.public_id AS communityPublicId,c.name AS communityName,c.icon_url AS communityIcon,u.display_name AS applicantName,u.username AS applicantUsername,(SELECT COUNT(*) FROM community_members cm WHERE cm.community_id=c.id) AS memberCount FROM discovery_applications da JOIN communities c ON c.id=da.community_id JOIN users u ON u.id=da.applicant_id ORDER BY CASE da.status WHEN 'pending' THEN 0 ELSE 1 END,da.id DESC`).all().map(application=>({...application,tags:JSON.parse(application.tagsJson||'[]'),tagsJson:undefined}))
   res.json({applications})
 })
 app.patch('/api/staff/discovery-applications/:id',requireUser,requireStaff,(req,res)=>{
   const application=db.prepare('SELECT da.*,c.settings_json FROM discovery_applications da JOIN communities c ON c.id=da.community_id WHERE da.id=?').get(Number(req.params.id))
   if(!application)return res.status(404).json({error:'Discovery application not found.'})
   const latest=db.prepare('SELECT id FROM discovery_applications WHERE community_id=? ORDER BY id DESC LIMIT 1').get(application.community_id);if(latest.id!==application.id)return res.status(409).json({error:'A newer application exists. Manage the latest application for this community.'})
   const status=String(req.body.status||''),staffNote=String(req.body.staffNote||'').trim().slice(0,1000)
   if(!['approved','denied'].includes(status))return res.status(400).json({error:'Choose approve or deny.'})
   db.transaction(()=>{db.prepare('UPDATE discovery_applications SET status=?,staff_note=?,reviewer_id=?,reviewed_at=CURRENT_TIMESTAMP WHERE id=?').run(status,staffNote,req.user.id,application.id);const settings={...JSON.parse(application.settings_json||'{}'),discoverable:status==='approved'};db.prepare('UPDATE communities SET settings_json=? WHERE id=?').run(JSON.stringify(settings),application.community_id)})()
   notifyCommunity(application.community_id,{type:'communities-updated',communityId:application.community_id})
   res.json({status})
 })
 app.get('/api/staff/reports',requireUser,requireStaff,(req,res)=>{
   const rows=db.prepare(`SELECT ${reports.kindSql} AS reportType,r.reporter_id AS reporterId,r.category,r.detail,r.priority,r.subject_key AS subjectKey,r.context_json AS contextJson,r.support_ticket_id AS supportTicketId,r.message_snapshot AS snapshot,COALESCE(cm.content,dm.content) AS currentContent,r.id,r.reason,r.details,r.status,r.created_at AS createdAt,r.message_id AS messageId,r.community_id AS communityId,c.name AS communityName,reporter.display_name AS reporterName,target.id AS targetId,target.public_id AS targetPublicId,target.username AS targetUsername,target.display_name AS targetName,COALESCE(NULLIF(r.message_snapshot,''),cm.content,dm.content) AS messageContent,r.direct_message_id AS directMessageId,um.status AS accountStatus,um.restrictions_json AS restrictionsJson,um.reason AS moderationReason,um.expires_at AS moderationExpiresAt FROM reports r JOIN users reporter ON reporter.id=r.reporter_id LEFT JOIN communities c ON c.id=r.community_id LEFT JOIN users target ON target.id=r.reported_user_id LEFT JOIN community_messages cm ON cm.id=r.message_id LEFT JOIN direct_messages dm ON dm.id=r.direct_message_id LEFT JOIN user_moderation um ON um.user_id=target.id ORDER BY CASE r.status WHEN 'open' THEN 0 ELSE 1 END,r.id DESC LIMIT 500`).all().map(report=>{const target=report.reportType==='profile'&&report.targetId?db.prepare('SELECT * FROM users WHERE id=?').get(report.targetId):null;return {...report,...reports.staffRow(report),...staffTools.reportWork(report),targetProfile:target?fullDmUser(target):null,restrictions:JSON.parse(report.restrictionsJson||'{}'),restrictionsJson:undefined}})
   res.json({reports:rows})
 })
 // Staff take down the message a report is about. The report keeps its copy.
 app.post('/api/staff/reports/:id/remove-message',requireUser,requireStaff,(req,res)=>{
   const report=db.prepare('SELECT message_id,direct_message_id FROM reports WHERE id=?').get(Number(req.params.id));if(!report)return res.status(404).json({error:'Report not found.'})
   const community=report.message_id&&db.prepare('SELECT cm.*,ch.community_id FROM community_messages cm JOIN community_channels ch ON ch.id=cm.channel_id WHERE cm.id=?').get(report.message_id),direct=report.direct_message_id&&db.prepare('SELECT * FROM direct_messages WHERE id=?').get(report.direct_message_id)
   if(!community&&!direct)return res.status(409).json({error:'This message has already been deleted.'})
   if(community)deleteCommunityMessage(community);else later.deleteDirectMessage(direct)
   res.status(204).end()
 })
 app.patch('/api/staff/reports/:id',requireUser,requireStaff,(req,res)=>{const status=req.body.status;if(!['open','resolved','dismissed'].includes(status))return res.status(400).json({error:'Choose a valid report status.'});const result=db.prepare('UPDATE reports SET status=? WHERE id=?').run(status,Number(req.params.id));if(!result.changes)return res.status(404).json({error:'Report not found.'});res.status(204).end()})
 app.post('/api/staff/users/:id/moderation',requireUser,requireStaff,(req,res)=>{
   const userId=Number(req.params.id),target=db.prepare('SELECT id,public_id,username,badges_json FROM users WHERE id=?').get(userId)
   if(!target)return res.status(404).json({error:'Account not found.'});if(hasStaffAccess(target))return res.status(403).json({error:'Staff accounts are protected from moderation. Choose a non-staff account.'})
   const action=String(req.body.action||''),reason=String(req.body.reason||'Staff moderation action').trim().slice(0,500),hours=Math.max(1,Math.min(8760,Number(req.body.hours)||24)),current=moderationFor(userId)||{status:'active',restrictions:{}}
   let status=current.status||'active',restrictions={...current.restrictions},expiresAt=current.expires_at||null
   const restrictionExpiries={...(current.restrictionExpiries||{})};
   const duration=req.body.durationSeconds;
   if(duration!=null&&(!Number.isInteger(duration)||duration<60||duration>31536000))return res.status(400).json({error:'Restriction duration must be between 1 minute and 365 days.'});
   if(action==='restrictMessaging')restrictions.messaging=true
   else if(action==='restrictCommunities')restrictions.communities=true
   else if(action==='unrestrictMessaging'){delete restrictions.messaging;delete restrictionExpiries.messaging}
   else if(action==='unrestrictCommunities'){delete restrictions.communities;delete restrictionExpiries.communities}
   else if(action==='unrestrict'){restrictions={};for(const key of Object.keys(restrictionExpiries))delete restrictionExpiries[key]}
   else if(action==='suspend'){status='suspended';expiresAt=new Date(Date.now()+hours*3600000).toISOString()}
   else if(action==='ban'){status='banned';expiresAt=null}
   else if(action==='clear'){status='active';restrictions={};expiresAt=null}
   else return res.status(400).json({error:'Unknown moderation action.'})
   if(action==='clear')for(const key of Object.keys(restrictionExpiries))delete restrictionExpiries[key];
   if(['restrictMessaging','restrictCommunities'].includes(action))restrictionExpiries[action==='restrictMessaging'?'messaging':'communities']=duration==null?null:new Date(Date.now()+duration*1000).toISOString();
   db.prepare(`INSERT INTO user_moderation(user_id,status,restrictions_json,reason,expires_at,moderator_id,updated_at,banned_at) VALUES(?,?,?,?,?,?,CURRENT_TIMESTAMP,?) ON CONFLICT(user_id) DO UPDATE SET status=excluded.status,restrictions_json=excluded.restrictions_json,reason=excluded.reason,expires_at=excluded.expires_at,moderator_id=excluded.moderator_id,updated_at=CURRENT_TIMESTAMP,banned_at=excluded.banned_at`).run(userId,status,JSON.stringify(restrictions),reason,expiresAt,req.user.id,status==='banned'?(current.status==='banned'?(current.banned_at||current.updated_at):new Date().toISOString()):null)
   db.prepare('UPDATE user_moderation SET restriction_expiries_json=? WHERE user_id=?').run(JSON.stringify(restrictionExpiries),userId);
   if(['suspended','banned'].includes(status)){db.prepare('DELETE FROM sessions WHERE user_id=?').run(userId);for(const socket of socketClients.get(userId)||[])socket.close(1008,'Account access revoked')}
   if(action==='clear'||action==='unrestrict')db.prepare('UPDATE account_violations SET cleared_at=CURRENT_TIMESTAMP WHERE user_id=? AND cleared_at IS NULL').run(userId);else if(['unrestrictMessaging','unrestrictCommunities'].includes(action))db.prepare('UPDATE account_violations SET cleared_at=CURRENT_TIMESTAMP WHERE user_id=? AND action=? AND cleared_at IS NULL').run(userId,action==='unrestrictMessaging'?'restrictMessaging':'restrictCommunities');else db.prepare('INSERT INTO account_violations(user_id,action,reason,expires_at) VALUES(?,?,?,?)').run(userId,action,reason,['restrictMessaging','restrictCommunities'].includes(action)?restrictionExpiries[action==='restrictMessaging'?'messaging':'communities']:expiresAt);
   notifyUsers([userId],{type:'state-updated'});notifyUsers([userId],{type:'account-standing-updated'});
   res.json({status,restrictions,restrictionExpiries,expiresAt,level:['suspended','banned'].includes(status)?4:Object.values(restrictions).filter(Boolean).length})
 })

 // Text channels that may notify this user, each with the level that applies: their own choice, or the server's default.
 const inboxLevels=userId=>db.prepare("SELECT ch.id,ch.community_id,p.settings_json AS prefs,community.settings_json AS serverSettings FROM community_channels ch JOIN communities community ON community.id=ch.community_id JOIN community_members m ON m.community_id=ch.community_id LEFT JOIN community_user_preferences p ON p.community_id=ch.community_id AND p.user_id=m.user_id WHERE m.user_id=? AND ch.kind='text'").all(userId).filter(ch=>{const prefs=JSON.parse(ch.prefs||'{}'),options=prefs.channelOptions?.[ch.id]||{};ch.level=options.notificationLevel&&options.notificationLevel!=='inherit'?options.notificationLevel:prefs.notificationLevel||defaultNotificationLevel(ch.serverSettings);return !prefs.mute&&Number(options.muteUntil)!==1&&Number(options.muteUntil||0)<=Date.now()&&ch.level!=='nothing'&&can(ch.community_id,userId,'viewChannel',ch.id)&&can(ch.community_id,userId,'readHistory',ch.id)})
 const inboxChannels=userId=>inboxLevels(userId).map(ch=>ch.id)
 const inboxRows=(req,kind,offset=0)=>{const levels=inboxLevels(req.user.id),channels=levels.map(ch=>ch.id),everyMessage=levels.filter(ch=>ch.level==='all').map(ch=>ch.id),publicId=req.user.public_id;
   return db.prepare(`SELECT *,COUNT(*) OVER() AS total FROM (
    SELECT 'dm' AS kind,dm.id,dm.content,dm.image_url AS imageUrl,dm.attachments_json AS attachmentsJson,dm.created_at AS createdAt,dm.conversation_id AS dmId,NULL AS communityId,NULL AS channelId,'' AS channelName,'' AS communityName,author.display_name AS authorName,author.avatar_url AS icon,dm.id>member.last_read_message_id AS unread
    FROM direct_messages dm JOIN direct_conversation_members member ON member.conversation_id=dm.conversation_id AND member.user_id=@userId AND member.hidden=0 AND member.request_state='accepted' JOIN users author ON author.id=dm.user_id
    WHERE 1=1 AND dm.user_id<>@userId AND dm.id>member.last_read_message_id AND member.muted=0 AND dm.user_id NOT IN (SELECT blocked_id FROM user_blocks WHERE blocker_id=@userId)
    UNION ALL
    SELECT 'mention',message.id,message.content,message.image_url,message.attachments_json,message.created_at,NULL,ch.community_id,ch.id,ch.name,community.name,author.display_name,author.avatar_url,message.id>COALESCE(reading.last_read_message_id,0)
    FROM community_messages message JOIN community_channels ch ON ch.id=message.channel_id JOIN communities community ON community.id=ch.community_id JOIN users author ON author.id=message.user_id LEFT JOIN community_messages replied ON replied.id=message.reply_to_id LEFT JOIN community_channel_reads reading ON reading.channel_id=ch.id AND reading.user_id=@userId
    WHERE 1=1 AND ch.id IN (SELECT value FROM json_each(@channels)) AND message.user_id<>@userId AND message.id>COALESCE(reading.last_read_message_id,0) AND message.user_id NOT IN (SELECT blocked_id FROM user_blocks WHERE blocker_id=@userId) AND datetime(message.created_at)>=datetime((SELECT joined_at FROM community_members WHERE community_id=ch.community_id AND user_id=@userId))
    AND ((@kind='unreads' AND ch.id IN (SELECT value FROM json_each(@everyMessage))) OR (message.allowed_mentions_json<>'' AND ${allowedMentionSql('message','@userId')}) OR (message.reply_ping=1 AND replied.user_id=@userId) OR message.allowed_mentions_json='' AND (message.content LIKE @publicMention OR message.content LIKE @mention OR (mentions_everyone(message.content) AND COALESCE((SELECT json_extract(settings_json,'$.suppressEveryone') FROM community_user_preferences WHERE community_id=ch.community_id AND user_id=@userId),0)=0) OR (EXISTS(SELECT 1 FROM community_member_roles mr WHERE mr.community_id=ch.community_id AND mr.user_id=@userId AND message.content LIKE '%<@&'||mr.role_id||'>%') AND COALESCE((SELECT json_extract(settings_json,'$.suppressRoles') FROM community_user_preferences WHERE community_id=ch.community_id AND user_id=@userId),0)=0)))
  ) ORDER BY datetime(createdAt) DESC,kind,id DESC LIMIT 51 OFFSET @offset`).all({userId:req.user.id,kind,channels:JSON.stringify(channels),everyMessage:JSON.stringify(everyMessage),publicMention:`%<@${publicId}>%`,mention:`%<@${req.user.id}>%`,offset});
 }
 return {inboxRows,inboxChannels};
}
