// Where each person's server folders are kept. The plain server order follows the folders, so every other list stays in step.
import {flatOrder,normaliseFolders} from './server-folders.js';

export function registerServerFolders({app,db,requireUser,saveOrder,notifyUsers}){
 db.exec('CREATE TABLE IF NOT EXISTS user_server_folders (user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,layout_json TEXT NOT NULL)');
 const read=db.prepare('SELECT layout_json FROM user_server_folders WHERE user_id=?'),mine=db.prepare('SELECT community_id AS id FROM community_members WHERE user_id=?');
 const write=db.prepare('INSERT INTO user_server_folders(user_id,layout_json) VALUES(?,?) ON CONFLICT(user_id) DO UPDATE SET layout_json=excluded.layout_json');
 app.put('/api/me/server-folders',requireUser,(req,res)=>{
  const sent=req.body?.layout;
  if(!Array.isArray(sent)||sent.length>1000)return res.status(400).json({error:'Choose a valid folder layout.'});
  const layout=normaliseFolders(sent,mine.all(req.user.id).map(row=>row.id));
  db.transaction(()=>{write.run(req.user.id,JSON.stringify(layout));flatOrder(layout).forEach((id,index)=>saveOrder.run(req.user.id,Number(id),index))})();
  notifyUsers([req.user.id],{type:'state-updated'});
  res.json({layout});
 });
 return userId=>{const row=read.get(userId);if(!row)return [];try{return JSON.parse(row.layout_json)}catch{return []}};
}
