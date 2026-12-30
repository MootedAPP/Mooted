// The public bug board: reports, votes, comments, triage and history.
//
// Reading is public. Reporting, voting and commenting need an account in good standing. Staff triage from the report
// itself or the staff dashboard. Every edit keeps the previous text and every staff action is listed in the report's
// history and the board's public log.
import {createApiLimiter} from './api-protection.js';
import {hasStaffAccess} from './admin-access.js';
import {installBugIssues} from './bugs-github.js';
import {BUG_LIMITS,BUG_PLATFORMS,BUG_PRIORITIES,BUG_SORTS,BUG_STATUSES,BUG_TAGS,OPEN_BUG_STATUSES,CLOSED_BUG_STATUSES,bugPath,bugStatus} from './bugs-shared.js';

const now=()=>new Date().toISOString();
const ago=ms=>new Date(Date.now()-ms).toISOString();
const text=value=>typeof value==='string'?value.replace(/\r\n?/g,'\n').trim():'';
const oneLine=value=>text(value).replace(/\s+/g,' ');
const like=value=>'%'+value.replace(/[\\%_]/g,'\\$&')+'%';
const list=value=>typeof value==='string'&&value?value.split(',').map(item=>item.trim()).filter(Boolean).slice(0,60):[];
const pageOf=value=>Math.min(10000,Math.max(1,Math.trunc(Number(value))||1));
const platformIds=BUG_PLATFORMS.map(([id])=>id),priorityIds=BUG_PRIORITIES.map(([id])=>id);
const sections=['steps','expected','actual'];

