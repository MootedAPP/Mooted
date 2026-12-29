// Reports from start to finish: reasons and priority, the kept copy, one case per subject, outcomes and the reporter's list.
import {spawn} from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import {REPORT_GROUPS,REPORT_REASONS,reportChoices,reportPriority} from '../src/report-reasons.js';
import {subjectKey} from '../src/reports-api.js';
process.env.MOOTED_PURPLE='900000000004,900000000009'; // The staff accounts this test makes.

assert.equal(reportPriority('harassment'),'high');assert.equal(reportPriority('harassment','threats'),'urgent');assert.equal(reportPriority('spam','adverts'),'normal');assert.equal(reportPriority('nonsense','x'),'normal');
assert.equal(new Set(REPORT_REASONS.map(reason=>reason.id)).size,REPORT_REASONS.length);
// Every reason can be reached from exactly one category, and what does not fit a kind of target is left out.
assert.deepEqual(REPORT_GROUPS.flatMap(group=>group.items).sort(),REPORT_REASONS.flatMap(reason=>reason.details?reason.details.map(detail=>reason.id+'/'+detail.id):reason.id).sort());
assert.ok(reportChoices('more','profile').some(item=>item.category==='underage'));assert.ok(!reportChoices('more','server').some(item=>item.category==='underage'));
assert.equal(subjectKey({details:'Forum reply #7: hi'}),'forum-reply:7');assert.equal(subjectKey({details:'Theme #3 in Explore: x'}),'theme:3');

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'mooted-reports-'));
const port=await new Promise(resolve=>{const probe=net.createServer().listen(0,'127.0.0.1',()=>{const {port}=probe.address();probe.close(()=>resolve(port))})}),origin='http://127.0.0.1:'+port;
const server=spawn(process.execPath,['server.js'],{cwd:root,env:{...process.env,PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:dataDir,NODE_ENV:'test',RESEND_API_KEY:''},windowsHide:true,stdio:['ignore','pipe','pipe']});
let log='';server.stderr.on('data',data=>log+=data);
await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('server start timed out '+log)),30000);server.stdout.on('data',data=>{if(String(data).includes('listening')){clearTimeout(timer);resolve()}})});
const db=new Database(path.join(dataDir,'mooted.db'));
const account=(name,publicId,badges='[]')=>{const id=Number(db.prepare('INSERT INTO users(email,username,display_name,password_hash,birthday,public_id,badges_json) VALUES(?,?,?,?,?,?,?)').run(name+'@mooted.test',name,name,'x','2000-01-01',publicId,badges).lastInsertRowid),token=crypto.randomBytes(24).toString('hex');db.prepare('INSERT INTO sessions(user_id,token_hash,expires_at) VALUES(?,?,?)').run(id,crypto.createHash('sha256').update(token).digest('hex'),new Date(Date.now()+864e5).toISOString());return {id,req:async(method,url,body)=>{const response=await fetch(origin+url,{method,headers:{cookie:'mooted_session='+token,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});return {status:response.status,json:response.headers.get('content-type')?.includes('json')?await response.json():null}}}};
try{
 const ann=account('ann','900000000001'),bob=account('bob','900000000002'),bad=account('bad','900000000003'),staff=account('staffer','900000000004','["staff"]');
 const community=Number(db.prepare('INSERT INTO communities(public_id,name,owner_id,invite_code) VALUES(?,?,?,?)').run('800000000001','Club',ann.id,'clubtest').lastInsertRowid),join=db.prepare('INSERT INTO community_members(community_id,user_id) VALUES(?,?)');for(const one of [ann,bob,bad])join.run(community,one.id);
 db.prepare("INSERT INTO community_roles(community_id,name,color,permissions_json,position) VALUES(?,'@everyone','','{\"viewChannel\":true,\"sendMessages\":true,\"readHistory\":true}',0)").run(community);
 const channel=Number(db.prepare("INSERT INTO community_channels(community_id,name,kind) VALUES(?,'general','text')").run(community).lastInsertRowid),say=db.prepare('INSERT INTO community_messages(channel_id,user_id,content) VALUES(?,?,?)');
 for(let turn=1;turn<=8;turn++)say.run(channel,ann.id,'before '+turn);const awful=Number(say.run(channel,bad.id,'I will find you').lastInsertRowid);for(let turn=1;turn<=5;turn++)say.run(channel,bob.id,'after '+turn);
 const queue=async()=>(await staff.req('GET','/api/staff/reports')).json.reports;

 // Two people report one message; it is one subject, and the copy outlives an edit and a deletion.
 const first=await ann.req('POST','/api/reports',{messageId:awful,category:'harassment',detail:'threats',details:'He scared me',reason:'ignored'});assert.equal(first.status,201);
 assert.equal((await ann.req('POST','/api/reports',{messageId:awful,category:'spam'})).json.id,first.json.id,'one open report per person and subject');
 const answer=await bob.req('POST','/api/reports',{messageId:awful,category:'hate'});assert.equal(answer.status,201,JSON.stringify(answer.json));
 const second=(await bob.req('POST','/api/reports',{messageId:awful,category:'hate'})).json.id;
 let list=await queue(),one=list.find(report=>report.id===first.json.id);
 assert.equal(one.subjectKey,list.find(report=>report.id===second).subjectKey);assert.equal(one.reason,'Bullying or harassment');assert.equal(one.detail,'Threats');assert.equal(one.priority,'urgent');assert.equal(one.messageState,'same');
 assert.deepEqual(one.context.map(line=>line.text),['before 4','before 5','before 6','before 7','before 8','I will find you','after 1','after 2','after 3']);assert.equal(one.context.filter(line=>line.reported).length,1);
 db.prepare("UPDATE community_messages SET content='only joking' WHERE id=?").run(awful);one=(await queue()).find(report=>report.id===first.json.id);assert.equal(one.messageState,'edited');assert.equal(one.nowSays,'only joking');assert.equal(one.messageContent,'I will find you');
 assert.equal((await ann.req('POST',`/api/staff/reports/${first.json.id}/remove-message`)).status,403);
 assert.equal((await staff.req('POST',`/api/staff/reports/${first.json.id}/remove-message`)).status,204);assert.equal(db.prepare('SELECT 1 FROM community_messages WHERE id=?').get(awful),undefined);
 assert.equal((await staff.req('POST',`/api/staff/reports/${first.json.id}/remove-message`)).status,409);one=(await queue()).find(report=>report.id===first.json.id);assert.equal(one.messageState,'deleted');assert.equal(one.context[5].text,'I will find you');

 // Direct messages: the messages around it are only copied when the reporter agrees.
 const dm=Number(db.prepare("INSERT INTO direct_conversations(name,owner_id,is_group) VALUES('',?,0)").run(ann.id).lastInsertRowid);for(const one of [ann,bad])db.prepare('INSERT INTO direct_conversation_members(conversation_id,user_id) VALUES(?,?)').run(dm,one.id);
 const write=db.prepare('INSERT INTO direct_messages(conversation_id,user_id,content) VALUES(?,?,?)');write.run(dm,ann.id,'my private words');const rude=Number(write.run(dm,bad.id,'rude').lastInsertRowid),worse=Number(write.run(dm,bad.id,'worse').lastInsertRowid);
 const quiet=(await ann.req('POST','/api/reports',{directMessageId:rude,category:'spam'})).json.id,open=(await ann.req('POST','/api/reports',{directMessageId:worse,category:'spam',includeContext:true})).json.id;list=await queue();
 assert.ok(!JSON.stringify(list.find(report=>report.id===quiet)).includes('my private words'));assert.equal(list.find(report=>report.id===open).context.length,3);
 assert.equal((await bob.req('POST','/api/reports',{directMessageId:rude,category:'spam'})).status,404,'only people in the conversation');

 // The outcome reaches each reporter once, from the Mooted account, and says nothing about the other person.
 const notices=who=>db.prepare('SELECT m.content FROM direct_messages m JOIN users u ON u.id=m.user_id AND u.bot_verified=2 JOIN direct_conversation_members c ON c.conversation_id=m.conversation_id AND c.user_id=?').all(who.id).map(row=>row.content);
 assert.deepEqual((await staff.req('POST','/api/staff/reports/status',{ids:[first.json.id,second,quiet],status:'resolved'})).json,{changed:3,told:2});
 assert.equal(notices(ann).length,1,'two reports, one message');assert.match(notices(ann)[0],/2 of your reports.*took action/);assert.ok(!/bad|find you|staffer/.test(notices(ann).join()+notices(bob).join()));
 await staff.req('POST','/api/staff/reports/status',{ids:[second],status:'open'});await staff.req('POST','/api/staff/reports/status',{ids:[second],status:'dismissed'});assert.equal(notices(bob).length,1,'not told twice');
 assert.equal((await staff.req('POST','/api/staff/reports/status',{ids:[open],status:'dismissed',tell:false})).json.told,0);assert.equal(notices(ann).length,1);
 const mine=(await ann.req('GET','/api/reports')).json.reports;assert.equal(mine.length,3);assert.equal(mine.at(-1).status,'resolved');assert.ok(mine.at(-1).closedAt);assert.equal(mine.at(-1).person,'bad');assert.ok(!JSON.stringify(mine).includes('staffer'));assert.equal((await bad.req('GET','/api/reports')).json.reports.length,0);
 one=(await queue()).find(report=>report.id===first.json.id);assert.deepEqual(one.reporterRecord,{total:3,upheld:2,dismissed:1});

 // A report sent through support: it joins the queue, and its answer goes to the request instead of a direct message.
 const sent=(await ann.req('POST','/api/support/tickets',{category:'safety',report:{category:'harassment',detail:'threats',target:'@BAD'},body:'He keeps sending threats to my friends.'})).json.ticket;
 assert.match(sent.subject,/^Report: Threats, @BAD$/);one=(await queue())[0];assert.equal(one.supportId,sent.id);assert.equal(one.targetName,'bad');assert.equal(one.priority,'urgent');assert.equal(one.reportType,'profile');assert.match(one.details,/threats to my friends/);
 assert.equal((await staff.req('GET','/api/staff/support/tickets/'+sent.id)).json.ticket.report.id,one.id);const before=notices(ann).length;
 assert.equal((await staff.req('POST','/api/staff/reports/status',{ids:[one.id],status:'resolved'})).json.told,1);assert.equal(notices(ann).length,before);
 const answered=(await ann.req('GET','/api/support/tickets/'+sent.id)).json.ticket;assert.equal(answered.status,'solved');assert.match(answered.messages.at(-1).body,/took action/);assert.ok(!JSON.stringify(answered).includes('staffer'));
 for(const report of [{category:'nope',target:'@bad'},{category:'spam',detail:'nope',target:'@bad'},{category:'spam',target:''}])assert.equal((await ann.req('POST','/api/support/tickets',{category:'safety',report,body:'A long enough description.'})).status,400);
 // Without an account it reaches staff only after the address is confirmed.
 const guest=(await ann.req('POST','/api/support/guest/tickets',{email:'someone@example.com',category:'safety',report:{category:'spam',detail:'money',target:'A fake shop'},body:'They asked me for money and vanished.'})).json,part=new URLSearchParams(new URL(guest.developmentLink).hash.slice(1)),count=(await queue()).length;
 await ann.req('POST','/api/support/guest/open',{ticket:part.get('request'),token:part.get('token')});list=await queue();assert.equal(list.length,count+1);assert.equal(list[0].reporterName,'someone@example.com');assert.equal(list[0].reporterId,null);assert.equal(list[0].reportType,'other');

 // People you blocked, with names.
 await ann.req('POST',`/api/users/${bad.id}/block`);assert.deepEqual((await ann.req('GET','/api/users/blocked')).json.users.map(user=>user.username),['bad']);
 console.log('Reports passed');
}finally{db.close();await new Promise(resolve=>{server.once('exit',resolve);server.kill()});fs.rmSync(dataDir,{recursive:true,force:true,maxRetries:5,retryDelay:100})}
