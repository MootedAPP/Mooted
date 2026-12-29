// Extra tools behind the staff dashboard: trends, the work queue, account history and notes, and shared report handling.
// Every route needs staff access. Changes are written to the audit log by installStaffAudit, which only keeps named fields:
// note text is sent as "text" so it never lands in that permanent log and is removed with the account.
import {isMootedAdmin} from './admin-access.js';

export function registerStaffTools({app,db,requireUser,requireStaff,moderationFor,reportsClosed=()=>0}){
 db.exec(`CREATE TABLE IF NOT EXISTS staff_account_notes(id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,content TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
  CREATE INDEX IF NOT EXISTS staff_account_notes_user ON staff_account_notes(user_id,id);
  CREATE TABLE IF NOT EXISTS staff_report_work(report_id INTEGER PRIMARY KEY REFERENCES reports(id) ON DELETE CASCADE,assignee_id INTEGER REFERENCES users(id) ON DELETE SET NULL,note TEXT NOT NULL DEFAULT '',handled_by INTEGER REFERENCES users(id) ON DELETE SET NULL,handled_at TEXT);
  CREATE INDEX IF NOT EXISTS platform_audit_staff_actions ON platform_audit_log(id) WHERE route GLOB '/api/staff/*' AND method<>'GET';`);
 const staff=[requireUser,requireStaff],one=sql=>db.prepare(sql).get().n;
 const auditRow=row=>({...row,details:JSON.parse(row.details||'{}')});
 const actionsQuery=db.prepare(`SELECT l.id,l.actor_id AS actorId,l.method,l.route,l.status,l.details,l.created_at AS createdAt,u.display_name AS actorName FROM platform_audit_log l LEFT JOIN users u ON u.id=l.actor_id WHERE l.route GLOB '/api/staff/*' AND l.method<>'GET' AND l.status<400 ORDER BY l.id DESC LIMIT ?`);
 const nameQuery=db.prepare('SELECT display_name AS name FROM users WHERE id=?'),serverQuery=db.prepare('SELECT name FROM communities WHERE id=?');
 // Name what an action was about, so the log can be read without looking up numbers.
 const describe=row=>{const target=Number(row.details.target)||0;if(target&&row.route.startsWith('/api/staff/users/'))row.targetName=nameQuery.get(target)?.name;else if(target&&row.route.startsWith('/api/staff/communities/'))row.targetName=serverQuery.get(target)?.name;return row};

 // Counting two weeks of messages reads a lot of rows, so the answer is shared for a minute.
 let trends={at:0,days:[]};
 const readTrends=()=>{
  if(Date.now()-trends.at<60000)return trends.days;
  const days=Array.from({length:14},(_,index)=>({date:new Date(Date.now()-(13-index)*864e5).toISOString().slice(0,10),accounts:0,messages:0,reports:0})),byDate=new Map(days.map(day=>[day.date,day]));
  for(const [key,table,where] of [['accounts','users','is_bot=0 AND'],['messages','community_messages',''],['messages','direct_messages',''],['reports','reports','']])
   for(const row of db.prepare(`SELECT date(created_at) AS date,COUNT(*) AS n FROM ${table} WHERE ${where} datetime(created_at)>=? GROUP BY date(created_at)`).all(days[0].date+' 00:00:00')){const day=byDate.get(row.date);if(day)day[key]+=row.n}
  trends={at:Date.now(),days};return days;
 };
 app.get('/api/staff/insights',...staff,(_req,res)=>res.json({
  days:readTrends(),
  queue:{
   reports:one("SELECT COUNT(*) AS n FROM reports WHERE status='open'"),oldestReportAt:db.prepare("SELECT MIN(created_at) AS at FROM reports WHERE status='open'").get().at,
   unassigned:one("SELECT COUNT(*) AS n FROM reports r LEFT JOIN staff_report_work w ON w.report_id=r.id WHERE r.status='open' AND w.assignee_id IS NULL"),
   discovery:one("SELECT COUNT(*) AS n FROM discovery_applications WHERE status='pending'"),bots:one("SELECT COUNT(*) AS n FROM bot_verification_applications WHERE status='pending'"),moderators:one("SELECT COUNT(*) AS n FROM moderator_applications WHERE status='pending'"),
   support:one("SELECT COUNT(*) AS n FROM support_tickets WHERE status='open'"),oldestSupportAt:db.prepare("SELECT MIN(status_at) AS at FROM support_tickets WHERE status='open'").get().at,
   supportUnassigned:one("SELECT COUNT(*) AS n FROM support_tickets WHERE status='open' AND assignee_id IS NULL"),
   bugs:one("SELECT COUNT(*) AS n FROM bug_reports WHERE status='triage' AND removed_at=''"),bugFlags:one("SELECT COUNT(*) AS n FROM bug_flags WHERE resolved_at=''"),
  },
  // The day before the last 24 hours, so the overview can show what changed.
  before:{accounts:one("SELECT COUNT(*) AS n FROM users WHERE is_bot=0 AND datetime(created_at)>=datetime('now','-2 days') AND datetime(created_at)<datetime('now','-1 day')"),messages:one("SELECT (SELECT COUNT(*) FROM community_messages WHERE datetime(created_at)>=datetime('now','-2 days') AND datetime(created_at)<datetime('now','-1 day'))+(SELECT COUNT(*) FROM direct_messages WHERE datetime(created_at)>=datetime('now','-2 days') AND datetime(created_at)<datetime('now','-1 day')) AS n")},
  actions:actionsQuery.all(8).map(auditRow).map(describe),
 }));

 app.get('/api/staff/users/:id/history',...staff,(req,res)=>{
  const id=Number(req.params.id);if(!db.prepare('SELECT 1 FROM users WHERE id=?').get(id))return res.status(404).json({error:'Account not found.'});
  res.json({
   notes:db.prepare('SELECT n.id,n.content,n.created_at AS createdAt,n.author_id AS authorId,u.display_name AS authorName FROM staff_account_notes n LEFT JOIN users u ON u.id=n.author_id WHERE n.user_id=? ORDER BY n.id DESC LIMIT 100').all(id),
   violations:db.prepare('SELECT id,action,reason,expires_at AS expiresAt,cleared_at AS clearedAt,created_at AS createdAt FROM account_violations WHERE user_id=? ORDER BY id DESC LIMIT 50').all(id),
   actions:db.prepare(`SELECT l.id,l.method,l.route,l.status,l.details,l.created_at AS createdAt,u.display_name AS actorName FROM platform_audit_log l LEFT JOIN users u ON u.id=l.actor_id WHERE l.route GLOB '/api/staff/*' AND l.method<>'GET' AND l.status<400 AND l.route GLOB '/api/staff/users/*' AND CAST(json_extract(l.details,'$.target') AS INTEGER)=? ORDER BY l.id DESC LIMIT 30`).all(id).map(auditRow),
   reportsAbout:db.prepare('SELECT id,reason,status,created_at AS createdAt FROM reports WHERE reported_user_id=? ORDER BY id DESC LIMIT 25').all(id),
   reportsMade:db.prepare('SELECT COUNT(*) AS n FROM reports WHERE reporter_id=?').get(id).n,
   servers:db.prepare('SELECT c.id,c.name,c.icon_url AS iconUrl,(SELECT COUNT(*) FROM community_members m WHERE m.community_id=c.id) AS memberCount FROM communities c WHERE c.owner_id=? ORDER BY c.name COLLATE NOCASE LIMIT 50').all(id),
   joined:db.prepare('SELECT COUNT(*) AS n FROM community_members WHERE user_id=?').get(id).n,
  });
 });
 app.post('/api/staff/users/:id/notes',...staff,(req,res)=>{
  const id=Number(req.params.id),text=String(req.body.text||'').trim();
  if(!db.prepare('SELECT 1 FROM users WHERE id=? AND deleted_at IS NULL').get(id))return res.status(404).json({error:'Account not found.'});
  if(!text||text.length>1000)return res.status(400).json({error:'Notes must be between 1 and 1,000 characters.'});
  res.status(201).json({id:db.prepare('INSERT INTO staff_account_notes(user_id,author_id,content) VALUES(?,?,?)').run(id,req.user.id,text).lastInsertRowid});
 });
 app.delete('/api/staff/notes/:id',...staff,(req,res)=>{
  const note=db.prepare('SELECT author_id AS authorId FROM staff_account_notes WHERE id=?').get(Number(req.params.id));if(!note)return res.status(404).json({error:'Note not found.'});
  if(note.authorId!==req.user.id&&!isMootedAdmin(req.user))return res.status(403).json({error:'You can only delete your own notes.'});
  db.prepare('DELETE FROM staff_account_notes WHERE id=?').run(Number(req.params.id));res.status(204).end();
 });

 app.get('/api/staff/communities/:id',...staff,(req,res)=>{
  const id=Number(req.params.id),community=db.prepare(`SELECT c.id,c.public_id AS publicId,c.name,c.description,c.created_at AS createdAt,c.owner_id AS ownerId,(SELECT COUNT(*) FROM community_members m WHERE m.community_id=c.id) AS memberCount,(SELECT COUNT(*) FROM community_channels ch WHERE ch.community_id=c.id) AS channelCount,
   (SELECT COUNT(*) FROM community_messages cm JOIN community_channels ch ON ch.id=cm.channel_id WHERE ch.community_id=c.id AND datetime(cm.created_at)>=datetime('now','-7 days')) AS messagesThisWeek FROM communities c WHERE c.id=?`).get(id);
  if(!community)return res.status(404).json({error:'Community not found.'});
  res.json({community,reports:db.prepare('SELECT id,reason,status,created_at AS createdAt FROM reports WHERE community_id=? ORDER BY id DESC LIMIT 20').all(id),application:db.prepare('SELECT status,staff_note AS staffNote,created_at AS createdAt FROM discovery_applications WHERE community_id=? ORDER BY id DESC LIMIT 1').get(id)||null});
 });

 // Take a report on (or hand it back) and keep a private note with it.
 app.patch('/api/staff/reports/:id/work',...staff,(req,res)=>{
  const id=Number(req.params.id);if(!db.prepare('SELECT 1 FROM reports WHERE id=?').get(id))return res.status(404).json({error:'Report not found.'});
  const text=req.body.text===undefined?null:String(req.body.text).trim();if(text!==null&&text.length>1000)return res.status(400).json({error:'Notes can be up to 1,000 characters.'});
  db.transaction(()=>{
   db.prepare('INSERT OR IGNORE INTO staff_report_work(report_id) VALUES(?)').run(id);
   if(typeof req.body.assigned==='boolean')db.prepare('UPDATE staff_report_work SET assignee_id=? WHERE report_id=?').run(req.body.assigned?req.user.id:null,id);
   if(text!==null)db.prepare('UPDATE staff_report_work SET note=? WHERE report_id=?').run(text,id);
  })();
  res.status(204).end();
 });
 // Close or reopen one or many reports at once.
 app.post('/api/staff/reports/status',...staff,(req,res)=>{
  const ids=Array.isArray(req.body.ids)?[...new Set(req.body.ids.map(Number))]:[],status=req.body.status;
  if(!ids.length||ids.length>100||ids.some(id=>!Number.isInteger(id)||id<1))return res.status(400).json({error:'Choose between 1 and 100 reports.'});
  if(!['open','resolved','dismissed'].includes(status))return res.status(400).json({error:'Choose a valid report status.'});
  let changed=0;const closed=[];
  db.transaction(()=>{for(const id of ids){
   if(!db.prepare('UPDATE reports SET status=? WHERE id=? AND status<>?').run(status,id,status).changes)continue;
   changed++;closed.push(id);db.prepare('INSERT INTO staff_report_work(report_id,handled_by,handled_at) VALUES(?,?,CURRENT_TIMESTAMP) ON CONFLICT(report_id) DO UPDATE SET handled_by=excluded.handled_by,handled_at=excluded.handled_at').run(id,req.user.id);
  }})();
  // The people who reported it hear how it ended, unless staff chose not to tell them.
  res.json({changed,told:req.body.tell===false?0:reportsClosed(closed,status,req.user.id)});
 });

 const workQuery=db.prepare('SELECT w.assignee_id AS assigneeId,a.display_name AS assigneeName,w.note,h.display_name AS handledBy,w.handled_at AS handledAt FROM staff_report_work w LEFT JOIN users a ON a.id=w.assignee_id LEFT JOIN users h ON h.id=w.handled_by WHERE w.report_id=?'),
  aboutQuery=db.prepare('SELECT COUNT(*) AS n FROM reports WHERE reported_user_id=?');
 return {
  describe,
  reportWork:report=>({work:workQuery.get(report.id)||null,targetReports:report.targetId?aboutQuery.get(report.targetId).n:0}),
  standing:userId=>{const moderation=moderationFor(userId);return ['banned','suspended'].includes(moderation?.status)?moderation.status:Object.values(moderation?.restrictions||{}).some(Boolean)?'restricted':'active'},
 };
}
