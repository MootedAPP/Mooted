// Custom emoji and stickers.
import {STICKER_LIMIT,stickerFileName} from '../stickers.js';
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';
import {refreshAvatarAccent} from '../avatar-accent.js';

export async function registerExpressions({
 communityUploadDir,db,app,normalize,requireUser,communityMembership,can,memberActions,denyPermission,storedMediaPath,removeUnreferencedMedia,
 expressionUpload,compressCommunityImage,notifyCommunity,auditCommunity
}){
 app.get('/api/communities/:id/expressions',requireUser,(req,res)=>{
   if(!db.prepare('SELECT 1 FROM community_members WHERE community_id=? AND user_id=?').get(Number(req.params.id),req.user.id))return res.status(403).json({error:'Not a member.'})
   res.json({expressions:db.prepare('SELECT id,kind,name,image_url AS imageUrl,created_at AS createdAt FROM community_expressions WHERE community_id=? ORDER BY id DESC').all(Number(req.params.id))})
 })

 function hydrateMessageEmojis(req,res,next){
  const json=res.json.bind(res);res.json=payload=>{if(Array.isArray(payload?.messages)){const resolved=new Map();const lookup=db.prepare("SELECT e.id,e.name,e.image_url AS imageUrl,e.community_id AS communityId,c.name AS communityName,c.icon_url AS communityIcon,c.verified AS communityVerified,c.settings_json AS communitySettingsJson FROM community_expressions e JOIN communities c ON c.id=e.community_id WHERE e.community_id=? AND e.name=? AND e.kind='emoji'");payload={...payload,messages:payload.messages.map(message=>{const tokens=[String(message.content||''),String(message.replyContent||''),...(message.reactions||[]).map(item=>item.emoji)].join(' ');const emojis=[];for(const match of tokens.matchAll(/:(\d+)_([a-z0-9_]+):/gi)){const key=match[0];if(!resolved.has(key))resolved.set(key,lookup.get(Number(match[1]),match[2])||null);const emoji=resolved.get(key);if(emoji&&!emojis.some(item=>item.id===emoji.id)){const member=Boolean(communityMembership(emoji.communityId,req.user.id));let discoverable=false;try{discoverable=Boolean(JSON.parse(emoji.communitySettingsJson||'{}').discoverable)}catch{}/* Private communities: hide their name and icon from non-members. */emojis.push(member||discoverable?{...emoji,communitySettingsJson:undefined,communityVerified:Boolean(emoji.communityVerified),communityDiscoverable:discoverable,communityMember:member,canUse:member}:{id:emoji.id,name:emoji.name,imageUrl:emoji.imageUrl,communityId:emoji.communityId,communityName:'',communityIcon:'',communityVerified:false,communityDiscoverable:false,communityMember:false,communityPrivate:true,canUse:false})}}return {...message,customEmojis:emojis}})}}return json(payload)};next();
 }
 function validateSentEmojis(req,res,next){
  // Lower-cased because routing ignores case: /API/channels/… must not skip the external-emoji check.
  const path=String(req.path||'').toLowerCase();const target=path.startsWith('/api/channels/')?db.prepare('SELECT id,community_id AS communityId FROM community_channels WHERE id=?').get(Number(req.params.id)):path.startsWith('/api/community-messages/')?db.prepare('SELECT ch.id,ch.community_id AS communityId FROM community_messages m JOIN community_channels ch ON ch.id=m.channel_id WHERE m.id=?').get(Number(req.params.id)):null;
  const text=[req.body?.content,req.body?.caption,req.body?.emoji].filter(Boolean).join(' ');for(const match of text.matchAll(/:(\d+)_([a-z0-9_]+):/gi)){const communityId=Number(match[1]);if(target&&communityId!==target.communityId&&!can(target.communityId,req.user.id,'useExternalEmoji',target.id))return res.status(403).json({error:'External emojis are not allowed in this channel.'});if(!communityMembership(communityId,req.user.id)||!db.prepare("SELECT 1 FROM community_expressions WHERE community_id=? AND name=? AND kind='emoji'").get(communityId,match[2]))return res.status(403).json({error:'You do not have access to send that custom emoji.'})}next();
 }
 app.post(['/api/dms/:id/messages','/api/dms/:id/messages/gif','/api/channels/:id/messages','/api/channels/:id/messages/gif','/api/dm-messages/:id/reactions','/api/community-messages/:id/reactions'],requireUser,validateSentEmojis);
 app.patch(['/api/dm-messages/:id','/api/community-messages/:id'],requireUser,validateSentEmojis);
 // As in servers, anyone in the chat can join in with (or take back) a reaction that is already on the message, even with an
 // emoji from a server they are not in. The route below checks they belong to the conversation.
 app.put('/api/dm-messages/:id/reactions',requireUser,(req,res,next)=>db.prepare('SELECT 1 FROM direct_message_reactions WHERE message_id=? AND emoji=?').get(Number(req.params.id),String(req.body?.emoji||'').trim())?next():validateSentEmojis(req,res,next));

 app.get('/api/communities/:id/emoji-picker',requireUser,(req,res)=>{
   const communityId=Number(req.params.id)
   if(!communityMembership(communityId,req.user.id))return res.status(403).json({error:'Not a member.'})
   const allowExternal=can(communityId,req.user.id,'useExternalEmoji')
   const rows=db.prepare(`SELECT e.id,e.name,e.image_url AS imageUrl,e.community_id AS communityId,c.name AS communityName,c.icon_url AS communityIcon,c.verified AS communityVerified,c.settings_json AS communitySettingsJson FROM community_expressions e JOIN communities c ON c.id=e.community_id JOIN community_members m ON m.community_id=e.community_id AND m.user_id=? WHERE e.kind='emoji' AND (e.community_id=? OR ?=1) ORDER BY CASE WHEN e.community_id=? THEN 0 ELSE 1 END,c.name COLLATE NOCASE,e.name COLLATE NOCASE`).all(req.user.id,communityId,Number(allowExternal),communityId).map(emoji=>({...emoji,communityVerified:Boolean(emoji.communityVerified),communityDiscoverable:Boolean(JSON.parse(emoji.communitySettingsJson||'{}').discoverable),communitySettingsJson:undefined}))
   const groups=[];for(const emoji of rows){let group=groups.find(item=>item.communityId===emoji.communityId);if(!group){group={communityId:emoji.communityId,communityName:emoji.communityName,communityIcon:emoji.communityIcon,communityVerified:emoji.communityVerified,communityDiscoverable:emoji.communityDiscoverable,emojis:[]};groups.push(group)}group.emojis.push(emoji)}
   res.json({groups,allowExternal})
 })

 app.get('/api/status-emoji/:communityId/:name',requireUser,(req,res)=>{
   const communityId=Number(req.params.communityId),name=String(req.params.name)
   if(!Number.isSafeInteger(communityId)||communityId<=0||!/^\w{1,100}$/.test(name))return res.status(400).json({error:'Invalid emoji.'})
   const token=`:${communityId}_${name}:`
   const emoji=db.prepare("SELECT e.image_url AS imageUrl,e.name FROM community_expressions e WHERE e.community_id=? AND e.name=? AND e.kind='emoji' AND EXISTS(SELECT 1 FROM users WHERE instr(custom_status,?)>0)").get(communityId,name,token)
   if(!emoji)return res.status(404).json({error:'Status emoji unavailable.'})
   res.json(emoji)
 })

 // Resolve custom emoji shortcodes (":<communityId>_<name>:") for places like profile bios, where the viewer
 // may not share the emoji's server. Only the emoji's name and image are returned.
 app.get('/api/custom-emojis/lookup',requireUser,(req,res)=>{
   const keys=[...new Set(String(req.query.keys||'').split(',').map(key=>key.trim().toLowerCase()).filter(Boolean))].slice(0,50)
   const find=db.prepare("SELECT e.id,e.name,e.image_url AS imageUrl,e.community_id AS communityId,c.name AS communityName,c.icon_url AS communityIcon,c.verified AS communityVerified,c.settings_json AS communitySettingsJson FROM community_expressions e JOIN communities c ON c.id=e.community_id WHERE e.kind='emoji' AND e.community_id=? AND LOWER(e.name)=?")
   const emojis=[]
   const memberOf=db.prepare('SELECT 1 FROM community_members WHERE community_id=? AND user_id=?')
   // A private community (not discoverable, viewer not a member) only reveals the emoji itself, never its name or icon.
   for(const key of keys){const match=key.match(/^:(\d+)_([a-z0-9_]+):$/);if(!match)continue;const emoji=find.get(Number(match[1]),match[2]);if(emoji){let settings={};try{settings=JSON.parse(emoji.communitySettingsJson||'{}')}catch{}const member=Boolean(memberOf.get(emoji.communityId,req.user.id)),discoverable=Boolean(settings.discoverable);emojis.push(member||discoverable?{...emoji,communityVerified:Boolean(emoji.communityVerified),communityDiscoverable:discoverable,communityMember:member,communitySettingsJson:undefined}:{id:emoji.id,name:emoji.name,imageUrl:emoji.imageUrl,communityId:emoji.communityId,communityName:'',communityIcon:'',communityVerified:false,communityDiscoverable:false,communityMember:false,communityPrivate:true})}}
   res.set('Cache-Control','private, max-age=300').json({emojis})
 })
 app.get('/api/emoji-picker',requireUser,(req,res)=>{
   const rows=db.prepare(`SELECT e.id,e.name,e.image_url AS imageUrl,e.community_id AS communityId,c.name AS communityName,c.icon_url AS communityIcon,c.verified AS communityVerified,c.settings_json AS communitySettingsJson FROM community_expressions e JOIN communities c ON c.id=e.community_id JOIN community_members m ON m.community_id=e.community_id AND m.user_id=? WHERE e.kind='emoji' ORDER BY c.name COLLATE NOCASE,e.name COLLATE NOCASE`).all(req.user.id).map(emoji=>({...emoji,communityVerified:Boolean(emoji.communityVerified),communityDiscoverable:Boolean(JSON.parse(emoji.communitySettingsJson||'{}').discoverable),communitySettingsJson:undefined}))
   const groups=[];for(const emoji of rows){let group=groups.find(item=>item.communityId===emoji.communityId);if(!group){group={communityId:emoji.communityId,communityName:emoji.communityName,communityIcon:emoji.communityIcon,communityVerified:emoji.communityVerified,communityDiscoverable:emoji.communityDiscoverable,emojis:[]};groups.push(group)}group.emojis.push(emoji)}
   res.json({groups})
 })

 memberActions.saveExpression=async(req,res,error)=>{
   const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id)),kind=req.body?.kind==='sticker'?'sticker':'emoji',limit=kind==='sticker'?STICKER_LIMIT:75,name=normalize(req.body?.name).toLowerCase().replace(/[^a-z0-9_]/g,'_')
   // Same 2-32 character rule as renaming an emoji.
   if(name.length>32){if(req.file)fs.rm(req.file.path,{force:true},()=>{});return res.status(400).json({error:'Use 2–32 letters, numbers or underscores.'})}
   if(!community||!can(community.id,req.user.id,'manageExpressions')){if(req.file)fs.rm(req.file.path,{force:true},()=>{});return denyPermission(res,'manageExpressions')}
   if(error?.code==='LIMIT_FILE_SIZE')return res.status(413).json({error:'Expression images must be 1 MB or smaller.'})
   if(error||!req.file||name.length<2)return res.status(400).json({error:'Choose an image and a valid '+kind+' name.'})
   const emojiLimit=()=>{fs.rm(req.file.path,{force:true},()=>{});return res.status(409).json({code:'EMOJI_LIMIT',error:`This community already has the maximum of ${limit} ${kind==='sticker'?'stickers':'custom emojis'}.`})}
   if(db.prepare("SELECT COUNT(*) AS count FROM community_expressions WHERE community_id=? AND kind=?").get(community.id,kind).count>=limit)return emojiLimit();
   let compressed;try{compressed=await compressCommunityImage(req.file,{emoji:true})}catch{fs.rm(req.file.path,{force:true},()=>{});return res.status(400).json({error:'That image could not be processed.'})}
   // Sticker messages are recognised by their file name (src/stickers.js).
   if(kind==='sticker')try{const filename=stickerFileName(name,crypto.randomBytes(8).toString('hex'),path.extname(compressed.filename).toLowerCase()),target=path.join(communityUploadDir,filename);await fs.promises.rename(compressed.path,target);Object.assign(compressed,{filename,path:target});Object.assign(req.file,{path:target})}catch{fs.rm(compressed.path,{force:true},()=>{});return res.status(500).json({error:'That image could not be saved. Please try again.'})}
   const imageUrl=`/community-uploads/${compressed.filename}`
   try{
     const result=db.prepare(`INSERT INTO community_expressions(community_id,creator_id,kind,name,image_url)
      SELECT ?,?,?,?,? WHERE (SELECT COUNT(*) FROM community_expressions WHERE community_id=? AND kind=?)<?`)
       .run(community.id,req.user.id,kind,name,imageUrl,community.id,kind,limit);
     if(!result.changes)return emojiLimit();
     auditCommunity(community.id,req.user.id,'EXPRESSION_CREATE',name,kind);
     res.status(201).json({id:Number(result.lastInsertRowid),kind,name,imageUrl});
   }catch(error){fs.rm(req.file.path,{force:true},()=>{});res.status(409).json({error:`${kind==='sticker'?'A sticker':'An emoji'} with that name already exists.`})}
 }
 app.post('/api/communities/:id/expressions',requireUser,(req,res)=>expressionUpload.single('image')(req,res,error=>memberActions.saveExpression(req,res,error)))

 app.patch('/api/communities/:id/expressions/:expressionId',requireUser,memberActions.renameExpression=(req,res)=>{
  const communityId=Number(req.params.id);if(!can(communityId,req.user.id,'manageExpressions'))return denyPermission(res,'manageExpressions');
  const expression=db.prepare('SELECT * FROM community_expressions WHERE id=? AND community_id=?').get(Number(req.params.expressionId),communityId);
  if(!expression)return res.status(404).json({error:'That is no longer available.'});
  const name=String(req.body.name||'').trim().toLowerCase();if(!/^[a-z0-9_]{2,32}$/.test(name))return res.status(400).json({error:'Use 2–32 letters, numbers or underscores.'});
  if(db.prepare('SELECT id FROM community_expressions WHERE community_id=? AND kind=? AND name=? AND id<>?').get(communityId,expression.kind,name,expression.id))return res.status(409).json({error:`${expression.kind==='sticker'?'A sticker':'An emoji'} with that name already exists.`});
  db.prepare('UPDATE community_expressions SET name=? WHERE id=?').run(name,expression.id);auditCommunity(communityId,req.user.id,'EXPRESSION_RENAME',name,expression.name);notifyCommunity(communityId,{type:'communities-updated',communityId});res.json({name});
 });

 app.delete('/api/communities/:id/expressions/:expressionId',requireUser,memberActions.deleteExpression=(req,res)=>{
   const community=db.prepare('SELECT * FROM communities WHERE id=?').get(Number(req.params.id));if(!community||!can(community.id,req.user.id,'manageExpressions'))return denyPermission(res,'manageExpressions')
   const expression=db.prepare('SELECT * FROM community_expressions WHERE id=? AND community_id=?').get(Number(req.params.expressionId),community.id);db.prepare('DELETE FROM community_expressions WHERE id=? AND community_id=?').run(Number(req.params.expressionId),community.id);/* Messages that already used a sticker keep its picture. */if(expression?.image_url)removeUnreferencedMedia(expression.image_url);res.status(204).end()
 })

 // Webhooks: each posts as its own bot account (never as a member), only into text-type channels the
 // creator can post in, through automod, with permission-checked mass mentions and a per-webhook rate limit.
 try{db.exec('ALTER TABLE community_webhooks ADD COLUMN user_id INTEGER REFERENCES users(id)')}catch{}
 try{db.exec('ALTER TABLE community_webhooks ADD COLUMN creator_id INTEGER REFERENCES users(id) ON DELETE SET NULL')}catch{}
 try{db.exec("ALTER TABLE community_webhooks ADD COLUMN avatar_url TEXT NOT NULL DEFAULT ''")}catch{}
 // Internal webhook handles never reserve a human username. Public payloads use display_name.
 db.prepare("UPDATE users SET username='_webhook_'||public_id WHERE email LIKE 'webhook-%@webhooks.mooted.invalid'").run();
 for(const hook of db.prepare("SELECT id,avatar_url FROM users WHERE email LIKE 'webhook-%@webhooks.mooted.invalid' AND avatar_url LIKE '/community-uploads/%'").all()){
   try{await refreshAvatarAccent(db,hook.id,storedMediaPath(communityUploadDir,hook.avatar_url))}catch{}
 }
 return {hydrateMessageEmojis,validateSentEmojis};
}
