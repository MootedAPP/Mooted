// Polls in community text channels. Posting one needs sendMessages and the createPolls role permission.
// A poll is an ordinary channel message (content = the question) with a row in community_polls.
export const POLL_LIMITS={question:300,answer:55,minAnswers:2,maxAnswers:10};
export const POLL_DURATIONS=[1,4,8,24,72,168,336]; // hours

export function registerPolls({app,db,requireUser,can,denyPermission,denyRestricted,enforceAutomod,notifyCommunity,actions={}}){
 db.exec(`CREATE TABLE IF NOT EXISTS community_polls(
  message_id INTEGER PRIMARY KEY REFERENCES community_messages(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  answers_json TEXT NOT NULL,
  allow_multiple INTEGER NOT NULL DEFAULT 0,
  anonymous INTEGER NOT NULL DEFAULT 0,
  expires_at TEXT NOT NULL
 );
 CREATE TABLE IF NOT EXISTS community_poll_votes(
  message_id INTEGER NOT NULL REFERENCES community_polls(message_id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  answer INTEGER NOT NULL,
  voted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(message_id,user_id,answer)
 );`);

 if(!db.prepare('PRAGMA table_info(community_polls)').all().some(column=>column.name==='closed_notice'))db.exec('ALTER TABLE community_polls ADD COLUMN closed_notice INTEGER NOT NULL DEFAULT 0');
 const pollRow=db.prepare('SELECT message_id AS messageId,question,answers_json AS answersJson,allow_multiple AS allowMultiple,anonymous,expires_at AS expiresAt FROM community_polls WHERE message_id=?');
 const counts=db.prepare('SELECT answer,COUNT(*) AS count FROM community_poll_votes WHERE message_id=? GROUP BY answer');
 const voters=db.prepare('SELECT COUNT(DISTINCT user_id) AS count FROM community_poll_votes WHERE message_id=?');
 const mine=db.prepare('SELECT answer FROM community_poll_votes WHERE message_id=? AND user_id=?');
 // The card shows the first few faces per answer; GET /api/polls/:messageId/votes lists the rest.
 const named=db.prepare('SELECT answer,id,displayName,avatarUrl FROM (SELECT v.answer,u.id,u.display_name AS displayName,u.avatar_url AS avatarUrl,ROW_NUMBER() OVER (PARTITION BY v.answer ORDER BY v.voted_at,u.id) AS place FROM community_poll_votes v JOIN users u ON u.id=v.user_id WHERE v.message_id=?) WHERE place<=? ORDER BY answer,place');

 // The poll as one viewer sees it; null for ordinary messages.
 const pollFor=(messageId,userId)=>{
  const row=pollRow.get(messageId);if(!row)return null;
  const answers=JSON.parse(row.answersJson),tally=new Map(counts.all(messageId).map(item=>[item.answer,item.count]));
  const people=row.anonymous?null:named.all(messageId,3);
  return {question:row.question,allowMultiple:Boolean(row.allowMultiple),anonymous:Boolean(row.anonymous),expiresAt:row.expiresAt,ended:Date.parse(row.expiresAt)<=Date.now(),
   totalVoters:voters.get(messageId).count,myVotes:mine.all(messageId,userId).map(item=>item.answer),
   answers:answers.map((answer,index)=>({...answer,votes:tally.get(index)||0,voters:people?people.filter(person=>person.answer===index).map(({answer:_,...person})=>person):undefined}))};
 };

 // When a poll ends (time runs out or someone ends it), post one "poll has closed" notice in its channel.
 const dueToClose=db.prepare("SELECT p.message_id AS messageId,p.question,p.answers_json AS answersJson,cm.user_id AS userId,cm.channel_id AS channelId,ch.community_id AS communityId FROM community_polls p JOIN community_messages cm ON cm.id=p.message_id JOIN community_channels ch ON ch.id=cm.channel_id WHERE p.closed_notice=0 AND p.expires_at<=? LIMIT 50");
 const closeDuePolls=()=>{
  const due=dueToClose.all(new Date().toISOString());
  for(const poll of due){
   const answers=JSON.parse(poll.answersJson),tally=new Map(counts.all(poll.messageId).map(item=>[item.answer,item.count])),total=voters.get(poll.messageId).count; // people, so a multiple-answer poll reads the same here as on its card
   const best=Math.max(0,...tally.values()),leaders=answers.map((answer,index)=>({...answer,index,votes:tally.get(index)||0})).filter(answer=>best>0&&answer.votes===best);
   const winner=leaders.length===1?{text:leaders[0].text,emoji:leaders[0].emoji||'',index:leaders[0].index,percent:Math.round(best/total*100)}:null;
   const system={type:'poll-closed',pollId:poll.messageId,question:poll.question,winner,tie:leaders.length>1,totalVotes:total};
   db.transaction(()=>{
    db.prepare('UPDATE community_polls SET closed_notice=1 WHERE message_id=?').run(poll.messageId);
    db.prepare("INSERT INTO community_messages(channel_id,user_id,content,system_json,allowed_mentions_json) VALUES(?,?,?,?,'[]')").run(poll.channelId,poll.userId,`Poll closed: ${poll.question}`,JSON.stringify(system));
   })();
   notifyCommunity(poll.communityId,{type:'community-messages-updated',communityId:poll.communityId,channelId:poll.channelId});
  }
 };
 setInterval(()=>{try{closeDuePolls()}catch(error){console.warn('Could not close polls',error.message)}},20000).unref();
 const pollMessage=id=>db.prepare('SELECT cm.id,cm.user_id AS userId,cm.channel_id AS channelId,ch.community_id AS communityId FROM community_polls p JOIN community_messages cm ON cm.id=p.message_id JOIN community_channels ch ON ch.id=cm.channel_id WHERE p.message_id=?').get(Number(id));
 const member=(communityId,userId)=>db.prepare('SELECT 1 FROM community_members WHERE community_id=? AND user_id=?').get(communityId,userId);
 const visiblePoll=req=>{const message=pollMessage(req.params.messageId);return message&&member(message.communityId,req.user.id)&&can(message.communityId,req.user.id,'viewChannel',message.channelId)&&can(message.communityId,req.user.id,'readHistory',message.channelId)?message:null};
 const changed=message=>notifyCommunity(message.communityId,{type:'community-messages-updated',communityId:message.communityId,channelId:message.channelId});

 app.post('/api/channels/:id/polls',requireUser,actions.createPoll=(req,res)=>{
  if(denyRestricted(req,res,'messaging'))return;
  const channel=db.prepare('SELECT ch.* FROM community_channels ch JOIN community_members m ON m.community_id=ch.community_id WHERE ch.id=? AND m.user_id=?').get(Number(req.params.id),req.user.id);
  if(!channel||channel.kind!=='text'||!can(channel.community_id,req.user.id,'sendMessages',channel.id))return denyPermission(res,'sendMessages');
  if(!can(channel.community_id,req.user.id,'createPolls',channel.id))return denyPermission(res,'createPolls');
  const question=String(req.body.question||'').trim();
  if(!question)return res.status(400).json({error:'Write a question.'});
  if(question.length>POLL_LIMITS.question)return res.status(400).json({error:`Keep the question under ${POLL_LIMITS.question} characters.`});
  const answers=(Array.isArray(req.body.answers)?req.body.answers:[]).map(answer=>({text:String(answer?.text??answer??'').trim(),emoji:typeof answer?.emoji==='string'?answer.emoji.slice(0,16):''})).filter(answer=>answer.text);
  if(answers.length<POLL_LIMITS.minAnswers)return res.status(400).json({error:'Add at least two answers.'});
  if(answers.length>POLL_LIMITS.maxAnswers)return res.status(400).json({error:`A poll can have up to ${POLL_LIMITS.maxAnswers} answers.`});
  if(answers.some(answer=>answer.text.length>POLL_LIMITS.answer))return res.status(400).json({error:`Keep each answer under ${POLL_LIMITS.answer} characters.`});
  const hours=Number(req.body.durationHours);
  if(!POLL_DURATIONS.includes(hours))return res.status(400).json({error:'Choose a poll duration.'});
  if(enforceAutomod(res,{communityId:channel.community_id,userId:req.user.id,channelId:channel.id,content:[question,...answers.map(answer=>answer.text)].join('\n')}))return;
  const expiresAt=new Date(Date.now()+hours*3600000).toISOString();
  const messageId=db.transaction(()=>{
   const result=db.prepare("INSERT INTO community_messages (channel_id,user_id,content,image_url,image_expires_at) VALUES (?,?,?,'','')").run(channel.id,req.user.id,question);
   const id=Number(result.lastInsertRowid);
   db.prepare('INSERT INTO community_polls(message_id,question,answers_json,allow_multiple,anonymous,expires_at) VALUES(?,?,?,?,?,?)').run(id,question,JSON.stringify(answers),Number(Boolean(req.body.allowMultiple)),Number(Boolean(req.body.anonymous)),expiresAt);
   return id;
  })();
  notifyCommunity(channel.community_id,{type:'community-messages-updated',communityId:channel.community_id,channelId:channel.id,clientMessageId:String(req.body.clientMessageId||'').slice(0,80)});
  res.status(201).json({id:messageId,poll:pollFor(messageId,req.user.id)});
 });

 // Everyone who voted, by answer. Anonymous polls never return names.
 app.get('/api/polls/:messageId/votes',requireUser,(req,res)=>{
  const message=visiblePoll(req);
  if(!message)return res.status(404).json({error:'Poll not found.'});
  const poll=pollFor(message.id,req.user.id);
  if(poll.anonymous)return res.status(403).json({error:'Votes on this poll are anonymous.'});
  const answers=poll.answers.map(({text,emoji,votes})=>({text,emoji,votes,voters:[]}));
  for(const {answer,...person} of named.all(message.id,200))answers[answer]?.voters.push(person);
  res.json({answers});
 });

 // Replace your votes. An empty list removes your vote.
 app.put('/api/polls/:messageId/votes',requireUser,(req,res)=>{
  const message=visiblePoll(req);
  if(!message)return res.status(404).json({error:'Poll not found.'});
  const poll=pollRow.get(message.id),answers=JSON.parse(poll.answersJson);
  if(Date.parse(poll.expiresAt)<=Date.now())return res.status(409).json({error:'This poll has ended.'});
  const picked=[...new Set((Array.isArray(req.body.answers)?req.body.answers:[]).map(Number))].filter(index=>Number.isInteger(index)&&index>=0&&index<answers.length);
  if(!poll.allowMultiple&&picked.length>1)return res.status(400).json({error:'Pick one answer.'});
  db.transaction(()=>{
   db.prepare('DELETE FROM community_poll_votes WHERE message_id=? AND user_id=?').run(message.id,req.user.id);
   const insert=db.prepare('INSERT INTO community_poll_votes(message_id,user_id,answer) VALUES(?,?,?)');
   for(const index of picked)insert.run(message.id,req.user.id,index);
  })();
  changed(message);
  res.json({poll:pollFor(message.id,req.user.id)});
 });

 // The author, or anyone who can manage messages, can end a poll early.
 app.post('/api/polls/:messageId/end',requireUser,actions.endPoll=(req,res)=>{
  const message=pollMessage(req.params.messageId);
  if(!message||!member(message.communityId,req.user.id))return res.status(404).json({error:'Poll not found.'});
  if(message.userId!==req.user.id&&!can(message.communityId,req.user.id,'manageMessages',message.channelId))return denyPermission(res,'manageMessages');
  db.prepare('UPDATE community_polls SET expires_at=? WHERE message_id=? AND expires_at>?').run(new Date().toISOString(),message.id,new Date().toISOString());
  closeDuePolls();
  changed(message);
  res.json({poll:pollFor(message.id,req.user.id)});
 });

 return {pollFor};
}
