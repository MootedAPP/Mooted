// Everything a webhook URL can do without any login: post a message (with embeds, buttons, and its own name and picture for
// that one message), and read, edit or delete messages it posted earlier. The URL's token is the only credential, so it
// never reaches further than the messages that webhook sent.
// A button can carry on_press: another message the webhook sends when a member presses it, as a reply, only for them, or both.
import {randomUUID} from 'node:crypto';
import {findComponent,readComponents} from './message-components.js';

export const WEBHOOK_CONTENT_LIMIT=2000;
const MAX_PRESS_DEPTH=3,MAX_ACTIONS_LENGTH=60000;
const TOKEN=/^[\w-]{20,64}$/;

export function addWebhookMessageColumns(db){
 const columns=new Set(db.prepare('PRAGMA table_info(community_messages)').all().map(column=>column.name));
 for(const name of ['webhook_name','webhook_avatar_url','webhook_actions_json'])if(!columns.has(name))db.exec(`ALTER TABLE community_messages ADD COLUMN ${name} TEXT NOT NULL DEFAULT ''`);
}

export function registerWebhookMessages(app,{db,can,api,webhooks,enforceAutomod,emitMessageSound}){
 const {HttpError,fail}=api;
 const noStore=res=>res.set('Cache-Control','no-store');
 const find=(req,res)=>{
  noStore(res);const token=String(req.params.token||'');
  const webhook=TOKEN.test(token)?db.prepare('SELECT w.*,c.kind AS channelKind,c.name AS channelName FROM community_webhooks w JOIN community_channels c ON c.id=w.channel_id WHERE w.token=?').get(token):null;
  if(!webhook||!webhooks.kinds.includes(webhook.channelKind)){res.status(404).json({error:'Webhook not found.'});return null}
  return webhook;
 };
 // Buttons that need an answer only work when a bot made the webhook and is still in the community: it gets the click.
 const ownerBot=webhook=>webhook.creator_id?db.prepare('SELECT b.* FROM developer_bots b JOIN developer_applications a ON a.id=b.application_id WHERE b.user_id=? AND a.deleted_at IS NULL').get(webhook.creator_id):null;
 const interactive=webhook=>{const bot=ownerBot(webhook);return Boolean(bot&&api.installed(bot,webhook.community_id))};
 const limited=(res,webhook)=>{if(!webhooks.limited(webhook.id))return false;res.set('Retry-After','60');res.status(429).json({error:'This webhook is sending messages too quickly. Try again in a minute.'});return true};

 const nameValue=value=>{
  if(value===undefined||value===null||value==='')return '';
  const name=typeof value==='string'?value.replace(/[\u0000-\u001f\u007f]/g,'').trim():'';
  if(!name||name.length>80)throw new HttpError(400,'username must contain 1–80 characters.');
  return name;
 };
 const pictureValue=value=>{
  if(value===undefined||value===null||value==='')return '';
  let url;try{url=typeof value==='string'&&value.length<=2048?new URL(value):null}catch{url=null}
  if(!url||url.protocol!=='https:'||url.username||url.password)throw new HttpError(400,'avatar_url must be an https URL to a picture.');
  return url.href;
 };
 // The message this one answers: replyToId, or Discord's message_reference. Only messages in the webhook's own channel.
 const replyValue=(webhook,body)=>{
  const reference=body.message_reference;if(reference!==undefined&&reference!==null&&!plain(reference))throw new HttpError(400,'message_reference must be an object with message_id.');
  const given=body.replyToId??reference?.message_id;if(given===undefined||given===null||given==='')return null;
  const id=['string','number'].includes(typeof given)?Number(given):0;
  if(Number.isSafeInteger(id)&&id>0&&db.prepare('SELECT 1 FROM community_messages WHERE id=? AND channel_id=?').get(id,webhook.channel_id))return id;
  // The message may have been deleted a moment ago: a relay can choose to post without the link.
  if(reference?.fail_if_not_exists===false)return null;
  throw new HttpError(400,'Reply target must be in this channel.');
 };
 const plain=value=>Boolean(value)&&typeof value==='object'&&!Array.isArray(value);
 // Takes on_press off the buttons, so what members load never contains a message meant for the person who presses.
 const splitActions=(webhook,components,depth)=>{
  const actions={};if(!Array.isArray(components))return {components,actions};
  const rows=components.map(row=>!plain(row)||!Array.isArray(row.components)?row:{...row,components:row.components.map(item=>{
   if(!plain(item)||item.on_press===undefined||item.on_press===null)return item;
   const {on_press:press,...button}=item;
   if(button.type!==2||button.style===5)throw new HttpError(400,'on_press only works on buttons with style 1–4.');
   if(!plain(press)||!plain(press.message))throw new HttpError(400,'on_press needs a message with content or embeds.');
   for(const name of ['reply','ephemeral'])if(press[name]!==undefined&&typeof press[name]!=='boolean')throw new HttpError(400,'on_press.'+name+' must be true or false.');
   if(depth>=MAX_PRESS_DEPTH)throw new HttpError(400,'Buttons can lead to other buttons up to '+MAX_PRESS_DEPTH+' messages deep.');
   button.custom_id??=randomUUID();
   const next=prepare(webhook,press.message,null,depth+1);
   actions[button.custom_id]={reply:press.reply===true,ephemeral:press.ephemeral===true,message:{content:next.content.replace(/@(everyone|here)\b/gi,'@\u200b$1'),embeds:next.embeds,components:next.components,actions:next.actions,username:nameValue(press.message.username),avatar_url:pictureValue(press.message.avatar_url)}};
   return button;
  })});
  return {components:rows,actions};
 };
 const readActions=row=>{try{const value=JSON.parse(row?.webhook_actions_json||'{}');return plain(value)?value:{}}catch{return {}}};
 const actionText=actions=>Object.values(actions).flatMap(({message})=>[message.username,api.moderatedText(message),...actionText(message.actions)]);
 // The other way round, for whoever holds the URL: on_press goes back on each button.
 const joinActions=(components,actions)=>components.map(row=>({...row,components:row.components.map(item=>{const press=Object.hasOwn(actions,item.custom_id||'')&&actions[item.custom_id];if(!press)return item;const {actions:nested,components:rows,username,avatar_url,...message}=press.message;return {...item,on_press:{reply:press.reply,ephemeral:press.ephemeral,message:{...message,components:joinActions(rows,nested),...(username?{username}:{}),...(avatar_url?{avatar_url}:{})}}}})}));
 const prepare=(webhook,given,current=null,depth=0)=>{
  let body=given,actions=current?readActions(current):{};
  if(given.components!==undefined){const split=splitActions(webhook,given.components,depth);body={...given,components:split.components};actions=split.actions}
  if(!depth&&JSON.stringify(actions).length>MAX_ACTIONS_LENGTH)throw new HttpError(400,'The messages behind these buttons are too long.');
  const message=api.prepareMessage(body,current);
  if(message.content.length>WEBHOOK_CONTENT_LIMIT)throw new HttpError(400,'Webhook messages can be up to 2,000 characters.');
  if(body.components!==undefined&&message.components.some(row=>row.components.some(item=>item.style!==5&&!Object.hasOwn(actions,item.custom_id)))&&!interactive(webhook))throw new HttpError(400,'Give each button on_press, the message to send when it is pressed, or make it a link (style 5). Without on_press, buttons and select menus need a webhook created by a bot, which then receives the clicks.');
  // Mentions: by default only @everyone/@here notify. allowed_mentions can add people and roles. Mass and role mentions
  // always need the creator's own permission in the channel, and are dropped quietly without it.
  const creatorMay=permission=>Boolean(webhook.creator_id&&can(webhook.community_id,webhook.creator_id,permission,webhook.channel_id)),everyone=creatorMay('mentionEveryone');
  if(!everyone)message.content=message.content.replace(/@(everyone|here)\b/gi,'@\u200b$1');
  let targets={users:[],roles:[],everyone};
  if(message.allowed){
   targets=JSON.parse(api.storedMentions(message,{communityId:webhook.community_id}));targets.everyone=targets.everyone&&everyone;
   if(targets.roles.length&&!creatorMay('mentionRoles'))targets.roles=targets.roles.filter(id=>db.prepare('SELECT 1 FROM community_roles WHERE id=? AND mentionable=1').get(id));
  }
  return {...message,actions,mentions:JSON.stringify(targets)};
 };
 const blocked=(res,webhook,userId,message,name='')=>enforceAutomod(res,{communityId:webhook.community_id,userId,channelId:webhook.channel_id,content:[name,api.moderatedText(message),...actionText(message.actions)].filter(Boolean).join('\n')});
 const messageJson=(webhook,row)=>({...api.messageJson(row,{communityId:webhook.community_id}),components:joinActions(readComponents(row.components_json),readActions(row)),communityId:webhook.community_id,webhookId:webhook.id});
 const messageFor=(req,res,webhook)=>{const row=webhook.user_id&&api.messageRow(req.params.messageId);if(!row||row.user_id!==webhook.user_id){res.status(404).json({error:'This webhook has not sent that message, or it was deleted.'});return null}return row};
 const broadcast=(webhook,channelId,deletedIds)=>api.broadcast({id:channelId,community_id:webhook.community_id},deletedIds);

 // Who a webhook posts as and where, for the token holder (used by the /webhooks sender page preview).
 app.get('/api/webhooks/:token',(req,res)=>{
  const webhook=find(req,res);if(!webhook)return;
  const account=webhook.user_id?db.prepare("SELECT u.display_name AS name,COALESCE(NULLIF((SELECT avatar_url FROM community_user_preferences WHERE community_id=? AND user_id=u.id),''),u.avatar_url) AS avatarUrl FROM users u WHERE u.id=? AND u.is_bot=1").get(webhook.community_id,webhook.user_id):null;
  res.json({webhook:{id:webhook.id,communityId:webhook.community_id,channelId:webhook.channel_id,name:account?.name||webhook.name,avatarUrl:account?.avatarUrl||webhook.avatar_url||'',channelName:webhook.channelName,interactive:interactive(webhook)}});
 });
 app.post('/api/webhooks/:token',(req,res)=>{
  const webhook=find(req,res);if(!webhook)return;
  try{
   const body=req.body||{},message=prepare(webhook,body),name=nameValue(body.username),picture=pictureValue(body.avatar_url),replyToId=replyValue(webhook,body);
   if(limited(res,webhook))return;
   const userId=webhook.user_id=webhooks.user(webhook);if(blocked(res,webhook,userId,message,name))return;
   const id=Number(db.prepare('INSERT INTO community_messages(channel_id,user_id,content,reply_to_id,reply_ping,embeds_json,components_json,allowed_mentions_json,webhook_name,webhook_avatar_url,webhook_actions_json) VALUES(?,?,?,?,0,?,?,?,?,?,?)').run(webhook.channel_id,userId,message.content,replyToId,JSON.stringify(message.embeds),JSON.stringify(message.components),message.mentions,name,picture,JSON.stringify(message.actions)).lastInsertRowid);
   broadcast(webhook,webhook.channel_id);emitMessageSound('mention',id);
   if(String(req.query.wait)==='true')return res.json(messageJson(webhook,api.messageRow(id)));
   res.status(204).end();
  }catch(error){fail(res,error)}
 });
 app.get('/api/webhooks/:token/messages/:messageId',(req,res)=>{const webhook=find(req,res);if(!webhook)return;const row=messageFor(req,res,webhook);if(row)res.json(messageJson(webhook,row))});
 app.patch('/api/webhooks/:token/messages/:messageId',(req,res)=>{
  const webhook=find(req,res);if(!webhook)return;const row=messageFor(req,res,webhook);if(!row)return;
  try{
   const message=prepare(webhook,req.body||{},row);
   if(limited(res,webhook)||blocked(res,webhook,webhook.user_id,message))return;
   api.updateChannelMessage(row,{...message,allowed:null},webhook.community_id);
   db.prepare('UPDATE community_messages SET webhook_actions_json=? WHERE id=?').run(JSON.stringify(message.actions),row.id);
   if(message.allowed)db.prepare('UPDATE community_messages SET allowed_mentions_json=? WHERE id=?').run(message.mentions,row.id);
   broadcast(webhook,row.channel_id);res.json(messageJson(webhook,api.messageRow(row.id)));
  }catch(error){fail(res,error)}
 });
 app.delete('/api/webhooks/:token/messages/:messageId',(req,res)=>{
  const webhook=find(req,res);if(!webhook)return;const row=messageFor(req,res,webhook);if(!row||limited(res,webhook))return;
  db.prepare('DELETE FROM community_messages WHERE id=?').run(row.id);broadcast(webhook,row.channel_id,[row.id]);res.status(204).end();
 });

 // The button a member pressed, when it has a message of ours behind it.
 api.webhookButton=(found,customId)=>found.kind!=='dm'&&Object.hasOwn(readActions(found.row),customId)?findComponent(readComponents(found.row.components_json),customId):null;
 // Mentions in these messages never notify anyone: every member can press the button, as often as they like.
 const publicPresses=new Map();
 api.pressWebhookButton=({req,res,found,component,interactionId,sendEphemeral})=>{
  const press=readActions(found.row)[component.custom_id],userId=found.kind==='ephemeral'?found.row.author_id:found.row.user_id;
  const webhook=db.prepare('SELECT * FROM community_webhooks WHERE user_id=? AND community_id=?').get(userId,found.communityId);
  if(!webhook||!can(found.communityId,req.user.id,'viewChannel',found.channelId))return res.status(404).json({error:'This button no longer works.'});
  const {message}=press,replyToId=press.reply&&found.kind==='channel'?found.row.id:null;
  if(press.ephemeral){sendEphemeral(userId,message,{replyToId,name:message.username,picture:message.avatar_url,actions:JSON.stringify(message.actions)});return res.status(201).json({id:interactionId})}
  // Posting for everyone uses up the webhook's own limit, so one member can only do it every few seconds.
  const now=Date.now();if(now-(publicPresses.get(req.user.id)||0)<5000){res.set('Retry-After','5');return res.status(429).json({error:'Wait a few seconds before pressing that again.',retryAfter:5})}
  if(limited(res,webhook))return;
  for(const [id,time] of publicPresses)if(now-time>=5000)publicPresses.delete(id);publicPresses.set(req.user.id,now);
  const id=Number(db.prepare('INSERT INTO community_messages(channel_id,user_id,content,reply_to_id,reply_ping,embeds_json,components_json,allowed_mentions_json,webhook_name,webhook_avatar_url,webhook_actions_json) VALUES(?,?,?,?,0,?,?,?,?,?,?)').run(found.channelId,userId,message.content,replyToId,JSON.stringify(message.embeds),JSON.stringify(message.components),JSON.stringify({users:[],roles:[],everyone:false}),message.username,message.avatar_url,JSON.stringify(message.actions)).lastInsertRowid);
  api.broadcast({id:found.channelId,community_id:found.communityId});emitMessageSound('mention',id);
  res.status(201).json({id:interactionId});
 };
 api.webhookPicture=webhooks.picture;
}
