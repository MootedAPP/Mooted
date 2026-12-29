// Support requests: private conversations between one person and Mooted staff.
//
// Signed-in people (suspended ones too, so they can appeal) use their session. People who cannot sign in ask by email:
// nothing reaches staff until the link in that email is opened, which proves the address is theirs. The link's token is
// swapped for an HttpOnly cookie and only its hash is stored.
import crypto from 'node:crypto';
import {createApiLimiter,clientKey} from './api-protection.js';
import {hasStaffAccess} from './admin-access.js';
import {SUPPORT_CATEGORIES,SUPPORT_CATEGORY_IDS,SUPPORT_LIMITS,SUPPORT_PRIORITIES,SUPPORT_STATUSES,SUPPORT_TIMERS,supportCategory} from './support-shared.js';
import {installSupportEmail,validEmail} from './support-email.js';
import {helpArticles} from './help-content.js';
import {reportDetail,reportPriority,reportReason} from './report-reasons.js';

const day=864e5;
const pageSize=25;
const guestCookie='mooted_support';
const now=()=>new Date().toISOString();
const ago=ms=>new Date(Date.now()-ms).toISOString();
const text=value=>typeof value==='string'?value.replace(/\r\n?/g,'\n').trim():'';
const oneLine=value=>text(value).replace(/\s+/g,' ');
const digest=value=>crypto.createHash('sha256').update(value).digest('hex');
const like=value=>'%'+value.replace(/[\\%_]/g,'\\$&')+'%';
const pageOf=value=>Math.min(10000,Math.max(1,Math.trunc(Number(value))||1));

