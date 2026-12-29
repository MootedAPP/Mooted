// The owner's full backup: everything in the data folder as one .tar.gz, for a single account (src/admin-access.js).
// The database is copied with SQLite's own backup first, because copying the live file could give a broken one.
// Making a backup needs the password (and a two-factor code when it is on); the link it returns works once.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import {once} from 'node:events';
import {ownsBackups} from './admin-access.js';

const TEMP='.backup-temp',LINK_MS=10*60000,LIVE=new Set(['mooted.db','mooted.db-wal','mooted.db-shm','mooted.db-journal',TEMP]);

// Every real file under the data folder. Links are left out, so the backup cannot reach outside it.
export async function* dataFiles(root,folder=''){
 let entries;try{entries=await fs.promises.readdir(path.join(root,folder),{withFileTypes:true})}catch(error){if(folder&&error.code==='ENOENT')return;throw error}
 for(const entry of entries){
  if(!folder&&LIVE.has(entry.name))continue;
  const name=folder?folder+'/'+entry.name:entry.name;
  if(entry.isDirectory())yield* dataFiles(root,name);else if(entry.isFile())yield name;
 }
}

const octal=(value,length)=>value.toString(8).padStart(length-1,'0')+'\0';
function block(name,size,time,type='0'){
 const head=Buffer.alloc(512);head.write(name,0,100,'utf8');head.write(octal(0o600,8),100);head.write(octal(0,8),108);head.write(octal(0,8),116);
 if(size<8**11)head.write(octal(size,12),124);else{head.writeBigUInt64BE(BigInt(size),128);head[124]=0x80}
 head.write(octal(Math.max(0,Math.floor(time/1000)),12),136);head.write('        ',148);head.write(type,156);head.write('ustar\x0000',257,'latin1');
 let sum=0;for(const byte of head)sum+=byte;head.write(sum.toString(8).padStart(6,'0')+'\0 ',148,8,'latin1');return head;
}
const padding=size=>Buffer.alloc((512-size%512)%512);
export function tarHeader(name,size,time){
 if(/^[\x20-\x7e]{1,100}$/.test(name))return block(name,size,time);
 // Long or non-English names go in an extra record in front of the file.
 const body=` path=${name}\n`,bytes=Buffer.byteLength(body);let length=bytes+1;while(String(length).length+bytes!==length)length=String(length).length+bytes;
 const record=Buffer.from(length+body);
 return Buffer.concat([block('PaxHeader',record.length,time,'x'),record,padding(record.length),block(name.replace(/[^\x20-\x7e]/g,'_').slice(-100),size,time)]);
}

export async function writeBackup(root,database,out){
 const gone=()=>{if(out.destroyed)throw Object.assign(new Error('The download was stopped.'),{code:'STOPPED'})};
 // Listening for "close" as well, so a stopped download never leaves this waiting.
 const write=async chunk=>{gone();if(out.write(chunk))return;const stop=new AbortController();try{await Promise.race([once(out,'drain',{signal:stop.signal}),once(out,'close',{signal:stop.signal})])}finally{stop.abort()}gone()};
 const add=async(name,file)=>{
  let handle;try{handle=await fs.promises.open(file,'r')}catch(error){if(error.code==='ENOENT')return;throw error} // deleted a moment ago
  try{
   const {size,mtimeMs}=await handle.stat();await write(tarHeader('mooted-data/'+name,size,mtimeMs));
   for(let at=0;at<size;){const {bytesRead,buffer}=await handle.read(Buffer.allocUnsafe(Math.min(262144,size-at)),0,Math.min(262144,size-at),at);if(!bytesRead)throw new Error('A file changed during the backup: '+name);await write(buffer.subarray(0,bytesRead));at+=bytesRead}
   await write(padding(size));
  }finally{await handle.close()}
 };
 await add('mooted.db',database);
 for await(const name of dataFiles(root))await add(name,path.join(root,name));
 await write(Buffer.alloc(1024));
}

