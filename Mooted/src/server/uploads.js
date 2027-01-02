// Uploaded files: receiving, checking, storing and removing them.
import {LIMITS} from '../limits.js';
import fs from 'node:fs';
import multer from 'multer';
import path from 'node:path';
import crypto from 'node:crypto';
import {CHAT_MEDIA_TYPES,chatMediaType} from '../chat-media.js';
import {VOICE_MESSAGE_TYPES,isVoiceUpload,validVoiceHeader} from '../voice-message-format.js';
import sharp from 'sharp';
import {hasMp3Frame} from '../mp3-upload.js';
import {optimiseUploadedFile} from '../media-optimisation.js';

export function installUploads({
 uploadDir,noteUploadDir,communityUploadDir,db,videoRetention,storedMediaPath
}){
 // Forwards and announcement deliveries copy an attachment's URL, not the file, so several rows can point at one file.
 // Callers delete or clear their own row first and then call removeUnreferencedMedia: the file goes only once no row
 // references it any more, otherwise deleting a forwarded copy would destroy the original for everyone.
 const mediaReferenceColumns=[['community_messages','image_url'],['direct_messages','image_url'],['personal_notes','image_url'],['community_forum_posts','image_url'],['community_forum_replies','image_url'],['community_expressions','image_url'],['community_channels','icon_url'],['community_roles','icon'],['communities','icon_url'],['communities','banner_url'],['communities','invite_background_url'],['community_user_preferences','avatar_url'],['community_user_preferences','banner_url'],['direct_conversations','avatar_url'],['community_webhooks','avatar_url'],['users','avatar_url'],['profile_widgets','image_url']]
 for(const table of ['community_messages','direct_messages','personal_notes','community_forum_posts','community_forum_replies'])db.exec(`CREATE INDEX IF NOT EXISTS idx_${table}_image_url ON ${table}(image_url) WHERE image_url<>''`)
 // A failed lookup counts as referenced: keeping an orphaned file is better than deleting one that is still shown.
 const profileBannerSql=column=>`CASE WHEN json_valid(${column}) THEN json_extract(${column},'$.profileBannerUrl') END`
 const storedMediaReferenced=url=>['community_messages','direct_messages'].some(table=>Boolean(db.prepare(`SELECT 1 FROM ${table},json_each(${table}.attachments_json) attachment WHERE attachment.value=? LIMIT 1`).get(url)))||mediaReferenceColumns.some(([table,column])=>Boolean(db.prepare(`SELECT 1 FROM ${table} WHERE ${column}=? AND ${column}<>'' LIMIT 1`).get(url)))||
   Boolean(db.prepare(`SELECT 1 FROM users WHERE ${profileBannerSql('settings_json')}=? LIMIT 1`).get(url))
 const mediaDirectory=url=>url.startsWith('/community-uploads/')?communityUploadDir:url.startsWith('/note-uploads/')?noteUploadDir:url.startsWith('/uploads/')?uploadDir:null
 const removeUnreferencedMedia=url=>{const value=String(url||''),directory=mediaDirectory(value);try{if(!directory||storedMediaReferenced(value))return false}catch{return false}fs.rm(storedMediaPath(directory,value),{force:true},()=>{});return true}

 // Record discarded uploads inside the database write, including foreign-key cascades.
 // A forwarded copy can keep an upload alive until the last reference disappears.
 db.exec('CREATE TABLE IF NOT EXISTS discarded_uploads (url TEXT PRIMARY KEY, last_attempt INTEGER NOT NULL DEFAULT 0)')
 function trackDiscardedUpload(table,column,read){
   const old=read(`OLD.${column}`),next=read(`NEW.${column}`)
   const local=`(${old} GLOB '/uploads/*' OR ${old} GLOB '/community-uploads/*' OR ${old} GLOB '/note-uploads/*')`
   const queue=`INSERT OR IGNORE INTO discarded_uploads(url) VALUES (${old});`
   db.exec(`CREATE TRIGGER IF NOT EXISTS discard_${table}_${column}_delete AFTER DELETE ON ${table}
    WHEN ${local} BEGIN ${queue} END;
    CREATE TRIGGER IF NOT EXISTS discard_${table}_${column}_update AFTER UPDATE OF ${column} ON ${table}
    WHEN ${local} AND (${old}) IS NOT (${next}) BEGIN ${queue} END;`)
 }
 for(const table of ['community_messages','direct_messages'])db.exec(`
 CREATE TRIGGER IF NOT EXISTS discard_${table}_attachments_delete AFTER DELETE ON ${table} BEGIN
 INSERT OR IGNORE INTO discarded_uploads(url) SELECT value FROM json_each(OLD.attachments_json); END;
 CREATE TRIGGER IF NOT EXISTS discard_${table}_attachments_update AFTER UPDATE OF attachments_json ON ${table} BEGIN
 INSERT OR IGNORE INTO discarded_uploads(url) SELECT value FROM json_each(OLD.attachments_json); END;`)
 function purgeDiscardedUploads(){
   const done=db.prepare('DELETE FROM discarded_uploads WHERE url=?')
   const retry=db.prepare('UPDATE discarded_uploads SET last_attempt=? WHERE url=?')
   for(const {url} of db.prepare('SELECT url FROM discarded_uploads ORDER BY last_attempt,rowid LIMIT 250').all()){
     try{
       const directory=mediaDirectory(url)
       if(directory&&!storedMediaReferenced(url))fs.rmSync(storedMediaPath(directory,url),{force:true})
       done.run(url)
     }catch(error){
       retry.run(Date.now(),url)
       console.warn('Could not remove discarded upload:',error.code)
     }
   }
 }
 const imageTypes=['image/jpeg','image/png','image/webp','image/gif']
 const imageExtension=mime=>mime==='image/png'?'.png':mime==='image/webp'?'.webp':mime==='image/gif'?'.gif':'.jpg'
 const upload=multer({storage:multer.diskStorage({destination:uploadDir,filename:(req,file,done)=>done(null,`${req.user.id}-${Date.now()}${imageExtension(file.mimetype)}`)}),limits:{fileSize:3*1024*1024},fileFilter:(req,file,done)=>done(null,imageTypes.includes(file.mimetype))})
 // With `imagesOnly`, anything but a PNG, JPEG, WebP or GIF is refused, and the file gets `sha256` of what was sent.
 const chatUploadHandler=(destination,field,multiple=false,imagesOnly=false)=>(req,res,next)=>{
   multer({storage:multer.diskStorage({destination:(req,file,done)=>{const folder=path.join(destination,crypto.randomBytes(16).toString('hex'));fs.mkdir(folder,{recursive:true},error=>done(error,folder))},filename:(_req,file,done)=>{const original=path.basename(file.originalname.replaceAll('\\','/')).normalize('NFC').replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').replace(/[. ]+$/g,'').slice(0,160)||'attachment';const stem=path.basename(original,path.extname(original));done(null,stem+(CHAT_MEDIA_TYPES[file.mimetype]||VOICE_MESSAGE_TYPES[file.mimetype]||''))}}),limits:{fileSize:Math.max(10,LIMITS.mediaUploadMB)*1024*1024,files:multiple?10:1,fields:10,fieldSize:16384,parts:multiple?21:12},fileFilter:(_req,file,done)=>{file.mimetype=chatMediaType(file.mimetype,file.originalname);req.chatUploadMime=file.mimetype;const allowed=imagesOnly?imageTypes.includes(file.mimetype):Object.hasOwn(CHAT_MEDIA_TYPES,file.mimetype)||isVoiceUpload(file.mimetype,file.originalname);done(allowed?null:new Error('Unsupported attachment type'),allowed)}})[multiple?'array':'single'](field,...(multiple?[10]:[]))(req,res,async error=>{
     const files=multiple?(req.files||[]):(req.file?[req.file]:[]);
     // After an error multer has already removed its files and cleared their paths.
     const cleanup=async()=>{await Promise.all(files.filter(file=>file.path).map(file=>fs.promises.rm(file.path,{force:true})));req.file=null;req.files=[]};
     if(error){await cleanup();return next(error)}
     res.on('finish',()=>{if(res.statusCode>=400)void cleanup()});
     for(const file of files){req.file=file;

     if(req.file.mimetype==='application/pdf'&&req.file.size>10*1024*1024){await cleanup();return next(Object.assign(new Error('PDF files must be 10 MB or smaller.'),{code:'LIMIT_FILE_SIZE'}))}
     // PDFs have their own limit, so they are not held to this one.
     if(req.file.mimetype!=='application/pdf'&&req.file.size>LIMITS.mediaUploadMB*1024*1024){await cleanup();return next(Object.assign(new Error('File too large.'),{code:'LIMIT_FILE_SIZE'}))}
     try{if(imagesOnly){const data=await fs.promises.readFile(req.file.path);if(!['png','jpeg','webp','gif'].includes((await sharp(data).metadata()).format))throw Error('Invalid image');req.file.sha256=crypto.createHash('sha256').update(data).digest('hex')}else if(req.file.mimetype.startsWith('image/'))await sharp(req.file.path).metadata();else if(req.file.mimetype==='audio/mpeg'){if(!await hasMp3Frame(req.file.path,req.file.size))throw Error('Invalid MP3');}else{const handle=await fs.promises.open(req.file.path,'r');let head;try{head=Buffer.alloc(64);await handle.read(head,0,64,0)}finally{await handle.close()}const mime=req.file.mimetype,valid=Object.hasOwn(VOICE_MESSAGE_TYPES,mime)?validVoiceHeader(mime,head):mime==='application/pdf'?head.toString('ascii',0,5)==='%PDF-':mime==='video/webm'?head.subarray(0,4).equals(Buffer.from([0x1a,0x45,0xdf,0xa3])):mime==='video/ogg'?head.toString('ascii',0,4)==='OggS':head.toString('ascii',4,8)==='ftyp'||mime==='video/quicktime'&&['moov','mdat','wide'].includes(head.toString('ascii',4,8));if(!valid)throw Error('Invalid video');}await optimiseUploadedFile(req.file);req.file.filename=path.relative(destination,req.file.path).split(path.sep).map(encodeURIComponent).join('/');}catch{await cleanup();return next(new Error('Invalid media file'));}
     }
     for(const file of files)if(file.mimetype.startsWith('video/'))videoRetention.record(('/community-uploads/')+file.filename);
     req.files=files;req.file=files[0];next();
   });
 };
 const chatUpload=destination=>({single:field=>chatUploadHandler(destination,field),array:field=>chatUploadHandler(destination,field,true)});
 const communityMessageUpload=chatUpload(communityUploadDir);
 const botImageUpload=chatUploadHandler(communityUploadDir,'image',false,true);
 const chatUploadError=req=>req.chatUploadMime==='application/pdf'?'Choose a valid PDF file up to 10 MB.':`Choose a supported image, video or MP3 up to ${LIMITS.mediaUploadMB} MB, or a PDF up to 10 MB.`;
 const communityIconUpload=multer({storage:multer.diskStorage({destination:communityUploadDir,filename:(req,file,done)=>done(null,`${req.user.id}-${Date.now()}-${crypto.randomBytes(5).toString('hex')}${imageExtension(file.mimetype)}`)}),limits:{fileSize:3*1024*1024},fileFilter:(req,file,done)=>done(null,imageTypes.includes(file.mimetype))})
 const communityBannerUpload=multer({storage:multer.diskStorage({destination:communityUploadDir,filename:(req,file,done)=>done(null,`banner-${req.user.id}-${Date.now()}-${crypto.randomBytes(5).toString('hex')}${imageExtension(file.mimetype)}`)}),limits:{fileSize:8*1024*1024},fileFilter:(req,file,done)=>done(null,imageTypes.includes(file.mimetype))})
 const expressionUpload=multer({storage:multer.diskStorage({destination:communityUploadDir,filename:(req,file,done)=>done(null,`expression-${req.user.id}-${Date.now()}-${crypto.randomBytes(5).toString('hex')}${file.mimetype==='image/gif'?'.gif':file.mimetype==='image/webp'?'.webp':file.mimetype==='image/png'?'.png':'.jpg'}`)}),limits:{fileSize:1024*1024},fileFilter:(req,file,done)=>done(null,['image/png','image/jpeg','image/gif','image/webp'].includes(file.mimetype))})
 const compressCommunityImage=async(file)=>{
   // Keep source dimensions and animation; the profile UI handles presentation.
   await sharp(await fs.promises.readFile(file.path),{animated:true}).metadata();
   return optimiseUploadedFile(file);
 }
 return {removeUnreferencedMedia,upload,purgeDiscardedUploads,communityBannerUpload,compressCommunityImage,communityIconUpload,communityMessageUpload,botImageUpload,
 chatUploadError,expressionUpload,profileBannerSql,mediaReferenceColumns,trackDiscardedUpload};
}
