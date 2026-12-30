// Friends and friend requests.
import {defaultAvatarUrl} from '../default-avatars.js';
import {usersBlocked} from '../block-policy.js';

export function registerFriends({
 db,app,normalize,videoRetention,userBadges,isConnected,friendIds,notifyUsers,notifyFriendChange,notifyDm,profileFor,notifyFriendProfiles,
 isDeletedProfile,requireUser,mediaReferenceColumns,profileBannerSql,removeUnreferencedMedia,trackDiscardedUpload,notifyCommunity
}){
 const pairRequests=db.prepare('DELETE FROM friend_requests WHERE (sender_id=? AND receiver_id=?) OR (sender_id=? AND receiver_id=?)')
 const makeFriends=db.transaction((a,b)=>{pairRequests.run(a,b,b,a);db.prepare('INSERT OR IGNORE INTO friendships (user_one_id,user_two_id) VALUES (?,?)').run(Math.min(a,b),Math.max(a,b))})
 // Two people who both asked are friends. Tidies any pair left waiting on each other, and requests between people who already are.
 for(const pair of db.prepare('SELECT a.sender_id AS one,a.receiver_id AS two FROM friend_requests a JOIN friend_requests b ON b.sender_id=a.receiver_id AND b.receiver_id=a.sender_id WHERE a.sender_id<a.receiver_id').all())makeFriends(pair.one,pair.two)
 db.exec('DELETE FROM friend_requests WHERE EXISTS(SELECT 1 FROM friendships f WHERE f.user_one_id=MIN(sender_id,receiver_id) AND f.user_two_id=MAX(sender_id,receiver_id))')

 app.get('/api/friends',requireUser,(req,res)=>{
   const id=req.user.id
   const friends=db.prepare(`
    SELECT u.id,u.public_id,u.username,u.display_name,u.avatar_url,f.created_at AS friends_since,
      EXISTS(SELECT 1 FROM sessions s WHERE s.user_id=u.id AND s.expires_at>?) AS online
    FROM friendships f JOIN users u ON u.id=CASE WHEN f.user_one_id=? THEN f.user_two_id ELSE f.user_one_id END
    WHERE f.user_one_id=? OR f.user_two_id=? ORDER BY u.display_name COLLATE NOCASE
  `).all(new Date().toISOString(),id,id,id)
   const incoming=db.prepare('SELECT r.id,r.created_at,u.id AS user_id,u.username,u.display_name,u.avatar_url,u.status FROM friend_requests r JOIN users u ON u.id=r.sender_id WHERE r.receiver_id=? ORDER BY r.created_at DESC').all(id)
   const outgoing=db.prepare('SELECT r.id,r.created_at,u.id AS user_id,u.username,u.display_name,u.avatar_url FROM friend_requests r JOIN users u ON u.id=r.receiver_id WHERE r.sender_id=? ORDER BY r.created_at DESC').all(id)
   res.json({friends:friends.map(x=>{const profile=db.prepare('SELECT * FROM users WHERE id=?').get(x.id);return {...profileFor(profile,req.user.id),id:x.id,friendsSince:x.friends_since,publicId:x.public_id,username:x.username,displayName:x.display_name,avatarUrl:x.avatar_url,badges:userBadges(profile),online:isConnected(x.id)&&profile.status!=='invisible',status:profile.status==='invisible'?'offline':profile.status,customStatus:profile.custom_status,pronouns:profile.pronouns}}),incoming:incoming.map(x=>({id:x.id,userId:x.user_id,username:x.username,displayName:x.display_name,avatarUrl:x.avatar_url||defaultAvatarUrl(x.user_id),createdAt:x.created_at,online:isConnected(x.user_id)&&x.status!=='invisible',status:x.status==='invisible'?'offline':x.status})),outgoing:outgoing.map(x=>({id:x.id,userId:x.user_id,username:x.username,displayName:x.display_name,avatarUrl:x.avatar_url||defaultAvatarUrl(x.user_id),createdAt:x.created_at}))})
 })

 app.post('/api/friends/request',requireUser,(req,res)=>{
   const username=normalize(req.body.username).toLowerCase()
   const target=db.prepare('SELECT id,username,display_name,is_bot,settings_json FROM users WHERE username=? COLLATE NOCASE').get(username)
   if(!target||isDeletedProfile(target.id))return res.status(404).json({error:'No Mooted user has that username.'})
   if(target.is_bot||req.user.is_bot)return res.status(400).json({error:'Bots cannot send or receive friend requests.'})
   if(target.id===req.user.id)return res.status(400).json({error:'You cannot add yourself.'})
   if(usersBlocked(db,req.user.id,target.id))return res.status(403).json({error:'A friend request cannot be sent to this user.'})
   const one=Math.min(target.id,req.user.id),two=Math.max(target.id,req.user.id)
   if(db.prepare('SELECT 1 FROM friendships WHERE user_one_id=? AND user_two_id=?').get(one,two))return res.status(409).json({error:'You are already friends.'})
   const reverse=db.prepare('SELECT id FROM friend_requests WHERE sender_id=? AND receiver_id=?').get(target.id,req.user.id)
   if(reverse){
     makeFriends(req.user.id,target.id)
     notifyFriendChange(req.user.id,target.id);notifyFriendProfiles(req.user.id,target.id);return res.status(201).json({accepted:true,userId:target.id})
   }
   const requestPrivacy=JSON.parse(target.settings_json||'{}').friendRequests||'everyone'
   if(requestPrivacy!=='everyone'){
     const allowsMutuals=requestPrivacy==='friends of friends'||requestPrivacy==='friends of friends and community members'
     const allowsCommunity=requestPrivacy==='community members'||requestPrivacy==='friends of friends and community members'
     const senderFriends=new Set(allowsMutuals?friendIds(req.user.id):[]);
     const mutual=allowsMutuals&&friendIds(target.id).some(id=>senderFriends.has(id))
     // Everyone joins the home server with their account, so sharing only that one says nothing about knowing each other.
     const shared=allowsCommunity&&db.prepare('SELECT 1 FROM community_members mine JOIN community_members theirs ON theirs.community_id=mine.community_id WHERE mine.user_id=? AND theirs.user_id=? AND mine.community_id NOT IN (SELECT community_id FROM home_server) LIMIT 1').get(req.user.id,target.id)
     if(!mutual&&!shared)return res.status(403).json({error:'This person is not accepting friend requests from you.'})
   }
   try{const result=db.prepare('INSERT INTO friend_requests (sender_id,receiver_id) VALUES (?,?)').run(req.user.id,target.id);notifyFriendChange(req.user.id,target.id);res.status(201).json({request:{id:Number(result.lastInsertRowid),userId:target.id,username:target.username,displayName:target.display_name}})}
   catch(error){if(String(error.code).startsWith('SQLITE_CONSTRAINT'))return res.status(409).json({error:'A friend request is already pending.'});throw error}
 })

 app.post('/api/friends/requests/:id/accept',requireUser,(req,res)=>{
   const request=db.prepare('SELECT * FROM friend_requests WHERE id=? AND receiver_id=?').get(Number(req.params.id),req.user.id)
   if(!request||isDeletedProfile(request.sender_id))return res.status(404).json({error:'Friend request not found.'})
   if(db.prepare('SELECT 1 FROM users WHERE id IN (?,?) AND is_bot=1').get(request.sender_id,request.receiver_id))return res.status(400).json({error:'Bots cannot be added as friends.'})
   makeFriends(request.sender_id,request.receiver_id)
   notifyFriendChange(request.sender_id,request.receiver_id)
   notifyFriendProfiles(request.sender_id,request.receiver_id)
   res.status(204).end()
 })

 app.delete('/api/friends/requests/:id',requireUser,(req,res)=>{
   const request=db.prepare('SELECT * FROM friend_requests WHERE id=? AND (sender_id=? OR receiver_id=?)').get(Number(req.params.id),req.user.id,req.user.id)
   db.prepare('DELETE FROM friend_requests WHERE id=? AND (sender_id=? OR receiver_id=?)').run(Number(req.params.id),req.user.id,req.user.id)
   if(request)notifyFriendChange(request.sender_id,request.receiver_id)
   res.status(204).end()
 })

 app.delete('/api/friends/:userId',requireUser,(req,res)=>{
   const other=Number(req.params.userId),one=Math.min(other,req.user.id),two=Math.max(other,req.user.id)
   db.prepare('DELETE FROM friendships WHERE user_one_id=? AND user_two_id=?').run(one,two)
   notifyFriendChange(req.user.id,other)
   notifyFriendProfiles(req.user.id,other)
   res.status(204).end()
 })

 // Personal notes were removed. Notes people already saved stay in the database: account exports include them and account deletion erases them.
 // Uploaded images are kept for 7 days (14 with Mooted Plus), videos for 3 (5 with Plus), set by the uploader's plan when sent.
 // Once removed, image_url is cleared but image_expires_at stays so the message can say the attachment expired.
 const cleanupExpiredNoteImages=()=>{
   const expired=db.prepare("SELECT id,user_id,image_url FROM personal_notes WHERE image_url!='' AND image_expires_at!='' AND image_expires_at<=?").all(new Date().toISOString())
   for(const note of expired){db.prepare("UPDATE personal_notes SET image_url='' WHERE id=?").run(note.id);removeUnreferencedMedia(note.image_url)}
   if(expired.length)notifyUsers(expired.map(note=>note.user_id),{type:'notes-updated'})
 }
 const cleanupExpiredCommunityImages=()=>{
   const expired=db.prepare("SELECT cm.id,cm.image_url,ch.id AS channelId,ch.community_id AS communityId FROM community_messages cm JOIN community_channels ch ON ch.id=cm.channel_id WHERE cm.image_url<>'' AND cm.image_expires_at<>'' AND cm.image_expires_at<=?").all(new Date().toISOString())
   for(const message of expired){db.prepare("UPDATE community_messages SET image_url='',attachments_json='[]' WHERE id=?").run(message.id);removeUnreferencedMedia(message.image_url)}
   for(const message of new Map(expired.map(item=>[item.channelId,item])).values())notifyCommunity(message.communityId,{type:'community-messages-updated',communityId:message.communityId,channelId:message.channelId})
 }
 const cleanupExpiredDirectImages=()=>{
   const expired=db.prepare("SELECT id,conversation_id AS conversationId,image_url FROM direct_messages WHERE image_url<>'' AND image_expires_at<>'' AND image_expires_at<=?").all(new Date().toISOString())
   for(const message of expired){db.prepare("UPDATE direct_messages SET image_url='',attachments_json='[]' WHERE id=?").run(message.id);removeUnreferencedMedia(message.image_url);notifyDm(message.conversationId)}
 }

 const cleanupExpiredForumImages=()=>{
  for(const table of ['community_forum_posts','community_forum_replies']){
  const rows=db.prepare('SELECT id,image_url FROM '+table+" WHERE image_url<>'' AND image_expires_at<>'' AND datetime(image_expires_at)<=datetime(?)").all(new Date().toISOString());
  for(const row of rows){db.prepare('UPDATE '+table+" SET image_url='' WHERE id=?").run(row.id);removeUnreferencedMedia(row.image_url)}
  }
 }
 db.exec(`CREATE INDEX IF NOT EXISTS idx_users_profile_banner ON users(${profileBannerSql('settings_json')})`)
 for(const [table,column] of mediaReferenceColumns)trackDiscardedUpload(table,column,value=>value)
 trackDiscardedUpload('users','settings_json',profileBannerSql)
 videoRetention.cleanup()
 cleanupExpiredNoteImages()
 cleanupExpiredCommunityImages()
 cleanupExpiredDirectImages()
 cleanupExpiredForumImages()
 setInterval(()=>{videoRetention.cleanup();cleanupExpiredNoteImages();cleanupExpiredCommunityImages();cleanupExpiredDirectImages();cleanupExpiredForumImages()},60*1000).unref()

 db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(new Date().toISOString())
}
