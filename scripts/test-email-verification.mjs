import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import {installEmailVerification,sendVerificationEmail} from '../src/email-verification.js';
const db=new Database(':memory:');db.exec('CREATE TABLE users(id INTEGER PRIMARY KEY,email TEXT UNIQUE,username TEXT UNIQUE)');
const routes=new Map(),mail=[];let fail=false,sessions=0;
const app={get:(url,handler)=>routes.set(url,handler),post:(url,handler)=>routes.set(url,handler)};
const notices=[];
const begin=installEmailVerification({app,db,production:true,setSession:res=>{sessions++;res.session=true},createAccount:payload=>{const result=db.prepare('INSERT INTO users(email,username) VALUES(?,?)').run(payload.email,payload.username);return {id:Number(result.lastInsertRowid)}},sendEmail:async(email,code,...rest)=>{assert.equal(rest.length,0,'No display name is passed to the mail');if(fail)throw Error('provider down');mail.push({email,code})},sendExisting:async email=>{if(fail)throw Error('provider down');notices.push(email)}});
function response(){return {statusCode:200,headers:{},cookies:{},status(code){this.statusCode=code;return this},json(body){this.body=body;return this},set(key,value){this.headers[key]=value;return this},cookie(key,value,options){this.cookies[key]={value,options};return this},clearCookie(){return this}}}
const payload=n=>({email:`verify${n}@example.test`,username:`verify${n}`,passwordHash:'password-already-hashed'});
async function start(n){const res=response();await begin({cookies:{}},res,payload(n));return {res,req:{cookies:{mooted_registration:res.cookies.mooted_registration?.value},body:{}}}}
const first=await start(1);assert.equal(first.res.statusCode,202);assert.equal(sessions,0);assert.equal(db.prepare('SELECT COUNT(*) AS n FROM users').get().n,0);assert.equal(first.res.cookies.mooted_registration.options.secure,true);assert.equal(first.res.cookies.mooted_registration.options.httpOnly,true);
const stored=db.prepare('SELECT * FROM pending_registrations').get();assert.notEqual(stored.code_hash,mail[0].code);assert.notEqual(stored.token_hash,first.req.cookies.mooted_registration);assert.doesNotMatch(stored.payload,/"password":/);
const call=async(url,req)=>{const res=response();await routes.get(url)(req,res);return res};
assert.equal((await call('/api/register/verify',{cookies:{},body:{code:mail[0].code}})).statusCode,400,'Code alone cannot authorize a different browser');
first.req.body={code:mail[0].code};const verified=await call('/api/register/verify',first.req);assert.equal(verified.statusCode,201);assert.equal(verified.session,true);assert.equal((await call('/api/register/verify',first.req)).statusCode,400,'One-time codes cannot be replayed');
const second=await start(2);assert.equal((await call('/api/register/resend',second.req)).statusCode,429,'Resend cooldown');
second.req.body={code:mail.at(-1).code==='000000'?'111111':'000000'};
for(let i=0;i<5;i++)assert.equal((await call('/api/register/verify',second.req)).statusCode,400);
second.req.body={code:mail.at(-1).code};assert.equal((await call('/api/register/verify',second.req)).statusCode,429,'Five guesses lock this code');
db.prepare('UPDATE pending_registrations SET sent=?').run(Date.now()-61000);
const old=mail.at(-1).code;assert.equal((await call('/api/register/resend',second.req)).statusCode,200);const next=mail.at(-1).code;
if(old!==next){second.req.body={code:old};assert.equal((await call('/api/register/verify',second.req)).statusCode,400,'Old code invalidated by resend')}
db.prepare('UPDATE pending_registrations SET expires=?').run(Date.now()-1);second.req.body={code:next};assert.equal((await call('/api/register/verify',second.req)).statusCode,400,'Expired codes cannot create users');
for(let i=0;i<3;i++)assert.equal((await start(3)).res.statusCode,202);
for(let i=0;i<2;i++)assert.equal((await start(3)).res.statusCode,202);
assert.equal((await start(3)).res.statusCode,429,'Email send budget persists across new registration challenges');
fail=true;const failed=await start(4);assert.equal(failed.res.statusCode,503);assert.equal(failed.res.session,undefined);assert.equal(db.prepare('SELECT 1 FROM pending_registrations WHERE email=?').get(payload(4).email),undefined);
assert.equal(db.prepare('SELECT COUNT(*) AS n FROM users').get().n,1,'Only verified registrations created accounts');
fail=false;
// An address that already has an account gets the same answer; its owner gets a notice instead of a code.
const startFrom=async(n,ip,options)=>{const res=response();await begin({cookies:{},ip},res,payload(n),options);return {res,req:{ip,cookies:{mooted_registration:res.cookies.mooted_registration?.value},body:{}}}};
{const sent=mail.length,fresh=await startFrom(50,'203.0.113.1'),taken=await startFrom(51,'203.0.113.2',{emailTaken:true});
 assert.equal(taken.res.statusCode,202);assert.deepEqual(Object.keys(taken.res.body).sort(),Object.keys(fresh.res.body).sort());assert.equal(taken.res.body.requiresEmailVerification,true);
 assert.match(taken.res.cookies.mooted_registration.value,/^[\w-]{43}$/);assert.equal(mail.length,sent+1,'No code is mailed for a taken address');assert.deepEqual(notices,[payload(51).email]);
 assert.doesNotMatch(db.prepare('SELECT payload FROM pending_registrations WHERE email=?').get(payload(51).email).payload,/passwordHash|username/);
 assert.equal((await call('/api/register/verification',taken.req)).statusCode,200);
 for(let i=0;i<5;i++){taken.req.body={code:String(100000+i)};assert.equal((await call('/api/register/verify',taken.req)).statusCode,400,'A taken address can never be verified')}
 assert.equal((await call('/api/register/verify',taken.req)).statusCode,429);
 db.prepare('UPDATE pending_registrations SET sent=? WHERE email=?').run(Date.now()-61000,payload(51).email);
 assert.equal((await call('/api/register/resend',taken.req)).statusCode,200);assert.equal(notices.length,2,'Resending repeats the notice, not a code');assert.equal(mail.length,sent+1);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM users').get().n,1)}
// Wrong codes are counted per address across resends: ten an hour.
{const guesser=await startFrom(60,'203.0.113.3');const wrong=()=>mail.at(-1).code==='000000'?'111111':'000000';
 for(let i=0;i<5;i++){guesser.req.body={code:wrong()};assert.equal((await call('/api/register/verify',guesser.req)).statusCode,400)}
 db.prepare('UPDATE pending_registrations SET sent=? WHERE email=?').run(Date.now()-61000,payload(60).email);
 assert.equal((await call('/api/register/resend',guesser.req)).statusCode,200);
 for(let i=0;i<5;i++){guesser.req.body={code:wrong()};assert.equal((await call('/api/register/verify',guesser.req)).statusCode,400)}
 db.prepare('UPDATE pending_registrations SET sent=? WHERE email=?').run(Date.now()-61000,payload(60).email);
 assert.equal((await call('/api/register/resend',guesser.req)).statusCode,200);
 guesser.req.body={code:mail.at(-1).code};const blocked=await call('/api/register/verify',guesser.req);assert.equal(blocked.statusCode,429,'A new code does not reset the hourly guess budget');assert.match(blocked.body.error,/hour/)}
// One network may start ten registrations an hour (IPv6 counted per /64); the budget is taken by begin.reserve too.
{for(let i=0;i<10;i++)assert.equal((await startFrom(70+i,'2001:db8:9:9::'+(i+1))).res.statusCode,202);
 assert.equal((await startFrom(80,'2001:db8:9:9:ffff::1')).res.statusCode,429,'Per-source cap');
 const res=response();assert.equal(begin.reserve({ip:'2001:db8:9:9::5'},res,payload(81).email),false);assert.equal(res.statusCode,429);
 assert.equal(begin.reserve({ip:'198.51.100.7'},response(),payload(82).email),true);
 assert.equal((await startFrom(82,'198.51.100.7',{reserved:true})).res.statusCode,202,'A reserved start does not take the budget twice');
 assert.equal(db.prepare("SELECT count FROM verification_email_limits WHERE email=?").get(payload(82).email).count,1)}
// A global hourly cap bounds all pre-verification mail.
{const capped=new Database(':memory:');capped.exec('CREATE TABLE users(id INTEGER PRIMARY KEY,email TEXT UNIQUE,username TEXT UNIQUE)');const sent=[];
 const limited=installEmailVerification({app:{get(){},post(){}},db:capped,production:true,setSession(){},createAccount(){},sendEmail:async email=>{sent.push(email)},globalHourlyLimit:3});
 const go=async n=>{const res=response();await limited({cookies:{},ip:'203.0.113.'+n},res,payload(n));return res.statusCode};
 assert.deepEqual([await go(1),await go(2),await go(3),await go(4)],[202,202,202,429]);assert.equal(sent.length,3);capped.close()}
// Verify the provider adapter without using real credentials or external delivery.
const originalFetch=globalThis.fetch,originalKey=process.env.RESEND_API_KEY;let request;
try{process.env.RESEND_API_KEY='test-only';globalThis.fetch=async(url,options)=>{request={url,options};return {ok:true}};await sendVerificationEmail('recipient@example.test','123456','Morgan');assert.equal(request.url,'https://api.resend.com/emails');const body=JSON.parse(request.options.body);assert.deepEqual(body.to,['recipient@example.test']);assert.match(body.text,/^Hello,\n/);assert.doesNotMatch(JSON.stringify(body),/Morgan/,'Pre-verification mail carries no text chosen by the person registering');assert.match(body.text,/123456/);assert.doesNotMatch(body.html,/<a[ >]|background:/);globalThis.fetch=async()=>({ok:false});await assert.rejects(sendVerificationEmail('recipient@example.test','123456'),/unavailable/)}finally{globalThis.fetch=originalFetch;if(originalKey===undefined)delete process.env.RESEND_API_KEY;else process.env.RESEND_API_KEY=originalKey;db.close()}
console.log('Email verification passed: pending accounts, secure cookies, hashed codes, browser binding, one-time use, expiry, guess limits, resend rotation/cooldown/budgets, failed delivery and Resend request format.');
