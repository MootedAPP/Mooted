// The list of servers, reading them, Discovery and making a new one.
import {registerServerFolders} from '../server-folders-api.js';
import fs from 'node:fs';

export function registerServerList({
 db,uniquePublicId,inviteCode,defaultRolePermissions,app,normalize,plusEntitlements,voiceRooms,notifyUsers,requireUser,denyRestricted,
 communityMembership,communityPermissions,can,welcomeNewMember,communityIconUpload,compressCommunityImage,communityIdsForUser,communitySummary,
 denyPausedInvites,communityLiveCounts,blockedCommunityName,notifyCommunity,auditCommunity,channelMentionCount
}){
 app.get('/api/communities',requireUser,(req,res)=>{
   const rows=db.prepare('SELECT c.* FROM communities c JOIN community_members m ON m.community_id=c.id LEFT JOIN community_user_order o ON o.user_id=m.user_id AND o.community_id=c.id WHERE m.user_id=? ORDER BY COALESCE(o.position,1000000),m.joined_at,c.id').all(req.user.id)
   // One grouped query per community finds the text channels with messages after the viewer's read marker; only those are then checked
   // for access and counted for mentions. Every text channel used to cost two permission resolutions and two counts per request.
   const pending=db.prepare(`SELECT channel.id,SUM(CASE WHEN message.user_id<>? OR COALESCE(reading.manual_unread,0)=1 THEN 1 ELSE 0 END) AS count FROM community_channels channel
    LEFT JOIN community_channel_reads reading ON reading.channel_id=channel.id AND reading.user_id=?
    JOIN community_messages message ON message.channel_id=channel.id AND message.id>COALESCE(reading.last_read_message_id,0)
    WHERE channel.community_id=? AND channel.kind='text' GROUP BY channel.id
    UNION ALL SELECT channel.id,SUM(CASE WHEN activity.user_id<>? OR COALESCE(reading.manual_unread,0)=1 THEN 1 ELSE 0 END) AS count
    FROM community_channels channel
    LEFT JOIN community_channel_reads reading ON reading.channel_id=channel.id AND reading.user_id=?
    JOIN forum_channel_activity activity ON activity.channel_id=channel.id AND activity.id>COALESCE(reading.last_read_message_id,0)
    WHERE channel.community_id=? AND channel.kind='forum' GROUP BY channel.id ORDER BY 1`)
   const voicePeersNow=[...voiceRooms.values()].flatMap(room=>[...room.values()])
   const communities=rows.map(row=>{
     const voiceMembers=[...new Map(voicePeersNow.filter(peer=>peer.communityId===row.id&&can(row.id,req.user.id,'viewChannel',peer.channelId)).map(peer=>[peer.userId,{...peer.participant,peerId:undefined}])).values()].slice(0,12) // Only rooms the viewer can see, and no peer IDs outside the room.
     const readableChannels=pending.all(req.user.id,req.user.id,row.id,req.user.id,req.user.id,row.id).filter(channel=>{const permissions=communityPermissions(row.id,req.user.id,channel.id);return Boolean(permissions?.viewChannel&&permissions.readHistory)})
     // Each channel's pings go along with the server's total, so both numbers change together (client: src/channel-pings.js).
     const channelMentions=Object.fromEntries(readableChannels.map(channel=>[channel.id,channelMentionCount(channel.id,req.user.id)]).filter(([,count])=>count>0))
     const mentionCount=Object.values(channelMentions).reduce((total,count)=>total+count,0)
     const unreadChannels=readableChannels.filter(channel=>channel.count>0)
     const unreadCount=unreadChannels.reduce((total,channel)=>total+channel.count,0)
     return {...communitySummary(row,req.user.id),...communityLiveCounts(row.id),voiceMembers,mentionCount,channelMentions,unreadCount,unreadChannelIds:unreadChannels.map(channel=>channel.id)}
   })
   res.json({communities,folders:serverFolders(req.user.id)})
 })

 // Tells every device of an account how far it has read, so that nothing has to be read twice (client: src/channel-reads.js).
 const channelPosition=db.prepare(`SELECT reading.channel_id AS channelId,reading.last_read_message_id AS messageId,reading.manual_unread AS manual,
  reading.last_read_message_id>=CASE WHEN channel.kind='forum' THEN (SELECT COALESCE(MAX(id),0) FROM forum_channel_activity WHERE channel_id=channel.id) ELSE (SELECT COALESCE(MAX(id),0) FROM community_messages WHERE channel_id=channel.id) END AS caughtUp
  FROM community_channel_reads reading JOIN community_channels channel ON channel.id=reading.channel_id WHERE reading.user_id=? AND reading.channel_id=?`)
 const notifyChannelReads=(userId,channelIds)=>{const reads=channelIds.map(id=>channelPosition.get(userId,id)).filter(Boolean).map(read=>({...read,manual:Boolean(read.manual),caughtUp:Boolean(read.caughtUp)}));if(reads.length)notifyUsers([userId],{type:'channels-read',reads})}
 app.put('/api/communities/:id/read',requireUser,(req,res)=>{
   const communityId=Number(req.params.id)
   if(!communityMembership(communityId,req.user.id))return res.status(404).json({error:'Community not found.'})
   const channels=db.prepare("SELECT id,kind FROM community_channels WHERE community_id=? AND kind IN ('text','forum')").all(communityId).filter(channel=>can(communityId,req.user.id,'viewChannel',channel.id)&&can(communityId,req.user.id,'readHistory',channel.id))
   const latest=db.prepare('SELECT COALESCE(MAX(id),0) AS messageId FROM community_messages WHERE channel_id=?')
   const save=db.prepare(`INSERT INTO community_channel_reads(user_id,channel_id,last_read_message_id,manual_unread,updated_at) VALUES(?,?,?,?,CURRENT_TIMESTAMP)
    ON CONFLICT(user_id,channel_id) DO UPDATE SET last_read_message_id=excluded.last_read_message_id,manual_unread=0,updated_at=CURRENT_TIMESTAMP`)
   const reads=channels.map(channel=>({channelId:channel.id,messageId:channel.kind==='forum'?db.prepare('SELECT COALESCE(MAX(id),0) AS id FROM forum_channel_activity WHERE channel_id=?').get(channel.id).id:latest.get(channel.id).messageId}))
   db.transaction(()=>reads.forEach(read=>save.run(req.user.id,read.channelId,read.messageId,0)))()
   notifyChannelReads(req.user.id,reads.map(read=>read.channelId))
   res.json({reads})
 })

 const validCommunityOrderIds=(userId,values)=>[...new Set((Array.isArray(values)?values:[]).map(Number).filter(Number.isFinite))].filter(id=>db.prepare('SELECT 1 FROM community_members WHERE user_id=? AND community_id=?').get(userId,id))
 const saveCommunityPosition=db.prepare('INSERT INTO community_user_order(user_id,community_id,position) VALUES(?,?,?) ON CONFLICT(user_id,community_id) DO UPDATE SET position=excluded.position')
 const serverFolders=registerServerFolders({app,db,requireUser,saveOrder:saveCommunityPosition,notifyUsers:(...args)=>notifyUsers(...args)});
 // Folders used to be kept with the other settings.
 db.transaction(()=>{
   for(const user of db.prepare("SELECT id,settings_json FROM users WHERE CASE WHEN json_valid(settings_json) THEN json_type(settings_json,'$.serverFolders') IS NOT NULL ELSE 0 END").all()){
     const {serverFolders:layout,...settings}=JSON.parse(user.settings_json)
     if(Array.isArray(layout))db.prepare('INSERT OR IGNORE INTO user_server_folders(user_id,layout_json) VALUES(?,?)').run(user.id,JSON.stringify(layout))
     db.prepare('UPDATE users SET settings_json=? WHERE id=?').run(JSON.stringify(settings),user.id)
   }
 })()
 app.put('/api/communities/reorder',requireUser,(req,res)=>{const ids=validCommunityOrderIds(req.user.id,req.body.communityIds);if(!ids.length)return res.status(400).json({error:'Choose communities to reorder.'});db.transaction(()=>ids.forEach((id,index)=>saveCommunityPosition.run(req.user.id,id,index)))();res.status(204).end()})

 app.get('/api/discovery',requireUser,(req,res)=>{
   const joined=new Set(communityIdsForUser(req.user.id))
   const rows=db.prepare(`SELECT c.*,da.community_type AS communityType,da.description AS discoveryDescription,da.primary_language AS primaryLanguage,da.tags_json AS tagsJson FROM discovery_applications da JOIN communities c ON c.id=da.community_id WHERE da.status='approved' AND da.id=(SELECT MAX(latest.id) FROM discovery_applications latest WHERE latest.community_id=da.community_id) ORDER BY da.reviewed_at DESC,da.id DESC`).all()
   const communities=rows.filter(row=>JSON.parse(row.settings_json||'{}').discoverable).map(row=>{
     return {...communitySummary(row,req.user.id),description:row.description||row.discoveryDescription||'',serverTag:db.prepare('SELECT name,badge,color FROM server_tags WHERE community_id=?').get(row.id)||null,category:row.communityType||'other',primaryLanguage:row.primaryLanguage||'English',tags:JSON.parse(row.tagsJson||'[]'),...communityLiveCounts(row.id),joined:joined.has(row.id)}
   })
   res.json({communities})
 })

 // Listed in Discovery right now: switched on, and the newest application is approved. Anyone may join these.
 function inDiscovery(community){return Boolean(JSON.parse(community.settings_json||'{}').discoverable)&&db.prepare('SELECT status FROM discovery_applications WHERE community_id=? ORDER BY id DESC LIMIT 1').get(community.id)?.status==='approved'}
 app.post('/api/discovery/:id/join',requireUser,(req,res)=>{
   const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id))
   if(!community||!inDiscovery(community))return res.status(404).json({error:'This community is not available in Discovery.'})
   if(db.prepare('SELECT 1 FROM community_bans WHERE community_id=? AND user_id=?').get(community.id,req.user.id))return res.status(403).json({error:'You are banned from this community.'})
   if(denyPausedInvites(req,res,community))return
   if(!db.prepare('SELECT 1 FROM community_members WHERE community_id=? AND user_id=?').get(community.id,req.user.id)){const entitlements=plusEntitlements(req.user.id),communityCount=db.prepare('SELECT COUNT(*) AS count FROM community_members WHERE user_id=?').get(req.user.id).count;if(communityCount>=entitlements.maxCommunities)return res.status(403).json({error:`You can be in up to ${entitlements.maxCommunities} servers${entitlements.active?'':' on Free (20 with Mooted Plus)'}. Leave a server to join or create another.`,code:'SERVER_LIMIT',limit:entitlements.maxCommunities})}
   const joinedNow=db.prepare("INSERT OR IGNORE INTO community_members (community_id,user_id,role) VALUES (?,?,'member')").run(community.id,req.user.id).changes>0
   const everyone=db.prepare("SELECT id FROM community_roles WHERE community_id=? AND name='@everyone'").get(community.id)
   if(everyone)db.prepare('INSERT OR IGNORE INTO community_member_roles(community_id,user_id,role_id) VALUES(?,?,?)').run(community.id,req.user.id,everyone.id)
   if(joinedNow)welcomeNewMember(community.id,req.user.id)
   if(joinedNow)auditCommunity(community.id,req.user.id,'MEMBER_JOIN',req.user.username,'Joined through Discovery')
   notifyCommunity(community.id,{type:'communities-updated',communityId:community.id})
   res.json({community:communitySummary(community,req.user.id)})
 })

 app.post('/api/communities',requireUser,(req,res)=>communityIconUpload.single('icon')(req,res,async error=>{
   if(denyRestricted(req,res,'communities')){if(req.file)fs.rm(req.file.path,{force:true},()=>{});return}
   const entitlements=plusEntitlements(req.user.id),communityCount=db.prepare('SELECT COUNT(*) AS count FROM community_members WHERE user_id=?').get(req.user.id).count
   if(communityCount>=entitlements.maxCommunities){if(req.file)fs.rm(req.file.path,{force:true},()=>{});return res.status(403).json({error:`You can be in up to ${entitlements.maxCommunities} servers${entitlements.active?'':' on Free (20 with Mooted Plus)'}. Leave a server to join or create another.`,code:'SERVER_LIMIT',limit:entitlements.maxCommunities})}
   if(error?.code==='LIMIT_FILE_SIZE')return res.status(413).json({error:'Community icons must be 3 MB or smaller.'})
   if(error)return res.status(400).json({error:'Choose a JPG, JPEG, or PNG icon.'})
   const name=normalize(req.body.name)
   if(name.length<2||name.length>100){if(req.file)fs.rm(req.file.path,{force:true},()=>{});return res.status(400).json({error:'Community names must be 2–100 characters.'})}
   if(blockedCommunityName(name)){if(req.file)fs.rm(req.file.path,{force:true},()=>{});return res.status(400).json({error:'That community name contains language that is not allowed.'})}
   const publicId=uniquePublicId('communities')
   const inviteCodeValue=inviteCode()
   let iconUrl='';if(req.file){try{const compressed=await compressCommunityImage(req.file);iconUrl=`/community-uploads/${compressed.filename}`}catch{fs.rm(req.file.path,{force:true},()=>{});return res.status(400).json({error:'That image could not be processed.'})}}
   const created=db.transaction(()=>{
     const result=db.prepare('INSERT INTO communities (public_id,owner_id,name,icon_url,invite_code) VALUES (?,?,?,?,?)').run(publicId,req.user.id,name,iconUrl,inviteCodeValue)
     const communityId=Number(result.lastInsertRowid)
     db.prepare("INSERT INTO community_members (community_id,user_id,role) VALUES (?,?,'owner')").run(communityId,req.user.id)
     const everyoneId=Number(db.prepare("INSERT INTO community_roles(community_id,name,color,permissions_json,position) VALUES(?,'@everyone','',?,0)").run(communityId,JSON.stringify(defaultRolePermissions)).lastInsertRowid)
     const textCategory=Number(db.prepare("INSERT INTO community_categories(community_id,name,position) VALUES(?,'Text Channels',0)").run(communityId).lastInsertRowid)
     const voiceCategory=Number(db.prepare("INSERT INTO community_categories(community_id,name,position) VALUES(?,'Voice Channels',1)").run(communityId).lastInsertRowid)
     db.prepare("INSERT INTO community_channels (public_id,community_id,name,kind,position,category_id) VALUES (?,?,?,'text',0,?)").run(uniquePublicId('community_channels'),communityId,'general',textCategory)
     db.prepare("INSERT INTO community_channels (public_id,community_id,name,kind,position,category_id) VALUES (?,?,?,'voice',1,?)").run(uniquePublicId('community_channels'),communityId,'General',voiceCategory)
     db.prepare('INSERT OR IGNORE INTO community_member_roles(community_id,user_id,role_id) VALUES(?,?,?)').run(communityId,req.user.id,everyoneId)
     auditCommunity(communityId,req.user.id,'COMMUNITY_CREATE',name,'Community created')
     return db.prepare('SELECT * FROM communities WHERE id=?').get(communityId)
   })()
   notifyUsers([req.user.id],{type:'communities-updated'})
   res.status(201).json({community:communitySummary(created,req.user.id)})
 }))
 return {inDiscovery,channelPosition,notifyChannelReads};
}
