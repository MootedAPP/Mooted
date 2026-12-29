// More bot API: pins, invites, member search, emojis and stickers, events, polls, forum posts and voice.
// Everything a member can also do runs through the member's own handler as the bot (see `asBot`), so permissions,
// AutoMod, slowmode, limits and live updates are the same for both. This file only checks the request and shapes answers.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {POLL_DURATIONS,POLL_LIMITS} from './polls-api.js';

const MAX_EMOJI_BYTES=1024*1024,FREQUENCIES=['none','daily','weekly','monthly'];

export function registerBotExtras({app,db,grant,can,api,member,pollFor,voicePeers,disconnectVoice,mayManageMember,notifyCommunity,auditCommunity,uploadDir}){
 const {HttpError,abs}=api;
 const bad=message=>new HttpError(400,message),missing=(message='Missing permission.')=>new HttpError(403,message,{code:'MISSING_PERMISSIONS'}),gone=message=>new HttpError(404,message,{code:'NOT_FOUND'});
 const route=handler=>async(req,res)=>{try{await handler(req,res)}catch(error){if(error instanceof HttpError)api.fail(res,error);else{console.error('Bot API error:',error);if(!res.headersSent)res.status(500).json({error:'Something went wrong. Please try again.'})}}};
 // Runs a member's route handler as the bot. Resolves with its answer; a refusal is thrown and becomes the bot's answer.
 const asBot=async(handler,req,{params={},body={},file}={})=>{
  const user=db.prepare('SELECT * FROM users WHERE id=?').get(req.bot.user_id);
  const answer=await new Promise((resolve,reject)=>{
   let status=200;const res={headersSent:false,set:()=>res,on:()=>res,status:code=>{status=code;return res},json:data=>{res.headersSent=true;resolve({status,data});return res},end:()=>{res.headersSent=true;resolve({status,data:null});return res}};
   Promise.resolve().then(()=>handler({user,params,body,file,query:{},headers:{},get:()=>undefined},res)).catch(reject);
  });
  if(answer.status>=400)throw new HttpError(answer.status,answer.data?.error||(answer.status===404?'Not found.':'That could not be done.'),{...(answer.status===403?{code:'MISSING_PERMISSIONS'}:answer.status===404?{code:'NOT_FOUND'}:{}),...answer.data,error:answer.data?.error||'Not found.'});
  return answer.data;
 };
 const communityId=(req,permission='viewChannel')=>{const id=Number(req.params.communityId);if(!grant(req.bot,id,permission))throw missing();return id};
 const channelOf=(req,permission='viewChannel',kind=null)=>{
  const channel=db.prepare('SELECT * FROM community_channels WHERE id=?').get(Number(req.params.channelId));
  if(!channel||!grant(req.bot,channel.community_id,'viewChannel',channel.id)||!grant(req.bot,channel.community_id,permission,channel.id))throw missing('Missing channel access or permission.');
  if(kind&&channel.kind!==kind)throw bad(`This only works in a ${kind} channel.`);
  return channel;
 };
 const words=(value,name,max,{min=1,fallback}={})=>{if(value===undefined&&fallback!==undefined)return fallback;if(typeof value!=='string'||value.trim().length<min||value.trim().length>max)throw bad(`${name} must be text of ${min}–${max} characters.`);return value.trim()};
 const flag=(value,name)=>{if(value!==undefined&&typeof value!=='boolean')throw bad(`${name} must be true or false.`);return value};
 const limitOf=(req,max,fallback)=>Math.max(1,Math.min(max,Math.floor(Number(req.query.limit))||fallback)),beforeOf=req=>Number(req.query.before)||Number.MAX_SAFE_INTEGER;
 const changed=id=>notifyCommunity(id,{type:'communities-updated',communityId:id});

 // ---- Pins
 app.get('/api/v1/channels/:channelId/pins',route((req,res)=>{
  const channel=channelOf(req,'readHistory','text'),content=api.readsContent(req.bot);
  res.json({messages:db.prepare('SELECT * FROM community_messages WHERE channel_id=? AND pinned=1 ORDER BY id DESC LIMIT 100').all(channel.id).map(row=>api.messageJson(row,{communityId:channel.community_id,content:content||row.user_id===req.bot.user_id,botUserId:req.bot.user_id}))});
 }));

 // ---- Invites: with Manage community all of them, otherwise only the bot's own.
 const inviteRows=(req,id)=>{const all=grant(req.bot,id,'manageCommunity');if(!all&&!grant(req.bot,id,'createInvites'))throw missing();return db.prepare(`SELECT i.id,i.code,i.community_id AS communityId,i.channel_id AS channelId,i.creator_id AS creatorId,i.uses,i.max_uses AS maxUses,i.expires_at AS expiresAt,i.created_at AS createdAt FROM community_invites i WHERE i.community_id=? AND (i.expires_at='' OR i.expires_at>?) AND (i.max_uses=0 OR i.uses<i.max_uses) ${all?'':'AND i.creator_id='+Number(req.bot.user_id)} ORDER BY i.id DESC`).all(id,new Date().toISOString())};
 app.get('/api/v1/communities/:communityId/invites',route((req,res)=>{const id=communityId(req);res.json({invites:inviteRows(req,id).map(({id:_,...invite})=>invite)})}));
 app.delete('/api/v1/communities/:communityId/invites/:code',route((req,res)=>{
  const id=communityId(req),invite=inviteRows(req,id).find(item=>item.code===String(req.params.code));if(!invite)throw gone('Invite not found.');
  db.prepare('DELETE FROM community_invites WHERE id=?').run(invite.id);auditCommunity(id,req.bot.user_id,'INVITE_REVOKE',String(invite.id),'Bot API');changed(id);res.status(204).end();
 }));

 // ---- Member search (Server Members intent, like the member list)
 app.get('/api/v1/communities/:communityId/members/search',route((req,res)=>{
  const id=communityId(req);if(!req.bot.members_intent)throw new HttpError(403,'Enable the Server Members intent to search members.',{code:'MISSING_INTENT'});
  if(!api.privilegedAllowed(req.bot))throw new HttpError(403,'This bot is in 100 or more communities and needs verification to use this intent.',{code:'VERIFICATION_REQUIRED'});
  const query=words(req.query.query,'query',100),like='%'+query.replace(/[\\%_]/g,'\\$&')+'%';
  const rows=db.prepare("SELECT u.id FROM community_members m JOIN users u ON u.id=m.user_id LEFT JOIN community_user_preferences p ON p.community_id=m.community_id AND p.user_id=m.user_id WHERE m.community_id=? AND u.deleted_at IS NULL AND (u.username LIKE ? ESCAPE '\\' OR u.display_name LIKE ? ESCAPE '\\' OR p.nickname LIKE ? ESCAPE '\\') ORDER BY u.id LIMIT ?").all(id,like,like,like,limitOf(req,100,25));
  res.json({members:rows.map(row=>api.memberJson(id,row.id))});
 }));

 // ---- Emojis and stickers
 const expression=row=>({id:row.id,name:row.name,imageUrl:abs(row.image_url),creatorId:row.creator_id,createdAt:row.created_at,...(row.kind==='emoji'?{mention:`:${row.community_id}_${row.name}:`}:{})});
 const expressions=(id,kind)=>db.prepare('SELECT * FROM community_expressions WHERE community_id=? AND kind=? ORDER BY name,id').all(id,kind).map(expression);
 const emoji=(req,id)=>{const row=db.prepare("SELECT * FROM community_expressions WHERE id=? AND community_id=? AND kind='emoji'").get(Number(req.params.emojiId),id);if(!row)throw gone('Emoji not found.');return row};
 const emojiName=value=>{if(typeof value!=='string'||!/^[a-z0-9_]{2,32}$/.test(value))throw bad('name must be 2–32 lowercase letters, numbers or underscores.');return value};
 app.get('/api/v1/communities/:communityId/emojis',route((req,res)=>res.json({emojis:expressions(communityId(req),'emoji')})));
 app.get('/api/v1/communities/:communityId/stickers',route((req,res)=>res.json({stickers:expressions(communityId(req),'sticker')})));
 app.post('/api/v1/communities/:communityId/emojis',route(async(req,res)=>{
  const id=communityId(req,'manageExpressions'),name=emojiName(req.body.name),match=typeof req.body.image==='string'&&req.body.image.match(/^data:image\/(png|jpeg|webp|gif);base64,([A-Za-z0-9+/=]+)$/);
  if(!match)throw bad('image must be a data URI with a PNG, JPEG, WebP or GIF image.');
  const data=Buffer.from(match[2],'base64');if(!data.length||data.length>MAX_EMOJI_BYTES)throw bad('Emoji images can be up to 1 MB.');
  const filename=`expression-${req.bot.user_id}-${Date.now()}-${crypto.randomBytes(5).toString('hex')}.${match[1]==='jpeg'?'jpg':match[1]}`,file={path:path.join(uploadDir,filename),filename,destination:uploadDir,mimetype:'image/'+match[1],size:data.length};
  await fs.promises.writeFile(file.path,data);
  let made;try{made=await asBot(member.saveExpression,req,{params:{id},body:{kind:'emoji',name},file})}catch(error){await fs.promises.rm(file.path,{force:true});throw error}
  changed(id);res.status(201).json(expression(db.prepare('SELECT * FROM community_expressions WHERE id=?').get(made.id)));
 }));
 app.patch('/api/v1/communities/:communityId/emojis/:emojiId',route(async(req,res)=>{const id=communityId(req,'manageExpressions'),row=emoji(req,id);await asBot(member.renameExpression,req,{params:{id,expressionId:row.id},body:{name:emojiName(req.body.name)}});res.json(expression(emoji(req,id)))}));
 app.delete('/api/v1/communities/:communityId/emojis/:emojiId',route(async(req,res)=>{const id=communityId(req,'manageExpressions'),row=emoji(req,id);await asBot(member.deleteExpression,req,{params:{id,expressionId:row.id}});changed(id);res.status(204).end()}));

 // ---- Events
 const eventJson=event=>({id:event.id,communityId:event.communityId,name:event.name,description:event.description,locationType:event.locationType,channelId:event.channelId,location:event.location,scheduledStart:event.scheduledStart,scheduledEnd:event.scheduledEnd,frequency:event.frequency,status:event.status,creatorId:event.creatorId,interestedCount:event.interestedCount,createdAt:event.createdAt,updatedAt:event.updatedAt});
 const events=async(req,id)=>(await asBot(member.listEvents,req,{params:{id}})).events.map(event=>eventJson({...event,communityId:id}));
 const eventOf=async(req,id,eventId=Number(req.params.eventId))=>{const event=(await events(req,id)).find(item=>item.id===eventId);if(!event)throw gone('Event not found.');return event};
 // With `current` (an edit), fields left out keep their value.
 const eventBody=(body,current=null)=>{
  const merged={...(current||{description:'',scheduledEnd:null,frequency:'none'}),...Object.fromEntries(['name','description','locationType','channelId','location','scheduledStart','scheduledEnd','frequency'].filter(key=>body[key]!==undefined).map(key=>[key,body[key]]))};
  const out={name:words(merged.name,'name',100),description:words(merged.description,'description',1000,{min:0}),locationType:merged.locationType??(merged.channelId?'voice':'external'),frequency:merged.frequency};
  if(!['voice','external'].includes(out.locationType))throw bad('locationType must be voice or external.');
  if(!FREQUENCIES.includes(out.frequency))throw bad('frequency must be none, daily, weekly or monthly.');
  if(out.locationType==='voice'){if(!Number.isSafeInteger(merged.channelId))throw bad('A voice event needs the channelId of a voice channel.');out.channelId=merged.channelId}else out.location=words(merged.location,'location',200);
  for(const key of ['scheduledStart','scheduledEnd']){const value=merged[key];if(value===null&&key==='scheduledEnd')continue;if(typeof value!=='string'||Number.isNaN(Date.parse(value)))throw bad(`${key} must be an ISO 8601 date and time.`);out[key]=value}
  return out;
 };
 app.get('/api/v1/communities/:communityId/events',route(async(req,res)=>res.json({events:await events(req,communityId(req))})));
 app.get('/api/v1/communities/:communityId/events/:eventId',route(async(req,res)=>res.json(await eventOf(req,communityId(req)))));
 app.post('/api/v1/communities/:communityId/events',route(async(req,res)=>{const id=communityId(req),made=await asBot(member.createEvent,req,{params:{id},body:eventBody(req.body)});res.status(201).json(await eventOf(req,id,made.id))}));
 app.patch('/api/v1/communities/:communityId/events/:eventId',route(async(req,res)=>{
  const id=communityId(req),event=await eventOf(req,id),{status,...rest}=req.body;
  if(status!==undefined&&!['scheduled','active','completed','cancelled'].includes(status))throw bad('status must be scheduled, active, completed or cancelled.');
  if(!Object.keys(rest).length&&status===undefined)throw bad('Send at least one field to change.');
  await asBot(member.updateEvent,req,{params:{id:event.id},body:{...(Object.keys(rest).length?eventBody(rest,event):{}),...(status!==undefined?{status}:{})}});
  // Finished events are removed, so the answer describes the event as it was left.
  const row=db.prepare('SELECT id,community_id AS communityId,name,description,location_type AS locationType,channel_id AS channelId,location,scheduled_start AS scheduledStart,scheduled_end AS scheduledEnd,frequency,status,creator_id AS creatorId,created_at AS createdAt,updated_at AS updatedAt FROM community_events WHERE id=?').get(event.id);
  res.json(eventJson({...row,interestedCount:event.interestedCount}));
 }));
 app.delete('/api/v1/communities/:communityId/events/:eventId',route(async(req,res)=>{const event=await eventOf(req,communityId(req));await asBot(member.deleteEvent,req,{params:{id:event.id}});res.status(204).end()}));

 // ---- Polls. Who voted is included unless the poll is anonymous (the first 1,000 votes).
 const pollJson=(messageId,channelId)=>{
  const poll=pollFor(messageId,0),votes=poll.anonymous?[]:db.prepare('SELECT answer,user_id AS userId FROM community_poll_votes WHERE message_id=? ORDER BY voted_at,user_id LIMIT 1000').all(messageId);
  return {messageId,channelId,question:poll.question,answers:poll.answers.map((answer,id)=>({id,text:answer.text,emoji:answer.emoji||'',votes:answer.votes,voterIds:poll.anonymous?null:votes.filter(vote=>vote.answer===id).map(vote=>vote.userId)})),allowMultiple:poll.allowMultiple,anonymous:poll.anonymous,totalVoters:poll.totalVoters,expiresAt:poll.expiresAt,ended:poll.ended};
 };
 const pollOf=req=>{
  const channel=channelOf(req,'readHistory','text'),row=db.prepare('SELECT m.id,m.user_id AS userId FROM community_polls p JOIN community_messages m ON m.id=p.message_id WHERE m.id=? AND m.channel_id=?').get(Number(req.params.messageId),channel.id);if(!row)throw gone('Poll not found.');
  if(row.userId!==req.bot.user_id&&!api.readsContent(req.bot))throw new HttpError(403,"Enable the Message Content intent to read other people's polls.",{code:'MISSING_INTENT'});
  return {id:row.id,channel};
 };
 app.post('/api/v1/channels/:channelId/polls',route(async(req,res)=>{
  const channel=channelOf(req,'sendMessages','text'),{answers,durationHours=24}=req.body;
  if(!Array.isArray(answers)||answers.length<POLL_LIMITS.minAnswers||answers.length>POLL_LIMITS.maxAnswers)throw bad(`answers must contain ${POLL_LIMITS.minAnswers}–${POLL_LIMITS.maxAnswers} answers.`);
  const clean=answers.map((answer,at)=>{const item=typeof answer==='string'?{text:answer}:answer||{};if(item.emoji!==undefined&&(typeof item.emoji!=='string'||item.emoji.length>16))throw bad(`answers[${at}].emoji must be one emoji.`);return {text:words(item.text,`answers[${at}].text`,POLL_LIMITS.answer),emoji:item.emoji||''}});
  if(!POLL_DURATIONS.includes(durationHours))throw bad(`durationHours must be one of ${POLL_DURATIONS.join(', ')}.`);
  const made=await asBot(member.createPoll,req,{params:{id:channel.id},body:{question:words(req.body.question,'question',POLL_LIMITS.question),answers:clean,durationHours,allowMultiple:flag(req.body.allowMultiple,'allowMultiple')===true,anonymous:flag(req.body.anonymous,'anonymous')===true}});
  res.status(201).json(pollJson(made.id,channel.id));
 }));
 app.get('/api/v1/channels/:channelId/polls/:messageId',route((req,res)=>{const poll=pollOf(req);res.json(pollJson(poll.id,poll.channel.id))}));
 app.post('/api/v1/channels/:channelId/polls/:messageId/end',route(async(req,res)=>{const poll=pollOf(req);await asBot(member.endPoll,req,{params:{messageId:poll.id}});res.json(pollJson(poll.id,poll.channel.id))}));

 // ---- Forum posts. Without the Message Content intent, other people's text and pictures are left out, as in messages.
 const readable=(req,row)=>row.user_id===req.bot.user_id||api.readsContent(req.bot),pictures=(show,url)=>show&&url?[{url:abs(url)}]:[];
 const postJson=(req,row,channel)=>{const show=readable(req,row);return {id:row.id,channelId:row.channel_id,communityId:channel.community_id,title:row.title,content:show?row.content:'',attachments:pictures(show,row.image_url),tags:JSON.parse(row.tags_json||'[]'),pinned:Boolean(row.pinned),locked:Boolean(row.locked),replyCount:db.prepare('SELECT COUNT(*) AS n FROM community_forum_replies WHERE post_id=?').get(row.id).n,createdAt:row.created_at,lastActivityAt:row.last_activity_at,author:api.authorFor(row.user_id,channel.community_id)}};
 const replyJson=(req,row,channel)=>{const show=readable(req,row);return {id:row.id,postId:row.post_id,content:show?row.content:'',attachments:pictures(show,row.image_url),replyToId:row.reply_to_id||null,pinned:Boolean(row.pinned),createdAt:row.created_at,author:api.authorFor(row.user_id,channel.community_id)}};
 const postOf=(req,channel)=>{const row=db.prepare('SELECT * FROM community_forum_posts WHERE id=? AND channel_id=?').get(Number(req.params.postId),channel.id);if(!row)throw gone('Post not found.');return row};
 const replyOf=(req,post)=>{const row=db.prepare('SELECT * FROM community_forum_replies WHERE id=? AND post_id=?').get(Number(req.params.replyId),post.id);if(!row)throw gone('Reply not found.');return row};
 const tagsOf=(value,channel)=>{const known=JSON.parse(db.prepare('SELECT tags_json AS tags FROM community_forum_settings WHERE channel_id=?').get(channel.id)?.tags||'[]');if(!Array.isArray(value)||value.length>5||value.some(tag=>!known.includes(tag)))throw bad("tags must be up to 5 of this forum's tags.");return value};
 app.get('/api/v1/channels/:channelId/posts',route((req,res)=>{const channel=channelOf(req,'readHistory','forum');res.json({posts:db.prepare('SELECT * FROM community_forum_posts WHERE channel_id=? AND id<? ORDER BY id DESC LIMIT ?').all(channel.id,beforeOf(req),limitOf(req,50,25)).map(row=>postJson(req,row,channel))})}));
 app.get('/api/v1/channels/:channelId/posts/:postId',route((req,res)=>{const channel=channelOf(req,'readHistory','forum'),post=postOf(req,channel);res.json({...postJson(req,post,channel),replies:db.prepare('SELECT * FROM community_forum_replies WHERE post_id=? AND id<? ORDER BY id DESC LIMIT ?').all(post.id,beforeOf(req),limitOf(req,100,50)).map(row=>replyJson(req,row,channel))})}));
 app.post('/api/v1/channels/:channelId/posts',route(async(req,res)=>{
  const channel=channelOf(req,'createForumPosts','forum'),made=await asBot(member.createForumPost,req,{params:{id:channel.id},body:{title:words(req.body.title,'title',100),content:words(req.body.content,'content',4000),tags:tagsOf(req.body.tags??[],channel)}});
  res.status(201).json(postJson(req,db.prepare('SELECT * FROM community_forum_posts WHERE id=?').get(made.post.id),channel));
 }));
 app.patch('/api/v1/channels/:channelId/posts/:postId',route(async(req,res)=>{
  const channel=channelOf(req,'readHistory','forum'),post=postOf(req,channel),body={};
  if(req.body.title!==undefined)body.title=words(req.body.title,'title',100);if(req.body.content!==undefined)body.content=words(req.body.content,'content',4000);if(req.body.tags!==undefined)body.tags=tagsOf(req.body.tags,channel);
  for(const key of ['pinned','locked'])if(flag(req.body[key],key)!==undefined)body[key]=req.body[key];
  if(!Object.keys(body).length)throw bad('Send at least one of title, content, tags, pinned or locked.');
  // People's words can be moderated but not rewritten, as with messages.
  if(post.user_id!==req.bot.user_id&&(body.title!==undefined||body.content!==undefined))throw missing('A bot can only change the title and content of its own posts.');
  await asBot(member.editForumPost,req,{params:{id:post.id},body});res.json(postJson(req,postOf(req,channel),channel));
 }));
 app.delete('/api/v1/channels/:channelId/posts/:postId',route(async(req,res)=>{const post=postOf(req,channelOf(req,'viewChannel','forum'));await asBot(member.deleteForumPost,req,{params:{id:post.id}});res.status(204).end()}));
 app.post('/api/v1/channels/:channelId/posts/:postId/replies',route(async(req,res)=>{
  const channel=channelOf(req,'sendForumMessages','forum'),post=postOf(req,channel),replyToId=req.body.replyToId??null;if(replyToId!==null&&!Number.isSafeInteger(replyToId))throw bad('replyToId must be the ID of a reply in this post.');
  await asBot(member.createForumReply,req,{params:{id:post.id},body:{content:words(req.body.content,'content',4000),replyToId}});
  res.status(201).json(replyJson(req,db.prepare('SELECT * FROM community_forum_replies WHERE post_id=? AND user_id=? ORDER BY id DESC LIMIT 1').get(post.id,req.bot.user_id),channel));
 }));
 app.delete('/api/v1/channels/:channelId/posts/:postId/replies/:replyId',route(async(req,res)=>{const reply=replyOf(req,postOf(req,channelOf(req,'viewChannel','forum')));await asBot(member.deleteForumReply,req,{params:{id:reply.id}});res.status(204).end()}));

 // ---- Voice: who is in which channel, and moving or disconnecting someone
 const seen=(req,peer)=>grant(req.bot,peer.communityId,'viewChannel',peer.channelId);
 app.get('/api/v1/communities/:communityId/voice-states',route((req,res)=>{const id=communityId(req);res.json({voiceStates:voicePeers().filter(peer=>peer.communityId===id&&seen(req,peer)).map(peer=>({userId:peer.userId,channelId:peer.channelId,muted:Boolean(peer.muted),deafened:Boolean(peer.deafened),cameraOn:Boolean(peer.participant?.cameraOn),sharingScreen:Boolean(peer.participant?.sharingScreen)}))})}));
 app.patch('/api/v1/communities/:communityId/voice-states/:userId',route(async(req,res)=>{
  const id=communityId(req),userId=Number(req.params.userId),{channelId}=req.body;if(channelId!==null&&!Number.isSafeInteger(channelId))throw bad('channelId must be a voice channel ID, or null to disconnect.');
  const peers=voicePeers().filter(peer=>peer.communityId===id&&peer.userId===userId&&seen(req,peer));if(!peers.length)throw gone('That member is not in a voice channel.');
  if(channelId===null){
   if(peers.some(peer=>!can(id,req.bot.user_id,'moveMembers',peer.channelId))||!mayManageMember(db.prepare('SELECT * FROM communities WHERE id=?').get(id),req.bot.user_id,userId))throw missing();
   disconnectVoice(id,userId);auditCommunity(id,req.bot.user_id,'MEMBER_VOICE_DISCONNECT',String(userId),'Bot API');
  }else for(const peer of peers)await asBot(member.moveVoice,req,{body:{peerId:peer.peerId,channelId}});
  res.status(204).end();
 }));
}
