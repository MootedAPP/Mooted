// Messages in channels.
import {readEmbeds} from '../message-embeds.js';
import {readComponents} from '../message-components.js';
import {chatSnapshotResponse} from '../chat-snapshot-server.js';
import {findMessageMatches,parseMessageSearch} from '../message-search.js';
import {registerMessageSearch} from '../message-search-api.js';
import {registerPolls} from '../polls-api.js';
import {registerStages} from '../stage-api.js';
import {dmBlocked} from '../block-policy.js';
import {registerStickers} from '../stickers-api.js';
import fs from 'node:fs';

export function registerChannelMessages({
 db,app,imageExpiryForUser,messageLimitForUser,messageLengthError,currentUser,voiceModeration,stages,notifyVoiceRooms,notifyDm,dmMembership,deletedDm,
 requireUser,safeKlipyUrl,gifEmbedFromText,denyRestricted,enforceMessageRateLimit,neutraliseEveryone,communityMembership,can,denyModeration2fa,
 memberActions,denyPermission,deniedMentionPermission,enforceAutomod,removeUnreferencedMedia,communityMessageUpload,chatUploadError,notifyCommunity,
 broadcastVoiceModeration,channelPosition,notifyChannelReads,voiceRoomUserIds,mayToggleChannelReaction,hydrateMessageEmojis,validateSentEmojis,later
}){
 // Attached to the send routes themselves so it matches exactly what they match: a path regex missed /API/… and a trailing slash.
 app.post(['/api/channels/:id/messages','/api/channels/:id/messages/image','/api/channels/:id/messages/gif','/api/channels/:id/messages/sticker','/api/dms/:id/messages/sticker','/api/channels/:id/interactions','/api/community-messages/:id/forward','/api/dm-messages/:id/forward','/api/dms/:id/messages','/api/dms/:id/messages/image','/api/dms/:id/messages/gif'],(req,res,next)=>{const user=currentUser(req);if(!user)return next();req.user=user;if(enforceMessageRateLimit(req,res))return;next()})

 // Posting through a webhook URL lives in src/webhook-messages.js (registered with the bot routes).

 function readChannelMessages(req,res){
   const channel=db.prepare('SELECT ch.* FROM community_channels ch JOIN community_members m ON m.community_id=ch.community_id WHERE ch.id=? AND m.user_id=?').get(Number(req.params.id),req.user.id)
   if(!channel||!can(channel.community_id,req.user.id,'viewChannel',channel.id)||!can(channel.community_id,req.user.id,'readHistory',channel.id))return res.status(404).json({error:'Channel not found.'})
   const fields=`cm.id,cm.content,cm.system_json AS systemJson,cm.image_url AS imageUrl,cm.attachments_json AS attachmentsJson,cm.image_expires_at AS imageExpiresAt,cm.suppress_embeds AS suppressEmbeds,cm.embeds_json AS embedsJson,cm.pinned,cm.published_at AS publishedAt,cm.announcement_source_id AS announcementSourceId,cm.reply_to_id AS replyToId,cm.reply_ping AS replyPing,reply.content AS replyContent,reply.image_url AS replyImageUrl,reply_user.id AS replyUserId,reply_user.display_name AS replyDisplayName,reply_user.username AS replyUsername,reply_user.avatar_url AS replyAvatarUrl,cm.forwarded_from_id AS forwardedFromId,COALESCE(NULLIF(cm.forwarded_author,''),forwarded_user.display_name) AS forwardedDisplayName,cm.forwarded_author AS forwardedAuthor,cm.interaction_name AS interactionName,cm.interaction_user_id AS interactionUserId,COALESCE(NULLIF(interaction_profile.nickname,''),interaction_user.display_name) AS interactionDisplayName,COALESCE(NULLIF(interaction_profile.avatar_url,''),interaction_user.avatar_url) AS interactionAvatarUrl,forwarded_user.username AS forwardedUsername,ch.announcement,cm.created_at AS createdAt,cm.updated_at AS updatedAt,u.id AS userId,u.is_bot AS bot,u.bot_verified AS botVerified,u.username,u.display_name AS displayName,COALESCE(NULLIF((SELECT avatar_url FROM community_user_preferences WHERE community_id=ch.community_id AND user_id=u.id),''),u.avatar_url) AS avatarUrl,cm.components_json AS componentsJson,source_ch.name AS sourceChannelName,source_community.name AS sourceCommunityName,source_community.icon_url AS sourceCommunityIconUrl`,joins=`community_messages cm JOIN community_channels ch ON ch.id=cm.channel_id JOIN users u ON u.id=cm.user_id LEFT JOIN community_messages source_message ON source_message.id=cm.announcement_source_id LEFT JOIN community_channels source_ch ON source_ch.id=source_message.channel_id LEFT JOIN communities source_community ON source_community.id=source_ch.community_id LEFT JOIN community_messages reply ON reply.id=cm.reply_to_id LEFT JOIN users reply_user ON reply_user.id=reply.user_id LEFT JOIN community_messages forwarded ON forwarded.id=cm.forwarded_from_id LEFT JOIN users forwarded_user ON forwarded_user.id=forwarded.user_id LEFT JOIN users interaction_user ON interaction_user.id=cm.interaction_user_id LEFT JOIN community_user_preferences interaction_profile ON interaction_profile.community_id=ch.community_id AND interaction_profile.user_id=cm.interaction_user_id`,before=Math.max(0,Number(req.query.before)||0),after=Math.max(0,Number(req.query.after)||0),around=Math.max(0,Math.floor(Number(req.query.around)||0)),reading=db.prepare('SELECT last_read_message_id AS lastReadMessageId,manual_unread AS manualUnread FROM community_channel_reads WHERE user_id=? AND channel_id=?').get(req.user.id,channel.id)
   let messages
   if(before)messages=db.prepare(`SELECT ${fields} FROM ${joins} WHERE cm.channel_id=? AND cm.id<? ORDER BY cm.id DESC LIMIT 50`).all(channel.id,before).reverse()
   else if(after)messages=db.prepare(`SELECT ${fields} FROM ${joins} WHERE cm.channel_id=? AND cm.id>? ORDER BY cm.id ASC LIMIT 50`).all(channel.id,after)
   else if(around)messages=[...db.prepare(`SELECT ${fields} FROM ${joins} WHERE cm.channel_id=? AND cm.id<? ORDER BY cm.id DESC LIMIT 25`).all(channel.id,around).reverse(),...db.prepare(`SELECT ${fields} FROM ${joins} WHERE cm.channel_id=? AND cm.id>=? ORDER BY cm.id ASC LIMIT 25`).all(channel.id,around)]
   else if(!reading||req.query.latest==='1')messages=db.prepare(`SELECT ${fields} FROM ${joins} WHERE cm.channel_id=? ORDER BY cm.id DESC LIMIT 50`).all(channel.id).reverse();
   else{const firstUnread=db.prepare(`SELECT MIN(id) AS id FROM community_messages WHERE channel_id=? AND id>? AND (user_id<>? OR ?=1)`).get(channel.id,reading.lastReadMessageId,req.user.id,reading.manualUnread).id;if(firstUnread){const older=db.prepare(`SELECT ${fields} FROM ${joins} WHERE cm.channel_id=? AND cm.id<? ORDER BY cm.id DESC LIMIT 15`).all(channel.id,firstUnread).reverse(),newer=db.prepare(`SELECT ${fields} FROM ${joins} WHERE cm.channel_id=? AND cm.id>=? ORDER BY cm.id ASC LIMIT 11`).all(channel.id,firstUnread);messages=[...older,...newer]}else messages=db.prepare(`SELECT ${fields} FROM ${joins} WHERE cm.channel_id=? ORDER BY cm.id DESC LIMIT 50`).all(channel.id).reverse()}
   const reactions=db.prepare('SELECT emoji,COUNT(*) AS count,MAX(CASE WHEN user_id=? THEN 1 ELSE 0 END) AS reacted FROM community_message_reactions WHERE message_id=? GROUP BY emoji ORDER BY MIN(rowid)')
   const reactionUsers=db.prepare('SELECT u.id,u.display_name AS displayName,u.username,u.avatar_url AS avatarUrl FROM community_message_reactions r JOIN users u ON u.id=r.user_id WHERE r.message_id=? AND r.emoji=? ORDER BY r.rowid')
   const firstId=messages[0]?.id||0,lastId=messages.at(-1)?.id||0,hasMoreBefore=firstId?Boolean(db.prepare('SELECT 1 FROM community_messages WHERE channel_id=? AND id<? LIMIT 1').get(channel.id,firstId)):false,hasMoreAfter=lastId?Boolean(db.prepare('SELECT 1 FROM community_messages WHERE channel_id=? AND id>? LIMIT 1').get(channel.id,lastId)):false
   res.json({messages:messages.map(message=>({...message,system:message.systemJson?JSON.parse(message.systemJson):undefined,systemJson:undefined,embeds:readEmbeds(message.embedsJson),embedsJson:undefined,components:readComponents(message.componentsJson),componentsJson:undefined,pinned:Boolean(message.pinned),suppressEmbeds:Boolean(message.suppressEmbeds),poll:polls.pollFor(message.id,req.user.id)||undefined,reactions:reactions.all(req.user.id,message.id).map(reaction=>({...reaction,reacted:Boolean(reaction.reacted),reactors:reactionUsers.all(message.id,reaction.emoji)}))})),hasMoreBefore,hasMoreAfter,read:reading?{messageId:reading.lastReadMessageId,manual:Boolean(reading.manualUnread)}:null})
 }
 // Only members who can actually view this channel belong in its member rail.
 // Who can see a channel, for every member at once. Calling can() per member cost about 0.1 ms each, so one request for a
 // community of 20,000 members blocked the server for two seconds. This reads the roles and overrides once (five
 // queries) and applies the same rules as communityPermissions in the same order: owner, Administrator on any role, View
 // Channel on @everyone or any role, then @everyone overrides, all role denies, all role allows, and the member override last.
 // scripts/test-audit-messages.mjs checks that it gives the same answer as can() on randomised fixtures.
 const channelViewerIds=(communityId,channelId)=>{
   const parse=json=>JSON.parse(json||'{}'),flag=(value,key)=>Boolean(value!==null&&value!==undefined&&Object.hasOwn(Object(value),key)&&value[key])
   const roles=new Map(db.prepare('SELECT id,name,permissions_json AS permissionsJson FROM community_roles WHERE community_id=? ORDER BY id').all(Number(communityId)).map(role=>{const granted=parse(role.permissionsJson)||{};return [role.id,{everyone:role.name==='@everyone',view:granted.viewChannel===true,admin:granted.administrator===true}]}))
   const roleOverrides=new Map(db.prepare('SELECT role_id AS roleId,allow_json AS allowJson,deny_json AS denyJson FROM community_channel_overrides WHERE channel_id=?').all(Number(channelId)).map(row=>[row.roleId,{allow:flag(parse(row.allowJson),'viewChannel'),deny:flag(parse(row.denyJson),'viewChannel')}]))
   const memberOverrides=new Map(db.prepare('SELECT user_id AS userId,allow_json AS allowJson,deny_json AS denyJson FROM community_channel_member_overrides WHERE channel_id=?').all(Number(channelId)).map(row=>[row.userId,{allow:flag(parse(row.allowJson),'viewChannel'),deny:flag(parse(row.denyJson),'viewChannel')}]))
   const memberRoles=new Map();for(const row of db.prepare('SELECT user_id AS userId,role_id AS roleId FROM community_member_roles WHERE community_id=?').all(Number(communityId))){if(!roles.has(row.roleId))continue;if(!memberRoles.has(row.userId))memberRoles.set(row.userId,new Set());memberRoles.get(row.userId).add(row.roleId)}
   const everyoneRoles=[...roles].filter(([,role])=>role.everyone)
   return db.prepare('SELECT m.user_id AS id,c.owner_id AS ownerId FROM community_members m JOIN communities c ON c.id=m.community_id WHERE m.community_id=?').all(Number(communityId)).filter(member=>{
     if(member.id===member.ownerId)return true
     const assigned=[...(memberRoles.get(member.id)||[])].filter(id=>!roles.get(id).everyone).sort((a,b)=>a-b).map(id=>[id,roles.get(id)]),held=[...everyoneRoles,...assigned]
     if(held.some(([,role])=>role.admin))return true
     let visible=held.some(([,role])=>role.view)
     for(const [id] of everyoneRoles){const override=roleOverrides.get(id);if(override?.deny)visible=false;if(override?.allow)visible=true}
     if(assigned.some(([id])=>roleOverrides.get(id)?.deny))visible=false
     if(assigned.some(([id])=>roleOverrides.get(id)?.allow))visible=true
     const own=memberOverrides.get(member.id);if(own?.deny)visible=false;if(own?.allow)visible=true
     return visible
   }).map(member=>member.id)
 }
 app.get('/api/channels/:id/members',requireUser,(req,res)=>{
   const channel=db.prepare('SELECT id,community_id AS communityId FROM community_channels WHERE id=?').get(Number(req.params.id));
   if(!channel||!can(channel.communityId,req.user.id,'viewChannel',channel.id))return res.status(404).json({error:'Channel not found.'});
   const memberIds=channelViewerIds(channel.communityId,channel.id);
   res.json({memberIds});
 });

 app.get('/api/channels/:id/messages',requireUser,chatSnapshotResponse,hydrateMessageEmojis,readChannelMessages);
 app.post('/api/channels/:id/messages/sync',requireUser,chatSnapshotResponse,hydrateMessageEmojis,readChannelMessages);

 app.put('/api/channels/:id/read',requireUser,(req,res)=>{
   const channel=db.prepare('SELECT ch.* FROM community_channels ch JOIN community_members member ON member.community_id=ch.community_id WHERE ch.id=? AND member.user_id=?').get(Number(req.params.id),req.user.id)
   if(!channel||!can(channel.community_id,req.user.id,'viewChannel',channel.id))return res.status(404).json({error:'Channel not found.'})
   const latest=db.prepare('SELECT COALESCE(MAX(id),0) AS id FROM '+(channel.kind==='forum'?'forum_channel_activity':'community_messages')+' WHERE channel_id=?').get(channel.id).id,requested=req.body.messageId===undefined?latest:Math.max(0,Number(req.body.messageId)||0),before=channelPosition.get(req.user.id,channel.id)
   const manualUnread=req.body.manual===true?1:0
   // Reading only moves forward: a device that was behind cannot undo what another one has read.
   const messageId=Math.min(manualUnread?requested:Math.max(requested,before?.messageId||0),latest)
   db.prepare(`INSERT INTO community_channel_reads(user_id,channel_id,last_read_message_id,manual_unread,updated_at) VALUES(?,?,?,?,CURRENT_TIMESTAMP)
    ON CONFLICT(user_id,channel_id) DO UPDATE SET last_read_message_id=excluded.last_read_message_id,manual_unread=excluded.manual_unread,updated_at=CURRENT_TIMESTAMP`).run(req.user.id,channel.id,messageId,manualUnread)
   if(before?.messageId!==messageId||before.manual!==manualUnread)notifyChannelReads(req.user.id,[channel.id])
   res.json({messageId})
 })

 app.get('/api/communities/:id/messages',requireUser,(req,res)=>{
   const communityId=Number(req.params.id)
   if(!communityMembership(communityId,req.user.id))return res.status(404).json({error:'Community not found.'})
   const channelIds=db.prepare("SELECT id FROM community_channels WHERE community_id=? AND kind='text' ORDER BY position,id").all(communityId).filter(channel=>can(communityId,req.user.id,'viewChannel',channel.id)&&can(communityId,req.user.id,'readHistory',channel.id)).map(channel=>channel.id).filter(id=>!req.query.channelId||String(id)===String(req.query.channelId))
   if(!channelIds.length)return res.json({messages:[]})
   const placeholders=channelIds.map(()=>'?').join(',')
   const messages=db.prepare(`SELECT cm.id,cm.channel_id AS channelId,ch.name AS channelName,cm.content,cm.updated_at AS updatedAt,cm.image_url AS imageUrl,cm.attachments_json AS attachmentsJson,cm.image_expires_at AS imageExpiresAt,cm.pinned,cm.reply_to_id AS replyToId,cm.forwarded_from_id AS forwardedFromId,cm.forwarded_author AS forwardedDisplayName,cm.embeds_json AS embedsJson,cm.announcement_source_id AS announcementSourceId,cm.created_at AS createdAt,cm.updated_at AS updatedAt,u.id AS userId,u.is_bot AS bot,u.username,u.display_name AS displayName,u.avatar_url AS avatarUrl,source_ch.name AS sourceChannelName,source_community.name AS sourceCommunityName,source_community.icon_url AS sourceCommunityIconUrl FROM community_messages cm JOIN community_channels ch ON ch.id=cm.channel_id JOIN users u ON u.id=cm.user_id LEFT JOIN community_messages source_message ON source_message.id=cm.announcement_source_id LEFT JOIN community_channels source_ch ON source_ch.id=source_message.channel_id LEFT JOIN communities source_community ON source_community.id=source_ch.community_id WHERE cm.channel_id IN (${placeholders}) ORDER BY cm.created_at DESC,cm.id DESC ${req.query.q!==undefined?'':'LIMIT 500'}`).all(...channelIds)
   const hydrated=messages.map(({embedsJson,...message})=>({...message,embeds:readEmbeds(embedsJson),pinned:Boolean(message.pinned)}));
   const members=req.query.q!==undefined?db.prepare('SELECT u.id,u.public_id AS publicId,u.username,u.display_name AS displayName FROM users u JOIN community_members m ON m.user_id=u.id WHERE m.community_id=?').all(communityId):[];
   res.json({messages:req.query.q!==undefined?findMessageMatches(hydrated,parseMessageSearch(String(req.query.q).slice(0,2000)),{members,user:req.user}):hydrated})
 })

 app.post('/api/channels/:id/messages',requireUser,async(req,res)=>{
   if(denyRestricted(req,res,'messaging'))return
   const channel=db.prepare('SELECT ch.* FROM community_channels ch JOIN community_members m ON m.community_id=ch.community_id WHERE ch.id=? AND m.user_id=?').get(Number(req.params.id),req.user.id)
   if(!channel||channel.kind!=='text'||!can(channel.community_id,req.user.id,'sendMessages',channel.id))return denyPermission(res,'sendMessages')
   if(channel.slowmode&&!can(channel.community_id,req.user.id,'bypassSlowmode',channel.id)){
     const previous=db.prepare('SELECT created_at AS createdAt FROM community_messages WHERE channel_id=? AND user_id=? ORDER BY id DESC LIMIT 1').get(channel.id,req.user.id)
     const remaining=previous?Math.ceil((new Date(previous.createdAt.endsWith('Z')?previous.createdAt:previous.createdAt+'Z').getTime()+channel.slowmode*1000-Date.now())/1000):0
     if(remaining>0)return res.status(429).json({error:`Slowmode is enabled. Try again in ${remaining} second${remaining===1?'':'s'}.`,retryAfter:remaining})
   }
   const content=String(req.body.content||'').trim()
   if(!content)return res.status(400).json({error:'Write a message.'})
   {const tooLong=messageLengthError(req.user,content);if(tooLong)return res.status(400).json({error:tooLong,code:'MESSAGE_TOO_LONG',limit:messageLimitForUser(req.user)})}
   if(enforceAutomod(res,{communityId:channel.community_id,userId:req.user.id,channelId:channel.id,content}))return
   const deniedMention=deniedMentionPermission(channel.community_id,req.user.id,channel.id,content)
   if(deniedMention)return denyPermission(res,deniedMention)
   const replyToId=Math.max(0,Number(req.body.replyToId)||0),reply=replyToId?db.prepare('SELECT id FROM community_messages WHERE id=? AND channel_id=?').get(replyToId,channel.id):null
   if(replyToId&&!reply)return res.status(400).json({error:'The message you are replying to is no longer available.'})
   const replyPing=Boolean(reply&&req.body.replyPing!==false),imageUrl=await gifEmbedFromText(content),imageExpiresAt='',result=db.prepare('INSERT INTO community_messages (channel_id,user_id,content,image_url,image_expires_at,reply_to_id,reply_ping) VALUES (?,?,?,?,?,?,?)').run(channel.id,req.user.id,content,imageUrl,imageExpiresAt,reply?.id||null,Number(replyPing))
   notifyCommunity(channel.community_id,{type:'community-messages-updated',communityId:channel.community_id,channelId:channel.id,clientMessageId:String(req.body.clientMessageId||'').slice(0,80)})
   res.status(201).json({id:Number(result.lastInsertRowid),imageUrl,createdAt:db.prepare('SELECT created_at FROM community_messages WHERE id=?').get(Number(result.lastInsertRowid)).created_at})
 })

 registerMessageSearch({app,db,requireUser,can,communityMembership,readEmbeds});
 const polls=registerPolls({app,db,requireUser,can,denyPermission,denyRestricted,enforceAutomod,notifyCommunity,actions:memberActions});
 registerStages({app,db,requireUser,can,communityMembership,denyPermission,store:stages,roomUserIds:id=>voiceRoomUserIds(id),notifyRoom:notifyVoiceRooms,
   refreshVoice:(communityId,userId)=>broadcastVoiceModeration(communityId,userId,voiceModeration.get(communityId,userId))});

 // Enforce blocks for existing direct conversations, including attachments and forwards.
 // The conversation comes from the matched route, never from a string test on req.path: routing ignores case and a trailing
 // slash, so /API/dms/1/messages reached the send handler while a path test skipped the block check.
 const dmSendGuard=fromParams=>(req,res,next)=>{
   const conversationId=fromParams?Number(req.params.id):Number(req.body.conversationId);
   if(conversationId&&(deletedDm(conversationId)||dmBlocked(db,conversationId,req.user.id)))return res.status(403).json({error:'Messages cannot be sent in this conversation.'});
   next();
 };
 app.post(['/api/dms/:id/messages','/api/dms/:id/messages/image','/api/dms/:id/messages/gif','/api/dms/:id/interactions'],requireUser,dmSendGuard(true));
 registerStickers(app,{db,requireUser,can,denyPermission,denyRestricted,communityMembership,dmMembership,dmGuard:dmSendGuard(true),notifyCommunity,notifyDm});
 app.post(['/api/dm-messages/:id/forward','/api/community-messages/:id/forward'],requireUser,dmSendGuard(false));
 // Forward a DM or personal note into a community text channel. Uses the same checks as community forwards:
 // the sender must be a member who can send and forward in the target channel, and slowmode applies.
 function forwardIntoChannel(req,res,{content,imageUrl='',imageExpiresAt='',attachmentsJson='[]',author}){
   const target=db.prepare("SELECT target.* FROM community_channels target JOIN community_members member ON member.community_id=target.community_id AND member.user_id=? WHERE target.id=? AND target.kind='text'").get(req.user.id,Number(req.body.channelId))
   if(!target)return res.status(404).json({error:'Destination channel not found.'})
   if(!can(target.community_id,req.user.id,'viewChannel',target.id)||!can(target.community_id,req.user.id,'sendMessages',target.id)||!can(target.community_id,req.user.id,'forwardMessages',target.id))return denyPermission(res,'forwardMessages')
   if(imageUrl&&!can(target.community_id,req.user.id,'attachFiles',target.id))return denyPermission(res,'attachFiles')
   if(target.slowmode&&!can(target.community_id,req.user.id,'bypassSlowmode',target.id)){
     const previous=db.prepare('SELECT created_at AS createdAt FROM community_messages WHERE channel_id=? AND user_id=? ORDER BY id DESC LIMIT 1').get(target.id,req.user.id),remaining=previous?Math.ceil((new Date(previous.createdAt.endsWith('Z')?previous.createdAt:previous.createdAt+'Z').getTime()+target.slowmode*1000-Date.now())/1000):0
     if(remaining>0)return res.status(429).json({error:`Slowmode is enabled. Try again in ${remaining} second${remaining===1?'':'s'}.`,retryAfter:remaining})
   }
   // Forwarded text goes through AutoMod and the mention permissions like a normal send, and @everyone in it never pings.
   const forwarded=neutraliseEveryone(String(content||'').slice(0,5000))
   if(enforceAutomod(res,{communityId:target.community_id,userId:req.user.id,channelId:target.id,content:forwarded}))return
   const deniedMention=deniedMentionPermission(target.community_id,req.user.id,target.id,forwarded);if(deniedMention)return denyPermission(res,deniedMention)
   const result=db.prepare('INSERT INTO community_messages(channel_id,user_id,content,image_url,image_expires_at,forwarded_author) VALUES(?,?,?,?,?,?)').run(target.id,req.user.id,forwarded,imageUrl||'',imageExpiresAt||'',String(author||'a member').slice(0,80))
   db.prepare('UPDATE community_messages SET attachments_json=? WHERE id=?').run(attachmentsJson||'[]',Number(result.lastInsertRowid))
   notifyCommunity(target.community_id,{type:'community-messages-updated',communityId:target.community_id,channelId:target.id})
   return res.status(201).json({id:Number(result.lastInsertRowid)})
 }
 app.post('/api/community-messages/:id/forward',requireUser,(req,res)=>{
   if(denyRestricted(req,res,'messaging'))return
   const source=db.prepare("SELECT cm.*,source_channel.community_id,COALESCE(NULLIF(cm.webhook_name,''),u.display_name) AS sourceAuthor FROM community_messages cm JOIN community_channels source_channel ON source_channel.id=cm.channel_id JOIN users u ON u.id=cm.user_id WHERE cm.id=?").get(Number(req.params.id))
   if(!source||!can(source.community_id,req.user.id,'viewChannel',source.channel_id)||!can(source.community_id,req.user.id,'readHistory',source.channel_id))return res.status(404).json({error:'Message not found.'})
   const comment=String(req.body.comment||'').trim().slice(0,1000),content=comment?`${comment}\n\n${source.content}`:source.content
   if(req.body.destinationType==='dm'){
     const conversationId=Number(req.body.conversationId);if(!dmMembership(conversationId,req.user.id))return res.status(404).json({error:'Conversation not found.'})
     if(later.privateChats.plainRefused(res,conversationId))return;if(!later.messageRequests.canSend(conversationId,req.user.id))return res.status(403).json({error:'Wait for your message request to be accepted.'});const result=db.prepare('INSERT INTO direct_messages(conversation_id,user_id,content,image_url,image_expires_at,forwarded_author,forwarded_user_id,attachments_json) VALUES(?,?,?,?,?,?,?,?)').run(conversationId,req.user.id,content,source.image_url,source.image_expires_at,source.sourceAuthor,source.user_id,source.attachments_json||'[]');db.prepare('UPDATE direct_conversations SET updated_at=CURRENT_TIMESTAMP WHERE id=?').run(conversationId);db.prepare('UPDATE direct_conversation_members SET hidden=0 WHERE conversation_id=?').run(conversationId);notifyDm(conversationId);return res.status(201).json({id:Number(result.lastInsertRowid)})
   }
   const target=db.prepare("SELECT target.*,member.user_id AS memberId FROM community_channels target JOIN community_members member ON member.community_id=target.community_id AND member.user_id=? WHERE target.id=? AND target.kind='text'").get(req.user.id,Number(req.body.channelId))
   if(!target)return res.status(404).json({error:'Destination channel not found.'})
   if(!can(source.community_id,req.user.id,'viewChannel',source.channel_id)||!can(source.community_id,req.user.id,'readHistory',source.channel_id)||!can(target.community_id,req.user.id,'viewChannel',target.id)||!can(target.community_id,req.user.id,'sendMessages',target.id)||!can(target.community_id,req.user.id,'forwardMessages',target.id))return denyPermission(res,'forwardMessages')
   // Same rule as a direct upload and as forwardIntoChannel: no attachments where Attach Files is denied.
   if(source.image_url&&!can(target.community_id,req.user.id,'attachFiles',target.id))return denyPermission(res,'attachFiles')
   if(target.slowmode&&!can(target.community_id,req.user.id,'bypassSlowmode',target.id)){
     const previous=db.prepare('SELECT created_at AS createdAt FROM community_messages WHERE channel_id=? AND user_id=? ORDER BY id DESC LIMIT 1').get(target.id,req.user.id),remaining=previous?Math.ceil((new Date(previous.createdAt.endsWith('Z')?previous.createdAt:previous.createdAt+'Z').getTime()+target.slowmode*1000-Date.now())/1000):0
     if(remaining>0)return res.status(429).json({error:`Slowmode is enabled. Try again in ${remaining} second${remaining===1?'':'s'}.`,retryAfter:remaining})
   }
   // AutoMod and the mention permissions apply to the whole forward. The comment is the forwarder's own text; @everyone in the
   // forwarded message is someone else's and never pings again.
   const forwarded=comment?`${comment}\n\n${neutraliseEveryone(source.content)}`:neutraliseEveryone(source.content)
   if(enforceAutomod(res,{communityId:target.community_id,userId:req.user.id,channelId:target.id,content:forwarded}))return
   const deniedMention=deniedMentionPermission(target.community_id,req.user.id,target.id,forwarded);if(deniedMention)return denyPermission(res,deniedMention)
   const result=db.prepare('INSERT INTO community_messages(channel_id,user_id,content,image_url,image_expires_at,forwarded_from_id,attachments_json) VALUES(?,?,?,?,?,?,?)').run(target.id,req.user.id,forwarded,source.image_url,source.image_expires_at,source.id,source.attachments_json||'[]')
   notifyCommunity(target.community_id,{type:'community-messages-updated',communityId:target.community_id,channelId:target.id})
   res.status(201).json({id:Number(result.lastInsertRowid)})
 })


 app.get('/api/forward-destinations',requireUser,(req,res)=>{
   const channels=db.prepare("SELECT ch.id,ch.name,c.name AS communityName,c.icon_url AS iconUrl,c.id AS communityId FROM community_channels ch JOIN communities c ON c.id=ch.community_id JOIN community_members m ON m.community_id=c.id AND m.user_id=? WHERE ch.kind='text' ORDER BY c.name COLLATE NOCASE,ch.position,ch.id").all(req.user.id).filter(channel=>can(channel.communityId,req.user.id,'sendMessages',channel.id)&&can(channel.communityId,req.user.id,'forwardMessages',channel.id)).map(channel=>({...channel,type:'channel'}))
   const conversations=db.prepare("SELECT dc.id,dc.name,dc.avatar_url AS avatarUrl,dc.is_group AS isGroup,dc.is_notes AS isNotes FROM direct_conversations dc JOIN direct_conversation_members mine ON mine.conversation_id=dc.id AND mine.user_id=? WHERE mine.hidden=0 ORDER BY dc.updated_at DESC").all(req.user.id).map(conversation=>{const members=db.prepare('SELECT u.id,u.display_name AS displayName,u.username,u.avatar_url AS avatarUrl FROM direct_conversation_members member JOIN users u ON u.id=member.user_id WHERE member.conversation_id=? ORDER BY member.joined_at,u.id').all(conversation.id),others=members.filter(member=>member.id!==req.user.id),name=conversation.isGroup||conversation.isNotes?(conversation.name||others.map(member=>member.displayName).join(', ')):(others[0]?.displayName||'Direct message');return{id:conversation.id,type:'dm',name,subtitle:conversation.isNotes?'Only you can see these':conversation.isGroup?`${members.length} members`:`@${others[0]?.username||''}`,iconUrl:conversation.avatarUrl||others[0]?.avatarUrl||''}})
   res.json({destinations:[...channels,...conversations]})
 })

 app.post('/api/channels/:id/follow',requireUser,(req,res)=>{
   const source=db.prepare('SELECT * FROM community_channels WHERE id=? AND announcement=1').get(Number(req.params.id)),target=db.prepare("SELECT * FROM community_channels WHERE id=? AND kind='text'").get(Number(req.body.targetChannelId))
   if(!source||!target)return res.status(404).json({error:'Choose valid announcement and destination channels.'})
   if(source.community_id===target.community_id)return res.status(400).json({error:'Follow announcements into a different server.'})
   if(!can(source.community_id,req.user.id,'viewChannel',source.id)||!can(target.community_id,req.user.id,'manageChannels',target.id))return denyPermission(res,'manageChannels')
   if(target.announcement)return res.status(400).json({error:'Announcement channels cannot receive followed announcements.'})
   db.prepare('INSERT INTO announcement_follows(source_channel_id,target_channel_id,creator_id) VALUES(?,?,?) ON CONFLICT(target_channel_id) DO UPDATE SET source_channel_id=excluded.source_channel_id,creator_id=excluded.creator_id,created_at=CURRENT_TIMESTAMP').run(source.id,target.id,req.user.id)
   res.status(201).json({followed:true})
 })

 app.get('/api/channels/:id/follow-destinations',requireUser,(req,res)=>{
   const source=db.prepare('SELECT ch.*,community.name AS community_name,community.icon_url AS community_icon_url FROM community_channels ch JOIN communities community ON community.id=ch.community_id WHERE ch.id=? AND ch.announcement=1').get(Number(req.params.id))
   if(!source||!can(source.community_id,req.user.id,'viewChannel',source.id))return res.status(404).json({error:'Announcement channel not found.'})
   const communities=db.prepare('SELECT c.id,c.name,c.icon_url AS iconUrl FROM communities c JOIN community_members member ON member.community_id=c.id WHERE member.user_id=? AND c.id<>? ORDER BY c.name COLLATE NOCASE').all(req.user.id,source.community_id).map(community=>({...community,channels:db.prepare("SELECT id,name FROM community_channels WHERE community_id=? AND kind='text' AND announcement=0 ORDER BY position,id").all(community.id).filter(channel=>can(community.id,req.user.id,'manageChannels',channel.id))})).filter(community=>community.channels.length)
   res.json({source:{id:source.id,name:source.name,communityId:source.community_id,communityName:source.community_name,communityIconUrl:source.community_icon_url},communities})
 })

 app.post('/api/community-messages/:id/publish',requireUser,(req,res)=>{
   const message=db.prepare('SELECT cm.*,ch.community_id,ch.announcement FROM community_messages cm JOIN community_channels ch ON ch.id=cm.channel_id WHERE cm.id=?').get(Number(req.params.id))
   if(!message||!message.announcement)return res.status(404).json({error:'Announcement message not found.'})
   if(!can(message.community_id,req.user.id,'manageMessages',message.channel_id))return denyPermission(res,'manageMessages')
   if(message.published_at)return res.status(409).json({error:'This message has already been published.'})
   const publishes=db.prepare("SELECT COUNT(*) AS count FROM community_messages cm JOIN community_channels ch ON ch.id=cm.channel_id WHERE ch.community_id=? AND cm.published_at!='' AND datetime(cm.published_at)>=datetime('now','-1 hour')").get(message.community_id).count
   if(publishes>=10)return res.status(429).json({error:'This server has reached the limit of 10 announcement publishes per hour.'})
   const follows=db.prepare('SELECT target_channel_id AS targetChannelId FROM announcement_follows WHERE source_channel_id=?').all(message.channel_id),safeContent=neutraliseEveryone(message.content)
   db.transaction(()=>{const insert=db.prepare('INSERT INTO community_messages(channel_id,user_id,content,image_url,image_expires_at,announcement_source_id,attachments_json) VALUES(?,?,?,?,?,?,?)');for(const follow of follows){const delivered=insert.run(follow.targetChannelId,message.user_id,safeContent,message.image_url,message.image_expires_at,message.id,message.attachments_json||'[]');db.prepare('INSERT INTO announcement_deliveries(source_message_id,target_message_id,target_channel_id) VALUES(?,?,?)').run(message.id,Number(delivered.lastInsertRowid),follow.targetChannelId)}db.prepare("UPDATE community_messages SET published_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").run(message.id)})()
   for(const follow of follows){const target=db.prepare('SELECT community_id FROM community_channels WHERE id=?').get(follow.targetChannelId);if(target)notifyCommunity(target.community_id,{type:'community-messages-updated',communityId:target.community_id,channelId:follow.targetChannelId})}
   notifyCommunity(message.community_id,{type:'community-messages-updated',communityId:message.community_id,channelId:message.channel_id});res.json({deliveredCount:follows.length})
 })

 // Access is checked before multer stores, validates and re-encodes anything; the handler checks again afterwards.
 app.post('/api/channels/:id/messages/image',requireUser,(req,res,next)=>{if(denyRestricted(req,res,'messaging'))return;const channel=db.prepare('SELECT ch.* FROM community_channels ch JOIN community_members m ON m.community_id=ch.community_id WHERE ch.id=? AND m.user_id=?').get(Number(req.params.id),req.user.id);if(!channel||channel.kind!=='text'||!can(channel.community_id,req.user.id,'sendMessages',channel.id)||!can(channel.community_id,req.user.id,'attachFiles',channel.id))return denyPermission(res,'attachFiles');next()},(req,res)=>communityMessageUpload.array('image')(req,res,error=>{validateSentEmojis(req,res,()=>{});if(res.headersSent){if(req.file)fs.rm(req.file.path,{force:true},()=>{});return}
   if(denyRestricted(req,res,'messaging')){if(req.file)fs.rm(req.file.path,{force:true},()=>{});return}
   const channel=db.prepare('SELECT ch.* FROM community_channels ch JOIN community_members m ON m.community_id=ch.community_id WHERE ch.id=? AND m.user_id=?').get(Number(req.params.id),req.user.id)
   if(!channel||channel.kind!=='text'||!can(channel.community_id,req.user.id,'sendMessages',channel.id)||!can(channel.community_id,req.user.id,'attachFiles',channel.id)){if(req.file)fs.rm(req.file.path,{force:true},()=>{});return denyPermission(res,'attachFiles')}
   if(error||!req.file)return res.status(error?.code==='LIMIT_FILE_SIZE'?413:400).json({error:chatUploadError(req)})
   const imageUrl=`/community-uploads/${req.file.filename}`,content=String(req.body.caption||'').trim(),imageExpiresAt=imageExpiryForUser(req.user.id,req.files||[req.file].filter(Boolean)),deniedMention=deniedMentionPermission(channel.community_id,req.user.id,channel.id,content)
   {const tooLong=messageLengthError(req.user,content);if(tooLong){fs.rm(req.file.path,{force:true},()=>{});return res.status(400).json({error:tooLong,code:'MESSAGE_TOO_LONG',limit:messageLimitForUser(req.user)})}}
   if(enforceAutomod(res,{communityId:channel.community_id,userId:req.user.id,channelId:channel.id,content})){fs.rm(req.file.path,{force:true},()=>{});return}
   if(deniedMention){fs.rm(req.file.path,{force:true},()=>{});return denyPermission(res,deniedMention)}
   const replyToId=Math.max(0,Number(req.body.replyToId)||0),reply=replyToId?db.prepare('SELECT id FROM community_messages WHERE id=? AND channel_id=?').get(replyToId,channel.id):null
   if(replyToId&&!reply){fs.rm(req.file.path,{force:true},()=>{});return res.status(400).json({error:'The message you are replying to is no longer available.'})}
   const replyPing=Boolean(reply&&String(req.body.replyPing).toLowerCase()!=='false'),result=db.prepare('INSERT INTO community_messages(channel_id,user_id,content,image_url,image_expires_at,reply_to_id,reply_ping) VALUES(?,?,?,?,?,?,?)').run(channel.id,req.user.id,content,imageUrl,imageExpiresAt,reply?.id||null,Number(replyPing))
   db.prepare('UPDATE community_messages SET attachments_json=? WHERE id=?').run(JSON.stringify(req.files.map(file=>'/community-uploads/'+file.filename)),Number(result.lastInsertRowid));notifyCommunity(channel.community_id,{type:'community-messages-updated',communityId:channel.community_id,channelId:channel.id});res.status(201).json({id:Number(result.lastInsertRowid),imageUrl,imageExpiresAt,attachmentsJson:JSON.stringify(req.files.map(file=>'/community-uploads/'+file.filename))})
 }))

 app.post('/api/channels/:id/messages/gif',requireUser,(req,res)=>{if(denyRestricted(req,res,'messaging'))return;const channel=db.prepare('SELECT ch.* FROM community_channels ch JOIN community_members m ON m.community_id=ch.community_id WHERE ch.id=? AND m.user_id=?').get(Number(req.params.id),req.user.id);if(!channel||channel.kind!=='text'||!can(channel.community_id,req.user.id,'sendMessages',channel.id)||!can(channel.community_id,req.user.id,'attachFiles',channel.id))return denyPermission(res,'attachFiles');const imageUrl=safeKlipyUrl(req.body.url);if(!imageUrl)return res.status(400).json({error:'Choose a valid KLIPY GIF.'});const content=String(req.body.caption||'').trim(),deniedMention=deniedMentionPermission(channel.community_id,req.user.id,channel.id,content);{const tooLong=messageLengthError(req.user,content);if(tooLong)return res.status(400).json({error:tooLong,code:'MESSAGE_TOO_LONG',limit:messageLimitForUser(req.user)})}if(enforceAutomod(res,{communityId:channel.community_id,userId:req.user.id,channelId:channel.id,content}))return;if(deniedMention)return denyPermission(res,deniedMention);const replyToId=Math.max(0,Number(req.body.replyToId)||0),reply=replyToId?db.prepare('SELECT id FROM community_messages WHERE id=? AND channel_id=?').get(replyToId,channel.id):null;if(replyToId&&!reply)return res.status(400).json({error:'The message you are replying to is no longer available.'});const replyPing=Boolean(reply&&req.body.replyPing!==false),imageExpiresAt='',result=db.prepare('INSERT INTO community_messages(channel_id,user_id,content,image_url,image_expires_at,reply_to_id,reply_ping) VALUES(?,?,?,?,?,?,?)').run(channel.id,req.user.id,content,imageUrl,imageExpiresAt,reply?.id||null,Number(replyPing));notifyCommunity(channel.community_id,{type:'community-messages-updated',communityId:channel.community_id,channelId:channel.id});res.status(201).json({id:Number(result.lastInsertRowid),imageUrl,imageExpiresAt})})

 app.patch('/api/community-messages/:id',requireUser,(req,res)=>{
   const message=db.prepare('SELECT cm.*,ch.community_id FROM community_messages cm JOIN community_channels ch ON ch.id=cm.channel_id WHERE cm.id=?').get(Number(req.params.id))
   // Only people who can see the channel learn that the message exists or change it; authors who were kicked,
   // banned or lost access to the channel can no longer rewrite what they said there.
   if(!message||!can(message.community_id,req.user.id,'viewChannel',message.channel_id))return res.status(404).json({error:'Message not found.'})
   const own=message.user_id===req.user.id,mayManage=can(message.community_id,req.user.id,'manageMessages',message.channel_id)
   if(req.body.content!==undefined){if(!own)return denyPermission(res,'editOwnMessages');if(!can(message.community_id,req.user.id,'sendMessages',message.channel_id))return denyPermission(res,'sendMessages');if(message.system_json)return res.status(400).json({error:'System messages cannot be edited.'});const content=String(req.body.content).trim();if(!content)return res.status(400).json({error:'Write a message.'});const tooLong=messageLengthError(req.user,content);if(tooLong)return res.status(400).json({error:tooLong,code:'MESSAGE_TOO_LONG',limit:messageLimitForUser(req.user)});if(content!==String(message.content||'').trim()){if(enforceAutomod(res,{communityId:message.community_id,userId:req.user.id,channelId:message.channel_id,content}))return;const deniedMention=deniedMentionPermission(message.community_id,req.user.id,message.channel_id,content);if(deniedMention)return denyPermission(res,deniedMention);db.prepare("UPDATE community_messages SET content=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").run(content,message.id);if(message.published_at)db.prepare("UPDATE community_messages SET content=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE announcement_source_id=?").run(neutraliseEveryone(content),message.id)}}
   if(req.body.pinned!==undefined){
     if(!mayManage)return denyPermission(res,'manageMessages')
     if(message.system_json&&JSON.parse(message.system_json).type==='pin')return res.status(400).json({error:'Pin notices cannot be pinned.'})
     db.transaction(()=>{
       const pinned=Number(Boolean(req.body.pinned))
       const changed=db.prepare('UPDATE community_messages SET pinned=? WHERE id=? AND pinned<>?').run(pinned,message.id,pinned)
       if(pinned&&changed.changes)db.prepare('INSERT INTO community_messages(channel_id,user_id,content,system_json,allowed_mentions_json) VALUES(?,?,?,?,?)').run(message.channel_id,req.user.id,'Pinned a message.',JSON.stringify({type:'pin',targetId:message.id}),'[]')
     })()
   }
   if(req.body.suppressEmbeds!==undefined){if(!own&&!mayManage)return denyPermission(res,'manageMessages');db.prepare('UPDATE community_messages SET suppress_embeds=? WHERE id=?').run(Number(Boolean(req.body.suppressEmbeds)),message.id)}
   notifyCommunity(message.community_id,{type:'community-messages-updated',communityId:message.community_id,channelId:message.channel_id});res.status(204).end()
 })

 app.delete('/api/community-messages/:id',requireUser,(req,res)=>{
   const message=db.prepare('SELECT cm.*,ch.community_id FROM community_messages cm JOIN community_channels ch ON ch.id=cm.channel_id WHERE cm.id=?').get(Number(req.params.id))
   if(!message)return res.status(404).json({error:'Message not found.'})
   if(message.user_id!==req.user.id&&!can(message.community_id,req.user.id,'manageMessages',message.channel_id))return denyPermission(res,'manageMessages')
   if(message.user_id!==req.user.id&&denyModeration2fa(req,res,message.community_id))return // deleting someone else's message is moderation
   deleteCommunityMessage(message);res.status(204).end()
 })
 function deleteCommunityMessage(message){
   if(message.published_at)db.prepare("UPDATE community_messages SET content='[Original Message Deleted]',image_url='',attachments_json='[]',updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE announcement_source_id=?").run(message.id)
   db.prepare('DELETE FROM community_messages WHERE id=?').run(message.id);removeUnreferencedMedia(message.image_url);notifyCommunity(message.community_id,{type:'community-messages-updated',communityId:message.community_id,channelId:message.channel_id,deletedIds:[message.id]});
 }

 // A reaction is one emoji, as the picker sends it: a single Unicode emoji (skin tones, ZWJ sequences, flags and keycaps
 // included) or a custom emoji token, whose access validateSentEmojis has already checked.
 const emojiGraphemes=new Intl.Segmenter('en',{granularity:'grapheme'})
 const validReactionEmoji=value=>value.length<=40&&(/^:\d+_[a-z0-9_]+:$/.test(value)||[...emojiGraphemes.segment(value)].length===1&&(/\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(value)||value.includes(String.fromCharCode(0x20e3))))
 app.put('/api/community-messages/:id/reactions',requireUser,(req,res)=>{
   const message=db.prepare('SELECT cm.*,ch.community_id FROM community_messages cm JOIN community_channels ch ON ch.id=cm.channel_id WHERE cm.id=?').get(Number(req.params.id)),emoji=String(req.body.emoji||'').trim()
   if(!message)return res.status(404).json({error:'Message not found.'})
   if(denyRestricted(req,res,'messaging'))return
   const alreadyOnMessage=db.prepare('SELECT 1 FROM community_message_reactions WHERE message_id=? AND emoji=?').get(message.id,emoji)
   if(!mayToggleChannelReaction(req,message.community_id,message.channel_id,alreadyOnMessage))return denyPermission(res,'addReactions')
   if(!alreadyOnMessage){validateSentEmojis(req,res,()=>{});if(res.headersSent)return}
   if(!emoji)return res.status(400).json({error:'Choose a reaction.'})
   const exists=db.prepare('SELECT 1 FROM community_message_reactions WHERE message_id=? AND user_id=? AND emoji=?').get(message.id,req.user.id,emoji)
   // Reactions stored before this check can still be removed.
   if(!alreadyOnMessage&&!validReactionEmoji(emoji))return res.status(400).json({error:'Choose a reaction.'})
   if(exists)db.prepare('DELETE FROM community_message_reactions WHERE message_id=? AND user_id=? AND emoji=?').run(message.id,req.user.id,emoji)
   else db.prepare('INSERT INTO community_message_reactions(message_id,user_id,emoji) VALUES(?,?,?)').run(message.id,req.user.id,emoji)
   notifyCommunity(message.community_id,{type:'community-messages-updated',communityId:message.community_id,channelId:message.channel_id});res.status(204).end()
 })
 return {channelViewerIds,deleteCommunityMessage,forwardIntoChannel,polls};
}
