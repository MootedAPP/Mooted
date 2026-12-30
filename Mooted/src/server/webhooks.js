// Webhooks and followed channels.
import crypto from 'node:crypto';
import {refreshAvatarAccent} from '../avatar-accent.js';
import fs from 'node:fs';

export function registerWebhooks({
 communityUploadDir,db,uniquePublicId,app,siteOrigin,normalize,requireUser,can,denyPermission,storedMediaPath,communityIconUpload,compressCommunityImage,
 auditCommunity
}){
 const WEBHOOK_CHANNEL_KINDS=['text','rules','announcement'],MAX_WEBHOOKS_PER_COMMUNITY=15,WEBHOOK_MESSAGES_PER_MINUTE=30
 const webhookUrl=token=>`${siteOrigin}/api/webhooks/${token}`
 const webhookTarget=(communityId,userId,channelId)=>{const channel=db.prepare(`SELECT id FROM community_channels WHERE id=? AND community_id=? AND kind IN (${WEBHOOK_CHANNEL_KINDS.map(()=>'?').join(',')})`).get(Number(channelId),communityId,...WEBHOOK_CHANNEL_KINDS);return channel&&can(communityId,userId,'viewChannel',channel.id)&&can(communityId,userId,'sendMessages',channel.id)?channel:null}
 const visibleWebhooks=(communityId,userId,channelId=null)=>db.prepare(`SELECT w.id,w.name,w.channel_id AS channelId,w.token,w.created_at AS createdAt,w.avatar_url AS avatarUrl,u.display_name AS creatorName FROM community_webhooks w LEFT JOIN users u ON u.id=w.creator_id WHERE w.community_id=?${channelId?' AND w.channel_id=?':''} ORDER BY w.id DESC`).all(...(channelId?[communityId,channelId]:[communityId])).filter(hook=>can(communityId,userId,'viewChannel',hook.channelId)).map(hook=>({...hook,url:webhookUrl(hook.token)}))
 const webhookUser=webhook=>{
   if(webhook.user_id&&db.prepare('SELECT 1 FROM users WHERE id=? AND is_bot=1').get(webhook.user_id))return webhook.user_id
   const id=Number(db.prepare('INSERT INTO users(email,username,display_name,password_hash,birthday,public_id,is_bot,avatar_url,settings_json) VALUES(?,?,?,?,?,?,1,?,?)').run(`webhook-${webhook.id}-${crypto.randomBytes(6).toString('hex')}@webhooks.mooted.invalid`,'_webhook_'+crypto.randomBytes(10).toString('hex'),webhook.name,'!webhook-account-no-interactive-login!','2000-01-01',uniquePublicId('users'),'','{}').lastInsertRowid)
   db.prepare('UPDATE community_webhooks SET user_id=? WHERE id=?').run(id,webhook.id);if(webhook.avatar_url)db.prepare('UPDATE users SET avatar_url=? WHERE id=?').run(webhook.avatar_url,id);return id
 }
 const webhookHits=new Map()
 const webhookLimited=id=>{const now=Date.now(),recent=(webhookHits.get(id)||[]).filter(time=>now-time<60000);const limited=recent.length>=WEBHOOK_MESSAGES_PER_MINUTE;if(!limited)recent.push(now);webhookHits.delete(id);webhookHits.set(id,recent);while(webhookHits.size>5000)webhookHits.delete(webhookHits.keys().next().value);return limited}
 const neutraliseMassMentions=text=>String(text).replace(/@(everyone|here)\b/gi,'@​$1').replace(/<@&(\d+)>/g,'@​role')

 app.get('/api/communities/:id/webhooks',requireUser,(req,res)=>{
   const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id));if(!community||!can(community.id,req.user.id,'manageWebhooks'))return denyPermission(res,'manageWebhooks')
   res.json({webhooks:visibleWebhooks(community.id,req.user.id)})
 })

 app.post('/api/communities/:id/webhooks',requireUser,(req,res)=>{
   const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id)),name=normalize(req.body.name||'Mooted webhook').slice(0,80),channelId=Number(req.body.channelId)
   if(!community||!can(community.id,req.user.id,'manageWebhooks'))return denyPermission(res,'manageWebhooks')
   if(!name)return res.status(400).json({error:'Give the webhook a name.'})
   if(!webhookTarget(community.id,req.user.id,channelId))return res.status(400).json({error:'Choose a text channel you can view and post in.'})
   if(db.prepare('SELECT COUNT(*) AS count FROM community_webhooks WHERE community_id=?').get(community.id).count>=MAX_WEBHOOKS_PER_COMMUNITY)return res.status(400).json({error:`A server can have up to ${MAX_WEBHOOKS_PER_COMMUNITY} webhooks.`})
   const token=crypto.randomBytes(32).toString('base64url'),result=db.prepare('INSERT INTO community_webhooks(community_id,channel_id,name,token,creator_id) VALUES(?,?,?,?,?)').run(community.id,channelId,name,token,req.user.id);auditCommunity(community.id,req.user.id,'WEBHOOK_CREATE',name);res.status(201).json({id:Number(result.lastInsertRowid),name,channelId,token,url:webhookUrl(token)})
 })

 app.delete('/api/communities/:id/webhooks/:webhookId',requireUser,(req,res)=>{
   const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id));if(!community||!can(community.id,req.user.id,'manageWebhooks'))return denyPermission(res,'manageWebhooks')
   const webhook=db.prepare('SELECT * FROM community_webhooks WHERE id=? AND community_id=?').get(Number(req.params.webhookId),community.id);if(!webhook||!can(community.id,req.user.id,'viewChannel',webhook.channel_id))return res.status(404).json({error:'Webhook not found.'})
   db.prepare('DELETE FROM community_webhooks WHERE id=?').run(webhook.id);auditCommunity(community.id,req.user.id,'WEBHOOK_DELETE',webhook.name);res.status(204).end()
 })

 app.get('/api/channels/:id/integrations',requireUser,(req,res)=>{
   const channel=db.prepare('SELECT * FROM community_channels WHERE id=?').get(Number(req.params.id));if(!channel||!can(channel.community_id,req.user.id,'manageWebhooks')||!can(channel.community_id,req.user.id,'viewChannel',channel.id))return denyPermission(res,'manageWebhooks')
   const webhooks=visibleWebhooks(channel.community_id,req.user.id,channel.id)
   const follows=db.prepare(`SELECT follow.source_channel_id AS sourceChannelId,follow.created_at AS createdAt,source.name AS sourceChannelName,community.id AS sourceCommunityId,community.name AS sourceCommunityName,community.icon_url AS sourceCommunityIconUrl FROM announcement_follows follow JOIN community_channels source ON source.id=follow.source_channel_id JOIN communities community ON community.id=source.community_id WHERE follow.target_channel_id=? ORDER BY follow.created_at DESC`).all(channel.id)
   res.json({webhooks,follows,followedCount:follows.length})
 })

 app.delete('/api/channels/:id/integrations/follows/:sourceChannelId',requireUser,(req,res)=>{
   // Same checks as listing the channel's integrations: Manage Webhooks and access to this channel.
   const channel=db.prepare('SELECT * FROM community_channels WHERE id=?').get(Number(req.params.id));if(!channel||!can(channel.community_id,req.user.id,'manageWebhooks')||!can(channel.community_id,req.user.id,'viewChannel',channel.id))return denyPermission(res,'manageWebhooks')
   db.prepare('DELETE FROM announcement_follows WHERE target_channel_id=? AND source_channel_id=?').run(channel.id,Number(req.params.sourceChannelId));auditCommunity(channel.community_id,req.user.id,'CHANNEL_UNFOLLOW',channel.name,String(req.params.sourceChannelId));res.status(204).end()
 })

 app.post('/api/communities/:id/webhooks/:webhookId/avatar',requireUser,(req,res)=>{
   const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id));if(!community||!can(community.id,req.user.id,'manageWebhooks'))return denyPermission(res,'manageWebhooks')
   const webhook=db.prepare('SELECT * FROM community_webhooks WHERE id=? AND community_id=?').get(Number(req.params.webhookId),community.id);if(!webhook||!can(community.id,req.user.id,'viewChannel',webhook.channel_id))return res.status(404).json({error:'Webhook not found.'})
   communityIconUpload.single('avatar')(req,res,async error=>{
     if(error||!req.file)return res.status(error?.code==='LIMIT_FILE_SIZE'?413:400).json({error:'Choose a PNG, JPG, WebP or GIF up to 3 MB.'})
     try{const image=await compressCommunityImage(req.file),avatarUrl='/community-uploads/'+image.filename;db.prepare('UPDATE community_webhooks SET avatar_url=? WHERE id=?').run(avatarUrl,webhook.id);if(webhook.user_id)db.prepare('UPDATE users SET avatar_url=? WHERE id=? AND is_bot=1').run(avatarUrl,webhook.user_id);if(webhook.user_id)await refreshAvatarAccent(db,webhook.user_id,storedMediaPath(communityUploadDir,avatarUrl));if(webhook.avatar_url?.startsWith('/community-uploads/'))fs.rm(storedMediaPath(communityUploadDir,webhook.avatar_url),{force:true},()=>{});auditCommunity(community.id,req.user.id,'WEBHOOK_UPDATE',webhook.name);res.json({avatarUrl})}
     catch{fs.rm(req.file.path,{force:true},()=>{});res.status(400).json({error:'That image could not be processed.'})}
   })
 })

 app.patch('/api/communities/:id/webhooks/:webhookId',requireUser,(req,res)=>{
   const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id));if(!community||!can(community.id,req.user.id,'manageWebhooks'))return denyPermission(res,'manageWebhooks')
   const webhook=db.prepare('SELECT * FROM community_webhooks WHERE id=? AND community_id=?').get(Number(req.params.webhookId),community.id);if(!webhook||!can(community.id,req.user.id,'viewChannel',webhook.channel_id))return res.status(404).json({error:'Webhook not found.'})
   const name=normalize(req.body.name||webhook.name).slice(0,80),channelId=Number(req.body.channelId||webhook.channel_id),channel=webhookTarget(community.id,req.user.id,channelId)
   if(!name||!channel)return res.status(400).json({error:'Choose a valid name and a text channel you can post in.'})
   db.prepare('UPDATE community_webhooks SET name=?,channel_id=? WHERE id=?').run(name,channelId,webhook.id);if(webhook.user_id)db.prepare('UPDATE users SET display_name=? WHERE id=? AND is_bot=1').run(name,webhook.user_id);auditCommunity(community.id,req.user.id,'WEBHOOK_UPDATE',name);res.status(204).end()
 })

 // Replace a webhook's token so a leaked URL stops working. Tokens stay stored in plaintext because the webhook
 // list shows and copies the URL; the old URL fails as soon as this returns.
 app.post('/api/communities/:id/webhooks/:webhookId/token',requireUser,(req,res)=>{
   const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id));if(!community||!can(community.id,req.user.id,'manageWebhooks'))return denyPermission(res,'manageWebhooks')
   const webhook=db.prepare('SELECT * FROM community_webhooks WHERE id=? AND community_id=?').get(Number(req.params.webhookId),community.id);if(!webhook||!can(community.id,req.user.id,'viewChannel',webhook.channel_id))return res.status(404).json({error:'Webhook not found.'})
   const token=crypto.randomBytes(32).toString('base64url');db.prepare('UPDATE community_webhooks SET token=? WHERE id=?').run(token,webhook.id);auditCommunity(community.id,req.user.id,'WEBHOOK_UPDATE',webhook.name,'Token regenerated');res.json({token,url:webhookUrl(token)})
 })
 return {webhookUrl,webhookTarget,MAX_WEBHOOKS_PER_COMMUNITY,WEBHOOK_CHANNEL_KINDS,webhookUser,webhookLimited};
}
