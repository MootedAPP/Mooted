// The invites and bans pages of a server.

export function registerInvitesAndBans({
 db,app,normalize,notifyUsers,requireUser,communityMembership,can,mayManageMember,removeCommunityMember,denyModeration2fa,denyPermission,
 removeUnreferencedMedia,invitesPaused,resetCommunityInviteCode,notifyCommunity,auditCommunity,disconnectCommunityVoice,ownedCommunity
}){
 // Members with Create Invites see and revoke their own invites; everyone else's need Manage Community.
 app.get('/api/communities/:id/invites',requireUser,(req,res)=>{
   const communityId=Number(req.params.id),manager=can(communityId,req.user.id,'manageCommunity')
   if(!manager&&!can(communityId,req.user.id,'createInvites'))return denyPermission(res,'createInvites')
   const invites=db.prepare("SELECT i.id,i.code,i.max_uses AS maxUses,i.uses,i.expires_at AS expiresAt,i.temporary,i.created_at AS createdAt,i.channel_id AS channelId,c.name AS channelName,u.display_name AS inviterName,u.avatar_url AS inviterAvatar FROM community_invites i LEFT JOIN community_channels c ON c.id=i.channel_id LEFT JOIN users u ON u.id=i.creator_id WHERE i.community_id=? AND (?=1 OR i.creator_id=?) AND (i.expires_at='' OR i.expires_at>?) AND (i.max_uses=0 OR i.uses<i.max_uses) ORDER BY i.id DESC").all(communityId,Number(manager),req.user.id,new Date().toISOString()).map(invite=>({...invite,temporary:Boolean(invite.temporary)}))
   // Managers also see the community's permanent code as the last row, so it can be copied and, with the row's revoke button, replaced.
   const permanent=manager?db.prepare('SELECT c.invite_code AS code,c.created_at AS createdAt,u.display_name AS inviterName,u.avatar_url AS inviterAvatar FROM communities c LEFT JOIN users u ON u.id=c.owner_id WHERE c.id=?').get(communityId):null
   if(permanent)invites.push({id:`permanent-${permanent.code}`,code:permanent.code,maxUses:0,uses:0,expiresAt:'',temporary:false,createdAt:permanent.createdAt,channelName:null,inviterName:permanent.inviterName,inviterAvatar:permanent.inviterAvatar,permanent:true})
   res.json({invites})
 })

 app.delete('/api/communities/:id/invites/:inviteId',requireUser,(req,res)=>{
   const communityId=Number(req.params.id),manager=can(communityId,req.user.id,'manageCommunity')
   if(!manager&&!communityMembership(communityId,req.user.id))return denyPermission(res,'createInvites')
   // "Revoking" the permanent row replaces the code.
   if(String(req.params.inviteId).startsWith('permanent-')){if(!manager)return denyPermission(res,'manageCommunity');if(db.prepare('SELECT 1 FROM communities WHERE id=? AND invite_code=?').get(communityId,String(req.params.inviteId).slice(10)))resetCommunityInviteCode(communityId,req.user.id);return res.status(204).end()}
   const invite=db.prepare('SELECT id,creator_id AS creatorId FROM community_invites WHERE id=? AND community_id=?').get(Number(req.params.inviteId),communityId)
   if(invite&&!manager&&invite.creatorId!==req.user.id)return denyPermission(res,'manageCommunity')
   if(invite){db.prepare('DELETE FROM community_invites WHERE id=?').run(invite.id);auditCommunity(communityId,req.user.id,'INVITE_REVOKE',String(invite.id))}
   res.status(204).end()
 })

 app.put('/api/communities/:id/invites-paused',requireUser,(req,res)=>{
   const communityId=Number(req.params.id);if(!can(communityId,req.user.id,'manageCommunity'))return denyPermission(res,'manageCommunity')
   if(typeof req.body?.paused!=='boolean')return res.status(400).json({error:'Choose whether invites are paused.'})
   const paused=req.body.paused,row=db.prepare('SELECT * FROM communities WHERE id=?').get(communityId)
   if(invitesPaused(row)!==paused){
     const settings=JSON.parse(row.settings_json||'{}');if(paused)settings.invitesPaused=true;else delete settings.invitesPaused
     db.prepare('UPDATE communities SET settings_json=? WHERE id=?').run(JSON.stringify(settings),communityId)
     auditCommunity(communityId,req.user.id,paused?'INVITES_PAUSE':'INVITES_RESUME',row.name);notifyCommunity(communityId,{type:'communities-updated',communityId})
   }
   res.json({paused})
 })

 // Replaces the community's permanent invite code (the one it was created with) for managers who never use the invites page.
 app.post('/api/communities/:id/invite-code/reset',requireUser,(req,res)=>{
   const communityId=Number(req.params.id);if(!can(communityId,req.user.id,'manageCommunity'))return denyPermission(res,'manageCommunity')
   res.json({inviteCode:resetCommunityInviteCode(communityId,req.user.id)})
 })

 app.get('/api/communities/:id/bans',requireUser,(req,res)=>{
   const community=ownedCommunity(req.params.id,req.user.id);if(!community)return res.status(403).json({error:'Only the owner can view bans.'})
   const bans=db.prepare('SELECT b.user_id AS userId,b.reason,b.created_at AS createdAt,u.username,u.display_name AS displayName,u.avatar_url AS avatarUrl FROM community_bans b JOIN users u ON u.id=b.user_id WHERE b.community_id=? ORDER BY b.created_at DESC').all(community.id);res.json({bans})
 })

 app.post('/api/communities/:id/bans',requireUser,(req,res)=>{
   const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id)),target=db.prepare('SELECT id,username FROM users WHERE username=? COLLATE NOCASE').get(normalize(req.body.username))
   if(!community||!can(community.id,req.user.id,'banMembers'))return denyPermission(res,'banMembers')
   if(!target||target.id===req.user.id)return res.status(400).json({error:'Choose a valid member.'})
   // Someone who is not (or no longer) a member can be banned too, so leaving right after misbehaving does not avoid the ban.
   // The role hierarchy only applies to members; the owner can never be banned.
   const outsider=target.id!==community.owner_id&&!communityMembership(community.id,target.id)
   if(!outsider&&!mayManageMember(community,req.user.id,target.id))return res.status(403).json({error:'You cannot ban this member.'})
   if(denyModeration2fa(req,res,community.id))return
   const history=String(req.body.deleteMessageHistory||'none'),cutoffs={hour:60*60*1000,day:24*60*60*1000,week:7*24*60*60*1000}
   // datetime() on both sides: created_at is stored as "2026-12-30 11:29:43", which as text sorts before the ISO form of the same day.
   const purged=Object.hasOwn(cutoffs,history)?db.prepare('SELECT id,channel_id,image_url FROM community_messages WHERE user_id=? AND channel_id IN (SELECT id FROM community_channels WHERE community_id=?) AND datetime(created_at)>=datetime(?) ORDER BY id').all(target.id,community.id,new Date(Date.now()-cutoffs[history]).toISOString()):[]
   db.transaction(()=>{db.prepare('INSERT OR REPLACE INTO community_bans(community_id,user_id,moderator_id,reason) VALUES(?,?,?,?)').run(community.id,target.id,req.user.id,String(req.body.reason||'').slice(0,300));const remove=db.prepare('DELETE FROM community_messages WHERE id=?');for(const message of purged)remove.run(message.id);removeCommunityMember(community.id,target.id)})();disconnectCommunityVoice(community.id,target.id);for(const message of purged)if(message.image_url)removeUnreferencedMedia(message.image_url);for(const [channelId,messages] of Map.groupBy(purged,message=>message.channel_id))notifyCommunity(community.id,{type:'community-messages-updated',communityId:community.id,channelId,deletedIds:messages.slice(-1000).map(message=>message.id)});auditCommunity(community.id,req.user.id,'MEMBER_BAN',target.username,String(req.body.reason||''));notifyCommunity(community.id,{type:'communities-updated',communityId:community.id});notifyUsers([target.id],{type:'communities-updated',communityId:community.id});res.status(201).json({ok:true})
 })

 app.delete('/api/communities/:id/bans/:userId',requireUser,(req,res)=>{
   const community=ownedCommunity(req.params.id,req.user.id);if(!community)return res.status(403).json({error:'Only the owner can remove bans.'})
   if(denyModeration2fa(req,res,community.id))return
   db.prepare('DELETE FROM community_bans WHERE community_id=? AND user_id=?').run(community.id,Number(req.params.userId));auditCommunity(community.id,req.user.id,'MEMBER_UNBAN',String(req.params.userId));res.status(204).end()
 })
}
