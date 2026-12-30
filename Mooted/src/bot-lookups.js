// Single-object lookups (community, member, user, message), direct messages from bots, and the bot's own
// membership of a community (leave, per-community profile).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {readEmbeds} from './message-embeds.js';
import {readComponents} from './message-components.js';
import {permissionNames} from './bot-permissions.js';
import {reservedBotName} from './bot-usernames.js';
import {hasStaffAccess} from './admin-access.js';

const IMAGE_TYPES={'image/png':'.png','image/jpeg':'.jpg','image/webp':'.webp','image/gif':'.gif'};
const MAX_IMAGE_BYTES=8*1024*1024;
// Messages a bot may send into a message request the person has not answered (the same number people get).
const PENDING_DM_LIMIT=3;

export function registerBotLookups({app,db,grant,communityPermissions,api,notifyCommunity,notifyUsers,notifyDm,emitMessageSound,usersBlocked,friendIds,defaultSettings,compressIcon,uploadDir}){
 const denied=res=>res.status(403).json({error:'Missing permission or role hierarchy access.',code:'MISSING_PERMISSIONS'});
 const memberRow=(communityId,userId)=>db.prepare('SELECT m.joined_at,m.timeout_until,c.owner_id,p.nickname,p.avatar_url AS communityAvatar FROM community_members m JOIN communities c ON c.id=m.community_id LEFT JOIN community_user_preferences p ON p.community_id=m.community_id AND p.user_id=m.user_id WHERE m.community_id=? AND m.user_id=?').get(Number(communityId),Number(userId));
 const roleIdsOf=(communityId,userId)=>db.prepare("SELECT r.id FROM community_member_roles mr JOIN community_roles r ON r.id=mr.role_id WHERE mr.community_id=? AND mr.user_id=? AND r.name<>'@everyone' ORDER BY r.position DESC,r.id").all(Number(communityId),Number(userId)).map(row=>row.id);
 // {roleIds, nickname, joinedAt, owner, permissions} — used in INTERACTION_CREATE and member lookups.
 api.memberSummary=(communityId,userId)=>{const row=memberRow(communityId,userId);if(!row)return null;return {roleIds:roleIdsOf(communityId,userId),nickname:row.nickname||null,joinedAt:row.joined_at,timeoutUntil:row.timeout_until&&Date.parse(row.timeout_until)>Date.now()?row.timeout_until:null,owner:row.owner_id===Number(userId),permissions:permissionNames(communityPermissions(Number(communityId),Number(userId)))}};
 const memberJson=(communityId,userId)=>{const user=db.prepare('SELECT u.id,u.public_id AS publicId,u.username,u.display_name AS displayName,u.avatar_url AS avatarUrl,u.is_bot AS bot FROM users u WHERE u.id=?').get(Number(userId)),row=memberRow(communityId,userId);if(!user||!row)return null;return {...api.userJson({...user,avatarUrl:row.communityAvatar||user.avatarUrl,bannerUrl:api.bannerFor(userId,communityId)}),...api.memberSummary(communityId,userId)}};
 api.memberJson=memberJson;
 api.memberJson=memberJson;
 // Accepts an internal user ID or a public ID (the number inside <@...> mentions from the web composer).
 const resolveUser=value=>{const text=String(value||'');if(!/^\d{1,20}$/.test(text))return null;const byId=Number(text)<=Number.MAX_SAFE_INTEGER&&db.prepare('SELECT id FROM users WHERE id=?').get(Number(text));const byPublic=db.prepare('SELECT id FROM users WHERE public_id=?').get(text);return byPublic&&(!byId||text.length>=12)?byPublic.id:byId?byId.id:null};
 api.resolveUser=resolveUser;
 const installedCommunity=(req,res)=>{const id=Number(req.params.communityId);if(!Number.isSafeInteger(id)||!api.installed(req.bot,id)){res.status(404).json({error:'Community not found or the bot is not installed there.',code:'NOT_FOUND'});return null}return db.prepare('SELECT * FROM communities WHERE id=?').get(id)};
 // A user is visible to the bot when they share a community the bot is installed in.
 const sharesCommunity=(bot,userId)=>userId===bot.user_id||Boolean(db.prepare('SELECT 1 FROM community_members mine JOIN community_members theirs ON theirs.community_id=mine.community_id JOIN bot_installations i ON i.community_id=mine.community_id AND i.application_id=? WHERE mine.user_id=? AND theirs.user_id=? LIMIT 1').get(bot.application_id,bot.user_id,userId));

 app.get('/api/v1/communities/:communityId',(req,res)=>{const c=installedCommunity(req,res);if(!c)return;const everyone=db.prepare("SELECT id FROM community_roles WHERE community_id=? AND name='@everyone'").get(c.id);res.json({id:c.id,name:c.name,iconUrl:api.abs(c.icon_url),ownerId:c.owner_id,memberCount:db.prepare('SELECT COUNT(*) AS count FROM community_members WHERE community_id=?').get(c.id).count,everyoneRoleId:everyone?.id??null,createdAt:c.created_at})});

 // ---- The bot's own membership (registered before /members/:userId so @me is not read as an ID)
 const ensureImage=async(value,banner)=>{
  const match=typeof value==='string'&&value.match(/^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/=\s]+)$/);
  if(!match)throw new api.HttpError(400,`${banner?'banner':'avatar'} must be a PNG, JPEG, WebP or GIF data URI, or null.`);
  const data=Buffer.from(match[2].replace(/\s+/g,''),'base64');if(!data.length||data.length>MAX_IMAGE_BYTES)throw new api.HttpError(400,`${banner?'banner':'avatar'} images can be up to 8 MB.`);
  const filename=`bot-${banner?'banner':'avatar'}-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${IMAGE_TYPES[match[1]]}`,file={path:path.join(uploadDir,filename),filename,mimetype:match[1],size:data.length};
  await fs.promises.writeFile(file.path,data,{flag:'wx'});
  try{const image=await compressIcon(file,{banner});return '/community-uploads/'+image.filename}catch{await fs.promises.rm(file.path,{force:true}).catch(()=>{});throw new api.HttpError(400,'Could not process that image.')}
 };
 app.patch('/api/v1/communities/:communityId/members/@me',async(req,res)=>{const written=[];try{
  const c=installedCommunity(req,res);if(!c)return;const body=req.body||{},updates={};
  if(Object.hasOwn(body,'nickname')){if(body.nickname===null)updates.nickname='';else if(typeof body.nickname!=='string'||!body.nickname.trim()||body.nickname.trim().length>32)return res.status(400).json({error:'nickname must be 1–32 characters, or null to reset it.'});else updates.nickname=body.nickname.trim()}
  // A nickname is what members see next to the bot's messages: like a member, the bot needs Change nickname, and like
  // its application and bot name it may not imitate Mooted or its staff.
  if(updates.nickname!==undefined&&!grant(req.bot,c.id,'changeNickname'))return res.status(403).json({error:'Missing permission: changeNickname',code:'MISSING_PERMISSIONS'});
  if(updates.nickname&&reservedBotName(updates.nickname,{allowMooted:hasStaffAccess(db.prepare('SELECT public_id,badges_json FROM users WHERE id=?').get(req.bot.owner_id))}))return res.status(400).json({error:'Choose a nickname that does not imitate Mooted or its staff.'});
  if(Object.hasOwn(body,'bio')){if(body.bio===null)updates.bio='';else if(typeof body.bio!=='string'||body.bio.length>190)return res.status(400).json({error:'bio is limited to 190 characters, or null to reset it.'});else updates.bio=body.bio.trim()}
  for(const [key,column,banner] of [['avatar','avatar_url',false],['banner','banner_url',true]])if(Object.hasOwn(body,key)){updates[column]=body[key]===null?'':await ensureImage(body[key],banner);if(updates[column])written.push(updates[column])}
  if(!Object.keys(updates).length)return res.status(400).json({error:'Send nickname, avatar, banner or bio.'});
  db.prepare('INSERT OR IGNORE INTO community_user_preferences(community_id,user_id) VALUES(?,?)').run(c.id,req.bot.user_id);
  const previous=db.prepare('SELECT avatar_url,banner_url FROM community_user_preferences WHERE community_id=? AND user_id=?').get(c.id,req.bot.user_id);
  for(const [column,value] of Object.entries(updates))db.prepare(`UPDATE community_user_preferences SET ${column}=? WHERE community_id=? AND user_id=?`).run(value,c.id,req.bot.user_id);
  // The picture or banner this request replaced or reset is not needed any more.
  for(const column of ['avatar_url','banner_url'])if(Object.hasOwn(updates,column)&&previous[column]!==updates[column])api.removeUnusedUpload(previous[column]);
  api.auditBot?.(c.id,req.bot.user_id,'MEMBER_UPDATE',req.bot.user_id);
  notifyCommunity(c.id,{type:'communities-updated',communityId:c.id});notifyCommunity(c.id,{type:'profile-updated',userId:req.bot.user_id});
  const member=memberJson(c.id,req.bot.user_id),prefs=db.prepare('SELECT bio,banner_url FROM community_user_preferences WHERE community_id=? AND user_id=?').get(c.id,req.bot.user_id);
  res.json({...member,bio:prefs?.bio||'',bannerUrl:api.abs(prefs?.banner_url)});
 }catch(error){for(const url of written)api.removeUnusedUpload(url);api.fail(res,error)}});
 app.delete('/api/v1/communities/:communityId/members/@me',(req,res)=>{const c=installedCommunity(req,res);if(!c)return;api.uninstall(req.bot.application_id,c.id);res.status(204).end()});
 // The bot's own membership: its roles and the permissions it holds right now through them (no View channels needed).
 app.get('/api/v1/communities/:communityId/members/@me',(req,res)=>{const c=installedCommunity(req,res);if(!c)return;const member=memberJson(c.id,req.bot.user_id);if(!member)return res.status(404).json({error:'Community not found or the bot is not installed there.',code:'NOT_FOUND'});res.json(member)});

 app.get('/api/v1/communities/:communityId/members/:userId',(req,res)=>{const id=Number(req.params.communityId);if(!grant(req.bot,id,'viewChannel'))return denied(res);const userId=resolveUser(req.params.userId),member=userId&&memberJson(id,userId);if(!member)return res.status(404).json({error:'Member not found.',code:'NOT_FOUND'});res.json(member)});

 app.get('/api/v1/users/:userId',(req,res,next)=>{if(req.params.userId==='@me')return next();const userId=resolveUser(req.params.userId);if(!userId||!sharesCommunity(req.bot,userId))return res.status(404).json({error:'User not found.',code:'NOT_FOUND'});res.json(api.userJson(db.prepare('SELECT u.id,u.public_id AS publicId,u.username,u.display_name AS displayName,u.avatar_url AS avatarUrl,u.is_bot AS bot FROM users u WHERE u.id=?').get(userId)))});

 app.get('/api/v1/channels/:channelId/messages/:messageId',(req,res)=>{const channel=api.getChannel(req,res,'readHistory');if(!channel)return;const row=db.prepare('SELECT * FROM community_messages WHERE id=? AND channel_id=?').get(Number(req.params.messageId),channel.id);if(!row)return res.status(404).json({error:'Message not found.',code:'NOT_FOUND'});res.json(api.messageJson(row,{communityId:channel.community_id,content:api.readsContent(req.bot)||row.user_id===req.bot.user_id,botUserId:req.bot.user_id}))});

 // ---- Direct messages
 const dmRow=id=>db.prepare('SELECT * FROM direct_messages WHERE id=?').get(Number(id));
 const dmJson=row=>{const mentions=api.mentionsIn(row.content,{conversationId:row.conversation_id});return {id:row.id,channelId:row.conversation_id,content:row.content,embeds:readEmbeds(row.embeds_json),components:readComponents(row.components_json),attachments:row.image_url?[{url:api.abs(row.image_url)}]:[],pinned:Boolean(row.pinned),createdAt:row.created_at,updatedAt:row.updated_at,replyToId:row.reply_to_id,author:api.authorFor(row.user_id),mentions:mentions.users,mentionRoleIds:[],dm:true}};
 const conversationWith=(botUserId,userId)=>db.prepare('SELECT c.id FROM direct_conversations c JOIN direct_conversation_members a ON a.conversation_id=c.id AND a.user_id=? JOIN direct_conversation_members b ON b.conversation_id=c.id AND b.user_id=? WHERE c.is_group=0 AND (SELECT COUNT(*) FROM direct_conversation_members x WHERE x.conversation_id=c.id)=2 ORDER BY c.id LIMIT 1').get(botUserId,userId)?.id||null;
 // Why a bot may not DM someone, or '' when it may.
 const dmBlocker=(bot,userId)=>{
  const target=db.prepare('SELECT id,settings_json,is_bot,deleted_at FROM users WHERE id=?').get(userId);
  if(!target||target.deleted_at||target.is_bot||userId===bot.user_id)return 'This user cannot receive direct messages from bots.';
  if(!sharesCommunity(bot,userId))return 'The bot can only message people in a community it is installed in.';
  if(usersBlocked(db,bot.user_id,userId))return 'This person has blocked the bot.';
  let settings={};try{settings={...defaultSettings,...JSON.parse(target.settings_json||'{}')}}catch{}
  const friends=new Set(friendIds(userId));
  if(!friends.has(bot.user_id)&&['nobody','friends'].includes(settings.directMessages))return 'This person does not accept direct messages from community members.';
  return '';
 };
 const reachable=(bot,conversationId)=>{const members=db.prepare('SELECT user_id FROM direct_conversation_members WHERE conversation_id=?').all(Number(conversationId)).map(row=>row.user_id);return members.includes(bot.user_id)&&members.filter(id=>id!==bot.user_id).every(id=>!usersBlocked(db,bot.user_id,id))};
 const insertDm=(bot,conversationId,message,{thinking=false,appUserId=null,usedCommand=null}={})=>{
  const id=Number(db.prepare('INSERT INTO direct_messages(conversation_id,user_id,content,embeds_json,components_json,allowed_mentions_json,thinking,app_user_id,interaction_user_id,interaction_name) VALUES(?,?,?,?,?,?,?,?,?,?)').run(conversationId,bot.user_id,message.content,JSON.stringify(message.embeds||[]),JSON.stringify(message.components||[]),api.storedMentions(message,{conversationId}),Number(thinking),appUserId,usedCommand?.userId||null,String(usedCommand?.name||'').slice(0,100)).lastInsertRowid);
  db.prepare('UPDATE direct_conversations SET updated_at=CURRENT_TIMESTAMP WHERE id=?').run(conversationId);db.prepare('UPDATE direct_conversation_members SET hidden=0 WHERE conversation_id=?').run(conversationId);
  notifyDm(conversationId);if(!thinking)emitMessageSound('dm',id);return id;
 };
 const updateDm=(row,message)=>{db.prepare('UPDATE direct_messages SET content=?,embeds_json=?,components_json=?,allowed_mentions_json=?,thinking=0,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(message.content,JSON.stringify(message.embeds),JSON.stringify(message.components),message.allowed?api.storedMentions(message,{conversationId:row.conversation_id}):row.allowed_mentions_json,row.id);notifyDm(row.conversation_id)};
 const removeDm=row=>{db.prepare('DELETE FROM direct_messages WHERE id=?').run(row.id);notifyDm(row.conversation_id,[row.id])};
 api.dm={row:dmRow,json:dmJson,reachable,insert:insertDm,update:updateDm,remove:removeDm};

 app.post('/api/v1/users/:userId/messages',(req,res)=>{try{
  const userId=resolveUser(req.params.userId);const blocker=userId?dmBlocker(req.bot,userId):'This user cannot receive direct messages from bots.';
  if(blocker)return res.status(403).json({error:blocker,code:'CANNOT_DM'});
  const message=api.prepareMessage(req.body||{});
  let conversationId=conversationWith(req.bot.user_id,userId);
  // A bot's first message arrives the way a stranger's does: as a message request the person can accept, decline or
  // block. It goes straight to their DM list only when they used the bot themselves in the last day (a command, a
  // button or a form) or are its friend. Afterwards the bot never changes the person's choice: while the request is
  // pending it may send PENDING_DM_LIMIT messages in total, and a declined conversation stays closed.
  let state=conversationId?db.prepare('SELECT request_state FROM direct_conversation_members WHERE conversation_id=? AND user_id=?').get(conversationId,userId)?.request_state:null;
  if(conversationId&&!['accepted','pending'].includes(state))return res.status(403).json({error:'This person declined direct messages from the bot.',code:'CANNOT_DM'});
  if(state==='pending'&&db.prepare('SELECT COUNT(*) AS count FROM direct_messages WHERE conversation_id=? AND user_id=?').get(conversationId,req.bot.user_id).count>=PENDING_DM_LIMIT)return res.status(403).json({error:'This person has not accepted the bot’s message request yet.',code:'CANNOT_DM'});
  db.transaction(()=>{
   if(!conversationId){
    state=friendIds(userId).includes(req.bot.user_id)||db.prepare('SELECT 1 FROM bot_interactions WHERE application_id=? AND user_id=? AND created_at>? LIMIT 1').get(req.bot.application_id,userId,Date.now()-86400000)?'accepted':'pending';
    conversationId=Number(db.prepare('INSERT INTO direct_conversations(name,owner_id,is_group) VALUES(?,?,0)').run('',req.bot.user_id).lastInsertRowid);const insert=db.prepare('INSERT INTO direct_conversation_members(conversation_id,user_id,request_state) VALUES(?,?,?)');insert.run(conversationId,req.bot.user_id,'accepted');insert.run(conversationId,userId,state);
   }
   // Answering in a conversation the person opened accepts it on the bot's side only.
   db.prepare("UPDATE direct_conversation_members SET request_state='accepted' WHERE conversation_id=? AND user_id=?").run(conversationId,req.bot.user_id);
  })();
  const id=insertDm(req.bot,conversationId,message);res.status(201).json({...dmJson(dmRow(id)),pending:state==='pending'});
 }catch(error){api.fail(res,error)}});
 const ownDm=(req,res)=>{const userId=resolveUser(req.params.userId),conversationId=userId&&conversationWith(req.bot.user_id,userId),row=conversationId&&db.prepare('SELECT * FROM direct_messages WHERE id=? AND conversation_id=? AND user_id=?').get(Number(req.params.messageId),conversationId,req.bot.user_id);if(!row){res.status(404).json({error:'Message not found. Bots can only change their own direct messages.',code:'NOT_FOUND'});return null}return row};
 app.patch('/api/v1/users/:userId/messages/:messageId',(req,res)=>{try{const row=ownDm(req,res);if(!row)return;const message=api.prepareMessage(req.body||{},row);updateDm(row,message);res.json(dmJson(dmRow(row.id)))}catch(error){api.fail(res,error)}});
 app.delete('/api/v1/users/:userId/messages/:messageId',(req,res)=>{const row=ownDm(req,res);if(!row)return;removeDm(row);res.status(204).end()});
}