export function registerBugs({app,db,currentUser,requireUser,requireStaff,denyRestricted,notifyUsers,files,onStatus=()=>{},origin,production}){
 db.exec(`CREATE TABLE IF NOT EXISTS bug_reports(
   id INTEGER PRIMARY KEY AUTOINCREMENT,
   author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
   title TEXT NOT NULL,
   steps TEXT NOT NULL,
   expected TEXT NOT NULL,
   actual TEXT NOT NULL,
   build_info TEXT NOT NULL DEFAULT '',
   status TEXT NOT NULL DEFAULT 'triage',
   priority TEXT NOT NULL DEFAULT '',
   duplicate_of INTEGER REFERENCES bug_reports(id) ON DELETE SET NULL,
   pinned INTEGER NOT NULL DEFAULT 0,
   locked INTEGER NOT NULL DEFAULT 0,
   removed_at TEXT NOT NULL DEFAULT '',
   removed_reason TEXT NOT NULL DEFAULT '',
   vote_count INTEGER NOT NULL DEFAULT 0,
   comment_count INTEGER NOT NULL DEFAULT 0,
   created_at TEXT NOT NULL,
   edited_at TEXT NOT NULL DEFAULT '',
   status_at TEXT NOT NULL,
   active_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS bug_reports_status ON bug_reports(status,created_at);
  CREATE INDEX IF NOT EXISTS bug_reports_author ON bug_reports(author_id,created_at);
  CREATE INDEX IF NOT EXISTS bug_reports_duplicate ON bug_reports(duplicate_of);
  CREATE TABLE IF NOT EXISTS bug_labels(
   bug_id INTEGER NOT NULL REFERENCES bug_reports(id) ON DELETE CASCADE,
   kind TEXT NOT NULL CHECK(kind IN ('tag','platform')),
   value TEXT NOT NULL,
   PRIMARY KEY(bug_id,kind,value)
  );
  CREATE INDEX IF NOT EXISTS bug_labels_value ON bug_labels(kind,value);
  CREATE TABLE IF NOT EXISTS bug_votes(
   bug_id INTEGER NOT NULL REFERENCES bug_reports(id) ON DELETE CASCADE,
   user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
   created_at TEXT NOT NULL,
   PRIMARY KEY(bug_id,user_id)
  );
  CREATE INDEX IF NOT EXISTS bug_votes_user ON bug_votes(user_id);
  CREATE TABLE IF NOT EXISTS bug_follows(
   bug_id INTEGER NOT NULL REFERENCES bug_reports(id) ON DELETE CASCADE,
   user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
   PRIMARY KEY(bug_id,user_id)
  );
  CREATE INDEX IF NOT EXISTS bug_follows_user ON bug_follows(user_id);
  CREATE TABLE IF NOT EXISTS bug_comments(
   id INTEGER PRIMARY KEY AUTOINCREMENT,
   bug_id INTEGER NOT NULL REFERENCES bug_reports(id) ON DELETE CASCADE,
   parent_id INTEGER REFERENCES bug_comments(id) ON DELETE SET NULL,
   author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
   body TEXT NOT NULL,
   official INTEGER NOT NULL DEFAULT 0,
   removed_by TEXT NOT NULL DEFAULT '',
   vote_count INTEGER NOT NULL DEFAULT 0,
   created_at TEXT NOT NULL,
   edited_at TEXT NOT NULL DEFAULT ''
  );
  CREATE INDEX IF NOT EXISTS bug_comments_bug ON bug_comments(bug_id,parent_id,id);
  CREATE INDEX IF NOT EXISTS bug_comments_author ON bug_comments(author_id,created_at);
  CREATE TABLE IF NOT EXISTS bug_comment_votes(
   comment_id INTEGER NOT NULL REFERENCES bug_comments(id) ON DELETE CASCADE,
   user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
   PRIMARY KEY(comment_id,user_id)
  );
  CREATE INDEX IF NOT EXISTS bug_comment_votes_user ON bug_comment_votes(user_id);
  CREATE TABLE IF NOT EXISTS bug_events(
   id INTEGER PRIMARY KEY AUTOINCREMENT,
   bug_id INTEGER NOT NULL REFERENCES bug_reports(id) ON DELETE CASCADE,
   actor_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
   by_staff INTEGER NOT NULL DEFAULT 0,
   action TEXT NOT NULL,
   before_value TEXT NOT NULL DEFAULT '',
   after_value TEXT NOT NULL DEFAULT '',
   reason TEXT NOT NULL DEFAULT '',
   created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS bug_events_bug ON bug_events(bug_id,id);
  CREATE TABLE IF NOT EXISTS bug_revisions(
   id INTEGER PRIMARY KEY AUTOINCREMENT,
   bug_id INTEGER NOT NULL REFERENCES bug_reports(id) ON DELETE CASCADE,
   editor_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
   title TEXT NOT NULL, steps TEXT NOT NULL, expected TEXT NOT NULL, actual TEXT NOT NULL, build_info TEXT NOT NULL,
   created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS bug_revisions_bug ON bug_revisions(bug_id,id);
  CREATE TABLE IF NOT EXISTS bug_flags(
   id INTEGER PRIMARY KEY AUTOINCREMENT,
   bug_id INTEGER NOT NULL REFERENCES bug_reports(id) ON DELETE CASCADE,
   comment_id INTEGER REFERENCES bug_comments(id) ON DELETE CASCADE,
   user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
   reason TEXT NOT NULL,
   resolved_at TEXT NOT NULL DEFAULT '',
   created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS bug_flags_open ON bug_flags(resolved_at,id);
  CREATE TABLE IF NOT EXISTS bug_updates(
   id INTEGER PRIMARY KEY AUTOINCREMENT,
   user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
   bug_id INTEGER NOT NULL REFERENCES bug_reports(id) ON DELETE CASCADE,
   message TEXT NOT NULL,
   read INTEGER NOT NULL DEFAULT 0,
   created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS bug_updates_user ON bug_updates(user_id,read,id);
  -- Counters are kept by triggers so votes that disappear with an erased account are subtracted too.
  CREATE TRIGGER IF NOT EXISTS bug_votes_added AFTER INSERT ON bug_votes BEGIN UPDATE bug_reports SET vote_count=vote_count+1 WHERE id=NEW.bug_id; END;
  CREATE TRIGGER IF NOT EXISTS bug_votes_removed AFTER DELETE ON bug_votes BEGIN UPDATE bug_reports SET vote_count=vote_count-1 WHERE id=OLD.bug_id; END;
  CREATE TRIGGER IF NOT EXISTS bug_comment_votes_added AFTER INSERT ON bug_comment_votes BEGIN UPDATE bug_comments SET vote_count=vote_count+1 WHERE id=NEW.comment_id; END;
  CREATE TRIGGER IF NOT EXISTS bug_comment_votes_removed AFTER DELETE ON bug_comment_votes BEGIN UPDATE bug_comments SET vote_count=vote_count-1 WHERE id=OLD.comment_id; END;
  CREATE TRIGGER IF NOT EXISTS bug_comments_added AFTER INSERT ON bug_comments BEGIN UPDATE bug_reports SET comment_count=comment_count+1 WHERE id=NEW.bug_id; END;
  CREATE TRIGGER IF NOT EXISTS bug_comments_hidden AFTER UPDATE OF removed_by ON bug_comments WHEN (OLD.removed_by='')<>(NEW.removed_by='') BEGIN UPDATE bug_reports SET comment_count=comment_count+CASE WHEN NEW.removed_by='' THEN 1 ELSE -1 END WHERE id=NEW.bug_id; END;
  CREATE TRIGGER IF NOT EXISTS bug_comments_deleted AFTER DELETE ON bug_comments WHEN OLD.removed_by='' BEGIN UPDATE bug_reports SET comment_count=comment_count-1 WHERE id=OLD.bug_id; END;`);

 const issues=installBugIssues({db,origin,production,onIssue:(id,status,reason)=>changeStatus(bugById.get(id),status,GITHUB,reason)});
 const bugById=db.prepare('SELECT * FROM bug_reports WHERE id=?');
 const commentById=db.prepare('SELECT * FROM bug_comments WHERE id=?');
 const isStaff=user=>Boolean(user&&hasStaffAccess(user));
 // A change made on GitHub has no account behind it. It counts as staff: only people with access to the repository can make it.
 const GITHUB={source:'GitHub'};
 if(!db.prepare('PRAGMA table_info(bug_events)').all().some(column=>column.name==='source'))db.exec("ALTER TABLE bug_events ADD COLUMN source TEXT NOT NULL DEFAULT ''");
 const labels=(bugId,kind)=>db.prepare('SELECT value FROM bug_labels WHERE bug_id=? AND kind=? ORDER BY value').all(bugId,kind).map(row=>row.value);
 const setLabels=(bugId,kind,values)=>{
  db.prepare('DELETE FROM bug_labels WHERE bug_id=? AND kind=?').run(bugId,kind);
  const insert=db.prepare('INSERT INTO bug_labels(bug_id,kind,value) VALUES(?,?,?)');for(const value of values)insert.run(bugId,kind,value);
 };
 const record=(bugId,actor,action,before='',after='',reason='')=>db.prepare('INSERT INTO bug_events(bug_id,actor_id,by_staff,action,before_value,after_value,reason,created_at,source) VALUES(?,?,?,?,?,?,?,?,?)').run(bugId,actor?.id??null,Number(actor===GITHUB||isStaff(actor)),action,String(before),String(after),reason,now(),actor?.source||'');
 const follow=(bugId,userId)=>db.prepare('INSERT OR IGNORE INTO bug_follows(bug_id,user_id) VALUES(?,?)').run(bugId,userId);
 const tellFollowers=(bug,actorId,message)=>{
  const people=db.prepare('SELECT user_id AS id FROM bug_follows WHERE bug_id=? AND user_id<>?').all(bug.id,actorId??0).map(row=>row.id);
  const insert=db.prepare('INSERT INTO bug_updates(user_id,bug_id,message,created_at) VALUES(?,?,?,?)');
  for(const id of people)insert.run(id,bug.id,message,now());
  if(people.length)notifyUsers(people,{type:'bug-update',bugId:bug.id});
 };

 // ---- What readers see

 const person=id=>{
  if(!id)return {displayName:'Deleted user',username:'',avatarUrl:'',badge:''};
  const row=db.prepare('SELECT id,public_id,username,display_name,avatar_url,badges_json,deleted_at FROM users WHERE id=?').get(id);
  if(!row||row.deleted_at)return {displayName:'Deleted user',username:'',avatarUrl:'',badge:''};
  let badges=[];try{badges=JSON.parse(row.badges_json||'[]')}catch{}
  return {displayName:row.display_name,username:row.username,avatarUrl:row.avatar_url||'',badge:hasStaffAccess(row)?'staff':Array.isArray(badges)&&badges.includes('bug-hunter-green')?'hunter':''};
 };
 const card=(bug,viewer)=>({
  id:bug.id,title:bug.title,status:bug.status,priority:bug.priority,pinned:Boolean(bug.pinned),locked:Boolean(bug.locked),duplicateOf:bug.duplicate_of,
  votes:bug.vote_count,comments:bug.comment_count,createdAt:bug.created_at,editedAt:bug.edited_at,statusAt:bug.status_at,activeAt:bug.active_at,
  tags:labels(bug.id,'tag'),platforms:labels(bug.id,'platform'),author:person(bug.author_id),
  voted:Boolean(viewer&&db.prepare('SELECT 1 FROM bug_votes WHERE bug_id=? AND user_id=?').get(bug.id,viewer.id)),
 });
 const mayRead=(bug,viewer)=>Boolean(bug&&(!bug.removed_at||isStaff(viewer)||(viewer&&bug.author_id===viewer.id)));
 const detail=(bug,viewer)=>{
  const canonical=bug.duplicate_of?bugById.get(bug.duplicate_of):null,mine=Boolean(viewer&&bug.author_id===viewer.id);
  return {...card(bug,viewer),steps:bug.steps,expected:bug.expected,actual:bug.actual,buildInfo:bug.build_info,files:files.listFor('bug_id',bug.id,'bug'),
   removed:bug.removed_at?{at:bug.removed_at,reason:bug.removed_reason}:null,
   canonical:mayRead(canonical,null)?{id:canonical.id,title:canonical.title,status:canonical.status}:null,
   duplicates:db.prepare("SELECT id,title,status FROM bug_reports WHERE duplicate_of=? AND removed_at='' ORDER BY id LIMIT 50").all(bug.id),
   issue:issues?.issue(bug.id)||null,
   following:Boolean(viewer&&db.prepare('SELECT 1 FROM bug_follows WHERE bug_id=? AND user_id=?').get(bug.id,viewer.id)),
   mine,canEdit:mine&&!bug.locked&&!bug.removed_at,canModerate:isStaff(viewer),canConfirm:mine&&bug.status==='awaiting'&&!bug.locked};
 };
 const commentView=(comment,viewer)=>{
  const removed=Boolean(comment.removed_by),mine=Boolean(viewer&&comment.author_id===viewer.id),visible=!removed||(comment.removed_by==='staff'&&isStaff(viewer));
  return {id:comment.id,parentId:comment.parent_id,removed:comment.removed_by,body:visible?comment.body:'',author:visible?person(comment.author_id):null,files:visible?files.listFor('bug_comment_id',comment.id,'bug'):[],
   official:Boolean(comment.official)&&!removed,votes:comment.vote_count,createdAt:comment.created_at,editedAt:comment.edited_at,mine:mine&&!removed,
   voted:Boolean(viewer&&db.prepare('SELECT 1 FROM bug_comment_votes WHERE comment_id=? AND user_id=?').get(comment.id,viewer.id))};
 };
 const commentsFor=(bug,viewer,sort,page)=>{
  const order={top:'vote_count DESC,id',new:'id DESC',old:'id'}[sort]||'vote_count DESC,id';
  const total=db.prepare('SELECT COUNT(*) AS n FROM bug_comments WHERE bug_id=? AND parent_id IS NULL').get(bug.id).n;
  const roots=db.prepare(`SELECT * FROM bug_comments WHERE bug_id=? AND parent_id IS NULL ORDER BY official DESC,${order} LIMIT ? OFFSET ?`).all(bug.id,BUG_LIMITS.commentPage,(page-1)*BUG_LIMITS.commentPage);
  const replies=db.prepare('SELECT * FROM bug_comments WHERE parent_id=? ORDER BY id');
  const items=roots.map(root=>({...commentView(root,viewer),replies:replies.all(root.id).filter(reply=>!reply.removed_by||isStaff(viewer)).map(reply=>commentView(reply,viewer))}))
   // A removed comment stays as a placeholder only while it still holds replies together.
   .filter(comment=>!comment.removed||comment.replies.length||comment.author);
  return {items,total,page,pages:Math.max(1,Math.ceil(total/BUG_LIMITS.commentPage))};
 };

 // ---- Guards

 const load=(req,res,next)=>{
  const id=Number(req.params.id),bug=Number.isSafeInteger(id)&&id>0?bugById.get(id):null,viewer=currentUser(req);
  if(!mayRead(bug,viewer))return res.status(404).json({error:'We couldn’t find that bug report.'});
  req.bug=bug;req.viewer=viewer;next();
 };
 const participate=(req,res,next)=>{if(req.user.is_bot)return res.status(403).json({error:'Bots cannot use the bug board.'});if(denyRestricted(req,res,'messaging'))return;next()};
 const writable=(req,res,next)=>req.bug.removed_at?res.status(409).json({error:'This report was removed.'}):req.bug.locked&&!isStaff(req.user)?res.status(409).json({error:'This report is locked.'}):next();
 const loadComment=(req,res,next)=>{
  const id=Number(req.params.id),comment=Number.isSafeInteger(id)&&id>0?commentById.get(id):null,bug=comment&&bugById.get(comment.bug_id);
  if(!comment||comment.removed_by||!mayRead(bug,req.user))return res.status(404).json({error:'We couldn’t find that comment.'});
  req.comment=comment;req.bug=bug;next();
 };
 const perUser=(limit,windowMs)=>createApiLimiter({limit,windowMs,key:req=>req.user.id});
 const uploadLimit=perUser(40,36e5),voteLimit=perUser(120,6e5);
 const uploader=req=>({uploaderId:req.user.id});

 const pickLabels=(value,allowed,limit)=>Array.isArray(value)&&value.length<=limit&&value.every(item=>allowed.includes(item))?[...new Set(value)]:null;
 const readReport=body=>{
  const report={title:oneLine(body.title),steps:text(body.steps),expected:text(body.expected),actual:text(body.actual),buildInfo:text(body.buildInfo)};
  if(report.title.length<8)return {error:'Write a title that says what goes wrong.'};
  if(report.title.length>BUG_LIMITS.title)return {error:`Keep the title under ${BUG_LIMITS.title} characters.`};
  const names={steps:'the steps to reproduce it',expected:'what you expected',actual:'what actually happened'};
  for(const key of sections){
   if(report[key].length<3)return {error:`Fill in ${names[key]}.`};
   if(report[key].length>BUG_LIMITS.section)return {error:`Keep ${names[key]} under ${BUG_LIMITS.section.toLocaleString('en-GB')} characters.`};
  }
  if(report.buildInfo.length>BUG_LIMITS.build)return {error:`Keep the build information under ${BUG_LIMITS.build} characters.`};
  report.platforms=pickLabels(body.platforms,platformIds,platformIds.length);
  if(!report.platforms?.length)return {error:'Choose where it happens.'};
  report.tags=pickLabels(body.tags??[],BUG_TAGS,BUG_LIMITS.tags);
  if(!report.tags)return {error:`Choose up to ${BUG_LIMITS.tags} tags from the list.`};
  return report;
 };
 const changeStatus=(bug,status,actor,reason='',canonical=null)=>{
  if(bug.status===status&&(status!=='duplicate'||bug.duplicate_of===canonical?.id))return;
  db.prepare('UPDATE bug_reports SET status=?,duplicate_of=?,status_at=?,active_at=? WHERE id=?').run(status,canonical?.id??null,now(),now(),bug.id);
  record(bug.id,actor,'status',bug.status,status==='duplicate'?`duplicate of #${canonical.id}`:status,reason);
  tellFollowers(bug,actor?.id,status==='duplicate'?`Marked as a duplicate of #${canonical.id}`:`Status changed to ${bugStatus(status).label}`);
  onStatus(bug.id,bugStatus(status).label);
 };

 // ---- Reading

 app.get('/api/bugs',(req,res)=>{
  const viewer=currentUser(req),{status='open',sort='hot'}=req.query,search=oneLine(req.query.q).slice(0,100),page=pageOf(req.query.page);
  const base=["b.removed_at=''"],values=[];
  const any=(kind,wanted)=>{base.push(`EXISTS(SELECT 1 FROM bug_labels l WHERE l.bug_id=b.id AND l.kind='${kind}' AND l.value IN (${wanted.map(()=>'?').join(',')}))`);values.push(...wanted)};
  const tags=list(req.query.tags).filter(tag=>BUG_TAGS.includes(tag)),hidden=list(req.query.hide).filter(tag=>BUG_TAGS.includes(tag)),platforms=list(req.query.platforms).filter(id=>platformIds.includes(id));
  if(tags.length)any('tag',tags);
  if(platforms.length)any('platform',platforms);
  if(hidden.length){base.push(`NOT EXISTS(SELECT 1 FROM bug_labels l WHERE l.bug_id=b.id AND l.kind='tag' AND l.value IN (${hidden.map(()=>'?').join(',')}))`);values.push(...hidden)}
  const priorities=list(req.query.priority).filter(id=>id==='none'||priorityIds.includes(id));
  if(priorities.length){base.push(`b.priority IN (${priorities.map(()=>'?').join(',')})`);values.push(...priorities.map(id=>id==='none'?'':id))}
  if(['reported','following','voted'].includes(req.query.mine)){
   if(!viewer)return res.status(401).json({error:'Sign in to see your reports.'});
   base.push({reported:'b.author_id=?',following:'EXISTS(SELECT 1 FROM bug_follows f WHERE f.bug_id=b.id AND f.user_id=?)',voted:'EXISTS(SELECT 1 FROM bug_votes v WHERE v.bug_id=b.id AND v.user_id=?)'}[req.query.mine]);values.push(viewer.id);
  }
  const number=/^#?(\d{1,9})$/.exec(search);
  if(number){base.push("(b.id=? OR b.title LIKE ? ESCAPE '\\')");values.push(Number(number[1]),like(number[1]))}
  else for(const word of search.split(' ').filter(Boolean).slice(0,8)){base.push("(b.title LIKE ? ESCAPE '\\' OR b.steps LIKE ? ESCAPE '\\' OR b.expected LIKE ? ESCAPE '\\' OR b.actual LIKE ? ESCAPE '\\')");values.push(...Array(4).fill(like(word)))}
  const from=`FROM bug_reports b WHERE ${base.join(' AND ')}`,quoted=ids=>ids.map(id=>`'${id}'`).join(',');
  const counts=db.prepare(`SELECT SUM(b.status IN (${quoted(OPEN_BUG_STATUSES)})) AS open,COUNT(*) AS total ${from}`).get(...values);
  const wanted=status==='all'?null:status==='open'?OPEN_BUG_STATUSES:status==='closed'?CLOSED_BUG_STATUSES:list(status).filter(bugStatus);
  // Only known ids reach the SQL text.
  const filter=wanted?` AND b.status IN (${quoted(wanted)})`:'';
  const total=db.prepare(`SELECT COUNT(*) AS n ${from}${filter}`).get(...values).n;
  // Hot: ten times the votes is worth a week of freshness.
  const order={new:'b.id DESC',top:'b.vote_count DESC,b.id DESC',active:'b.active_at DESC,b.id DESC'}[sort]||"(log10(max(b.vote_count,1))+unixepoch(b.created_at)/604800.0) DESC,b.id DESC";
  const rows=db.prepare(`SELECT b.* ${from}${filter} ORDER BY b.pinned DESC,${order} LIMIT ? OFFSET ?`).all(...values,BUG_LIMITS.pageSize,(page-1)*BUG_LIMITS.pageSize);
  res.json({bugs:rows.map(bug=>card(bug,viewer)),total,page,pages:Math.max(1,Math.ceil(total/BUG_LIMITS.pageSize)),counts:{open:counts.open||0,closed:counts.total-(counts.open||0),all:counts.total}});
 });

 // Reports that may describe the same problem, for the form.
 app.get('/api/bugs/similar',(req,res)=>{
  const common=new Set(['the','and','when','with','not','does','doesn','can','cannot','for','from','that','this','after','mooted','app','bug','work','working']);
  const words=[...new Set(oneLine(req.query.q).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(word=>word.length>2&&!common.has(word)))].slice(0,8);
  if(!words.length)return res.json({bugs:[]});
  const score=words.map(()=>"(title LIKE ? ESCAPE '\\')*2+(actual LIKE ? ESCAPE '\\')").join('+');
  const rows=db.prepare(`SELECT * FROM (SELECT *,${score} AS score FROM bug_reports WHERE removed_at='' AND status<>'duplicate') WHERE score>=? ORDER BY score DESC,vote_count DESC LIMIT 5`).all(...words.flatMap(word=>[like(word),like(word)]),words.length>1?3:2);
  res.json({bugs:rows.map(bug=>({id:bug.id,title:bug.title,status:bug.status,votes:bug.vote_count}))});
 });

 const eventView=event=>({id:event.id,bugId:event.bug_id,title:event.title,action:event.action,before:event.before_value,after:event.after_value,reason:event.reason,staff:Boolean(event.by_staff)&&!event.source,actor:event.source||person(event.actor_id).displayName,createdAt:event.created_at});
 app.get('/api/bugs/log',(req,res)=>{
  const page=pageOf(req.query.page),size=50;
  const rows=db.prepare("SELECT e.*,b.title FROM bug_events e JOIN bug_reports b ON b.id=e.bug_id WHERE e.by_staff=1 AND e.action<>'created' AND b.removed_at='' ORDER BY e.id DESC LIMIT ? OFFSET ?").all(size+1,(page-1)*size);
  res.json({events:rows.slice(0,size).map(eventView),page,more:rows.length>size});
 });

 // Updates on followed reports
 app.get('/api/bugs/updates',requireUser,(req,res)=>{
  const updates=db.prepare("SELECT n.id,n.bug_id AS bugId,b.title,n.message,n.read,n.created_at AS createdAt FROM bug_updates n JOIN bug_reports b ON b.id=n.bug_id WHERE n.user_id=? AND b.removed_at='' ORDER BY n.id DESC LIMIT 40").all(req.user.id);
  res.json({updates:updates.map(update=>({...update,read:Boolean(update.read)})),unread:db.prepare("SELECT COUNT(*) AS n FROM bug_updates n JOIN bug_reports b ON b.id=n.bug_id WHERE n.user_id=? AND n.read=0 AND b.removed_at=''").get(req.user.id).n});
 });
 app.post('/api/bugs/updates/read',requireUser,(req,res)=>{db.prepare('UPDATE bug_updates SET read=1 WHERE user_id=? AND read=0').run(req.user.id);res.status(204).end()});

 app.get('/api/bugs/files/:key',(req,res,next)=>{
  const file=files.find('bug',req.params.key),comment=file?.bug_comment_id?commentById.get(file.bug_comment_id):null,viewer=currentUser(req);
  const bug=file&&(file.bug_id||comment)?bugById.get(file.bug_id||comment.bug_id):null;
  if(!mayRead(bug,viewer)||(comment?.removed_by&&!isStaff(viewer)))return res.status(404).json({error:'File not found.'});
  files.send(res,file,next);
 });

 app.get('/api/bugs/:id',load,(req,res)=>{
  if(req.viewer)db.prepare('UPDATE bug_updates SET read=1 WHERE user_id=? AND bug_id=? AND read=0').run(req.viewer.id,req.bug.id);
  res.json({bug:detail(req.bug,req.viewer),comments:commentsFor(req.bug,req.viewer,String(req.query.sort||'top'),pageOf(req.query.page))});
 });
 app.get('/api/bugs/:id/history',load,(req,res)=>{
  const events=db.prepare('SELECT * FROM bug_events WHERE bug_id=? ORDER BY id DESC').all(req.bug.id).map(eventView);
  const revisions=db.prepare('SELECT * FROM bug_revisions WHERE bug_id=? ORDER BY id DESC LIMIT 50').all(req.bug.id).map(row=>({id:row.id,editor:person(row.editor_id).displayName,title:row.title,steps:row.steps,expected:row.expected,actual:row.actual,buildInfo:row.build_info,createdAt:row.created_at}));
  res.json({events,revisions});
 });

 // ---- Taking part

 app.post('/api/bugs/uploads',requireUser,participate,uploadLimit,files.uploadHandler('bug',uploader));
 app.delete('/api/bugs/uploads/:id',requireUser,files.discardHandler('bug',uploader));

 app.post('/api/bugs',requireUser,participate,(req,res)=>{
  const report=readReport(req.body);
  if(report.error)return res.status(400).json({error:report.error});
  const attachments=files.claimable('bug',req.body.files,{uploaderId:req.user.id},BUG_LIMITS.files);
  if(!attachments)return res.status(400).json({error:'One of your files could not be attached. Remove it and add it again.'});
  const id=db.transaction(()=>{
   const time=now(),bugId=Number(db.prepare('INSERT INTO bug_reports(author_id,title,steps,expected,actual,build_info,created_at,status_at,active_at) VALUES(?,?,?,?,?,?,?,?,?)').run(req.user.id,report.title,report.steps,report.expected,report.actual,report.buildInfo,time,time,time).lastInsertRowid);
   setLabels(bugId,'tag',report.tags);setLabels(bugId,'platform',report.platforms);
   files.attach(attachments,'bug_id',bugId);
   db.prepare('INSERT INTO bug_votes(bug_id,user_id,created_at) VALUES(?,?,?)').run(bugId,req.user.id,time);
   follow(bugId,req.user.id);record(bugId,req.user,'created');
   return bugId;
  })();
  res.status(201).json({bug:detail(bugById.get(id),req.user)});
 });

 app.patch('/api/bugs/:id',requireUser,participate,load,writable,(req,res)=>{
  const bug=req.bug;
  if(bug.author_id!==req.user.id)return res.status(403).json({error:'Only the person who reported this can edit it.'});
  const report=readReport(req.body);
  if(report.error)return res.status(400).json({error:report.error});
  const same=report.title===bug.title&&sections.every(key=>report[key]===bug[key])&&report.buildInfo===bug.build_info;
  db.transaction(()=>{
   if(!same){
    db.prepare('INSERT INTO bug_revisions(bug_id,editor_id,title,steps,expected,actual,build_info,created_at) VALUES(?,?,?,?,?,?,?,?)').run(bug.id,req.user.id,bug.title,bug.steps,bug.expected,bug.actual,bug.build_info,now());
    db.prepare('UPDATE bug_reports SET title=?,steps=?,expected=?,actual=?,build_info=?,edited_at=?,active_at=? WHERE id=?').run(report.title,report.steps,report.expected,report.actual,report.buildInfo,now(),now(),bug.id);
    record(bug.id,req.user,'edited');
    if(bug.status==='info')changeStatus(bug,'triage',req.user);
   }
   for(const [kind,key] of [['tag','tags'],['platform','platforms']]){
    const before=labels(bug.id,kind),after=[...report[key]].sort();
    if(before.join()!==after.join()){setLabels(bug.id,kind,after);record(bug.id,req.user,key,before.join(', '),after.join(', '))}
   }
  })();
  res.json({bug:detail(bugById.get(bug.id),req.user)});
 });

 app.put('/api/bugs/:id/vote',requireUser,participate,voteLimit,load,writable,(req,res)=>{
  if(req.body.on===true)db.prepare('INSERT OR IGNORE INTO bug_votes(bug_id,user_id,created_at) VALUES(?,?,?)').run(req.bug.id,req.user.id,now());
  else db.prepare('DELETE FROM bug_votes WHERE bug_id=? AND user_id=?').run(req.bug.id,req.user.id);
  res.json({votes:bugById.get(req.bug.id).vote_count,voted:req.body.on===true});
 });
 app.put('/api/bugs/:id/follow',requireUser,load,(req,res)=>{
  if(req.body.on===true)follow(req.bug.id,req.user.id);
  else db.prepare('DELETE FROM bug_follows WHERE bug_id=? AND user_id=?').run(req.bug.id,req.user.id);
  res.json({following:req.body.on===true});
 });
 // The reporter answers "is it fixed?".
 app.post('/api/bugs/:id/confirm',requireUser,participate,load,writable,(req,res)=>{
  if(req.bug.author_id!==req.user.id||req.bug.status!=='awaiting')return res.status(409).json({error:'This report isn’t waiting for your confirmation.'});
  if(typeof req.body.fixed!=='boolean')return res.status(400).json({error:'Choose whether it’s fixed.'});
  db.transaction(()=>changeStatus(req.bug,req.body.fixed?'fixed':'confirmed',req.user,req.body.fixed?'The reporter confirmed the fix.':'The reporter says it still happens.'))();
  res.json({bug:detail(bugById.get(req.bug.id),req.user)});
 });

 app.post('/api/bugs/:id/comments',requireUser,participate,load,writable,(req,res)=>{
  const body=text(req.body.body),bug=req.bug;
  if(body.length>BUG_LIMITS.comment)return res.status(400).json({error:`Keep comments under ${BUG_LIMITS.comment.toLocaleString('en-GB')} characters.`});
  if(!isStaff(req.user)&&db.prepare('SELECT COUNT(*) AS n FROM bug_comments WHERE author_id=? AND created_at>?').get(req.user.id,ago(36e5)).n>=BUG_LIMITS.commentsPerHour)return res.status(429).json({error:'You’re commenting very quickly. Take a short break and try again.'});
  const attachments=files.claimable('bug',req.body.files,{uploaderId:req.user.id},BUG_LIMITS.files);
  if(!attachments)return res.status(400).json({error:'One of your files could not be attached. Remove it and add it again.'});
  if(!body&&!attachments.length)return res.status(400).json({error:'Write a comment or add a file.'});
  let parent=null;
  if(req.body.parentId){
   parent=commentById.get(Number(req.body.parentId)||0);
   if(!parent||parent.bug_id!==bug.id||parent.removed_by)return res.status(400).json({error:'The comment you’re replying to is gone.'});
   if(parent.parent_id)parent=commentById.get(parent.parent_id);
  }
  const official=req.body.official===true&&isStaff(req.user)&&!parent;
  const id=db.transaction(()=>{
   const commentId=Number(db.prepare('INSERT INTO bug_comments(bug_id,parent_id,author_id,body,official,created_at) VALUES(?,?,?,?,?,?)').run(bug.id,parent?.id??null,req.user.id,body,Number(official),now()).lastInsertRowid);
   files.attach(attachments,'bug_comment_id',commentId);
   db.prepare('UPDATE bug_reports SET active_at=? WHERE id=?').run(now(),bug.id);
   follow(bug.id,req.user.id);
   tellFollowers(bug,req.user.id,official?'Mooted staff posted an official reply':`${req.user.display_name} commented`);
   // The reporter answering a question puts the report back in the triage queue.
   if(bug.status==='info'&&bug.author_id===req.user.id)changeStatus(bug,'triage',req.user);
   return commentId;
  })();
  res.status(201).json({id});
 });
 app.patch('/api/bugs/comments/:id',requireUser,participate,loadComment,writable,(req,res)=>{
  if(req.comment.author_id!==req.user.id)return res.status(403).json({error:'You can only edit your own comments.'});
  const body=text(req.body.body);
  if(!body)return res.status(400).json({error:'Write a comment.'});
  if(body.length>BUG_LIMITS.comment)return res.status(400).json({error:`Keep comments under ${BUG_LIMITS.comment.toLocaleString('en-GB')} characters.`});
  if(body!==req.comment.body)db.prepare('UPDATE bug_comments SET body=?,edited_at=? WHERE id=?').run(body,now(),req.comment.id);
  res.json({comment:commentView(commentById.get(req.comment.id),req.user)});
 });
 app.delete('/api/bugs/comments/:id',requireUser,loadComment,(req,res)=>{
  const {comment,bug}=req,own=comment.author_id===req.user.id;
  if(!own&&!isStaff(req.user))return res.status(403).json({error:'You can only delete your own comments.'});
  db.transaction(()=>{
   if(own){
    // The author's text and files are really gone; the row stays so replies keep their place.
    db.prepare("UPDATE bug_comments SET removed_by='author',body='',official=0 WHERE id=?").run(comment.id);
    db.prepare('DELETE FROM case_files WHERE bug_comment_id=?').run(comment.id);
   }else{
    db.prepare("UPDATE bug_comments SET removed_by='staff' WHERE id=?").run(comment.id);
    record(bug.id,req.user,'comment removed','','',oneLine(req.body.reason).slice(0,BUG_LIMITS.reason));
   }
   db.prepare("UPDATE bug_flags SET resolved_at=? WHERE comment_id=? AND resolved_at=''").run(now(),comment.id);
  })();
  res.status(204).end();
 });
 app.put('/api/bugs/comments/:id/vote',requireUser,participate,voteLimit,loadComment,writable,(req,res)=>{
  if(req.body.on===true)db.prepare('INSERT OR IGNORE INTO bug_comment_votes(comment_id,user_id) VALUES(?,?)').run(req.comment.id,req.user.id);
  else db.prepare('DELETE FROM bug_comment_votes WHERE comment_id=? AND user_id=?').run(req.comment.id,req.user.id);
  res.json({votes:commentById.get(req.comment.id).vote_count,voted:req.body.on===true});
 });

 app.post('/api/bugs/:id/flag',requireUser,participate,load,(req,res)=>{
  const reason=oneLine(req.body.reason),commentId=Number(req.body.commentId)||null;
  if(reason.length<3||reason.length>BUG_LIMITS.reason)return res.status(400).json({error:'Tell us what’s wrong with it.'});
  if(commentId&&commentById.get(commentId)?.bug_id!==req.bug.id)return res.status(404).json({error:'We couldn’t find that comment.'});
  if(db.prepare("SELECT 1 FROM bug_flags WHERE user_id=? AND bug_id=? AND comment_id IS ? AND resolved_at=''").get(req.user.id,req.bug.id,commentId))return res.status(204).end();
  if(db.prepare('SELECT COUNT(*) AS n FROM bug_flags WHERE user_id=? AND created_at>?').get(req.user.id,ago(864e5)).n>=BUG_LIMITS.flagsPerDay)return res.status(429).json({error:'You have sent many reports today. Try again tomorrow.'});
  db.prepare('INSERT INTO bug_flags(bug_id,comment_id,user_id,reason,created_at) VALUES(?,?,?,?,?)').run(req.bug.id,commentId,req.user.id,reason,now());
  res.status(204).end();
 });

 // ---- Staff

 app.get('/api/staff/bugs',requireUser,requireStaff,(req,res)=>{
  const counts=Object.fromEntries(BUG_STATUSES.map(status=>[status.id,0]));
  for(const row of db.prepare("SELECT status,COUNT(*) AS n FROM bug_reports WHERE removed_at='' GROUP BY status").all())counts[row.status]=row.n;
  const flags=db.prepare(`SELECT f.id,f.bug_id AS bugId,f.comment_id AS commentId,f.reason,f.created_at AS createdAt,b.title,c.body AS comment,u.display_name AS reporter FROM bug_flags f JOIN bug_reports b ON b.id=f.bug_id LEFT JOIN bug_comments c ON c.id=f.comment_id JOIN users u ON u.id=f.user_id WHERE f.resolved_at='' ORDER BY f.id LIMIT 100`).all();
  const status=bugStatus(String(req.query.status))?String(req.query.status):'triage',page=pageOf(req.query.page),removed=req.query.status==='removed';
  const where=removed?"removed_at<>''":"removed_at='' AND status=?",values=removed?[]:[status];
  const total=db.prepare(`SELECT COUNT(*) AS n FROM bug_reports WHERE ${where}`).get(...values).n;
  const rows=db.prepare(`SELECT * FROM bug_reports WHERE ${where} ORDER BY vote_count DESC,id LIMIT ? OFFSET ?`).all(...values,BUG_LIMITS.pageSize,(page-1)*BUG_LIMITS.pageSize);
  counts.removed=db.prepare("SELECT COUNT(*) AS n FROM bug_reports WHERE removed_at<>''").get().n;
  res.json({counts,flags,bugs:rows.map(bug=>card(bug,req.user)),total,page,pages:Math.max(1,Math.ceil(total/BUG_LIMITS.pageSize))});
 });
 app.post('/api/staff/bugs/flags/:id/resolve',requireUser,requireStaff,(req,res)=>{db.prepare("UPDATE bug_flags SET resolved_at=? WHERE id=? AND resolved_at=''").run(now(),Number(req.params.id)||0);res.status(204).end()});

 app.patch('/api/staff/bugs/:id',requireUser,requireStaff,load,(req,res)=>{
  const bug=req.bug,body=req.body,has=key=>Object.hasOwn(body,key),reason=oneLine(body.reason);
  if(reason.length>BUG_LIMITS.reason)return res.status(400).json({error:`Keep the reason under ${BUG_LIMITS.reason} characters.`});
  if(has('status')&&!bugStatus(body.status))return res.status(400).json({error:'Choose a valid status.'});
  if(has('priority')&&body.priority!==''&&!priorityIds.includes(body.priority))return res.status(400).json({error:'Choose a valid priority.'});
  for(const key of ['pinned','locked','removed'])if(has(key)&&typeof body[key]!=='boolean')return res.status(400).json({error:'Invalid request.'});
  const tags=has('tags')?pickLabels(body.tags,BUG_TAGS,BUG_LIMITS.tags):undefined,platforms=has('platforms')?pickLabels(body.platforms,platformIds,platformIds.length):undefined;
  if(tags===null)return res.status(400).json({error:`Choose up to ${BUG_LIMITS.tags} tags from the list.`});
  if(platforms===null)return res.status(400).json({error:'Choose valid platforms.'});
  if(body.removed===true&&!bug.removed_at&&reason.length<3)return res.status(400).json({error:'Give a reason for removing this report. The person who reported it will see it.'});
  let canonical=null;
  if(body.status==='duplicate'){
   canonical=bugById.get(Number(String(body.duplicateOf??'').replace(/^#/,''))||0);
   // Point at the original even when the chosen report is itself a duplicate.
   if(canonical?.duplicate_of)canonical=bugById.get(canonical.duplicate_of);
   if(!canonical||canonical.removed_at)return res.status(400).json({error:'Enter the number of the original report.'});
   if(canonical.id===bug.id)return res.status(400).json({error:'A report can’t be a duplicate of itself.'});
  }
  db.transaction(()=>{
   if(has('status')){
    changeStatus(bug,body.status,req.user,reason,canonical);
    if(canonical){
     // People who voted for or follow the duplicate now count towards the original, and so do its own duplicates.
     db.prepare('INSERT OR IGNORE INTO bug_votes(bug_id,user_id,created_at) SELECT ?,user_id,created_at FROM bug_votes WHERE bug_id=?').run(canonical.id,bug.id);
     db.prepare('INSERT OR IGNORE INTO bug_follows(bug_id,user_id) SELECT ?,user_id FROM bug_follows WHERE bug_id=?').run(canonical.id,bug.id);
     db.prepare('UPDATE bug_reports SET duplicate_of=? WHERE duplicate_of=?').run(canonical.id,bug.id);
    }
   }
   if(has('priority')&&body.priority!==bug.priority){db.prepare('UPDATE bug_reports SET priority=? WHERE id=?').run(body.priority,bug.id);record(bug.id,req.user,'priority',bug.priority||'none',body.priority||'none',has('status')?'':reason)}
   for(const [key,kind,next] of [['tags','tag',tags],['platforms','platform',platforms]])if(next){const before=labels(bug.id,kind),after=[...next].sort();if(before.join()!==after.join()){setLabels(bug.id,kind,after);record(bug.id,req.user,key,before.join(', '),after.join(', '))}}
   for(const key of ['pinned','locked'])if(has(key)&&body[key]!==Boolean(bug[key])){db.prepare(`UPDATE bug_reports SET ${key}=? WHERE id=?`).run(Number(body[key]),bug.id);record(bug.id,req.user,body[key]?key:'un'+key,'','',has('status')?'':reason)}
   if(has('removed')&&body.removed!==Boolean(bug.removed_at)){
    db.prepare('UPDATE bug_reports SET removed_at=?,removed_reason=? WHERE id=?').run(body.removed?now():'',body.removed?reason:'',bug.id);
    record(bug.id,req.user,body.removed?'removed':'restored','','',reason);
    if(body.removed)db.prepare("UPDATE bug_flags SET resolved_at=? WHERE bug_id=? AND resolved_at=''").run(now(),bug.id);
   }
  })();
  res.json({bug:detail(bugById.get(bug.id),req.user)});
 });
 return {sorts:BUG_SORTS};
}

// Staff deleting an account with its content (spam, abuse) takes its board posts too. Self-deleted accounts keep theirs,
// shown as "Deleted user", like messages elsewhere.
export function eraseBugContent(db,userId){
 if(!db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='bug_reports'").get())return;
 db.prepare('DELETE FROM bug_comments WHERE author_id=?').run(userId);
 db.prepare('DELETE FROM bug_reports WHERE author_id=?').run(userId);
}
