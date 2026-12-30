// The moderator application: a draft saved as you go, a quiz marked here, practice cases, written answers and the staff review.
import crypto from 'node:crypto';
import {ACTIONS,EXPERIENCE,HOURS,RULES,STEPS,WRITTEN,missing} from './moderator-shared.js';
import {CASES,QUIZ} from './moderator-questions.js';

const HOUR=36e5,DAY=24*HOUR,PAGE=25;
const TABLE=`CREATE TABLE IF NOT EXISTS moderator_applications(id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','pending','question','accepted','declined','withdrawn')),data TEXT NOT NULL DEFAULT '{}',dealt TEXT NOT NULL DEFAULT '{}',score INTEGER NOT NULL DEFAULT 0,reviewed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL,sent_at INTEGER,decided_at INTEGER);
 CREATE INDEX IF NOT EXISTS moderator_applications_user ON moderator_applications(user_id,id);
 CREATE UNIQUE INDEX IF NOT EXISTS moderator_applications_open ON moderator_applications(user_id) WHERE status IN ('draft','pending','question');
 CREATE INDEX IF NOT EXISTS moderator_applications_queue ON moderator_applications(status,sent_at);
 CREATE TABLE IF NOT EXISTS moderator_application_messages(id INTEGER PRIMARY KEY AUTOINCREMENT,application_id INTEGER NOT NULL REFERENCES moderator_applications(id) ON DELETE CASCADE,kind TEXT NOT NULL CHECK(kind IN ('staff','user','note')),author_id INTEGER REFERENCES users(id) ON DELETE SET NULL,body TEXT NOT NULL,created_at INTEGER NOT NULL);
 CREATE INDEX IF NOT EXISTS moderator_application_messages_of ON moderator_application_messages(application_id,id);
 CREATE TABLE IF NOT EXISTS moderator_application_door(id INTEGER PRIMARY KEY CHECK(id=1),closed INTEGER NOT NULL)`;
const shuffle=list=>{const out=[...list];for(let at=out.length-1;at>0;at--){const other=crypto.randomInt(at+1);[out[at],out[other]]=[out[other],out[at]]}return out};
const text=(value,max)=>typeof value==='string'?value.replace(/\r\n/g,'\n').slice(0,max):'';
const pick=(value,choices)=>choices.some(([id])=>id===value)?value:'';
const quizOf=id=>QUIZ.find(item=>item.id===id),caseOf=id=>CASES.find(item=>item.id===id);
const iso=value=>value?new Date(value).toISOString():null;

export function installModeratorApplications(db){db.exec(TABLE)}

