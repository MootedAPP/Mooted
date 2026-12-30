// Interactions: slash commands, message components (buttons and selects) and modals, plus everything a bot
// can do in response (reply, defer, update, defer_update, modal, editing and deleting the original response,
// and follow-ups). Ephemeral messages live here too: they are delivered only to the invoking member over the
// live connection and never appear in history, gateway events or other people's clients.
import crypto from 'node:crypto';
import {ENTITY_SELECTS,validateModal,validateModalSubmission,modalFields,needsCommunity,findComponent} from './message-components.js';
import {readEmbeds} from './message-embeds.js';
import {readComponents} from './message-components.js';
import {parseCommandOptions} from './bot-command-options.js';
import {MOOTED_PERMISSIONS} from './bot-permissions.js';
import {createEntities} from './bot-entities.js';

export const INTERACTION_LIMITS={commandAckMinutes:15,componentAckSeconds:15,editMinutes:15,followUps:5,callsPerInteraction:25};
const COMMAND_ACK_MS=INTERACTION_LIMITS.commandAckMinutes*60000,COMPONENT_ACK_MS=INTERACTION_LIMITS.componentAckSeconds*1000,EDIT_MS=INTERACTION_LIMITS.editMinutes*60000;
const RESPONSE_TYPES=['reply','defer','update','defer_update','modal','autocomplete'];

