// Roles and nicknames of members, and kicking.
import {botOwnRole,BOT_OWN_ROLE_ERROR} from '../bot-own-role.js';
import {registerPrune} from '../prune-api.js';

export function registerMembers({
 db,app,notifyUsers,requireUser,communityMembership,communityPermissions,can,mayManageMember,mayManageRole,removeCommunityMember,denyModeration2fa,
 mayChangePermissions,denyPermission,activeCommunityTimeout,blockedCommunityName,notifyCommunity,auditCommunity,disconnectCommunityVoice
}){
 app.get('/api/communities/:id/members/:userId/edit-options',requireUser,(req,res)=>{
   const communityId=Number(req.params.id),targetId=Number(req.params.userId),community=db.prepare('SELECT * FROM communities WHERE id=?').get(communityId);
   if(!community||!communityMembership(communityId,req.user.id)||!communityMembership(communityId,targetId))return res.status(404).json({error:'Member not found.'});
   const self=targetId===req.user.id,hierarchy=mayManageMember(community,req.user.id,targetId),mayRoles=(hierarchy||req.user.id===community.owner_id)&&can(communityId,req.user.id,'manageRoles'),mayNickname=(self?can(communityId,req.user.id,'changeNickname'):hierarchy&&targetId!==community.owner_id&&can(communityId,req.user.id,'manageNicknames'));
   const mayTimeout=!self&&hierarchy&&targetId!==community.owner_id&&can(communityId,req.user.id,'moderateMembers')&&!communityPermissions(communityId,targetId)?.administrator;
   if(!mayRoles&&!mayNickname&&!mayTimeout)return res.status(403).json({error:'You cannot edit this member.'});
   // A bot's own role is left out while the bot has it (it can't be removed), and offered again if the bot lost it earlier.
   const ownRole=botOwnRole(db,communityId,targetId),heldOwnRole=ownRole&&db.prepare('SELECT 1 FROM community_member_roles WHERE community_id=? AND user_id=? AND role_id=?').get(communityId,targetId,ownRole)?ownRole:null;
   const roles=mayRoles?db.prepare("SELECT * FROM community_roles WHERE community_id=? AND name<>'@everyone' ORDER BY position DESC,id").all(communityId).filter(role=>role.id!==heldOwnRole&&mayManageRole(communityId,req.user.id,role)&&mayChangePermissions(communityId,req.user.id,{},JSON.parse(role.permissions_json||'{}'))).map(role=>({id:role.id,name:role.name,color:role.color})):[];
   const roleIds=db.prepare('SELECT role_id FROM community_member_roles WHERE community_id=? AND user_id=?').all(communityId,targetId).map(row=>row.role_id),preference=db.prepare('SELECT nickname FROM community_user_preferences WHERE community_id=? AND user_id=?').get(communityId,targetId);
   res.json({mayRoles:Boolean(mayRoles),mayNickname:Boolean(mayNickname),mayTimeout:Boolean(mayTimeout),timeoutUntil:mayTimeout?activeCommunityTimeout(communityId,targetId):'',roles,roleIds,nickname:preference?.nickname||''});
 })

 app.patch('/api/communities/:id/members/:userId',requireUser,(req,res)=>{
   const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id)),userId=Number(req.params.userId)
   if(!community||!can(community.id,req.user.id,'manageRoles'))return denyPermission(res,'manageRoles')
   const roleIds=Array.isArray(req.body.roleIds)?req.body.roleIds.map(Number):[]
   if(!mayManageMember(community,req.user.id,userId)&&!(req.user.id===community.owner_id&&communityMembership(community.id,userId)))return res.status(403).json({error:'You cannot manage this member.'})
   const currentRoleIds=db.prepare('SELECT role_id FROM community_member_roles WHERE community_id=? AND user_id=?').all(community.id,userId).map(row=>row.role_id)
   const ownRole=botOwnRole(db,community.id,userId)
   if(ownRole&&currentRoleIds.includes(ownRole)&&!roleIds.includes(ownRole))return res.status(400).json({error:BOT_OWN_ROLE_ERROR})
   for(const roleId of new Set([...currentRoleIds,...roleIds])){
     const role=db.prepare('SELECT * FROM community_roles WHERE id=? AND community_id=?').get(roleId,community.id)
     if(!role)return res.status(400).json({error:'Choose valid roles from this community.'})
     if(role.name==='@everyone'||currentRoleIds.includes(roleId)===roleIds.includes(roleId))continue
     if(!mayManageRole(community.id,req.user.id,role)||!mayChangePermissions(community.id,req.user.id,{},JSON.parse(role.permissions_json||'{}')))return res.status(403).json({error:'You cannot assign or remove this role.'})
   }
   db.transaction(()=>{db.prepare('DELETE FROM community_member_roles WHERE community_id=? AND user_id=?').run(community.id,userId);const insert=db.prepare('INSERT OR IGNORE INTO community_member_roles(community_id,user_id,role_id) SELECT ?,?,id FROM community_roles WHERE id=? AND community_id=?');const everyone=db.prepare("SELECT id FROM community_roles WHERE community_id=? AND name='@everyone' ORDER BY id LIMIT 1").get(community.id);for(const roleId of new Set([everyone?.id,...roleIds].filter(Boolean)))insert.run(community.id,userId,roleId,community.id)})()
   auditCommunity(community.id,req.user.id,'MEMBER_ROLES_UPDATE',String(userId));notifyCommunity(community.id,{type:'communities-updated',communityId:community.id});res.status(204).end()
 })

 app.patch('/api/communities/:id/members/:userId/nickname',requireUser,(req,res)=>{
   const communityId=Number(req.params.id),userId=Number(req.params.userId),community=db.prepare('SELECT * FROM communities WHERE id=?').get(communityId)
   if(!community)return res.status(404).json({error:'Community not found.'})
   const self=userId===req.user.id,allowed=self?can(communityId,req.user.id,'changeNickname'):can(communityId,req.user.id,'manageNicknames')
   if(!allowed)return denyPermission(res,self?'changeNickname':'manageNicknames')
   if(userId===community.owner_id&&!self)return res.status(403).json({error:"The owner's nickname cannot be changed by another member."})
   if(!communityMembership(communityId,userId)||!self&&!mayManageMember(community,req.user.id,userId))return res.status(403).json({error:'You cannot change this member’s nickname.'})
   const nickname=String(req.body.nickname||'').trim().slice(0,32),current=db.prepare('SELECT settings_json,bio FROM community_user_preferences WHERE community_id=? AND user_id=?').get(communityId,userId)
   if(nickname&&blockedCommunityName(nickname))return res.status(400).json({error:'That community profile name contains language that is not allowed.'})
   db.prepare('INSERT INTO community_user_preferences(community_id,user_id,settings_json,nickname,bio) VALUES(?,?,?,?,?) ON CONFLICT(community_id,user_id) DO UPDATE SET nickname=excluded.nickname').run(communityId,userId,current?.settings_json||'{}',nickname,current?.bio||'')
   notifyCommunity(communityId,{type:'communities-updated',communityId});res.json({nickname})
 })

 registerPrune({app,db,requireUser,can,denyPermission,denyModeration2fa,mayManageMember,removeMember:removeCommunityMember,disconnectVoice:disconnectCommunityVoice,auditCommunity,notifyCommunity,notifyUsers});
 app.delete('/api/communities/:id/members/:userId',requireUser,(req,res)=>{
   const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id)),userId=Number(req.params.userId)
   if(!community||!can(community.id,req.user.id,'kickMembers'))return denyPermission(res,'kickMembers')
   if(userId===community.owner_id)return res.status(400).json({error:'The community owner cannot be removed.'})
   if(!mayManageMember(community,req.user.id,userId))return res.status(403).json({error:'You cannot remove this member.'})
   if(denyModeration2fa(req,res,community.id))return
   db.transaction(()=>{db.prepare('INSERT OR REPLACE INTO community_member_kicks(community_id,user_id) VALUES(?,?)').run(community.id,userId);removeCommunityMember(community.id,userId)})();disconnectCommunityVoice(community.id,userId);auditCommunity(community.id,req.user.id,'MEMBER_KICK',String(userId));notifyCommunity(community.id,{type:'communities-updated',communityId:community.id});notifyUsers([userId],{type:'communities-updated',communityId:community.id});res.status(204).end()
 })
}
