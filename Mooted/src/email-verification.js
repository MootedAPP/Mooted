import crypto from 'node:crypto';
import {clientKey} from './api-protection.js';
const digest=value=>crypto.createHash('sha256').update(value).digest('hex');
const codeHash=(token,code)=>crypto.createHmac('sha256',token).update(code).digest('hex');
const escapeHtml=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

// Tests point this at a stand-in; production always talks to Resend.
export const emailApi=()=>process.env.NODE_ENV!=='production'&&process.env.MOOTED_RESEND_URL||'https://api.resend.com';
export async function postEmail(payload,{idempotencyKey}={}){
 if(!process.env.RESEND_API_KEY)throw Error('Email service is not configured.');
 const response=await fetch(emailApi()+'/emails',{
  method:'POST',
  headers:{Authorization:`Bearer ${process.env.RESEND_API_KEY}`,'Content-Type':'application/json',...(idempotencyKey?{'Idempotency-Key':idempotencyKey}:{})},
  signal:AbortSignal.timeout(10000),
  body:JSON.stringify(payload),
 });
 if(!response.ok)throw Error('Email delivery is unavailable.');
 return (await response.json?.().catch(()=>({})))?.id||'';
}

export async function sendAccountEmail(email,subject,paragraphs,code,link,{from,idempotencyKey}={}){
 const body=[...paragraphs];
 if(code)body.splice(2,0,`Your verification code is ${code}.`);
 const linkLine=link?`${link.text||'Reset your password'}: ${link.url}`:'';
 if(link)body.splice(code?3:2,0,linkLine);
 body.push('– Mooted Team');
 const html=body.map(line=>code&&line===`Your verification code is ${code}.`
  ? `<p style="font-size:24px;font-weight:bold;letter-spacing:4px">${code}</p>`
  : link&&line===linkLine
  ? `<p><a href="${escapeHtml(link.url)}" style="display:inline-block;padding:12px 20px;border-radius:8px;background:#625bea;color:#ffffff;font-weight:bold;text-decoration:none">${escapeHtml(link.label||'Open link')}</a></p>`
  : `<p>${escapeHtml(line)}</p>`).join('');
 await postEmail({from:from||process.env.RESEND_FROM||'Mooted <noreply@mooted.app>',to:[email],subject,
   text:body.join('\n\n'),html:`<div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5">${html}</div>`},{idempotencyKey});
}

