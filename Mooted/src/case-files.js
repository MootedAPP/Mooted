// Attachments for support requests and bug reports.
//
// They live outside the public upload folders: support files are only served after an access check, and bug files stop
// being served when a report or comment is removed. A file is uploaded first and attached when the message is sent;
// uploads that are never attached are removed after a day.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import sharp from 'sharp';

const MB=1024*1024;
const kinds={
 'image/jpeg':{limit:10*MB},'image/png':{limit:10*MB},'image/webp':{limit:10*MB},'image/gif':{limit:10*MB},
 'video/mp4':{limit:20*MB,extension:'.mp4'},'video/webm':{limit:20*MB,extension:'.webm'},'video/quicktime':{limit:20*MB,extension:'.mov'},
 'application/pdf':{limit:10*MB,extension:'.pdf'},'text/plain':{limit:2*MB,extension:'.txt'},
};
const textName=/\.(?:txt|log|json|md)$/i;
const pendingLimit=15;

export class FileRejected extends Error{}

function headerMatches(type,head){
 if(type==='video/webm')return head.subarray(0,4).equals(Buffer.from([0x1a,0x45,0xdf,0xa3]));
 if(type.startsWith('video/'))return head.subarray(4,8).toString('latin1')==='ftyp';
 if(type==='application/pdf')return head.subarray(0,5).toString('latin1')==='%PDF-';
 return true;
}

