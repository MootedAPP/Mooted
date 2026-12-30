// Starts the real server for a test, with an empty temporary database: const {db,api,account,stop}=await startTestServer('name');
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import Database from 'better-sqlite3';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
/** A port nothing uses. A random number can be taken, or reserved by Windows. */
export const freePort=()=>new Promise(resolve=>{const probe=net.createServer().listen(0,'127.0.0.1',()=>{const {port}=probe.address();probe.close(()=>resolve(port))})});
export async function startTestServer(name,env={}){
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),`mooted-${name}-`));
 const port=await freePort();
 const child=spawn(process.execPath,['server.js'],{cwd:root,env:{...process.env,NODE_ENV:'test',RESEND_API_KEY:'',...env,PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:directory},windowsHide:true,stdio:['ignore','pipe','pipe']});
 let output='',db;
 const stop=async()=>{
  db?.close();
  if(child.exitCode===null&&child.signalCode===null){const exited=once(child,'exit');child.kill();await exited}
  // Windows can hold a file for a moment longer. A failed cleanup must not hide why the test failed.
  try{fs.rmSync(directory,{recursive:true,force:true,maxRetries:10,retryDelay:100})}catch(error){console.warn('Could not remove the test folder:',error.message)}
 };
 try{
  await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('The test server did not start.\n'+output)),30000);
   for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{output=(output+data).slice(-5000);if(output.includes('server listening')){clearTimeout(timer);resolve()}});
   child.once('exit',code=>{clearTimeout(timer);reject(Error(`The test server stopped with code ${code}.\n${output}`))});
  });
  db=new Database(path.join(directory,'mooted.db'));
 }catch(error){await stop();throw error}
 const origin='http://127.0.0.1:'+port;
 const api=async(url,{cookie,method='GET',body}={})=>{
  const json=body&&!(body instanceof FormData),response=await fetch(origin+'/api'+url,{method,headers:{...(cookie?{Cookie:cookie}:{}),...(json?{'Content-Type':'application/json'}:{})},body:json?JSON.stringify(body):body});
  return {status:response.status,headers:response.headers,data:await response.json().catch(()=>null)};
 };
 // A signed-in account, written straight to the database.
 const account=(username,values={})=>{
  const row={email:`${username}@example.test`,username,display_name:username,password_hash:'unused',birthday:'2000-01-01',public_id:String(crypto.randomInt(1e12,9e12)),...values},columns=Object.keys(row),token=crypto.randomBytes(24).toString('hex');
  const id=Number(db.prepare(`INSERT INTO users(${columns}) VALUES(${columns.map(()=>'?')})`).run(...Object.values(row)).lastInsertRowid);
  db.prepare('INSERT INTO sessions(user_id,token_hash,expires_at) VALUES(?,?,?)').run(id,crypto.createHash('sha256').update(token).digest('hex'),new Date(Date.now()+864e5).toISOString());
  return {id,username,publicId:row.public_id,cookie:'mooted_session='+token};
 };
 return {db,origin,port,directory,api,account,stop};
}
