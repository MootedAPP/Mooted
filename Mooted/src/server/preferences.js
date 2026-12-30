// Your own notification settings and favourite channels.

export function registerPreferences({
 db,app,notifyUsers,requireUser,can,blockedCommunityName,defaultNotificationLevel
}){
 app.get('/api/communities/:id/preferences',requireUser,(req,res)=>{
   if(!db.prepare('SELECT 1 FROM community_members WHERE community_id=? AND user_id=?').get(Number(req.params.id),req.user.id))return res.status(403).json({error:'Not a member.'})
   const row=db.prepare('SELECT * FROM community_user_preferences WHERE community_id=? AND user_id=?').get(Number(req.params.id),req.user.id)
   const fallback=defaultNotificationLevel(db.prepare('SELECT settings_json FROM communities WHERE id=?').get(Number(req.params.id))?.settings_json)
   res.json({preferences:{notificationLevel:fallback,...JSON.parse(row?.settings_json||'{}')},profile:{nickname:row?.nickname||'',bio:row?.bio||''}})
 })

 app.patch('/api/communities/:id/preferences',requireUser,(req,res)=>{
   const communityId=Number(req.params.id)
   if(!db.prepare('SELECT 1 FROM community_members WHERE community_id=? AND user_id=?').get(communityId,req.user.id))return res.status(403).json({error:'Not a member.'})
   const current=db.prepare('SELECT * FROM community_user_preferences WHERE community_id=? AND user_id=?').get(communityId,req.user.id)
   // Changing your own nickname needs Change Nickname here too, as on the nickname route. Without it the stored nickname is kept:
   // the profile dialog always sends the nickname back, so the request is not refused.
   const mayRename=can(communityId,req.user.id,'changeNickname')
   const preferences={...JSON.parse(current?.settings_json||'{}'),...(req.body.preferences&&typeof req.body.preferences==='object'?req.body.preferences:{})},nickname=mayRename?String(req.body.nickname??current?.nickname??'').trim().slice(0,32):current?.nickname||'',bio=String(req.body.bio??current?.bio??'').trim().slice(0,300)
   if(nickname&&blockedCommunityName(nickname))return res.status(400).json({error:'That community profile name contains language that is not allowed.'})
   db.prepare('INSERT INTO community_user_preferences(community_id,user_id,settings_json,nickname,bio) VALUES(?,?,?,?,?) ON CONFLICT(community_id,user_id) DO UPDATE SET settings_json=excluded.settings_json,nickname=excluded.nickname,bio=excluded.bio').run(communityId,req.user.id,JSON.stringify(preferences),nickname,bio)
   res.json({preferences,profile:{nickname,bio}})
 })

 // Favourite channels across every server you are in, for the Favourites view in the server rail.
 app.get('/api/me/favourite-channels',requireUser,(req,res)=>{
   const channels=[]
   for(const row of db.prepare('SELECT p.community_id AS communityId,p.settings_json AS settingsJson FROM community_user_preferences p JOIN community_members m ON m.community_id=p.community_id AND m.user_id=p.user_id WHERE p.user_id=?').all(req.user.id)){
     const options=JSON.parse(row.settingsJson||'{}').channelOptions||{},ids=Object.keys(options).filter(id=>options[id]?.favourite===true).map(Number)
     if(!ids.length)continue
     const community=db.prepare('SELECT id,public_id AS publicId,name,icon_url AS iconUrl FROM communities WHERE id=?').get(row.communityId)
     if(!community)continue
     for(const channel of db.prepare(`SELECT id,public_id AS publicId,name,kind,announcement,stage,media,position FROM community_channels WHERE community_id=? AND id IN (${ids.map(()=>'?').join(',')}) ORDER BY position,id`).all(community.id,...ids))
       if(can(community.id,req.user.id,'viewChannel',channel.id))channels.push({...channel,announcement:Boolean(channel.announcement),stage:Boolean(channel.stage),media:Boolean(channel.media),community})
   }
   res.json({channels})
 })
 app.patch('/api/channels/:id/preferences',requireUser,(req,res)=>{
   const channel=db.prepare('SELECT * FROM community_channels WHERE id=?').get(Number(req.params.id))
   if(!channel||!can(channel.community_id,req.user.id,'viewChannel',channel.id))return res.status(404).json({error:'Channel not found.'})
   const row=db.prepare('SELECT * FROM community_user_preferences WHERE community_id=? AND user_id=?').get(channel.community_id,req.user.id),settings=JSON.parse(row?.settings_json||'{}'),options={...(settings.channelOptions?.[channel.id]||{})}
   for(const key of ['favourite','pinned'])if(Object.hasOwn(req.body,key)){if(typeof req.body[key]!=='boolean')return res.status(400).json({error:'Invalid channel preference.'});options[key]=req.body[key]}
   if(Object.hasOwn(req.body,'notificationLevel')){if(!['inherit','all','mentions','nothing'].includes(req.body.notificationLevel))return res.status(400).json({error:'Choose a notification level.'});options.notificationLevel=req.body.notificationLevel}
   if(Object.hasOwn(req.body,'muteUntil')){const value=Number(req.body.muteUntil);if(!Number.isFinite(value)||value<0||value>Date.now()+366*86400000)return res.status(400).json({error:'Choose a valid mute duration.'});options.muteUntil=value}
   settings.channelOptions={...settings.channelOptions,[channel.id]:options}
   db.prepare('INSERT INTO community_user_preferences(community_id,user_id,settings_json,nickname,bio) VALUES(?,?,?,?,?) ON CONFLICT(community_id,user_id) DO UPDATE SET settings_json=excluded.settings_json').run(channel.community_id,req.user.id,JSON.stringify(settings),row?.nickname||'',row?.bio||'')
   notifyUsers([req.user.id],{type:'communities-updated',communityId:channel.community_id});res.json({preferences:options})
 })
}
