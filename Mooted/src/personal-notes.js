// Personal notes: a direct conversation with one member, so every message feature (uploads, GIFs, stickers,
// voice messages, pins, search, replies, reactions, forwarding) works exactly as it does in a DM.
export const NOTES_NAME='Personal notes',NOTES_ICON='/personal-notes.svg';

export function registerPersonalNotes(app,{db,requireUser,notifyDm}){
 if(!db.prepare('PRAGMA table_info(direct_conversations)').all().some(column=>column.name==='is_notes'))
  db.exec('ALTER TABLE direct_conversations ADD COLUMN is_notes INTEGER NOT NULL DEFAULT 0');
 db.exec('CREATE UNIQUE INDEX IF NOT EXISTS direct_conversations_notes_owner ON direct_conversations(owner_id) WHERE is_notes=1');
 const find=db.prepare('SELECT id FROM direct_conversations WHERE owner_id=? AND is_notes=1');

 // Notes written before this version live in personal_notes. They move across once, keeping their date, picture, pin, reply and reactions.
 const moveOldNotes=(userId,conversationId)=>{
  const notes=db.prepare('SELECT * FROM personal_notes WHERE user_id=? ORDER BY created_at,id').all(userId);if(!notes.length)return 0;
  const insert=db.prepare(`INSERT INTO direct_messages(conversation_id,user_id,content,image_url,image_expires_at,pinned,created_at,updated_at,forwarded_author,forwarded_user_id) VALUES(?,?,?,?,?,?,?,?,?,?)`);
  const react=db.prepare('INSERT OR IGNORE INTO direct_message_reactions(message_id,user_id,emoji) VALUES(?,?,?)'),reply=db.prepare('UPDATE direct_messages SET reply_to_id=? WHERE id=?'),moved=new Map();
  for(const note of notes){
   const id=Number(insert.run(conversationId,userId,note.content||'',note.image_url||'',note.image_expires_at||'',note.pinned?1:0,note.created_at,note.content_updated_at||note.created_at,note.forwarded_author||'',note.forwarded_user_id??null).lastInsertRowid);
   moved.set(note.id,id);
   let reactions=[];try{reactions=JSON.parse(note.reactions_json||'[]')}catch{}
   if(Array.isArray(reactions))for(const emoji of reactions)if(typeof emoji==='string'&&emoji)react.run(id,userId,emoji);
  }
  for(const note of notes)if(moved.has(note.reply_to_id))reply.run(moved.get(note.reply_to_id),moved.get(note.id));
  db.prepare('DELETE FROM personal_notes WHERE user_id=?').run(userId);
  return notes.length;
 };
 const open=db.transaction(userId=>{
  let id=find.get(userId)?.id;const created=!id;
  if(created){
   id=Number(db.prepare('INSERT INTO direct_conversations(name,avatar_url,owner_id,is_group,is_notes) VALUES(?,?,?,0,1)').run(NOTES_NAME,NOTES_ICON,userId).lastInsertRowid);
   db.prepare('INSERT INTO direct_conversation_members(conversation_id,user_id) VALUES(?,?)').run(id,userId);
  }
  const moved=moveOldNotes(userId,id);
  db.prepare('UPDATE direct_conversation_members SET hidden=0 WHERE conversation_id=? AND user_id=?').run(id,userId);
  return {id,created,changed:created||moved>0};
 });
 app.post('/api/notes',requireUser,(req,res)=>{const {id,created,changed}=open.immediate(req.user.id);if(changed)notifyDm(id);res.status(created?201:200).json({id})});
 const flag=db.prepare('SELECT is_notes FROM direct_conversations WHERE id=?');
 return {is:id=>Boolean(flag.get(Number(id))?.is_notes)};
}

// Nobody else can read these, so they go with the account instead of being kept for the other person.
export function erasePersonalNotes(db,userId){
 if(!db.prepare('PRAGMA table_info(direct_conversations)').all().some(column=>column.name==='is_notes'))return;
 for(const {id} of db.prepare('SELECT id FROM direct_conversations WHERE owner_id=? AND is_notes=1').all(userId)){
  db.prepare('DELETE FROM reports WHERE direct_message_id IN (SELECT id FROM direct_messages WHERE conversation_id=?)').run(id);
  db.prepare('DELETE FROM direct_messages WHERE conversation_id=?').run(id);
  db.prepare('DELETE FROM direct_conversation_members WHERE conversation_id=?').run(id);
  db.prepare('DELETE FROM direct_conversations WHERE id=?').run(id);
 }
}
