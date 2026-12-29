export function createDmCalls(db,{cooldownMs=30000}={}) {
 db.exec(`CREATE TABLE IF NOT EXISTS direct_calls(id INTEGER PRIMARY KEY,conversation_id INTEGER NOT NULL REFERENCES direct_conversations(id) ON DELETE CASCADE,message_id INTEGER NOT NULL UNIQUE REFERENCES direct_messages(id) ON DELETE CASCADE,starter_id INTEGER NOT NULL REFERENCES users(id),started_at TEXT NOT NULL,ended_at TEXT,joined_json TEXT NOT NULL DEFAULT '[]');CREATE UNIQUE INDEX IF NOT EXISTS direct_call_active ON direct_calls(conversation_id) WHERE ended_at IS NULL;`);
 // Calls cannot survive a server restart because their peer connections have ended.
 db.prepare('UPDATE direct_calls SET ended_at=? WHERE ended_at IS NULL').run(new Date().toISOString());
 const active=id=>db.prepare('SELECT * FROM direct_calls WHERE conversation_id=? AND ended_at IS NULL').get(id);
 const join=db.transaction((id,userId)=>{
  let call=active(id);
  // A call restarted within the cooldown reopens the previous one: at most one "Started a call" message per conversation per 30 s.
  if(!call&&cooldownMs>0){const recent=db.prepare('SELECT * FROM direct_calls WHERE conversation_id=? AND ended_at IS NOT NULL ORDER BY id DESC LIMIT 1').get(id);if(recent&&Date.now()-Date.parse(recent.ended_at)<cooldownMs){db.prepare('UPDATE direct_calls SET ended_at=NULL WHERE id=?').run(recent.id);call={...recent,ended_at:null}}}
  if(!call){const time=new Date().toISOString(),message=db.prepare("INSERT INTO direct_messages(conversation_id,user_id,content) VALUES(?,?,'Started a call')").run(id,userId);const result=db.prepare('INSERT INTO direct_calls(conversation_id,message_id,starter_id,started_at,joined_json) VALUES(?,?,?,?,?)').run(id,Number(message.lastInsertRowid),userId,time,JSON.stringify([userId]));call=db.prepare('SELECT * FROM direct_calls WHERE id=?').get(Number(result.lastInsertRowid));db.prepare('UPDATE direct_conversations SET updated_at=CURRENT_TIMESTAMP WHERE id=?').run(id);db.prepare('UPDATE direct_conversation_members SET hidden=0 WHERE conversation_id=? AND user_id NOT IN (SELECT blocker_id FROM user_blocks WHERE blocked_id=?)').run(id,userId)}
  const joined=JSON.parse(call.joined_json);if(!joined.includes(userId)){joined.push(userId);db.prepare('UPDATE direct_calls SET joined_json=? WHERE id=?').run(JSON.stringify(joined),call.id);call.joined_json=JSON.stringify(joined)}return call;
 });
 const end=id=>{const call=active(id);if(!call)return null;db.prepare('UPDATE direct_calls SET ended_at=? WHERE id=?').run(new Date().toISOString(),call.id);return db.prepare('SELECT * FROM direct_calls WHERE id=?').get(call.id)};
 const forMessage=(messageId,userId)=>{const call=db.prepare('SELECT * FROM direct_calls WHERE message_id=?').get(messageId);return call?describeCall(call,userId):null};
 const forMessages=(messageIds,userId)=>{if(!messageIds.length)return new Map();const calls=db.prepare(`SELECT * FROM direct_calls WHERE message_id IN (${messageIds.map(()=>'?').join(',')})`).all(...messageIds);return new Map(calls.map(call=>[call.message_id,describeCall(call,userId)]))};
 return {active,join,end,forMessage,forMessages};
}
export function describeCall(call,userId){
 const joined=JSON.parse(call.joined_json),duration=Math.max(0,Math.floor((Date.parse(call.ended_at||new Date().toISOString())-Date.parse(call.started_at))/1000));
 return {id:call.id,conversationId:call.conversation_id,starterId:call.starter_id,startedAt:call.started_at,endedAt:call.ended_at,durationSeconds:duration,answered:joined.length>1,missed:!!call.ended_at&&!joined.includes(userId)&&call.starter_id!==userId};
}
export function registerDmCalls(app,{db,requireUser,dmMembership,canSend,calls,participants,notifyUsers,dmMemberIds,mayRing=()=>true}){
 // `ring` is false when this person does not take calls from whoever started it: they can still join from the chat.
 const snapshot=(id,userId)=>{const call=calls.active(id);return call?{...describeCall(call,userId),ring:call.starter_id===userId||mayRing(call.starter_id,userId),participants:participants(id)}:null};
 app.get('/api/dms/:id/call',requireUser,(req,res)=>{const id=Number(req.params.id);if(!dmMembership(id,req.user.id)||!canSend(id,req.user.id))return res.status(404).json({error:'Conversation not found.'});res.json({call:snapshot(id,req.user.id)})});
 app.get('/api/dm-calls/active',requireUser,(req,res)=>{const ids=db.prepare('SELECT c.conversation_id AS id FROM direct_calls c JOIN direct_conversation_members m ON m.conversation_id=c.conversation_id WHERE m.user_id=? AND c.ended_at IS NULL ORDER BY c.started_at DESC LIMIT 20').all(req.user.id);res.json({calls:ids.filter(row=>canSend(row.id,req.user.id)).map(row=>snapshot(row.id,req.user.id))})});
 app.use('/api/dm-messages/:id',requireUser,(req,res,next)=>{if(['PATCH','DELETE','PUT'].includes(req.method)&&calls.forMessage(Number(req.params.id),req.user.id))return res.status(403).json({error:'Call messages cannot be edited or deleted.'});next()});
 return id=>{for(const userId of dmMemberIds(id))notifyUsers([userId],{type:'dm-call-updated',conversationId:id,call:snapshot(id,userId)})};
}
