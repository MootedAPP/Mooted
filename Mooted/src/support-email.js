// Support by email. Staff answers go out as email, and an email back lands in the same request.
//
// Resend receives mail for MOOTED_SUPPORT_EMAIL and calls /api/support/email/events. The call is signed; it only names
// the email, so the text is fetched from Resend afterwards. Every answer carries a Reply-To address with a key that
// belongs to one request (help+12345678-<key>@…). Knowing that address can add a message to the request, never read it.
// Without the settings below nothing is received and emails point to the website instead.
import crypto from 'node:crypto';
import express from 'express';
import {emailApi,postEmail} from './email-verification.js';
import {SUPPORT_LIMITS} from './support-shared.js';

const day=864e5,maxAttempts=8,maxEmailText=400_000;
const cutLine='Write your reply above this line';
const escapeHtml=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const same=(a,b)=>{const one=Buffer.from(String(a)),two=Buffer.from(String(b));return one.length===two.length&&crypto.timingSafeEqual(one,two)};
export const validEmail=value=>value.length<=254&&/^[^\s@<>(),;:"\\[\]]+@[^\s@<>(),;:"\\[\]]+\.[^\s@<>(),;:"\\[\]]{2,}$/.test(value);
export const addressOf=value=>{const text=String(value||'').slice(0,1000),open=text.lastIndexOf('<'),close=text.indexOf('>',open),found=(open>=0&&close>open?text.slice(open+1,close):text).trim().toLowerCase();return validEmail(found)?found:''};

// Svix signatures: HMAC-SHA256 over "id.timestamp.body" with the base64 key after "whsec_".
export function signedByResend(secret,headers,body,now=Date.now()){
 const id=String(headers['svix-id']||''),time=String(headers['svix-timestamp']||''),given=String(headers['svix-signature']||'');
 if(!secret||!id||!/^\d{9,12}$/.test(time)||Math.abs(now/1000-Number(time))>300)return false;
 const wanted=crypto.createHmac('sha256',Buffer.from(secret.replace(/^whsec_/,''),'base64')).update(`${id}.${time}.`).update(body).digest('base64');
 return given.split(' ').slice(0,10).some(part=>part.startsWith('v1,')&&same(part.slice(3),wanted));
}

const entities={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',rsquo:'’',lsquo:'‘',ldquo:'“',rdquo:'”',ndash:'–',mdash:'—',hellip:'…',pound:'£',euro:'€'};
const character=code=>code>0&&code<=0x10ffff&&!(code>=0xd800&&code<=0xdfff)?String.fromCodePoint(code):'';
export function htmlToText(html){
 let out='',index=0;const source=String(html||'').slice(0,maxEmailText),lower=source.toLowerCase();
 while(index<source.length){
  const open=source.indexOf('<',index);
  if(open<0){out+=source.slice(index).replace(/\s+/g,' ');break}
  out+=source.slice(index,open).replace(/\s+/g,' ');
  if(source.startsWith('<!--',open)){const end=source.indexOf('-->',open);index=end<0?source.length:end+3;continue}
  const close=source.indexOf('>',open);if(close<0)break;
  const tag=/^<\/?([a-z][a-z0-9]*)/.exec(lower.slice(open,open+20))?.[1];index=close+1;
  if(['style','script','head','title'].includes(tag)&&lower[open+1]!=='/'){const end=lower.indexOf('</'+tag,index);index=end<0?source.length:source.indexOf('>',end)+1||source.length;continue}
  if(tag==='br')out+='\n';else if(tag==='li'&&lower[open+1]!=='/')out+='\n- ';else if(['p','div','tr','h1','h2','h3','ul','ol','blockquote','table'].includes(tag))out+='\n';
 }
 return out.replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|([a-z]{2,8}));/gi,(whole,decimal,hex,name)=>decimal?character(Number(decimal)):hex?character(parseInt(hex,16)):entities[name.toLowerCase()]??whole);
}

