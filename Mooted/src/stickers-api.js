// Stickers: who can use which, and sending them. Uploading, renaming and removing share the emoji routes in server.js.
export function registerStickers(app,{db,requireUser,can,denyPermission,denyRestricted,communityMembership,dmMembership,dmGuard,notifyCommunity,notifyDm}){
 const usable=db.prepare(`SELECT e.id,e.name,e.image_url AS imageUrl,e.community_id AS communityId,c.name AS communityName,c.icon_url AS communityIcon
  FROM community_expressions e JOIN communities c ON c.id=e.community_id JOIN community_members m ON m.community_id=e.community_id AND m.user_id=?
  WHERE e.kind='sticker' ORDER BY c.name COLLATE NOCASE,e.community_id,e.name COLLATE NOCASE`);
 app.get('/api/sticker-picker',requireUser,(req,res)=>{
  const here=Number(req.query.communityId)||0;
  if(here&&!communityMembership(here,req.user.id))return res.status(403).json({error:'Not a member.'});
  const external=!here||can(here,req.user.id,'useExternalEmoji',Number(req.query.channelId)||undefined),groups=new Map();
  for(const {communityId,communityName,communityIcon,...sticker} of usable.all(req.user.id)){
   if(!external&&communityId!==here)continue;
   if(!groups.has(communityId))groups.set(communityId,{communityId,communityName,communityIcon,stickers:[]});
   groups.get(communityId).stickers.push(sticker);
  }
  res.set('Cache-Control','no-store').json({groups:[...groups.values()].sort((a,b)=>Number(b.communityId===here)-Number(a.communityId===here))});
 });
 // The card behind a sticker in a message. A private server only shows itself to its members, as with emojis.
 app.get('/api/stickers/lookup',requireUser,(req,res)=>{
  const row=db.prepare("SELECT e.name,e.community_id AS communityId,c.name AS communityName,c.icon_url AS communityIcon,c.verified,c.settings_json AS settings FROM community_expressions e JOIN communities c ON c.id=e.community_id WHERE e.kind='sticker' AND e.image_url=?").get(String(req.query.url||''));
  if(!row)return res.status(404).json({error:'That sticker is no longer available.'});
  let settings={};try{settings=JSON.parse(row.settings||'{}')||{}}catch{}
  const member=Boolean(communityMembership(row.communityId,req.user.id)),discoverable=Boolean(settings.discoverable);
  res.set('Cache-Control','no-store').json({sticker:member||discoverable?{name:row.name,communityName:row.communityName,communityIcon:row.communityIcon,communityVerified:Boolean(row.verified),communityDiscoverable:discoverable,communityMember:member}:{name:row.name,communityPrivate:true}});
 });
 // The sticker someone picked, or null after answering the request.
 const picked=(req,res,channel)=>{
  const sticker=db.prepare("SELECT id,community_id AS communityId,image_url AS imageUrl FROM community_expressions WHERE id=? AND kind='sticker'").get(Number(req.body?.stickerId)||0);
  if(!sticker||!communityMembership(sticker.communityId,req.user.id)){res.status(404).json({error:'That sticker is no longer available.'});return null}
  if(channel&&sticker.communityId!==channel.community_id&&!can(channel.community_id,req.user.id,'useExternalEmoji',channel.id)){res.status(403).json({error:'Stickers from other servers are not allowed in this channel.'});return null}
  return sticker;
 };
 // The message being answered: null for none, undefined when it is gone.
 const replyIn=(req,table,column,id)=>{const replyTo=Math.max(0,Number(req.body?.replyToId)||0);return replyTo?db.prepare(`SELECT id FROM ${table} WHERE id=? AND ${column}=?`).get(replyTo,id):null};
 const gone=res=>res.status(400).json({error:'The message you are replying to is no longer available.'});

 app.post('/api/channels/:id/messages/sticker',requireUser,(req,res)=>{
  if(denyRestricted(req,res,'messaging'))return;
  const channel=db.prepare('SELECT ch.* FROM community_channels ch JOIN community_members m ON m.community_id=ch.community_id WHERE ch.id=? AND m.user_id=?').get(Number(req.params.id),req.user.id);
  if(!channel||channel.kind!=='text'||!can(channel.community_id,req.user.id,'viewChannel',channel.id)||!can(channel.community_id,req.user.id,'sendMessages',channel.id))return denyPermission(res,'sendMessages');
  const sticker=picked(req,res,channel);if(!sticker)return;
  const reply=replyIn(req,'community_messages','channel_id',channel.id);if(reply===undefined)return gone(res);
  const result=db.prepare("INSERT INTO community_messages(channel_id,user_id,content,image_url,reply_to_id,reply_ping) VALUES(?,?,'',?,?,?)").run(channel.id,req.user.id,sticker.imageUrl,reply?.id||null,Number(Boolean(reply&&req.body.replyPing!==false)));
  notifyCommunity(channel.community_id,{type:'community-messages-updated',communityId:channel.community_id,channelId:channel.id});
  res.status(201).json({id:Number(result.lastInsertRowid),imageUrl:sticker.imageUrl});
 });

 app.post('/api/dms/:id/messages/sticker',requireUser,dmGuard,(req,res)=>{
  if(denyRestricted(req,res,'messaging'))return;
  const id=Number(req.params.id);if(!dmMembership(id,req.user.id))return res.status(404).json({error:'Conversation not found.'});
  const sticker=picked(req,res);if(!sticker)return;
  const reply=replyIn(req,'direct_messages','conversation_id',id);if(reply===undefined)return gone(res);
  const result=db.prepare("INSERT INTO direct_messages(conversation_id,user_id,content,image_url,reply_to_id) VALUES(?,?,'',?,?)").run(id,req.user.id,sticker.imageUrl,reply?.id||null);
  db.prepare('UPDATE direct_conversations SET updated_at=CURRENT_TIMESTAMP WHERE id=?').run(id);
  db.prepare('UPDATE direct_conversation_members SET hidden=0 WHERE conversation_id=?').run(id);
  notifyDm(id);res.status(201).json({id:Number(result.lastInsertRowid),imageUrl:sticker.imageUrl});
 });
}
