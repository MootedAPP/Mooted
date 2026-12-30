// Reports from members: what may be reported, the copy staff review, and telling the reporter how it ended.
//
// The reported message is copied when the report is made, with a few messages around it, so deleting or editing it
// afterwards does not hide what happened. Around a direct message that copy is only made when the reporter agrees.
import {PRIVATE_PLACEHOLDER} from './private-chat-format.js';
import {REPORT_OUTCOMES,reportDetail,reportPriority,reportReason} from './report-reasons.js';

const around={before:5,after:3,length:600};
const kindSql="COALESCE(NULLIF(r.report_kind,''),CASE WHEN r.direct_message_id IS NOT NULL OR r.message_id IS NOT NULL OR r.details LIKE 'Forum %' THEN 'message' WHEN r.reported_user_id IS NOT NULL THEN 'profile' ELSE 'server' END)";
const pictures=/^\/[\w./%-]+\.(?:png|jpe?g|webp|gif|avif)$/i;

// Reports about the same thing share a key, so staff review it once.
export const subjectKey=report=>{
 const written=/^(Forum (?:post|reply)|Theme|Blog post|Event) #(\d+)/.exec(report.details||'');
 if(report.message_id)return 'message:'+report.message_id;
 if(report.direct_message_id)return 'dm:'+report.direct_message_id;
 if(report.event_id)return 'event:'+report.event_id;
 if(written)return written[1].toLowerCase().replace(' ','-')+':'+written[2];
 if(report.report_kind==='message')return 'report:'+report.id; // its message was deleted before keys existed
 return report.reported_user_id?'profile:'+report.reported_user_id:'server:'+(report.community_id||report.id);
};