// Only what the person wrote: without the email they answered, and without the usual "On … wrote:" above it.
export function newText(value){
 const lines=String(value||'').replace(/\r\n?/g,'\n').replace(/[\u200b\u200e\u200f\u2060\ufeff]/g,'').replace(/\u00a0/g,' ').split('\n').map(line=>line.trimEnd());
 let end=lines.length;
 for(let index=0;index<lines.length;index++){
  const line=lines[index].replace(/^[>\s]+/,''),next=(lines[index+1]||'').trim();
  if(line.includes(cutLine)||/^-{3,}\s*(?:Original Message|Forwarded message)\s*-{3,}$/i.test(line)||/^_{20,}$/.test(line)||(/^From:\s/i.test(line)&&/^(?:Sent|Date|To):\s/i.test(next))||(/^On\s.{6,200}\swrote:$/i.test(line)||(/^On\s.{6,200}$/i.test(line)&&/wrote:$/i.test(next)&&next.length<200))||/^-- ?$/.test(lines[index])||/^Sent from my \w+/i.test(line)){end=index;break}
 }
 let kept=lines.slice(0,end);
 while(kept.length&&(!kept.at(-1).trim()||kept.at(-1).startsWith('>')))kept.pop();
 // "Name <address>:" or "On …" left just above the cut line by some mail apps.
 if(end<lines.length&&lines[end].includes(cutLine)){while(kept.length&&/(?:wrote|écrit|schrieb|escribió)\s*:$|^On\s.{6,200}$|<[^\s@]+@[^\s@]+>.{0,20}:?$/i.test(kept.at(-1).trim())){kept.pop();while(kept.length&&!kept.at(-1).trim())kept.pop()}}
 return kept.join('\n').replace(/\n{3,}/g,'\n\n').trim();
}

const paragraph=(line,style='')=>`<p style="margin:0 0 16px;${style}">${escapeHtml(line).replace(/\n/g,'<br>')}</p>`;
export function buildSupportEmail({lines=[],message='',link,canReply=false}){
 const text=[...(canReply?[`— ${cutLine} —`]:[]),...lines,...(message?[message]:[]),...(link?[`${link.label}: ${link.url}`]:[]),'– Mooted Support'].join('\n\n');
 const html=`<div style="font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.55;color:#22202b;max-width:600px">${canReply?paragraph(`— ${cutLine} —`,'color:#8a8696;font-size:12px'):''}${lines.map(line=>paragraph(line)).join('')}${message?`<div style="margin:0 0 20px;padding:16px 18px;border-radius:10px;background:#f3f2fb">${message.split(/\n{2,}/).map((part,index,all)=>`<p style="margin:0 0 ${index===all.length-1?0:12}px">${escapeHtml(part).replace(/\n/g,'<br>')}</p>`).join('')}</div>`:''}${link?`<p style="margin:0 0 20px"><a href="${escapeHtml(link.url)}" style="display:inline-block;padding:11px 20px;border-radius:8px;background:#625bea;color:#ffffff;font-weight:bold;text-decoration:none">${escapeHtml(link.label)}</a></p>`:''}${paragraph('– Mooted Support','color:#6b6777')}</div>`;
 return {text,html};
}