export function registerBotInteractions({app,db,requireUser,grant,can,api,notifyCommunity,notifyUsers,enforceAutomod,deniedMentionPermission}){
 db.exec(`CREATE TABLE IF NOT EXISTS bot_interactions(id TEXT PRIMARY KEY,application_id TEXT NOT NULL,community_id INTEGER NOT NULL,channel_id INTEGER NOT NULL,user_id INTEGER NOT NULL,message_id INTEGER,name TEXT NOT NULL,arguments TEXT NOT NULL,responded INTEGER NOT NULL DEFAULT 0,response_message_id INTEGER,created_at INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS bot_ephemeral_messages(id INTEGER PRIMARY KEY AUTOINCREMENT,application_id TEXT NOT NULL,recipient_id INTEGER NOT NULL,author_id INTEGER NOT NULL,community_id INTEGER,channel_id INTEGER,conversation_id INTEGER,interaction_id TEXT,content TEXT NOT NULL DEFAULT '',embeds_json TEXT NOT NULL DEFAULT '[]',components_json TEXT NOT NULL DEFAULT '[]',reply_to_id INTEGER,thinking INTEGER NOT NULL DEFAULT 0,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TEXT);
 CREATE INDEX IF NOT EXISTS bot_ephemeral_recipient ON bot_ephemeral_messages(recipient_id,id);
 CREATE TABLE IF NOT EXISTS bot_interaction_followups(interaction_id TEXT NOT NULL,message_id INTEGER NOT NULL,kind TEXT NOT NULL,PRIMARY KEY(interaction_id,message_id));`);
 const columns=new Set(db.prepare('PRAGMA table_info(bot_interactions)').all().map(column=>column.name));
 for(const [name,definition] of [['type',"TEXT NOT NULL DEFAULT 'APPLICATION_COMMAND'"],['custom_id','TEXT'],['conversation_id','INTEGER'],['source_message_id','INTEGER'],['source_kind','TEXT'],['response_type','TEXT'],['response_kind','TEXT'],['responded_at','INTEGER'],['calls','INTEGER NOT NULL DEFAULT 0'],['followups','INTEGER NOT NULL DEFAULT 0'],['modal_json','TEXT'],['installation_user_id','INTEGER'],['after_message_id','INTEGER']])if(!columns.has(name))db.exec(`ALTER TABLE bot_interactions ADD COLUMN ${name} ${definition}`);
 const ephemeralColumns=new Set(db.prepare('PRAGMA table_info(bot_ephemeral_messages)').all().map(column=>column.name));
 for(const [name,definition] of [['interaction_user_id','INTEGER'],['interaction_name',"TEXT NOT NULL DEFAULT ''"],['after_message_id','INTEGER'],['webhook_name',"TEXT NOT NULL DEFAULT ''"],['webhook_avatar_url',"TEXT NOT NULL DEFAULT ''"],['webhook_actions_json',"TEXT NOT NULL DEFAULT ''"]])if(!ephemeralColumns.has(name))db.exec(`ALTER TABLE bot_ephemeral_messages ADD COLUMN ${name} ${definition}`);
 if(!db.prepare('PRAGMA table_info(direct_messages)').all().some(column=>column.name==='app_user_id'))db.exec('ALTER TABLE direct_messages ADD COLUMN app_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL');
 for(const [name,definition] of [['interaction_user_id','INTEGER'],['interaction_name',"TEXT NOT NULL DEFAULT ''"]])if(!db.prepare('PRAGMA table_info(direct_messages)').all().some(column=>column.name===name))db.exec(`ALTER TABLE direct_messages ADD COLUMN ${name} ${definition}`);
 // Ephemeral message ids start at 10^12 so they never collide with channel or DM message ids.
 db.prepare("INSERT INTO sqlite_sequence(name,seq) SELECT 'bot_ephemeral_messages',1000000000000 WHERE NOT EXISTS(SELECT 1 FROM sqlite_sequence WHERE name='bot_ephemeral_messages')").run();
 const presses=new Map(),entities=createEntities({db,api,can});
 setInterval(()=>{const cutoff=Date.now()-86400000;db.prepare("DELETE FROM bot_interactions WHERE type='AUTOCOMPLETE' AND created_at<?").run(Date.now()-60000);db.prepare('DELETE FROM bot_interactions WHERE created_at<?').run(cutoff);db.prepare('DELETE FROM bot_interaction_followups WHERE interaction_id NOT IN (SELECT id FROM bot_interactions)').run();db.prepare("DELETE FROM bot_ephemeral_messages WHERE created_at<datetime('now','-2 hours')").run();for(const [key,times] of presses){const fresh=times.filter(time=>Date.now()-time<10000);if(fresh.length)presses.set(key,fresh);else presses.delete(key)}},60000).unref();

 const newId=()=>crypto.randomBytes(16).toString('hex');
 const userRow=id=>db.prepare('SELECT u.id,u.public_id AS publicId,u.username,u.display_name AS displayName,u.avatar_url AS avatarUrl,u.is_bot AS bot FROM users u WHERE u.id=?').get(id);
 const botForUser=userId=>db.prepare('SELECT b.* FROM developer_bots b JOIN developer_applications a ON a.id=b.application_id WHERE b.user_id=? AND a.deleted_at IS NULL').get(userId);
 // The bot's waiting poll is answered at once: people are looking at the button they just pressed.
 const event=(row,payload)=>{db.prepare('INSERT INTO bot_events(application_id,community_id,channel_id,type,payload) VALUES(?,?,?,?,?)').run(row.application_id,row.community_id||0,row.channel_id,'INTERACTION_CREATE',JSON.stringify(payload));api.wake(row.application_id)};
 // Fields every INTERACTION_CREATE carries.
 const basePayload=row=>({id:row.id,type:row.type,applicationId:row.application_id,communityId:row.community_id||null,channelId:row.channel_id,userId:row.user_id,dm:Boolean(row.conversation_id),context:row.conversation_id?api.userInstalls.context(api.botRow(row.application_id),row.conversation_id):0,installationType:row.installation_user_id?'user':'server',authorizingUserId:row.installation_user_id||null,user:api.userJson(userRow(row.user_id)),member:row.community_id?api.memberSummary(row.community_id,row.user_id):null});

 // ---- Ephemeral messages
 const ephemeralRow=id=>db.prepare('SELECT * FROM bot_ephemeral_messages WHERE id=?').get(Number(id));
 const ephemeralClient=row=>{const author=db.prepare('SELECT u.id,u.username,u.display_name AS displayName,u.avatar_url AS avatarUrl,u.is_bot AS bot,u.bot_verified AS botVerified FROM users u WHERE u.id=?').get(row.author_id)||{};const communityAvatar=row.community_id?db.prepare('SELECT avatar_url FROM community_user_preferences WHERE community_id=? AND user_id=?').get(row.community_id,row.author_id)?.avatar_url:'';const used=row.interaction_name?db.prepare("SELECT COALESCE(NULLIF(p.nickname,''),u.display_name) AS name,COALESCE(NULLIF(p.avatar_url,''),u.avatar_url) AS avatarUrl FROM users u LEFT JOIN community_user_preferences p ON p.user_id=u.id AND p.community_id=? WHERE u.id=?").get(row.community_id,row.interaction_user_id):null;const answered=row.reply_to_id&&!row.conversation_id?db.prepare("SELECT m.content,COALESCE(NULLIF(m.webhook_name,''),u.display_name) AS name FROM community_messages m JOIN users u ON u.id=m.user_id WHERE m.id=? AND m.channel_id=?").get(row.reply_to_id,row.channel_id):null;return {...(answered?{replyContent:answered.content,replyDisplayName:answered.name}:{}),id:row.id,ephemeral:true,thinking:Boolean(row.thinking),interactionId:row.interaction_id,channelId:row.channel_id,communityId:row.community_id,conversationId:row.conversation_id,content:row.content,embeds:readEmbeds(row.embeds_json),components:readComponents(row.components_json),replyToId:row.reply_to_id,afterMessageId:row.after_message_id,interactionName:row.interaction_name,interactionUserId:row.interaction_user_id,interactionDisplayName:used?.name||'',interactionAvatarUrl:used?.avatarUrl||'',createdAt:row.created_at,updatedAt:row.updated_at,userId:author.id,username:author.username,displayName:row.webhook_name||author.displayName,avatarUrl:row.webhook_avatar_url?api.webhookPicture(row.webhook_avatar_url):communityAvatar||author.avatarUrl||'',bot:author.bot,botVerified:Boolean(author.botVerified),reactions:[],pinned:false}};
 const pushEphemeral=row=>notifyUsers([row.recipient_id],{type:'ephemeral-message',message:ephemeralClient(row)});
 const ephemeralJson=row=>({id:row.id,channelId:row.conversation_id??row.channel_id,content:row.content,embeds:readEmbeds(row.embeds_json),components:readComponents(row.components_json),attachments:[],pinned:false,reactions:[],createdAt:row.created_at,updatedAt:row.updated_at,replyToId:row.reply_to_id,author:api.authorFor(row.author_id,row.community_id),mentions:api.mentionsIn(row.content,{communityId:row.community_id,conversationId:row.conversation_id}).users,mentionRoleIds:api.mentionsIn(row.content,{communityId:row.community_id}).roleIds,ephemeral:true,...(row.conversation_id?{dm:true}:{})});
 // after_message_id is the newest message when the member ran the command, so the reply can be shown where they ran it.
 const createEphemeral=(interaction,authorId,message,{thinking=false,replyToId=null,usedCommand=null,afterMessageId=null,webhook=null}={})=>{const id=Number(db.prepare('INSERT INTO bot_ephemeral_messages(application_id,recipient_id,author_id,community_id,channel_id,conversation_id,interaction_id,content,embeds_json,components_json,reply_to_id,thinking,interaction_user_id,interaction_name,after_message_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(interaction.application_id,interaction.user_id,authorId,interaction.community_id||null,interaction.conversation_id?null:interaction.channel_id,interaction.conversation_id||null,interaction.id,message?.content||'',JSON.stringify(message?.embeds||[]),JSON.stringify(message?.components||[]),replyToId,Number(thinking),usedCommand?.userId||null,String(usedCommand?.name||'').slice(0,100),afterMessageId).lastInsertRowid);if(webhook)db.prepare('UPDATE bot_ephemeral_messages SET webhook_name=?,webhook_avatar_url=?,webhook_actions_json=? WHERE id=?').run(webhook.name,webhook.picture,webhook.actions,id);const row=ephemeralRow(id);pushEphemeral(row);return row};
 const editEphemeral=(row,message)=>{db.prepare('UPDATE bot_ephemeral_messages SET content=?,embeds_json=?,components_json=?,thinking=0,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(message.content,JSON.stringify(message.embeds),JSON.stringify(message.components),row.id);const fresh=ephemeralRow(row.id);pushEphemeral(fresh);return fresh};
 const deleteEphemeral=row=>{db.prepare('DELETE FROM bot_ephemeral_messages WHERE id=?').run(row.id);notifyUsers([row.recipient_id],{type:'ephemeral-message-deleted',id:row.id,channelId:row.channel_id,conversationId:row.conversation_id})};
 const ephemeralAutomod=(res,bot,row,message)=>row.community_id?enforceAutomod(res,{communityId:row.community_id,userId:bot.user_id,channelId:row.channel_id,content:api.moderatedText(message)}):false;

 // ---- Where an interaction's messages go
 const contextFor=(res,bot,row)=>{
  if(row.conversation_id){if(!(row.installation_user_id?api.userInstalls.allowed(bot,row.conversation_id,row.installation_user_id,row.user_id):api.dm.reachable(bot,row.conversation_id))){res.status(403).json({error:'The bot can no longer message this person.',code:'CANNOT_DM'});return null}return {dm:true,conversationId:row.conversation_id}}
  const channel=db.prepare('SELECT * FROM community_channels WHERE id=?').get(row.channel_id);
  if(!channel||!grant(bot,channel.community_id,'viewChannel',channel.id)||!grant(bot,channel.community_id,'sendMessages',channel.id)){res.status(403).json({error:'Missing channel access or permission.',code:'MISSING_PERMISSIONS'});return null}
  return {dm:false,channel};
 };
 // A "<Bot> is thinking…" placeholder that the bot fills in later with PATCH.
 const insertThinking=(bot,channel,replyToId)=>Number(db.prepare("INSERT INTO community_messages(channel_id,user_id,content,reply_to_id,reply_ping,system_json) VALUES(?,?,'',?,0,?)").run(channel.id,bot.user_id,replyToId,JSON.stringify({type:'thinking'})).lastInsertRowid);
 // Creates a message for an interaction: in the channel, in the DM, or (ephemeral) for the invoking member only.
 const post=(res,bot,row,ctx,message,{ephemeral=false,thinking=false,replyToId=null,checked=false,usedCommand=null}={})=>{
  if(ephemeral){if(!thinking&&!checked&&ephemeralAutomod(res,bot,row,message))return null;const created=createEphemeral(row,bot.user_id,message,{thinking,replyToId,usedCommand,afterMessageId:usedCommand?row.after_message_id:null});return {kind:'ephemeral',id:created.id,json:ephemeralJson(created)}}
  if(ctx.dm){const id=api.dm.insert(bot,ctx.conversationId,thinking?{content:'',embeds:[],components:[],allowed:null}:message,{thinking,appUserId:row.installation_user_id||null,usedCommand});return {kind:'dm',id,json:api.dm.json(api.dm.row(id))}}
  if(!thinking&&!checked&&!api.checkChannelPost(res,bot,ctx.channel,message))return null;
  const id=thinking?insertThinking(bot,ctx.channel,replyToId):api.insertChannelMessage(bot,ctx.channel,message,replyToId);
  // "Name used /command" header shown above the bot's reply, instead of posting the member's command as its own message.
  if(usedCommand)db.prepare('UPDATE community_messages SET interaction_user_id=?,interaction_name=? WHERE id=?').run(usedCommand.userId,String(usedCommand.name||'').slice(0,100),id);
  api.broadcast(ctx.channel);
  return {kind:'channel',id,json:api.messageJson(api.messageRow(id),{communityId:ctx.channel.community_id})};
 };
 // A webhook made by a bot posts as its own account, but its buttons and messages answer to that bot.
 const webhookOwner=userId=>db.prepare('SELECT creator_id FROM community_webhooks WHERE user_id=?').get(userId)?.creator_id;
 const wrote=(bot,row)=>row.user_id===bot.user_id||webhookOwner(row.user_id)===bot.user_id;
 const edit=(res,bot,ctx,{kind,id},body)=>{
  if(kind==='ephemeral'){const row=ephemeralRow(id);if(!row||row.author_id!==bot.user_id){res.status(404).json({error:'Message not found or expired.'});return null}const message=api.prepareMessage(body,row);if(ephemeralAutomod(res,bot,row,message))return null;return ephemeralJson(editEphemeral(row,message))}
  if(kind==='dm'){const row=api.dm.row(id);if(!row||row.user_id!==bot.user_id||row.conversation_id!==ctx.conversationId){res.status(404).json({error:'Message not found.'});return null}const message=api.prepareMessage(body,row);api.dm.update(row,message);return api.dm.json(api.dm.row(id))}
  const row=api.messageRow(id);if(!row||!wrote(bot,row)||!ctx.channel||row.channel_id!==ctx.channel.id){res.status(404).json({error:'Message not found.'});return null}
  const message=api.prepareMessage(body,row);if(!api.checkChannelPost(res,bot,ctx.channel,message,{slowmode:false,editing:true}))return null;
  api.updateChannelMessage(row,message,ctx.channel.community_id);db.prepare("UPDATE community_messages SET system_json='' WHERE id=? AND system_json LIKE '%\"thinking\"%'").run(id);api.broadcast(ctx.channel);
  return api.messageJson(api.messageRow(id),{communityId:ctx.channel.community_id});
 };
 const remove=(res,bot,ctx,{kind,id})=>{
  if(kind==='ephemeral'){const row=ephemeralRow(id);if(row&&row.author_id===bot.user_id)deleteEphemeral(row);return true}
  if(kind==='dm'){const row=api.dm.row(id);if(!row||row.user_id!==bot.user_id||row.conversation_id!==ctx.conversationId){res.status(404).json({error:'Message not found.'});return false}api.dm.remove(row);return true}
  const row=api.messageRow(id);if(!row||!wrote(bot,row)||row.channel_id!==ctx.channel?.id){res.status(404).json({error:'Message not found.'});return false}
  db.prepare('DELETE FROM community_messages WHERE id=?').run(row.id);api.broadcast(ctx.channel,[row.id]);return true;
 };
 // The message that "original response" edits refer to.
 const originalTarget=row=>['reply','defer'].includes(row.response_type)?{kind:row.response_kind,id:row.response_message_id}:['update','defer_update'].includes(row.response_type)&&row.source_message_id?{kind:row.source_kind,id:row.source_message_id}:null;
 const sourceRow=row=>row.source_kind==='ephemeral'?ephemeralRow(row.source_message_id):row.source_kind==='dm'?api.dm.row(row.source_message_id):api.messageRow(row.source_message_id);
 const sourceJson=row=>{const source=sourceRow(row);if(!source)return null;return row.source_kind==='ephemeral'?ephemeralJson(source):row.source_kind==='dm'?api.dm.json(source):api.messageJson(source,{communityId:row.community_id})};
 const interactionFor=req=>db.prepare('SELECT * FROM bot_interactions WHERE id=? AND application_id=?').get(String(req.params.interactionId),req.bot.application_id);
 // Interaction calls are outside the REST budget but limited per interaction.
 const spend=(res,row)=>{if(db.prepare('UPDATE bot_interactions SET calls=calls+1 WHERE id=? AND calls<?').run(row.id,INTERACTION_LIMITS.callsPerInteraction).changes)return true;res.status(429).json({error:`Each interaction allows ${INTERACTION_LIMITS.callsPerInteraction} API calls.`,code:'INTERACTION_LIMIT'});return false};
 const editable=(res,row)=>{if(!row){res.status(404).json({error:'Interaction not found or expired.'});return false}if(!row.responded||!row.responded_at){res.status(404).json({error:'Respond to the interaction before editing or following up.',code:'NOT_RESPONDED'});return false}if(Date.now()-row.responded_at>EDIT_MS){res.status(404).json({error:'Interaction not found or expired.',code:'INTERACTION_EXPIRED'});return false}return true};
 const optionalBoolean=(value,name)=>{if(value!==undefined&&typeof value!=='boolean')throw new api.HttpError(400,`${name} must be true or false.`);return value===true};
 const acknowledge=row=>notifyUsers([row.user_id],{type:'interaction-ack',interactionId:row.id,customId:row.custom_id,messageId:row.source_message_id,sourceKind:row.source_kind});

 // ---- Bot: the initial response
 app.post('/api/v1/interactions/:interactionId/response',(req,res)=>{
  let row;try{
  row=interactionFor(req);if(!row)return res.status(404).json({error:'Interaction not found or expired.'});
  const body=req.body||{},type=body.type===undefined?'reply':body.type;
  if(!RESPONSE_TYPES.includes(type))return res.status(400).json({error:'type must be reply, defer, update, defer_update, modal or autocomplete.'});
  if((type==='autocomplete')!==(row.type==='AUTOCOMPLETE'))return res.status(400).json({error:type==='autocomplete'?'autocomplete only answers AUTOCOMPLETE interactions.':'Answer an AUTOCOMPLETE interaction with type autocomplete.'});
  if(row.responded){const original=type==='reply'&&row.response_type==='reply'&&row.response_kind==='channel'&&row.response_message_id&&api.messageRow(row.response_message_id);return original?res.json({id:original.id,alreadyResponded:true}):res.status(409).json({error:'This interaction has already been responded to.',code:'ALREADY_RESPONDED'})}
  if(Date.now()-row.created_at>(row.type==='APPLICATION_COMMAND'?COMMAND_ACK_MS:COMPONENT_ACK_MS))return res.status(404).json({error:'Interaction not found or expired.',code:'INTERACTION_EXPIRED'});
  // Suggestions go straight to the member who is typing. Nothing is posted, so there is nothing to edit or follow up.
  if(type==='autocomplete'){
   const kind=row.arguments,list=body.choices;
   if(!Array.isArray(list)||list.length>25)return res.status(400).json({error:'choices must be an array of up to 25 items.'});
   const choices=list.map(choice=>({name:typeof choice?.name==='string'?choice.name.trim():'',value:choice?.value}));
   if(choices.some(({name,value})=>!name||name.length>100||(kind==='string'?typeof value!=='string'||!value||value.length>100:!Number.isFinite(value)||kind==='integer'&&!Number.isInteger(value))))return res.status(400).json({error:"Each choice needs a name (1–100 characters) and a value of the option's type."});
   db.prepare('DELETE FROM bot_interactions WHERE id=?').run(row.id);
   notifyUsers([row.user_id],{type:'interaction-choices',interactionId:row.id,choices});
   return res.status(204).end();
  }
  if(['update','defer_update'].includes(type)&&!row.source_message_id)return res.status(400).json({error:`${type} is only allowed for component interactions and for modal submits opened from a message component.`});
  if(type==='modal'&&row.type==='MODAL_SUBMIT')return res.status(400).json({error:'A modal submit cannot be answered with another modal.'});
  const ephemeral=optionalBoolean(body.ephemeral,'ephemeral');
  let message=null,modal=null,source=null;
  if(type==='update'){source=sourceRow(row);if(!source)return res.status(404).json({error:'The message this interaction came from no longer exists.'});if(row.source_kind==='channel'?!wrote(req.bot,source):(row.source_kind==='ephemeral'?source.author_id:source.user_id)!==req.bot.user_id)return res.status(403).json({error:'The bot can only update its own messages.',code:'MISSING_PERMISSIONS'});message=api.prepareMessage(body,source)}
  if(type==='reply')message=api.prepareMessage(body);
  if(type==='modal'){try{modal=validateModal(body)}catch(error){return res.status(400).json({error:error.message})}if(!row.community_id&&needsCommunity(modal))return res.status(400).json({error:'Role and channel selects only work in communities.'})}
  if(!spend(res,row))return;
  const ctx=contextFor(res,req.bot,row);if(!ctx)return;
  // A public reply is checked before anything is posted, so the member's command never appears without it.
  if(type==='reply'&&!ephemeral&&!ctx.dm&&!api.checkChannelPost(res,req.bot,ctx.channel,message))return;
  if(type==='reply'&&ephemeral&&ephemeralAutomod(res,req.bot,row,message))return;
  if(!db.prepare('UPDATE bot_interactions SET responded=1 WHERE id=? AND responded=0').run(row.id).changes)return res.status(409).json({error:'This interaction is already being handled.',code:'ALREADY_RESPONDED'});
  const command=row.type==='APPLICATION_COMMAND',commandText='/'+row.name+(row.arguments?' '+row.arguments:'');
  let result=null;
  if(type==='reply'||type==='defer'){
   // Slash commands: "Name used /command" is shown above the reply, whether everyone or only the member sees it.
   result=post(res,req.bot,row,ctx,message,{ephemeral,thinking:type==='defer',checked:true,usedCommand:command?{userId:row.user_id,name:row.name}:null});
   if(!result){db.prepare('UPDATE bot_interactions SET responded=0 WHERE id=?').run(row.id);return}
  }else if(type==='update'){
   const json=edit(res,req.bot,ctx,{kind:row.source_kind,id:row.source_message_id},body);if(!json){db.prepare('UPDATE bot_interactions SET responded=0 WHERE id=?').run(row.id);return}
   result={kind:row.source_kind,id:row.source_message_id,json};
  }else if(type==='modal'){
   if(command)createEphemeral(row,row.user_id,{content:commandText},{afterMessageId:row.after_message_id});
   db.prepare('UPDATE bot_interactions SET modal_json=? WHERE id=?').run(JSON.stringify(modal),row.id);
   notifyUsers([row.user_id],{type:'interaction-modal',interactionId:row.id,modal,app:userRow(req.bot.user_id)?.displayName||'',channelId:row.channel_id,communityId:row.community_id||null,conversationId:row.conversation_id||null});
  }
  db.prepare('UPDATE bot_interactions SET response_type=?,response_kind=?,response_message_id=?,responded_at=? WHERE id=?').run(type,result?.kind||null,['reply','defer'].includes(type)?result.id:null,Date.now(),row.id);
  acknowledge(row);
  if(type==='defer_update'||type==='modal')return res.status(204).end();
  if(type==='update')return res.json(result.json);
  return res.status(201).json(result.json);
  }catch(error){if(row&&!res.headersSent)db.prepare('UPDATE bot_interactions SET responded=0 WHERE id=? AND responded_at IS NULL').run(row.id);api.fail(res,error)}
 });

 // ---- Bot: edit or delete the original response
 app.patch('/api/v1/interactions/:interactionId/response',(req,res)=>{try{
  const row=interactionFor(req);if(!editable(res,row))return;const target=originalTarget(row);if(!target)return res.status(404).json({error:'This response has no message to edit (modal responses do not create one).'});
  if(!spend(res,row))return;const ctx=contextFor(res,req.bot,row);if(!ctx)return;const json=edit(res,req.bot,ctx,target,req.body||{});if(json)res.json(json);
 }catch(error){api.fail(res,error)}});
 app.delete('/api/v1/interactions/:interactionId/response',(req,res)=>{
  const row=interactionFor(req);if(!editable(res,row))return;const target=originalTarget(row);if(!target)return res.status(404).json({error:'This response has no message to delete.'});
  if(!spend(res,row))return;const ctx=contextFor(res,req.bot,row);if(!ctx)return;if(remove(res,req.bot,ctx,target))res.status(204).end();
 });

 // ---- Bot: follow-up messages
 app.post('/api/v1/interactions/:interactionId/followups',(req,res)=>{try{
  const row=interactionFor(req);if(!editable(res,row))return;
  if(row.followups>=INTERACTION_LIMITS.followUps)return res.status(400).json({error:`Up to ${INTERACTION_LIMITS.followUps} follow-ups per interaction.`,code:'FOLLOWUP_LIMIT'});
  const body=req.body||{},ephemeral=optionalBoolean(body.ephemeral,'ephemeral'),message=api.prepareMessage(body);
  if(!spend(res,row))return;const ctx=contextFor(res,req.bot,row);if(!ctx)return;
  const result=post(res,req.bot,row,ctx,message,{ephemeral});if(!result)return;
  db.prepare('INSERT INTO bot_interaction_followups(interaction_id,message_id,kind) VALUES(?,?,?)').run(row.id,result.id,result.kind);db.prepare('UPDATE bot_interactions SET followups=followups+1 WHERE id=?').run(row.id);
  res.status(201).json(result.json);
 }catch(error){api.fail(res,error)}});
 const followup=(req,res)=>{const row=interactionFor(req);if(!editable(res,row))return null;const item=db.prepare('SELECT * FROM bot_interaction_followups WHERE interaction_id=? AND message_id=?').get(row.id,Number(req.params.messageId));if(!item){res.status(404).json({error:'Follow-up not found for this interaction.'});return null}if(!spend(res,row))return null;const ctx=contextFor(res,req.bot,row);if(!ctx)return null;return {row,ctx,target:{kind:item.kind,id:item.message_id}}};
 app.patch('/api/v1/interactions/:interactionId/followups/:messageId',(req,res)=>{try{const found=followup(req,res);if(!found)return;const json=edit(res,req.bot,found.ctx,found.target,req.body||{});if(json)res.json(json)}catch(error){api.fail(res,error)}});
 app.delete('/api/v1/interactions/:interactionId/followups/:messageId',(req,res)=>{const found=followup(req,res);if(!found)return;if(remove(res,req.bot,found.ctx,found.target)){db.prepare('DELETE FROM bot_interaction_followups WHERE interaction_id=? AND message_id=?').run(found.row.id,found.target.id);res.status(204).end()}});

 // ---- Members: running a slash command
 const windows=new Map();setInterval(()=>{for(const [key,time] of windows)if(Date.now()-time>60000)windows.delete(key)},60000).unref();
 app.post('/api/channels/:id/interactions',requireUser,(req,res)=>{
  const channel=db.prepare('SELECT * FROM community_channels WHERE id=?').get(Number(req.params.id));if(!channel||channel.kind!=='text'||!can(channel.community_id,req.user.id,'viewChannel',channel.id)||!can(channel.community_id,req.user.id,'sendMessages',channel.id))return res.status(403).json({error:'You cannot run commands here.'});
  const command=db.prepare('SELECT * FROM bot_commands WHERE application_id=? AND name=?').get(String(req.body.applicationId),String(req.body.name)),bot=command&&db.prepare('SELECT b.* FROM developer_bots b JOIN developer_applications a ON a.id=b.application_id WHERE b.application_id=? AND a.deleted_at IS NULL').get(command.application_id);if(!bot||!JSON.parse(command.contexts_json).includes(0)||!grant(bot,channel.community_id,'viewChannel',channel.id)||!grant(bot,channel.community_id,'sendMessages',channel.id))return res.status(404).json({error:'That command is not available.'});
  const args=String(req.body.arguments||'');if(args.length>2000)return res.status(400).json({error:'Command arguments may contain up to 2,000 characters.'});
  // The permission name comes from the bot. It is checked when commands are registered; a stored name that is not a
  // known permission closes the command instead of being looked up.
  if(command.permission&&(!MOOTED_PERMISSIONS.includes(command.permission)||!can(channel.community_id,req.user.id,command.permission,channel.id)))return res.status(403).json({error:'You do not have permission to use this command.',code:'MISSING_PERMISSIONS'});
  let parsed;try{parsed=parseCommandOptions({db,api,can,bot,userId:req.user.id,communityId:channel.community_id,command:{name:command.name,options:JSON.parse(command.options_json||'[]')},args,values:req.body.options})}catch(error){return res.status(400).json({error:error.message,code:'INVALID_OPTIONS'})}const content='/'+command.name+(args?' '+args:'')+(req.body.options?' '+Object.values(parsed.options).join(' '):'');if(enforceAutomod(res,{communityId:channel.community_id,userId:req.user.id,channelId:channel.id,content}))return;
  // A role chosen as a command option is a value, not a ping (it is never posted), so it needs no Mention roles permission.
  const escapeName=name=>String(name).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const pinged=Object.values(parsed.resolved.roles).reduce((text,role)=>text.split(`<@&${role.id}>`).join('').replace(new RegExp('(^|\\s)@'+escapeName(role.name)+'(?=\\s|$)','gi'),'$1'),content);
  if(deniedMentionPermission(channel.community_id,req.user.id,channel.id,pinged))return res.status(403).json({error:'Missing mention permission.'});
  const key=req.user.id+':'+channel.id;if(Date.now()-(windows.get(key)||0)<2000){res.set('Retry-After','2');return res.status(429).json({error:'Wait a moment before running another command.',retryAfter:2})}
  if(channel.slowmode&&!can(channel.community_id,req.user.id,'bypassSlowmode',channel.id)){const last=db.prepare('SELECT created_at FROM community_messages WHERE user_id=? AND channel_id=? ORDER BY id DESC LIMIT 1').get(req.user.id,channel.id);if(last&&Date.parse(last.created_at+'Z')+channel.slowmode*1000>Date.now())return res.status(429).json({error:'Channel slowmode is active.'})}
  windows.set(key,Date.now());const id=newId();
  // The member's command is named above the bot's first response and never posted as its own message, so messageId is null.
  const row={id,application_id:command.application_id,community_id:channel.community_id,channel_id:channel.id,user_id:req.user.id,type:'APPLICATION_COMMAND'};
  db.transaction(()=>{db.prepare("INSERT INTO bot_interactions(id,application_id,community_id,channel_id,user_id,message_id,name,arguments,created_at,type,after_message_id) VALUES(?,?,?,?,?,NULL,?,?,?,'APPLICATION_COMMAND',(SELECT COALESCE(MAX(id),0) FROM community_messages WHERE channel_id=?))").run(id,command.application_id,channel.community_id,channel.id,req.user.id,command.name,args,Date.now(),channel.id);event(row,{...basePayload(row),name:command.name,arguments:args,options:parsed.options,resolved:parsed.resolved,commandPath:parsed.commandPath,subcommand:parsed.subcommand,subcommandGroup:parsed.subcommandGroup,messageId:null})})();
  res.status(201).json({id,messageId:null,name:command.name});
 });

 app.post('/api/dms/:id/interactions',requireUser,(req,res)=>{
  const conversationId=Number(req.params.id);
  const command=db.prepare('SELECT * FROM bot_commands WHERE application_id=? AND name=?').get(String(req.body.applicationId||''),String(req.body.name||''));
  const bot=command&&api.botRow(command.application_id);
  if(!bot||!JSON.parse(command.contexts_json).includes(api.userInstalls.context(bot,conversationId))||command.permission||!api.userInstalls.allowed(bot,conversationId,req.user.id))return res.status(403).json({error:'Authorise this bot to your account before using its commands in an accepted DM.'});
  const args=String(req.body.arguments||'');if(args.length>2000)return res.status(400).json({error:'Command arguments may contain up to 2,000 characters.'});
  let parsed;try{parsed=parseCommandOptions({db,api,can,bot,userId:req.user.id,communityId:null,conversationId,command:{name:command.name,options:JSON.parse(command.options_json||'[]')},args,values:req.body.options})}catch(error){return res.status(400).json({error:error.message,code:'INVALID_OPTIONS'})}
  const key=req.user.id+':dm:'+conversationId;if(Date.now()-(windows.get(key)||0)<2000){res.set('Retry-After','2');return res.status(429).json({error:'Wait a moment before running another command.',retryAfter:2})}windows.set(key,Date.now());
  const id=newId(),row={id,application_id:bot.application_id,community_id:0,channel_id:conversationId,conversation_id:conversationId,user_id:req.user.id,installation_user_id:req.user.id,type:'APPLICATION_COMMAND'};
  db.transaction(()=>{db.prepare("INSERT INTO bot_interactions(id,application_id,community_id,channel_id,conversation_id,user_id,installation_user_id,name,arguments,created_at,type,after_message_id) VALUES(?,?,0,?,?,?,?,?,?,?,'APPLICATION_COMMAND',(SELECT COALESCE(MAX(id),0) FROM direct_messages WHERE conversation_id=?))").run(id,bot.application_id,conversationId,conversationId,req.user.id,req.user.id,command.name,args,Date.now(),conversationId);event(row,{...basePayload(row),name:command.name,arguments:args,options:parsed.options,resolved:parsed.resolved,commandPath:parsed.commandPath,subcommand:parsed.subcommand,subcommandGroup:parsed.subcommandGroup,messageId:null})})();
  res.status(201).json({id,messageId:null,name:command.name});
 });

 // ---- Members: suggestions while typing a command option
 const typed=new Map();setInterval(()=>{for(const [key,times] of typed)if(Date.now()-times.at(-1)>10000)typed.delete(key)},60000).unref();
 const typedLimited=(res,userId)=>{const times=(typed.get(userId)||[]).filter(time=>Date.now()-time<10000);if(times.length>=30){res.set('Retry-After','5');res.status(429).json({error:'Slow down a little.',retryAfter:5});return true}times.push(Date.now());typed.set(userId,times);return false};
 const autocomplete=(req,res,{command,bot,communityId,channelId,conversationId})=>{
  const value=String(req.body.value??''),args=String(req.body.arguments||'');if(value.length>100||args.length>200)return res.json({id:null});
  let parsed;try{parsed=parseCommandOptions({db,api,can,bot,userId:req.user.id,communityId,conversationId,command:{name:command.name,options:JSON.parse(command.options_json||'[]')},args,values:req.body.options||{},focused:String(req.body.focused||'')})}catch(error){return res.status(400).json({error:error.message,code:'INVALID_OPTIONS'})}
  if(typedLimited(res,req.user.id))return;
  const id=newId(),{focused}=parsed,row={id,application_id:command.application_id,community_id:communityId||0,channel_id:channelId,conversation_id:conversationId,user_id:req.user.id,installation_user_id:conversationId?req.user.id:null,type:'AUTOCOMPLETE'};
  db.transaction(()=>{db.prepare("INSERT INTO bot_interactions(id,application_id,community_id,channel_id,conversation_id,user_id,installation_user_id,name,arguments,custom_id,created_at,type) VALUES(?,?,?,?,?,?,?,?,?,?,?,'AUTOCOMPLETE')").run(id,row.application_id,row.community_id,channelId,conversationId,req.user.id,row.installation_user_id,command.name,focused.type,focused.name,Date.now());event(row,{...basePayload(row),name:command.name,focused:{name:focused.name,type:focused.type,value},options:parsed.options,resolved:parsed.resolved,commandPath:parsed.commandPath,subcommand:parsed.subcommand,subcommandGroup:parsed.subcommandGroup})})();
  res.status(201).json({id});
 };
 const commandOf=req=>db.prepare('SELECT * FROM bot_commands WHERE application_id=? AND name=?').get(String(req.body.applicationId||''),String(req.body.name||''));
 app.post('/api/channels/:id/autocomplete',requireUser,(req,res)=>{
  const channel=db.prepare('SELECT * FROM community_channels WHERE id=?').get(Number(req.params.id)),command=commandOf(req),bot=command&&api.botRow(command.application_id);
  if(!channel||channel.kind!=='text'||!can(channel.community_id,req.user.id,'viewChannel',channel.id)||!can(channel.community_id,req.user.id,'sendMessages',channel.id))return res.status(403).json({error:'You cannot run commands here.'});
  if(!bot||bot.deleted_at||!JSON.parse(command.contexts_json).includes(0)||!grant(bot,channel.community_id,'viewChannel',channel.id)||!grant(bot,channel.community_id,'sendMessages',channel.id)||command.permission&&(!MOOTED_PERMISSIONS.includes(command.permission)||!can(channel.community_id,req.user.id,command.permission,channel.id)))return res.status(404).json({error:'That command is not available.'});
  autocomplete(req,res,{command,bot,communityId:channel.community_id,channelId:channel.id,conversationId:null});
 });
 app.post('/api/dms/:id/autocomplete',requireUser,(req,res)=>{
  const conversationId=Number(req.params.id),command=commandOf(req),bot=command&&api.botRow(command.application_id);
  if(!bot||command.permission||!JSON.parse(command.contexts_json).includes(api.userInstalls.context(bot,conversationId))||!api.userInstalls.allowed(bot,conversationId,req.user.id))return res.status(403).json({error:'That command is not available.'});
  autocomplete(req,res,{command,bot,communityId:null,channelId:conversationId,conversationId});
 });

 // ---- Members: pressing a button or choosing select options
 const pressLimited=userId=>{const times=(presses.get(userId)||[]).filter(time=>Date.now()-time<5000);if(times.length>=10)return true;times.push(Date.now());presses.set(userId,times);return false};
 // Finds the message a member interacted with and checks they can see it. Returns {kind,row,bot,communityId,channelId,conversationId}.
 const componentSource=(req,res)=>{
  const source=String(req.body.source||'channel'),messageId=Number(req.body.messageId);if(!Number.isSafeInteger(messageId)||messageId<=0){res.status(400).json({error:'Choose a message.'});return null}
  if(source==='ephemeral'){const row=ephemeralRow(messageId);if(!row||row.recipient_id!==req.user.id){res.status(404).json({error:'This message is no longer available.'});return null}return {kind:'ephemeral',row,authorId:row.author_id,communityId:row.community_id,channelId:row.conversation_id??row.channel_id,conversationId:row.conversation_id}}
  if(source==='dm'){const row=api.dm.row(messageId);if(!row||!db.prepare("SELECT 1 FROM direct_conversation_members WHERE conversation_id=? AND user_id=? AND request_state='accepted'").get(row.conversation_id,req.user.id)){res.status(404).json({error:'Message not found.'});return null}return {kind:'dm',row,authorId:row.user_id,communityId:null,channelId:row.conversation_id,conversationId:row.conversation_id}}
  const row=api.messageRow(messageId),channel=row&&db.prepare('SELECT * FROM community_channels WHERE id=?').get(row.channel_id);
  if(!row||!channel||!can(channel.community_id,req.user.id,'viewChannel',channel.id)||!can(channel.community_id,req.user.id,'readHistory',channel.id)){res.status(404).json({error:'Message not found.'});return null}
  return {kind:'channel',row,authorId:webhookOwner(row.user_id)??row.user_id,communityId:channel.community_id,channelId:channel.id,conversationId:null};
 };
 // What a menu of people, roles or channels offers this member: a menu on a message, or one in a modal opened for them.
 app.post('/api/interactions/options',requireUser,(req,res)=>{
  const customId=String(req.body.customId||'');let component,bot,ctx;
  if(req.body.interactionId){
   const parent=db.prepare('SELECT * FROM bot_interactions WHERE id=? AND user_id=?').get(String(req.body.interactionId),req.user.id);
   if(!parent?.modal_json||Date.now()-(parent.responded_at||0)>EDIT_MS)return res.status(404).json({error:'This form has expired. Try again.'});
   component=modalFields(JSON.parse(parent.modal_json)).find(item=>item.custom_id===customId);bot=api.botRow(parent.application_id);
   ctx={communityId:parent.community_id||null,conversationId:parent.conversation_id};
  }else{
   const found=componentSource(req,res);if(!found)return;
   component=findComponent(readComponents(found.row.components_json),customId);bot=botForUser(found.authorId);ctx={communityId:found.communityId,conversationId:found.conversationId};
  }
  if(!component||!ENTITY_SELECTS.includes(component.type)||!bot||ctx.communityId&&(!api.installed(bot,ctx.communityId)||!db.prepare('SELECT 1 FROM community_members WHERE community_id=? AND user_id=?').get(ctx.communityId,req.user.id)))return res.status(404).json({error:'That menu is no longer available.'});
  if(typedLimited(res,req.user.id))return;
  res.json(entities.options({...ctx,userId:req.user.id,bot},component,req.body.query));
 });
 app.post('/api/interactions/components',requireUser,(req,res)=>{
  const found=componentSource(req,res);if(!found)return;
  const own=api.webhookButton(found,String(req.body.customId||''));
  if(own){
   if(own.disabled)return res.status(400).json({error:'That control is disabled.'});
   if(pressLimited(req.user.id)){res.set('Retry-After','5');return res.status(429).json({error:'Slow down a little.',retryAfter:5})}
   const id=newId();
   notifyUsers([req.user.id],{type:'interaction-ack',interactionId:id,customId:own.custom_id,messageId:found.row.id,sourceKind:found.kind});
   return api.pressWebhookButton({req,res,found,component:own,interactionId:id,sendEphemeral:(authorId,message,{replyToId,name,picture,actions})=>{
    const row=createEphemeral({application_id:'webhook',user_id:req.user.id,community_id:found.communityId,channel_id:found.channelId,id},authorId,message,{replyToId,webhook:{name,picture,actions}});return row;
   }});
  }
  const bot=botForUser(found.authorId);if(!bot||found.kind==='channel'&&!api.installed(bot,found.communityId))return res.status(404).json({error:'This bot is no longer available here.'});
  const installationUserId=found.kind==='ephemeral'?db.prepare('SELECT installation_user_id FROM bot_interactions WHERE id=?').get(found.row.interaction_id)?.installation_user_id:found.kind==='dm'?found.row.app_user_id:null;
  if(installationUserId&&!api.userInstalls.allowed(bot,found.conversationId,installationUserId,req.user.id))return res.status(403).json({error:'This bot is no longer authorised in this conversation.'});
  const component=findComponent(readComponents(found.row.components_json),String(req.body.customId||''));
  if(!component||component.style===5)return res.status(404).json({error:'That control is no longer on this message.'});
  if(component.disabled)return res.status(400).json({error:'That control is disabled.'});
  let values=[];
  if(component.type===3){values=Array.isArray(req.body.values)?req.body.values.map(String):[];const allowed=new Set(component.options.map(option=>option.value));if(new Set(values).size!==values.length||values.some(value=>!allowed.has(value))||values.length<component.min_values||values.length>component.max_values)return res.status(400).json({error:`Choose ${component.min_values===component.max_values?component.min_values:`${component.min_values}–${component.max_values}`} option${component.max_values===1?'':'s'}.`})}
  let resolved=null;
  if(ENTITY_SELECTS.includes(component.type)){
   values=Array.isArray(req.body.values)?req.body.values:[];resolved={users:{},roles:{},channels:{}};
   if(values.length<component.min_values||values.length>component.max_values)return res.status(400).json({error:component.min_values===component.max_values?`Choose ${component.min_values}.`:`Choose ${component.min_values}–${component.max_values}.`});
   try{values=entities.resolve({communityId:found.communityId,conversationId:found.conversationId,userId:req.user.id,bot},component,values,resolved)}catch(error){return res.status(400).json({error:error.message})}
  }
  if(pressLimited(req.user.id)){res.set('Retry-After','5');return res.status(429).json({error:'Slow down a little.',retryAfter:5})}
  const id=newId(),row={id,application_id:bot.application_id,community_id:found.communityId,channel_id:found.channelId,conversation_id:found.conversationId,user_id:req.user.id,installation_user_id:installationUserId||null,type:'MESSAGE_COMPONENT'};
  const message=found.kind==='ephemeral'?ephemeralJson(found.row):found.kind==='dm'?api.dm.json(found.row):api.messageJson(found.row,{communityId:found.communityId});
  db.transaction(()=>{db.prepare("INSERT INTO bot_interactions(id,application_id,community_id,channel_id,user_id,message_id,name,arguments,created_at,type,custom_id,conversation_id,source_message_id,source_kind,installation_user_id) VALUES(?,?,?,?,?,NULL,'','',?,'MESSAGE_COMPONENT',?,?,?,?,?)").run(id,bot.application_id,found.communityId||0,found.channelId,req.user.id,Date.now(),component.custom_id,found.conversationId,found.row.id,found.kind,installationUserId||null);event(row,{...basePayload(row),customId:component.custom_id,componentType:component.type,values,...(resolved?{resolved}:{}),messageId:found.row.id,message})})();
  res.status(201).json({id,expiresIn:INTERACTION_LIMITS.componentAckSeconds});
 });

 // ---- Members: submitting a modal the bot opened
 app.post('/api/interactions/:id/modal',requireUser,(req,res)=>{
  const parent=db.prepare('SELECT * FROM bot_interactions WHERE id=? AND user_id=?').get(String(req.params.id),req.user.id);
  if(!parent?.modal_json||Date.now()-(parent.responded_at||0)>EDIT_MS)return res.status(404).json({error:'This form has expired. Try again.'});
  const parentBot=api.botRow(parent.application_id);if(parent.installation_user_id&&(!parentBot||!api.userInstalls.allowed(parentBot,parent.conversation_id,parent.installation_user_id,req.user.id)))return res.status(403).json({error:'This bot is no longer authorised in this conversation.'});
  const modal=JSON.parse(parent.modal_json);let fields;const resolved={users:{},roles:{},channels:{}};try{
   fields=validateModalSubmission(modal,req.body.fields);
   for(const input of modalFields(modal))if(ENTITY_SELECTS.includes(input.type)){if(!parentBot)throw Error('This bot is no longer available.');fields[input.custom_id]=entities.resolve({communityId:parent.community_id||null,conversationId:parent.conversation_id,userId:req.user.id,bot:parentBot},input,fields[input.custom_id],resolved)}
  }catch(error){return res.status(400).json({error:error.message})}
  if(parent.community_id&&enforceAutomod(res,{communityId:parent.community_id,userId:req.user.id,channelId:parent.channel_id,content:Object.values(fields).flat().filter(value=>typeof value==='string').join('\n')}))return;
  if(pressLimited(req.user.id)){res.set('Retry-After','5');return res.status(429).json({error:'Slow down a little.',retryAfter:5})}
  if(!db.prepare('UPDATE bot_interactions SET modal_json=NULL WHERE id=? AND modal_json IS NOT NULL').run(parent.id).changes)return res.status(409).json({error:'This form was already submitted.'});
  const id=newId(),row={id,application_id:parent.application_id,community_id:parent.community_id,channel_id:parent.channel_id,conversation_id:parent.conversation_id,user_id:req.user.id,installation_user_id:parent.installation_user_id||null,type:'MODAL_SUBMIT',source_message_id:parent.source_message_id,source_kind:parent.source_kind};
  const message=parent.source_message_id?sourceJson(parent):null;
  db.transaction(()=>{db.prepare("INSERT INTO bot_interactions(id,application_id,community_id,channel_id,user_id,message_id,name,arguments,created_at,type,custom_id,conversation_id,source_message_id,source_kind,installation_user_id) VALUES(?,?,?,?,?,NULL,'','',?,'MODAL_SUBMIT',?,?,?,?,?)").run(id,parent.application_id,parent.community_id||0,parent.channel_id,req.user.id,Date.now(),modal.custom_id,parent.conversation_id,parent.source_message_id,parent.source_kind,parent.installation_user_id||null);event(row,{...basePayload(row),customId:modal.custom_id,fields,resolved,...(message?{messageId:message.id,message}:{})})})();
  res.status(201).json({id,expiresIn:INTERACTION_LIMITS.componentAckSeconds});
 });
 // Members can dismiss an ephemeral message.
 app.delete('/api/ephemeral-messages/:id',requireUser,(req,res)=>{const row=ephemeralRow(req.params.id);if(row&&row.recipient_id===req.user.id)deleteEphemeral(row);res.status(204).end()});
 return {ephemeralRow};
}
