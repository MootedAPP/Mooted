// Changing, ordering and deleting channels, and moving people between voice channels.
import {keepInnerPlaces,copyCategoryPermissions} from '../category-tree.js';
import {securityEvent} from '../security-log.js';
import {CHANNEL_ICONS_ENABLED} from '../features.js';
import fs from 'node:fs';

export function registerChannelSettings({
 communityUploadDir,db,app,normalize,voicePeers,voiceRooms,leaveVoicePeer,evictVoice,requireUser,can,mayManageMember,syncChannelWithCategory,
 memberActions,denyPermission,storedMediaPath,communityIconUpload,compressCommunityImage,notifyCommunity,auditCommunity
}){
 app.patch('/api/channels/:id',requireUser,(req,res)=>{
   const channel=db.prepare('SELECT ch.*,c.owner_id FROM community_channels ch JOIN communities c ON c.id=ch.community_id WHERE ch.id=?').get(Number(req.params.id))
   if(!channel||!can(channel.community_id,req.user.id,'manageChannels',channel.id))return denyPermission(res,'manageChannels')
   const name=normalize(req.body.name??channel.name),topic=String(req.body.topic??channel.topic).trim().slice(0,1024),slowmode=Math.max(0,Math.min(21600,Number(req.body.slowmode??channel.slowmode)||0)),mature=Number(Boolean(req.body.mature??channel.mature)),announcement=channel.kind==='text'?Number(Boolean(req.body.announcement??channel.announcement)):0,categoryId=req.body.categoryId===undefined?channel.category_id:(Number(req.body.categoryId)||null),voiceUserLimit=Math.max(0,Math.min(99,Number(req.body.voiceUserLimit??channel.voice_user_limit)||0)),voiceBitrate=Math.max(32,Math.min(384,Number(req.body.voiceBitrate??channel.voice_bitrate)||96)),linkUrl=channel.kind==='link'?normalize(req.body.linkUrl??channel.link_url):channel.link_url
   if(!name||name.length>100)return res.status(400).json({error:'Enter a valid channel name.'})
   if(channel.kind==='link'&&!/^https?:\/\//i.test(linkUrl))return res.status(400).json({error:'Link channels require a valid http or https URL.'})
   if(categoryId&&!db.prepare('SELECT 1 FROM community_categories WHERE id=? AND community_id=?').get(categoryId,channel.community_id))return res.status(400).json({error:'Choose a category in this server.'})
   const communitySettings=JSON.parse(db.prepare('SELECT settings_json FROM communities WHERE id=?').get(channel.community_id)?.settings_json||'{}')
   if(announcement&&Number(communitySettings.rulesChannelId)===channel.id)return res.status(400).json({error:'Rules channels cannot be made into announcement channels.'})
   db.prepare('UPDATE community_channels SET name=?,topic=?,slowmode=?,mature=?,announcement=?,category_id=?,voice_user_limit=?,voice_bitrate=?,link_url=? WHERE id=?').run(name,topic,slowmode,mature,announcement,categoryId,voiceUserLimit,voiceBitrate,linkUrl,channel.id)
   auditCommunity(channel.community_id,req.user.id,'CHANNEL_UPDATE',name)
   notifyCommunity(channel.community_id,{type:'communities-updated',communityId:channel.community_id});res.status(204).end()
 })

 app.put('/api/communities/:id/channels/reorder',requireUser,(req,res)=>{
   const communityId=Number(req.params.id)
   if(!can(communityId,req.user.id,'manageChannels'))return denyPermission(res,'manageChannels')
   const orderedIds=Array.isArray(req.body.orderedIds)?req.body.orderedIds.map(Number).filter(Number.isFinite):[]
   const categoryId=Number(req.body.categoryId)||null
   if(categoryId&&!db.prepare('SELECT 1 FROM community_categories WHERE id=? AND community_id=?').get(categoryId,communityId))return res.status(400).json({error:'Choose a category in this server.'})
   const draggedId=Number(req.body.draggedId)
   const valid=db.prepare('SELECT id FROM community_channels WHERE community_id=?').all(communityId).map(row=>row.id)
   if(!draggedId||!valid.includes(draggedId)||orderedIds.some(id=>!valid.includes(id)))return res.status(400).json({error:'Invalid channel order.'})
   keepInnerPlaces(db,communityId,()=>{
     db.prepare('UPDATE community_channels SET category_id=? WHERE id=? AND community_id=?').run(categoryId,draggedId,communityId)
     const update=db.prepare('UPDATE community_channels SET position=? WHERE id=? AND community_id=?')
     orderedIds.forEach((id,index)=>update.run(index,id,communityId))
   })
   notifyCommunity(communityId,{type:'communities-updated',communityId});res.status(204).end()
 })

 app.post('/api/voice/move',requireUser,memberActions.moveVoice=(req,res)=>{
   const targetPeer=voicePeers.get(String(req.body.peerId||'')),targetChannel=db.prepare("SELECT id,community_id AS communityId,name FROM community_channels WHERE id=? AND kind='voice'").get(Number(req.body.channelId))
   if(!targetPeer||!targetChannel||targetPeer.communityId!==targetChannel.communityId)return res.status(404).json({error:'Voice member or channel not found.'})
   if(!can(targetChannel.communityId,req.user.id,'moveMembers',targetPeer.channelId)||!can(targetChannel.communityId,req.user.id,'moveMembers',targetChannel.id))return denyPermission(res,'moveMembers')
   // Moving someone else needs a higher role, and the member must be allowed to connect to the destination.
   if(targetPeer.userId!==req.user.id&&!mayManageMember(db.prepare('SELECT * FROM communities WHERE id=?').get(targetChannel.communityId),req.user.id,targetPeer.userId))return res.status(403).json({error:'You cannot move this member.'})
   if(!can(targetChannel.communityId,targetPeer.userId,'connect',targetChannel.id))return res.status(403).json({error:'That member cannot join this voice channel.'})
   if(targetPeer.socket.readyState!==1)return res.status(409).json({error:'That member is no longer connected.'})
   if(targetPeer.channelId===targetChannel.id)return res.status(204).end()
   const room=voiceRooms.get(targetChannel.id),limit=db.prepare('SELECT voice_user_limit AS value FROM community_channels WHERE id=?').get(targetChannel.id)?.value||0
   if(limit>0&&(room?.size||0)>=limit)return res.status(409).json({error:'That voice channel is full.'})
   targetPeer.socket.send(JSON.stringify({type:'voice-force-state',action:'move',channelId:targetChannel.id,channelName:targetChannel.name}))
   // The server takes the member out of the old room itself; the notice lets their client join the new one.
   leaveVoicePeer(targetPeer.socket);securityEvent('voice-evicted',{userId:targetPeer.userId,communityId:targetPeer.communityId,channelId:targetPeer.channelId,reason:'moved',actorId:req.user.id})
   res.status(204).end()
 })

 app.delete('/api/channels/:id',requireUser,(req,res)=>{
   const channel=db.prepare('SELECT ch.*,c.owner_id FROM community_channels ch JOIN communities c ON c.id=ch.community_id WHERE ch.id=?').get(Number(req.params.id))
   if(!channel||!can(channel.community_id,req.user.id,'manageChannels',channel.id))return denyPermission(res,'manageChannels')
   if(channel.kind==='text'&&db.prepare("SELECT COUNT(*) AS count FROM community_channels WHERE community_id=? AND kind='text'").get(channel.community_id).count<=1)return res.status(400).json({error:'A community must keep at least one text channel.'})
   db.prepare('DELETE FROM community_channels WHERE id=?').run(channel.id);evictVoice(channel.community_id,null,channel.id,'channel-deleted');auditCommunity(channel.community_id,req.user.id,'CHANNEL_DELETE',channel.name);notifyCommunity(channel.community_id,{type:'communities-updated',communityId:channel.community_id});res.status(204).end()
 })

 app.post('/api/channels/:id/icon',requireUser,(req,res)=>{
   if(!CHANNEL_ICONS_ENABLED)return res.status(404).json({error:'Custom channel icons are not available.'})
  const channel=db.prepare('SELECT * FROM community_channels WHERE id=?').get(Number(req.params.id));
  if(!channel||!can(channel.community_id,req.user.id,'manageChannels',channel.id))return denyPermission(res,'manageChannels');
  communityIconUpload.single('icon')(req,res,async error=>{
   if(error||!req.file)return res.status(error?.code==='LIMIT_FILE_SIZE'?413:400).json({error:'Choose a PNG, JPG, WebP or GIF up to 3 MB.'});
   try{const image=await compressCommunityImage(req.file),iconUrl='/community-uploads/'+image.filename;db.prepare('UPDATE community_channels SET icon_url=? WHERE id=?').run(iconUrl,channel.id);if(channel.icon_url?.startsWith('/community-uploads/'))fs.rm(storedMediaPath(communityUploadDir,channel.icon_url),{force:true},()=>{});notifyCommunity(channel.community_id,{type:'communities-updated',communityId:channel.community_id});res.json({iconUrl})}catch{fs.rm(req.file.path,{force:true},()=>{});res.status(400).json({error:'That image could not be processed.'})}
  });
 });
 app.delete('/api/channels/:id/icon',requireUser,(req,res)=>{
  const channel=db.prepare('SELECT * FROM community_channels WHERE id=?').get(Number(req.params.id));if(!channel||!can(channel.community_id,req.user.id,'manageChannels',channel.id))return denyPermission(res,'manageChannels');db.prepare("UPDATE community_channels SET icon_url='' WHERE id=?").run(channel.id);if(channel.icon_url?.startsWith('/community-uploads/'))fs.rm(storedMediaPath(communityUploadDir,channel.icon_url),{force:true},()=>{});notifyCommunity(channel.community_id,{type:'communities-updated',communityId:channel.community_id});res.json({iconUrl:''});
 });

 // Category permission overwrites. Channels that match their category follow every change to it; a channel with permissions of its own
 // keeps them until someone presses "Sync now".
 const truthyKeys=json=>Object.entries(typeof json==='string'?JSON.parse(json||'{}'):json||{}).filter(([,value])=>Boolean(value)).map(([key])=>key).sort()
 const overwriteSignature=rows=>rows.map(row=>({id:String(row.id),allow:truthyKeys(row.allow),deny:truthyKeys(row.deny)})).filter(row=>row.allow.length||row.deny.length).sort((a,b)=>a.id.localeCompare(b.id)).map(row=>`${row.id}:${row.allow.join(',')}|${row.deny.join(',')}`).join(';')
 const channelSyncState=channel=>{
   if(!channel?.category_id)return {category:null,synced:false}
   const category=db.prepare('SELECT id,name FROM community_categories WHERE id=? AND community_id=?').get(channel.category_id,channel.community_id)
   if(!category)return {category:null,synced:false}
   const channelRoles=overwriteSignature(db.prepare('SELECT role_id AS id,allow_json AS allow,deny_json AS deny FROM community_channel_overrides WHERE channel_id=?').all(channel.id))
   const categoryRoles=overwriteSignature(db.prepare('SELECT role_id AS id,allow_json AS allow,deny_json AS deny FROM community_category_overrides WHERE category_id=?').all(category.id))
   const channelMembers=overwriteSignature(db.prepare('SELECT user_id AS id,allow_json AS allow,deny_json AS deny FROM community_channel_member_overrides WHERE channel_id=?').all(channel.id))
   const categoryMembers=overwriteSignature(db.prepare('SELECT user_id AS id,allow_json AS allow,deny_json AS deny FROM community_category_member_overrides WHERE category_id=?').all(category.id))
   return {category:{id:category.id,name:category.name},synced:channelRoles===categoryRoles&&channelMembers===categoryMembers}
 }

 // Runs a write to a category's overwrites and copies the result to the channels that matched it before the write.
 // Categories inside it that matched follow too, and so do their channels.
 const categorySignature=id=>[['community_category_overrides','role_id'],['community_category_member_overrides','user_id']].map(([table,key])=>overwriteSignature(db.prepare(`SELECT ${key} AS id,allow_json AS allow,deny_json AS deny FROM ${table} WHERE category_id=?`).all(Number(id)))).join('|')
 const keepChannelsSynced=(categoryId,write)=>db.transaction(()=>{
   const inner=db.prepare('SELECT id FROM community_categories WHERE parent_id=?').all(Number(categoryId)).map(row=>row.id).filter(id=>categorySignature(id)===categorySignature(categoryId))
   const synced=db.prepare('SELECT id,community_id,category_id FROM community_channels WHERE category_id=?').all(Number(categoryId)).filter(channel=>channelSyncState(channel).synced)
   const result=write()
   for(const channel of synced){
     db.prepare('DELETE FROM community_channel_overrides WHERE channel_id=?').run(channel.id)
     db.prepare('DELETE FROM community_channel_member_overrides WHERE channel_id=?').run(channel.id)
     syncChannelWithCategory(channel.id,channel.category_id)
   }
   for(const id of inner)keepChannelsSynced(id,()=>copyCategoryPermissions(db,Number(categoryId),id))
   return result
 })()
 return {channelSyncState,truthyKeys,keepChannelsSynced};
}
