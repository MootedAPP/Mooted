// The full backup: only one account can make it, it needs the password (and two-factor code), the link works once,
// and the file unpacks to the same data with a database that opens. Uses a real server and a throwaway data folder.
import {nameTag} from './name-tag.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawn,execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import Database from 'better-sqlite3';
process.env.MOOTED_PURPLE='900000000001,900000000002,900000000004';process.env.MOOTED_BACKUP_OWNER_ID='900000000001';process.env.MOOTED_ADMIN_IDS='900000000002';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),temp=fs.mkdtempSync(path.join(os.tmpdir(),'mooted-backup-test-')),dataDir=path.join(temp,'data'),out=path.join(temp,'out');
fs.mkdirSync(path.join(dataDir,'.backup-temp'),{recursive:true});fs.writeFileSync(path.join(dataDir,'.backup-temp','old.db'),'left over');fs.mkdirSync(out);
const port=await new Promise(resolve=>{const probe=net.createServer().listen(0,'127.0.0.1',()=>{const {port}=probe.address();probe.close(()=>resolve(port))})}),origin=`http://127.0.0.1:${port}`;
const server=spawn(process.execPath,['server.js'],{cwd:root,env:{...process.env,PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:dataDir,NODE_ENV:'',KLIPY_API_KEY:'',RESEND_API_KEY:''},stdio:['ignore','pipe','pipe'],windowsHide:true});
let log='';server.stdout.on('data',chunk=>log+=chunk);server.stderr.on('data',chunk=>log+=chunk);
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
class Client{
 constructor(name){this.name=name;this.cookie='';this.password=crypto.randomUUID()}
 async raw(method,url,body){const response=await fetch(origin+url,{method,headers:{Origin:origin,...(this.cookie?{Cookie:this.cookie}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body&&JSON.stringify(body)});const set=response.headers.getSetCookie().find(value=>value.startsWith('mooted_session='));if(set)this.cookie=set.split(';')[0];return response}
 async req(method,url,body){const response=await this.raw(method,url,body);return {status:response.status,body:await response.json().catch(()=>null)}}
 async register(){this.username=this.name+nameTag();const made=await this.req('POST','/api/register',{email:this.username+'@example.test',username:this.username,displayName:this.name,password:this.password,birthday:'1990-01-01'});assert.equal(made.status,201,JSON.stringify(made.body)+log);return this}
}
const base32=secret=>{let bits='';for(const letter of secret)bits+='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(letter).toString(2).padStart(5,'0');return Buffer.from(bits.match(/.{8}/g).map(byte=>parseInt(byte,2)))};
const totp=(secret,step)=>{const count=Buffer.alloc(8);count.writeBigUInt64BE(BigInt(step));const hash=crypto.createHmac('sha1',base32(secret)).update(count).digest(),at=hash.at(-1)&15;return String((hash.readUInt32BE(at)&0x7fffffff)%1e6).padStart(6,'0')};
const digest=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
let db;
try{
 for(let i=0;i<150;i++){try{if((await fetch(origin+'/api/health')).ok)break}catch{}await sleep(200)}
 assert.ok(!fs.existsSync(path.join(dataDir,'.backup-temp','old.db')),'a copy left by a stopped server is removed at start');
 const owner=await new Client('Owner').register(),admin=await new Client('Admin').register(),member=await new Client('Member').register(),guest=new Client('Guest');
 db=new Database(path.join(dataDir,'mooted.db'));const as=(who,id)=>db.prepare('UPDATE users SET public_id=? WHERE username=?').run(id,who.username);as(owner,'900000000001');as(admin,'900000000002');
 const files={'uploads/picture.png':crypto.randomBytes(700001),'uploads/empty.txt':Buffer.alloc(0),'case-files/exact.bin':crypto.randomBytes(1024),['uploads/'+'long-name-'.repeat(14)+'.txt']:Buffer.from('long'),'uploads/zażółć ü.txt':Buffer.from('letters')};
 for(const [name,content] of Object.entries(files)){fs.mkdirSync(path.dirname(path.join(dataDir,name)),{recursive:true});fs.writeFileSync(path.join(dataDir,name),content)}

 // Who may use it.
 for(const [who,status] of [[guest,401],[member,403],[admin,404]])for(const [method,url,body] of [['GET','/api/staff/backup'],['POST','/api/staff/backup',{password:who.password}],['GET','/api/staff/backup/guess']])assert.equal((await who.req(method,url,body)).status,status,`${who.name} ${method} ${url}`);
 assert.equal((await admin.req('GET','/api/staff/dashboard/account')).body.staff.backups,false);assert.equal((await owner.req('GET','/api/staff/dashboard/account')).body.staff.backups,true);
 const info=(await owner.req('GET','/api/staff/backup')).body;assert.ok(info.files>=5&&info.bytes>=701000&&info.database>0&&info.lastAt===null&&info.twoFactor===false);
 assert.equal((await owner.req('POST','/api/staff/backup',{})).status,403);assert.equal((await owner.req('POST','/api/staff/backup',{password:'wrong-password'})).status,403);

 // Make one, and check the link.
 const make=async body=>{const made=await owner.req('POST','/api/staff/backup',body);assert.equal(made.status,201,JSON.stringify(made.body)+log);return made.body.url};
 const url=await make({password:owner.password});assert.equal((await admin.req('GET',url)).status,404);assert.equal((await member.req('GET',url)).status,403);assert.equal((await owner.raw('HEAD',url)).status,404);
 const response=await owner.raw('GET',url);assert.equal(response.status,200);assert.match(response.headers.get('content-disposition'),/^attachment; filename="mooted-backup-[\d-]+\.tar\.gz"$/);assert.match(response.headers.get('cache-control'),/no-store/);
 const file=path.join(temp,'backup.tar.gz');fs.writeFileSync(file,Buffer.from(await response.arrayBuffer()));
 assert.equal((await owner.req('GET',url)).status,404,'the link works once');

 // Unpack with the computer's own tar.
 const tar=process.platform==='win32'?path.join(process.env.SystemRoot,'System32','tar.exe'):'tar';execFileSync(tar,['-xzf',file,'-C',out]);
 const restored=path.join(out,'mooted-data');for(const name of Object.keys(files))assert.equal(digest(path.join(restored,name)),digest(path.join(dataDir,name)),name);
 for(const name of ['mooted.db-wal','mooted.db-shm','.backup-temp'])assert.ok(!fs.existsSync(path.join(restored,name)),name+' is left out');
 const copy=new Database(path.join(restored,'mooted.db'));assert.equal(copy.pragma('integrity_check',{simple:true}),'ok');assert.equal(copy.prepare('SELECT COUNT(*) AS n FROM users').get().n,db.prepare('SELECT COUNT(*) AS n FROM users').get().n);copy.close();
 for(let i=0;i<20&&fs.readdirSync(path.join(dataDir,'.backup-temp')).length;i++)await sleep(100);assert.equal(fs.readdirSync(path.join(dataDir,'.backup-temp')).length,0,'the copy on the server is deleted');
 assert.ok((await owner.req('GET','/api/staff/backup')).body.lastAt);
 const logged=db.prepare("SELECT details FROM platform_audit_log WHERE route LIKE '/api/staff/backup%'").all();assert.ok(logged.length&&!logged.some(row=>row.details.includes(owner.password)||row.details.includes(url.split('/').at(-1))),'logged without the password or link');

 // A stopped download frees the backup again, and a newer backup replaces an unused link.
 fs.writeFileSync(path.join(dataDir,'uploads','big.bin'),crypto.randomBytes(40*1048576));
 const stop=new AbortController(),started=await fetch(origin+await make({password:owner.password}),{headers:{Cookie:owner.cookie},signal:stop.signal});await started.body.getReader().read();assert.equal((await owner.req('POST','/api/staff/backup',{password:owner.password})).status,409,'one at a time');stop.abort();
 let again;for(let i=0;i<30;i++){again=await owner.req('POST','/api/staff/backup',{password:owner.password});if(again.status===201)break;await sleep(100)}assert.equal(again.status,201);
 const newer=await make({password:owner.password});assert.equal((await owner.req('GET',again.body.url)).status,404);assert.ok(newer);

 // With two-factor on, the password alone is not enough.
 const setup=await owner.req('POST','/api/account/2fa/setup',{password:owner.password}),secret=setup.body.secret||new URL(setup.body.uri||setup.body.otpauth||setup.body.url).searchParams.get('secret'),step=Math.floor(Date.now()/30000);
 const enabled=await owner.req('POST','/api/account/2fa/enable',{password:owner.password,code:totp(secret,step)});assert.equal(enabled.status,200,JSON.stringify(enabled.body));
 assert.equal((await owner.req('POST','/api/staff/backup',{password:owner.password})).status,403);assert.equal((await owner.req('POST','/api/staff/backup',{password:owner.password,code:'000000'})).status,403);await make({password:owner.password,code:totp(secret,step+1)});
 console.log('Backup checks passed: one account only, password and code, single-use link, files and database restore exactly.');
}finally{db?.close();const stopped=new Promise(resolve=>server.once('exit',resolve));server.kill();await Promise.race([stopped,sleep(5000)]);fs.rmSync(temp,{recursive:true,force:true,maxRetries:10,retryDelay:200})}
