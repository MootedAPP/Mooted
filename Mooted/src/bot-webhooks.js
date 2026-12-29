// Webhooks for bots: create, list, edit and delete them with Manage webhooks. The rules match the app's own webhook
// settings (server.js): text-type channels the creator can post in, and a limit per community.
// A webhook's token is only shown to the bot that created it, so installing a bot never hands it other people's URLs.
import crypto from 'node:crypto';

export function registerBotWebhooks(app,{db,grant,auditCommunity,webhooks}){
 const denied=res=>res.status(403).json({error:'Missing Manage webhooks or channel access.',code:'MISSING_PERMISSIONS'});
 const allowed=(bot,communityId,channelId)=>['viewChannel','manageWebhooks'].every(permission=>grant(bot,communityId,permission,channelId));
 const channelFor=(req,res)=>{const channel=db.prepare('SELECT id,community_id FROM community_channels WHERE id=?').get(Number(req.params.channelId));if(!channel||!allowed(req.bot,channel.community_id,channel.id)){denied(res);return null}return channel};
 const webhookFor=(req,res)=>{const webhook=db.prepare('SELECT * FROM community_webhooks WHERE id=?').get(Number(req.params.webhookId));if(!webhook||!allowed(req.bot,webhook.community_id,webhook.channel_id)){res.status(404).json({error:'Webhook not found.'});return null}return webhook};
 const json=(bot,row)=>{const own=row.creator_id===bot.user_id;return {id:row.id,communityId:row.community_id,channelId:row.channel_id,name:row.name,avatarUrl:row.avatar_url?webhooks.absolute(row.avatar_url):'',creatorId:row.creator_id,createdAt:row.created_at,token:own?row.token:null,url:own?webhooks.url(row.token):null}};
 const byId=id=>db.prepare('SELECT * FROM community_webhooks WHERE id=?').get(id);
 const nameValue=value=>typeof value==='string'&&value.trim()&&value.trim().length<=80?value.trim():null;
 const NAME_ERROR='Webhook name must contain 1–80 characters.',CHANNEL_ERROR='Choose a text or announcement channel in this community that the bot can view and post in.';

 app.get('/api/v1/channels/:channelId/webhooks',(req,res)=>{const channel=channelFor(req,res);if(channel)res.json({webhooks:db.prepare('SELECT * FROM community_webhooks WHERE channel_id=? ORDER BY id DESC').all(channel.id).map(row=>json(req.bot,row))})});
 app.post('/api/v1/channels/:channelId/webhooks',(req,res)=>{
  const channel=channelFor(req,res);if(!channel)return;
  const name=nameValue(req.body?.name);if(!name)return res.status(400).json({error:NAME_ERROR});
  if(!webhooks.target(channel.community_id,req.bot.user_id,channel.id))return res.status(400).json({error:CHANNEL_ERROR});
  if(db.prepare('SELECT COUNT(*) AS count FROM community_webhooks WHERE community_id=?').get(channel.community_id).count>=webhooks.max)return res.status(400).json({error:`A server can have up to ${webhooks.max} webhooks.`,code:'WEBHOOK_LIMIT'});
  const id=Number(db.prepare('INSERT INTO community_webhooks(community_id,channel_id,name,token,creator_id) VALUES(?,?,?,?,?)').run(channel.community_id,channel.id,name,crypto.randomBytes(32).toString('base64url'),req.bot.user_id).lastInsertRowid);
  auditCommunity(channel.community_id,req.bot.user_id,'WEBHOOK_CREATE',name,'Bot API');res.status(201).json(json(req.bot,byId(id)));
 });
 app.patch('/api/v1/webhooks/:webhookId',(req,res)=>{
  const webhook=webhookFor(req,res);if(!webhook)return;
  const body=req.body||{};if(body.name===undefined&&body.channelId===undefined)return res.status(400).json({error:'Send a name or a channelId to change.'});
  const name=body.name===undefined?webhook.name:nameValue(body.name);if(!name)return res.status(400).json({error:NAME_ERROR});
  const channelId=body.channelId===undefined?webhook.channel_id:Number(body.channelId);
  if(channelId!==webhook.channel_id&&(!webhooks.target(webhook.community_id,req.bot.user_id,channelId)||!allowed(req.bot,webhook.community_id,channelId)))return res.status(400).json({error:CHANNEL_ERROR});
  db.prepare('UPDATE community_webhooks SET name=?,channel_id=? WHERE id=?').run(name,channelId,webhook.id);if(webhook.user_id)db.prepare('UPDATE users SET display_name=? WHERE id=? AND is_bot=1').run(name,webhook.user_id);
  auditCommunity(webhook.community_id,req.bot.user_id,'WEBHOOK_UPDATE',name,'Bot API');res.json(json(req.bot,byId(webhook.id)));
 });
 app.delete('/api/v1/webhooks/:webhookId',(req,res)=>{const webhook=webhookFor(req,res);if(!webhook)return;db.prepare('DELETE FROM community_webhooks WHERE id=?').run(webhook.id);auditCommunity(webhook.community_id,req.bot.user_id,'WEBHOOK_DELETE',webhook.name,'Bot API');res.status(204).end()});
}