export function installCaseFiles({db,dataDir}){
 const directory=path.join(dataDir,'case-files');
 fs.mkdirSync(directory,{recursive:true});
 db.exec(`CREATE TABLE IF NOT EXISTS case_files(
   id INTEGER PRIMARY KEY AUTOINCREMENT,
   key TEXT NOT NULL UNIQUE,
   area TEXT NOT NULL CHECK(area IN ('support','bug')),
   uploader_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
   guest_ticket_id INTEGER REFERENCES support_tickets(id) ON DELETE CASCADE,
   support_message_id INTEGER REFERENCES support_messages(id) ON DELETE CASCADE,
   bug_id INTEGER REFERENCES bug_reports(id) ON DELETE CASCADE,
   bug_comment_id INTEGER REFERENCES bug_comments(id) ON DELETE CASCADE,
   name TEXT NOT NULL,
   mime TEXT NOT NULL,
   size INTEGER NOT NULL,
   file TEXT NOT NULL,
   created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS case_files_support ON case_files(support_message_id);
  CREATE INDEX IF NOT EXISTS case_files_bug ON case_files(bug_id);
  CREATE INDEX IF NOT EXISTS case_files_comment ON case_files(bug_comment_id);
  CREATE INDEX IF NOT EXISTS case_files_uploader ON case_files(uploader_id);
  CREATE TABLE IF NOT EXISTS case_file_trash(file TEXT PRIMARY KEY);
  CREATE TRIGGER IF NOT EXISTS case_files_deleted AFTER DELETE ON case_files BEGIN INSERT OR IGNORE INTO case_file_trash(file) VALUES(OLD.file); END;`);

 const unattached='support_message_id IS NULL AND bug_id IS NULL AND bug_comment_id IS NULL';
 const remove=file=>{try{fs.rmSync(path.join(directory,path.basename(file)),{force:true});return true}catch(error){console.warn('Could not remove an attachment:',error.code);return false}};
 // Rows can disappear through foreign-key cascades (an erased account), so the trigger records files and this removes them.
 const sweep=()=>{
  db.prepare(`DELETE FROM case_files WHERE ${unattached} AND created_at<?`).run(new Date(Date.now()-864e5).toISOString());
  const done=db.prepare('DELETE FROM case_file_trash WHERE file=?');
  for(const {file} of db.prepare('SELECT file FROM case_file_trash LIMIT 500').all())if(remove(file))done.run(file);
 };

 const receive=multer({
  storage:multer.diskStorage({destination:directory,filename:(_req,_file,done)=>done(null,crypto.randomBytes(16).toString('hex')+'.part')}),
  limits:{fileSize:20*MB,files:1,fields:2,fieldSize:1024,parts:3},
  fileFilter:(_req,file,done)=>{
   if(textName.test(file.originalname||''))file.mimetype='text/plain';
   done(null,Object.hasOwn(kinds,file.mimetype));
  },
 }).single('file');

 // Pictures are always re-encoded, which drops location and camera details before anyone else can see them.
 async function store(file){
  const kind=kinds[file.mimetype];
  if(file.size>kind.limit)throw new FileRejected(`That file is too large. The limit for this type is ${kind.limit/MB} MB.`);
  const base=path.basename(file.filename,'.part');
  if(file.mimetype.startsWith('image/')){
   const name=base+'.webp',target=path.join(directory,name);
   try{
    const lossless=file.mimetype==='image/png';
    const info=await sharp(file.path,{animated:file.mimetype!=='image/jpeg'&&!lossless,limitInputPixels:40e6}).rotate().webp(lossless?{lossless:true,effort:3}:{quality:90,effort:3}).toFile(target);
    return {file:name,mime:'image/webp',size:info.size};
   }catch{fs.rmSync(target,{force:true});throw new FileRejected('That picture could not be read. Try saving it as PNG or JPEG.')}
  }
  const handle=await fs.promises.open(file.path),head=Buffer.alloc(16);
  try{await handle.read(head,0,16,0)}finally{await handle.close()}
  if(!headerMatches(file.mimetype,head))throw new FileRejected('That file does not match its type.');
  if(file.mimetype==='text/plain'){
   try{if(new TextDecoder('utf-8',{fatal:true}).decode(await fs.promises.readFile(file.path)).includes('\0'))throw Error()}catch{throw new FileRejected('Text files must be plain UTF-8 text.')}
  }
  const name=base+kind.extension;
  await fs.promises.rename(file.path,path.join(directory,name));
  return {file:name,mime:file.mimetype,size:file.size};
 }

 // A file that arrived another way (an email attachment). Same checks as an upload; answers with its id.
 async function save(area,{uploaderId=null,guestTicketId=null},{name:original,type,bytes}){
  const mimetype=textName.test(original)?'text/plain':type;
  if(!Object.hasOwn(kinds,mimetype))throw new FileRejected('This type of file is not accepted.');
  const filename=crypto.randomBytes(16).toString('hex')+'.part',place=path.join(directory,filename);
  await fs.promises.writeFile(place,bytes);
  try{const stored=await store({path:place,filename,mimetype,size:bytes.length});return keep(area,{uploaderId,guestTicketId},original,stored).id}
  finally{fs.rm(place,{force:true},()=>{})}
 }
 const keep=(area,{uploaderId,guestTicketId},given,stored)=>{
  const original=path.basename(String(given||'').replaceAll('\\','/')).normalize('NFC').replace(/[<>:"/\\|?*\x00-\x1f\x7f]/g,'_').slice(0,120)||'attachment';
  const name=stored.mime==='image/webp'?original.replace(/\.[^.]*$/,'')+'.webp':original,key=crypto.randomBytes(18).toString('base64url');
  const result=db.prepare('INSERT INTO case_files(key,area,uploader_id,guest_ticket_id,name,mime,size,file,created_at) VALUES(?,?,?,?,?,?,?,?,?)').run(key,area,uploaderId,guestTicketId,name,stored.mime,stored.size,stored.file,new Date().toISOString());
  return {id:Number(result.lastInsertRowid),key,name,mime:stored.mime,size:stored.size};
 };

 const publicFile=(row,area)=>({id:row.id,name:row.name,mime:row.mime,size:row.size,url:`/api/${area==='bug'?'bugs':'support'}/files/${row.key}`});

 // identify(req,res) answers the request and returns null, or returns {uploaderId} or {guestTicketId}.
 const uploadHandler=(area,identify)=>(req,res,next)=>{
  const owner=identify(req,res);
  if(!owner)return;
  const {uploaderId=null,guestTicketId=null}=owner;
  if(db.prepare(`SELECT COUNT(*) AS n FROM case_files WHERE ${unattached} AND uploader_id IS ? AND guest_ticket_id IS ?`).get(uploaderId,guestTicketId).n>=pendingLimit)
   return res.status(429).json({error:'You have several files waiting to be sent. Send or remove those first.'});
  receive(req,res,async error=>{
   if(error)return error.code==='LIMIT_FILE_SIZE'?res.status(413).json({error:'Files can be up to 20 MB.'}):error instanceof multer.MulterError?res.status(400).json({error:'Choose one file at a time.'}):next(error);
   if(!req.file)return res.status(400).json({error:'Choose a picture, MP4, MOV or WebM video, PDF or text file.'});
   try{
    const stored=await store(req.file);
    res.status(201).json({file:publicFile(keep(area,{uploaderId,guestTicketId},req.file.originalname,stored),area)});
   }catch(problem){
    if(problem instanceof FileRejected)return res.status(400).json({error:problem.message});
    next(problem);
   }finally{fs.rm(req.file.path,{force:true},()=>{})}
  });
 };
 const discardHandler=(area,identify)=>(req,res)=>{
  const owner=identify(req,res);
  if(!owner)return;
  db.prepare(`DELETE FROM case_files WHERE id=? AND area=? AND ${unattached} AND uploader_id IS ? AND guest_ticket_id IS ?`).run(Number(req.params.id)||0,area,owner.uploaderId??null,owner.guestTicketId??null);
  res.status(204).end();
 };

 // Checks that every id is an unused upload by this sender. Call before writing, then attach() inside the transaction.
 const claimable=(area,ids,{uploaderId=null,guestTicketId=null},limit)=>{
  if(ids===undefined||ids===null)return [];
  if(!Array.isArray(ids)||ids.length>limit)return null;
  const unique=[...new Set(ids.map(Number))];
  const find=db.prepare(`SELECT id FROM case_files WHERE id=? AND area=? AND ${unattached} AND uploader_id IS ? AND guest_ticket_id IS ?`);
  return unique.every(id=>Number.isSafeInteger(id)&&find.get(id,area,uploaderId,guestTicketId))?unique:null;
 };
 const columns=new Set(['support_message_id','bug_id','bug_comment_id']);
 const attach=(ids,column,target)=>{
  if(!columns.has(column))throw Error('Unknown attachment target.');
  const update=db.prepare(`UPDATE case_files SET ${column}=? WHERE id=?`);
  for(const id of ids)update.run(target,id);
 };
 const listFor=(column,target,area)=>{
  if(!columns.has(column))throw Error('Unknown attachment target.');
  return db.prepare(`SELECT * FROM case_files WHERE ${column}=? ORDER BY id`).all(target).map(row=>publicFile(row,area));
 };
 const find=(area,key)=>/^[\w-]{24}$/.test(String(key))?db.prepare('SELECT * FROM case_files WHERE area=? AND key=?').get(area,key):undefined;
 const send=(res,row,next)=>{
  // Uploaded bytes are never allowed to run as a page of this site.
  const inline=/^(?:image|video)\//.test(row.mime);
  res.set({'Content-Type':row.mime==='text/plain'?'text/plain; charset=utf-8':row.mime,'X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox",'Cache-Control':'private, no-cache',
   'Content-Disposition':`${inline?'inline':'attachment'}; filename*=UTF-8''${encodeURIComponent(row.name).replace(/['()*]/g,char=>'%'+char.charCodeAt(0).toString(16).toUpperCase())}`});
  res.sendFile(path.basename(row.file),{root:directory,cacheControl:false},error=>{if(error&&!res.headersSent)error.status===404?res.status(404).json({error:'File not found.'}):next(error)});
 };
 return {save,uploadHandler,discardHandler,claimable,attach,listFor,find,send,sweep,directory};
}
