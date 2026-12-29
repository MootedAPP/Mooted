import {hasStaffAccess} from './admin-access.js';
import crypto from 'node:crypto';
import {reservedBotName} from './bot-usernames.js';
import fs from 'node:fs';
export function registerDeveloperRoutes({app,db,requireUser,iconUpload,compressIcon,onCreate=()=>{},onDelete=()=>{},onChange=()=>{},onReplaced=()=>{}}){
 db.exec(`CREATE TABLE IF NOT EXISTS developer_applications (
  id TEXT PRIMARY KEY,owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,description TEXT NOT NULL DEFAULT '',tags_json TEXT NOT NULL DEFAULT '[]',icon_url TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,deleted_at TEXT
 );CREATE INDEX IF NOT EXISTS developer_applications_owner ON developer_applications(owner_id,deleted_at);`);
 const serialize=row=>({id:row.id,name:row.name,description:row.description,tags:JSON.parse(row.tags_json),iconUrl:row.icon_url,createdAt:row.created_at,updatedAt:row.updated_at});
 const owned=(req,res,next)=>{const row=db.prepare('SELECT * FROM developer_applications WHERE id=? AND owner_id=? AND deleted_at IS NULL').get(String(req.params.id),req.user.id);if(!row)return res.status(404).json({error:'Application not found.'});req.developerApplication=row;next()};
 const validate=(body,user)=>{const name=String(body.name||'').trim(),description=String(body.description||''),tags=body.tags??[];if(name.length<2||name.length>100)return {error:'Application names must be between 2 and 100 characters.'};if(reservedBotName(name,{allowMooted:hasStaffAccess(user)}))return {error:'Choose a name that does not imitate Mooted or its staff.'};if(description.length>400)return {error:'Descriptions can contain up to 400 characters.'};if(!Array.isArray(tags)||tags.length>5||tags.some(tag=>typeof tag!=='string'||!tag.trim()||tag.trim().length>32))return {error:'Choose up to 5 tags, each between 1 and 32 characters.'};return {name,description,tags:[...new Set(tags.map(tag=>tag.trim()))]}};
 // The list also says whether each bot is online, verified and how many servers it is in. (The bot tables are made after this runs.)
 const botSummary=id=>{const row=db.prepare('SELECT b.last_seen,u.bot_verified,(SELECT COUNT(*) FROM bot_installations i WHERE i.application_id=b.application_id) AS servers FROM developer_bots b JOIN users u ON u.id=b.user_id WHERE b.application_id=?').get(id);return row?{online:Date.now()-row.last_seen<60000,verified:Boolean(row.bot_verified),servers:row.servers}:null};
 app.get('/api/developer/applications',requireUser,(req,res)=>res.json({applications:db.prepare('SELECT * FROM developer_applications WHERE owner_id=? AND deleted_at IS NULL ORDER BY created_at DESC,id DESC').all(req.user.id).map(row=>({...serialize(row),bot:botSummary(row.id)}))}));
 app.post('/api/developer/applications',requireUser,(req,res)=>{
  const values=validate(req.body,req.user);if(values.error)return res.status(400).json(values);
  if(db.prepare('SELECT COUNT(*) AS count FROM developer_applications WHERE owner_id=? AND deleted_at IS NULL').get(req.user.id).count>=50)return res.status(400).json({error:'You can create up to 50 applications.'});
  const id=crypto.randomBytes(12).toString('hex'),find=()=>db.prepare('SELECT * FROM developer_applications WHERE id=?').get(id);
  db.transaction(()=>{db.prepare('INSERT INTO developer_applications(id,owner_id,name,description,tags_json) VALUES(?,?,?,?,?)').run(id,req.user.id,values.name,values.description,JSON.stringify(values.tags));onCreate(find())})();
  res.status(201).json({application:{...serialize(find()),bot:botSummary(id)}});
 });
 app.get('/api/developer/applications/:id',requireUser,owned,(req,res)=>res.json({application:serialize(req.developerApplication)}));
 app.patch('/api/developer/applications/:id',requireUser,owned,(req,res)=>{const row=req.developerApplication,values=validate({name:row.name,description:row.description,tags:JSON.parse(row.tags_json),...req.body},req.user);if(values.error)return res.status(400).json(values);db.prepare('UPDATE developer_applications SET name=?,description=?,tags_json=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND owner_id=?').run(values.name,values.description,JSON.stringify(values.tags),row.id,req.user.id);onChange(row.id,row);res.json({application:serialize(db.prepare('SELECT * FROM developer_applications WHERE id=?').get(row.id))})});
 app.delete('/api/developer/applications/:id',requireUser,owned,(req,res)=>{onDelete(req.params.id);db.prepare('UPDATE developer_applications SET deleted_at=CURRENT_TIMESTAMP WHERE id=? AND owner_id=?').run(req.developerApplication.id,req.user.id);res.status(204).end()});
 app.post('/api/developer/applications/:id/icon',requireUser,owned,(req,res)=>iconUpload.single('icon')(req,res,async error=>{
  if(error||!req.file)return res.status(400).json({error:'Choose a PNG, JPG, WebP or GIF image up to 3 MB.'});
  try{const image=await compressIcon(req.file);db.prepare('UPDATE developer_applications SET icon_url=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND owner_id=?').run(`/community-uploads/${image.filename}`,req.developerApplication.id,req.user.id);onChange(req.params.id);onReplaced(req.developerApplication.icon_url);res.json({application:serialize(db.prepare('SELECT * FROM developer_applications WHERE id=?').get(req.developerApplication.id))})}catch{await fs.promises.rm(req.file.path,{force:true}).catch(()=>{});res.status(400).json({error:'That image could not be processed.'})}
 }));
}
