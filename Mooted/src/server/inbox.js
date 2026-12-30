// The inbox and unread counts.
import {registerPersonalNotes} from '../personal-notes.js';
import {registerMessageRequests} from '../../scripts/message-requests.mjs';
import {registerDmFolders} from '../dm-folders-api.js';

export function registerInbox({
 communityUploadDir,db,app,notifyUsers,notifyDm,requireUser,can,allowedMentionSql,channelMentionCount,channelUnreadCount,notifyChannelReads,
 inboxChannels,inboxRows
}){
 app.get('/api/inbox',requireUser,(req,res)=>{const kind=req.query.tab==='mentions'?'mentions':'unreads',offset=Math.min(100000,Math.max(0,Math.floor(Number(req.query.offset)||0))),rows=inboxRows(req,kind,offset);res.json({items:rows.slice(0,50).map(({total,...row})=>({...row,unread:Boolean(row.unread)})),total:rows[0]?.total||0,nextOffset:rows.length>50?offset+50:null})})
 app.post('/api/inbox/read',requireUser,(req,res)=>{const all=req.body.all===true,items=all?null:Array.isArray(req.body.items)?req.body.items.slice(0,100):[];if(!all&&!items.length)return res.status(400).json({error:'Choose messages to mark read.'});const channels=inboxChannels(req.user.id),readChannels=new Set(all?channels:[]);db.transaction(()=>{if(all){for(const id of channels)db.prepare('INSERT INTO community_channel_reads(user_id,channel_id,last_read_message_id) VALUES(?,?,COALESCE((SELECT MAX(id) FROM community_messages WHERE channel_id=?),0)) ON CONFLICT(user_id,channel_id) DO UPDATE SET last_read_message_id=MAX(last_read_message_id,excluded.last_read_message_id)').run(req.user.id,id,id);db.prepare('UPDATE direct_conversation_members SET last_read_message_id=COALESCE((SELECT MAX(id) FROM direct_messages WHERE conversation_id=direct_conversation_members.conversation_id),0) WHERE user_id=? AND hidden=0 AND muted=0').run(req.user.id)}else for(const item of items){if(item.kind==='dm'){const m=db.prepare('SELECT conversation_id FROM direct_messages WHERE id=?').get(Number(item.id));if(m)db.prepare('UPDATE direct_conversation_members SET last_read_message_id=MAX(last_read_message_id,?) WHERE user_id=? AND conversation_id=?').run(Number(item.id),req.user.id,m.conversation_id)}else{const m=db.prepare('SELECT channel_id FROM community_messages WHERE id=?').get(Number(item.id));if(m&&channels.includes(m.channel_id))readChannels.add(m.channel_id),db.prepare('INSERT INTO community_channel_reads(user_id,channel_id,last_read_message_id) VALUES(?,?,?) ON CONFLICT(user_id,channel_id) DO UPDATE SET last_read_message_id=MAX(last_read_message_id,excluded.last_read_message_id)').run(req.user.id,m.channel_id,Number(item.id))}}})();notifyChannelReads(req.user.id,[...readChannels]);notifyUsers([req.user.id],{type:'inbox-updated'});notifyUsers([req.user.id],{type:'communities-updated'});notifyUsers([req.user.id],{type:'dms-updated'});res.status(204).end()})

 app.get('/api/calendar/notifications',requireUser,(req,res)=>{
   const start=new Date(String(req.query.start||'')),end=new Date(String(req.query.end||''));
   if(!Number.isFinite(start.getTime())||!Number.isFinite(end.getTime())||end<=start||end-start>26*3600000)return res.status(400).json({error:'Choose a valid calendar day.'});
   const offset=Math.min(100000,Math.max(0,Math.floor(Number(req.query.offset)||0))),kind=['dm','mentions'].includes(req.query.kind)?req.query.kind:'all';
   const channels=db.prepare('SELECT ch.id,ch.community_id FROM community_channels ch JOIN community_members member ON member.community_id=ch.community_id WHERE member.user_id=? AND ch.kind=\'text\'').all(req.user.id).filter(ch=>can(ch.community_id,req.user.id,'viewChannel',ch.id)&&can(ch.community_id,req.user.id,'readHistory',ch.id)).map(ch=>ch.id);
   const publicId=db.prepare('SELECT public_id FROM users WHERE id=?').get(req.user.id)?.public_id;
   const rows=db.prepare(`SELECT * FROM (
    SELECT 'dm' AS kind,dm.id,dm.content,dm.image_url AS imageUrl,dm.attachments_json AS attachmentsJson,dm.created_at AS createdAt,dm.conversation_id AS dmId,NULL AS communityId,NULL AS channelId,'' AS channelName,'' AS communityName,author.display_name AS authorName,author.avatar_url AS icon,dm.id>member.last_read_message_id AS unread
    FROM direct_messages dm JOIN direct_conversation_members member ON member.conversation_id=dm.conversation_id AND member.user_id=@userId AND member.hidden=0 AND member.request_state='accepted' JOIN users author ON author.id=dm.user_id
    WHERE @kind<>'mentions' AND dm.user_id<>@userId AND datetime(dm.created_at)>=datetime(@start) AND datetime(dm.created_at)<datetime(@end)
    UNION ALL
    SELECT 'mention',message.id,message.content,message.image_url,message.attachments_json,message.created_at,NULL,ch.community_id,ch.id,ch.name,community.name,author.display_name,author.avatar_url,message.id>COALESCE(reading.last_read_message_id,0)
    FROM community_messages message JOIN community_channels ch ON ch.id=message.channel_id JOIN communities community ON community.id=ch.community_id JOIN users author ON author.id=message.user_id LEFT JOIN community_messages replied ON replied.id=message.reply_to_id LEFT JOIN community_channel_reads reading ON reading.channel_id=ch.id AND reading.user_id=@userId
    WHERE @kind<>'dm' AND ch.id IN (SELECT value FROM json_each(@channels)) AND message.user_id<>@userId AND datetime(message.created_at)>=datetime(@start) AND datetime(message.created_at)<datetime(@end)
    AND (CASE WHEN message.allowed_mentions_json<>'' THEN ${allowedMentionSql('message','@userId')} ELSE (message.content LIKE @publicMention OR message.content LIKE @mention OR mentions_everyone(message.content)) END OR (message.reply_ping=1 AND replied.user_id=@userId))
  ) ORDER BY datetime(createdAt) DESC,kind,id DESC LIMIT 51 OFFSET @offset`).all({userId:req.user.id,kind,start:start.toISOString(),end:end.toISOString(),channels:JSON.stringify(channels),publicMention:`%<@${publicId}>%`,mention:`%<@${req.user.id}>%`,offset});
   res.json({notifications:rows.slice(0,50).map(row=>({...row,unread:Boolean(row.unread)})),nextOffset:rows.length>50?offset+50:null});
 });

 const personalNotes=registerPersonalNotes(app,{db,requireUser,notifyDm});
 const messageRequests=registerMessageRequests({app,db,requireUser,notifyDm,notifyUsers,attachmentDir:communityUploadDir})
 const acceptFriendDms=()=>db.prepare("UPDATE direct_conversation_members SET request_state='accepted' WHERE request_state='pending' AND conversation_id IN (SELECT c.id FROM direct_conversations c JOIN direct_conversation_members a ON a.conversation_id=c.id JOIN direct_conversation_members b ON b.conversation_id=c.id AND b.user_id<>a.user_id JOIN friendships f ON f.user_one_id=MIN(a.user_id,b.user_id) AND f.user_two_id=MAX(a.user_id,b.user_id) WHERE c.is_group=0)").run();
 acceptFriendDms();
 db.exec(`CREATE TRIGGER IF NOT EXISTS accept_friend_dms AFTER INSERT ON friendships BEGIN UPDATE direct_conversation_members SET request_state='accepted' WHERE request_state='pending' AND conversation_id IN (SELECT c.id FROM direct_conversations c JOIN direct_conversation_members a ON a.conversation_id=c.id AND a.user_id=NEW.user_one_id JOIN direct_conversation_members b ON b.conversation_id=c.id AND b.user_id=NEW.user_two_id WHERE c.is_group=0); END;`);


 app.get('/api/navigation/unread',requireUser,(req,res)=>{
  const channels=db.prepare("SELECT ch.id,ch.community_id AS communityId FROM community_channels ch JOIN community_members m ON m.community_id=ch.community_id WHERE m.user_id=? AND ch.kind='text' ORDER BY ch.community_id,ch.category_id,ch.position,ch.id").all(req.user.id).filter(channel=>can(channel.communityId,req.user.id,'viewChannel',channel.id)&&can(channel.communityId,req.user.id,'readHistory',channel.id)).map(channel=>({...channel,kind:'channel',unreadCount:channelUnreadCount(channel.id,req.user.id),mentionCount:channelMentionCount(channel.id,req.user.id)}));
  const memberships=db.prepare('SELECT m.conversation_id AS id,m.last_read_message_id AS lastRead,c.is_group AS isGroup FROM direct_conversation_members m JOIN direct_conversations c ON c.id=m.conversation_id WHERE m.user_id=? AND m.hidden=0 ORDER BY c.id').all(req.user.id);
  const count=db.prepare('SELECT COUNT(*) AS count FROM direct_messages WHERE conversation_id=? AND id>? AND user_id<>?'),mentions=db.prepare('SELECT COUNT(*) AS count FROM direct_messages WHERE conversation_id=? AND id>? AND user_id<>? AND (content LIKE ? OR content LIKE ?)');
  const dms=memberships.map(item=>{const unreadCount=count.get(item.id,item.lastRead||0,req.user.id).count;return {kind:'dm',id:item.id,unreadCount,mentionCount:item.isGroup?mentions.get(item.id,item.lastRead||0,req.user.id,'%<@'+req.user.id+'>%','%<@'+req.user.public_id+'>%').count:unreadCount}});res.json({items:[...channels,...dms]});
 });

 // Pinned conversations stay at the top of the list, in the order they were pinned. Each person has their own pins.
 if(!db.prepare('PRAGMA table_info(direct_conversation_members)').all().some(column=>column.name==='pinned_at'))db.exec("ALTER TABLE direct_conversation_members ADD COLUMN pinned_at TEXT NOT NULL DEFAULT ''")
 const dmFolders=registerDmFolders({app,db,requireUser,notifyUsers:(...args)=>notifyUsers(...args)});
 return {messageRequests,personalNotes,dmFolders};
}
