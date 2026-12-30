// Server settings, pictures, Discovery applications, leaving and handing over.
import fs from 'node:fs';

export function registerServerSettings({
 communityUploadDir,db,app,normalize,plusEntitlements,currentCode,evictVoice,notifyUsers,requireUser,communityMembership,can,mayManageRole,
 removeCommunityMember,denyPermission,storedMediaPath,purgeDiscardedUploads,communityIconUpload,communityBannerUpload,compressCommunityImage,
 offlineMembersLocked,communitySummary,blockedCommunityName,notifyCommunity,auditCommunity,disconnectCommunityVoice,ownedCommunity,cleanAutomodSettings,
 communityNotificationDefaults,communityVerificationLevels
}){
 app.patch('/api/communities/:id',requireUser,(req,res)=>{
   const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id))
   if(!community||!can(community.id,req.user.id,'manageCommunity'))return denyPermission(res,'manageCommunity')
   const name=normalize(req.body.name??community.name),description=String(req.body.description??community.description).trim().slice(0,300)
   if(name.length<2||name.length>100)return res.status(400).json({error:'Community names must be 2–100 characters.'})
   if(blockedCommunityName(name))return res.status(400).json({error:'That community name contains language that is not allowed.'})
   // Managers may write only the keys handled below, each validated; anything else in the request is ignored and the stored value kept.
   // discoverable in particular is set by staff and is never taken from this body.
   const incomingSettings=req.body.settings&&typeof req.body.settings==='object'&&!Array.isArray(req.body.settings)?req.body.settings:{},storedSettings=JSON.parse(community.settings_json||'{}'),settings={...storedSettings},sent=key=>Object.hasOwn(incomingSettings,key)
   if(sent('autoMod')&&incomingSettings.autoMod&&typeof incomingSettings.autoMod==='object'&&!Array.isArray(incomingSettings.autoMod)){
     const validRole=id=>db.prepare('SELECT 1 FROM community_roles WHERE id=? AND community_id=?').get(Number(id),community.id)?Number(id):null,validChannel=id=>db.prepare("SELECT 1 FROM community_channels WHERE id=? AND community_id=? AND kind IN ('text','forum')").get(Number(id),community.id)?Number(id):null
     settings.autoMod=cleanAutomodSettings(incomingSettings.autoMod,validRole,validChannel)
   }
   if(Object.prototype.hasOwnProperty.call(incomingSettings,'autoRoleIds')){
     // Auto roles can only be added or removed by members who could assign those roles themselves.
     const before=new Set((Array.isArray(storedSettings.autoRoleIds)?storedSettings.autoRoleIds:[]).map(Number)),ids=[...new Set((Array.isArray(incomingSettings.autoRoleIds)?incomingSettings.autoRoleIds:[]).map(Number).filter(id=>Number.isInteger(id)&&id>0))]
     if(ids.length>10)return res.status(400).json({error:'Choose up to 10 auto roles.'})
     const changed=[...ids.filter(id=>!before.has(id)),...[...before].filter(id=>!ids.includes(id))]
     if(changed.length&&!can(community.id,req.user.id,'manageRoles'))return denyPermission(res,'manageRoles')
     for(const id of changed){const role=db.prepare('SELECT * FROM community_roles WHERE id=? AND community_id=?').get(id,community.id);if(!role){if(ids.includes(id))return res.status(400).json({error:'Choose roles from this community.'});continue}if(role.name==='@everyone')return res.status(400).json({error:'Everyone already has the @everyone role.'});if(!mayManageRole(community.id,req.user.id,role))return res.status(403).json({error:'You can only auto-assign roles below your highest role.'})}
     settings.autoRoleIds=ids.filter(id=>db.prepare("SELECT 1 FROM community_roles WHERE id=? AND community_id=? AND name<>'@everyone'").get(id,community.id))
   }
   if(sent('welcomeMessages')){settings.welcomeMessages=Boolean(incomingSettings.welcomeMessages);delete settings.hideJoinMessages}
   if(sent('hideOfflineMembers')&&!offlineMembersLocked(community.id))settings.hideOfflineMembers=Boolean(incomingSettings.hideOfflineMembers)
   if(sent('defaultNotifications')&&communityNotificationDefaults.includes(incomingSettings.defaultNotifications))settings.defaultNotifications=incomingSettings.defaultNotifications
   if(sent('verification')&&communityVerificationLevels.includes(incomingSettings.verification))settings.verification=incomingSettings.verification
   // The settings page sends every stored value back, so a channel is only checked when it changes.
   for(const key of ['rulesChannelId','updatesChannelId','systemChannelId'])if(sent(key)){
     const channelId=Number(incomingSettings[key])||null
     if(channelId!==(Number(storedSettings[key])||null)){
       const selectedChannel=channelId?db.prepare("SELECT announcement FROM community_channels WHERE id=? AND community_id=? AND kind='text'").get(channelId,community.id):null
       if(channelId&&!selectedChannel)return res.status(400).json({error:'Choose a text channel from this community.'})
       if(key==='rulesChannelId'&&selectedChannel?.announcement)return res.status(400).json({error:'Announcement channels cannot be used as the rules channel.'})
     }
     settings[key]=channelId
   }
   if(sent('requireModerator2fa'))settings.requireModerator2fa=Boolean(incomingSettings.requireModerator2fa)
   if(Boolean(settings.requireModerator2fa)!==Boolean(storedSettings.requireModerator2fa)){
     if(community.owner_id!==req.user.id)return res.status(403).json({error:'Only the community owner can change the moderation 2FA requirement.'})
     if(settings.requireModerator2fa&&!req.user.totp_enabled)return res.status(400).json({error:'Enable two-factor authentication on your account first.'})
   }
   db.prepare('UPDATE communities SET name=?,description=?,settings_json=? WHERE id=?').run(name,description,JSON.stringify(settings),community.id)
   auditCommunity(community.id,req.user.id,'COMMUNITY_UPDATE',name,'Updated community overview or moderation settings')
   notifyCommunity(community.id,{type:'communities-updated',communityId:community.id})
   res.json({community:communitySummary(db.prepare('SELECT * FROM communities WHERE id=?').get(community.id),req.user.id)})
 })

 const discoveryEligibility=community=>{
   const memberCount=db.prepare('SELECT COUNT(*) AS count FROM community_members WHERE community_id=?').get(community.id).count
   const entitlements=plusEntitlements(community.owner_id),settings=JSON.parse(community.settings_json||'{}'),ageReady=Date.now()-new Date(`${community.created_at}Z`).getTime()>=entitlements.discoveryAgeRequirementDays*24*60*60*1000
   return {memberCount,memberRequirement:entitlements.discoveryMemberRequirement,memberReady:memberCount>=entitlements.discoveryMemberRequirement,ageRequirementDays:entitlements.discoveryAgeRequirementDays,ageReady,twoFactorReady:Boolean(settings.requireModerator2fa),safeEnvironment:true,contentReady:!blockedCommunityName(community.name),plus:Boolean(entitlements.active)}
 }

 app.get('/api/communities/:id/discovery-application',requireUser,(req,res)=>{
   const community=ownedCommunity(req.params.id,req.user.id)
   if(!community)return res.status(403).json({error:'Only the community owner can manage its Discovery application.'})
   const application=db.prepare('SELECT id,community_type AS communityType,description,primary_language AS primaryLanguage,tags_json AS tagsJson,accepted_terms AS acceptedTerms,status,staff_note AS staffNote,created_at AS createdAt,reviewed_at AS reviewedAt FROM discovery_applications WHERE community_id=? ORDER BY id DESC LIMIT 1').get(community.id)
   const cooldownUntil=application?.status==='denied'&&application.reviewedAt?new Date(new Date(`${application.reviewedAt}Z`).getTime()+21*24*60*60*1000).toISOString():null
   res.json({eligibility:discoveryEligibility(community),application:application?{...application,acceptedTerms:Boolean(application.acceptedTerms),tags:JSON.parse(application.tagsJson||'[]'),tagsJson:undefined}:null,cooldownUntil})
 })

 app.post('/api/communities/:id/discovery-application',requireUser,(req,res)=>{
   const community=ownedCommunity(req.params.id,req.user.id)
   if(!community)return res.status(403).json({error:'Only the community owner can apply for Discovery.'})
   const eligibility=discoveryEligibility(community)
   if(!eligibility.memberReady||!eligibility.ageReady||!eligibility.contentReady)return res.status(400).json({error:'This community does not yet meet every Discovery requirement.'})
   const previous=db.prepare('SELECT * FROM discovery_applications WHERE community_id=? ORDER BY id DESC LIMIT 1').get(community.id)
   if(previous?.status==='pending')return res.status(409).json({error:'An application is already awaiting review.'})
   if(previous?.status==='approved')return res.status(409).json({error:'This community is already approved for Discovery.'})
   if(previous?.status==='denied'&&previous.reviewed_at&&Date.now()-new Date(`${previous.reviewed_at}Z`).getTime()<21*24*60*60*1000)return res.status(429).json({error:'You must wait three weeks after a denial before applying again.'})
   const communityType=String(req.body.communityType||'').toLowerCase(),description=String(req.body.description||'').trim(),acceptedTerms=req.body.acceptedTerms===true,primaryLanguage=String(req.body.primaryLanguage||'English').trim().slice(0,40),tags=[...new Set((Array.isArray(req.body.tags)?req.body.tags:[]).map(tag=>String(tag).trim().toLowerCase()).filter(Boolean))].slice(0,10)
   if(!['gaming','social','entertainment','education','technology','other'].includes(communityType))return res.status(400).json({error:'Choose a valid community type.'})
   if(description.length<150||description.length>1000)return res.status(400).json({error:'Your community description must be between 150 and 1,000 characters.'})
   if(!acceptedTerms)return res.status(400).json({error:'You must accept the Mooted Guidelines and Terms of Service.'})
   const result=db.prepare('INSERT INTO discovery_applications(community_id,applicant_id,community_type,description,primary_language,tags_json,accepted_terms) VALUES(?,?,?,?,?,?,1)').run(community.id,req.user.id,communityType,description,primaryLanguage||'English',JSON.stringify(tags))
   res.status(201).json({id:Number(result.lastInsertRowid),status:'pending'})
 })

 app.post('/api/communities/:id/icon',requireUser,(req,res)=>communityIconUpload.single('icon')(req,res,async error=>{
   const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id))
   if(!community||!can(community.id,req.user.id,'manageCommunity')){if(req.file)fs.rm(req.file.path,{force:true},()=>{});return denyPermission(res,'manageCommunity')}
   if(error?.code==='LIMIT_FILE_SIZE')return res.status(413).json({error:'Community icons must be 3 MB or smaller.'})
   if(error||!req.file)return res.status(400).json({error:'Choose a JPG, JPEG, or PNG icon.'})
   let compressed;try{compressed=await compressCommunityImage(req.file)}catch{if(req.file)fs.rm(req.file.path,{force:true},()=>{});return res.status(400).json({error:'That image could not be processed.'})}
   const iconUrl=`/community-uploads/${compressed.filename}`
   if(community.icon_url?.startsWith('/community-uploads/'))fs.rm(storedMediaPath(communityUploadDir,community.icon_url),{force:true},()=>{})
   db.prepare('UPDATE communities SET icon_url=? WHERE id=?').run(iconUrl,community.id);auditCommunity(community.id,req.user.id,'COMMUNITY_ICON_UPDATE',community.name);notifyCommunity(community.id,{type:'communities-updated',communityId:community.id});res.json({iconUrl})
 }))

 app.delete('/api/communities/:id/icon',requireUser,(req,res)=>{
   const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id))
   if(!community||!can(community.id,req.user.id,'manageCommunity'))return denyPermission(res,'manageCommunity')
   if(community.icon_url?.startsWith('/community-uploads/'))fs.rm(storedMediaPath(communityUploadDir,community.icon_url),{force:true},()=>{})
   db.prepare("UPDATE communities SET icon_url='' WHERE id=?").run(community.id)
   auditCommunity(community.id,req.user.id,'COMMUNITY_ICON_REMOVE',community.name)
   notifyCommunity(community.id,{type:'communities-updated',communityId:community.id})
   res.status(204).end()
 })

 app.post('/api/communities/:id/banner',requireUser,(req,res)=>communityBannerUpload.single('banner')(req,res,async error=>{
   const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id))
   if(!community||!can(community.id,req.user.id,'manageCommunity')){if(req.file)fs.rm(req.file.path,{force:true},()=>{});return denyPermission(res,'manageCommunity')}
   if(error?.code==='LIMIT_FILE_SIZE')return res.status(413).json({error:'Community banners must be 8 MB or smaller.'})
   if(error||!req.file)return res.status(400).json({error:'Choose a JPG, JPEG, PNG, WebP, or GIF banner.'})
   let compressed;try{compressed=await compressCommunityImage(req.file,{banner:true})}catch{if(req.file)fs.rm(req.file.path,{force:true},()=>{});return res.status(400).json({error:'That banner could not be processed.'})}
   const bannerUrl=`/community-uploads/${compressed.filename}`
   if(community.banner_url?.startsWith('/community-uploads/'))fs.rm(storedMediaPath(communityUploadDir,community.banner_url),{force:true},()=>{})
   db.prepare('UPDATE communities SET banner_url=? WHERE id=?').run(bannerUrl,community.id);auditCommunity(community.id,req.user.id,'COMMUNITY_BANNER_UPDATE',community.name);notifyCommunity(community.id,{type:'communities-updated',communityId:community.id});res.json({bannerUrl})
 }))

 app.delete('/api/communities/:id/banner',requireUser,(req,res)=>{
   const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id))
   if(!community||!can(community.id,req.user.id,'manageCommunity'))return denyPermission(res,'manageCommunity')
   if(community.banner_url?.startsWith('/community-uploads/'))fs.rm(storedMediaPath(communityUploadDir,community.banner_url),{force:true},()=>{})
   db.prepare("UPDATE communities SET banner_url='' WHERE id=?").run(community.id);auditCommunity(community.id,req.user.id,'COMMUNITY_BANNER_REMOVE',community.name);notifyCommunity(community.id,{type:'communities-updated',communityId:community.id});res.status(204).end()
 })

 // Shown behind the invite page and the Discovery preview; the banner is used when this is empty.
 app.post('/api/communities/:id/invite-background/image',requireUser,(req,res)=>communityBannerUpload.single('image')(req,res,async error=>{
   const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id))
   if(!community||!can(community.id,req.user.id,'manageCommunity')){if(req.file)fs.rm(req.file.path,{force:true},()=>{});return denyPermission(res,'manageCommunity')}
   if(error?.code==='LIMIT_FILE_SIZE')return res.status(413).json({error:'Invite backgrounds must be 8 MB or smaller.'})
   if(error||!req.file)return res.status(400).json({error:'Choose a JPG, JPEG, PNG, WebP, or GIF image.'})
   let compressed;try{compressed=await compressCommunityImage(req.file)}catch{fs.rm(req.file.path,{force:true},()=>{});return res.status(400).json({error:'That image could not be processed.'})}
   const inviteBackgroundUrl=`/community-uploads/${compressed.filename}`
   if(community.invite_background_url?.startsWith('/community-uploads/'))fs.rm(storedMediaPath(communityUploadDir,community.invite_background_url),{force:true},()=>{})
   db.prepare('UPDATE communities SET invite_background_url=? WHERE id=?').run(inviteBackgroundUrl,community.id);auditCommunity(community.id,req.user.id,'COMMUNITY_INVITE_BACKGROUND_UPDATE',community.name);notifyCommunity(community.id,{type:'communities-updated',communityId:community.id});res.json({inviteBackgroundUrl})
 }))

 app.delete('/api/communities/:id/invite-background/image',requireUser,(req,res)=>{
   const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id))
   if(!community||!can(community.id,req.user.id,'manageCommunity'))return denyPermission(res,'manageCommunity')
   if(community.invite_background_url?.startsWith('/community-uploads/'))fs.rm(storedMediaPath(communityUploadDir,community.invite_background_url),{force:true},()=>{})
   db.prepare("UPDATE communities SET invite_background_url='' WHERE id=?").run(community.id);auditCommunity(community.id,req.user.id,'COMMUNITY_INVITE_BACKGROUND_REMOVE',community.name);notifyCommunity(community.id,{type:'communities-updated',communityId:community.id});res.status(204).end()
 })

 app.delete('/api/communities/:id',requireUser,(req,res)=>{
   const community=ownedCommunity(req.params.id,req.user.id);if(!community)return res.status(403).json({error:'Only the owner can delete this community.'})
   if(!currentCode(req,res))return
   db.prepare('DELETE FROM communities WHERE id=?').run(community.id)
   evictVoice(community.id,null,null,'community-deleted')
   purgeDiscardedUploads()
   notifyUsers([req.user.id],{type:'communities-updated'});res.status(204).end()
 })

 app.post('/api/communities/:id/leave',requireUser,(req,res)=>{
   const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id))
   if(!community)return res.status(404).json({error:'Community not found.'})
   if(community.owner_id===req.user.id)return res.status(400).json({error:'Community owners cannot leave their own community.'})
   if(!db.prepare('SELECT 1 FROM community_members WHERE community_id=? AND user_id=?').get(community.id,req.user.id))return res.status(404).json({error:'You are not a member of this community.'})
   removeCommunityMember(community.id,req.user.id)
   disconnectCommunityVoice(community.id,req.user.id)
   notifyCommunity(community.id,{type:'communities-updated',communityId:community.id})
   notifyUsers([req.user.id],{type:'communities-updated',communityId:community.id})
   res.status(204).end()
 })

 // Owner-only ownership transfer. The previous owner stays a member and keeps their roles.
 const ownershipTransferAttempts=new Map()
 app.post('/api/communities/:id/transfer-ownership',requireUser,(req,res)=>{
   const now=Date.now(),recent=(ownershipTransferAttempts.get(req.user.id)||[]).filter(time=>now-time<10*60*1000)
   if(recent.length>=10){ownershipTransferAttempts.set(req.user.id,recent);res.set('Retry-After',String(Math.ceil((recent[0]+10*60*1000-now)/1000)));return res.status(429).json({error:'Too many ownership transfers. Try again later.'})}
   recent.push(now);ownershipTransferAttempts.set(req.user.id,recent)
   const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id)),targetId=Number(req.body?.userId)
   if(!community||!communityMembership(community.id,req.user.id))return res.status(404).json({error:'Community not found.'})
   if(community.owner_id!==req.user.id)return res.status(403).json({error:'Only the server owner can transfer ownership.'})
   if(!Number.isSafeInteger(targetId)||targetId<=0||targetId===req.user.id)return res.status(400).json({error:'Choose another member to transfer ownership to.'})
   const target=db.prepare('SELECT id,username,is_bot FROM users WHERE id=? AND deleted_at IS NULL').get(targetId)
   if(!target||!communityMembership(community.id,targetId))return res.status(404).json({error:'That member is not in this server.'})
   if(target.is_bot)return res.status(400).json({error:'Ownership cannot be transferred to a bot.'})
   // Handing a community over is as final as deleting it, so it asks for the same confirmation: a current code when the owner has 2FA.
   if(!currentCode(req,res,{code:'TWO_FACTOR_REQUIRED'}))return
   const changed=db.transaction(()=>{
     const result=db.prepare('UPDATE communities SET owner_id=? WHERE id=? AND owner_id=?').run(targetId,community.id,req.user.id)
     if(!result.changes)return 0
     db.prepare("UPDATE community_members SET role=CASE WHEN user_id=? THEN 'owner' ELSE 'member' END WHERE community_id=? AND user_id IN (?,?)").run(targetId,community.id,targetId,req.user.id)
     auditCommunity(community.id,req.user.id,'OWNERSHIP_TRANSFER',target.username,`Ownership transferred from ${req.user.username} to ${target.username}`)
     return result.changes
   })()
   if(!changed)return res.status(409).json({error:'Ownership of this server has already changed.'})
   notifyCommunity(community.id,{type:'communities-updated',communityId:community.id})
   res.json({community:communitySummary(db.prepare('SELECT * FROM communities WHERE id=?').get(community.id),req.user.id)})
 })
}
