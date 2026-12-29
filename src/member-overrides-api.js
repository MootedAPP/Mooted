// Channel and category permissions for one person. They were already stored and applied (last, on top of every role), but could only be
// created by the server itself or a bot. The checks match the role versions of these routes in server.js.
export function registerMemberOverrides(app,{db,keepChannelsSynced,requireUser,can,denyPermission,communityMembership,mayManageMember,mayChangePermissions,cleanPermissions,overrideFlags,auditCommunity,notifyCommunity}){
 const scopes=[
  {path:'channels',table:'community_channels',overrides:'community_channel_member_overrides',key:'channel_id',action:'CHANNEL_PERMISSIONS_UPDATE',missing:'Channel not found.'},
  {path:'categories',table:'community_categories',overrides:'community_category_member_overrides',key:'category_id',action:'CATEGORY_PERMISSIONS_UPDATE',missing:'Category not found.'},
 ]
 for(const scope of scopes){
  const find=id=>db.prepare(`SELECT * FROM ${scope.table} WHERE id=?`).get(Number(id)),channelOf=item=>scope.path==='channels'?item.id:null
  app.get(`/api/${scope.path}/:id/member-overrides`,requireUser,(req,res)=>{
   const item=find(req.params.id),channelId=item&&channelOf(item)
   if(!item||channelId&&!can(item.community_id,req.user.id,'viewChannel',channelId)||!can(item.community_id,req.user.id,'manageChannels',channelId)&&!can(item.community_id,req.user.id,'manageRoles',channelId))return res.status(404).json({error:scope.missing})
   res.json({overrides:db.prepare(`SELECT user_id AS userId,allow_json AS allowJson,deny_json AS denyJson FROM ${scope.overrides} WHERE ${scope.key}=?`).all(item.id).map(row=>({userId:row.userId,allow:JSON.parse(row.allowJson||'{}'),deny:JSON.parse(row.denyJson||'{}')}))})
  })
  app.put(`/api/${scope.path}/:id/member-overrides/:userId`,requireUser,(req,res)=>{
   const item=find(req.params.id),channelId=item&&channelOf(item),userId=Number(req.params.userId)
   if(!item||!can(item.community_id,req.user.id,'manageChannels',channelId))return denyPermission(res,'manageChannels')
   if(!communityMembership(item.community_id,userId))return res.status(400).json({error:'Choose a member of this server.'})
   const community=db.prepare('SELECT * FROM communities WHERE id=?').get(item.community_id),allow=cleanPermissions(req.body?.allow),deny=cleanPermissions(req.body?.deny)
   const previous=db.prepare(`SELECT allow_json,deny_json FROM ${scope.overrides} WHERE ${scope.key}=? AND user_id=?`).get(item.id,userId)
   const manageable=community.owner_id===req.user.id||userId===req.user.id||mayManageMember(community,req.user.id,userId)
   if(!can(item.community_id,req.user.id,'manageRoles',channelId)||!manageable||!mayChangePermissions(item.community_id,req.user.id,overrideFlags(previous?.allow_json),allow,channelId)||!mayChangePermissions(item.community_id,req.user.id,overrideFlags(previous?.deny_json),deny,channelId))return res.status(403).json({error:"You cannot change this member's permissions."})
   // An entry without any setting does nothing, so it is removed rather than kept.
   const write=()=>{if(Object.values(allow).some(Boolean)||Object.values(deny).some(Boolean))db.prepare(`INSERT INTO ${scope.overrides}(${scope.key},user_id,allow_json,deny_json) VALUES(?,?,?,?) ON CONFLICT(${scope.key},user_id) DO UPDATE SET allow_json=excluded.allow_json,deny_json=excluded.deny_json`).run(item.id,userId,JSON.stringify(allow),JSON.stringify(deny))
   else db.prepare(`DELETE FROM ${scope.overrides} WHERE ${scope.key}=? AND user_id=?`).run(item.id,userId)}
   if(channelId)write();else keepChannelsSynced(item.id,write)
   auditCommunity(item.community_id,req.user.id,scope.action,item.name,`member ${userId}`)
   notifyCommunity(item.community_id,{type:'communities-updated',communityId:item.community_id});res.status(204).end()
  })
 }
}
