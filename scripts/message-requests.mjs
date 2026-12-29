import path from 'node:path';
import sharp from 'sharp';
export function registerMessageRequests({app,db,requireUser,notifyDm,notifyUsers,attachmentDir,profileFor=user=>({id:user.id,username:user.username,displayName:user.display_name,avatarUrl:user.avatar_url})}){
 const columns=db.prepare('PRAGMA table_info(direct_conversation_members)').all();
 if(!columns.some(c=>c.name==='request_state'))db.exec("ALTER TABLE direct_conversation_members ADD COLUMN request_state TEXT NOT NULL DEFAULT 'accepted'");
 db.prepare("UPDATE direct_conversation_members SET request_state='pending' WHERE request_state='spam'").run();
 const pending=(id,userId)=>db.prepare("SELECT m.*,c.owner_id FROM direct_conversation_members m JOIN direct_conversations c ON c.id=m.conversation_id WHERE m.conversation_id=? AND m.user_id=? AND m.request_state ='pending' AND NOT EXISTS(SELECT 1 FROM user_blocks b WHERE (b.blocker_id=m.user_id AND b.blocked_id=c.owner_id) OR (b.blocked_id=m.user_id AND b.blocker_id=c.owner_id))").get(id,userId);
 app.get('/api/message-requests',requireUser,(req,res)=>{
  const requestId=Number(req.query?.requestId)||0;
  const requests=db.prepare(`SELECT c.id,c.name,c.owner_id AS senderId,m.request_state AS state,u.username,u.display_name AS displayName,u.avatar_url AS avatarUrl,u.created_at AS joinedAt,c.is_group AS isGroup,
   (SELECT content FROM direct_messages WHERE conversation_id=c.id ORDER BY id DESC LIMIT 1) AS preview,
   COALESCE((SELECT created_at FROM direct_messages WHERE conversation_id=c.id ORDER BY id DESC LIMIT 1), c.updated_at) AS createdAt,
   (SELECT COUNT(*) FROM community_members a JOIN community_members b ON a.community_id=b.community_id WHERE a.user_id=m.user_id AND b.user_id=c.owner_id) AS mutualServers
   FROM direct_conversation_members m JOIN direct_conversations c ON c.id=m.conversation_id JOIN users u ON u.id=c.owner_id
   WHERE m.user_id=@userId AND m.request_state ='pending' AND (c.id=@requestId OR c.is_group=1 OR EXISTS(SELECT 1 FROM direct_messages WHERE conversation_id=c.id))
   AND NOT EXISTS(SELECT 1 FROM user_blocks WHERE (blocker_id=m.user_id AND blocked_id=c.owner_id) OR (blocked_id=m.user_id AND blocker_id=c.owner_id)) ORDER BY (c.id=@requestId) DESC, createdAt DESC LIMIT 100`).all({userId:req.user.id,requestId});
  res.json({requests:requests.map(({isGroup,...item})=>({...item,group:Boolean(isGroup)}))});
 });
 app.get('/api/message-requests/:id',requireUser,(req,res)=>{
  if(!pending(Number(req.params.id),req.user.id))return res.status(404).json({error:'Request not found.'});
  // Original attachment URLs are never exposed before acceptance.
  const messages=db.prepare("SELECT id,user_id AS userId,content,created_at AS createdAt,image_url AS attachment FROM direct_messages WHERE conversation_id=? ORDER BY id DESC LIMIT 30").all(Number(req.params.id)).reverse().map(({attachment,...message})=>({...message,hasAttachment:Boolean(attachment),attachmentPreview:attachment?.startsWith('/community-uploads/')&&/\.(png|jpe?g|webp|gif)$/i.test(attachment)?`/api/message-requests/${req.params.id}/attachments/${message.id}/preview`:null}));
  const profiles=new Map();
  for(const message of messages)if(!profiles.has(message.userId)){const user=db.prepare('SELECT * FROM users WHERE id=?').get(message.userId);if(user)profiles.set(message.userId,profileFor(user))}
  res.json({messages:messages.map(message=>({...message,author:profiles.get(message.userId)}))});
 });
 app.get('/api/message-requests/:id/attachments/:messageId/preview',requireUser,async(req,res)=>{
  res.set('Cache-Control','private, no-store');
  if(!attachmentDir||!pending(Number(req.params.id),req.user.id))return res.status(404).end();
  const message=db.prepare('SELECT image_url,image_expires_at FROM direct_messages WHERE id=? AND conversation_id=?').get(Number(req.params.messageId),Number(req.params.id));
  if(!message?.image_url?.startsWith('/community-uploads/')||! /\.(png|jpe?g|webp|gif)$/i.test(message.image_url))return res.status(404).end();
  if(message.image_expires_at&&Date.parse(message.image_expires_at)<Date.now())return res.status(404).end();
  try{
   // Produce a heavily reduced, blurred derivative on the server; CSS blur alone
   // would let a recipient recover the original from their browser's network log.
   const tiny=await sharp(path.join(attachmentDir,path.basename(message.image_url)),{limitInputPixels:20000000}).rotate().resize(24,18,{fit:'fill'}).blur(3).toBuffer();
   const blurred=await sharp(tiny).resize(360,270).blur(14).webp({quality:40}).toBuffer();
   res.type('image/webp').send(blurred);
  }catch{res.status(404).end()}
 });
 app.post('/api/message-requests/:id',requireUser,(req,res)=>{
  const id=Number(req.params.id),row=pending(id,req.user.id),action=req.body.action;
  if(!row)return res.status(404).json({error:'Request not found.'});
  if(!['accept','ignore','block'].includes(action))return res.status(400).json({error:'Choose a valid request action.'});
  db.transaction(()=>{
   db.prepare('UPDATE direct_conversation_members SET request_state=?,hidden=? WHERE conversation_id=? AND user_id=?').run(action==='accept'?'accepted':'ignored',Number(action==='ignore'||action==='block'),id,req.user.id);
   if(action==='block')db.prepare('INSERT OR IGNORE INTO user_blocks(blocker_id,blocked_id) VALUES(?,?)').run(req.user.id,row.owner_id);
  })();
  notifyDm(id);notifyUsers([req.user.id],{type:'inbox-updated'});res.json({id,accepted:action==='accept'});
 });
 // Limit unsolicited follow-ups before the recipient accepts.
 const canSend=(id,userId)=>{
  const others=db.prepare('SELECT user_id,request_state FROM direct_conversation_members WHERE conversation_id=? AND user_id<>?').all(id,userId);
  const group=db.prepare('SELECT is_group FROM direct_conversations WHERE id=?').get(id)?.is_group;
  if(!group&&others.some(m=>m.request_state==='ignored'))return false;
  // The allowance counts per sender and recipient across every conversation the recipient has not accepted,
  // so starting new groups (or one the recipient ignored) does not reset it.
  const sentToUnaccepted=db.prepare("SELECT COUNT(*) AS n FROM direct_messages dm JOIN direct_conversation_members m ON m.conversation_id=dm.conversation_id AND m.user_id=? AND m.request_state IN ('pending','ignored') WHERE dm.user_id=?");
  return !others.some(m=>m.request_state!=='accepted'&&sentToUnaccepted.get(m.user_id,userId).n>=3);
 };
 app.use('/api/dms/:id/messages',requireUser,(req,res,next)=>{
  if(req.method==='POST'&&!canSend(Number(req.params.id),req.user.id))return res.status(403).json({error:'Wait for this message request to be accepted before sending more messages.'});next();
 });
 return {canSend};
}