export function registerModeratorApplications({app,db,requireUser,requireStaff,isAdmin,badgesOf,giveBadge,moderationFor,send,siteOrigin,now=Date.now}){
 installModeratorApplications(db);
 const latest=db.prepare("SELECT * FROM moderator_applications WHERE user_id=? AND status<>'withdrawn' ORDER BY id DESC LIMIT 1");
 const byId=db.prepare('SELECT * FROM moderator_applications WHERE id=?');
 const saveData=db.prepare("UPDATE moderator_applications SET data=?,dealt=?,score=?,updated_at=? WHERE id=? AND status='draft'");
 const thread=db.prepare('SELECT m.*,u.display_name AS name,u.avatar_url AS avatarUrl FROM moderator_application_messages m LEFT JOIN users u ON u.id=m.author_id WHERE m.application_id=? ORDER BY m.id');
 const addMessage=db.prepare('INSERT INTO moderator_application_messages(application_id,kind,author_id,body,created_at) VALUES(?,?,?,?,?)');
 const read=row=>row&&{...row,data:JSON.parse(row.data),dealt:JSON.parse(row.dealt)};
 const tell=(id,message)=>{try{send(id,message)}catch(error){console.error('Moderator application notice failed:',error.code||error.message)}};
 const page=`${siteOrigin}/moderators`;
 // Staff can close applications. Drafts are kept, and what was already sent can still be reviewed.
 const isClosed=()=>Boolean(db.prepare('SELECT closed FROM moderator_application_door WHERE id=1').pluck().get()),CLOSED='Applications are closed right now.';

 // Why somebody can't start right now, or ''. Withdrawing or starting again doesn't get around a wait.
 const standing=user=>{
  const declined=db.prepare("SELECT MAX(decided_at) FROM moderator_applications WHERE user_id=? AND status='declined'").pluck().get(user.id),again=declined?declined+RULES.reapplyDays*DAY:0;
  const limited=(moderationFor(user.id)?.status||'active')!=='active'||Object.values(moderationFor(user.id)?.restrictions||{}).some(Boolean);
  return {closed:isClosed(),goodStanding:!limited,reapplyAt:again>now()?iso(again):null};
 };
 const mayApply=state=>!state.closed&&state.goodStanding&&!state.reapplyAt;
 // The last failed quiz, whichever application it was in.
 const quizWait=userId=>{const at=db.prepare("SELECT MAX(json_extract(dealt,'$.failedAt')) FROM moderator_applications WHERE user_id=?").pluck().get(userId);return at&&at+RULES.quizRetryHours*HOUR>now()?at+RULES.quizRetryHours*HOUR:0};
 // Hands out a new quiz when there is none and the wait is over.
 const deal=row=>{
  if(row.status!=='draft'||row.dealt.quizPassed||row.dealt.quiz||quizWait(row.user_id))return row;
  const before=row.dealt.seen||[],fresh=shuffle(QUIZ.filter(item=>!before.includes(item.id))),rest=shuffle(QUIZ.filter(item=>before.includes(item.id)));
  row.dealt.quiz=shuffle([...fresh,...rest].slice(0,RULES.quizQuestions)).map(item=>({id:item.id,order:shuffle(item.options.map((_,index)=>index))}));
  row.data.quiz={};saveData.run(JSON.stringify(row.data),JSON.stringify(row.dealt),row.score,row.updated_at,row.id);return row;
 };
 const publicCase=id=>{const {title,about,messages}=caseOf(id);return {id,title,about,messages:messages.map(([key,name,body])=>({id:key,name,body}))}};
 const messagesFor=(row,staff)=>thread.all(row.id).filter(item=>staff||item.kind!=='note').map(item=>({id:item.id,kind:item.kind,body:item.body,createdAt:iso(item.created_at),author:staff?item.name||'Deleted user':item.kind==='staff'?'Mooted Staff':'You'}));
 const view=user=>{
  const state=standing(user),row=latest.get(user.id)?deal(read(latest.get(user.id))):null,wait=row?.status==='draft'&&!row.dealt.quizPassed?quizWait(user.id):0;
  return {badge:badgesOf(user.id).includes('moderator'),...state,mayApply:mayApply(state),application:row&&{
   id:row.id,status:row.status,data:row.data,sentAt:iso(row.sent_at),decidedAt:iso(row.decided_at),updatedAt:iso(row.updated_at),messages:row.status==='draft'?[]:messagesFor(row),
   quiz:{passed:Boolean(row.dealt.quizPassed),score:row.dealt.quizPassed?row.score:row.dealt.lastScore??null,retryAt:wait?iso(wait):null,questions:(row.status==='draft'&&!row.dealt.quizPassed&&row.dealt.quiz||[]).map(({id,order})=>{const item=quizOf(id);return {id,question:item.q,options:order.map(index=>item.options[index])}})},
   cases:row.dealt.cases.map(publicCase)}};
 };
 const reply=(req,res,status=200)=>res.status(status).set('Cache-Control','no-store').json(view(db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id)));
 const draft=(req,res)=>{const row=read(latest.get(req.user.id));if(row?.status==='draft')return row;res.status(409).json({error:'This application can’t be changed any more. Refresh the page.'});return null};

 app.get('/api/moderator-application/open',(req,res)=>res.set('Cache-Control','no-store').json({closed:isClosed()}));
 app.get('/api/moderator-application',requireUser,(req,res)=>reply(req,res));
 app.post('/api/moderator-application',requireUser,(req,res)=>{
  const user=db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id),last=latest.get(user.id),state=standing(user);
  if(user.is_bot)return res.status(403).json({error:'Bots can’t apply.'});
  if(badgesOf(user.id).includes('moderator'))return res.status(409).json({error:'You already have the Verified Moderator badge.'});
  if(['draft','pending','question'].includes(last?.status))return reply(req,res);
  if(!mayApply(state))return res.status(403).json({error:state.closed?CLOSED:!state.goodStanding?'Your account has a restriction right now, so you can’t apply.':'You can’t apply again yet.'});
  const at=now();db.prepare('INSERT INTO moderator_applications(user_id,data,dealt,created_at,updated_at) VALUES(?,?,?,?,?)').run(user.id,'{}',JSON.stringify({cases:shuffle(CASES).slice(0,RULES.cases).map(item=>item.id)}),at,at);
  reply(req,res,201);
 });
 // Saves whichever parts are sent. Nothing has to be finished yet.
 app.patch('/api/moderator-application',requireUser,(req,res)=>{
  const row=draft(req,res);if(!row)return;const {about,quiz,cases,written}=req.body||{},data=row.data;
  if(about&&typeof about==='object')data.about={age:about.age===true,hours:pick(about.hours,HOURS),timezone:text(about.timezone,60),languages:text(about.languages,120),experience:pick(about.experience,EXPERIENCE),background:text(about.background,RULES.backgroundMax)};
  if(quiz&&typeof quiz==='object'&&!row.dealt.quizPassed)data.quiz=Object.fromEntries((row.dealt.quiz||[]).filter(({id})=>Number.isInteger(quiz[id])&&quiz[id]>=0&&quiz[id]<4).map(({id})=>[id,quiz[id]]));
  if(cases&&typeof cases==='object')data.cases=Object.fromEntries(row.dealt.cases.filter(id=>cases[id]&&typeof cases[id]==='object').map(id=>[id,{marked:caseOf(id).messages.map(([key])=>key).filter(key=>Array.isArray(cases[id].marked)&&cases[id].marked.includes(key)),action:pick(cases[id].action,ACTIONS),reason:text(cases[id].reason,RULES.reasonMax)}]));
  if(written&&typeof written==='object')data.written=Object.fromEntries(WRITTEN.map(([id])=>[id,text(written[id],RULES.writtenMax)]));
  saveData.run(JSON.stringify(data),JSON.stringify(row.dealt),row.score,now(),row.id);res.json({savedAt:iso(now())});
 });
 app.post('/api/moderator-application/quiz',requireUser,(req,res)=>{
  const row=draft(req,res);if(!row)return;const answers=req.body?.answers,{dealt}=row;
  if(dealt.quizPassed)return reply(req,res);
  if(!dealt.quiz||quizWait(req.user.id))return res.status(409).json({error:'You can’t take the quiz yet.'});
  if(!answers||typeof answers!=='object'||dealt.quiz.some(({id})=>!Number.isInteger(answers[id])||answers[id]<0||answers[id]>3))return res.status(400).json({error:'Answer every question first.'});
  // The right answer is always option 0 in moderator-questions.js.
  const wrong=dealt.quiz.filter(({id,order})=>order[answers[id]]!==0),score=dealt.quiz.length-wrong.length;
  dealt.tries=(dealt.tries||0)+1;
  if(score>=RULES.quizPass){dealt.quizPassed=true;dealt.missed=wrong.map(({id,order})=>[id,order[answers[id]]]);delete dealt.failedAt}
  else{dealt.failedAt=now();dealt.lastScore=score;dealt.seen=[...new Set([...(dealt.seen||[]),...dealt.quiz.map(item=>item.id)])].slice(-RULES.quizQuestions);dealt.quiz=null}
  row.data.quiz={};saveData.run(JSON.stringify(row.data),JSON.stringify(dealt),score,now(),row.id);reply(req,res);
 });
 app.post('/api/moderator-application/send',requireUser,(req,res)=>{
  const row=draft(req,res);if(!row)return;const state=standing(db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id));
  if(!state.goodStanding)return res.status(403).json({error:'Your account has a restriction right now, so you can’t apply.'});
  if(state.closed)return res.status(403).json({error:CLOSED+' Your answers are saved, so you can send them when we open again.'});
  for(const [step,label] of STEPS){const problem=missing(step,row.data,{quizPassed:row.dealt.quizPassed,cases:row.dealt.cases.map(id=>({id}))});if(problem)return res.status(400).json({error:`${label}: ${problem}`,step})}
  if(req.body?.agree!==true)return res.status(400).json({error:'Confirm that these are your own answers.',step:'send'});
  db.prepare("UPDATE moderator_applications SET status='pending',sent_at=?,updated_at=? WHERE id=? AND status='draft'").run(now(),now(),row.id);reply(req,res);
 });
 app.post('/api/moderator-application/reply',requireUser,(req,res)=>{
  const row=latest.get(req.user.id),body=text(req.body?.body,RULES.messageMax).trim();
  if(row?.status!=='question')return res.status(409).json({error:'There is no question to answer right now.'});
  if(!body)return res.status(400).json({error:'Write an answer first.'});
  db.transaction(()=>{addMessage.run(row.id,'user',req.user.id,body,now());db.prepare("UPDATE moderator_applications SET status='pending',updated_at=? WHERE id=?").run(now(),row.id)})();reply(req,res);
 });
 app.post('/api/moderator-application/withdraw',requireUser,(req,res)=>{
  const row=latest.get(req.user.id);if(!['pending','question'].includes(row?.status))return res.status(409).json({error:'There is no application to withdraw.'});
  db.prepare("UPDATE moderator_applications SET status='withdrawn',updated_at=? WHERE id=?").run(now(),row.id);reply(req,res);
 });

 // Staff. Drafts stay private to the person writing them.
 const base='/api/staff/moderator-applications',person=row=>({id:row.user_id,publicId:row.public_id,username:row.username,displayName:row.display_name,avatarUrl:row.avatar_url||'',createdAt:row.joined});
 const people='SELECT a.*,u.public_id,u.username,u.display_name,u.avatar_url,u.created_at AS joined,r.display_name AS reviewer FROM moderator_applications a JOIN users u ON u.id=a.user_id LEFT JOIN users r ON r.id=a.reviewed_by';
 const caseMatch=(id,answer)=>{const {bad,best}=caseOf(id),marked=answer?.marked||[];return {messages:marked.length===bad.length&&bad.every(key=>marked.includes(key)),action:best.includes(answer?.action)}};
 const marks=row=>row.dealt.cases.reduce((sum,id)=>{const match=caseMatch(id,row.data.cases?.[id]);return sum+Number(match.messages)+Number(match.action)},0);
 const summary=row=>({id:row.id,status:row.status,user:person(row),score:row.score,caseScore:marks(row),caseTotal:row.dealt.cases.length*2,hours:row.data.about?.hours,experience:row.data.about?.experience,sentAt:iso(row.sent_at),decidedAt:iso(row.decided_at),reviewer:row.reviewer||''});
 const staffView=id=>{
  const row=read(db.prepare(people+" WHERE a.id=? AND a.status NOT IN ('draft','withdrawn')").get(id));if(!row)return null;
  return {...summary(row),about:row.data.about,tries:row.dealt.tries||1,standing:moderationFor(row.user_id)?.status||'active',hasBadge:badgesOf(row.user_id).includes('moderator'),
   violations:db.prepare('SELECT COUNT(*) FROM account_violations WHERE user_id=?').pluck().get(row.user_id),earlier:db.prepare("SELECT COUNT(*) FROM moderator_applications WHERE user_id=? AND id<? AND status='declined'").pluck().get(row.user_id,row.id),
   missed:(row.dealt.missed||[]).map(([key,at])=>({question:quizOf(key)?.q,chose:quizOf(key)?.options[at],right:quizOf(key)?.options[0]})).filter(item=>item.question),
   cases:row.dealt.cases.map(key=>({...publicCase(key),bad:caseOf(key).bad,best:caseOf(key).best,guide:caseOf(key).guide,answer:row.data.cases[key],match:caseMatch(key,row.data.cases[key])})),
   written:WRITTEN.map(([key,question])=>({id:key,question,answer:row.data.written[key]})),messages:messagesFor(row,true)};
 };
 app.get(base,requireUser,requireStaff,(req,res)=>{
  const status=['pending','question','accepted','declined'].includes(req.query.status)?req.query.status:'pending',counts=Object.fromEntries(db.prepare('SELECT status,COUNT(*) AS n FROM moderator_applications GROUP BY status').all().map(row=>[row.status,row.n]));
  const pages=Math.max(1,Math.ceil((counts[status]||0)/PAGE)),at=Math.min(pages,Math.max(1,Number.parseInt(req.query.page,10)||1)),order=['accepted','declined'].includes(status)?'a.decided_at DESC,a.id DESC':'a.sent_at,a.id';
  res.json({applications:db.prepare(`${people} WHERE a.status=? ORDER BY ${order} LIMIT ? OFFSET ?`).all(status,PAGE,(at-1)*PAGE).map(row=>summary(read(row))),counts:{pending:counts.pending||0,question:counts.question||0,accepted:counts.accepted||0,declined:counts.declined||0},closed:isClosed(),page:at,pages});
 });
 app.patch(base,requireUser,requireStaff,(req,res)=>{
  if(typeof req.body?.closed!=='boolean')return res.status(400).json({error:'Choose open or closed.'});
  db.prepare('INSERT INTO moderator_application_door(id,closed) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET closed=excluded.closed').run(Number(req.body.closed));res.json({closed:isClosed()});
 });
 app.get(base+'/:id',requireUser,requireStaff,(req,res)=>{const found=staffView(Number(req.params.id));if(!found)return res.status(404).json({error:'That application was withdrawn or deleted.'});res.json({application:found})});
 // Open applications that somebody other than the applicant is reviewing.
 const reviewable=(req,res)=>{
  const row=byId.get(Number(req.params.id));
  if(!row||['draft','withdrawn'].includes(row.status)){res.status(404).json({error:'That application was withdrawn or deleted.'});return null}
  if(row.user_id===req.user.id&&!isAdmin(req.user)){res.status(403).json({error:'Someone else has to review your own application.'});return null}
  return row;
 };
 app.post(base+'/:id/messages',requireUser,requireStaff,(req,res)=>{
  const row=reviewable(req,res);if(!row)return;const body=text(req.body?.body,RULES.messageMax).trim(),note=req.body?.internal===true;
  if(!body)return res.status(400).json({error:note?'Write a note first.':'Write a question first.'});
  if(!note&&!['pending','question'].includes(row.status))return res.status(409).json({error:'This application already has a decision.'});
  db.transaction(()=>{addMessage.run(row.id,note?'note':'staff',req.user.id,body,now());if(!note)db.prepare("UPDATE moderator_applications SET status='question',updated_at=? WHERE id=?").run(now(),row.id)})();
  if(!note)tell(row.user_id,`We have a question about your **moderator application**. Read it and answer here: ${page}`);
  res.status(201).json({application:staffView(row.id)});
 });
 app.post(base+'/:id/decision',requireUser,requireStaff,(req,res)=>{
  const row=reviewable(req,res);if(!row)return;const status=req.body?.status,note=text(req.body?.note,RULES.messageMax).trim();
  if(!['accepted','declined'].includes(status))return res.status(400).json({error:'Choose accept or decline.'});
  if(status==='declined'&&!note)return res.status(400).json({error:'Tell them why, so they know what to work on.'});
  const done=db.transaction(()=>{
   if(!db.prepare("UPDATE moderator_applications SET status=?,reviewed_by=?,decided_at=?,updated_at=? WHERE id=? AND status IN ('pending','question')").run(status,req.user.id,now(),now(),row.id).changes)return false;
   if(note)addMessage.run(row.id,'staff',req.user.id,note,now());return true;
  })();
  if(!done)return res.status(409).json({error:'This application already has a decision.'});
  if(status==='accepted')giveBadge(row.user_id);
  tell(row.user_id,status==='accepted'?`Your **moderator application** was accepted. Welcome! The **Verified Moderator** badge is on your profile now.`:`We looked at your **moderator application** and it’s a no for now. You can see why, and when you can apply again, here: ${page}`);
  res.json({application:staffView(row.id)});
 });
}
