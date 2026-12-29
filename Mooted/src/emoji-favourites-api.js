import {normaliseEmojiFavourites} from './emoji-favourite-values.js';
export function registerEmojiFavourites({app,db,requireUser,notifyUsers}){
 db.exec(`CREATE TABLE IF NOT EXISTS emoji_favourites(user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,emoji_key TEXT NOT NULL,item_json TEXT NOT NULL,PRIMARY KEY(user_id,emoji_key))`);
 const list=id=>db.prepare('SELECT item_json FROM emoji_favourites WHERE user_id=? ORDER BY rowid').all(id).map(row=>JSON.parse(row.item_json));
 const notify=id=>notifyUsers([id],{type:'emoji-favourites-updated'});
 app.get('/api/emoji-favourites',requireUser,(req,res)=>res.json({userId:req.user.id,favourites:list(req.user.id)}));
 app.post('/api/emoji-favourites/import',requireUser,(req,res)=>{
  const items=normaliseEmojiFavourites(req.body.favourites);db.transaction(()=>{const insert=db.prepare('INSERT OR IGNORE INTO emoji_favourites(user_id,emoji_key,item_json) VALUES(?,?,?)');for(const item of items){if(list(req.user.id).length>=100)break;insert.run(req.user.id,item.key,JSON.stringify(item))}})();notify(req.user.id);res.json({favourites:list(req.user.id)});
 });
 app.put('/api/emoji-favourites/:key',requireUser,(req,res)=>{
  const item=normaliseEmojiFavourites([req.body.item])[0];if(!item||item.key!==req.params.key)return res.status(400).json({error:'Choose a valid emoji.'});
  if(list(req.user.id).length>=100&&!db.prepare('SELECT 1 FROM emoji_favourites WHERE user_id=? AND emoji_key=?').get(req.user.id,item.key))return res.status(400).json({error:'You can save up to 100 favourite emojis.'});
  db.prepare('INSERT INTO emoji_favourites(user_id,emoji_key,item_json) VALUES(?,?,?) ON CONFLICT(user_id,emoji_key) DO UPDATE SET item_json=excluded.item_json').run(req.user.id,item.key,JSON.stringify(item));notify(req.user.id);res.json({favourites:list(req.user.id)});
 });
 app.delete('/api/emoji-favourites/:key',requireUser,(req,res)=>{db.prepare('DELETE FROM emoji_favourites WHERE user_id=? AND emoji_key=?').run(req.user.id,req.params.key);notify(req.user.id);res.json({favourites:list(req.user.id)})});
}
