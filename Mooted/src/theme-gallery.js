// Themes that members publish for everyone, browsed in Explore. A published theme is a copy: editing or deleting the
// saved original changes nothing until its owner updates or removes the published one.
import {validColourTheme,cleanColourTheme,colourPresets} from './colour-themes.js';
const PAGE=24,PER_PERSON=10;
// Two themes that look the same share this, whatever they are called and whoever made them.
const look=theme=>JSON.stringify([theme.colours.map(colour=>colour.toLowerCase()),theme.angle,theme.intensity,theme.appearance||'dark']);
const presetLooks=new Set(colourPresets.map(look));
export function registerThemeGallery({app,db,requireUser,requireStaff,hasPlus,isStaff,badName}){
 db.exec(`CREATE TABLE IF NOT EXISTS published_themes(
   id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
   source_id TEXT NOT NULL,name TEXT NOT NULL,theme_json TEXT NOT NULL,look TEXT NOT NULL UNIQUE,appearance TEXT NOT NULL,
   created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,UNIQUE(user_id,source_id));
  CREATE TABLE IF NOT EXISTS published_theme_uses(
   theme_id INTEGER NOT NULL REFERENCES published_themes(id) ON DELETE CASCADE,user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
   PRIMARY KEY(theme_id,user_id));`);
 const savedThemes=user=>{try{const list=JSON.parse(user.settings_json||'{}').customColourThemes;return Array.isArray(list)?list:[]}catch{return []}};
 const uses='(SELECT COUNT(*) FROM published_theme_uses used WHERE used.theme_id=t.id)';
 const view=(row,viewer)=>({id:row.id,theme:JSON.parse(row.theme_json),uses:row.uses,mine:row.user_id===viewer.id,createdAt:row.created_at,author:{id:row.user_id,username:row.username,displayName:row.display_name,avatarUrl:row.avatar_url}});

 app.get('/api/theme-gallery',requireUser,(req,res)=>{
  const query=String(req.query.q||'').trim().slice(0,40),offset=Math.min(5000,Math.max(0,Math.trunc(Number(req.query.offset))||0)),mine=req.query.show==='mine';
  const where=["u.disabled=0","u.deleted_at IS NULL","NOT EXISTS(SELECT 1 FROM user_moderation m WHERE m.user_id=u.id AND m.status IN ('banned','suspended'))",'NOT EXISTS(SELECT 1 FROM user_blocks b WHERE (b.blocker_id=? AND b.blocked_id=u.id) OR (b.blocked_id=? AND b.blocker_id=u.id))'],values=[req.user.id,req.user.id];
  if(mine){where.push('t.user_id=?');values.push(req.user.id)}
  if(['light','dark'].includes(req.query.show)){where.push('t.appearance=?');values.push(req.query.show)}
  if(query){const like='%'+query.replace(/[\\%_]/g,'\\$&')+'%';where.push("(t.name LIKE ? ESCAPE '\\' OR u.display_name LIKE ? ESCAPE '\\' OR u.username LIKE ? ESCAPE '\\')");values.push(like,like,like)}
  const rows=db.prepare(`SELECT t.*,${uses} AS uses,u.username,u.display_name,u.avatar_url FROM published_themes t JOIN users u ON u.id=t.user_id WHERE ${where.join(' AND ')} ORDER BY ${mine||req.query.show==='new'?'':'uses DESC,'}t.id DESC LIMIT ? OFFSET ?`).all(...values,PAGE+1,offset);
  res.json({themes:rows.slice(0,PAGE).map(row=>view(row,req.user)),hasMore:rows.length>PAGE,staff:Boolean(isStaff(req.user))});
 });
 app.get('/api/theme-gallery/mine',requireUser,(req,res)=>res.json({published:db.prepare('SELECT id,source_id AS sourceId,theme_json AS theme FROM published_themes WHERE user_id=?').all(req.user.id).map(row=>({...row,theme:JSON.parse(row.theme)}))}));

 // Publishes one of the member's own saved themes, or updates it when it is published already.
 app.post('/api/theme-gallery',requireUser,(req,res)=>{
  if(!hasPlus(req.user.id))return res.status(403).json({error:'Publishing themes is part of Mooted Plus.'});
  const saved=savedThemes(req.user).find(theme=>theme?.id===req.body?.themeId);
  if(!saved||!validColourTheme(saved))return res.status(404).json({error:'Save this theme before publishing it.'});
  if(saved.id.startsWith('explore-'))return res.status(400).json({error:'This theme came from Explore, so it’s already there.'});
  const theme=cleanColourTheme({...saved,appearance:saved.appearance||'dark'});
  if(badName(theme.name))return res.status(400).json({error:'Choose a different name for this theme.'});
  const key=look(theme),own=db.prepare('SELECT * FROM published_themes WHERE user_id=? AND source_id=?').get(req.user.id,theme.id),same=db.prepare('SELECT id FROM published_themes WHERE look=?').get(key);
  if(presetLooks.has(key)||same&&same.id!==own?.id)return res.status(409).json({error:'A theme with exactly these colours is already in Explore.'});
  if(own){db.prepare('UPDATE published_themes SET name=?,theme_json=?,look=?,appearance=? WHERE id=?').run(theme.name,JSON.stringify(theme),key,theme.appearance,own.id);return res.json({id:own.id})}
  if(db.prepare('SELECT COUNT(*) AS n FROM published_themes WHERE user_id=?').get(req.user.id).n>=PER_PERSON)return res.status(400).json({error:`You can publish up to ${PER_PERSON} themes. Remove one first.`});
  res.status(201).json({id:Number(db.prepare('INSERT INTO published_themes(user_id,source_id,name,theme_json,look,appearance) VALUES(?,?,?,?,?,?)').run(req.user.id,theme.id,theme.name,JSON.stringify(theme),key,theme.appearance).lastInsertRowid)});
 });
 // Counted once per member, and only once the theme really is in their saved themes.
 app.post('/api/theme-gallery/:id/use',requireUser,(req,res)=>{
  const row=db.prepare('SELECT id,user_id FROM published_themes WHERE id=?').get(Number(req.params.id));if(!row)return res.status(404).json({error:'This theme is no longer in Explore.'});
  if(row.user_id!==req.user.id&&savedThemes(req.user).some(theme=>theme?.id==='explore-'+row.id))db.prepare('INSERT OR IGNORE INTO published_theme_uses(theme_id,user_id) VALUES(?,?)').run(row.id,req.user.id);
  res.status(204).end();
 });
 app.delete('/api/theme-gallery/:id',requireUser,(req,res)=>{
  if(!db.prepare('DELETE FROM published_themes WHERE id=? AND user_id=?').run(Number(req.params.id),req.user.id).changes)return res.status(404).json({error:'This theme is no longer in Explore.'});
  res.status(204).end();
 });
 // Staff removals use a staff route, so they show up in the staff action log.
 app.delete('/api/staff/themes/:id',requireUser,requireStaff,(req,res)=>{
  if(!db.prepare('DELETE FROM published_themes WHERE id=?').run(Number(req.params.id)).changes)return res.status(404).json({error:'This theme is no longer in Explore.'});
  res.status(204).end();
 });
}