export function installSupportEmail({app,db,files,production,mailEnabled,record}){
 const messageColumns=new Set(db.prepare('PRAGMA table_info(support_messages)').all().map(column=>column.name)),ticketColumns=new Set(db.prepare('PRAGMA table_info(support_tickets)').all().map(column=>column.name));
 for(const name of ['via','email_id','email_state','email_message_id'])if(!messageColumns.has(name))db.exec(`ALTER TABLE support_messages ADD COLUMN ${name} TEXT NOT NULL DEFAULT ''`);
 for(const name of ['reply_key','channel'])if(!ticketColumns.has(name))db.exec(`ALTER TABLE support_tickets ADD COLUMN ${name} TEXT NOT NULL DEFAULT ''`);
 db.exec(`CREATE INDEX IF NOT EXISTS support_messages_email ON support_messages(email_id) WHERE email_id<>'';
  CREATE TABLE IF NOT EXISTS support_inbound(email_id TEXT PRIMARY KEY,state TEXT NOT NULL DEFAULT 'waiting',result TEXT NOT NULL DEFAULT '',attempts INTEGER NOT NULL DEFAULT 0,next_at INTEGER NOT NULL DEFAULT 0,received_at TEXT NOT NULL);
  CREATE INDEX IF NOT EXISTS support_inbound_waiting ON support_inbound(next_at) WHERE state='waiting';
  CREATE TABLE IF NOT EXISTS support_blocked_senders(email TEXT PRIMARY KEY,blocked_by INTEGER REFERENCES users(id) ON DELETE SET NULL,created_at TEXT NOT NULL);`);

 const address=addressOf(process.env.MOOTED_SUPPORT_EMAIL),secret=process.env.RESEND_WEBHOOK_SECRET||'',key=process.env.RESEND_RECEIVING_KEY||process.env.RESEND_API_KEY||'';
 const receiving=Boolean(mailEnabled&&address&&secret&&key),[mailbox,domain]=address.split('@');
 const from=`Mooted Support <${addressOf(process.env.RESEND_FROM)||'noreply@mooted.app'}>`;
 const replyKey=ticket=>{let value=db.prepare('SELECT reply_key FROM support_tickets WHERE id=?').get(ticket.id)?.reply_key;if(!value){value=crypto.randomBytes(12).toString('hex');db.prepare('UPDATE support_tickets SET reply_key=? WHERE id=?').run(value,ticket.id)}return value};
 const replyAddress=ticket=>`${mailbox}+${ticket.public_id}-${replyKey(ticket)}@${domain}`;
 // {} for the plain support address, {id,key} for the address of one request, null for anything else.
 const readAddress=value=>{
  const [name,host]=addressOf(value).split('@');if(!receiving||host!==domain)return null;
  if(name===mailbox)return {};
  const parts=name.startsWith(mailbox+'+')?/^(\d{8})-([0-9a-f]{24})$/.exec(name.slice(mailbox.length+1)):null;
  return parts?{id:parts[1],key:parts[2]}:null;
 };

 // ---- Sending
 const threadOf=ticket=>db.prepare("SELECT email_message_id AS id FROM support_messages WHERE ticket_id=? AND email_message_id<>'' ORDER BY id DESC LIMIT 10").all(ticket.id).map(row=>row.id).reverse();
 async function send(ticket,to,{lines,message,link,automatic=false,messageId=null,canReply=receiving}){
  const thread=threadOf(ticket),headers={...(thread.length?{'In-Reply-To':thread.at(-1),References:thread.join(' ')}:{}),...(automatic?{'Auto-Submitted':'auto-replied','X-Auto-Response-Suppress':'All'}:{})};
  // The subject only repeats their own words when they wrote to us from that very address.
  const subject=ticket.channel==='email'&&ticket.status!=='unconfirmed'?`Re: ${ticket.subject} [#${ticket.public_id}]`:`Your Mooted Support request [#${ticket.public_id}]`;
  try{
   const id=await postEmail({from,to:[to],subject,...buildSupportEmail({lines,message,link,canReply}),...(canReply?{reply_to:replyAddress(ticket)}:{}),...(Object.keys(headers).length?{headers}:{})});
   if(messageId)db.prepare("UPDATE support_messages SET email_id=?,email_state=CASE email_state WHEN '' THEN 'sent' ELSE email_state END WHERE id=?").run(id||'',messageId);
  }catch(error){
   if(messageId){db.prepare("UPDATE support_messages SET email_state='failed' WHERE id=?").run(messageId);record(ticket.id,null,'email','could not be sent')}
   throw error;
  }
 }

 // ---- Receiving
 let handlers=null;const working=new Set();
 const finish=(id,state,result='')=>db.prepare('UPDATE support_inbound SET state=?,result=? WHERE email_id=?').run(state,result,id);
 const ask=async path=>{
  const response=await fetch(emailApi()+path,{headers:{Authorization:'Bearer '+key},signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error('Resend answered '+response.status);
  return response.json();
 };
 async function download(url,limit){
  const place=new URL(url);if(place.protocol!=='https:'&&production)throw Error('Unexpected address');
  const response=await fetch(place,{signal:AbortSignal.timeout(30000)});if(!response.ok||!response.body)throw Error('Download answered '+response.status);
  const parts=[];let size=0;for await(const part of response.body){size+=part.length;if(size>limit)return null;parts.push(part)}
  return Buffer.concat(parts);
 }
 // Up to five files. Small pictures inside the text are nearly always signatures.
 async function takeFiles(id,email,owner){
  const wanted=(email.attachments||[]).filter(file=>!(file.content_disposition==='inline'&&/^image\//.test(file.content_type||'')&&Number(file.size)<15_000));
  if(!wanted.length)return {ids:[],missed:[]};
  const listed=(await ask(`/emails/receiving/${encodeURIComponent(id)}/attachments?limit=50`)).data||[],ids=[],missed=[];
  for(const file of wanted){
   const source=listed.find(item=>item.id===file.id),name=String(file.filename||'attachment').slice(0,120);
   if(!source?.download_url||ids.length>=SUPPORT_LIMITS.files){missed.push(name);continue}
   const bytes=await download(source.download_url,20*1024*1024);
   try{if(!bytes)throw Error('too large');ids.push(await files.save('support',owner,{name,type:String(source.content_type||'').split(';')[0].toLowerCase(),bytes}))}catch{missed.push(name)}
  }
  return {ids,missed};
 }
 const automatic=(headers,sender)=>{
  const value=name=>String(headers[name]||'').toLowerCase();
  return Boolean(value('auto-submitted')&&!value('auto-submitted').startsWith('no'))||/bulk|junk|list|auto_reply/.test(value('precedence'))||Boolean(value('x-autoreply')||value('x-autorespond')||value('list-id'))||value('return-path')==='<>'||/^(?:mailer-daemon|postmaster|no-?reply|do-?not-?reply|bounces?)(?:[+@]|$)/.test(sender);
 };
 async function read(id){
  const email=await ask('/emails/receiving/'+encodeURIComponent(id)),headers=Object.fromEntries(Object.entries(email.headers||{}).map(([name,value])=>[name.toLowerCase(),value])),sender=addressOf(email.from)||addressOf(headers.from);
  const targets=[email.to,email.cc,email.bcc,email.received_for].flat().map(readAddress).filter(Boolean),target=targets.find(item=>item.id)||targets[0];
  if(!target)return 'not for support';
  if(!sender||sender===address||readAddress(sender)||sender===addressOf(from))return 'no usable sender';
  if(automatic(headers,sender))return 'automatic email';
  if(db.prepare('SELECT 1 FROM support_blocked_senders WHERE email=?').get(sender))return 'blocked sender';
  const dmarc=String(email.authentication?.dmarc||'').toLowerCase();
  const plain=email.text?.trim()?email.text.slice(0,maxEmailText):htmlToText(email.html);let body=newText(plain)||(target.id?'':plain.trim());
  if(body.length>SUPPORT_LIMITS.body)body=body.slice(0,SUPPORT_LIMITS.body-40).trimEnd()+'\n\n(The rest of this email was cut off.)';
  const messageId=/^<[^<>\s]{3,900}>$/.test(String(email.message_id||''))?email.message_id:'';
  return handlers.receive({target,sender,body,subject:String(email.subject||''),messageId,trust:dmarc==='pass'?'genuine':dmarc==='fail'?'fake':'unsure',takeFiles:owner=>takeFiles(id,email,owner)});
 }
 async function handle(id){
  if(working.has(id))return;working.add(id);
  try{const row=db.prepare("SELECT attempts FROM support_inbound WHERE email_id=? AND state='waiting'").get(id);if(!row)return;
   try{finish(id,'done',await read(id)||'')}
   catch(error){const attempts=row.attempts+1;console.warn('A support email could not be read:',error.message);db.prepare('UPDATE support_inbound SET attempts=?,next_at=?,state=? WHERE email_id=?').run(attempts,Date.now()+Math.min(6e4*3**attempts,6*36e5),attempts>=maxAttempts?'failed':'waiting',id)}
  }finally{working.delete(id)}
 }
 const retry=()=>{if(receiving)for(const {email_id:id} of db.prepare("SELECT email_id FROM support_inbound WHERE state='waiting' AND next_at<=? LIMIT 20").all(Date.now()))void handle(id)};
 const states={'email.delivered':'delivered','email.bounced':'bounced','email.failed':'failed','email.suppressed':'bounced','email.complained':'complained'};

 app.post('/api/support/email/events',express.raw({type:()=>true,limit:'1mb'}),(req,res)=>{
  if(!receiving)return res.status(404).json({error:'Email support is not set up.'});
  if(!Buffer.isBuffer(req.body)||!signedByResend(secret,req.headers,req.body))return res.status(401).json({error:'Invalid signature.'});
  let event;try{event=JSON.parse(req.body)}catch{return res.status(400).json({error:'Invalid event.'})}
  const id=String(event?.data?.email_id||'');
  if(/^[\w-]{8,80}$/.test(id)){
   if(event.type==='email.received'){
    // Resend tells us about every email to the domain, and repeats itself when unsure we heard.
    const data=event.data;
    if([data.to,data.cc,data.bcc,data.received_for].flat().some(value=>readAddress(value))&&db.prepare('INSERT OR IGNORE INTO support_inbound(email_id,received_at) VALUES(?,?)').run(id,new Date().toISOString()).changes)setImmediate(()=>void handle(id));
   }else if(states[event.type])handlers.delivery(id,states[event.type]);
  }
  res.json({ok:true});
 });
 app.get('/api/support/email',(_req,res)=>res.json({address:receiving?address:''}));

 const timer=setInterval(retry,6e4);timer.unref();
 return {receiving,address:receiving?address:'',sending:mailEnabled,send,retry,
  start:value=>{handlers=value;setImmediate(retry)},
  waiting:()=>receiving?db.prepare("SELECT COUNT(*) AS n FROM support_inbound WHERE state='failed' AND received_at>?").get(new Date(Date.now()-7*day).toISOString()).n:0,
  tidy:()=>db.prepare("DELETE FROM support_inbound WHERE state<>'waiting' AND received_at<?").run(new Date(Date.now()-30*day).toISOString())};
}
