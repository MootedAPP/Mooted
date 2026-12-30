// The list of direct messages, and groups and their members.
import {usersBlocked} from '../block-policy.js';
import fs from 'node:fs';

export function registerDirectMessages({
 communityUploadDir,db,app,defaultSettings,friendIds,notifyUsers,notifyDm,dmMembership,profileFor,isDeletedProfile,isWebhookAccount,officialAccount,
 requireUser,storedMediaPath,communityIconUpload,compressCommunityImage,dmFolders,privateChats
}){
 app.get('/api/dms',requireUser,(req,res)=>{
   const memberships=db.prepare("SELECT conversation_id AS conversationId,last_read_message_id AS lastReadMessageId,muted,pinned_at AS pinnedAt FROM direct_conversation_members WHERE user_id=? AND hidden=0 AND request_state='accepted'").all(req.user.id)
   const memberQuery=db.prepare('SELECT u.id,u.is_bot,u.bot_verified,u.public_id,u.username,u.display_name,u.avatar_url,u.badges_json,u.status,u.custom_status,u.pronouns,u.created_at,u.settings_json FROM direct_conversation_members m JOIN users u ON u.id=m.user_id WHERE m.conversation_id=? ORDER BY m.joined_at,u.id')
   const conversationQuery=db.prepare('SELECT * FROM direct_conversations WHERE id=?')
   const lastQuery=db.prepare('SELECT dm.id,dm.content,dm.image_url AS imageUrl,dm.attachments_json AS attachmentsJson,dm.created_at AS createdAt,dm.user_id AS userId,u.display_name AS displayName FROM direct_messages dm JOIN users u ON u.id=dm.user_id WHERE dm.conversation_id=? ORDER BY dm.id DESC LIMIT 1')
   const unreadQuery=db.prepare('SELECT COUNT(*) AS count FROM direct_messages WHERE conversation_id=? AND id>? AND user_id<>?')
   const conversations=memberships.map(membership=>{const conversation=conversationQuery.get(membership.conversationId),members=memberQuery.all(membership.conversationId).map(row=>profileFor(row,req.user.id)),lastMessage=lastQuery.get(membership.conversationId)||null;return {id:conversation.id,name:conversation.name,avatarUrl:conversation.avatar_url||'',ownerId:conversation.owner_id,group:Boolean(conversation.is_group),notes:Boolean(conversation.is_notes),private:privateChats.describe(conversation),members,lastMessage,unreadCount:unreadQuery.get(conversation.id,membership.lastReadMessageId,req.user.id).count,muted:Boolean(membership.muted),pinnedAt:membership.pinnedAt,updatedAt:conversation.updated_at}}).sort((a,b)=>Number(Boolean(b.pinnedAt))-Number(Boolean(a.pinnedAt))||a.pinnedAt.localeCompare(b.pinnedAt)||new Date(b.lastMessage?.createdAt||b.updatedAt)-new Date(a.lastMessage?.createdAt||a.updatedAt))
   res.json({conversations,folders:dmFolders(req.user.id)})
 })

 app.post('/api/dms',requireUser,(req,res)=>{
   const requested=[...new Set((Array.isArray(req.body.userIds)?req.body.userIds:[req.body.userId]).map(Number).filter(id=>id&&id!==req.user.id))]
   if(requested.length>14)return res.status(400).json({error:'Groups can have up to 15 people, including you.'})
   const group=req.body.group===true||requested.length>1
   if(!group&&!requested.length)return res.status(400).json({error:'Choose at least one person.'})
   if(requested.some(id=>officialAccount.is(id))){const existing=group?null:officialAccount.conversationWith(req.user.id);if(!existing)return res.status(403).json({error:'You can’t message Mooted.'});db.prepare('UPDATE direct_conversation_members SET hidden=0 WHERE conversation_id=? AND user_id=?').run(existing,req.user.id);return res.json({id:existing})}
   const friends=new Set(friendIds(req.user.id)),sharedCommunity=db.prepare('SELECT 1 FROM community_members mine JOIN community_members theirs ON theirs.community_id=mine.community_id WHERE mine.user_id=? AND theirs.user_id=? LIMIT 1'),targetQuery=db.prepare('SELECT settings_json FROM users WHERE id=?')
   const pendingGroupInvites=new Set()
   for(const userId of requested){const target=targetQuery.get(userId);if(!target||isDeletedProfile(userId)||isWebhookAccount(userId))return res.status(404).json({error:'That person could not be found.'});const preferences={...defaultSettings,...JSON.parse(target.settings_json||'{}')};const privacy=preferences.directMessages;if(group&&preferences.groupInvites==='nobody')pendingGroupInvites.add(userId);if(!friends.has(userId)&&(privacy==='nobody'||privacy==='friends'||!sharedCommunity.get(req.user.id,userId)))return res.status(403).json({error:privacy==='nobody'?'This person is not accepting direct messages.':'You can only message this person if you share a community or are friends.'})}
   // A group must not put someone together with a person they blocked or who blocked them.
   if([req.user.id,...requested].some((id,index,all)=>all.slice(index+1).some(other=>usersBlocked(db,id,other))))return res.status(403).json({error:'This conversation cannot be created.'})
   // New groups must not reset the message-request allowance: wait while an earlier request to the same person is open or ignored, and limit group creation.
   if(group&&requested.some(id=>(!friends.has(id)||pendingGroupInvites.has(id))&&db.prepare("SELECT 1 FROM direct_conversation_members m JOIN direct_conversations c ON c.id=m.conversation_id WHERE c.owner_id=? AND m.user_id=? AND m.request_state IN ('pending','ignored') LIMIT 1").get(req.user.id,id)))return res.status(409).json({error:'Wait for your earlier message request to be accepted.'})
   if(group&&db.prepare("SELECT COUNT(*) AS n FROM direct_conversations WHERE owner_id=? AND is_group=1 AND datetime(created_at)>=datetime('now','-1 hour')").get(req.user.id).n>=20)return res.status(429).json({error:'You have created too many groups. Try again later.'})
   if(!group){const existing=db.prepare(`SELECT m.conversation_id AS id,m.request_state FROM direct_conversation_members m JOIN direct_conversations c ON c.id=m.conversation_id WHERE m.user_id=? AND c.is_group=0 AND (SELECT COUNT(*) FROM direct_conversation_members x WHERE x.conversation_id=m.conversation_id)=2 AND EXISTS(SELECT 1 FROM direct_conversation_members y WHERE y.conversation_id=m.conversation_id AND y.user_id=?) LIMIT 1`).get(req.user.id,requested[0]);if(existing){if(friends.has(requested[0]))db.prepare("UPDATE direct_conversation_members SET request_state='accepted',hidden=0 WHERE conversation_id=?").run(existing.id);if(existing.request_state==='pending'&&!friends.has(requested[0]))return res.status(409).json({error:'Accept this message request first.',requestId:existing.id});if(existing.request_state!=='accepted'&&!friends.has(requested[0]))return res.status(409).json({error:'You previously declined this message request.'});db.prepare('UPDATE direct_conversation_members SET hidden=0 WHERE conversation_id=? AND user_id=?').run(existing.id,req.user.id);return res.json({id:existing.id})}}
   const name=(String(req.body.name||'').trim()||(group&&!requested.length?(req.user.display_name||req.user.username)+"'s group":'')).slice(0,50)
   const create=db.transaction(()=>{const result=db.prepare('INSERT INTO direct_conversations(name,owner_id,is_group) VALUES(?,?,?)').run(name,req.user.id,group?1:0),id=Number(result.lastInsertRowid),insert=db.prepare('INSERT INTO direct_conversation_members(conversation_id,user_id) VALUES(?,?)');insert.run(id,req.user.id);for(const userId of requested){insert.run(id,userId);if(!friends.has(userId)||pendingGroupInvites.has(userId))db.prepare("UPDATE direct_conversation_members SET request_state='pending' WHERE conversation_id=? AND user_id=?").run(id,userId)}return id}),id=create();notifyDm(id);res.status(201).json({id})
 })

 app.post('/api/dms/:id/avatar',requireUser,(req,res)=>communityIconUpload.single('avatar')(req,res,async error=>{
   const id=Number(req.params.id),conversation=db.prepare('SELECT owner_id,is_group FROM direct_conversations WHERE id=?').get(id)
   if(error||!req.file)return res.status(error?.code==='LIMIT_FILE_SIZE'?413:400).json({error:'Choose a JPG, PNG, WebP, or GIF image no larger than 3 MB.'})
   if(!conversation||!conversation.is_group||!dmMembership(id,req.user.id)){fs.rm(req.file.path,{force:true},()=>{});return res.status(403).json({error:'Only group members can change its picture.'})}
   try{const compressed=await compressCommunityImage(req.file),avatarUrl=`/community-uploads/${compressed.filename}`,previous=db.prepare('SELECT avatar_url FROM direct_conversations WHERE id=?').get(id)?.avatar_url;db.prepare('UPDATE direct_conversations SET avatar_url=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(avatarUrl,id);if(previous?.startsWith('/community-uploads/'))fs.rm(storedMediaPath(communityUploadDir,previous),{force:true},()=>{});notifyDm(id);res.json({avatarUrl})}catch(uploadError){if(req.file)fs.rm(req.file.path,{force:true},()=>{});console.error(uploadError);res.status(500).json({error:'Could not process that group picture.'})}
 }))

 app.delete('/api/dms/:id/avatar',requireUser,(req,res)=>{
   const id=Number(req.params.id),conversation=db.prepare('SELECT is_group,avatar_url FROM direct_conversations WHERE id=?').get(id)
   if(!conversation||!conversation.is_group||!dmMembership(id,req.user.id))return res.status(403).json({error:'Only group members can change its picture.'})
   db.prepare("UPDATE direct_conversations SET avatar_url='',updated_at=CURRENT_TIMESTAMP WHERE id=?").run(id)
   if(conversation.avatar_url?.startsWith('/community-uploads/'))fs.rm(storedMediaPath(communityUploadDir,conversation.avatar_url),{force:true},()=>{})
   notifyDm(id);res.status(204).end()
 })
 app.patch('/api/dms/:id',requireUser,(req,res)=>{
   const id=Number(req.params.id),membership=dmMembership(id,req.user.id);if(!membership)return res.status(404).json({error:'Conversation not found.'})
   let changed=false
   if(req.body.read===true){const latest=db.prepare('SELECT COALESCE(MAX(id),0) AS id FROM direct_messages WHERE conversation_id=?').get(id).id;const requested=req.body.lastReadMessageId===undefined?latest:req.body.lastReadMessageId;if(!Number.isSafeInteger(requested)||requested<0)return res.status(400).json({error:'Invalid message read position.'});const position=Math.max(membership.last_read_message_id,Math.min(requested,latest));if(position>membership.last_read_message_id){db.prepare('UPDATE direct_conversation_members SET last_read_message_id=? WHERE conversation_id=? AND user_id=?').run(position,id,req.user.id);notifyUsers([req.user.id],{type:'dms-read',conversationId:id})}}
   if(req.body.muted!==undefined){db.prepare('UPDATE direct_conversation_members SET muted=? WHERE conversation_id=? AND user_id=?').run(req.body.muted?1:0,id,req.user.id);changed=true}
   if(req.body.pinned!==undefined){if(typeof req.body.pinned!=='boolean')return res.status(400).json({error:'Choose whether to pin this conversation.'});if(req.body.pinned!==Boolean(membership.pinned_at)){db.prepare('UPDATE direct_conversation_members SET pinned_at=? WHERE conversation_id=? AND user_id=?').run(req.body.pinned?new Date().toISOString():'',id,req.user.id);notifyUsers([req.user.id],{type:'dms-updated'})}}
   if(req.body.name!==undefined){const conversation=db.prepare('SELECT is_group FROM direct_conversations WHERE id=?').get(id);if(!conversation?.is_group)return res.status(403).json({error:'Only group conversations can be renamed.'});db.prepare('UPDATE direct_conversations SET name=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(String(req.body.name).trim().slice(0,50),id);changed=true}
   if(changed)notifyDm(id);res.status(204).end()
 })

 app.post('/api/dms/:id/owner',requireUser,(req,res)=>{
   const id=Number(req.params.id),targetId=Number(req.body.userId),conversation=db.prepare('SELECT owner_id,is_group FROM direct_conversations WHERE id=?').get(id)
   if(!conversation||!dmMembership(id,req.user.id))return res.status(404).json({error:'Group not found.'})
   if(!conversation.is_group||conversation.owner_id!==req.user.id)return res.status(403).json({error:'Only the group owner can transfer ownership.'})
   if(targetId===req.user.id||!dmMembership(id,targetId))return res.status(400).json({error:'Choose another group member.'})
   db.prepare('UPDATE direct_conversations SET owner_id=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(targetId,id);notifyDm(id);res.status(204).end()
 })

 app.post('/api/dms/:id/members',requireUser,(req,res)=>{
   const id=Number(req.params.id),targetId=Number(req.body.userId),conversation=db.prepare('SELECT is_group FROM direct_conversations WHERE id=?').get(id)
   if(!conversation||!conversation.is_group||!dmMembership(id,req.user.id))return res.status(404).json({error:'Group not found.'})
   if(!targetId||targetId===req.user.id||isDeletedProfile(targetId)||isWebhookAccount(targetId)||officialAccount.is(targetId)||!db.prepare('SELECT 1 FROM users WHERE id=?').get(targetId))return res.status(400).json({error:'Choose a valid person.'})
   if(dmMembership(id,targetId))return res.status(409).json({error:'That person is already in this group.'})
   const count=db.prepare('SELECT COUNT(*) AS count FROM direct_conversation_members WHERE conversation_id=?').get(id).count
   if(count>=15)return res.status(409).json({error:'Groups can have up to 15 people, including you.'})
   const friends=new Set(friendIds(req.user.id));if(!friends.has(targetId))return res.status(403).json({error:'You can only invite your friends.'})
   if(db.prepare('SELECT user_id FROM direct_conversation_members WHERE conversation_id=?').all(id).some(member=>usersBlocked(db,member.user_id,targetId)))return res.status(403).json({error:'This person cannot be added to this group.'})
   const privacy=db.prepare('SELECT settings_json FROM users WHERE id=?').get(targetId)
   const requestState=JSON.parse(privacy.settings_json||'{}').groupInvites==='nobody'?'pending':'accepted'
   db.prepare('INSERT INTO direct_conversation_members(conversation_id,user_id,request_state) VALUES(?,?,?)').run(id,targetId,requestState);db.prepare('UPDATE direct_conversations SET updated_at=CURRENT_TIMESTAMP WHERE id=?').run(id);notifyDm(id);notifyUsers([targetId],{type:'dms-updated'});res.status(201).end()
 })

 app.delete('/api/dms/:id/members/:userId',requireUser,(req,res)=>{
   const id=Number(req.params.id),targetId=Number(req.params.userId),conversation=db.prepare('SELECT owner_id,is_group FROM direct_conversations WHERE id=?').get(id)
   if(!conversation||!conversation.is_group||!dmMembership(id,req.user.id)||conversation.owner_id!==req.user.id)return res.status(403).json({error:'Only the group owner can remove members.'})
   if(targetId===req.user.id)return res.status(400).json({error:'Use Leave group to leave.'})
   if(!dmMembership(id,targetId))return res.status(404).json({error:'Member not found.'})
   db.prepare('DELETE FROM direct_conversation_members WHERE conversation_id=? AND user_id=?').run(id,targetId);notifyDm(id);notifyUsers([targetId],{type:'dms-updated'});res.status(204).end()
 })

 app.delete('/api/dms/:id',requireUser,(req,res)=>{const id=Number(req.params.id),conversation=db.prepare('SELECT owner_id,is_group FROM direct_conversations WHERE id=?').get(id);if(!conversation||!dmMembership(id,req.user.id))return res.status(404).end();if(conversation.is_group){const remaining=db.prepare('SELECT user_id AS id FROM direct_conversation_members WHERE conversation_id=? AND user_id<>? ORDER BY joined_at,user_id').all(id,req.user.id);db.transaction(()=>{db.prepare('DELETE FROM direct_conversation_members WHERE conversation_id=? AND user_id=?').run(id,req.user.id);if(!remaining.length)db.prepare('DELETE FROM direct_conversations WHERE id=?').run(id);else if(conversation.owner_id===req.user.id)db.prepare('UPDATE direct_conversations SET owner_id=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(remaining[0].id,id)})();if(remaining.length)notifyDm(id);notifyUsers([req.user.id],{type:'dms-updated'});return res.status(204).end()}db.prepare("UPDATE direct_conversation_members SET hidden=1,pinned_at='' WHERE conversation_id=? AND user_id=?").run(id,req.user.id);notifyDm(id);res.status(204).end()})
}
