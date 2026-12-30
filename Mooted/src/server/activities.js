// Games in voice channels and calls.
import {dmBlocked} from '../block-policy.js';
import {mountChessGames} from '../chess-games.js';
import {ONLINE_PLAY} from '../activities/chess-options.js';
import {mountChessOnline} from '../chess-online.js';

export function registerActivities({
 db,app,voiceRooms,chessRatings,chessGames,voiceActivities,chessOnline,notifyUsers,dmMembership,deletedDm,requireUser,can,notifyCommunity,later
}){
 // ---- Voice activities -------------------------------------------------------------
 // `activity` (the oldest running one) is kept for older clients; `activities` lists all of them.
 const activitySummary=channelId=>voiceActivities.summaries(channelId)[0]||null
 const activitiesPayload=(channelId,viewerId,activityId)=>{const activities=voiceActivities.views(channelId,viewerId);return {activity:(activityId&&activities.find(item=>item.id===activityId))||activities[0]||null,activities,maxActivities:voiceActivities.max}}
 const voiceRoomUserIds=channelId=>[...new Set([...(voiceRooms.get(channelId)?.values()||[])].map(peer=>peer.userId))]
 const inVoiceRoom=(channelId,userId)=>voiceRoomUserIds(channelId).includes(userId)
 // Each participant gets their own view (WordGuess hides other players' letters and the answer).
 const broadcastActivity=(channelId,communityId,activityId)=>{for(const userId of voiceRoomUserIds(channelId))notifyUsers([userId],{type:'voice-activity',channelId,activityId:activityId||null,...activitiesPayload(channelId,userId,activityId)});if(communityId)notifyCommunity(communityId,{type:'voice-rooms-updated',communityId})}
 const requestedActivityId=req=>{const value=req.body?.activityId??req.query?.activityId;return value?String(value).slice(0,64):''}
 const activityError=(res,error)=>res.status(error.status||400).json({error:error.message||'That move isn’t allowed.'})
 // DM calls run activities too: the same people who may join the call may open them, and only the one who started it can end it.
 const dmActivityChannel=(req,res)=>{const dmId=Number(/^dm:(\d+)$/.exec(req.params.id)?.[1]);if(!dmId)return null;if(!dmMembership(dmId,req.user.id)||!later.messageRequests.canSend(dmId,req.user.id)||deletedDm(dmId)||later.personalNotes.is(dmId)||dmBlocked(db,dmId,req.user.id)){res.status(404).json({error:'Conversation not found.'});return null}return {id:`dm:${dmId}`,community_id:null}}
 const activityChannel=(req,res)=>{if(String(req.params.id).startsWith('dm:'))return dmActivityChannel(req,res)||(res.headersSent||res.status(404).json({error:'Conversation not found.'}),null);const channel=db.prepare("SELECT * FROM community_channels WHERE id=? AND kind='voice'").get(Number(req.params.id));if(!channel||!can(channel.community_id,req.user.id,'viewChannel',channel.id)){res.status(404).json({error:'Voice channel not found.'});return null}return channel}
 mountChessGames({app,requireUser,games:chessGames,ratings:chessRatings,activityChannel})
 if(ONLINE_PLAY)mountChessOnline({app,requireUser,online:chessOnline,ratings:chessRatings,activityChannel,inVoiceRoom,reply:(req,res,channel,activityId)=>{broadcastActivity(channel.id,channel.community_id,activityId);res.json(activitiesPayload(channel.id,req.user.id,activityId))}})
 app.get('/api/channels/:id/activity',requireUser,(req,res)=>{const channel=activityChannel(req,res);if(!channel)return;res.json(activitiesPayload(channel.id,req.user.id,requestedActivityId(req)))})
 // Starting another activity never replaces the running ones (up to voiceActivities.max per channel).
 app.post('/api/channels/:id/activity',requireUser,(req,res)=>{
   const channel=activityChannel(req,res);if(!channel)return
   if(!inVoiceRoom(channel.id,req.user.id))return res.status(403).json({error:'Join the voice channel to start an activity.'})
   let activity;try{activity=voiceActivities.start(channel.id,req.body.game,req.user.id)}catch(error){return activityError(res,error)}
   broadcastActivity(channel.id,channel.community_id,activity.id);res.status(201).json(activitiesPayload(channel.id,req.user.id,activity.id))
 })
 // `activityId` picks the activity; without it the oldest one is used (older clients).
 app.post('/api/channels/:id/activity/action',requireUser,(req,res)=>{
   const channel=activityChannel(req,res);if(!channel)return
   const activityId=requestedActivityId(req)
   if(!voiceActivities.find(channel.id,activityId))return activityId?res.status(409).json({error:'That activity has ended.'}):res.status(404).json({error:'No activity is running.'})
   if(!inVoiceRoom(channel.id,req.user.id))return res.status(403).json({error:'Join the voice channel to play.'})
   const action=req.body.action&&typeof req.body.action==='object'?req.body.action:null;if(!action)return res.status(400).json({error:'Invalid action.'})
   let activity;try{activity=voiceActivities.act(channel.id,activityId,req.user.id,action)}catch(error){return activityError(res,error)}
   broadcastActivity(channel.id,channel.community_id,activity.id);res.json(activitiesPayload(channel.id,req.user.id,activity.id))
 })
 app.post('/api/channels/:id/activity/join',requireUser,(req,res)=>{
   const channel=activityChannel(req,res);if(!channel)return
   if(!inVoiceRoom(channel.id,req.user.id))return res.status(403).json({error:'Join the voice channel to play.'})
   let activity;try{activity=voiceActivities.join(channel.id,requestedActivityId(req),req.user.id)}catch(error){return activityError(res,error)}
   broadcastActivity(channel.id,channel.community_id,activity.id);res.json(activitiesPayload(channel.id,req.user.id,activity.id))
 })
 // Leaving one activity leaves the others alone; the activity ends when its last member leaves.
 app.post('/api/channels/:id/activity/leave',requireUser,(req,res)=>{
   const channel=activityChannel(req,res);if(!channel)return
   const {activity,ended}=voiceActivities.leave(channel.id,requestedActivityId(req),req.user.id)
   if(activity)broadcastActivity(channel.id,channel.community_id,ended?null:activity.id)
   res.json({...activitiesPayload(channel.id,req.user.id),ended})
 })
 app.delete('/api/channels/:id/activity',requireUser,(req,res)=>{
   const channel=activityChannel(req,res);if(!channel)return
   const activity=voiceActivities.find(channel.id,requestedActivityId(req));if(!activity)return res.status(204).end()
   if(activity.startedBy!==req.user.id&&!can(channel.community_id,req.user.id,'manageChannels',channel.id))return res.status(403).json({error:'Only the person who started the activity can end it.'})
   voiceActivities.end(channel.id,activity.id,req.user.id);broadcastActivity(channel.id,channel.community_id);res.status(204).end()
 })

 // Card data for app/bot install links posted in chat (public apps, or your own).
 app.get('/api/app-card/:id',requireUser,(req,res)=>{
   const row=db.prepare("SELECT a.id,a.name,a.description,a.icon_url AS iconUrl,a.tags_json AS tagsJson,a.owner_id AS ownerId,b.discovery_json AS listingJson,b.public,u.avatar_url AS avatarUrl,u.bot_verified AS verified FROM developer_applications a JOIN developer_bots b ON b.application_id=a.id JOIN users u ON u.id=b.user_id WHERE a.id=? AND a.deleted_at IS NULL").get(String(req.params.id||''))
   if(!row||(!row.public&&row.ownerId!==req.user.id))return res.status(404).json({error:'App not found.'})
   let listing={};try{listing=JSON.parse(row.listingJson||'{}')}catch{}
   let tags=[];try{tags=listing.tags??JSON.parse(row.tagsJson||'[]')}catch{}
   res.json({app:{id:row.id,name:row.name,description:listing.description??row.description??'',tags:Array.isArray(tags)?tags.slice(0,8):[],bannerUrl:listing.bannerUrl||'',iconUrl:row.iconUrl||'',avatarUrl:row.avatarUrl||'',verified:Boolean(row.verified)}})
 })
 return {broadcastActivity,voiceRoomUserIds,activitySummary};
}
