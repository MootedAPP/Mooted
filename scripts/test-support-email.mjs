// Support by email: signed webhook, full answers out, replies and new requests in, and what must be refused.
// Resend is played by a local stand-in; no real email is sent.
import {spawn} from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import sharp from 'sharp';
import {addressOf,htmlToText,newText,signedByResend} from '../src/support-email.js';
process.env.MOOTED_PURPLE='900000000004,900000000009'; // The staff accounts this test makes.

// ---- Reading emails
assert.equal(addressOf('"A <x@evil.test>" <Ann@Example.com>'),'ann@example.com');assert.equal(addressOf('nonsense'),'');
assert.equal(newText('Thanks, that worked!\n\nOn Fri, 26 Dec 2026 at 10:00, Mooted Support\n<help@x.test> wrote:\n> — Write your reply above this line —\n> Hello,'),'Thanks, that worked!');
assert.equal(newText('It still fails.\r\n\r\nSent from my iPhone\r\n\r\n> On 26 Dec, Mooted wrote:\r\n> hi'),'It still fails.');
assert.equal(newText('Yes\n\n-----Original Message-----\nFrom: x'),'Yes');assert.equal(newText('Yes\n________________________________\nFrom: Mooted'),'Yes');
assert.equal(newText('First point\n> quoted\nMy answer'),'First point\n> quoted\nMy answer','answers between quotes stay');
assert.equal(newText('On my laptop it works.\nOn my phone it does not.'),'On my laptop it works.\nOn my phone it does not.');
assert.equal(htmlToText('<style>p{}</style><p>Tom &amp; Jo&#39;s</p><script>x()</script><div>line<br>two</div>').trim(),"Tom & Jo's\n\nline\ntwo");
{const began=Date.now();htmlToText('<'.repeat(3e5));htmlToText('<style>'.repeat(5e4));newText('On '.repeat(1e5));newText(('On '+'a '.repeat(90)+'\n').repeat(2000));assert.ok(Date.now()-began<3000,'hostile emails are read quickly')}
const secret='whsec_'+crypto.randomBytes(24).toString('base64');
const sign=(body,{time=Math.floor(Date.now()/1000),with:key=secret}={})=>({'svix-id':'msg_1','svix-timestamp':String(time),'svix-signature':'v1,'+Buffer.alloc(32).toString('base64')+' v1,'+crypto.createHmac('sha256',Buffer.from(key.slice(6),'base64')).update(`msg_1.${time}.${body}`).digest('base64')});
assert.ok(signedByResend(secret,sign('{}'),Buffer.from('{}')));assert.ok(!signedByResend(secret,sign('{}'),Buffer.from('{ }')));assert.ok(!signedByResend(secret,sign('{}',{time:1}),Buffer.from('{}')),'old calls are refused');assert.ok(!signedByResend('',sign('{}'),Buffer.from('{}')));

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'mooted-support-email-'));
const freePort=()=>new Promise(resolve=>{const probe=net.createServer().listen(0,'127.0.0.1',()=>{const {port}=probe.address();probe.close(()=>resolve(port))})});
const port=await freePort(),mailPort=await freePort(),origin='http://127.0.0.1:'+port,mailOrigin='http://127.0.0.1:'+mailPort;
const outbox=[],inbox=new Map();let broken=false,number=0;
const picture=await sharp({create:{width:60,height:40,channels:3,background:'#8844ff'}}).png().toBuffer();
const resend=http.createServer(async(req,res)=>{
 let body='';for await(const part of req)body+=part;const url=new URL(req.url,mailOrigin),json=(value,status=200)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(value))};
 if(url.pathname.startsWith('/file/'))return res.end(url.pathname==='/file/picture'?picture:'MZ not a picture');
 if(req.method==='POST'&&url.pathname==='/emails'){assert.equal(req.headers.authorization,'Bearer send-key');const mail={...JSON.parse(body),id:'sent-'+String(++number).padStart(6,'0')};outbox.push(mail);return json({id:mail.id})}
 assert.equal(req.headers.authorization,'Bearer read-key');if(broken)return json({},503);
 const [,,,id,files]=url.pathname.split('/'),email=inbox.get(id);if(!email)return json({},404);
 json(files?{data:(email.attachments||[]).map(file=>({...file,download_url:mailOrigin+'/file/'+file.id}))}:email);
}).listen(mailPort,'127.0.0.1');
const server=spawn(process.execPath,['server.js'],{cwd:root,env:{...process.env,PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:dataDir,NODE_ENV:'test',MOOTED_RESEND_URL:mailOrigin,RESEND_API_KEY:'send-key',RESEND_RECEIVING_KEY:'read-key',RESEND_WEBHOOK_SECRET:secret,RESEND_FROM:'Mooted <noreply@mooted.test>',MOOTED_SUPPORT_EMAIL:'help@support.mooted.test'},windowsHide:true,stdio:['ignore','pipe','pipe']});
let log='';server.stderr.on('data',data=>log+=data);
await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('server start timed out '+log)),30000);server.stdout.on('data',data=>{if(String(data).includes('listening')){clearTimeout(timer);resolve()}})});
const db=new Database(path.join(dataDir,'mooted.db'));
const until=async(check,what)=>{for(let turn=0;turn<100;turn++){const value=check();if(value)return value;await new Promise(resolve=>setTimeout(resolve,40))}throw Error('Waited too long for '+what+'\n'+log)};
const account=(name,publicId,badges='[]')=>{const id=Number(db.prepare('INSERT INTO users(email,username,display_name,password_hash,birthday,public_id,badges_json) VALUES(?,?,?,?,?,?,?)').run(name+'@mooted.test',name,name,'x','2000-01-01',publicId,badges).lastInsertRowid),token=crypto.randomBytes(24).toString('hex');db.prepare('INSERT INTO sessions(user_id,token_hash,expires_at) VALUES(?,?,?)').run(id,crypto.createHash('sha256').update(token).digest('hex'),new Date(Date.now()+864e5).toISOString());return {id,cookie:'mooted_session='+token}};
const call=async(who,method,url,body)=>{const response=await fetch(origin+url,{method,headers:{cookie:who?.cookie||'',...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});return {status:response.status,data:response.headers.get('content-type')?.includes('json')?await response.json():null}};
const event=async(type,data,options)=>{const body=JSON.stringify({type,data});return (await fetch(origin+'/api/support/email/events',{method:'POST',headers:{'Content-Type':'application/json',...sign(body,options)},body})).status};
// Puts an email in the stand-in's inbox, announces it and waits until it has been read. Answers with what became of it.
const arrive=async email=>{const id='email-'+String(++number).padStart(6,'0');inbox.set(id,{message_id:`<${id}@mail.test>`,headers:{},text:'',html:null,attachments:[],authentication:{spf:'pass',dkim:'pass',dmarc:'pass'},...email});assert.equal(await event('email.received',{email_id:id,to:email.to,from:email.from}),200);return (await until(()=>db.prepare("SELECT result FROM support_inbound WHERE email_id=? AND state='done'").get(id),'email '+id)).result};
const nextMail=async count=>{await until(()=>outbox.length>=count,'an email to go out');return outbox[count-1]};

try{
 const ann=account('ann','900000000001'),staff=account('staffer','900000000004','["staff"]');
 assert.deepEqual((await call(null,'GET','/api/support/email')).data,{address:'help@support.mooted.test'});

 // ---- A request on the site, answered by email, answered back by email
 const {ticket}=(await call(ann,'POST','/api/support/tickets',{category:'technical',subject:'Calls <b>drop</b>',body:'Every call drops after one minute.'})).data;
 const receipt=await nextMail(1);assert.equal(receipt.to[0],'ann@mooted.test');assert.ok(!JSON.stringify(receipt).includes('drop'),'their own words are not repeated');assert.equal(receipt.headers['Auto-Submitted'],'auto-replied');
 const replyTo=receipt.reply_to;assert.match(replyTo,new RegExp(`^help\\+${ticket.id}-[0-9a-f]{24}@support\\.mooted\\.test$`));assert.ok(replyTo.split('@')[0].length<=64);
 const answer=(await call(staff,'POST',`/api/staff/support/tickets/${ticket.id}/messages`,{body:'Please try <script>this</script>.\n\nThen tell us.'})).data.ticket;
 const sent=await nextMail(2);assert.match(sent.text,/Please try <script>this<\/script>\.\n\nThen tell us\./);assert.ok(sent.html.includes('&lt;script&gt;')&&!sent.html.includes('<script>'));assert.equal(sent.reply_to,replyTo);assert.equal(sent.from,'Mooted Support <noreply@mooted.test>');assert.ok(!JSON.stringify(sent).includes('staffer'),'nobody learns who answered');
 assert.equal(answer.status,'pending');await until(()=>db.prepare('SELECT 1 FROM support_messages WHERE email_id=?').get(sent.id),'the email number');
 assert.equal(await event('email.delivered',{email_id:sent.id}),200);
 assert.equal(await arrive({from:'Ann <ann@mooted.test>',to:[replyTo.toUpperCase()],subject:'Re: anything',text:'That fixed it, thanks!\n\nOn Fri, Mooted Support <noreply@mooted.test> wrote:\n> — Write your reply above this line —',attachments:[{id:'picture',filename:'shot.png',size:picture.length,content_type:'image/png',content_disposition:'attachment'},{id:'virus',filename:'run.exe',size:20,content_type:'application/x-msdownload',content_disposition:'attachment'},{id:'fake',filename:'fake.png',size:20,content_type:'image/png',content_disposition:'attachment'}]}),'added to request');
 let view=(await call(staff,'GET',`/api/staff/support/tickets/${ticket.id}`)).data.ticket,last=view.messages.at(-1);
 assert.equal(last.body,'That fixed it, thanks!');assert.equal(last.via,'email');assert.equal(last.kind,'user');assert.equal(view.status,'open');assert.deepEqual(last.files.map(file=>[file.name,file.mime]),[['shot.webp','image/webp']]);assert.equal(view.events.at(-1).detail,'run.exe, fake.png');assert.equal(view.messages[1].emailState,'delivered');
 assert.equal((await call(ann,'GET',last.files[0].url)).status,200);assert.equal((await call(null,'GET',last.files[0].url)).status,404);
 await call(staff,'POST',`/api/staff/support/tickets/${ticket.id}/messages`,{body:'Great.',status:'solved'});
 const third=await nextMail(3);assert.match(third.headers['In-Reply-To'],/^<email-\d+@mail\.test>$/);

 // ---- Not from the owner, faked, or a wrong key
 assert.equal(await arrive({from:'friend@else.test',to:[replyTo],text:'Hello from me'}),'kept as a note');
 view=(await call(ann,'GET',`/api/support/tickets/${ticket.id}`)).data.ticket;assert.ok(!JSON.stringify(view).includes('Hello from me'),'only staff see it');
 assert.equal(await arrive({from:'ann@mooted.test',to:[replyTo],text:'Give me the account',authentication:{dmarc:'fail'}}),'kept as a note');
 assert.equal(await arrive({from:'ann@mooted.test',to:[replyTo.replace(/-[0-9a-f]{24}/,'-'+'0'.repeat(24))],text:'guess'}),'unknown request');
 // Without the special address the number is enough for the owner, and for nobody else.
 assert.equal(await arrive({from:'ann@mooted.test',to:['help@support.mooted.test'],subject:`Re: Your Mooted Support request [#${ticket.id}]`,text:'By number'}),'added to request');
 assert.equal(await arrive({from:'mallory@else.test',to:['help@support.mooted.test'],subject:`[#${ticket.id}] hi`,text:'By number too'}),'new request');

 // ---- A closed request carries on in a new one
 db.prepare("UPDATE support_tickets SET status='closed' WHERE public_id=?").run(ticket.id);
 assert.equal(await arrive({from:'ann@mooted.test',to:[replyTo],text:'It is back.'}),'added to request');
 const followup=db.prepare('SELECT * FROM support_tickets ORDER BY id DESC LIMIT 1').get();assert.equal(followup.followup_of,db.prepare('SELECT id FROM support_tickets WHERE public_id=?').get(ticket.id).id);assert.equal(followup.user_id,ann.id);

 // ---- A new request by email
 let count=outbox.length;
 assert.equal(await arrive({from:'Lost <Lost@else.test>',to:['Help Desk <help@support.mooted.test>'],subject:'Fwd: Re: I lost my codes',html:'<p>My phone broke &amp; I am locked out.</p>'}),'new request');
 const fresh=db.prepare("SELECT * FROM support_tickets WHERE guest_email='lost@else.test'").get();assert.equal(fresh.subject,'I lost my codes');assert.equal(fresh.status,'open');assert.equal(fresh.channel,'email');
 const greeting=await nextMail(count+1);assert.equal(greeting.subject,`Re: I lost my codes [#${fresh.public_id}]`);assert.match(greeting.headers['In-Reply-To'],/^<email-/);
 const listed=(await call(staff,'GET','/api/staff/support/tickets?q=lost')).data;assert.equal(listed.tickets[0].byEmail,true);assert.equal(listed.email.address,'help@support.mooted.test');
 // An account's address is pointed out to staff, never joined to the account.
 await arrive({from:'staffer@mooted.test',to:['help@support.mooted.test'],subject:'Hello',text:'Me again'});
 const matched=db.prepare("SELECT * FROM support_tickets WHERE guest_email='staffer@mooted.test'").get();assert.equal(matched.user_id,null);assert.equal((await call(staff,'GET',`/api/staff/support/tickets/${matched.public_id}`)).data.ticket.accountMatch.username,'staffer');

 // ---- Senders we are not sure of confirm first; fakes, robots and floods are dropped
 count=outbox.length;assert.equal(await arrive({from:'maybe@else.test',to:['help@support.mooted.test'],subject:'BUY NOW',text:'Is this real?',authentication:{dmarc:'gray'}}),'asked to confirm');
 const confirm=await nextMail(count+1);assert.ok(!JSON.stringify(confirm).includes('BUY NOW'),'a stranger’s words are never sent on');assert.equal(db.prepare("SELECT status FROM support_tickets WHERE guest_email='maybe@else.test'").get().status,'unconfirmed');
 const token=/request=(\d{8})&token=([\w-]{43})/.exec(confirm.text);assert.equal((await call(null,'POST','/api/support/guest/open',{ticket:token[1],token:token[2]})).status,200);assert.equal(db.prepare("SELECT status FROM support_tickets WHERE guest_email='maybe@else.test'").get().status,'open');
 count=outbox.length;
 assert.equal(await arrive({from:'x@else.test',to:['help@support.mooted.test'],text:'fake',authentication:{dmarc:'fail'}}),'not a genuine sender');
 for(const headers of [{'Auto-Submitted':'auto-replied'},{Precedence:'bulk'},{'Return-Path':'<>'}])assert.equal(await arrive({from:'robot@else.test',to:[replyTo],text:'I am away',headers}),'automatic email');
 assert.equal(await arrive({from:'noreply@else.test',to:['help@support.mooted.test'],text:'News'}),'automatic email');
 for(let turn=0;turn<2;turn++)assert.equal(await arrive({from:'lost@else.test',to:['help@support.mooted.test'],text:'again'}),'new request');
 assert.equal(await arrive({from:'lost@else.test',to:['help@support.mooted.test'],text:'again'}),'too many requests');
 const waited=await nextMail(count+2);assert.ok(waited);
 // Mail for other addresses on the domain is not ours to read.
 const before=db.prepare('SELECT COUNT(*) AS n FROM support_inbound').get().n;assert.equal(await event('email.received',{email_id:'other-000001',to:['sales@support.mooted.test'],from:'a@b.test'}),200);assert.equal(db.prepare('SELECT COUNT(*) AS n FROM support_inbound').get().n,before);

 // ---- Blocking a sender
 assert.equal((await call(ann,'POST',`/api/staff/support/tickets/${fresh.public_id}/sender`,{blocked:true})).status,403);
 assert.equal((await call(staff,'POST',`/api/staff/support/tickets/${fresh.public_id}/sender`,{blocked:true})).data.ticket.status,'closed');
 assert.equal(await arrive({from:'lost@else.test',to:['help@support.mooted.test'],text:'please'}),'blocked sender');
 assert.equal((await call(staff,'POST',`/api/staff/support/tickets/${ticket.id}/sender`,{blocked:true})).status,400,'accounts are not blocked this way');

 // ---- An answer that bounces comes back to staff
 const other=db.prepare("SELECT public_id FROM support_tickets WHERE guest_email='maybe@else.test'").get().public_id;count=outbox.length;
 await call(staff,'POST',`/api/staff/support/tickets/${other}/messages`,{body:'Hello?'});const lostMail=await nextMail(count+1);await until(()=>db.prepare('SELECT 1 FROM support_messages WHERE email_id=?').get(lostMail.id),'the email number');
 await event('email.bounced',{email_id:lostMail.id});view=(await call(staff,'GET',`/api/staff/support/tickets/${other}`)).data.ticket;assert.equal(view.status,'open');assert.equal(view.messages.at(-1).emailState,'bounced');

 // ---- The webhook: unsigned, repeated, and a Resend outage
 const plain=JSON.stringify({type:'email.received',data:{email_id:'abcdefgh1',to:['help@support.mooted.test']}});
 assert.equal((await fetch(origin+'/api/support/email/events',{method:'POST',headers:{'Content-Type':'application/json'},body:plain})).status,401);
 assert.equal(await event('email.received',{email_id:'abcdefgh1',to:['help@support.mooted.test']},{with:'whsec_'+Buffer.from('wrong').toString('base64')}),401);
 broken=true;inbox.set('later-00001',{from:'late@else.test',to:['help@support.mooted.test'],subject:'Late',text:'Still here',headers:{},authentication:{dmarc:'pass'}});
 for(let turn=0;turn<3;turn++)assert.equal(await event('email.received',{email_id:'later-00001',to:['help@support.mooted.test']}),200);
 await until(()=>db.prepare("SELECT attempts FROM support_inbound WHERE email_id='later-00001'").get().attempts===1,'the failed attempt');assert.equal(db.prepare("SELECT COUNT(*) AS n FROM support_tickets WHERE guest_email='late@else.test'").get().n,0);
 assert.equal(db.prepare("SELECT state FROM support_inbound WHERE email_id='later-00001'").get().state,'waiting','it is tried again later');
 console.log('Support by email passed');
}finally{db.close();await new Promise(resolve=>{server.once('exit',resolve);server.kill()});resend.close();resend.closeAllConnections();fs.rmSync(dataDir,{recursive:true,force:true,maxRetries:5,retryDelay:100})}
