// Inviting friends to a server, and blocking people.
import {registerReports} from '../reports-api.js';
import {THEMES_ENABLED} from '../features.js';
import {hasStaffAccess} from '../admin-access.js';

export function registerBlocking({
 db,inviteCode,app,production,siteOrigin,notifyUsers,notifyFriendChange,notifyDm,dmMembership,notifyFriendProfiles,isDeletedProfile,isWebhookAccount,
 officialAccount,requireUser,communityMembership,can,denyPermission,auditCommunity,forumChannel,later
}){
 app.post('/api/communities/:id/invite',requireUser,(req,res)=>{
   const community=db.prepare('SELECT c.* FROM communities c JOIN community_members m ON m.community_id=c.id WHERE c.id=? AND m.user_id=?').get(Number(req.params.id),req.user.id)
   if(!community)return res.status(404).json({error:'Community not found.'})
   if(!can(community.id,req.user.id,'createInvites'))return denyPermission(res,'createInvites')
   const days=Math.max(0,Math.min(30,Number(req.body?.expiresDays??7)||0)),maxUses=Math.max(0,Math.min(100,Number(req.body?.maxUses)||0)),temporary=Number(Boolean(req.body?.temporary)),channelId=Number(req.body?.channelId)||db.prepare("SELECT id FROM community_channels WHERE community_id=? AND kind='text' ORDER BY position LIMIT 1").get(community.id)?.id||null
   if(channelId&&(!db.prepare('SELECT 1 FROM community_channels WHERE id=? AND community_id=?').get(channelId,community.id)||!can(community.id,req.user.id,'viewChannel',channelId)))return res.status(400).json({error:'Choose an accessible channel in this server.'})
   // A channel can turn invites off for a role or a person.
   if(channelId&&!can(community.id,req.user.id,'createInvites',channelId))return denyPermission(res,'createInvites')
   let code=inviteCode();while(db.prepare('SELECT 1 FROM community_invites WHERE code=?').get(code))code=inviteCode()
   const expiresAt=days?new Date(Date.now()+days*864e5).toISOString():''
   const result=db.prepare('INSERT INTO community_invites(community_id,creator_id,channel_id,code,max_uses,expires_at,temporary) VALUES(?,?,?,?,?,?,?)').run(community.id,req.user.id,channelId,code,maxUses,expiresAt,temporary)
   auditCommunity(community.id,req.user.id,'INVITE_CREATE',code,`${days||'Never'} days / ${maxUses||'Unlimited'} uses`)
   // In production the link uses the configured public origin, never the request's Host header.
   res.json({id:Number(result.lastInsertRowid),code,url:`${production?siteOrigin:`${req.protocol}://${req.get('host')}`}/invite/${code}`,expiresAt,maxUses,temporary:Boolean(temporary)})
 })

 app.get('/api/users/blocked',requireUser,(req,res)=>{const users=db.prepare('SELECT u.id,u.username,u.display_name AS displayName,u.avatar_url AS avatarUrl FROM user_blocks b JOIN users u ON u.id=b.blocked_id WHERE b.blocker_id=? ORDER BY u.display_name COLLATE NOCASE').all(req.user.id);res.json({userIds:users.map(user=>user.id),users})})
 app.get('/api/users/:id/block',requireUser,(req,res)=>{
   const targetId=Number(req.params.id)
   res.json({self:targetId===req.user.id,blocked:Boolean(db.prepare('SELECT 1 FROM user_blocks WHERE blocker_id=? AND blocked_id=?').get(req.user.id,targetId))})
 })
 app.delete('/api/users/:id/block',requireUser,(req,res)=>{
   db.prepare('DELETE FROM user_blocks WHERE blocker_id=? AND blocked_id=?').run(req.user.id,Number(req.params.id))
   notifyFriendChange(req.user.id,Number(req.params.id));res.status(204).end()
 })
 app.post('/api/users/:id/block',requireUser,(req,res)=>{
   const targetId=Number(req.params.id)
   if(officialAccount.is(targetId))return res.status(400).json({error:'You can’t block Mooted. It only sends notices about your account.'})
   if(!targetId||targetId===req.user.id||isDeletedProfile(targetId)||isWebhookAccount(targetId)||!db.prepare('SELECT 1 FROM users WHERE id=?').get(targetId))return res.status(400).json({error:'Choose a valid user.'})
   const one=Math.min(targetId,req.user.id),two=Math.max(targetId,req.user.id)
   db.transaction(()=>{db.prepare('INSERT OR IGNORE INTO user_blocks(blocker_id,blocked_id) VALUES(?,?)').run(req.user.id,targetId);db.prepare('DELETE FROM friendships WHERE user_one_id=? AND user_two_id=?').run(one,two);db.prepare('DELETE FROM friend_requests WHERE (sender_id=? AND receiver_id=?) OR (sender_id=? AND receiver_id=?)').run(req.user.id,targetId,targetId,req.user.id)})()
   notifyFriendChange(req.user.id,targetId);notifyFriendProfiles(req.user.id,targetId);res.status(204).end()
 })

 const reports=registerReports({app,db,requireUser,themesEnabled:THEMES_ENABLED,blogPost:(viewer,id)=>later.profileBlog.reportable(viewer,id),dmMembership,communityMembership,forumChannel,can,notifyUsers,official:{id:officialAccount.id,send:(userId,text)=>notifyDm(officialAccount.send(userId,text))},supportOutcome:(ticketId,status,actorId)=>later.support.reportClosed(ticketId,status,actorId),siteOrigin,
  staffIds:()=>db.prepare('SELECT id,public_id,badges_json FROM users WHERE is_bot=0 AND deleted_at IS NULL').all().filter(hasStaffAccess).map(user=>user.id)});
 return {reports};
}