export function registerSupport({app,db,fileReport,currentUser,requireUser,requireStaff,moderationFor,notifyUsers,files,sendEmail,mailEnabled,siteOrigin,production}){
 db.exec(`CREATE TABLE IF NOT EXISTS support_tickets(
   id INTEGER PRIMARY KEY AUTOINCREMENT,
   public_id TEXT NOT NULL UNIQUE,
   user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
   guest_email TEXT NOT NULL DEFAULT '',
   category TEXT NOT NULL,
   subject TEXT NOT NULL,
   status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('unconfirmed','open','pending','solved','closed')),
   priority TEXT NOT NULL DEFAULT 'normal',
   assignee_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
   client_info TEXT NOT NULL DEFAULT '',
   followup_of INTEGER REFERENCES support_tickets(id) ON DELETE SET NULL,
   bug_id INTEGER REFERENCES bug_reports(id) ON DELETE SET NULL,
   rating INTEGER,
   rating_comment TEXT NOT NULL DEFAULT '',
   created_at TEXT NOT NULL,
   updated_at TEXT NOT NULL,
   status_at TEXT NOT NULL,
   user_read_at TEXT NOT NULL DEFAULT '',
   last_reply_at TEXT NOT NULL DEFAULT ''
  );
  CREATE INDEX IF NOT EXISTS support_tickets_user ON support_tickets(user_id,updated_at);
  CREATE INDEX IF NOT EXISTS support_tickets_queue ON support_tickets(status,updated_at);
  CREATE INDEX IF NOT EXISTS support_tickets_guest ON support_tickets(guest_email) WHERE guest_email<>'';
  CREATE TABLE IF NOT EXISTS support_messages(
   id INTEGER PRIMARY KEY AUTOINCREMENT,
   ticket_id INTEGER NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
   author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
   kind TEXT NOT NULL CHECK(kind IN ('user','staff','note')),
   body TEXT NOT NULL,
   created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS support_messages_ticket ON support_messages(ticket_id,id);
  CREATE TABLE IF NOT EXISTS support_events(
   id INTEGER PRIMARY KEY AUTOINCREMENT,
   ticket_id INTEGER NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
   actor_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
   action TEXT NOT NULL,
   detail TEXT NOT NULL DEFAULT '',
   created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS support_events_ticket ON support_events(ticket_id,id);
  CREATE TABLE IF NOT EXISTS support_guest_tokens(
   token_hash TEXT PRIMARY KEY,
   ticket_id INTEGER NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
   expires_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS support_macros(
   id INTEGER PRIMARY KEY AUTOINCREMENT,
   title TEXT NOT NULL,
   body TEXT NOT NULL,
   updated_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
   updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS support_article_votes(
   id INTEGER PRIMARY KEY AUTOINCREMENT,
   article_id TEXT NOT NULL,
   user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
   helpful INTEGER NOT NULL,
   created_at TEXT NOT NULL,
   UNIQUE(article_id,user_id)
  );`);

 if(!db.pragma('table_info(support_tickets)').some(column=>column.name==='report_json'))db.exec("ALTER TABLE support_tickets ADD COLUMN report_json TEXT NOT NULL DEFAULT ''");
 const ticketById=db.prepare('SELECT * FROM support_tickets WHERE id=?');
 const ticketByPublicId=db.prepare("SELECT * FROM support_tickets WHERE public_id=?");
 const newPublicId=()=>{let id;do id=String(crypto.randomInt(10000000,99999999));while(ticketByPublicId.get(id));return id};
 const record=(ticketId,actorId,action,detail='')=>db.prepare('INSERT INTO support_events(ticket_id,actor_id,action,detail,created_at) VALUES(?,?,?,?,?)').run(ticketId,actorId,action,String(detail),now());
 const addMessage=(ticketId,authorId,kind,body,attachments)=>{
  const id=Number(db.prepare('INSERT INTO support_messages(ticket_id,author_id,kind,body,created_at) VALUES(?,?,?,?,?)').run(ticketId,authorId,kind,body,now()).lastInsertRowid);
  files.attach(attachments,'support_message_id',id);
  return id;
 };
 const mail=installSupportEmail({app,db,files,production,mailEnabled,record});
 const setStatus=(ticket,status,actorId,detail='')=>{
  if(ticket.status===status)return;
  db.prepare('UPDATE support_tickets SET status=?,status_at=?,updated_at=? WHERE id=?').run(status,now(),now(),ticket.id);
  record(ticket.id,actorId,'status',detail||`${ticket.status}>${status}`);
 };

 // ---- Who is asking

 // Suspended and banned accounts can still reach support, so this only needs a session (requireUser would refuse them).
 const requireAccount=(req,res,next)=>{const user=currentUser(req);if(!user||user.is_bot)return res.status(401).json({error:'Sign in to continue.'});req.user=user;next()};
 const guestSessions=req=>String(req.cookies[guestCookie]||'').split('~').filter(value=>/^\d{8}\.[\w-]{43}$/.test(value));
 const tokenTicket=(publicId,token)=>db.prepare('SELECT t.* FROM support_guest_tokens g JOIN support_tickets t ON t.id=g.ticket_id WHERE g.token_hash=? AND t.public_id=? AND g.expires_at>?').get(digest(token),publicId,now());
 const guestTicket=(req,publicId)=>{for(const value of guestSessions(req)){const [id,token]=value.split('.');if(id===publicId)return tokenTicket(id,token)}};
 // The ticket when this request may read it as its owner; staff use the staff routes.
 const ownTicket=(req,publicId)=>{
  if(!/^\d{8}$/.test(String(publicId)))return undefined;
  const user=currentUser(req),ticket=ticketByPublicId.get(String(publicId));
  if(!ticket||ticket.status==='unconfirmed')return undefined;
  if(ticket.user_id)return user?.id===ticket.user_id?ticket:undefined;
  return guestTicket(req,ticket.public_id);
 };
 const withOwnTicket=(req,res,next)=>{req.ticket=ownTicket(req,req.params.id);if(!req.ticket)return res.status(404).json({error:'We couldn’t find that request. Check that you’re signed in to the right account.'});next()};
 const uploader=(req,res)=>{
  const user=currentUser(req);
  if(req.query.ticket){
   const ticket=ownTicket(req,req.query.ticket);
   if(ticket&&!ticket.user_id)return {guestTicketId:ticket.id};
  }
  if(user&&!user.is_bot)return {uploaderId:user.id};
  res.status(401).json({error:'Sign in to add files.'});return null;
 };
 const ticketSender=ticket=>ticket.user_id?{uploaderId:ticket.user_id}:{guestTicketId:ticket.id};

 // ---- What each side sees. The person asking sees "Mooted Support", never which member of staff answered.

 const summary=ticket=>({
  id:ticket.public_id,subject:ticket.subject,category:ticket.category,status:ticket.status,createdAt:ticket.created_at,updatedAt:ticket.updated_at,
  unread:Boolean(ticket.last_reply_at&&ticket.last_reply_at>ticket.user_read_at),
 });
 const ownerMessages=ticket=>db.prepare("SELECT id,kind,body,via,created_at AS createdAt FROM support_messages WHERE ticket_id=? AND kind<>'note' ORDER BY id").all(ticket.id)
  .map(message=>({...message,files:files.listFor('support_message_id',message.id,'support')}));
 const ownerView=ticket=>{
  const bug=ticket.bug_id?db.prepare("SELECT id,title,status FROM bug_reports WHERE id=? AND removed_at=''").get(ticket.bug_id):null;
  return {...summary(ticket),guest:!ticket.user_id,rating:ticket.rating,messages:ownerMessages(ticket),bug:bug||null,
   closesAt:ticket.status==='solved'?new Date(Date.parse(ticket.status_at)+SUPPORT_TIMERS.solvedDays*day).toISOString():null};
 };

 // ---- Email. Staff answers are sent in full; what the person asking wrote is never repeated in an email.

 const guestLink=(ticket)=>{
  const token=crypto.randomBytes(32).toString('base64url');
  db.prepare('DELETE FROM support_guest_tokens WHERE expires_at<?').run(now());
  db.prepare('INSERT INTO support_guest_tokens(token_hash,ticket_id,expires_at) VALUES(?,?,?)').run(digest(token),ticket.id,new Date(Date.now()+SUPPORT_TIMERS.guestLinkDays*day).toISOString());
  return `${siteOrigin}/support/open#request=${ticket.public_id}&token=${token}`;
 };
 const ownerEmail=ticket=>(ticket.user_id?db.prepare('SELECT email FROM users WHERE id=?').get(ticket.user_id)?.email:ticket.guest_email)?.toLowerCase()||'';
 const mailOwner=(ticket,lines,options={})=>{
  if(!mailEnabled)return;
  const to=ownerEmail(ticket);
  if(!to)return;
  const url=ticket.user_id?`${siteOrigin}/support/requests/${ticket.public_id}`:guestLink(ticket);
  void mail.send(ticket,to,{lines:['Hello,',...lines],link:{url,label:'View your request'},...options}).catch(error=>console.warn('Support email was not sent:',error.message));
 };
 const acknowledge=ticket=>mailOwner(ticket,[ticket.report_json?'Thank you for telling us. Our safety team has your report and we’ll email you when we’ve decided.':'Thanks for contacting Mooted Support. We have your request and will reply as soon as we can.',mail.receiving?'You can add more at any time by replying to this email.':'You can add more information at any time.'],{automatic:true});
 const notifyOwner=ticket=>{if(ticket.user_id)notifyUsers([ticket.user_id],{type:'support-reply',ticketId:ticket.public_id})};

 // ---- Limits

 const byAddress=(limit,windowMs)=>createApiLimiter({limit,windowMs,key:req=>clientKey(req.ip||req.socket?.remoteAddress)});
 const guestRequests=byAddress(5,36e5),guestLinks=byAddress(5,36e5),guestOpens=byAddress(30,6e5),votes=byAddress(30,36e5);
 const replies=createApiLimiter({limit:20,windowMs:6e5,key:req=>'ticket:'+req.ticket.id});
 const uploads=createApiLimiter({limit:40,windowMs:36e5,key:req=>currentUser(req)?.id??clientKey(req.ip||req.socket?.remoteAddress)});

 const readRequest=body=>{
  const category=String(body.category||''),message=text(body.body);
  let subject=oneLine(body.subject),report=null;
  if(!SUPPORT_CATEGORY_IDS.includes(category))return {error:'Choose what you need help with.'};
  if(category==='safety'&&body.report){
   const reason=reportReason(String(body.report.category||'')),detail=reportDetail(reason?.id,String(body.report.detail||'')),target=oneLine(body.report.target);
   if(!reason||body.report.detail&&!detail)return {error:'Choose what’s wrong.'};
   if(target.length<2)return {error:'Tell us who or what you’re reporting.'};
   if(target.length>SUPPORT_LIMITS.reportTarget)return {error:`Keep who or what you’re reporting under ${SUPPORT_LIMITS.reportTarget} characters.`};
   report={category:reason.id,detail:detail?.id||'',target};subject=`Report: ${(detail||reason).label}, ${target}`.slice(0,SUPPORT_LIMITS.subject);
  }
  if(subject.length<4)return {error:'Add a short subject.'};
  if(subject.length>SUPPORT_LIMITS.subject)return {error:`Keep the subject under ${SUPPORT_LIMITS.subject} characters.`};
  if(message.length<15)return {error:'Tell us a little more about what happened.'};
  if(message.length>SUPPORT_LIMITS.body)return {error:`Keep your message under ${SUPPORT_LIMITS.body.toLocaleString('en-GB')} characters.`};
  return {category,subject,message,report,clientInfo:oneLine(body.clientInfo).slice(0,300)};
 };
 // Reports sent through support also join the safety team's queue, once we know the request is real.
 const addToReports=ticket=>{
  if(!ticket.report_json)return;
  const reportId=fileReport({ticketId:ticket.id,userId:ticket.user_id,...JSON.parse(ticket.report_json),text:db.prepare('SELECT body FROM support_messages WHERE ticket_id=? ORDER BY id').get(ticket.id).body});
  record(ticket.id,ticket.user_id,'report','#'+reportId);
 };
 const insertTicket=({userId=null,email='',status='open',followupOf=null,channel='',category,subject,message,report=null,clientInfo=''},attachments=[])=>db.transaction(()=>{
  const time=now(),priority=report?reportPriority(report.category,report.detail):supportCategory(category).priority||'normal';
  const id=Number(db.prepare('INSERT INTO support_tickets(public_id,user_id,guest_email,category,subject,status,priority,client_info,followup_of,channel,created_at,updated_at,status_at,user_read_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
   .run(newPublicId(),userId,email,category,subject,status,priority,clientInfo,followupOf,channel,time,time,time,time).lastInsertRowid);
  addMessage(id,userId,'user',message,attachments);
  record(id,userId,'created');
  if(report){db.prepare('UPDATE support_tickets SET report_json=? WHERE id=?').run(JSON.stringify(report),id);if(status==='open')addToReports(ticketById.get(id))}
  return ticketById.get(id);
 })();

 // ---- Guides

 app.post('/api/support/articles/vote',votes,(req,res)=>{
  const article=String(req.body.article||'');
  if(!helpArticles.some(item=>item.id===article)||typeof req.body.helpful!=='boolean')return res.status(400).json({error:'Choose yes or no.'});
  const user=currentUser(req);
  db.prepare('INSERT INTO support_article_votes(article_id,user_id,helpful,created_at) VALUES(?,?,?,?) ON CONFLICT(article_id,user_id) DO UPDATE SET helpful=excluded.helpful,created_at=excluded.created_at').run(article,user?.id??null,Number(req.body.helpful),now());
  res.status(204).end();
 });

 // ---- Requests from an account

 app.get('/api/support/summary',requireAccount,(req,res)=>{
  const row=db.prepare("SELECT COUNT(*) AS total,SUM(last_reply_at>user_read_at) AS unread,SUM(status IN ('open','pending')) AS active FROM support_tickets WHERE user_id=?").get(req.user.id);
  res.json({total:row.total,unread:row.unread||0,active:row.active||0});
 });

 app.get('/api/support/tickets',requireAccount,(req,res)=>{
  const status=String(req.query.status||'all'),search=oneLine(req.query.q).slice(0,80),page=pageOf(req.query.page);
  const where=['t.user_id=?'],values=[req.user.id];
  if(status==='active')where.push("t.status IN ('open','pending')");
  else if(Object.hasOwn(SUPPORT_STATUSES,status)){where.push('t.status=?');values.push(status)}
  if(search){where.push("(t.subject LIKE ? ESCAPE '\\' OR t.public_id=? OR EXISTS(SELECT 1 FROM support_messages m WHERE m.ticket_id=t.id AND m.kind<>'note' AND m.body LIKE ? ESCAPE '\\'))");values.push(like(search),search.replace(/^#/,''),like(search))}
  const total=db.prepare(`SELECT COUNT(*) AS n FROM support_tickets t WHERE ${where.join(' AND ')}`).get(...values).n;
  const rows=db.prepare(`SELECT t.* FROM support_tickets t WHERE ${where.join(' AND ')} ORDER BY t.updated_at DESC,t.id DESC LIMIT ? OFFSET ?`).all(...values,pageSize,(page-1)*pageSize);
  res.json({tickets:rows.map(summary),total,page,pages:Math.max(1,Math.ceil(total/pageSize))});
 });

 app.post('/api/support/tickets',requireAccount,(req,res)=>{
  const request=readRequest(req.body);
  if(request.error)return res.status(400).json({error:request.error});
  const open=db.prepare("SELECT COUNT(*) AS n FROM support_tickets WHERE user_id=? AND status IN ('open','pending')").get(req.user.id).n;
  if(open>=SUPPORT_LIMITS.openPerAccount)return res.status(409).json({error:`You already have ${open} open requests. Add to one of those, or mark one as solved first.`});
  if(db.prepare('SELECT COUNT(*) AS n FROM support_tickets WHERE user_id=? AND created_at>?').get(req.user.id,ago(day)).n>=SUPPORT_LIMITS.dailyPerAccount)return res.status(429).json({error:'You have sent a lot of requests today. Try again tomorrow, or add to an existing one.'});
  const attachments=files.claimable('support',req.body.files,{uploaderId:req.user.id},SUPPORT_LIMITS.files);
  if(!attachments)return res.status(400).json({error:'One of your files could not be attached. Remove it and add it again.'});
  let followupOf=null;
  if(req.body.followupOf){
   followupOf=db.prepare('SELECT id FROM support_tickets WHERE public_id=? AND user_id=?').get(String(req.body.followupOf),req.user.id)?.id??null;
   if(!followupOf)return res.status(400).json({error:'We couldn’t find the request you’re following up on.'});
  }
  const ticket=insertTicket({...request,userId:req.user.id,followupOf},attachments);
  acknowledge(ticket);
  res.status(201).json({ticket:summary(ticket)});
 });

 // ---- Requests by email, for people who cannot sign in

 const confirmByEmail=(email,link)=>sendEmail(email,'Confirm your request to Mooted Support',['Hello,','Someone, hopefully you, asked Mooted Support for help using this email address.','Open the link to send your request and follow our replies. It works for 30 days.','If this wasn’t you, ignore this email and nothing will be sent.'],undefined,{url:link,label:'Send my request',text:'Send my request'});
 app.post('/api/support/guest/tickets',guestRequests,async(req,res)=>{
  const email=oneLine(req.body.email).toLowerCase(),request=readRequest(req.body);
  if(!validEmail(email))return res.status(400).json({error:'Enter a valid email address.'});
  if(request.error)return res.status(400).json({error:request.error});
  if(db.prepare('SELECT COUNT(*) AS n FROM support_tickets WHERE guest_email=? AND created_at>?').get(email,ago(day)).n>=SUPPORT_LIMITS.guestDailyPerEmail)return res.status(429).json({error:'Too many requests for this address today. Use the link in the email we already sent.'});
  const ticket=insertTicket({...request,email,status:'unconfirmed'}),link=guestLink(ticket);
  // Without a mail provider (local development only) the link is returned so the flow can be tried.
  if(!mailEnabled)return res.status(201).json({sent:false,...(production?{}:{developmentLink:link})});
  try{
   await confirmByEmail(email,link);
   res.status(201).json({sent:true});
  }catch(error){
   console.warn('Support confirmation was not sent:',error.message);
   db.prepare('DELETE FROM support_tickets WHERE id=?').run(ticket.id);
   res.status(503).json({error:'We couldn’t send the confirmation email. Try again in a few minutes.'});
  }
 });

 // Swaps the emailed token for a cookie, and sends a request that was still waiting for confirmation.
 app.post('/api/support/guest/open',guestOpens,(req,res)=>{
  const publicId=String(req.body.ticket||''),token=String(req.body.token||'');
  const ticket=/^\d{8}$/.test(publicId)&&/^[\w-]{43}$/.test(token)?tokenTicket(publicId,token):undefined;
  if(!ticket)return res.status(404).json({error:'This link is invalid or has expired.'});
  if(ticket.status==='unconfirmed')db.transaction(()=>{
   setStatus(ticket,'open',null,'email confirmed');
   // The waiting time staff see starts when the request really arrives.
   db.prepare('UPDATE support_tickets SET created_at=? WHERE id=?').run(now(),ticket.id);
   addToReports(ticketById.get(ticket.id));
  })();
  const kept=guestSessions(req).filter(value=>!value.startsWith(publicId+'.')).slice(-4);
  res.cookie(guestCookie,[...kept,`${publicId}.${token}`].join('~'),{httpOnly:true,sameSite:'strict',secure:production,path:'/api/support',maxAge:SUPPORT_TIMERS.guestLinkDays*day});
  res.json({ticket:publicId});
 });

 // The answer is the same whether or not the address has requests.
 app.post('/api/support/guest/link',guestLinks,(req,res)=>{
  const email=oneLine(req.body.email).toLowerCase();
  if(!validEmail(email))return res.status(400).json({error:'Enter a valid email address.'});
  const tickets=db.prepare("SELECT * FROM support_tickets WHERE guest_email=? AND user_id IS NULL AND status IN ('open','pending','solved') ORDER BY updated_at DESC LIMIT 3").all(email);
  const recent=db.prepare('SELECT COUNT(*) AS n FROM support_events e JOIN support_tickets t ON t.id=e.ticket_id WHERE t.guest_email=? AND e.action=? AND e.created_at>?').get(email,'link sent',ago(36e5)).n;
  if(recent<6)for(const ticket of tickets){record(ticket.id,null,'link sent');mailOwner(ticket,['Here is a new link to your request. It works for 30 days.','If you didn’t ask for this, you can ignore this email.'],{automatic:true})}
  res.status(202).json({ok:true});
 });

 // ---- One request, for its owner

 app.get('/api/support/tickets/:id',withOwnTicket,(req,res)=>{
  const view=ownerView(req.ticket);
  if(view.unread)db.prepare('UPDATE support_tickets SET user_read_at=? WHERE id=?').run(now(),req.ticket.id);
  res.json({ticket:view});
 });

 app.post('/api/support/tickets/:id/messages',withOwnTicket,replies,(req,res)=>{
  const ticket=req.ticket,body=text(req.body.body);
  if(ticket.status==='closed')return res.status(409).json({error:'This request is closed. Start a follow-up instead.'});
  const attachments=files.claimable('support',req.body.files,ticketSender(ticket),SUPPORT_LIMITS.files);
  if(!attachments)return res.status(400).json({error:'One of your files could not be attached. Remove it and add it again.'});
  if(!body&&!attachments.length)return res.status(400).json({error:'Write a reply or add a file.'});
  if(body.length>SUPPORT_LIMITS.body)return res.status(400).json({error:`Keep your reply under ${SUPPORT_LIMITS.body.toLocaleString('en-GB')} characters.`});
  db.transaction(()=>{
   addMessage(ticket.id,ticket.user_id,'user',body,attachments);
   setStatus(ticket,'open',ticket.user_id);
   db.prepare('UPDATE support_tickets SET updated_at=?,user_read_at=? WHERE id=?').run(now(),now(),ticket.id);
  })();
  res.status(201).json({ticket:ownerView(ticketById.get(ticket.id))});
 });

 app.post('/api/support/tickets/:id/solve',withOwnTicket,(req,res)=>{
  if(!['open','pending'].includes(req.ticket.status))return res.status(409).json({error:'This request is already solved.'});
  setStatus(req.ticket,'solved',req.ticket.user_id);
  res.json({ticket:ownerView(ticketById.get(req.ticket.id))});
 });

 app.post('/api/support/tickets/:id/rating',withOwnTicket,(req,res)=>{
  if(!['solved','closed'].includes(req.ticket.status))return res.status(409).json({error:'You can rate a request once it’s solved.'});
  if(typeof req.body.good!=='boolean')return res.status(400).json({error:'Choose good or bad.'});
  const comment=text(req.body.comment);
  if(comment.length>SUPPORT_LIMITS.ratingComment)return res.status(400).json({error:`Keep your comment under ${SUPPORT_LIMITS.ratingComment} characters.`});
  db.prepare('UPDATE support_tickets SET rating=?,rating_comment=? WHERE id=?').run(Number(req.body.good),comment,req.ticket.id);
  res.json({ticket:ownerView(ticketById.get(req.ticket.id))});
 });

 // ---- Files

 app.post('/api/support/uploads',uploads,files.uploadHandler('support',uploader));
 app.delete('/api/support/uploads/:id',files.discardHandler('support',uploader));
 app.get('/api/support/files/:key',(req,res,next)=>{
  const file=files.find('support',req.params.key);
  const message=file?.support_message_id?db.prepare('SELECT m.kind,t.public_id AS ticket FROM support_messages m JOIN support_tickets t ON t.id=m.ticket_id WHERE m.id=?').get(file.support_message_id):null;
  const user=currentUser(req),staff=user&&hasStaffAccess(user)&&!['banned','suspended'].includes(moderationFor(user.id)?.status);
  if(!message||(!staff&&(message.kind==='note'||!ownTicket(req,message.ticket))))return res.status(404).json({error:'File not found.'});
  files.send(res,file,next);
 });

 // ---- Staff

 const person=row=>row?{id:row.id,publicId:row.public_id,displayName:row.display_name,username:row.username,avatarUrl:row.avatar_url||''}:null;
 const personById=id=>id?person(db.prepare('SELECT id,public_id,display_name,username,avatar_url FROM users WHERE id=?').get(id)):null;
 const queueRow=row=>({
  id:row.public_id,subject:row.subject,category:row.category,status:row.status,priority:row.priority,createdAt:row.created_at,updatedAt:row.updated_at,
  requester:personById(row.user_id),guestEmail:row.guest_email,byEmail:row.channel==='email',assignee:personById(row.assignee_id),rating:row.rating,
 });
 const staffTicket=(req,res,next)=>{req.ticket=ticketByPublicId.get(String(req.params.id));if(!req.ticket||req.ticket.status==='unconfirmed')return res.status(404).json({error:'Request not found.'});next()};
 const staffView=ticket=>{
  const owner=ticket.user_id?db.prepare('SELECT * FROM users WHERE id=?').get(ticket.user_id):null,moderation=owner?moderationFor(owner.id):null;
  const messages=db.prepare('SELECT * FROM support_messages WHERE ticket_id=? ORDER BY id').all(ticket.id).map(message=>({id:message.id,kind:message.kind,body:message.body,via:message.via,emailState:message.email_state,createdAt:message.created_at,author:personById(message.author_id),files:files.listFor('support_message_id',message.id,'support')}));
  const events=db.prepare('SELECT e.id,e.action,e.detail,e.created_at AS createdAt,u.display_name AS actor FROM support_events e LEFT JOIN users u ON u.id=e.actor_id WHERE e.ticket_id=? ORDER BY e.id').all(ticket.id);
  const others=db.prepare(`SELECT * FROM support_tickets WHERE id<>? AND status<>'unconfirmed' AND ${ticket.user_id?'user_id=?':"user_id IS NULL AND guest_email=?"} ORDER BY id DESC LIMIT 10`).all(ticket.id,ticket.user_id||ticket.guest_email);
  const followup=ticket.followup_of?ticketById.get(ticket.followup_of):null;
  // Someone wrote from the address of an account. Staff may want to know; it is not proof, so the request stays separate.
  const match=owner||!ticket.guest_email?null:db.prepare('SELECT id,public_id,display_name,username,avatar_url FROM users WHERE email=? COLLATE NOCASE AND is_bot=0 AND deleted_at IS NULL').get(ticket.guest_email);
  const report=ticket.report_json?db.prepare('SELECT id,status FROM reports WHERE support_ticket_id=? ORDER BY id DESC').get(ticket.id):null;
  return {...queueRow(ticket),report:report||null,accountMatch:person(match),senderBlocked:Boolean(ticket.guest_email&&db.prepare('SELECT 1 FROM support_blocked_senders WHERE email=?').get(ticket.guest_email)),clientInfo:ticket.client_info,ratingComment:ticket.rating_comment,messages,events,
   account:owner?{...person(owner),createdAt:owner.created_at,standing:['banned','suspended'].includes(moderation?.status)?moderation.status:Object.values(moderation?.restrictions||{}).some(Boolean)?'restricted':'active'}:null,
   others:others.map(row=>({id:row.public_id,subject:row.subject,status:row.status,createdAt:row.created_at})),
   followupOf:followup?{id:followup.public_id,subject:followup.subject}:null,
   bug:ticket.bug_id?db.prepare('SELECT id,title,status FROM bug_reports WHERE id=?').get(ticket.bug_id)||null:null};
 };
 const staffAccounts=()=>db.prepare('SELECT id,public_id,display_name,username,avatar_url,badges_json FROM users WHERE deleted_at IS NULL').all().filter(hasStaffAccess);

 app.get('/api/staff/support/tickets',requireUser,requireStaff,(req,res)=>{
  const {status='open',category,priority,assignee,sort='waiting'}=req.query,search=oneLine(req.query.q).slice(0,80),page=pageOf(req.query.page);
  const where=["t.status<>'unconfirmed'"],values=[];
  if(status!=='all'){if(!Object.hasOwn(SUPPORT_STATUSES,String(status)))return res.status(400).json({error:'Choose a valid status.'});where.push('t.status=?');values.push(status)}
  if(SUPPORT_CATEGORY_IDS.includes(category)){where.push('t.category=?');values.push(category)}
  if(SUPPORT_PRIORITIES.includes(priority)){where.push('t.priority=?');values.push(priority)}
  if(assignee==='me'){where.push('t.assignee_id=?');values.push(req.user.id)}else if(assignee==='none')where.push('t.assignee_id IS NULL');
  if(search){
   where.push("(t.subject LIKE ? ESCAPE '\\' OR t.public_id=? OR t.guest_email LIKE ? ESCAPE '\\' OR u.username LIKE ? ESCAPE '\\' OR u.display_name LIKE ? ESCAPE '\\' OR u.public_id=? OR EXISTS(SELECT 1 FROM support_messages m WHERE m.ticket_id=t.id AND m.body LIKE ? ESCAPE '\\'))");
   const pattern=like(search),exact=search.replace(/^#/,'');values.push(pattern,exact,pattern,pattern,pattern,exact,pattern);
  }
  const order=sort==='newest'?'t.id DESC':sort==='updated'?'t.updated_at DESC,t.id DESC':"CASE t.priority WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 WHEN 'normal' THEN 2 ELSE 3 END,t.status_at,t.id";
  const from=`FROM support_tickets t LEFT JOIN users u ON u.id=t.user_id WHERE ${where.join(' AND ')}`;
  const total=db.prepare(`SELECT COUNT(*) AS n ${from}`).get(...values).n;
  const rows=db.prepare(`SELECT t.* ${from} ORDER BY ${order} LIMIT ? OFFSET ?`).all(...values,pageSize,(page-1)*pageSize);
  const counts=Object.fromEntries(Object.keys(SUPPORT_STATUSES).map(key=>[key,0]));
  for(const row of db.prepare("SELECT status,COUNT(*) AS n FROM support_tickets WHERE status<>'unconfirmed' GROUP BY status").all())counts[row.status]=row.n;
  const active=db.prepare("SELECT SUM(assignee_id=?) AS mine,SUM(assignee_id IS NULL) AS unassigned FROM support_tickets WHERE status IN ('open','pending')").get(req.user.id);
  const rated=db.prepare('SELECT COUNT(*) AS total,SUM(rating) AS good FROM support_tickets WHERE rating IS NOT NULL AND updated_at>?').get(ago(30*day));
  res.json({tickets:rows.map(queueRow),total,page,pages:Math.max(1,Math.ceil(total/pageSize)),counts,mine:active.mine||0,unassigned:active.unassigned||0,satisfaction:rated.total?Math.round((rated.good||0)/rated.total*100):null,ratings:rated.total,email:{address:mail.address,sending:mail.sending,failed:mail.waiting()}});
 });

 app.get('/api/staff/support/agents',requireUser,requireStaff,(_req,res)=>res.json({agents:staffAccounts().map(person)}));
 app.get('/api/staff/support/articles',requireUser,requireStaff,(_req,res)=>{
  const totals=new Map(db.prepare('SELECT article_id AS id,SUM(helpful) AS yes,COUNT(*) AS total FROM support_article_votes GROUP BY article_id').all().map(row=>[row.id,row]));
  res.json({articles:helpArticles.map(article=>({id:article.id,title:article.title,category:article.categoryName,yes:totals.get(article.id)?.yes||0,total:totals.get(article.id)?.total||0}))});
 });
 app.get('/api/staff/support/tickets/:id',requireUser,requireStaff,staffTicket,(req,res)=>res.json({ticket:staffView(req.ticket)}));

 app.post('/api/staff/support/tickets/:id/messages',requireUser,requireStaff,staffTicket,(req,res)=>{
  const ticket=req.ticket,note=req.body.internal===true,body=text(req.body.body),status=req.body.status??(note?ticket.status:'pending');
  if(!note&&ticket.status==='closed')return res.status(409).json({error:'This request is closed. Reopen it before replying.'});
  if(!Object.hasOwn(SUPPORT_STATUSES,String(status)))return res.status(400).json({error:'Choose a valid status.'});
  const attachments=files.claimable('support',req.body.files,{uploaderId:req.user.id},SUPPORT_LIMITS.files);
  if(!attachments)return res.status(400).json({error:'One of your files could not be attached. Remove it and add it again.'});
  if(!body&&!attachments.length)return res.status(400).json({error:'Write a message or add a file.'});
  if(body.length>SUPPORT_LIMITS.body)return res.status(400).json({error:`Keep messages under ${SUPPORT_LIMITS.body.toLocaleString('en-GB')} characters.`});
  let messageId;
  db.transaction(()=>{
   messageId=addMessage(ticket.id,req.user.id,note?'note':'staff',body,attachments);
   if(!note){
    // Answering an unassigned request takes it.
    if(!ticket.assignee_id){db.prepare('UPDATE support_tickets SET assignee_id=? WHERE id=?').run(req.user.id,ticket.id);record(ticket.id,req.user.id,'assignee',req.user.display_name)}
    db.prepare('UPDATE support_tickets SET last_reply_at=?,updated_at=? WHERE id=?').run(now(),now(),ticket.id);
   }
   setStatus(ticket,status,req.user.id);
  })();
  if(!note){
   notifyOwner(ticket);
   mailOwner(ticket,[status==='solved'?`We replied to your request and marked it as solved. If you still need help, ${mail.receiving?'reply to this email':'reply'} within ${SUPPORT_TIMERS.solvedDays} days to reopen it.`:mail.receiving?'We replied to your request. You can answer by replying to this email.':'We replied to your request. Open it to answer.',...(attachments.length?[attachments.length===1?'There is a file with our reply. Open your request to see it.':`There are ${attachments.length} files with our reply. Open your request to see them.`]:[])],{message:body,messageId});
  }
  res.status(201).json({ticket:staffView(ticketById.get(ticket.id))});
 });

 app.patch('/api/staff/support/tickets/:id',requireUser,requireStaff,staffTicket,(req,res)=>{
  const ticket=req.ticket,body=req.body,changes=[];
  if(Object.hasOwn(body,'status')&&!Object.hasOwn(SUPPORT_STATUSES,String(body.status)))return res.status(400).json({error:'Choose a valid status.'});
  if(Object.hasOwn(body,'priority')){if(!SUPPORT_PRIORITIES.includes(body.priority))return res.status(400).json({error:'Choose a valid priority.'});if(body.priority!==ticket.priority)changes.push(['priority',body.priority,`${ticket.priority}>${body.priority}`])}
  if(Object.hasOwn(body,'category')){if(!SUPPORT_CATEGORY_IDS.includes(body.category))return res.status(400).json({error:'Choose a valid category.'});if(body.category!==ticket.category)changes.push(['category',body.category,`${ticket.category}>${body.category}`])}
  if(Object.hasOwn(body,'assigneeId')){
   const agent=body.assigneeId===null?null:staffAccounts().find(user=>user.id===Number(body.assigneeId));
   if(agent===undefined)return res.status(400).json({error:'Choose a member of staff.'});
   if((agent?.id??null)!==ticket.assignee_id)changes.push(['assignee_id',agent?.id??null,agent?.display_name||'nobody']);
  }
  if(Object.hasOwn(body,'bugId')){
   const bugId=body.bugId===null?null:Number(String(body.bugId).replace(/^#/,''));
   if(bugId!==null&&(!Number.isSafeInteger(bugId)||!db.prepare("SELECT 1 FROM bug_reports WHERE id=? AND removed_at=''").get(bugId)))return res.status(400).json({error:'No bug report has that number.'});
   if(bugId!==ticket.bug_id)changes.push(['bug_id',bugId,bugId?'#'+bugId:'none']);
  }
  db.transaction(()=>{
   for(const [column,value,detail] of changes){db.prepare(`UPDATE support_tickets SET ${column}=? WHERE id=?`).run(value,ticket.id);record(ticket.id,req.user.id,column.replace('_id',''),detail)}
   if(Object.hasOwn(body,'status'))setStatus(ticket,body.status,req.user.id);
  })();
  res.json({ticket:staffView(ticketById.get(ticket.id))});
 });

 // Spam by email: nothing more from this address is let in, and the request is closed.
 app.post('/api/staff/support/tickets/:id/sender',requireUser,requireStaff,staffTicket,(req,res)=>{
  const ticket=req.ticket,email=ticket.guest_email,blocked=req.body.blocked;
  if(!email||typeof blocked!=='boolean')return res.status(400).json({error:'Only email senders can be blocked.'});
  db.transaction(()=>{
   if(blocked)db.prepare('INSERT OR IGNORE INTO support_blocked_senders(email,blocked_by,created_at) VALUES(?,?,?)').run(email,req.user.id,now());
   else db.prepare('DELETE FROM support_blocked_senders WHERE email=?').run(email);
   record(ticket.id,req.user.id,'sender',blocked?'blocked':'allowed again');
   if(blocked)setStatus(ticket,'closed',req.user.id);
  })();
  res.json({ticket:staffView(ticketById.get(ticket.id))});
 });

 // ---- Email that came in (src/support-email.js has checked where it is from)

 const dailyNew=email=>db.prepare('SELECT COUNT(*) AS n FROM support_tickets WHERE guest_email=? AND created_at>?').get(email,ago(day)).n;
 async function receive({target,sender,body,subject,messageId,trust,takeFiles}){
  let ticket=target.id?ticketByPublicId.get(target.id):null;
  if(ticket&&(ticket.status==='unconfirmed'||!ticket.reply_key||ticket.reply_key!==target.key))ticket=null;
  if(target.id&&!ticket)return 'unknown request';
  // Some mail apps drop the special address. The number in the subject is enough, but only from a sender we are sure of.
  if(!ticket&&trust==='genuine'){const named=ticketByPublicId.get(/\[#(\d{8})\]/.exec(subject)?.[1]||'');if(named&&named.status!=='unconfirmed'&&ownerEmail(named)===sender)ticket=named}
  if(ticket){
   if(db.prepare("SELECT COUNT(*) AS n FROM support_messages WHERE ticket_id=? AND via='email' AND created_at>?").get(ticket.id,ago(36e5)).n>=20)return 'too many replies';
   const owner=ownerEmail(ticket)===sender&&trust!=='fake';
   if(ticket.status==='closed'&&!owner)return 'closed request';
   const {ids,missed}=await takeFiles(ticketSender(ticket));
   if(!body&&!ids.length&&!missed.length)return 'empty reply';
   db.transaction(()=>{
    let place=ticket;
    if(ticket.status==='closed'){
     // Closed for good: carry on in a new request that points back to it.
     place=insertTicket({userId:ticket.user_id,email:ticket.guest_email,followupOf:ticket.id,channel:'email',category:ticket.category,subject:ticket.subject,message:body},ids);
     db.prepare("UPDATE support_messages SET via='email',email_message_id=? WHERE ticket_id=?").run(messageId,place.id);
    }else{
     const id=addMessage(ticket.id,owner?ticket.user_id:null,owner?'user':'note',owner?body:`This email came from ${sender}, ${trust==='fake'?'but failed the checks for a genuine sender':'which isn’t the address on this request'}. Only staff can see it.\n\n${body}`,ids);
     db.prepare("UPDATE support_messages SET via='email',email_message_id=? WHERE id=?").run(owner?messageId:'',id);
     setStatus(ticket,'open',ticket.user_id,owner?'':`${ticket.status}>open`);
     db.prepare('UPDATE support_tickets SET updated_at=?,user_read_at=CASE WHEN ? THEN ? ELSE user_read_at END WHERE id=?').run(now(),Number(owner),now(),ticket.id);
    }
    if(missed.length)record(place.id,null,'files',missed.join(', ').slice(0,300));
   })();
   return owner?'added to request':'kept as a note';
  }
  if(trust==='fake')return 'not a genuine sender';
  if(!body)return 'empty email';
  if(dailyNew(sender)>=SUPPORT_LIMITS.guestDailyPerEmail)return 'too many requests';
  if(db.prepare("SELECT COUNT(*) AS n FROM support_tickets WHERE channel='email' AND created_at>?").get(ago(36e5)).n>=SUPPORT_LIMITS.emailsPerHour)return 'too many requests from everyone';
  const title=oneLine(subject).replace(/^(?:(?:re|fwd?|aw|wg)\s*:\s*)+/i,'').slice(0,SUPPORT_LIMITS.subject)||'No subject',request={email:sender,channel:'email',category:'other',subject:title,message:body};
  if(trust!=='genuine'){
   // We cannot tell whether they really sent it, so they confirm it the way the web form asks them to.
   const waiting=insertTicket({...request,status:'unconfirmed'});
   try{await confirmByEmail(sender,guestLink(waiting))}catch(error){db.prepare('DELETE FROM support_tickets WHERE id=?').run(waiting.id);throw error}
   return 'asked to confirm';
  }
  const created=insertTicket(request),first=db.prepare('SELECT id FROM support_messages WHERE ticket_id=?').get(created.id).id;
  db.prepare("UPDATE support_messages SET via='email',email_message_id=? WHERE id=?").run(messageId,first);
  try{const {ids,missed}=await takeFiles({guestTicketId:created.id});files.attach(ids,'support_message_id',first);if(missed.length)record(created.id,null,'files',missed.join(', ').slice(0,300))}
  catch(error){console.warn('Files of a support email were not saved:',error.message);record(created.id,null,'files','the files in this email')}
  acknowledge(created);
  return 'new request';
 }
 const delivery=(emailId,state)=>{
  const message=db.prepare('SELECT id,ticket_id,email_state FROM support_messages WHERE email_id=?').get(emailId);
  if(!message||message.email_state===state||message.email_state!=='sent'&&state==='delivered')return;
  db.prepare('UPDATE support_messages SET email_state=? WHERE id=?').run(state,message.id);
  if(!['bounced','failed'].includes(state))return;
  record(message.ticket_id,null,'email','did not arrive');
  const ticket=ticketById.get(message.ticket_id);if(ticket.status==='pending')setStatus(ticket,'open',null,'pending>open');
 };
 mail.start({receive,delivery});

 // Saved replies
 const macros=()=>db.prepare('SELECT id,title,body,updated_at AS updatedAt FROM support_macros ORDER BY title COLLATE NOCASE').all();
 const readMacro=body=>{const title=oneLine(body.title),content=text(body.body);return !title||title.length>SUPPORT_LIMITS.macroTitle?{error:`Give the reply a title of up to ${SUPPORT_LIMITS.macroTitle} characters.`}:!content||content.length>SUPPORT_LIMITS.body?{error:'Write the reply text.'}:{title,content}};
 app.get('/api/staff/support/macros',requireUser,requireStaff,(_req,res)=>res.json({macros:macros()}));
 app.post('/api/staff/support/macros',requireUser,requireStaff,(req,res)=>{
  const macro=readMacro(req.body);if(macro.error)return res.status(400).json({error:macro.error});
  if(db.prepare('SELECT COUNT(*) AS n FROM support_macros').get().n>=SUPPORT_LIMITS.macros)return res.status(409).json({error:'Delete a saved reply before adding another.'});
  db.prepare('INSERT INTO support_macros(title,body,updated_by,updated_at) VALUES(?,?,?,?)').run(macro.title,macro.content,req.user.id,now());
  res.status(201).json({macros:macros()});
 });
 app.patch('/api/staff/support/macros/:id',requireUser,requireStaff,(req,res)=>{
  const macro=readMacro(req.body);if(macro.error)return res.status(400).json({error:macro.error});
  if(!db.prepare('UPDATE support_macros SET title=?,body=?,updated_by=?,updated_at=? WHERE id=?').run(macro.title,macro.content,req.user.id,now(),Number(req.params.id)||0).changes)return res.status(404).json({error:'Saved reply not found.'});
  res.json({macros:macros()});
 });
 app.delete('/api/staff/support/macros/:id',requireUser,requireStaff,(req,res)=>{db.prepare('DELETE FROM support_macros WHERE id=?').run(Number(req.params.id)||0);res.json({macros:macros()})});

 // ---- Upkeep

 const tidy=()=>{
  for(const ticket of db.prepare("SELECT * FROM support_tickets WHERE status='pending' AND updated_at<?").all(ago(SUPPORT_TIMERS.pendingDays*day)))setStatus(ticket,'solved',null,`no reply for ${SUPPORT_TIMERS.pendingDays} days`);
  for(const ticket of db.prepare("SELECT * FROM support_tickets WHERE status='solved' AND status_at<?").all(ago(SUPPORT_TIMERS.solvedDays*day)))setStatus(ticket,'closed',null,`solved for ${SUPPORT_TIMERS.solvedDays} days`);
  mail.tidy();
  db.prepare("DELETE FROM support_tickets WHERE status='unconfirmed' AND created_at<?").run(ago(SUPPORT_TIMERS.unconfirmedDays*day));
 };
 // A bug report changed status: leave a trace on the requests that wait for it.
 const bugChanged=(bugId,label)=>{for(const {id} of db.prepare('SELECT id FROM support_tickets WHERE bug_id=?').all(bugId))record(id,null,'bug',`#${bugId}: ${label}`)};
 // The safety team closed a report that came through support: answer the request, by email too. False when its request is gone.
 const reportClosed=(ticketId,status,actorId)=>{
  const ticket=ticketById.get(ticketId);if(!ticket)return false;
  const body=status==='resolved'
   ?'Thank you for speaking up. We reviewed your report and took action.\n\nTo protect everyone’s privacy, we can’t say exactly what we did.'
   :'Thank you for speaking up. We reviewed your report and didn’t find anything that breaks our rules.\n\nYou can still block anyone you’d rather not hear from. If something new happens, please tell us.';
  let messageId;
  db.transaction(()=>{
   messageId=addMessage(ticket.id,actorId,'staff',body,[]);
   db.prepare('UPDATE support_tickets SET last_reply_at=?,updated_at=? WHERE id=?').run(now(),now(),ticket.id);
   if(ticket.status!=='closed')setStatus(ticket,'solved',actorId);
  })();
  notifyOwner(ticket);
  mailOwner(ticket,['We’ve finished looking at your report.'],{message:body,messageId});
  return true;
 };
 return {tidy,bugChanged,reportClosed,categories:SUPPORT_CATEGORIES};
}