// Mail sent before an address is verified goes to whatever address a stranger typed, so it contains no text
// chosen by the person registering: no display name, only fixed wording and the code.
export function sendVerificationEmail(email,code){
 return sendAccountEmail(email,'Your Mooted verification code',[
  'Hello,',
  'Please verify the email address for your Mooted account by entering the code below in Mooted:',
  "If you didn't create a Mooted account, you can safely ignore this email.",
  'This code is valid for 10 minutes. Never share it.',
 ],code);
}
// Sent instead of a code when someone registers with an address that already has an account, so the
// registration response can be the same in both cases.
export function sendExistingAccountEmail(email){
 return sendAccountEmail(email,'Someone tried to sign up with your email address',[
  'Hello,',
  'Someone tried to create a Mooted account with this email address, but it already has an account.',
  'If this was you, sign in instead, or use “Forgot your password?” on the sign-in page.',
  "If it wasn't you, you can ignore this email. Nothing has changed.",
 ]);
}
export function installEmailVerification({app,db,production,enabled=true,setSession,createAccount,sendEmail=sendVerificationEmail,sendExisting=sendExistingAccountEmail,
 sourceHourlyLimit=10,globalHourlyLimit=Number(process.env.MOOTED_SIGNUP_MAILS_PER_HOUR)||600}){
 const cookie='mooted_registration';
 if(!db.prepare('PRAGMA table_info(users)').all().some(column=>column.name==='email_verified_at'))db.exec("ALTER TABLE users ADD COLUMN email_verified_at TEXT NOT NULL DEFAULT ''");
 if(!enabled){
  const createLocalAccount=db.transaction(createAccount);
  app.get('/api/register/verification',(_req,res)=>res.status(204).end());
  return Object.assign((_req,res,payload)=>{
   const user=createLocalAccount(payload);
   setSession(res,user.id);
   return res.status(201).json({user});
  },{reserve:()=>true,enabled:false});
 }
 db.exec(`CREATE TABLE IF NOT EXISTS pending_registrations(token_hash TEXT PRIMARY KEY,email TEXT NOT NULL,payload TEXT NOT NULL,code_hash TEXT NOT NULL,expires INTEGER NOT NULL,created INTEGER NOT NULL,sent INTEGER NOT NULL,attempts INTEGER NOT NULL DEFAULT 0); CREATE TABLE IF NOT EXISTS verification_email_limits(email TEXT PRIMARY KEY,count INTEGER NOT NULL,until INTEGER NOT NULL);`);
 // Hourly counters in verification_email_limits. Keys that are not a mailbox contain a space, which no accepted
 // address can, so they never collide with one.
 const count=(key,limit)=>db.transaction(()=>{const now=Date.now(),row=db.prepare('SELECT * FROM verification_email_limits WHERE email=?').get(key);if(row&&row.until>now&&row.count>=limit)return false;db.prepare('INSERT INTO verification_email_limits VALUES(?,?,?) ON CONFLICT(email) DO UPDATE SET count=excluded.count,until=excluded.until').run(key,row&&row.until>now?row.count+1:1,row&&row.until>now?row.until:now+3600000);return true})();
 const spent=(key,limit)=>{const row=db.prepare('SELECT * FROM verification_email_limits WHERE email=?').get(key);return Boolean(row&&row.until>Date.now()&&row.count>=limit)};
 // Mail budget, taken before anything is known about the address: per requesting network, per recipient (5 an
 // hour, as before) and in total, so registration cannot be used to send bulk mail from the official sender.
 const reserve=(email,req)=>count('source '+clientKey(req?.ip),sourceHourlyLimit)&&count(email,5)&&count('all mail',globalHourlyLimit);
 // Wrong codes per address across resends and new attempts: ten an hour.
 const guessKey=email=>'guesses '+email;
 const blankHash=()=>crypto.randomBytes(32).toString('hex');
 const decoy=row=>{try{return JSON.parse(row.payload).decoy===true}catch{return false}};
 const tokenFor=req=>String(req.cookies[cookie]||'');
 const pending=req=>db.prepare('SELECT * FROM pending_registrations WHERE token_hash=?').get(digest(tokenFor(req)));
 const state=row=>({requiresEmailVerification:true,email:row.email,expiresAt:row.expires,resendAfter:Math.max(0,Math.ceil((row.sent+60000-Date.now())/1000))});
 app.get('/api/register/verification',(req,res)=>{const row=pending(req);if(!row)return res.status(404).json({error:'Start registration again.'});res.json(state(row))});
 app.post('/api/register/resend',async(req,res)=>{
  const row=pending(req),now=Date.now();if(!row||row.created+86400000<now)return res.status(400).json({error:'Start registration again.'});
  if(now-row.sent<60000)return res.status(429).set('Retry-After',String(Math.ceil((row.sent+60000-now)/1000))).json({error:'Wait a minute before requesting another code.'});
  if(!reserve(row.email,req))return res.status(429).json({error:'Too many verification emails. Try again in an hour.'});
  const code=String(crypto.randomInt(0,1000000)).padStart(6,'0'),taken=decoy(row);
  db.prepare('UPDATE pending_registrations SET code_hash=?,expires=?,sent=?,attempts=0 WHERE token_hash=?').run(taken?blankHash():codeHash(tokenFor(req),code),now+600000,now,row.token_hash);
  try{await (taken?sendExisting(row.email):sendEmail(row.email,code));res.json(state({...row,sent:now,expires:now+600000}))}catch{res.status(503).json({error:'Could not send your code. Please try again shortly.'})}
 });
 app.post('/api/register/verify',(req,res)=>{
  const row=pending(req);if(!row)return res.status(400).json({error:'Start registration again.'});
  if(row.expires<Date.now())return res.status(400).json({error:'Your code has expired. Request a new code.'});
  if(row.attempts>=5)return res.status(429).json({error:'Too many incorrect codes. Request a new code.'});
  if(spent(guessKey(row.email),10))return res.status(429).json({error:'Too many incorrect codes. Try again in an hour.'});
  const code=String(req.body.code||'');
  db.prepare('UPDATE pending_registrations SET attempts=attempts+1 WHERE token_hash=?').run(row.token_hash);
  if(!/^\d{6}$/.test(code)||!crypto.timingSafeEqual(Buffer.from(codeHash(tokenFor(req),code),'hex'),Buffer.from(row.code_hash,'hex'))){count(guessKey(row.email),10);return res.status(400).json({error:'That verification code is incorrect.'})}
  try{
   const user=db.transaction(()=>{const user=createAccount(JSON.parse(row.payload));db.prepare('DELETE FROM pending_registrations WHERE token_hash=?').run(row.token_hash);return user})();
   setSession(res,user.id);res.clearCookie(cookie,{httpOnly:true,sameSite:'lax',secure:production,path:'/api/register'});res.status(201).json({user});
  }catch(error){res.status(String(error.code).startsWith('SQLITE_CONSTRAINT')?409:500).json({error:'Could not create the account. The email or username may already be in use.'})}
 });
 setInterval(()=>{db.prepare('DELETE FROM pending_registrations WHERE created<?').run(Date.now()-86400000);db.prepare('DELETE FROM verification_email_limits WHERE until<?').run(Date.now())},60000).unref();
 // begin(req,res,payload,{emailTaken,reserved}). The caller may take the mail budget first with begin.reserve
 // (before it looks the address up or hashes the password) and then passes reserved:true. With emailTaken the
 // response, cookie and timing are those of a normal registration, but the pending row can never be verified
 // and the mailbox owner gets a notice instead of a code.
 const tooMany=res=>{res.status(429).json({error:'Too many verification emails. Try again in an hour.'});return false};
 const begin=async(req,res,payload,{emailTaken=false,reserved=false}={})=>{
  if(!reserved&&!reserve(payload.email,req))return tooMany(res);
  const token=crypto.randomBytes(32).toString('base64url'),code=String(crypto.randomInt(0,1000000)).padStart(6,'0'),now=Date.now(),hash=digest(token);
  db.prepare('INSERT INTO pending_registrations VALUES(?,?,?,?,?,?,?,0)').run(hash,payload.email,JSON.stringify(emailTaken?{decoy:true}:payload),emailTaken?blankHash():codeHash(token,code),now+600000,now,now);
  try{await (emailTaken?sendExisting(payload.email):sendEmail(payload.email,code));res.cookie(cookie,token,{httpOnly:true,sameSite:'lax',secure:production,path:'/api/register',maxAge:86400000});return res.status(202).json(state({email:payload.email,expires:now+600000,sent:now}))}
  catch{db.prepare('DELETE FROM pending_registrations WHERE token_hash=?').run(hash);return res.status(503).json({error:'Could not send your verification email. Please try again shortly.'})}
 };
 return Object.assign(begin,{reserve:(req,res,email)=>reserve(email,req)||tooMany(res),enabled:true});
}
