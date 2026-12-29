// Numbers and lookouts for the staff dashboard: statistics over time, unusual activity, the watch list, the team, and
// activity for one account or server. Only counts leave this file, never what anyone wrote.
import {hasStaffAccess,isMootedAdmin} from './admin-access.js';

const day=864e5,hourOf=text=>Date.parse(text.slice(0,10)+'T'+text.slice(11,13)+':00:00Z');
const periods={7:1,30:1,91:7,364:7}; // length in days: days per column
const sqlTime=ms=>new Date(ms).toISOString().slice(0,19).replace('T',' ');
const person=row=>({id:row.id,displayName:row.displayName,username:row.username,avatarUrl:row.avatarUrl||'',createdAt:row.createdAt});
const personFields='u.id,u.display_name AS displayName,u.username,u.avatar_url AS avatarUrl,u.created_at AS createdAt';
const middle=values=>{if(!values.length)return null;const sorted=values.sort((a,b)=>a-b),half=sorted.length>>1;return sorted.length%2?sorted[half]:(sorted[half-1]+sorted[half])/2};
export function deviceKind(agent){
 const text=String(agent||'');
 if(/iPhone|iPad/.test(text))return 'iPhone and iPad';if(/Android/.test(text))return 'Android';
 if(/Electron|Mooted\//.test(text))return 'Desktop app';
 return /Windows|Mac OS|Linux|CrOS/.test(text)?'Browser on a computer':'Something else';
}

export function registerStaffStatistics({app,db,requireUser,requireStaff}){
 db.exec(`CREATE TABLE IF NOT EXISTS staff_watched_accounts(user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,added_by INTEGER REFERENCES users(id) ON DELETE SET NULL,reason TEXT NOT NULL DEFAULT '',created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)`);
 const staff=[requireUser,requireStaff],all=(sql,...values)=>db.prepare(sql).all(...values),one=(sql,...values)=>db.prepare(sql).get(...values).n;
 // Reading months of messages takes a while, so each answer is shared for a few minutes.
 const kept=new Map(),share=(key,minutes,read)=>{const now=Date.now(),old=kept.get(key);if(old&&now-old.at<minutes*60000)return old.value;const value=read();kept.set(key,{at:now,value});return value};

 // Every message source as person + hour + count. Join messages written by Mooted itself are left out.
 const sources=[
  ['servers',"SELECT user_id AS userId,channel_id AS channelId,substr(created_at,1,13) AS hour,COUNT(*) AS n FROM community_messages WHERE created_at>=? AND system_json='' GROUP BY 1,2,3"],
  ['forums','SELECT p.user_id AS userId,p.channel_id AS channelId,substr(p.created_at,1,13) AS hour,COUNT(*) AS n FROM community_forum_posts p WHERE p.created_at>=? GROUP BY 1,2,3'],
  ['forums','SELECT r.user_id AS userId,p.channel_id AS channelId,substr(r.created_at,1,13) AS hour,COUNT(*) AS n FROM community_forum_replies r JOIN community_forum_posts p ON p.id=r.post_id WHERE r.created_at>=? GROUP BY 1,2,3'],
  ['direct','SELECT m.user_id AS userId,NULL AS channelId,substr(m.created_at,1,13) AS hour,COUNT(*) AS n FROM direct_messages m JOIN direct_conversations c ON c.id=m.conversation_id AND c.is_notes=0 WHERE m.created_at>=? AND m.user_id NOT IN (SELECT id FROM users WHERE bot_verified=2) GROUP BY 1,3'],
 ];
 const counted=[
  ['accounts','users','created_at','is_bot=0'],['communities','communities','created_at','1'],['joins','community_members','joined_at','user_id NOT IN (SELECT id FROM users WHERE is_bot=1)'],
  ['friendships','friendships','created_at','1'],['reports','reports','created_at','1'],['support','support_tickets','created_at','1'],['bugs','bug_reports','created_at','1'],
 ];
 function readStatistics(days){
  const size=periods[days],now=Date.now(),today=Math.floor(now/day)*day,start=today-(days-1)*day,earlier=start-days*day,sameMoment=now-days*day,columns=days/size;
  const series=Object.fromEntries(['messages','people',...counted.map(([key])=>key)].map(key=>[key,{values:Array(columns).fill(0),total:0,before:0}]));
  const place=time=>time>=start?Math.min(columns-1,Math.floor((time-start)/day/size)):time<=sameMoment?-1:null;
  const add=(key,time,n)=>{const at=place(time);if(at===null)return;if(at<0)series[key].before+=n;else{series[key].values[at]+=n;series[key].total+=n}};
  for(const [key,table,column,where] of counted)for(const row of all(`SELECT substr(${column},1,13) AS hour,COUNT(*) AS n FROM ${table} WHERE ${where} AND ${column}>=? GROUP BY 1`,sqlTime(earlier).slice(0,10)))add(key,hourOf(row.hour),row.n);

  const bots=new Set(all('SELECT id FROM users WHERE is_bot=1').map(row=>row.id)),channels=new Map(all('SELECT id,community_id AS communityId FROM community_channels').map(row=>[row.id,row.communityId]));
  const places={servers:0,direct:0,forums:0,bots:0},week=Array.from({length:7},()=>Array(24).fill(0)),posters=Array.from({length:columns},()=>new Set()),nowPeople=new Set(),pastPeople=new Set(),lastPost=new Map(),busy=new Map();
  for(const [source,sql] of sources)for(const row of db.prepare(sql).iterate(sqlTime(earlier).slice(0,10))){
   const time=hourOf(row.hour),at=place(time),bot=bots.has(row.userId);add('messages',time,row.n);
   if(!bot)lastPost.set(row.userId,Math.max(lastPost.get(row.userId)||0,time));
   if(at===null)continue;
   if(at<0){if(!bot)pastPeople.add(row.userId);continue}
   places[bot?'bots':source]+=row.n;
   if(bot)continue;
   nowPeople.add(row.userId);posters[at].add(row.userId);
   const date=new Date(time);week[date.getUTCDay()][date.getUTCHours()]+=row.n;
   const community=channels.get(row.channelId);if(community){const entry=busy.get(community)||{messages:0,people:new Set()};entry.messages+=row.n;entry.people.add(row.userId);busy.set(community,entry)}
  }
  series.people={values:posters.map(set=>set.size),total:nowPeople.size,before:pastPeople.size};

  // How new people get on: did they say anything, and were they still talking a week later?
  const joined=all('SELECT id,created_at AS at FROM users WHERE is_bot=0 AND deleted_at IS NULL AND created_at>=?',sqlTime(earlier).slice(0,10)).map(row=>({id:row.id,at:Date.parse(row.at.replace(' ','T').replace(/Z?$/,'Z'))}));
  const recent=joined.filter(row=>row.at>=start),settled=joined.filter(row=>row.at<=now-7*day);
  const newcomers={joined:recent.length,spoke:recent.filter(row=>lastPost.has(row.id)).length,settled:settled.length,stayed:settled.filter(row=>(lastPost.get(row.id)||0)>=row.at+7*day).length};

  const since=sqlTime(start),joins=new Map(all('SELECT community_id AS id,COUNT(*) AS n FROM community_members WHERE joined_at>=? GROUP BY 1',since).map(row=>[row.id,row.n]));
  const named=id=>db.prepare('SELECT id,name,icon_url AS iconUrl,(SELECT COUNT(*) FROM community_members m WHERE m.community_id=c.id) AS memberCount FROM communities c WHERE id=?').get(id);
  const top=(entries,value)=>entries.sort((a,b)=>b[1]-a[1]||a[0]-b[0]).slice(0,8).map(([id])=>({...named(id),messages:busy.get(id)?.messages||0,people:busy.get(id)?.people.size||0,joins:joins.get(id)||0})).filter(row=>row.id&&row[value]>0);

  const humans='FROM users u WHERE u.is_bot=0 AND u.deleted_at IS NULL',people=one('SELECT COUNT(*) AS n '+humans);
  const uses=[['Chose a profile picture',"u.avatar_url<>'' AND u.avatar_url NOT LIKE '/default-avatars/%'"],['Is in a server','EXISTS(SELECT 1 FROM community_members m WHERE m.user_id=u.id)'],['Has a friend','EXISTS(SELECT 1 FROM friendships f WHERE f.user_one_id=u.id OR f.user_two_id=u.id)'],['Confirmed their email',"COALESCE(u.email_verified_at,'')<>''"],['Two-factor sign-in','u.totp_enabled=1'],['Has a passkey','EXISTS(SELECT 1 FROM user_passkeys p WHERE p.user_id=u.id)'],['Connected GitHub','EXISTS(SELECT 1 FROM github_connections g WHERE g.user_id=u.id)'],['Mooted Plus',"EXISTS(SELECT 1 FROM user_subscriptions s WHERE s.user_id=u.id AND s.status='active' AND (s.ends_at IS NULL OR datetime(s.ends_at)>datetime('now')))"]]
   .map(([label,where])=>({label,value:one(`SELECT COUNT(*) AS n ${humans} AND ${where}`)})).sort((a,b)=>b.value-a.value);
  const devices=new Map();for(const row of all('SELECT user_agent AS agent,COUNT(*) AS n FROM sessions WHERE expires_at>? GROUP BY 1',new Date(now).toISOString())){const kind=deviceKind(row.agent);devices.set(kind,(devices.get(kind)||0)+row.n)}
  const hours=(sql,...values)=>middle(all(sql,...values).map(row=>Math.max(0,row.hours)));
  return {
   days,columnDays:size,updatedAt:new Date(now).toISOString(),dates:Array.from({length:columns},(_,index)=>new Date(start+index*size*day).toISOString().slice(0,10)),series,newcomers,week,people,uses,
   places:[['Servers','servers'],['Direct messages','direct'],['Forums','forums'],['Bots and webhooks','bots']].map(([label,key])=>({label,value:places[key]})),
   devices:[...devices].map(([label,value])=>({label,value})).sort((a,b)=>b.value-a.value),
   reportReasons:all('SELECT reason AS label,COUNT(*) AS value FROM reports WHERE created_at>=? GROUP BY 1 ORDER BY 2 DESC LIMIT 8',since),
   supportTopics:all('SELECT category AS label,COUNT(*) AS value FROM support_tickets WHERE created_at>=? GROUP BY 1 ORDER BY 2 DESC LIMIT 8',since),
   busiest:top([...busy].map(([id,entry])=>[id,entry.messages]),'messages'),growing:top([...joins],'joins'),
   help:{
    reportsClosed:one("SELECT COUNT(*) AS n FROM staff_report_work w JOIN reports r ON r.id=w.report_id WHERE r.status<>'open' AND w.handled_at>=?",since),
    reportHours:hours("SELECT (julianday(w.handled_at)-julianday(r.created_at))*24 AS hours FROM staff_report_work w JOIN reports r ON r.id=w.report_id WHERE r.status<>'open' AND w.handled_at>=?",since),
    supportAnswered:one("SELECT COUNT(DISTINCT ticket_id) AS n FROM support_messages WHERE kind='staff' AND created_at>=?",since),
    replyHours:hours("SELECT (julianday(MIN(m.created_at))-julianday(t.created_at))*24 AS hours FROM support_tickets t JOIN support_messages m ON m.ticket_id=t.id AND m.kind='staff' WHERE t.created_at>=? GROUP BY t.id",since),
    ratings:db.prepare('SELECT COUNT(*) AS count,AVG(rating) AS average FROM support_tickets WHERE rating IS NOT NULL AND rating>0 AND created_at>=?').get(since),
   },
  };
 }
 app.get('/api/staff/statistics',...staff,(req,res)=>{
  const days=Number(req.query.days)||30;if(!Object.hasOwn(periods,days))return res.status(400).json({error:'Choose one of the listed periods.'});
  res.json(share('statistics-'+days,days>30?10:3,()=>readStatistics(days)));
 });

 // Things worth a look. None of these is proof of anything, so nothing here acts on an account by itself.
 const readUnusual=()=>{
  const now=Date.now(),dayAgo=sqlTime(now-day),weekAgo=sqlTime(now-7*day),fortnight=sqlTime(now-15*day);
  const reported=all(`SELECT ${personFields},COUNT(DISTINCT r.reporter_id) AS count FROM reports r JOIN users u ON u.id=r.reported_user_id WHERE r.created_at>=? AND u.deleted_at IS NULL GROUP BY u.id HAVING count>=2 ORDER BY count DESC LIMIT 20`,weekAgo).map(row=>({...person(row),count:row.count}));
  const fresh=all(`SELECT ${personFields} FROM users u WHERE u.is_bot=0 AND u.deleted_at IS NULL AND u.created_at>=?`,weekAgo),byId=new Map(fresh.map(row=>[row.id,{...person(row),messages:0,conversations:0}]));
  if(byId.size){
   for(const row of all("SELECT user_id AS id,COUNT(*) AS n FROM community_messages WHERE created_at>=? AND system_json='' GROUP BY 1",dayAgo))if(byId.has(row.id))byId.get(row.id).messages+=row.n;
   for(const row of all('SELECT m.user_id AS id,COUNT(*) AS n,COUNT(DISTINCT m.conversation_id) AS conversations FROM direct_messages m JOIN direct_conversations c ON c.id=m.conversation_id AND c.is_notes=0 WHERE m.created_at>=? GROUP BY 1',dayAgo))if(byId.has(row.id)){const entry=byId.get(row.id);entry.messages+=row.n;entry.conversations=row.conversations}
  }
  const busyNew=[...byId.values()].filter(row=>row.messages>=150||row.conversations>=10).sort((a,b)=>b.conversations-a.conversations||b.messages-a.messages).slice(0,20);
  const surges=all('SELECT c.id,c.name,c.icon_url AS iconUrl,c.settings_json AS settings,SUM(m.joined_at>=?) AS today,SUM(m.joined_at<?) AS before FROM community_members m JOIN communities c ON c.id=m.community_id WHERE m.joined_at>=? GROUP BY c.id HAVING today>=15',dayAgo,dayAgo,fortnight)
   .filter(row=>row.today>=3*row.before/14).sort((a,b)=>b.today-a.today).slice(0,20).map(row=>({id:row.id,name:row.name,iconUrl:row.iconUrl,today:row.today,usual:Math.round(row.before/14),invitesPaused:JSON.parse(row.settings||'{}').invitesPaused===true}));
  const signUps={today:one('SELECT COUNT(*) AS n FROM users WHERE is_bot=0 AND created_at>=?',dayAgo),usual:Math.round(one('SELECT COUNT(*) AS n FROM users WHERE is_bot=0 AND created_at>=? AND created_at<?',fortnight,dayAgo)/14)};
  return {reported,busyNew,surges,signUps:{...signUps,high:signUps.today>=15&&signUps.today>=3*signUps.usual}};
 };
 const watched=()=>all(`SELECT ${personFields},w.reason,w.created_at AS addedAt,a.display_name AS addedBy FROM staff_watched_accounts w JOIN users u ON u.id=w.user_id LEFT JOIN users a ON a.id=w.added_by WHERE u.deleted_at IS NULL ORDER BY w.created_at DESC,w.user_id DESC`).map(row=>({...person(row),reason:row.reason,addedAt:row.addedAt,addedBy:row.addedBy}));
 app.get('/api/staff/unusual',...staff,(_req,res)=>res.json({...share('unusual',1,readUnusual),watched:watched()}));
 // The reason is sent as "text", which the permanent action log leaves out.
 app.put('/api/staff/users/:id/watch',...staff,(req,res)=>{
  const id=Number(req.params.id),text=String(req.body?.text||'').trim();
  if(!db.prepare('SELECT 1 FROM users WHERE id=? AND deleted_at IS NULL').get(id))return res.status(404).json({error:'Account not found.'});
  if(typeof req.body?.watching!=='boolean'||text.length>300)return res.status(400).json({error:'Reasons can be up to 300 characters.'});
  if(req.body.watching)db.prepare('INSERT INTO staff_watched_accounts(user_id,added_by,reason) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET reason=excluded.reason,added_by=excluded.added_by').run(id,req.user.id,text);
  else db.prepare('DELETE FROM staff_watched_accounts WHERE user_id=?').run(id);
  res.status(204).end();
 });

 app.get('/api/staff/team',...staff,(_req,res)=>{
  const since=sqlTime(Date.now()-30*day),members=all(`SELECT ${personFields},u.public_id,u.badges_json FROM users u WHERE u.is_bot=0 AND u.deleted_at IS NULL`).filter(hasStaffAccess);
  const tally=(sql,...values)=>new Map(all(sql,...values).map(row=>[row.id,row]));
  const actions=tally("SELECT actor_id AS id,COUNT(*) AS n,SUM(route='/api/staff/users/:id/moderation') AS decisions FROM platform_audit_log WHERE route GLOB '/api/staff/*' AND method<>'GET' AND status<400 AND created_at>=? GROUP BY 1",since),
   last=tally("SELECT actor_id AS id,MAX(created_at) AS at FROM platform_audit_log WHERE route GLOB '/api/staff/*' AND method<>'GET' AND status<400 GROUP BY 1"),
   reports=tally("SELECT w.handled_by AS id,COUNT(*) AS n FROM staff_report_work w JOIN reports r ON r.id=w.report_id WHERE r.status<>'open' AND w.handled_at>=? GROUP BY 1",since),answers=tally("SELECT author_id AS id,COUNT(*) AS n FROM support_messages WHERE kind='staff' AND created_at>=? GROUP BY 1",since),
   openReports=tally("SELECT w.assignee_id AS id,COUNT(*) AS n FROM staff_report_work w JOIN reports r ON r.id=w.report_id WHERE r.status='open' GROUP BY 1"),openSupport=tally("SELECT assignee_id AS id,COUNT(*) AS n FROM support_tickets WHERE status='open' GROUP BY 1");
  res.json({members:members.map(row=>({...person(row),admin:isMootedAdmin(row),actions:actions.get(row.id)?.n||0,decisions:actions.get(row.id)?.decisions||0,reports:reports.get(row.id)?.n||0,answers:answers.get(row.id)?.n||0,openReports:openReports.get(row.id)?.n||0,openSupport:openSupport.get(row.id)?.n||0,lastAt:last.get(row.id)?.at||null})).sort((a,b)=>b.actions-a.actions||a.displayName.localeCompare(b.displayName))});
 });

 const month=(rows)=>{const today=Math.floor(Date.now()/day)*day,days=Array.from({length:30},(_,index)=>({date:new Date(today-(29-index)*day).toISOString().slice(0,10),value:0})),byDate=new Map(days.map(item=>[item.date,item]));for(const row of rows){const item=byDate.get(row.date);if(item)item.value+=row.n}return days};
 const monthStart=()=>new Date(Math.floor(Date.now()/day)*day-29*day).toISOString().slice(0,10);
 app.get('/api/staff/users/:id/activity',...staff,(req,res)=>{
  const id=Number(req.params.id);if(!db.prepare('SELECT 1 FROM users WHERE id=?').get(id))return res.status(404).json({error:'Account not found.'});
  const servers=all("SELECT substr(created_at,1,10) AS date,COUNT(*) AS n FROM community_messages WHERE user_id=? AND system_json='' GROUP BY 1",id),direct=all('SELECT substr(m.created_at,1,10) AS date,COUNT(*) AS n FROM direct_messages m JOIN direct_conversations c ON c.id=m.conversation_id AND c.is_notes=0 WHERE m.user_id=? GROUP BY 1',id),forums=all('SELECT substr(created_at,1,10) AS date,COUNT(*) AS n FROM community_forum_posts WHERE user_id=? GROUP BY 1 UNION ALL SELECT substr(created_at,1,10),COUNT(*) FROM community_forum_replies WHERE user_id=? GROUP BY 1',id,id);
  const sum=rows=>rows.reduce((total,row)=>total+row.n,0),watch=db.prepare('SELECT w.reason,w.created_at AS addedAt,a.display_name AS addedBy FROM staff_watched_accounts w LEFT JOIN users a ON a.id=w.added_by WHERE w.user_id=?').get(id);
  res.json({days:month([...servers,...direct,...forums]),servers:sum(servers),direct:sum(direct),forums:sum(forums),
   friends:one('SELECT COUNT(*) AS n FROM friendships WHERE user_one_id=? OR user_two_id=?',id,id),blockedBy:one('SELECT COUNT(*) AS n FROM user_blocks WHERE blocked_id=?',id),bannedFrom:one('SELECT COUNT(*) AS n FROM community_bans WHERE user_id=?',id),
   lastActiveAt:db.prepare('SELECT MAX(last_active_at) AS at FROM sessions WHERE user_id=?').get(id).at||null,watch:watch||null});
 });
 app.get('/api/staff/communities/:id/activity',...staff,(req,res)=>{
  const id=Number(req.params.id),community=db.prepare('SELECT settings_json AS settings FROM communities WHERE id=?').get(id);if(!community)return res.status(404).json({error:'Community not found.'});
  const from=monthStart(),inside='channel_id IN (SELECT id FROM community_channels WHERE community_id=?)';
  res.json({
   messages:month(all(`SELECT substr(created_at,1,10) AS date,COUNT(*) AS n FROM community_messages WHERE ${inside} AND created_at>=? AND system_json='' GROUP BY 1 UNION ALL SELECT substr(created_at,1,10),COUNT(*) FROM community_forum_posts WHERE ${inside} AND created_at>=? GROUP BY 1 UNION ALL SELECT substr(r.created_at,1,10),COUNT(*) FROM community_forum_replies r JOIN community_forum_posts p ON p.id=r.post_id WHERE p.${inside} AND r.created_at>=? GROUP BY 1`,id,from,id,from,id,from)),
   joins:month(all('SELECT substr(joined_at,1,10) AS date,COUNT(*) AS n FROM community_members WHERE community_id=? AND joined_at>=? GROUP BY 1',id,from)),
   people:one(`SELECT COUNT(DISTINCT m.user_id) AS n FROM community_messages m JOIN users u ON u.id=m.user_id AND u.is_bot=0 WHERE m.${inside} AND m.created_at>=? AND m.system_json=''`,id,from),
   bots:one('SELECT COUNT(*) AS n FROM community_members m JOIN users u ON u.id=m.user_id AND u.is_bot=1 WHERE m.community_id=?',id),roles:one('SELECT COUNT(*) AS n FROM community_roles WHERE community_id=?',id),bans:one('SELECT COUNT(*) AS n FROM community_bans WHERE community_id=?',id),
   invitesPaused:JSON.parse(community.settings||'{}').invitesPaused===true,
  });
 });
}
