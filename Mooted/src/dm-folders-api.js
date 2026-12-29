// Where each person's direct message folders are kept. Only they can see them.
import {normaliseDmFolders} from './dm-folders.js';

export function registerDmFolders({app,db,requireUser,notifyUsers}){
 db.exec('CREATE TABLE IF NOT EXISTS user_dm_folders (user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,folders_json TEXT NOT NULL)');
 const read=db.prepare('SELECT folders_json FROM user_dm_folders WHERE user_id=?'),mine=db.prepare("SELECT conversation_id AS id FROM direct_conversation_members WHERE user_id=? AND request_state='accepted'");
 const write=db.prepare('INSERT INTO user_dm_folders(user_id,folders_json) VALUES(?,?) ON CONFLICT(user_id) DO UPDATE SET folders_json=excluded.folders_json');
 app.put('/api/me/dm-folders',requireUser,(req,res)=>{
  const sent=req.body?.folders;
  if(!Array.isArray(sent)||sent.length>100)return res.status(400).json({error:'Choose valid folders.'});
  const folders=normaliseDmFolders(sent,mine.all(req.user.id).map(row=>row.id));
  write.run(req.user.id,JSON.stringify(folders));
  notifyUsers([req.user.id],{type:'dms-updated'});
  res.json({folders});
 });
 return userId=>{const row=read.get(userId);if(!row)return [];try{return JSON.parse(row.folders_json)}catch{return []}};
}
