// Moderation and housekeeping endpoints for bots: editing other members (nickname and timeout), reading the
// ban list, bulk-deleting messages, and removing or listing reactions. Every route checks the bot's live,
// role-derived permissions and the role hierarchy exactly like the matching member actions in the app.
import {offensiveName} from './name-filter.js';

export const MAX_TIMEOUT_SECONDS=28*24*60*60;
export const MAX_BULK_DELETE=100;
export const MAX_BAN_MESSAGE_SECONDS=7*24*60*60;

export function registerBotModeration(app,{db,grant,can,communityPermissions,api,notifyCommunity,notifyUsers,auditCommunity,mayManageMember,disconnectVoice}){
 const denied=res=>res.status(403).json({error:'Missing permission or role hierarchy access.',code:'MISSING_PERMISSIONS'});
 const community=(req,res,permission)=>{const id=Number(req.params.communityId),row=db.prepare('SELECT * FROM communities WHERE id=?').get(id);if(!row||!grant(req.bot,id,permission)){denied(res);return null}return row};
 const reasonOf=(res,value)=>{if(value===undefined||value===null)return '';if(typeof value!=='string'||value.length>500){res.status(400).json({error:'Reason is limited to 500 characters.'});return null}return value.trim()};
 const isMember=(communityId,userId)=>Boolean(db.prepare('SELECT 1 FROM community_members WHERE community_id=? AND user_id=?').get(communityId,userId));

 // ---- Edit a member: nickname (Manage nicknames) and timeout (Time out members).
 app.patch('/api/v1/communities/:communityId/members/:userId',(req,res)=>{
  const id=Number(req.params.communityId),c=db.prepare('SELECT * FROM communities WHERE id=?').get(id),userId=Number(req.params.userId),body=req.body||{};
  if(!c||!api.installed(req.bot,id))return denied(res);
  if(!Number.isSafeInteger(userId)||userId<=0)return res.status(400).json({error:'Invalid user ID.'});
  if(userId===req.bot.user_id)return res.status(400).json({error:'Use PATCH /communities/{communityId}/members/@me to change the bot’s own profile.'});
  const hasNickname=Object.hasOwn(body,'nickname'),hasTimeout=Object.hasOwn(body,'timeoutUntil');
  if(!hasNickname&&!hasTimeout)return res.status(400).json({error:'Send nickname and/or timeoutUntil.'});
  const reason=reasonOf(res,body.reason);if(reason===null)return;
  let nickname,timeoutUntil;
  if(hasNickname){if(body.nickname===null||body.nickname==='')nickname='';else if(typeof body.nickname!=='string'||body.nickname.trim().length>32)return res.status(400).json({error:'nickname must be up to 32 characters, or null to reset it.'});else nickname=body.nickname.trim();if(nickname&&offensiveName(nickname))return res.status(400).json({error:'That nickname contains language that is not allowed.'})}
  if(hasTimeout){if(body.timeoutUntil===null||body.timeoutUntil==='')timeoutUntil='';else{const at=typeof body.timeoutUntil==='string'?Date.parse(body.timeoutUntil):NaN;if(!Number.isFinite(at)||at<=Date.now())return res.status(400).json({error:'timeoutUntil must be a future ISO 8601 time, or null to remove the timeout.'});if(at>Date.now()+MAX_TIMEOUT_SECONDS*1000+60000)return res.status(400).json({error:'Timeouts can last up to 28 days.'});timeoutUntil=new Date(at).toISOString()}}
  if(!isMember(id,userId))return res.status(404).json({error:'Member not found.'});
  if(userId===c.owner_id||!mayManageMember(c,req.bot.user_id,userId))return denied(res);
  if(hasNickname&&!grant(req.bot,id,'manageNicknames'))return denied(res);
  if(hasTimeout&&(!grant(req.bot,id,'moderateMembers')||timeoutUntil&&communityPermissions(id,userId)?.administrator))return denied(res);
  db.transaction(()=>{
   if(hasNickname){const current=db.prepare('SELECT settings_json,bio FROM community_user_preferences WHERE community_id=? AND user_id=?').get(id,userId);db.prepare('INSERT INTO community_user_preferences(community_id,user_id,settings_json,nickname,bio) VALUES(?,?,?,?,?) ON CONFLICT(community_id,user_id) DO UPDATE SET nickname=excluded.nickname').run(id,userId,current?.settings_json||'{}',nickname,current?.bio||'')}
   if(hasTimeout)db.prepare('UPDATE community_members SET timeout_until=? WHERE community_id=? AND user_id=?').run(timeoutUntil,id,userId);
  })();
  if(hasNickname)auditCommunity(id,req.bot.user_id,'MEMBER_NICKNAME_UPDATE',String(userId),JSON.stringify({nickname,reason,source:'Bot API'}));
  if(hasTimeout){auditCommunity(id,req.bot.user_id,timeoutUntil?'MEMBER_TIMEOUT':'MEMBER_TIMEOUT_REMOVE',String(userId),JSON.stringify({until:timeoutUntil||null,reason,source:'Bot API'}));if(timeoutUntil)disconnectVoice(id,userId)}
  notifyCommunity(id,{type:'communities-updated',communityId:id});notifyUsers([userId],{type:'communities-updated',communityId:id});
  res.json(api.memberJson(id,userId));
 });

 // ---- Ban list
 const banJson=row=>({userId:row.user_id,user:api.userJson({id:row.user_id,publicId:row.public_id,username:row.username,displayName:row.display_name,avatarUrl:row.avatar_url,bot:row.is_bot}),reason:row.reason||'',moderatorId:row.moderator_id,createdAt:row.created_at});
 const banColumns='b.user_id,b.reason,b.moderator_id,b.created_at,u.public_id,u.username,u.display_name,u.avatar_url,u.is_bot FROM community_bans b JOIN users u ON u.id=b.user_id';
 app.get('/api/v1/communities/:communityId/bans',(req,res)=>{const c=community(req,res,'banMembers');if(!c)return;const limit=Math.max(1,Math.min(100,Number(req.query.limit)||50)),after=Math.max(0,Number(req.query.after)||0);const rows=db.prepare(`SELECT ${banColumns} WHERE b.community_id=? AND b.user_id>? ORDER BY b.user_id LIMIT ?`).all(c.id,after,limit+1);res.json({bans:rows.slice(0,limit).map(banJson),next:rows.length>limit?rows[limit-1].user_id:null})});
 app.get('/api/v1/communities/:communityId/bans/:userId',(req,res)=>{const c=community(req,res,'banMembers');if(!c)return;const row=db.prepare(`SELECT ${banColumns} WHERE b.community_id=? AND b.user_id=?`).get(c.id,Number(req.params.userId));if(!row)return res.status(404).json({error:'This user is not banned.'});res.json(banJson(row))});

 // ---- Bulk delete (purge)
 app.post('/api/v1/channels/:channelId/messages/bulk-delete',(req,res)=>{
  const channel=db.prepare('SELECT * FROM community_channels WHERE id=?').get(Number(req.params.channelId));
  if(!channel||!grant(req.bot,channel.community_id,'viewChannel',channel.id)||!grant(req.bot,channel.community_id,'manageMessages',channel.id))return denied(res);
  const ids=req.body?.messages;if(!Array.isArray(ids)||ids.length<1||ids.length>MAX_BULK_DELETE||ids.some(value=>!Number.isSafeInteger(Number(value))||Number(value)<=0)||new Set(ids.map(Number)).size!==ids.length)return res.status(400).json({error:`messages must be 1–${MAX_BULK_DELETE} unique message IDs.`});
  const reason=reasonOf(res,req.body.reason);if(reason===null)return;
  const found=db.prepare('SELECT id FROM community_messages WHERE channel_id=? AND id IN (SELECT value FROM json_each(?))').all(channel.id,JSON.stringify(ids.map(Number))).map(row=>row.id);
  if(found.length)db.transaction(()=>{const remove=db.prepare('DELETE FROM community_messages WHERE id=?');for(const messageId of found)remove.run(messageId)})();
  if(found.length){auditCommunity(channel.community_id,req.bot.user_id,'MESSAGE_BULK_DELETE',String(channel.id),JSON.stringify({count:found.length,reason,source:'Bot API'}));api.broadcast(channel,found)}
  res.json({deleted:found});
 });

 // ---- Reactions: remove the bot's own, remove someone else's, list who reacted.
 const reactionTarget=(req,res,permission)=>{const channel=api.getChannel(req,res,permission);if(!channel)return null;const emoji=String(req.params.emoji||'').trim();if(!emoji||emoji.length>60){res.status(400).json({error:'Invalid reaction.'});return null}const message=db.prepare('SELECT id FROM community_messages WHERE id=? AND channel_id=?').get(Number(req.params.messageId),channel.id);if(!message){res.status(404).json({error:'Message not found.'});return null}return {channel,emoji:api.reactionEmoji(emoji,channel,req.bot.user_id)||emoji,messageId:message.id}};
 app.delete('/api/v1/channels/:channelId/messages/:messageId/reactions/:emoji',(req,res)=>{const target=reactionTarget(req,res,'viewChannel');if(!target)return;db.prepare('DELETE FROM community_message_reactions WHERE message_id=? AND user_id=? AND emoji=?').run(target.messageId,req.bot.user_id,target.emoji);api.broadcast(target.channel);res.status(204).end()});
 app.delete('/api/v1/channels/:channelId/messages/:messageId/reactions/:emoji/:userId',(req,res)=>{const target=reactionTarget(req,res,'manageMessages');if(!target)return;const userId=Number(req.params.userId);if(!Number.isSafeInteger(userId)||userId<=0)return res.status(400).json({error:'Invalid user ID.'});db.prepare('DELETE FROM community_message_reactions WHERE message_id=? AND user_id=? AND emoji=?').run(target.messageId,userId,target.emoji);api.broadcast(target.channel);res.status(204).end()});
 app.get('/api/v1/channels/:channelId/messages/:messageId/reactions/:emoji',(req,res)=>{const target=reactionTarget(req,res,'readHistory');if(!target)return;const limit=Math.max(1,Math.min(100,Number(req.query.limit)||50)),after=Math.max(0,Number(req.query.after)||0);const rows=db.prepare('SELECT u.id,u.public_id AS publicId,u.username,u.display_name AS displayName,u.avatar_url AS avatarUrl,u.is_bot AS bot FROM community_message_reactions r JOIN users u ON u.id=r.user_id WHERE r.message_id=? AND r.emoji=? AND u.id>? ORDER BY u.id LIMIT ?').all(target.messageId,target.emoji,after,limit+1);res.json({users:rows.slice(0,limit).map(api.userJson),next:rows.length>limit?rows[limit-1].id:null})});
}