export function registerReports({app,db,requireUser,themesEnabled,blogPost,dmMembership,communityMembership,forumChannel,can,notifyUsers,staffIds,official,supportOutcome,siteOrigin}){
 // Reports sent through support belong to a support request, which is where their sender hears back.
 const columns=new Set(db.prepare('PRAGMA table_info(reports)').all().map(column=>column.name));
 for(const name of ['category','detail','subject_key','context_json','told_at'])if(!columns.has(name))db.exec(`ALTER TABLE reports ADD COLUMN ${name} TEXT NOT NULL DEFAULT ''`);
 if(!columns.has('priority'))db.exec("ALTER TABLE reports ADD COLUMN priority TEXT NOT NULL DEFAULT 'normal'");
 if(!columns.has('support_ticket_id'))db.exec('ALTER TABLE reports ADD COLUMN support_ticket_id INTEGER REFERENCES support_tickets(id) ON DELETE SET NULL');
 db.exec('CREATE INDEX IF NOT EXISTS reports_reporter ON reports(reporter_id,created_at);CREATE INDEX IF NOT EXISTS reports_subject ON reports(subject_key);CREATE INDEX IF NOT EXISTS reports_target ON reports(reported_user_id)');
 const setKey=db.prepare('UPDATE reports SET subject_key=? WHERE id=?');
 db.transaction(()=>{for(const row of db.prepare("SELECT * FROM reports WHERE subject_key=''").all())setKey.run(subjectKey(row),row.id)})();

 const mediaOf=row=>{let list=[];try{list=JSON.parse(row.attachments_json||'[]')}catch{}list=[...new Set([row.image_url,...(Array.isArray(list)?list:[])])].filter(value=>typeof value==='string'&&value);return {pictures:list.filter(url=>pictures.test(url)).slice(0,4),files:list.filter(url=>!pictures.test(url)).length}};
 const contextOf=(table,place,placeId,id,alone,opened)=>{
  const read=(compare,order,limit)=>limit?db.prepare(`SELECT m.id,m.content,m.image_url,m.attachments_json,m.created_at,m.user_id,u.display_name AS name FROM ${table} m JOIN users u ON u.id=m.user_id WHERE m.${place}=? AND m.id${compare}? ORDER BY m.id ${order} LIMIT ?`).all(placeId,id,limit):[];
  return [...read('<','DESC',alone?0:around.before).reverse(),...read('=','ASC',1),...read('>','ASC',alone?0:around.after)]
   .map(row=>({author:row.name,authorId:row.user_id,text:(opened?.get(row.id)||row.content).slice(0,row.id===id?6000:around.length),at:row.created_at,...mediaOf(row),...(row.id===id?{reported:true}:{})}));
 };

 app.post('/api/reports',requireUser,(req,res)=>{
  const body=req.body,number=key=>Number(body[key])||null,refuse=(status,error)=>res.status(status).json({error});
  const chosen=reportReason(String(body.category||'')),detail=reportDetail(chosen?.id,String(body.detail||''));
  const reason=(chosen?.label||String(body.reason||'Other').trim().slice(0,80))||'Other',priority=reportPriority(chosen?.id,detail?.id);
  const messageId=number('messageId'),directMessageId=number('directMessageId'),eventId=number('eventId'),themeId=number('themeId'),profilePostId=number('profilePostId'),forumPostId=number('forumPostId'),forumReplyId=number('forumReplyId');
  let reportedUserId=number('reportedUserId'),communityId=number('communityId'),details=String(body.details||'').trim().slice(0,1000),snapshot='',context=[];
  const about=line=>{details=`${line}\n${details}`.trim().slice(0,1000)};
  if(themeId){
   const theme=themesEnabled&&db.prepare('SELECT id,name,user_id FROM published_themes WHERE id=?').get(themeId);
   if(!theme)return refuse(404,'This theme is no longer in Explore.');
   reportedUserId=theme.user_id;communityId=null;about(`Theme #${theme.id} in Explore: ${theme.name}`);
  }
  if(profilePostId){
   const post=blogPost(req.user.id,profilePostId);if(!post)return refuse(404,'That post is no longer there.');
   reportedUserId=post.userId;communityId=null;about(`Blog post #${profilePostId}: ${post.content}`);
  }
  if(!reportedUserId&&!messageId&&!directMessageId&&!eventId&&!communityId&&!forumPostId&&!forumReplyId)return refuse(400,'Choose a user, message, event, or community to report.');
  if(directMessageId){
   const message=db.prepare('SELECT id,user_id,conversation_id,content,encrypted_json AS encrypted FROM direct_messages WHERE id=?').get(directMessageId);
   if(!message||!dmMembership(message.conversation_id,req.user.id))return refuse(404,'Message not found.');
   // Private messages can only be read on the two people's devices, so the reporter's app sends what it shows. Nobody can prove it.
   const opened=new Map();for(const item of Array.isArray(body.revealed)?body.revealed.slice(0,20):[]){const row=db.prepare("SELECT id FROM direct_messages WHERE id=? AND conversation_id=? AND encrypted_json<>''").get(Number(item?.id)||0,message.conversation_id);if(row&&typeof item.text==='string')opened.set(row.id,'[Private message as shown by the person reporting it. Mooted can’t check it.] '+item.text)}
   reportedUserId=message.user_id;communityId=null;snapshot=(opened.get(message.id)||message.content||'Image attachment').slice(0,6000);
   context=contextOf('direct_messages','conversation_id',message.conversation_id,message.id,body.includeContext!==true,opened);
  }
  if(messageId){
   const message=db.prepare('SELECT cm.id,cm.content,cm.user_id AS userId,ch.community_id AS communityId,ch.id AS channelId FROM community_messages cm JOIN community_channels ch ON ch.id=cm.channel_id JOIN community_members member ON member.community_id=ch.community_id AND member.user_id=? WHERE cm.id=?').get(req.user.id,messageId);
   // Only messages the reporter can see may be reported, so reports cannot probe hidden channels.
   if(!message||!can(message.communityId,req.user.id,'viewChannel',message.channelId))return refuse(404,'Message not found.');
   reportedUserId=message.userId;communityId=message.communityId;snapshot=message.content||'Image attachment';
   context=contextOf('community_messages','channel_id',message.channelId,message.id,false);
  }
  if(forumPostId||forumReplyId){
   const target=forumReplyId?db.prepare('SELECT r.user_id AS userId,p.channel_id AS channelId,r.content FROM community_forum_replies r JOIN community_forum_posts p ON p.id=r.post_id WHERE r.id=?').get(forumReplyId):db.prepare('SELECT user_id AS userId,channel_id AS channelId,content FROM community_forum_posts WHERE id=?').get(forumPostId);
   const channel=target&&forumChannel(target.channelId,req.user.id);if(!channel)return refuse(404,'Forum message not found.');
   reportedUserId=target.userId;communityId=channel.community_id;about(`Forum ${forumReplyId?'reply':'post'} #${forumReplyId||forumPostId}: ${target.content}`);
  }
  if(eventId){
   const event=db.prepare('SELECT id,community_id AS communityId,creator_id AS creatorId,name FROM community_events WHERE id=?').get(eventId);
   if(!event||!communityMembership(event.communityId,req.user.id))return refuse(404,'Event not found.');
   reportedUserId=event.creatorId;communityId=event.communityId;about(`Event #${event.id}: ${event.name}`);
  }
  if(communityId&&!db.prepare('SELECT 1 FROM community_members WHERE community_id=? AND user_id=?').get(communityId,req.user.id))return refuse(403,'You are not a member of this community.');
  if(reportedUserId&&!db.prepare('SELECT 1 FROM users WHERE id=?').get(reportedUserId))return refuse(404,'User not found.');
  const kind=directMessageId||messageId||forumPostId||forumReplyId?'message':reportedUserId?'profile':'server';
  const key=subjectKey({message_id:messageId,direct_message_id:directMessageId,event_id:eventId,details:themeId||profilePostId||forumPostId||forumReplyId?details:'',report_kind:kind,reported_user_id:reportedUserId,community_id:communityId});
  // Reports are de-duplicated while the same report is open and limited per reporter, so the staff queue cannot be flooded.
  const duplicate=db.prepare("SELECT id FROM reports WHERE reporter_id=? AND status='open' AND subject_key=? AND community_id IS ? ORDER BY id DESC LIMIT 1").get(req.user.id,key,communityId);
  if(duplicate)return res.status(200).json({id:duplicate.id});
  if(db.prepare("SELECT COUNT(*) AS n FROM reports WHERE reporter_id=? AND datetime(created_at)>=datetime('now','-1 hour')").get(req.user.id).n>=20)return refuse(429,'You have sent many reports recently. Try again later.');
  const id=Number(db.prepare('INSERT INTO reports(reporter_id,reported_user_id,community_id,message_id,event_id,reason,details,direct_message_id,report_kind,message_snapshot,category,detail,priority,subject_key,context_json) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
   .run(req.user.id,reportedUserId,communityId,messageId,eventId,reason,details,directMessageId,kind,snapshot,chosen?.id||'',detail?.id||'',priority,key,context.length?JSON.stringify(context):'').lastInsertRowid);
  if(priority==='urgent')notifyUsers(staffIds(),{type:'staff-urgent-report',reportId:id,reason});
  res.status(201).json({id});
 });

 // What someone typed on the support page: @name, a user ID, or a link to a server. Anything else stays as text for staff.
 const lookUp=target=>{
  const server=/\/channels\/(\d+)/.exec(target)?.[1],invite=/\/invite\/([\w-]+)/.exec(target)?.[1];
  if(server||invite)return {communityId:db.prepare("SELECT id FROM communities WHERE public_id=? OR invite_code=? OR (vanity_code<>'' AND vanity_code=? COLLATE NOCASE)").get(server||'',invite||'',invite||'')?.id||null,userId:null};
  return {communityId:null,userId:db.prepare('SELECT id FROM users WHERE (username=? COLLATE NOCASE OR public_id=?) AND deleted_at IS NULL').get(target.replace(/^@/,''),target)?.id||null};
 };
 const fromSupport=({ticketId,userId,category,detail,target,text})=>{
  const {communityId,userId:reported}=lookUp(target),chosen=reportReason(category),priority=reportPriority(category,detail),kind=reported?'profile':communityId?'server':'other';
  const id=Number(db.prepare('INSERT INTO reports(reporter_id,reported_user_id,community_id,reason,details,report_kind,category,detail,priority,subject_key,support_ticket_id) VALUES(?,?,?,?,?,?,?,?,?,?,?)')
   .run(userId||official.id,reported,communityId,chosen.label,`About: ${target}\n${text}`.slice(0,1000),kind,category,detail,priority,reported?'profile:'+reported:communityId?'server:'+communityId:'support:'+ticketId,ticketId).lastInsertRowid);
  if(priority==='urgent')notifyUsers(staffIds(),{type:'staff-urgent-report',reportId:id,reason:chosen.label});
  return id;
 };

 // The reporter's own list. It never says what was done to the other account, only whether staff acted.
 app.get('/api/reports',requireUser,(req,res)=>{
  const rows=db.prepare(`SELECT r.id,r.reason,r.status,r.created_at AS createdAt,${kindSql} AS kind,r.subject_key AS subjectKey,u.display_name AS person,c.name AS server,w.handled_at AS closedAt
   FROM reports r LEFT JOIN users u ON u.id=r.reported_user_id LEFT JOIN communities c ON c.id=r.community_id LEFT JOIN staff_report_work w ON w.report_id=r.id WHERE r.reporter_id=? ORDER BY r.id DESC LIMIT 50`).all(req.user.id);
  res.json({reports:rows.map(({closedAt,subjectKey:key,...row})=>({...row,kind:/^(?:event|theme|blog-post)/.exec(key)?.[0]||row.kind,outcome:REPORT_OUTCOMES[row.status],closedAt:row.status==='open'?null:closedAt}))});
 });

 // One message from the Mooted account to each person whose reports were just closed; never twice for the same report.
 const closed=(ids,status,actorId=null)=>{
  if(!['resolved','dismissed'].includes(status)||!ids.length)return 0;
  const find=db.prepare("SELECT r.id,r.reporter_id AS userId FROM reports r JOIN users u ON u.id=r.reporter_id AND u.is_bot=0 AND u.deleted_at IS NULL WHERE r.id=? AND r.told_at='' AND r.status=?"),people=new Map();let answered=0;
  for(const id of ids){
   const ticket=db.prepare("SELECT support_ticket_id AS id FROM reports WHERE id=? AND told_at='' AND status=?").get(id,status)?.id;
   if(ticket){if(supportOutcome(ticket,status,actorId))answered++;db.prepare('UPDATE reports SET told_at=? WHERE id=?').run(new Date().toISOString(),id);continue}
   const row=find.get(id,status);if(row)people.set(row.userId,[...(people.get(row.userId)||[]),row.id])}
  for(const [userId,own] of people){
   const it=own.length===1?'your report':`${own.length} of your reports`,list=`[Your reports](${siteOrigin||'https://mooted.app'}/channels/@me?settings=account)`;
   const text=status==='resolved'
    ?`Thank you for speaking up. We reviewed ${it} and **took action**.\n\nTo protect everyone’s privacy, we can’t say exactly what we did. You can see everything you’ve reported in ${list}.`
    :`Thank you for speaking up. We reviewed ${it} and **didn’t find anything that breaks our rules**.\n\nYou can still block anyone you’d rather not hear from. If something new happens, please report it again. You can see everything you’ve reported in ${list}.`;
   try{official.send(userId,text,own);for(const id of own)db.prepare('UPDATE reports SET told_at=? WHERE id=?').run(new Date().toISOString(),id)}catch(error){console.error('A report outcome was not sent:',error.code||error.message)}
  }
  return people.size+answered;
 };

 // ---- For the staff queue
 const record=db.prepare("SELECT COUNT(*) AS total,COALESCE(SUM(status='resolved'),0) AS upheld,COALESCE(SUM(status='dismissed'),0) AS dismissed FROM reports WHERE reporter_id=?");
 let ticketQuery; // made when first needed: support_tickets is created later in start-up
 const ticketOf={get:id=>(ticketQuery||=db.prepare('SELECT public_id AS id,guest_email AS email,user_id AS userId FROM support_tickets WHERE id=?')).get(id)};
 const staffRow=row=>{
  const ticket=row.supportTicketId?ticketOf.get(row.supportTicketId):null,guest=ticket&&!ticket.userId;
  let context=[];try{context=JSON.parse(row.contextJson||'[]')}catch{}
  const copied=row.snapshot,current=row.currentContent===PRIVATE_PLACEHOLDER?copied:row.currentContent;
  return {context,nowSays:copied&&current!==null&&current!==copied?current:undefined,contextJson:undefined,snapshot:undefined,currentContent:undefined,detail:reportDetail(row.category,row.detail)?.label||'',reporterRecord:guest?{total:0,upheld:0,dismissed:0}:record.get(row.reporterId),supportTicketId:undefined,supportId:ticket?.id,...(guest?{reporterId:null,reporterName:ticket.email}:{}),
   messageState:!/^(?:message|dm):/.test(row.subjectKey||'')?null:current===null?'deleted':copied&&copied!==current&&!(current===''&&copied==='Image attachment')?'edited':'same'};
 };
 return {kindSql,staffRow,closed,fromSupport};
}