export function registerDataBackup({app,db,dataDir,requireUser,requireStaff,confirmIdentity,accountNotice,sealsTwoFactor=false}){
 const temp=path.join(dataDir,TEMP);fs.rmSync(temp,{recursive:true,force:true}); // left behind if the server stopped halfway
 let current=null,busy=false;
 const drop=backup=>{if(!backup)return;clearTimeout(backup.timer);if(current===backup)current=null;fs.promises.rm(backup.file,{force:true}).catch(()=>{})};
 const owner=(req,res,next)=>{res.set({'Cache-Control':'no-store, no-transform','X-Robots-Tag':'noindex, nofollow'});return ownsBackups(req.user)?next():res.status(404).json({error:'Not found.'})};
 const access=[requireUser,requireStaff,owner],databaseSize=()=>['mooted.db','mooted.db-wal'].reduce((total,name)=>{try{return total+fs.statSync(path.join(dataDir,name)).size}catch{return total}},0);

 app.get('/api/staff/backup',...access,async(req,res)=>{
  try{
   let files=0,bytes=0;for await(const name of dataFiles(dataDir))try{bytes+=(await fs.promises.stat(path.join(dataDir,name))).size;files++}catch{}
   const last=db.prepare("SELECT created_at AS at FROM platform_audit_log WHERE actor_id=? AND route='/api/staff/backup/:ticket' AND status=200 ORDER BY id DESC LIMIT 1").get(req.user.id);
   res.json({database:databaseSize(),files,bytes,lastAt:last?.at||null,twoFactor:Boolean(req.user.totp_enabled),sealsTwoFactor});
  }catch(error){console.error('Backup size check failed:',error.message);res.status(500).json({error:'The data folder could not be read.'})}
 });

 app.post('/api/staff/backup',...access,async(req,res)=>{
  if(!await confirmIdentity(req,res))return;
  if(busy||current?.sending)return res.status(409).json({error:'A backup is already being made. Wait for it to finish, then try again.'});
  busy=true;drop(current);const file=path.join(temp,crypto.randomBytes(16).toString('hex')+'.db');
  try{
   await fs.promises.mkdir(temp,{recursive:true,mode:0o700});
   const space=await fs.promises.statfs(dataDir).catch(()=>null);
   if(space&&space.bavail*space.bsize<databaseSize()+50*1048576)throw Object.assign(new Error('Not enough space.'),{code:'ENOSPC'});
   await db.backup(file);await fs.promises.chmod(file,0o600).catch(()=>{});
   const backup={ticket:crypto.randomBytes(32).toString('base64url'),userId:req.user.id,file,sending:false};
   backup.timer=setTimeout(()=>{if(!backup.sending)drop(backup)},LINK_MS);backup.timer.unref();current=backup;
   accountNotice(req.user,'A full backup of Mooted was made',['A full backup of Mooted’s data was just made from the staff dashboard with your account.']);
   res.status(201).json({url:'/api/staff/backup/'+backup.ticket});
  }catch(error){
   await fs.promises.rm(file,{force:true}).catch(()=>{});console.error('Backup failed:',error.message);
   if(!res.headersSent)res.status(error.code==='ENOSPC'?507:500).json({error:error.code==='ENOSPC'?'The server does not have enough free space to make a backup.':'The backup could not be made. Try again.'});
  }finally{busy=false}
 });

 app.get('/api/staff/backup/:ticket',...access,async(req,res)=>{
  const backup=current,given=Buffer.from(String(req.params.ticket)),wanted=Buffer.from(backup?.ticket||'');
  if(req.method!=='GET'||!backup||backup.sending||backup.userId!==req.user.id||given.length!==wanted.length||!crypto.timingSafeEqual(given,wanted))return res.status(404).json({error:'This backup link has been used or has run out. Make a new backup.'});
  backup.sending=true;
  res.set({'Content-Type':'application/gzip','X-Content-Type-Options':'nosniff','Content-Disposition':`attachment; filename="mooted-backup-${new Date().toISOString().slice(0,16).replace('T','-').replace(':','')}.tar.gz"`});
  // Pictures and videos are already compressed, so the fastest setting keeps the server responsive.
  const gzip=zlib.createGzip({level:1});gzip.on('error',()=>res.destroy());res.on('close',()=>gzip.destroy());gzip.pipe(res);
  try{await writeBackup(dataDir,backup.file,gzip);gzip.end();if(!res.writableFinished&&!res.destroyed)await once(res,'close')}
  // Cutting the connection makes the browser show a failed download instead of a file that looks complete.
  catch(error){if(error.code!=='STOPPED')console.error('Backup download failed:',error.message);gzip.destroy();res.destroy()}
  finally{drop(backup)}
 });
}
