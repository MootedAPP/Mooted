// Buying Plus on Ko-fi: the shop link, the order webhook, the claim email and redeeming it.
import {spawn} from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import {plusStoreUrl} from '../src/kofi-plus.js';
import http from 'node:http';
process.env.MOOTED_PURPLE='900000000004,900000000009'; // The staff accounts this test makes.

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'mooted-kofi-'));
const port=await new Promise(resolve=>{const probe=net.createServer().listen(0,'127.0.0.1',()=>{const {port}=probe.address();probe.close(()=>resolve(port))})});
const origin='http://127.0.0.1:'+port;
const sent=[],mail=http.createServer((req,res)=>{let body='';req.on('data',part=>body+=part).on('end',()=>{sent.push(JSON.parse(body));res.setHeader('Content-Type','application/json');res.end('{"id":"test"}')})});
await new Promise(resolve=>mail.listen(0,'127.0.0.1',resolve));
let server,db;
const start=async()=>{
 server=spawn(process.execPath,['server.js'],{cwd:root,env:{...process.env,PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:dataDir,NODE_ENV:'test',RESEND_API_KEY:'test',MOOTED_RESEND_URL:'http://127.0.0.1:'+mail.address().port,KOFI_WEBHOOK_TOKEN:'test-token',KOFI_PLUS_PRODUCT_CODE:'abc123',KOFI_PLUS_ISSUER_ID:'2',MOOTED_ADMIN_IDS:'900000000009'},windowsHide:true,stdio:['ignore','pipe','pipe']});
 server.stderr.on('data',data=>process.stderr.write(data));
 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('server start timed out')),30000);server.once('exit',code=>{clearTimeout(timer);reject(Error('server exited '+code))});server.stdout.on('data',data=>{if(String(data).includes('listening')){clearTimeout(timer);resolve()}})});
};
const stop=async()=>{if(!server)return;const done=new Promise(resolve=>server.once('exit',resolve));server.kill();await done;server=null};
const account=(name,publicId,badges='[]')=>{
 const id=Number(db.prepare('INSERT INTO users(email,username,display_name,password_hash,birthday,public_id,badges_json) VALUES(?,?,?,?,?,?,?)').run(name+'@mooted.test',name,name[0].toUpperCase()+name.slice(1),'x','2000-01-01',publicId,badges).lastInsertRowid);
 const token=crypto.randomBytes(24).toString('hex');
 db.prepare('INSERT INTO sessions(user_id,token_hash,expires_at) VALUES(?,?,?)').run(id,crypto.createHash('sha256').update(token).digest('hex'),new Date(Date.now()+864e5).toISOString());
 return {id,publicId,cookie:'mooted_session='+token};
};
const call=async(who,method,url,body,cookies='')=>{
 const headers={cookie:[who?.cookie,cookies].filter(Boolean).join('; ')};
 const form=body instanceof FormData;if(body&&!form)headers['Content-Type']='application/json';
 const response=await fetch(origin+url,{method,headers,body:form?body:body?JSON.stringify(body):undefined});
 const type=response.headers.get('content-type')||'',data=type.includes('json')?await response.json():response.status===204?null:Buffer.from(await response.arrayBuffer());
 return {status:response.status,data,headers:response.headers};
};
const ok=async(...args)=>{const result=await call(...args);assert.ok(result.status<300,`${args[1]} ${args[2]} answered ${result.status} ${JSON.stringify(result.data)}`);return result.data};
const fails=async(status,...args)=>{const result=await call(...args);assert.equal(result.status,status,`${args[1]} ${args[2]} answered ${result.status} ${JSON.stringify(result.data)}`);return result.data};
const order=(id,{token='test-token',code='abc123',quantity=2}={})=>fetch(origin+'/api/webhooks/kofi',{method:'POST',body:new URLSearchParams({data:JSON.stringify({verification_token:token,type:'Shop Order',kofi_transaction_id:id,email:'buyer@example.test',shop_items:[{direct_link_code:code,quantity}]})})}).then(response=>response.status);

try{
 assert.equal(plusStoreUrl('abc123'),'https://ko-fi.com/s/abc123');for(const bad of ['',undefined,'../x','a b'])assert.equal(plusStoreUrl(bad),'https://ko-fi.com/moot/shop');
 await start();
 db=new Database(path.join(dataDir,'mooted.db'));
 const issuer=account('issuer','900000000001'),ann=account('ann','900000000002'),bob=account('bob','900000000003');
 assert.equal(issuer.id,2,'account 1 is the official Mooted account');
 const before=await ok(ann,'GET','/api/me/subscription');assert.equal(before.storeUrl,'https://ko-fi.com/s/abc123');assert.equal(before.entitlements.active,false);
 assert.equal(await order('wrong',{token:'nope'}),403);assert.equal(await order('other',{code:'mug'}),200);assert.equal(sent.length,0,'other orders send nothing');
 assert.equal(await order('one'),200);assert.equal(await order('one'),200);assert.equal(sent.length,1,'a repeated notice sends one email');
 const code=JSON.stringify(sent[0]).match(/\/gift\/([a-f0-9]{32})/)[1];
 await ok(ann,'POST','/api/gifts/redeem',{code});await fails(409,bob,'POST','/api/gifts/redeem',{code});
 const after=await ok(ann,'GET','/api/me/subscription'),days=(new Date(after.subscription.endsAt)-Date.now())/864e5;assert.equal(after.entitlements.active,true);assert.ok(days>58&&days<63,'two bought months');
 console.log('Ko-fi Plus checks passed.');
}finally{
 await stop();db?.close();mail.close();
 fs.rmSync(dataDir,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
