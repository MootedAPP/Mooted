// Permissions of categories and channels.
import {registerMemberOverrides} from '../member-overrides-api.js';

export function registerPermissions({
 db,app,requireUser,communityMembership,can,mayManageMember,mayManageRole,syncChannelWithCategory,cleanPermissions,overrideFlags,mayChangePermissions,
 denyPermission,notifyCommunity,auditCommunity,truthyKeys,channelSyncState,keepChannelsSynced
}){
 app.get('/api/channels/:id/permission-sync',requireUser,(req,res)=>{
   const channel=db.prepare('SELECT * FROM community_channels WHERE id=?').get(Number(req.params.id))
   // Overrides and the category of a channel are for the people who can edit them; membership alone used to be enough, also for channels
   // hidden from the member. The same check guards the two override lists below.
   if(!channel||!can(channel.community_id,req.user.id,'viewChannel',channel.id)||!can(channel.community_id,req.user.id,'manageChannels',channel.id)&&!can(channel.community_id,req.user.id,'manageRoles',channel.id))return res.status(404).json({error:'Channel not found.'})
   res.json(channelSyncState(channel))
 })

 app.post('/api/channels/:id/permission-sync',requireUser,(req,res)=>{
   const channel=db.prepare('SELECT * FROM community_channels WHERE id=?').get(Number(req.params.id))
   if(!channel||!can(channel.community_id,req.user.id,'manageChannels',channel.id))return denyPermission(res,'manageChannels')
   if(!can(channel.community_id,req.user.id,'manageRoles',channel.id))return denyPermission(res,'manageRoles')
   if(!channel.category_id||!db.prepare('SELECT 1 FROM community_categories WHERE id=? AND community_id=?').get(channel.category_id,channel.community_id))return res.status(400).json({error:'This channel is not in a category.'})
   // Syncing replaces every override on the channel with the category's. Each entry that would change is checked like a direct edit:
   // the role must be below the caller, and the caller must hold every permission that is switched.
   const community=db.prepare('SELECT * FROM communities WHERE id=?').get(channel.community_id),same=(a,b)=>truthyKeys(a).join()===truthyKeys(b).join()
   const changes=(current,next)=>{const before=new Map(current.map(row=>[row.id,row])),after=new Map(next.map(row=>[row.id,row]));return [...new Set([...before.keys(),...after.keys()])].map(id=>({id,before:before.get(id)||{},after:after.get(id)||{}})).filter(item=>!same(item.before.allow,item.after.allow)||!same(item.before.deny,item.after.deny))}
   const mayChange=item=>mayChangePermissions(channel.community_id,req.user.id,overrideFlags(item.before.allow),overrideFlags(item.after.allow),channel.id)&&mayChangePermissions(channel.community_id,req.user.id,overrideFlags(item.before.deny),overrideFlags(item.after.deny),channel.id)
   for(const item of changes(db.prepare('SELECT role_id AS id,allow_json AS allow,deny_json AS deny FROM community_channel_overrides WHERE channel_id=?').all(channel.id),db.prepare('SELECT role_id AS id,allow_json AS allow,deny_json AS deny FROM community_category_overrides WHERE category_id=?').all(channel.category_id))){
     const role=db.prepare('SELECT * FROM community_roles WHERE id=? AND community_id=?').get(item.id,channel.community_id)
     if(role&&(!mayManageRole(channel.community_id,req.user.id,role)||!mayChange(item)))return res.status(403).json({error:'You cannot change these role permissions.'})
   }
   for(const item of changes(db.prepare('SELECT user_id AS id,allow_json AS allow,deny_json AS deny FROM community_channel_member_overrides WHERE channel_id=?').all(channel.id),db.prepare('SELECT user_id AS id,allow_json AS allow,deny_json AS deny FROM community_category_member_overrides WHERE category_id=?').all(channel.category_id))){
     const manageable=community.owner_id===req.user.id||item.id===req.user.id||!communityMembership(channel.community_id,item.id)||mayManageMember(community,req.user.id,item.id)
     if(!manageable||!mayChange(item))return res.status(403).json({error:'You cannot change these role permissions.'})
   }
   db.transaction(()=>{
     db.prepare('DELETE FROM community_channel_overrides WHERE channel_id=?').run(channel.id)
     db.prepare('DELETE FROM community_channel_member_overrides WHERE channel_id=?').run(channel.id)
     syncChannelWithCategory(channel.id,channel.category_id)
   })()
   auditCommunity(channel.community_id,req.user.id,'CHANNEL_PERMISSIONS_SYNC',channel.name)
   notifyCommunity(channel.community_id,{type:'communities-updated',communityId:channel.community_id})
   res.json(channelSyncState(channel))
 })

 registerMemberOverrides(app,{db,keepChannelsSynced,requireUser,can,denyPermission,communityMembership,mayManageMember,mayChangePermissions,cleanPermissions,overrideFlags,auditCommunity,notifyCommunity})

 app.get('/api/categories/:id/overrides',requireUser,(req,res)=>{
   const category=db.prepare('SELECT * FROM community_categories WHERE id=?').get(Number(req.params.id))
   if(!category||!can(category.community_id,req.user.id,'manageChannels')&&!can(category.community_id,req.user.id,'manageRoles'))return res.status(404).json({error:'Category not found.'})
   const overrides=db.prepare('SELECT role_id AS roleId,allow_json AS allowJson,deny_json AS denyJson FROM community_category_overrides WHERE category_id=?').all(category.id).map(row=>({roleId:row.roleId,allow:JSON.parse(row.allowJson||'{}'),deny:JSON.parse(row.denyJson||'{}')}))
   res.json({overrides})
 })

 app.put('/api/categories/:id/overrides/:roleId',requireUser,(req,res)=>{
   const category=db.prepare('SELECT * FROM community_categories WHERE id=?').get(Number(req.params.id)),roleId=Number(req.params.roleId)
   if(!category||!can(category.community_id,req.user.id,'manageChannels'))return denyPermission(res,'manageChannels')
   const overrideRole=db.prepare('SELECT * FROM community_roles WHERE id=? AND community_id=?').get(roleId,category.community_id)
   if(!overrideRole)return res.status(400).json({error:'Choose a valid role.'})
   // Only known permission names with a literal true/false are stored: the escalation check below compares literal true, while channel
   // resolution accepts any truthy value, so an unvalidated entry such as {"manageMessages":1} would pass the check and still apply.
   const allow=cleanPermissions(req.body.allow),deny=cleanPermissions(req.body.deny)
   const previous=db.prepare('SELECT allow_json,deny_json FROM community_category_overrides WHERE category_id=? AND role_id=?').get(category.id,roleId)
   if(!can(category.community_id,req.user.id,'manageRoles')||!mayManageRole(category.community_id,req.user.id,overrideRole)||!mayChangePermissions(category.community_id,req.user.id,overrideFlags(previous?.allow_json),allow)||!mayChangePermissions(category.community_id,req.user.id,overrideFlags(previous?.deny_json),deny))return res.status(403).json({error:'You cannot change these role permissions.'})
   keepChannelsSynced(category.id,()=>db.prepare('INSERT INTO community_category_overrides(category_id,role_id,allow_json,deny_json) VALUES(?,?,?,?) ON CONFLICT(category_id,role_id) DO UPDATE SET allow_json=excluded.allow_json,deny_json=excluded.deny_json').run(category.id,roleId,JSON.stringify(allow),JSON.stringify(deny)))
   auditCommunity(category.community_id,req.user.id,'CATEGORY_PERMISSIONS_UPDATE',category.name,String(roleId))
   notifyCommunity(category.community_id,{type:'communities-updated',communityId:category.community_id})
   res.status(204).end()
 })

 app.get('/api/channels/:id/overrides',requireUser,(req,res)=>{
   const channel=db.prepare('SELECT * FROM community_channels WHERE id=?').get(Number(req.params.id))
   if(!channel||!can(channel.community_id,req.user.id,'viewChannel',channel.id)||!can(channel.community_id,req.user.id,'manageChannels',channel.id)&&!can(channel.community_id,req.user.id,'manageRoles',channel.id))return res.status(404).json({error:'Channel not found.'})
   const overrides=db.prepare('SELECT role_id AS roleId,allow_json AS allowJson,deny_json AS denyJson FROM community_channel_overrides WHERE channel_id=?').all(channel.id).map(row=>({roleId:row.roleId,allow:JSON.parse(row.allowJson||'{}'),deny:JSON.parse(row.denyJson||'{}')}))
   res.json({overrides})
 })

 app.put('/api/channels/:id/overrides/:roleId',requireUser,(req,res)=>{
   const channel=db.prepare('SELECT * FROM community_channels WHERE id=?').get(Number(req.params.id)),roleId=Number(req.params.roleId)
   if(!channel||!can(channel.community_id,req.user.id,'manageChannels',channel.id))return denyPermission(res,'manageChannels')
   if(!db.prepare('SELECT 1 FROM community_roles WHERE id=? AND community_id=?').get(roleId,channel.community_id))return res.status(400).json({error:'Choose a valid role.'})
   // Validated like the category route above: known permission names with a literal true/false only.
   const allow=cleanPermissions(req.body.allow),deny=cleanPermissions(req.body.deny)
   const overrideRole=db.prepare('SELECT * FROM community_roles WHERE id=?').get(roleId),previous=db.prepare('SELECT allow_json,deny_json FROM community_channel_overrides WHERE channel_id=? AND role_id=?').get(channel.id,roleId)
   if(!can(channel.community_id,req.user.id,'manageRoles',channel.id)||!mayManageRole(channel.community_id,req.user.id,overrideRole)||!mayChangePermissions(channel.community_id,req.user.id,overrideFlags(previous?.allow_json),allow,channel.id)||!mayChangePermissions(channel.community_id,req.user.id,overrideFlags(previous?.deny_json),deny,channel.id))return res.status(403).json({error:'You cannot change these role permissions.'})
   db.prepare('INSERT INTO community_channel_overrides(channel_id,role_id,allow_json,deny_json) VALUES(?,?,?,?) ON CONFLICT(channel_id,role_id) DO UPDATE SET allow_json=excluded.allow_json,deny_json=excluded.deny_json').run(channel.id,roleId,JSON.stringify(allow),JSON.stringify(deny))
   auditCommunity(channel.community_id,req.user.id,'CHANNEL_PERMISSIONS_UPDATE',channel.name,String(roleId));notifyCommunity(channel.community_id,{type:'communities-updated',communityId:channel.community_id});res.status(204).end()
 })
}
