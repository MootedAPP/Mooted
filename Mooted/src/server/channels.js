// Categories, and making and copying channels.
import {nestingProblem,copyCategoryPermissions,arrangeCategory} from '../category-tree.js';

export function registerChannels({
 db,uniquePublicId,app,normalize,requireUser,communityMembership,can,mayManageRole,syncChannelWithCategory,denyPermission,notifyCommunity,auditCommunity
}){
 app.post('/api/communities/:id/categories',requireUser,(req,res)=>{
   const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id)),name=normalize(req.body.name)
   if(!community||!can(community.id,req.user.id,'manageChannels'))return denyPermission(res,'manageChannels')
   if(name.length<1||name.length>100)return res.status(400).json({error:'Category names must be 1–100 characters.'})
   const parentId=Number(req.body.parentId)||null,problem=nestingProblem(db,community.id,null,parentId)
   if(problem)return res.status(400).json({error:problem})
   const position=(db.prepare('SELECT COALESCE(MAX(position),-1)+1 AS value FROM community_categories WHERE community_id=?').get(community.id).value)
   // Private: hidden from @everyone, open to its creator and to the chosen roles. Channels made inside start with the same settings.
   const everyone=req.body.private===true?db.prepare("SELECT id FROM community_roles WHERE community_id=? AND name='@everyone'").get(community.id):null
   const roles=[...new Set(everyone&&Array.isArray(req.body.roleIds)?req.body.roleIds.map(Number):[])].filter(id=>id!==everyone.id).map(id=>db.prepare('SELECT * FROM community_roles WHERE id=? AND community_id=?').get(id,community.id))
   if(roles.some(role=>!role))return res.status(400).json({error:'Choose a valid role.'})
   if(roles.length&&(!can(community.id,req.user.id,'manageRoles')||!can(community.id,req.user.id,'viewChannel')||roles.some(role=>!mayManageRole(community.id,req.user.id,role))))return res.status(403).json({error:'You cannot change these role permissions.'})
   const result=db.transaction(()=>{
     const created=db.prepare('INSERT INTO community_categories(community_id,name,position) VALUES(?,?,?)').run(community.id,name,position),view=JSON.stringify({viewChannel:true})
     // Inside another category it starts with that one's permissions, unless it was made private with its own.
     if(parentId){db.prepare('UPDATE community_categories SET parent_id=? WHERE id=?').run(parentId,created.lastInsertRowid);if(!everyone)copyCategoryPermissions(db,parentId,Number(created.lastInsertRowid))}
     if(everyone){
       const override=db.prepare('INSERT INTO community_category_overrides(category_id,role_id,allow_json,deny_json) VALUES(?,?,?,?)')
       override.run(created.lastInsertRowid,everyone.id,'{}',view);for(const role of roles)override.run(created.lastInsertRowid,role.id,view,'{}')
       db.prepare('INSERT INTO community_category_member_overrides(category_id,user_id,allow_json,deny_json) VALUES(?,?,?,?)').run(created.lastInsertRowid,req.user.id,view,'{}')
     }
     return created
   })()
   auditCommunity(community.id,req.user.id,'CATEGORY_CREATE',name)
   notifyCommunity(community.id,{type:'communities-updated',communityId:community.id});res.status(201).json({id:Number(result.lastInsertRowid),name,position,parentId})
 })

 app.patch('/api/categories/:id',requireUser,(req,res)=>{
   const category=db.prepare('SELECT * FROM community_categories WHERE id=?').get(Number(req.params.id)),name=normalize(req.body.name??category?.name)
   if(!category||!can(category.community_id,req.user.id,'manageChannels'))return denyPermission(res,'manageChannels')
   if(!name||name.length>100)return res.status(400).json({error:'Enter a valid category name.'})
   const parentId=req.body.parentId===undefined?category.parent_id:Number(req.body.parentId)||null,problem=parentId===category.parent_id?'':nestingProblem(db,category.community_id,category.id,parentId)
   if(problem)return res.status(400).json({error:problem})
   db.prepare('UPDATE community_categories SET name=?,parent_id=?,inner_position=? WHERE id=?').run(name,parentId,parentId===category.parent_id?category.inner_position:null,category.id);auditCommunity(category.community_id,req.user.id,'CATEGORY_UPDATE',name);notifyCommunity(category.community_id,{type:'communities-updated',communityId:category.community_id});res.status(204).end()
 })

 app.put('/api/communities/:id/categories/reorder',requireUser,(req,res)=>{
   const communityId=Number(req.params.id)
   if(!can(communityId,req.user.id,'manageChannels'))return denyPermission(res,'manageChannels')
   const orderedIds=Array.isArray(req.body.orderedIds)?req.body.orderedIds.map(Number).filter(Number.isFinite):[]
   const valid=db.prepare('SELECT id FROM community_categories WHERE community_id=?').all(communityId).map(row=>row.id)
   if(orderedIds.length!==valid.length||orderedIds.some(id=>!valid.includes(id)))return res.status(400).json({error:'Invalid category order.'})
   const update=db.prepare('UPDATE community_categories SET position=? WHERE id=? AND community_id=?')
   db.transaction(()=>orderedIds.forEach((id,index)=>update.run(index,id,communityId)))()
   notifyCommunity(communityId,{type:'communities-updated',communityId});res.status(204).end()
 })

 // The shared order of a category's channels and the categories inside it. Dragging something in from elsewhere uses it too.
 app.put('/api/categories/:id/order',requireUser,(req,res)=>{
   const category=db.prepare('SELECT * FROM community_categories WHERE id=?').get(Number(req.params.id))
   if(!category||!can(category.community_id,req.user.id,'manageChannels'))return denyPermission(res,'manageChannels')
   const problem=arrangeCategory(db,category,req.body.items)
   if(problem)return res.status(400).json({error:problem})
   notifyCommunity(category.community_id,{type:'communities-updated',communityId:category.community_id});res.status(204).end()
 })

 app.delete('/api/categories/:id',requireUser,(req,res)=>{
   const category=db.prepare('SELECT * FROM community_categories WHERE id=?').get(Number(req.params.id))
   if(!category||!can(category.community_id,req.user.id,'manageChannels'))return denyPermission(res,'manageChannels')
   db.transaction(()=>{db.prepare('UPDATE community_channels SET category_id=NULL WHERE category_id=?').run(category.id);db.prepare('DELETE FROM community_categories WHERE id=?').run(category.id)})();auditCommunity(category.community_id,req.user.id,'CATEGORY_DELETE',category.name);notifyCommunity(category.community_id,{type:'communities-updated',communityId:category.community_id});res.status(204).end()
 })

 app.post('/api/communities/:id/channels',requireUser,(req,res)=>{
   const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id)),name=normalize(req.body.name),requestedKind=normalize(req.body.kind||'text'),kind=({announcement:'text',stage:'voice',media:'forum'})[requestedKind]||requestedKind,announcement=Number(requestedKind==='announcement'||Boolean(req.body.announcement)),stage=Number(requestedKind==='stage'),media=Number(requestedKind==='media')
   if(!community||!can(community.id,req.user.id,'manageChannels'))return denyPermission(res,'manageChannels')
   if(name.length<1||name.length>100||!['text','voice','link','forum'].includes(kind))return res.status(400).json({error:'Enter a valid channel name and type.'})
   const linkUrl=kind==='link'?normalize(req.body.linkUrl):''
   if(kind==='link'&&!/^https?:\/\//i.test(linkUrl))return res.status(400).json({error:'Link channels require a valid http or https URL.'})
   const categoryId=Number(req.body.categoryId)||null,position=db.prepare('SELECT COALESCE(MAX(position),-1)+1 AS value FROM community_channels WHERE community_id=?').get(community.id).value
   // A channel can only be placed in a category of its own community; the same check guards moving a channel below.
   if(categoryId&&!db.prepare('SELECT 1 FROM community_categories WHERE id=? AND community_id=?').get(categoryId,community.id))return res.status(400).json({error:'Choose a category in this server.'})
   const publicId=uniquePublicId('community_channels')
   const result=db.prepare('INSERT INTO community_channels(public_id,community_id,name,kind,position,category_id,link_url,announcement,stage,media) VALUES(?,?,?,?,?,?,?,?,?,?)').run(publicId,community.id,name,kind,position,categoryId,linkUrl,announcement,stage,media)
   if(kind==='forum')db.prepare('INSERT INTO community_forum_settings(channel_id) VALUES(?)').run(result.lastInsertRowid)
   if(categoryId)syncChannelWithCategory(Number(result.lastInsertRowid),categoryId)
   // Private: hide from @everyone; the creator keeps access through a member override.
   if(req.body.private===true){const everyone=db.prepare("SELECT id FROM community_roles WHERE community_id=? AND name='@everyone'").get(community.id);if(everyone){db.prepare('INSERT INTO community_channel_overrides(channel_id,role_id,allow_json,deny_json) VALUES(?,?,?,?) ON CONFLICT(channel_id,role_id) DO UPDATE SET deny_json=excluded.deny_json').run(Number(result.lastInsertRowid),everyone.id,'{}',JSON.stringify({viewChannel:true}));db.prepare('INSERT OR REPLACE INTO community_channel_member_overrides(channel_id,user_id,allow_json,deny_json) VALUES(?,?,?,?)').run(Number(result.lastInsertRowid),req.user.id,JSON.stringify({viewChannel:true}),'{}')}}
   auditCommunity(community.id,req.user.id,'CHANNEL_CREATE',name,requestedKind)
   notifyCommunity(community.id,{type:'communities-updated',communityId:community.id});res.status(201).json({id:Number(result.lastInsertRowid),publicId})
 })

 app.post('/api/channels/:id/duplicate',requireUser,(req,res)=>{
   const channel=db.prepare('SELECT * FROM community_channels WHERE id=?').get(Number(req.params.id))
   if(!channel||!can(channel.community_id,req.user.id,'viewChannel',channel.id))return res.status(404).json({error:'Channel not found.'})
   // Creating a sibling requires server-level access, not just a channel override.
   if(!can(channel.community_id,req.user.id,'manageChannels')||!can(channel.community_id,req.user.id,'manageChannels',channel.id))return denyPermission(res,'manageChannels')
   const name=normalize(req.body.name??`${channel.name.slice(0,95)}-copy`)
   if(!name||name.length>100)return res.status(400).json({error:'Enter a channel name up to 100 characters.'})
   const publicId=uniquePublicId('community_channels')
   const id=db.transaction(()=>{
     db.prepare('UPDATE community_channels SET position=position+1 WHERE community_id=? AND position>?').run(channel.community_id,channel.position)
     const result=db.prepare('INSERT INTO community_channels(public_id,community_id,name,kind,position,category_id,topic,slowmode,mature,link_url,voice_user_limit,voice_bitrate,announcement) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)').run(publicId,channel.community_id,name,channel.kind,channel.position+1,channel.category_id,channel.topic,channel.slowmode,channel.mature,channel.link_url,channel.voice_user_limit,channel.voice_bitrate,channel.announcement)
     const id=Number(result.lastInsertRowid)
     db.prepare('INSERT INTO community_channel_overrides(channel_id,role_id,allow_json,deny_json) SELECT ?,role_id,allow_json,deny_json FROM community_channel_overrides WHERE channel_id=?').run(id,channel.id);db.prepare('INSERT INTO community_channel_member_overrides(channel_id,user_id,allow_json,deny_json) SELECT ?,user_id,allow_json,deny_json FROM community_channel_member_overrides WHERE channel_id=?').run(id,channel.id)
     if(channel.kind==='forum'){
       db.prepare('INSERT INTO community_forum_settings(channel_id,guidelines,tags_json,require_tag,default_layout,hide_after_hours,default_reaction,post_slowmode,message_slowmode) SELECT ?,guidelines,tags_json,require_tag,default_layout,hide_after_hours,default_reaction,post_slowmode,message_slowmode FROM community_forum_settings WHERE channel_id=?').run(id,channel.id)
       db.prepare('INSERT OR IGNORE INTO community_forum_settings(channel_id) VALUES(?)').run(id)
     }
     auditCommunity(channel.community_id,req.user.id,'CHANNEL_DUPLICATE',name,String(channel.id))
     return id
   })()
   notifyCommunity(channel.community_id,{type:'communities-updated',communityId:channel.community_id})
   res.status(201).json({id,publicId})
 })

 function mayToggleChannelReaction(req,communityId,channelId,alreadyOnMessage){
   const member=communityMembership(communityId,req.user.id);
   return member && !(new Date(member.timeout_until)>new Date()) &&
     can(communityId,req.user.id,'viewChannel',channelId) &&
     (alreadyOnMessage || can(communityId,req.user.id,'addReactions',channelId));
 }
 const forumChannel=(id,userId)=>{const channel=db.prepare("SELECT * FROM community_channels WHERE id=? AND kind='forum'").get(Number(id));return channel&&communityMembership(channel.community_id,userId)&&can(channel.community_id,userId,'viewChannel',channel.id)?channel:null}

 for(const table of ['community_forum_posts','community_forum_replies']){
   if(!db.prepare('PRAGMA table_info('+table+')').all().some(column=>column.name==='image_expires_at'))db.exec('ALTER TABLE '+table+" ADD COLUMN image_expires_at TEXT NOT NULL DEFAULT ''");
   db.prepare("UPDATE "+table+" SET image_expires_at=datetime(created_at,'+7 days') WHERE image_url LIKE '/community-uploads/%' AND lower(image_url) NOT LIKE '%.gif' AND image_expires_at=''").run();
   db.prepare("UPDATE "+table+" SET content='' WHERE content='Image attachment' AND image_url<>''").run();
 }
 const forumPostJson=(row,userId)=>{const author=db.prepare('SELECT id,public_id AS publicId,username,display_name AS displayName,avatar_url AS avatarUrl FROM users WHERE id=?').get(row.user_id),communityId=db.prepare('SELECT community_id FROM community_channels WHERE id=?').get(row.channel_id)?.community_id,moderator=can(communityId,userId,'manageForumPosts',row.channel_id),replies=db.prepare(`SELECT r.id,r.content,r.image_url AS imageUrl,r.image_expires_at AS imageExpiresAt,r.suppress_embeds AS suppressEmbeds,COALESCE(NULLIF(r.content_updated_at,''),r.created_at) AS updatedAt,r.pinned,r.reply_to_id AS replyToId,r.created_at AS createdAt,u.id AS userId,u.display_name AS displayName,u.username,u.avatar_url AS avatarUrl FROM community_forum_replies r JOIN users u ON u.id=r.user_id WHERE r.post_id=? ORDER BY r.id`).all(row.id).map(reply=>({...reply,pinned:Boolean(reply.pinned),suppressEmbeds:Boolean(reply.suppressEmbeds),canEdit:reply.userId===userId||moderator,canDelete:reply.userId===userId||moderator,reactions:db.prepare('SELECT emoji,COUNT(*) AS count,MAX(CASE WHEN user_id=? THEN 1 ELSE 0 END) AS reacted FROM community_forum_reply_reactions WHERE reply_id=? GROUP BY emoji').all(userId,reply.id).map(reaction=>({...reaction,reacted:Boolean(reaction.reacted),reactors:db.prepare('SELECT u.id,u.username,u.display_name AS displayName,u.avatar_url AS avatarUrl FROM community_forum_reply_reactions r JOIN users u ON u.id=r.user_id WHERE r.reply_id=? AND r.emoji=?').all(reply.id,reaction.emoji)})),...(reply.replyToId?db.prepare('SELECT r.user_id AS replyUserId,r.content AS replyContent,r.image_url AS replyImageUrl,u.display_name AS replyDisplayName,u.username AS replyUsername,u.avatar_url AS replyAvatarUrl FROM community_forum_replies r JOIN users u ON u.id=r.user_id WHERE r.id=?').get(reply.replyToId):{})})),reactions=db.prepare('SELECT emoji,COUNT(*) AS count,MAX(CASE WHEN user_id=? THEN 1 ELSE 0 END) AS reacted FROM community_forum_reactions WHERE post_id=? GROUP BY emoji ORDER BY MIN(created_at)').all(userId,row.id).map(item=>({...item,reacted:Boolean(item.reacted),reactors:db.prepare('SELECT u.id,u.username,u.display_name AS displayName,u.avatar_url AS avatarUrl FROM community_forum_reactions r JOIN users u ON u.id=r.user_id WHERE r.post_id=? AND r.emoji=?').all(row.id,item.emoji)})),reaction=reactions[0];return {id:row.id,title:row.title,content:row.content,imageUrl:row.image_url||'',imageExpiresAt:row.image_expires_at||'',suppressEmbeds:Boolean(row.suppress_embeds),updatedAt:row.content_updated_at||row.created_at,tags:JSON.parse(row.tags_json||'[]'),pinned:Boolean(row.pinned),locked:Boolean(row.locked),createdAt:row.created_at,lastActivityAt:row.last_activity_at,author,replies,replyCount:replies.length,canEdit:row.user_id===userId||moderator,canManage:moderator,muted:Boolean(db.prepare('SELECT muted FROM community_forum_preferences WHERE post_id=? AND user_id=?').get(row.id,userId)?.muted),following:Boolean(db.prepare('SELECT 1 FROM community_forum_follows WHERE post_id=? AND user_id=?').get(row.id,userId)),reactions,reaction:reaction?{...reaction,reacted:Boolean(reaction.reacted)}:null}}
 return {forumChannel,forumPostJson,mayToggleChannelReaction};
}
