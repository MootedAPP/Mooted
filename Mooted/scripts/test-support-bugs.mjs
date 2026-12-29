// Support requests (/support) and the public bug board (/bugs): access, workflow, files, moderation and erasure.
import {spawn} from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import sharp from 'sharp';
import {isPublicApiRequest} from '../src/api-protection.js';
import {isLiveMutation} from './live-invalidation.js';
process.env.MOOTED_PURPLE='900000000004,900000000009'; // The staff accounts this test makes.

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'mooted-cases-'));
const port=await new Promise(resolve=>{const probe=net.createServer().listen(0,'127.0.0.1',()=>{const {port}=probe.address();probe.close(()=>resolve(port))})});
const origin='http://127.0.0.1:'+port;
let server,db;
const start=async()=>{
 server=spawn(process.execPath,['server.js'],{cwd:root,env:{...process.env,PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:dataDir,NODE_ENV:'test',RESEND_API_KEY:'',MOOTED_ADMIN_IDS:'900000000009'},windowsHide:true,stdio:['ignore','pipe','pipe']});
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
const upload=(who,url,name,type,bytes,cookies)=>{const form=new FormData();form.append('file',new Blob([bytes],{type}),name);return call(who,'POST',url,form,cookies)};

try{
 // ---- The session gate only opens for what is meant to be public
 for(const [method,url] of [['GET','/bugs'],['GET','/bugs/12'],['GET','/bugs/12/history'],['POST','/support/guest/tickets'],['GET','/support/tickets/12345678']])assert.equal(isPublicApiRequest({path:url,method}),true,method+' '+url);
 for(const [method,url] of [['POST','/bugs'],['PUT','/bugs/12/vote'],['PATCH','/bugs/12'],['GET','/bugs/updates'],['GET','/support/tickets'],['POST','/support/tickets'],['GET','/staff/support/tickets'],['PATCH','/staff/bugs/12']])assert.equal(isPublicApiRequest({path:url,method}),false,method+' '+url);
 assert.equal(isLiveMutation({path:'/bugs/1/vote',method:'PUT',user:{id:1}},200),false,'votes do not reload everyone’s app');
 assert.equal(isLiveMutation({path:'/reports',method:'POST',user:{id:1}},201),true);

 await start();
 db=new Database(path.join(dataDir,'mooted.db'));db.pragma('foreign_keys = ON');
 const ann=account('ann','900000000001'),bob=account('bob','900000000002'),cat=account('cat','900000000003','["bug-hunter-green"]'),staff=account('staffer','900000000004','["staff"]'),admin=account('admin','900000000009');

 // ==== Support, signed in
 const request={category:'technical',subject:'Calls drop after a minute',body:'Every call on my laptop drops after about one minute.',clientInfo:'Chrome 140, macOS'};
 await fails(401,null,'POST','/api/support/tickets',request);
 await fails(400,ann,'POST','/api/support/tickets',{...request,category:'nope'});
 await fails(400,ann,'POST','/api/support/tickets',{...request,body:'help'});

 // Files: checked by content, pictures lose their metadata, and only the sender can attach them.
 const photo=await sharp({create:{width:40,height:30,channels:3,background:'#8844ff'}}).withExif({IFD0:{Artist:'SECRET-PLACE'}}).jpeg().toBuffer();
 assert.ok(photo.includes('SECRET-PLACE'),'the test picture carries metadata');
 const picture=(await upload(ann,'/api/support/uploads','my photo.jpg','image/jpeg',photo)).data.file;
 assert.equal(picture.mime,'image/webp');assert.equal(picture.name,'my photo.webp');
 assert.equal((await upload(ann,'/api/support/uploads','x.png','image/png',Buffer.from('<script>alert(1)</script>'))).status,400,'a fake picture is refused');
 assert.equal((await upload(ann,'/api/support/uploads','x.mp4','video/mp4',Buffer.from('not a video at all'))).status,400,'a fake video is refused');
 assert.equal((await upload(ann,'/api/support/uploads','x.html','text/html',Buffer.from('<b>hi</b>'))).status,400,'HTML is refused');
 assert.equal((await upload(null,'/api/support/uploads','x.png','image/png',photo)).status,401);
 await fails(400,bob,'POST','/api/support/tickets',{...request,files:[picture.id]});
 await fails(404,ann,'GET',picture.url);
 const {ticket}=await ok(ann,'POST','/api/support/tickets',{...request,files:[picture.id]});
 assert.match(ticket.id,/^\d{8}$/);assert.equal(ticket.status,'open');
 const file=await call(ann,'GET',picture.url);
 assert.equal(file.status,200);assert.ok(!file.data.includes('SECRET-PLACE'),'metadata is removed');
 assert.match(file.headers.get('content-security-policy'),/sandbox/);assert.equal(file.headers.get('x-content-type-options'),'nosniff');
 await fails(404,bob,'GET',picture.url);await fails(404,null,'GET',picture.url);await ok(staff,'GET',picture.url);
 await fails(400,ann,'POST',`/api/support/tickets/${ticket.id}/messages`,{body:'again',files:[picture.id]});

 // Only the owner and staff can open a request.
 await fails(404,bob,'GET','/api/support/tickets/'+ticket.id);await fails(404,null,'GET','/api/support/tickets/'+ticket.id);
 await fails(404,bob,'POST',`/api/support/tickets/${ticket.id}/messages`,{body:'let me in'});
 await fails(403,bob,'GET','/api/staff/support/tickets');await fails(403,ann,'GET','/api/staff/support/tickets/'+ticket.id);
 assert.equal((await ok(bob,'GET','/api/support/tickets')).total,0);

 // Staff answer. Notes and staff names stay internal.
 let queue=await ok(staff,'GET','/api/staff/support/tickets?q=calls');
 assert.equal(queue.tickets[0].id,ticket.id);assert.equal(queue.tickets[0].requester.username,'ann');assert.equal(queue.unassigned,1);
 const staffPath='/api/staff/support/tickets/'+ticket.id;
 const secret=(await upload(staff,'/api/support/uploads','note.txt','text/plain',Buffer.from('internal log'))).data.file;
 await ok(staff,'POST',staffPath+'/messages',{body:'INTERNAL: check the TURN relay',internal:true,files:[secret.id]});
 let view=(await ok(ann,'GET','/api/support/tickets/'+ticket.id)).ticket;
 assert.equal(view.status,'open','a note does not change the status');assert.ok(!JSON.stringify(view).includes('INTERNAL'));
 await fails(404,ann,'GET',secret.url);await ok(admin,'GET',secret.url);
 let handled=(await ok(staff,'POST',staffPath+'/messages',{body:'Which network are you on?'})).ticket;
 assert.equal(handled.status,'pending');assert.equal(handled.assignee.id,staff.id,'answering takes the request');
 assert.equal((await ok(ann,'GET','/api/support/summary')).unread,1);
 const raw=JSON.stringify(view=(await ok(ann,'GET','/api/support/tickets/'+ticket.id)).ticket);
 assert.equal(view.unread,true);assert.ok(!/staffer/i.test(raw),'the person asking never sees who answered');
 assert.equal((await ok(ann,'GET','/api/support/summary')).unread,0,'reading clears the marker');
 view=(await ok(ann,'POST',`/api/support/tickets/${ticket.id}/messages`,{body:'Home wifi.'})).ticket;
 assert.equal(view.status,'open','a reply returns it to the queue');
 await fails(409,ann,'POST',`/api/support/tickets/${ticket.id}/rating`,{good:true});
 await ok(staff,'PATCH',staffPath,{priority:'high',category:'other',assigneeId:admin.id});
 await fails(400,staff,'PATCH',staffPath,{assigneeId:bob.id});await fails(400,staff,'PATCH',staffPath,{status:'unconfirmed'});
 await ok(staff,'POST',staffPath+'/messages',{body:'Fixed on our side.',status:'solved'});
 view=(await ok(ann,'POST',`/api/support/tickets/${ticket.id}/rating`,{good:true,comment:'Quick!'})).ticket;assert.equal(view.rating,1);assert.ok(view.closesAt);
 queue=await ok(staff,'GET','/api/staff/support/tickets?status=solved');assert.equal(queue.satisfaction,100);
 handled=(await ok(staff,'GET',staffPath)).ticket;
 assert.deepEqual(handled.events.map(event=>event.action),['created','assignee','status','status','priority','category','assignee','status']);
 assert.equal((await ok(ann,'POST',`/api/support/tickets/${ticket.id}/messages`,{body:'It is back!'})).ticket.status,'open','a reply reopens a solved request');
 await ok(ann,'POST',`/api/support/tickets/${ticket.id}/solve`);await ok(staff,'PATCH',staffPath,{status:'closed'});
 await fails(409,ann,'POST',`/api/support/tickets/${ticket.id}/messages`,{body:'hello?'});await fails(409,staff,'POST',staffPath+'/messages',{body:'hello?'});
 const followup=(await ok(ann,'POST','/api/support/tickets',{...request,followupOf:ticket.id})).ticket;
 assert.equal((await ok(staff,'GET','/api/staff/support/tickets/'+followup.id)).ticket.followupOf.id,ticket.id);
 await fails(400,bob,'POST','/api/support/tickets',{...request,followupOf:ticket.id});
 for(let count=0;count<4;count++)await ok(ann,'POST','/api/support/tickets',request);
 await fails(409,ann,'POST','/api/support/tickets',request);

 // Saved replies
 const {macros}=await ok(staff,'POST','/api/staff/support/macros',{title:'Ask for logs',body:'Could you send a screenshot?'});assert.equal(macros.length,1);
 assert.equal((await ok(staff,'PATCH','/api/staff/support/macros/'+macros[0].id,{title:'Ask for a screenshot',body:'Please.'})).macros[0].title,'Ask for a screenshot');
 await fails(403,ann,'GET','/api/staff/support/macros');assert.equal((await ok(staff,'DELETE','/api/staff/support/macros/'+macros[0].id)).macros.length,0);

 // A banned account can appeal, and can do nothing on the bug board.
 db.prepare("INSERT INTO user_moderation(user_id,status,reason) VALUES(?,'banned','test')").run(bob.id);
 const appeal=(await ok(bob,'POST','/api/support/tickets',{category:'appeal',subject:'Please review my ban',body:'I think this was a mistake, please look again.'})).ticket;
 assert.equal((await ok(staff,'GET','/api/staff/support/tickets/'+appeal.id)).ticket.account.standing,'banned');
 const report={title:'Emoji picker closes when scrolling',steps:'1. Open the emoji picker\n2. Scroll',expected:'It stays open',actual:'It closes at once',platforms:['web'],tags:['emoji'],buildInfo:'Chrome 140'};
 await fails(403,bob,'POST','/api/bugs',report);
 db.prepare('DELETE FROM user_moderation WHERE user_id=?').run(bob.id);

 // ==== Support by email
 const guest={email:'Lost@Example.com',category:'account',subject:'I lost my two-factor codes',body:'My phone broke and I have no backup codes left.'};
 await fails(400,null,'POST','/api/support/guest/tickets',{...guest,email:'not-an-address'});
 const sent=await ok(null,'POST','/api/support/guest/tickets',guest);
 assert.equal((await ok(staff,'GET','/api/staff/support/tickets?status=all&q=two-factor')).total,0,'staff only see confirmed addresses');
 const link=new URLSearchParams(new URL(sent.developmentLink).hash.slice(1)),guestId=link.get('request');
 await fails(404,null,'GET','/api/support/tickets/'+guestId);
 await fails(404,null,'POST','/api/support/guest/open',{ticket:guestId,token:'A'.repeat(43)});
 const opened=await call(null,'POST','/api/support/guest/open',{ticket:guestId,token:link.get('token')});
 assert.equal(opened.status,200);const setCookie=opened.headers.get('set-cookie');assert.match(setCookie,/HttpOnly/i);assert.match(setCookie,/SameSite=Strict/i);
 const guestCookies=setCookie.split(';')[0];
 assert.equal((await ok(null,'GET','/api/support/tickets/'+guestId,null,guestCookies)).ticket.guest,true);
 await fails(404,null,'GET','/api/support/tickets/'+ticket.id,null,guestCookies);await fails(401,null,'GET','/api/support/tickets',null,guestCookies);
 await fails(404,ann,'GET','/api/support/tickets/'+guestId);
 const guestFile=(await upload(null,'/api/support/uploads?ticket='+guestId,'log.txt','text/plain',Buffer.from('error 12'),guestCookies)).data.file;
 await ok(null,'POST',`/api/support/tickets/${guestId}/messages`,{body:'Here is the log.',files:[guestFile.id]},guestCookies);
 const log=await call(null,'GET',guestFile.url,null,guestCookies);assert.equal(log.status,200);assert.match(log.headers.get('content-disposition'),/^attachment/);await fails(404,null,'GET',guestFile.url);
 assert.equal((await ok(staff,'GET','/api/staff/support/tickets?q=lost@example')).tickets[0].guestEmail,'lost@example.com');
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM support_guest_tokens WHERE token_hash=?').get(link.get('token')).n,0,'tokens are stored hashed');
 assert.equal((await call(null,'POST','/api/support/guest/link',{email:'nobody@example.com'})).status,(await call(null,'POST','/api/support/guest/link',{email:'lost@example.com'})).status,'link requests do not reveal addresses');

 // ==== Bug board
 await fails(401,null,'POST','/api/bugs',report);await fails(400,ann,'POST','/api/bugs',{...report,platforms:[]});await fails(400,ann,'POST','/api/bugs',{...report,tags:['made-up']});
 const shot=(await upload(ann,'/api/bugs/uploads','shot.png','image/png',await sharp({create:{width:20,height:20,channels:4,background:'#fff'}}).png().toBuffer())).data.file;
 const first=(await ok(ann,'POST','/api/bugs',{...report,files:[shot.id]})).bug;
 assert.equal(first.status,'triage');assert.equal(first.votes,1,'reporting counts as a vote');assert.equal(first.following,true);
 await ok(null,'GET',shot.url);
 const second=(await ok(bob,'POST','/api/bugs',{...report,title:'Picker for emoji disappears on scroll',tags:['emoji','mobile'],platforms:['ios']})).bug;
 const anonymous=(await ok(null,'GET','/api/bugs/'+first.id)).bug;
 assert.equal(anonymous.canModerate,false);assert.ok(!JSON.stringify(anonymous).includes('@mooted.test'),'no email address in public data');
 assert.equal((await ok(cat,'PUT',`/api/bugs/${first.id}/vote`,{on:true})).votes,2);assert.equal((await ok(cat,'PUT',`/api/bugs/${first.id}/vote`,{on:true})).votes,2,'one vote each');
 const ids=async query=>(await ok(null,'GET','/api/bugs?'+query)).bugs.map(bug=>bug.id);
 assert.deepEqual(await ids('sort=top'),[first.id,second.id]);assert.deepEqual(await ids('sort=new'),[second.id,first.id]);
 assert.deepEqual(await ids('hide=mobile'),[first.id]);assert.deepEqual(await ids('tags=mobile'),[second.id]);assert.deepEqual(await ids('platforms=ios'),[second.id]);
 assert.deepEqual(await ids('q=closes+scrolling'),[first.id]);assert.deepEqual(await ids('q=%25'),[],'wildcards are text');assert.deepEqual(await ids('q=%23'+second.id),[second.id]);
 assert.deepEqual(await ids("status=x'%20OR%201=1--"),[]);
 assert.ok((await ok(null,'GET','/api/bugs/similar?q=emoji+picker+closing')).bugs.length>=1);
 await fails(401,null,'GET','/api/bugs?mine=reported');assert.equal((await ok(bob,'GET','/api/bugs?mine=reported')).total,1);

 // Comments, replies, edits
 const official=await ok(staff,'POST',`/api/bugs/${first.id}/comments`,{body:'Which version?',official:true});
 const spoof=await ok(cat,'POST',`/api/bugs/${first.id}/comments`,{body:'Me too',official:true});
 const reply=await ok(ann,'POST',`/api/bugs/${first.id}/comments`,{body:'Version 140',parentId:official.id});
 let page=await ok(null,'GET','/api/bugs/'+first.id);
 assert.equal(page.comments.items[0].id,official.id);assert.equal(page.comments.items[0].official,true);assert.equal(page.comments.items[0].author.badge,'staff');assert.equal(page.comments.items[0].replies[0].id,reply.id);
 assert.equal(page.comments.items[1].official,false,'only staff can post officially');assert.equal(page.comments.items[1].author.badge,'hunter');assert.equal(page.bug.comments,3);
 await fails(403,ann,'PATCH','/api/bugs/comments/'+spoof.id,{body:'edited'});await fails(403,ann,'DELETE','/api/bugs/comments/'+spoof.id);
 await ok(cat,'PATCH','/api/bugs/comments/'+spoof.id,{body:'Same on Firefox'});assert.equal((await ok(ann,'PUT',`/api/bugs/comments/${spoof.id}/vote`,{on:true})).votes,1);
 await fails(403,cat,'PATCH','/api/bugs/'+first.id,report);
 await ok(ann,'PATCH','/api/bugs/'+first.id,{...report,actual:'It closes and loses my place'});
 let history=await ok(null,'GET',`/api/bugs/${first.id}/history`);assert.equal(history.revisions[0].actual,'It closes at once');assert.equal(history.events[0].action,'edited');

 // Triage
 await fails(403,ann,'PATCH','/api/staff/bugs/'+first.id,{status:'fixed'});
 await ok(staff,'PATCH','/api/staff/bugs/'+first.id,{status:'info',priority:'p1',reason:'Need a version'});
 await ok(ann,'POST',`/api/bugs/${first.id}/comments`,{body:'It is 140.0.1'});
 assert.equal((await ok(null,'GET','/api/bugs/'+first.id)).bug.status,'triage','the reporter’s answer returns it to triage');
 assert.ok((await ok(cat,'GET','/api/bugs/updates')).unread>0,'commenters follow the report');await ok(cat,'POST','/api/bugs/updates/read');assert.equal((await ok(cat,'GET','/api/bugs/updates')).unread,0);
 await fails(409,ann,'POST',`/api/bugs/${first.id}/confirm`,{fixed:true});
 await ok(staff,'PATCH','/api/staff/bugs/'+first.id,{status:'awaiting'});await fails(409,cat,'POST',`/api/bugs/${first.id}/confirm`,{fixed:true});
 assert.equal((await ok(ann,'POST',`/api/bugs/${first.id}/confirm`,{fixed:false})).bug.status,'confirmed');

 // Duplicates carry their votes over and always point at the original.
 await fails(400,staff,'PATCH','/api/staff/bugs/'+second.id,{status:'duplicate',duplicateOf:second.id});await fails(400,staff,'PATCH','/api/staff/bugs/'+second.id,{status:'duplicate',duplicateOf:999});
 assert.equal((await ok(staff,'PATCH','/api/staff/bugs/'+second.id,{status:'duplicate',duplicateOf:first.id})).bug.canonical.id,first.id);
 const third=(await ok(cat,'POST','/api/bugs',{...report,title:'Emoji window vanishes when I scroll'})).bug;
 assert.equal((await ok(staff,'PATCH','/api/staff/bugs/'+third.id,{status:'duplicate',duplicateOf:'#'+second.id})).bug.duplicateOf,first.id);
 page=await ok(null,'GET','/api/bugs/'+first.id);assert.equal(page.bug.votes,3,'ann, cat and bob, each once');assert.equal(page.bug.duplicates.length,2);
 assert.deepEqual(await ids('status=closed'),[third.id,second.id]);

 // A support request linked to a bug hears about its status.
 await ok(staff,'PATCH','/api/staff/support/tickets/'+followup.id,{bugId:'#'+first.id});await fails(400,staff,'PATCH','/api/staff/support/tickets/'+followup.id,{bugId:12345});
 await ok(staff,'PATCH','/api/staff/bugs/'+first.id,{status:'fixed',locked:true,reason:'Fixed in today’s release'});
 assert.match((await ok(staff,'GET','/api/staff/support/tickets/'+followup.id)).ticket.events.at(-1).detail,/Fixed/);assert.equal((await ok(ann,'GET','/api/support/tickets/'+followup.id)).ticket.bug.status,'fixed');
 await fails(409,cat,'POST',`/api/bugs/${first.id}/comments`,{body:'locked?'});await fails(409,ann,'PATCH','/api/bugs/'+first.id,report);await ok(staff,'POST',`/api/bugs/${first.id}/comments`,{body:'Closing note'});

 // Flags and removal
 await ok(ann,'POST',`/api/bugs/${first.id}/flag`,{reason:'Rude comment',commentId:spoof.id});await ok(ann,'POST',`/api/bugs/${first.id}/flag`,{reason:'Rude comment',commentId:spoof.id});
 let desk=await ok(staff,'GET','/api/staff/bugs?status=fixed');assert.equal(desk.flags.length,1);assert.equal(desk.flags[0].comment,'Same on Firefox');
 await ok(staff,'DELETE','/api/bugs/comments/'+spoof.id,{reason:'Rude'});desk=await ok(staff,'GET','/api/staff/bugs');assert.equal(desk.flags.length,0);
 assert.ok(!JSON.stringify(await ok(null,'GET','/api/bugs/'+first.id)).includes('Same on Firefox'));
 await fails(400,staff,'PATCH','/api/staff/bugs/'+first.id,{removed:true});await ok(staff,'PATCH','/api/staff/bugs/'+first.id,{removed:true,reason:'Contains private information'});
 await fails(404,null,'GET','/api/bugs/'+first.id);await fails(404,cat,'GET',`/api/bugs/${first.id}/history`);await fails(404,null,'GET',shot.url);
 assert.equal((await ok(ann,'GET','/api/bugs/'+first.id)).bug.removed.reason,'Contains private information');assert.ok(!JSON.stringify(await ok(null,'GET','/api/bugs/log')).includes('private information'));
 await ok(staff,'PATCH','/api/staff/bugs/'+first.id,{removed:false});

 // ==== Deleting an account removes its requests and files, keeps its reports anonymously and corrects the counts.
 const stored=()=>fs.readdirSync(path.join(dataDir,'case-files')).length;assert.ok(stored()>=4);
 assert.ok(!fs.readdirSync(path.join(dataDir,'case-files')).some(name=>name.endsWith('.part')),'no unfinished uploads are left');
 await stop();
 const {eraseAccountData}=await import('../src/account-data.js');
 const folders={uploads:path.join(dataDir,'uploads'),'note-uploads':path.join(dataDir,'note-uploads'),'community-uploads':path.join(dataDir,'community-uploads')};
 const erase=(who,options)=>eraseAccountData(db,db.prepare('SELECT * FROM users WHERE id=?').get(who.id),folders,()=>String(crypto.randomInt(1e13,9e13)),undefined,options);
 const pictureFile=db.prepare('SELECT file FROM case_files WHERE id=?').get(picture.id).file;
 erase(ann);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM support_tickets WHERE user_id IS NOT NULL AND user_id=?').get(ann.id).n,0);assert.equal(db.prepare('SELECT COUNT(*) AS n FROM case_files WHERE id=?').get(picture.id).n,0);
 assert.equal(db.prepare('SELECT author_id FROM bug_reports WHERE id=?').get(first.id).author_id,null);assert.equal(db.prepare('SELECT vote_count FROM bug_reports WHERE id=?').get(first.id).vote_count,2);
 erase(cat,{purgeContent:true});assert.equal(db.prepare('SELECT COUNT(*) AS n FROM bug_reports WHERE id=?').get(third.id).n,0,'staff deletion with content removes reports');
 // Upkeep runs at start: quiet requests are solved, then closed; unconfirmed ones and orphaned files go.
 const old=new Date(Date.now()-40*864e5).toISOString();
 db.prepare("UPDATE support_tickets SET status='pending',updated_at=? WHERE public_id=?").run(old,appeal.id);db.prepare("UPDATE support_tickets SET status='solved',status_at=? WHERE public_id=?").run(old,guestId);
 db.prepare("INSERT INTO support_tickets(public_id,guest_email,category,subject,status,created_at,updated_at,status_at) VALUES('11111111','a@b.co','other','never confirmed','unconfirmed',?,?,?)").run(old,old,old);
 await start();
 assert.ok(!fs.existsSync(path.join(dataDir,'case-files',pictureFile)),'the erased account’s files are deleted');
 const status=id=>db.prepare('SELECT status FROM support_tickets WHERE public_id=?').get(id)?.status;
 assert.equal(status(appeal.id),'solved');assert.equal(status(guestId),'closed');assert.equal(status('11111111'),undefined);
 assert.equal((await ok(null,'GET','/api/bugs/'+first.id)).bug.author.displayName,'Deleted user');
 assert.equal(db.pragma('foreign_key_check').length,0);
 console.log('Support requests and bug board checks passed.');
}finally{
 await stop();db?.close();
 fs.rmSync(dataDir,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
