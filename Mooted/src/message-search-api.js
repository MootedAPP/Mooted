// Message search across the places someone can read: one server, one conversation, all their servers, their direct messages, or both.
import {findMessageMatches,parseMessageSearch} from './message-search.js';

export const SEARCH_SCOPES=['community','conversation','communities','dms','open-dms','everything','open-everything'];
export const SEARCH_PAGE_SIZE=25;
const SCAN_LIMIT=25000; // newest messages looked at per search, so one request cannot hold up the server

export function registerMessageSearch({app,db,requireUser,can,communityMembership,readEmbeds}){
 const recent=new Map();
 setInterval(()=>{const now=Date.now();for(const [id,times] of recent)if(now-times.at(-1)>10_000)recent.delete(id)},60_000).unref();
 const tooFast=userId=>{const now=Date.now(),times=(recent.get(userId)||[]).filter(time=>now-time<10_000);times.push(now);recent.set(userId,times);return times.length>30};

 // Plain English words can be ruled out by the database before the full match runs. Anything else is left to the matcher.
 const wordFilter=(parsed,columns)=>{
  const words=[parsed.text,...parsed.phrases].flatMap(text=>text.split(/\s+/)).filter(word=>/^[\x21-\x7e]+$/.test(word)).slice(0,20);
  return {sql:words.map(()=>` AND instr(lower(${columns}),?)>0`).join(''),values:words};
 };

 const communityMessages=(user,communityIds,parsed)=>{
  const channels=new Map();
  for(const community of communityIds.map(id=>db.prepare('SELECT id,name FROM communities WHERE id=?').get(id)).filter(Boolean))
   for(const channel of db.prepare("SELECT id,name,mature FROM community_channels WHERE community_id=? AND kind='text'").all(community.id))
    if(can(community.id,user.id,'viewChannel',channel.id)&&can(community.id,user.id,'readHistory',channel.id))channels.set(channel.id,{...channel,community});
  if(!channels.size)return [];
  const words=wordFilter(parsed,"cm.content||' '||u.display_name||' '||u.username");
  return db.prepare(`SELECT cm.id,cm.channel_id AS channelId,cm.content,cm.image_url AS imageUrl,cm.attachments_json AS attachmentsJson,cm.pinned,cm.reply_to_id AS replyToId,
    cm.forwarded_from_id AS forwardedFromId,cm.forwarded_author AS forwardedDisplayName,cm.embeds_json AS embedsJson,cm.created_at AS createdAt,cm.updated_at AS updatedAt,
    EXISTS(SELECT 1 FROM community_polls poll WHERE poll.message_id=cm.id) AS poll,u.id AS userId,u.is_bot AS bot,u.username,u.display_name AS displayName,
    COALESCE(NULLIF((SELECT avatar_url FROM community_user_preferences WHERE community_id=ch.community_id AND user_id=u.id),''),u.avatar_url) AS avatarUrl
    FROM community_messages cm JOIN community_channels ch ON ch.id=cm.channel_id JOIN users u ON u.id=cm.user_id
    WHERE cm.channel_id IN (SELECT value FROM json_each(?)) AND cm.system_json=''${words.sql} ORDER BY cm.id DESC LIMIT ${SCAN_LIMIT}`)
   .all(JSON.stringify([...channels.keys()]),...words.values).map(({embedsJson,...message})=>{
    const channel=channels.get(message.channelId);
    return {...message,kind:'community',channelName:channel.name,mature:Boolean(channel.mature),communityId:channel.community.id,communityName:channel.community.name,
     embeds:readEmbeds(embedsJson),pinned:Boolean(message.pinned),poll:Boolean(message.poll),bot:Boolean(message.bot)};
   });
 };

 const directMessages=(user,openOnly,parsed,conversationId=null)=>{
  const conversations=new Map(db.prepare(`SELECT c.id,c.name,c.is_group AS isGroup,m.hidden FROM direct_conversation_members m JOIN direct_conversations c ON c.id=m.conversation_id
    WHERE m.user_id=? AND m.request_state='accepted'${openOnly?' AND m.hidden=0':''} AND (? IS NULL OR c.id=?)`).all(user.id,conversationId,conversationId).map(row=>[row.id,row]));
  if(!conversations.size)return [];
  const others=db.prepare('SELECT u.id,u.display_name AS displayName FROM direct_conversation_members m JOIN users u ON u.id=m.user_id WHERE m.conversation_id=? AND m.user_id<>? ORDER BY m.joined_at,u.id');
  for(const conversation of conversations.values()){
   const people=others.all(conversation.id,user.id);
   conversation.title=conversation.name||people.map(person=>person.displayName).join(', ')||'Direct message';
   conversation.peerId=conversation.isGroup?null:people[0]?.id||null;
  }
  const words=wordFilter(parsed,"dm.content||' '||u.display_name||' '||u.username");
  return db.prepare(`SELECT dm.id,dm.conversation_id AS conversationId,dm.content,dm.image_url AS imageUrl,dm.attachments_json AS attachmentsJson,dm.pinned,dm.reply_to_id AS replyToId,
    dm.forwarded_from_id AS forwardedFromId,dm.forwarded_author AS forwardedDisplayName,dm.embeds_json AS embedsJson,dm.created_at AS createdAt,dm.updated_at AS updatedAt,
    u.id AS userId,u.is_bot AS bot,u.username,u.display_name AS displayName,u.avatar_url AS avatarUrl
    FROM direct_messages dm JOIN users u ON u.id=dm.user_id
    WHERE dm.conversation_id IN (SELECT value FROM json_each(?)) AND dm.pin_target_id IS NULL AND dm.encrypted_json=''${words.sql} ORDER BY dm.id DESC LIMIT ${SCAN_LIMIT}`)
   .all(JSON.stringify([...conversations.keys()]),...words.values).map(({embedsJson,...message})=>{
    const conversation=conversations.get(message.conversationId);
    return {...message,kind:'dm',channelName:conversation.title,group:Boolean(conversation.isGroup),hidden:Boolean(conversation.hidden),peerId:conversation.peerId,
     embeds:readEmbeds(embedsJson),pinned:Boolean(message.pinned),bot:Boolean(message.bot)};
   });
 };

 app.get('/api/search/messages',requireUser,(req,res)=>{
  const query=String(req.query.q||'').trim().slice(0,2000),scope=SEARCH_SCOPES.includes(req.query.scope)?req.query.scope:'community',communityId=Number(req.query.communityId)||0,conversationId=Number(req.query.conversationId)||0;
  if(!query)return res.status(400).json({error:'Type something to search for.'});
  if(scope==='community'&&!communityMembership(communityId,req.user.id))return res.status(404).json({error:'Community not found.'});
  if(scope==='conversation'&&!db.prepare("SELECT 1 FROM direct_conversation_members WHERE conversation_id=? AND user_id=? AND request_state='accepted'").get(conversationId,req.user.id))return res.status(404).json({error:'Conversation not found.'});
  if(tooFast(req.user.id))return res.status(429).json({error:'You are searching too fast. Wait a few seconds and try again.'});
  const parsed=parseMessageSearch(query);
  // The browser works out dates in its own time zone and sends plain times instead.
  for(const name of ['before','after','on','during'])delete parsed.values[name];
  const time=value=>value===undefined||value===''||!Number.isFinite(Number(value))?null:Number(value);
  const since=time(req.query.since),until=time(req.query.until);
  const inTime=message=>{if(since===null&&until===null)return true;const stamp=Date.parse(/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d/.test(message.createdAt)?message.createdAt.replace(' ','T')+'Z':message.createdAt);return (since===null||stamp>=since)&&(until===null||stamp<until)};
  const servers=scope==='community'?[communityId]:['communities','everything','open-everything'].includes(scope)?db.prepare('SELECT community_id AS id FROM community_members WHERE user_id=?').all(req.user.id).map(row=>row.id):[];
  const inServers=servers.length?communityMessages(req.user,servers,parsed):[];
  const inDms=scope==='conversation'?directMessages(req.user,false,parsed,conversationId):['dms','open-dms','everything','open-everything'].includes(scope)?directMessages(req.user,scope.startsWith('open-'),parsed):[];
  const members=parsed.lists.mentions?db.prepare(`SELECT DISTINCT u.id,u.public_id AS publicId,u.username,u.display_name AS displayName FROM users u WHERE u.id=?
    OR u.id IN (SELECT user_id FROM community_members WHERE community_id IN (SELECT value FROM json_each(?)))
    OR u.id IN (SELECT user_id FROM direct_conversation_members WHERE conversation_id IN (SELECT conversation_id FROM direct_conversation_members WHERE user_id=? AND request_state='accepted'))`)
   .all(req.user.id,JSON.stringify(servers),req.user.id):[];
  const asked=['newest','oldest','relevance'].includes(req.query.sort)?req.query.sort:'';
  if(asked)parsed.values.sort=asked==='relevance'?'relevance':'timestamp';
  const matches=findMessageMatches([...inServers,...inDms].filter(inTime),parsed,{members,user:req.user,sort:asked==='oldest'?'oldest':asked?'recent':undefined});
  const pages=Math.max(1,Math.ceil(matches.length/SEARCH_PAGE_SIZE)),page=Math.min(pages,Math.max(1,Math.floor(Number(req.query.page)||1)));
  res.set('Cache-Control','private, no-store').json({total:matches.length,page,pages,limited:inServers.length>=SCAN_LIMIT||inDms.length>=SCAN_LIMIT,messages:matches.slice((page-1)*SEARCH_PAGE_SIZE,page*SEARCH_PAGE_SIZE)});
 });
}
