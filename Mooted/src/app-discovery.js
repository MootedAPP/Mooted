import fs from 'node:fs';
import {cleanAppLinks,cleanSourceUrl} from './app-links.js';
export function registerAppDiscovery({app,db,requireUser,imageUpload,compressImage}){
 const columns=new Set(db.prepare('PRAGMA table_info(developer_bots)').all().map(c=>c.name));
 if(!columns.has('discovery_enabled'))db.exec('ALTER TABLE developer_bots ADD COLUMN discovery_enabled INTEGER NOT NULL DEFAULT 0');
 if(!columns.has('discovery_json'))db.exec("ALTER TABLE developer_bots ADD COLUMN discovery_json TEXT NOT NULL DEFAULT '{}'");
 const owned=(req,res,next)=>{const bot=db.prepare('SELECT b.*,u.bot_verified,a.description,a.tags_json FROM developer_bots b JOIN developer_applications a ON a.id=b.application_id JOIN users u ON u.id=b.user_id WHERE a.id=? AND a.owner_id=? AND a.deleted_at IS NULL').get(req.params.id,req.user.id);if(!bot)return res.status(404).json({error:'Create a bot for this application first.'});req.discoveryBot=bot;next()};
 const state=bot=>{const listing=JSON.parse(bot.discovery_json||'{}');return {...listing,showCreator:listing.showCreator!==false,links:listing.links||[],sourceUrl:listing.sourceUrl||'',enabled:!!bot.discovery_enabled,verified:!!bot.bot_verified,public:!!bot.public,description:listing.description??bot.description,tags:listing.tags??JSON.parse(bot.tags_json||'[]')}};
 app.get('/api/developer/applications/:id/discovery',requireUser,owned,(req,res)=>res.json(state(req.discoveryBot)));
 app.patch('/api/developer/applications/:id/discovery',requireUser,owned,(req,res)=>{
  if(req.body.enabled!==undefined&&typeof req.body.enabled!=='boolean')return res.status(400).json({error:'Choose whether to list this application.'});
  const bot=req.discoveryBot,listing=JSON.parse(bot.discovery_json||'{}');
  if(req.body.description!==undefined){if(typeof req.body.description!=='string'||req.body.description.length>400)return res.status(400).json({error:'Description must be 400 characters or fewer.'});listing.description=req.body.description.trim()}
  if(req.body.tags!==undefined){if(!Array.isArray(req.body.tags)||req.body.tags.length>5||req.body.tags.some(t=>typeof t!=='string'||!t.trim()||t.trim().length>32))return res.status(400).json({error:'Choose up to 5 tags, each up to 32 characters.'});listing.tags=[...new Set(req.body.tags.map(t=>t.trim()))]}
  if(req.body.showCreator!==undefined){if(typeof req.body.showCreator!=='boolean')return res.status(400).json({error:'Choose whether to show who made this bot.'});listing.showCreator=req.body.showCreator}
  try{if(req.body.links!==undefined)listing.links=cleanAppLinks(req.body.links);if(req.body.sourceUrl!==undefined)listing.sourceUrl=cleanSourceUrl(req.body.sourceUrl)}catch(error){return res.status(400).json({error:error.message})}
  if(req.body.removeBanner===true)delete listing.bannerUrl;
  const enabled=req.body.enabled??!!bot.discovery_enabled,description=listing.description??bot.description,tags=listing.tags??JSON.parse(bot.tags_json||'[]');
  if(enabled&&(!bot.bot_verified||!bot.public||!description.trim()||!tags.length))return res.status(403).json({error:'Discovery requires a verified, public bot with a description and tags.'});
  db.prepare('UPDATE developer_bots SET discovery_enabled=?,discovery_json=? WHERE application_id=?').run(Number(enabled),JSON.stringify(listing),req.params.id);res.json(state({...bot,discovery_enabled:Number(enabled),discovery_json:JSON.stringify(listing)}));
 });
 app.post('/api/developer/applications/:id/discovery/banner',requireUser,owned,(req,res)=>imageUpload.single('image')(req,res,async error=>{
  if(error||!req.file)return res.status(400).json({error:'Choose a PNG, JPG, WebP or GIF up to 8 MB.'});
  try{const image=await compressImage(req.file,{banner:true}),listing=JSON.parse(req.discoveryBot.discovery_json||'{}');listing.bannerUrl='/community-uploads/'+image.filename;db.prepare('UPDATE developer_bots SET discovery_json=? WHERE application_id=?').run(JSON.stringify(listing),req.params.id);res.json(state({...req.discoveryBot,discovery_json:JSON.stringify(listing)}))}catch{fs.rm(req.file.path,{force:true},()=>{});res.status(400).json({error:'Could not process this banner.'})}
 }));
}
