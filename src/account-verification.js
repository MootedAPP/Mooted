import {weakPassword,weakPasswordMessage} from './password-rules.js';
import crypto from 'node:crypto';
import {passwords,passwordQueueFull,sendPasswordBusy} from './password-hashing.js';
import {sendAccountEmail} from './email-verification.js';
import {clientKey} from './api-protection.js';

const minute=60_000, day=86_400_000;
const digest=value=>crypto.createHash('sha256').update(value).digest('hex');
const codeDigest=(token,code)=>crypto.createHmac('sha256',token).update(code).digest('hex');
const randomToken=()=>crypto.randomBytes(32).toString('base64url');
const emailAddress=value=>String(value||'').trim().toLowerCase();
const validEmail=email=>email.length<=254&&/^\S+@\S+\.\S+$/.test(email);
const version=user=>digest(JSON.stringify([user.email,user.password_hash,user.totp_secret]));
const unavailable={error:'That code is invalid or expired. Request a new code.'};
// Password-recovery codes are typed by someone who has no session, so they carry 40 bits (8 of 32 unambiguous
// symbols) instead of 6 digits. Case, spaces and the hyphen shown in the mail are ignored.
const recoveryAlphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const recoveryCode=()=>Array.from({length:8},()=>recoveryAlphabet[crypto.randomInt(recoveryAlphabet.length)]).join('');
const typedCode=(purpose,value)=>{
 if(purpose!=='recovery')return /^\d{6}$/.test(String(value||''))?String(value):'';
 const code=String(value||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
 return code.length===8?code:'';
};

export function installAccountVerification({
 app,db,requireUser,currentUser,sessionKey,publicUser,setSession,revokeSessions,deleteAccount,deletionConflict,clearPasskeys=()=>{},siteOrigin='',recoveryEmailEnabled=true,
 // Confirms the password (and the second factor when enabled); answers the request itself and resolves to false on failure.
 confirmIdentity=async(_req,res)=>{res.status(403).json({error:'Password is incorrect.'});return false},
}){
 db.exec(`
  CREATE TABLE IF NOT EXISTS account_challenges (
   token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
   purpose TEXT NOT NULL, version TEXT NOT NULL, session_key TEXT NOT NULL, destination TEXT NOT NULL,
   code_hash TEXT NOT NULL, expires INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX IF NOT EXISTS account_challenges_user ON account_challenges(user_id,purpose);
  CREATE TABLE IF NOT EXISTS account_request_limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS scheduled_account_deletions (
   user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, due_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS account_deletion_receipts (
   id INTEGER PRIMARY KEY, email TEXT NOT NULL, expires INTEGER NOT NULL, retry_at INTEGER NOT NULL DEFAULT 0
  );
 `);
 const findUser=db.prepare('SELECT * FROM users WHERE id=? AND deleted_at IS NULL');
 const remove=db.prepare('DELETE FROM account_challenges WHERE token_hash=?');
 const lookup=db.prepare('SELECT * FROM account_challenges WHERE token_hash=?');
 const lookupEmail=db.prepare('SELECT * FROM users WHERE email=? AND deleted_at IS NULL');
 const reserve=(key,limit,windowMs)=>{
  const now=Date.now(),hash=digest(key);
  return Boolean(db.prepare(`INSERT INTO account_request_limits VALUES(?,1,?)
   ON CONFLICT(key) DO UPDATE SET count=CASE WHEN expires<=? THEN 1 ELSE count+1 END,
   expires=CASE WHEN expires<=? THEN excluded.expires ELSE expires END
   WHERE expires<=? OR count<?`).run(hash,now+windowMs,now,now,now,limit).changes);
 };
 const limited=res=>res.status(429).json({error:'Too many attempts. Try again later.'});
 const exhausted=(key,limit)=>{const row=db.prepare('SELECT count,expires FROM account_request_limits WHERE key=?').get(digest(key));return Boolean(row&&row.expires>Date.now()&&row.count>=limit)};
 // Wrong codes are also counted per account, across challenges and client addresses: ten in 24 hours and typed
 // codes stop working for that account until the window ends. A mailed reset link is not affected.
 const failureKey=row=>`code-fail:${row.purpose==='recovery'?'recovery':'account'}:${row.user_id}`;
 const store=(user,purpose,key,destination,code,token=randomToken())=>{
  db.prepare('INSERT INTO account_challenges VALUES(?,?,?,?,?,?,?,?,0)').run(
   digest(token),user.id,purpose,version(user),key,destination,codeDigest(token,code),Date.now()+10*minute,
  );
  return token;
 };
 const issue=(user,purpose,key,destination,description,linkFor)=>{
  const code=String(crypto.randomInt(0,1_000_000)).padStart(6,'0');
  const token=store(user,purpose,key,destination,code);
  const delivery=sendAccountEmail(destination,linkFor?'Reset your Mooted password':'Your Mooted verification code',[
   'Hello,',description,'If you didn’t request this, you can ignore this email.',
   linkFor?'This link and code are valid for 10 minutes. Never share them.':'This code is valid for 10 minutes. Never share it.',
  ],code,linkFor?.(token,code)).catch(error=>{remove.run(digest(token));throw error});
  return {token,delivery};
 };
 const read=(req,purpose,user,key)=>{
  const token=String(req.body.token||'');
  if(!/^[\w-]{43}$/.test(token))return null;
  const row=lookup.get(digest(token));
  if(!row||row.purpose!==purpose||row.expires<=Date.now()||row.attempts>=5||row.session_key!==key)return null;
  const account=user||findUser.get(row.user_id);
  return account&&account.id===row.user_id&&row.version===version(account)?{row,account,token}:null;
 };
 const verify=(req,purpose,user,key)=>{
  const challenge=read(req,purpose,user,key);
  if(!challenge)return null;
  // The token of a reset link is itself a 256-bit secret from the mailbox, so it has no guess budget.
  const budgeted=purpose!=='recovery-link';
  if(budgeted&&exhausted(failureKey(challenge.row),10))return null;
  db.prepare('UPDATE account_challenges SET attempts=attempts+1 WHERE token_hash=?').run(challenge.row.token_hash);
  const code=typedCode(purpose,req.body.code);
  if(code&&crypto.timingSafeEqual(
   Buffer.from(codeDigest(challenge.token,code),'hex'),Buffer.from(challenge.row.code_hash,'hex'),
  ))return challenge;
  if(budgeted)reserve(failureKey(challenge.row),10,day);
  return null;
 };
 const authenticatedEmail=async(req,res,purpose,email,description,grant)=>{
  if(!reserve(`account-mail:${req.user.id}`,5,60*minute)||!reserve(`mailbox:${email}`,5,60*minute))return limited(res);
  if(grant&&!remove.run(grant.row.token_hash).changes)return res.status(400).json(unavailable);
  const challenge=issue(req.user,purpose,sessionKey(req),email,description);
  try{await challenge.delivery;return res.json({token:challenge.token})}
  catch{return res.status(503).json({error:'Could not send your code. Try again later.'})}
 };

 app.post('/api/account/recovery/start',(req,res)=>{
  if(!recoveryEmailEnabled)return res.status(503).json({error:'Email password recovery is disabled on localhost.'});
  const email=emailAddress(req.body.email);
  if(!validEmail(email))return res.status(400).json({error:'Enter a valid email address.'});
  // Budgets per client are keyed like the API limiter: one IPv6 /64 is one client.
  const source=clientKey(req.ip);
  if(!reserve(`recovery-ip:${source}`,20,60*minute))return limited(res);
  const user=lookupEmail.get(email);
  let token=randomToken();
  // Anonymous starts have their own budgets, so they cannot use up the budget of the owner's signed-in flows
  // (e-mail change, deletion codes): three mails an hour per requesting address and mailbox, eight per mailbox.
  if(user&&!user.is_bot&&reserve(`recovery-source:${source}:${email}`,3,60*minute)&&reserve(`recovery-mailbox:${email}`,8,60*minute)){
   // Whoever asked gets a token that only works together with the 8-character code from the mail. The mailed link
   // carries a different 256-bit token that is never shown to the requester, so knowing an address and starting
   // recovery leaves 40 unknown bits (typed code, with a per-account failure budget) or 256 (link).
   const code=recoveryCode(),linkCode=String(crypto.randomInt(0,1_000_000)).padStart(6,'0');
   token=store(user,'recovery','',email,code);
   const linkToken=siteOrigin?store(user,'recovery-link','',email,linkCode):'';
   // The link token and code travel in the URL fragment, so they are never sent to the server in a page request or Referer.
   void sendAccountEmail(email,'Reset your Mooted password',[
    'Hello,',linkToken?'Use the link below, or enter the code in Mooted, to reset your password.':'Enter the code in Mooted to reset your password.','If you didn’t request this, you can ignore this email.',
    linkToken?'This link and code are valid for 10 minutes. Never share them.':'This code is valid for 10 minutes. Never share it.',
   ],`${code.slice(0,4)}-${code.slice(4)}`,linkToken?{url:`${siteOrigin}/reset-password#token=${linkToken}&code=${linkCode}`,label:'Reset password'}:undefined)
    .catch(()=>{remove.run(digest(token));if(linkToken)remove.run(digest(linkToken))});
  }
  res.json({token});
 });
 app.post('/api/account/recovery/verify',(req,res)=>{
  if(!reserve(`recovery-check:${clientKey(req.ip)}`,40,60*minute))return limited(res);
  const challenge=verify(req,read(req,'recovery-link',null,'')?'recovery-link':'recovery',null,'');
  if(!challenge)return res.status(400).json(unavailable);
  // One use ends every outstanding reset code and link for the account.
  db.prepare("DELETE FROM account_challenges WHERE user_id=? AND purpose IN ('recovery','recovery-link')").run(challenge.account.id);
  res.json({token:store(challenge.account,'reset','','','')});
 });
 app.post('/api/account/recovery/finish',async(req,res)=>{
  const challenge=read(req,'reset',null,'');
  if(!challenge)return res.status(400).json(unavailable);
  const password=req.body.password;
  if(typeof password!=='string'||password.length<8||Buffer.byteLength(password)>72){
   return res.status(400).json({error:'Use at least 8 characters and no more than 72 UTF-8 bytes.'});
  }
  if(weakPassword(password,challenge.account.username,challenge.account.email))return res.status(400).json({error:weakPasswordMessage});
  // Hashing runs in the bounded worker pool; a full queue is answered with 503 and Retry-After.
  let hash;
  try{hash=await passwords.hash(password,12)}catch(error){if(passwordQueueFull(error))return sendPasswordBusy(res);throw error}
  const fresh=read(req,'reset',null,'');
  if(!fresh)return res.status(400).json(unavailable);
  db.transaction(()=>{
   db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(hash,fresh.account.id);
   db.prepare('DELETE FROM account_challenges WHERE user_id=?').run(fresh.account.id);
   db.prepare('DELETE FROM sessions WHERE user_id=?').run(fresh.account.id);
   // Whoever had the old password may have added a passkey, so a reset removes them all.
   clearPasskeys(fresh.account.id);
  })();
  revokeSessions(fresh.account.id);
  // Tell the owner; skipped silently when no mail provider is configured.
  void sendAccountEmail(fresh.account.email,'Your Mooted password was reset',[
   'Hello,','The password of your Mooted account was just reset with a code or link sent to this address. All devices were signed out and any passkeys were removed.',
   'If this was not you, reset your password again from the sign-in page and check who can read this mailbox.',
  ]).catch(()=>{});
  res.status(204).end();
 });

 app.post('/api/account/email/start',requireUser,(req,res)=>
  authenticatedEmail(req,res,'email-old',req.user.email,'Enter this code in Mooted to verify your current email address.'));
 app.post('/api/account/email/verify-old',requireUser,(req,res)=>{
  const key=sessionKey(req),challenge=verify(req,'email-old',req.user,key);
  if(!challenge)return res.status(400).json(unavailable);
  remove.run(challenge.row.token_hash);
  res.json({token:store(req.user,'email-approved',key,'','')});
 });
 app.post('/api/account/email/send-new',requireUser,async(req,res)=>{
  const challenge=read(req,'email-approved',req.user,sessionKey(req));
  if(!challenge)return res.status(400).json(unavailable);
  const email=emailAddress(req.body.email);
  if(!validEmail(email)||email===req.user.email)return res.status(400).json({error:'Enter a different, valid email address.'});
  if(lookupEmail.get(email)){
   // An address that already has an account gets the same budgets, answer and timing as a free one.
   // The token belongs to a challenge whose code nobody knows, and the mailbox owner gets a notice, not a code.
   if(!reserve(`account-mail:${req.user.id}`,5,60*minute)||!reserve(`mailbox:${email}`,5,60*minute))return limited(res);
   if(!remove.run(challenge.row.token_hash).changes)return res.status(400).json(unavailable);
   const token=store(req.user,'email-new',sessionKey(req),email,randomToken());
   try{
    await sendAccountEmail(email,'Someone tried to use your email address on Mooted',[
     'Hello,','Someone tried to change the email address of their Mooted account to this address, but it already has an account.',
     "If it wasn't you, you can ignore this email. Nothing has changed.",
    ]);
    return res.json({token});
   }catch{remove.run(digest(token));return res.status(503).json({error:'Could not send your code. Try again later.'})}
  }
  return authenticatedEmail(req,res,'email-new',email,'Enter this code in Mooted to verify your new email address.',challenge);
 });
 app.post('/api/account/email/finish',requireUser,(req,res)=>{
  const challenge=verify(req,'email-new',req.user,sessionKey(req));
  if(!challenge)return res.status(400).json(unavailable);
  if(lookupEmail.get(challenge.row.destination))return res.status(409).json({error:'That email address is already in use.'});
  db.transaction(()=>{
   db.prepare('UPDATE users SET email=?,email_verified_at=CURRENT_TIMESTAMP WHERE id=?').run(challenge.row.destination,req.user.id);
   db.prepare('DELETE FROM account_challenges WHERE user_id=?').run(req.user.id);
   db.prepare('DELETE FROM sessions WHERE user_id=?').run(req.user.id);
  })();
  revokeSessions(req.user.id);
  setSession(res,req.user.id);
  res.json({user:publicUser(findUser.get(req.user.id))});
 });

 const pending=db.prepare('SELECT due_at FROM scheduled_account_deletions WHERE user_id=?');
 app.get('/api/account/deletion',requireUser,(req,res)=>{
  const deletion=pending.get(req.user.id);
  const ownedServers=db.prepare('SELECT id,name,icon_url AS iconUrl FROM communities WHERE owner_id=? ORDER BY name COLLATE NOCASE,id').all(req.user.id);
  res.json({dueAt:deletion?.due_at||null,ownedServers,blocked:deletionConflict(req.user.id)});
 });
 app.post('/api/account/deletion/code',requireUser,(req,res)=>
  authenticatedEmail(req,res,'delete',req.user.email,'Enter this code in Mooted to schedule your account deletion in seven days.'));
 app.post('/api/account/deletion',requireUser,async(req,res)=>{
  const {method}=req.body;
  if(!['code','password','delayed'].includes(method))return res.status(400).json({error:'Choose a deletion method.'});
  if(pending.get(req.user.id))return res.status(409).json({error:'Your account deletion is already scheduled.'});
  const key=sessionKey(req);
  let challenge;
  if(method==='code'){
   challenge=verify(req,'delete',req.user,key);
   if(!challenge)return res.status(400).json(unavailable);
  }
  if(method!=='code'){
   // "password" and "delayed" both need the password again, and the second factor when it is on. The longer
   // delay of "delayed" is no substitute for knowing who is asking.
   if(!reserve(`delete-password:${req.user.id}`,5,15*minute))return limited(res);
   try{if(!await confirmIdentity(req,res,'Password is incorrect.'))return}
   catch(error){if(passwordQueueFull(error))return sendPasswordBusy(res);throw error}
  }
  const user=currentUser(req);
  if(!user||user.id!==req.user.id||version(user)!==version(req.user))return res.status(401).json({error:'Sign in again.'});
  const conflict=deletionConflict(user.id);
  if(conflict)return res.status(409).json({error:conflict});
  const days=method==='delayed'?30:7,dueAt=Date.now()+days*day;
  if(!db.prepare('INSERT OR IGNORE INTO scheduled_account_deletions VALUES(?,?)').run(user.id,dueAt).changes){
   return res.status(409).json({error:'Your account deletion is already scheduled.'});
  }
  if(challenge)remove.run(challenge.row.token_hash);
  void sendAccountEmail(user.email,'Your Mooted account deletion is scheduled',[
   'Hello,',`Your Mooted account is scheduled for deletion in ${days} days.`,
   'You can cancel the request in Account settings before your account is deleted.',
  ]).catch(()=>{});
  res.json({dueAt});
 });
 app.delete('/api/account/deletion',requireUser,(req,res)=>{
  db.prepare('DELETE FROM scheduled_account_deletions WHERE user_id=?').run(req.user.id);
  res.status(204).end();
 });

 let running=false;
 async function processDeletions(){
  if(running)return;
  running=true;
  try{
   const now=Date.now();
   db.prepare('DELETE FROM account_challenges WHERE expires<=?').run(now);
   db.prepare('DELETE FROM account_request_limits WHERE expires<=?').run(now);
   for(const {user_id} of db.prepare('SELECT user_id FROM scheduled_account_deletions WHERE due_at<=?').all(now)){
    const user=findUser.get(user_id);
    if(!user||deletionConflict(user_id))continue;
    try{deleteAccount(user)}
    catch(error){console.error('Scheduled account deletion failed:',error.code||'unknown error')}
   }
   db.prepare('DELETE FROM account_deletion_receipts WHERE expires<=?').run(now);
   const receipts=db.prepare('SELECT id,email FROM account_deletion_receipts WHERE retry_at<=? ORDER BY id LIMIT 20').all(now);
   await Promise.all(receipts.map(async receipt=>{
    db.prepare('UPDATE account_deletion_receipts SET retry_at=? WHERE id=?').run(now+15*minute,receipt.id);
    try{
     await sendAccountEmail(receipt.email,'Your Mooted account has been deleted',[
      'Hello,','Your Mooted account has been deleted and you can no longer sign in.',
      'Shared messages may remain visible under Deleted User.',
     ]);
     db.prepare('DELETE FROM account_deletion_receipts WHERE id=?').run(receipt.id);
    }catch{/* Retry on the next eligible pass. */}
   }));
  }finally{running=false}
 }
 const sweepAccountDeletions=()=>void processDeletions().catch(error=>console.error('Account deletion worker failed:',error.code||'unknown error'));
 setInterval(sweepAccountDeletions,minute).unref();
 sweepAccountDeletions();
}
