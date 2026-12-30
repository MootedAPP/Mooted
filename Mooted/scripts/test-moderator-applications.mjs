// The moderator application (/moderators): the draft, the quiz, sending, staff review, waits, and account export and deletion.
import {spawn} from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import {CASES,QUIZ} from '../src/moderator-questions.js';
import {RULES,WRITTEN} from '../src/moderator-shared.js';
import {isLiveMutation} from './live-invalidation.js';
process.env.MOOTED_PURPLE='900000000004,900000000009'; // The staff accounts this test makes.

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'mooted-mods-'));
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
const mine='/api/moderator-application',theirs='/api/staff/moderator-applications',words='I would stay calm, look at what was said, and explain my decision to both people. '.repeat(3);
// The right option for every question the applicant was given, found by its text.
const answers=(questions,right)=>Object.fromEntries(questions.map((item,index)=>{const good=item.options.indexOf(QUIZ.find(entry=>entry.id===item.id).options[0]);return [item.id,index<right?good:(good+1)%4]}));
const fill=async who=>{
 const {application}=await ok(who,'GET',mine);
 await ok(who,'PATCH',mine,{about:{age:true,hours:'4-7',timezone:'Europe/London',languages:'English',experience:'none'},cases:Object.fromEntries(application.cases.map(item=>{const found=CASES.find(entry=>entry.id===item.id);return [item.id,{marked:found.bad,action:found.best[0],reason:words}]})),written:Object.fromEntries(WRITTEN.map(([id])=>[id,words]))});
};

try{
 assert.equal(isLiveMutation({path:'/moderator-application',method:'PATCH',user:{id:1}},200),false,'saving a draft does not reload everyone’s app');
 for(const item of CASES){const keys=item.messages.map(([key])=>key);assert.ok(item.bad.every(key=>keys.includes(key))&&item.best.length)}
 assert.ok(QUIZ.length>=RULES.quizQuestions&&QUIZ.every(item=>new Set(item.options).size===4));
 await start();
 db=new Database(path.join(dataDir,'mooted.db'));db.pragma('foreign_keys = ON');
 const ann=account('ann','900000000001'),bob=account('bob','900000000002'),staff=account('staffer','900000000004','["staff"]'),fresh=account('fresh','900000000005');
 db.prepare("UPDATE users SET created_at=datetime('now','-60 days') WHERE id<>?").run(fresh.id);
 const has=who=>JSON.parse(db.prepare('SELECT badges_json FROM users WHERE id=?').pluck().get(who.id)).includes('moderator');

 // Who can start
 await fails(401,null,'GET',mine);assert.equal((await ok(fresh,'GET',mine)).mayApply,true,'A brand new account can apply.');await ok(fresh,'POST',mine);await fails(403,ann,'GET',theirs);await fails(403,ann,'POST',theirs+'/1/decision',{status:'accepted'});
 assert.equal((await ok(ann,'GET',mine)).application,null);
 let state=await ok(ann,'POST',mine);const {application}=state,first=application.id;
 assert.equal(application.quiz.questions.length,RULES.quizQuestions);assert.equal(application.cases.length,RULES.cases);
 assert.equal((await ok(ann,'POST',mine)).application.id,first,'starting twice keeps one draft');
 for(const secret of ['guide','"bad"','"best"','order','dealt'])assert.ok(!JSON.stringify(state).includes(secret),'the answers are not sent: '+secret);
 assert.deepEqual((await ok(ann,'GET',mine)).application.quiz.questions,application.quiz.questions,'the quiz stays the same after a refresh');

 // Bad input is dropped, and nothing unfinished can be sent
 await ok(ann,'PATCH',mine,{about:{age:'yes',hours:'lots',timezone:'x'.repeat(500),experience:7},cases:{nope:{},[application.cases[0].id]:{marked:['zzz'],action:'explode',reason:5}},quiz:{[application.quiz.questions[0].id]:9}});
 const saved=(await ok(ann,'GET',mine)).application.data;
 assert.deepEqual(saved.about,{age:false,hours:'',timezone:'x'.repeat(60),languages:'',experience:'',background:''});
 assert.deepEqual(saved.cases,{[application.cases[0].id]:{marked:[],action:'',reason:''}});assert.deepEqual(saved.quiz,{});
 await fails(400,ann,'POST',mine+'/send',{agree:true});
 await fill(ann);assert.equal((await fails(400,ann,'POST',mine+'/send',{agree:true})).step,'quiz');
 await fails(404,staff,'GET',theirs+'/'+first);assert.equal((await ok(staff,'GET',theirs)).applications.length,0,'drafts stay private');

 // The quiz: a fail has a wait and new questions, and withdrawing cannot skip it
 await fails(400,ann,'POST',mine+'/quiz',{answers:{}});
 state=await ok(ann,'POST',mine+'/quiz',{answers:answers(application.quiz.questions,RULES.quizPass-1)});
 assert.equal(state.application.quiz.passed,false);assert.equal(state.application.quiz.score,RULES.quizPass-1);assert.ok(state.application.quiz.retryAt);assert.equal(state.application.quiz.questions.length,0);
 await fails(409,ann,'POST',mine+'/quiz',{answers:answers(application.quiz.questions,RULES.quizQuestions)});
 db.prepare("UPDATE moderator_applications SET dealt=json_set(dealt,'$.failedAt',?) WHERE id=?").run(Date.now()-RULES.quizRetryHours*36e5-1000,first);
 const again=(await ok(ann,'GET',mine)).application.quiz.questions,old=new Set(application.quiz.questions.map(item=>item.id));
 assert.equal(again.filter(item=>!old.has(item.id)).length,QUIZ.length-RULES.quizQuestions,'every unused question comes first');
 state=await ok(ann,'POST',mine+'/quiz',{answers:answers(again,RULES.quizPass)});assert.equal(state.application.quiz.passed,true);assert.equal(state.application.quiz.score,RULES.quizPass);
 await fails(400,ann,'POST',mine+'/send',{});await ok(ann,'POST',mine+'/send',{agree:true});
 await fails(409,ann,'PATCH',mine,{about:{}});await fails(409,ann,'POST',mine+'/send',{agree:true});

 // Staff
 const list=await ok(staff,'GET',theirs);assert.equal(list.applications[0].id,first);assert.equal(list.applications[0].caseScore,RULES.cases*2);assert.equal(list.counts.pending,1);
 assert.equal((await ok(staff,'GET','/api/staff/insights')).queue.moderators,1);
 const detail=(await ok(staff,'GET',theirs+'/'+first)).application;assert.equal(detail.missed.length,RULES.quizQuestions-RULES.quizPass);assert.equal(detail.tries,2);assert.ok(detail.cases.every(item=>item.guide&&item.match.messages&&item.match.action));
 await ok(staff,'POST',theirs+'/'+first+'/messages',{body:'PRIVATE note',internal:true});
 await fails(409,ann,'POST',mine+'/reply',{body:'hello'});
 await ok(staff,'POST',theirs+'/'+first+'/messages',{body:'Which evenings are you free?'});
 state=await ok(ann,'GET',mine);assert.equal(state.application.status,'question');assert.equal(state.application.messages.length,1);assert.equal(state.application.messages[0].author,'Mooted Staff');assert.ok(!JSON.stringify(state).includes('PRIVATE'));
 assert.equal((await ok(ann,'POST',mine+'/reply',{body:'Most of them.'})).application.status,'pending');
 await fails(400,staff,'POST',theirs+'/'+first+'/decision',{status:'declined'});
 assert.equal((await ok(staff,'POST',theirs+'/'+first+'/decision',{status:'declined',note:'Tell us more about the hard decision.'})).application.status,'declined');
 await fails(409,staff,'POST',theirs+'/'+first+'/decision',{status:'accepted'});assert.equal(has(ann),false);
 state=await ok(ann,'GET',mine);assert.equal(state.mayApply,false);assert.ok(state.reapplyAt);await fails(403,ann,'POST',mine);
 const notices=db.prepare('SELECT COUNT(*) FROM direct_messages m JOIN direct_conversation_members d ON d.conversation_id=m.conversation_id WHERE d.user_id=?').pluck();assert.equal(notices.get(ann.id),2,'a message for the question and one for the decision');

 // Another try after the wait is accepted
 db.prepare('UPDATE moderator_applications SET decided_at=? WHERE id=?').run(Date.now()-RULES.reapplyDays*864e5-1000,first);
 const second=(await ok(ann,'POST',mine)).application;assert.notEqual(second.id,first);await fill(ann);
 await ok(ann,'POST',mine+'/quiz',{answers:answers(second.quiz.questions,RULES.quizQuestions)});await ok(ann,'POST',mine+'/send',{agree:true});
 assert.equal((await ok(staff,'POST',theirs+'/'+second.id+'/decision',{status:'accepted'})).application.earlier,1);assert.equal(has(ann),true);
 state=await ok(ann,'GET',mine);assert.equal(state.badge,true);await fails(409,ann,'POST',mine);

 // Withdrawing, and staff can't review themselves
 const third=(await ok(bob,'POST',mine)).application;await fill(bob);await ok(bob,'POST',mine+'/quiz',{answers:answers(third.quiz.questions,RULES.quizQuestions)});await ok(bob,'POST',mine+'/send',{agree:true});
 assert.equal((await ok(bob,'POST',mine+'/withdraw')).application,null);await fails(404,staff,'GET',theirs+'/'+third.id);await fails(404,staff,'POST',theirs+'/'+third.id+'/decision',{status:'accepted'});
 const own=(await ok(staff,'POST',mine)).application;await fill(staff);await ok(staff,'POST',mine+'/quiz',{answers:answers(own.quiz.questions,RULES.quizQuestions)});await ok(staff,'POST',mine+'/send',{agree:true});
 await fails(403,staff,'POST',theirs+'/'+own.id+'/decision',{status:'accepted'});assert.equal(has(staff),false);

 // Staff close applications: nobody starts or sends one, drafts are kept, and sent ones can still be reviewed
 await fails(403,ann,'PATCH',theirs,{closed:true});await fails(400,staff,'PATCH',theirs,{closed:'yes'});
 const held=(await ok(bob,'POST',mine)).application;await fill(bob);await ok(bob,'POST',mine+'/quiz',{answers:answers(held.quiz.questions,RULES.quizQuestions)});
 assert.equal((await ok(staff,'PATCH',theirs,{closed:true})).closed,true);assert.equal((await ok(null,'GET',mine+'/open')).closed,true);assert.equal((await ok(staff,'GET',theirs)).closed,true);
 const late=account('late','900000000007');state=await ok(late,'GET',mine);assert.equal(state.closed,true);assert.equal(state.mayApply,false);await fails(403,late,'POST',mine);
 await fails(403,bob,'POST',mine+'/send',{agree:true});assert.equal((await ok(bob,'GET',mine)).application.status,'draft');await ok(staff,'GET',theirs+'/'+own.id);
 assert.equal((await ok(staff,'PATCH',theirs,{closed:false})).closed,false);await ok(bob,'POST',mine+'/send',{agree:true});assert.equal((await ok(late,'GET',mine)).mayApply,true);

 // Deleting an account removes its applications
 const {eraseAccountData}=await import('../src/account-data.js');
 const folders={uploads:path.join(dataDir,'uploads'),'note-uploads':path.join(dataDir,'note-uploads'),'community-uploads':path.join(dataDir,'community-uploads')};
 eraseAccountData(db,db.prepare('SELECT * FROM users WHERE id=?').get(ann.id),folders,()=>String(crypto.randomInt(1e13,9e13)));
 assert.equal(db.prepare('SELECT COUNT(*) FROM moderator_applications WHERE user_id=?').pluck().get(ann.id),0);assert.equal(db.prepare('SELECT COUNT(*) FROM moderator_application_messages WHERE application_id IN (?,?)').pluck().get(first,second.id),0);
 assert.equal(db.pragma('foreign_key_check').length,0);
 console.log('Moderator application checks passed.');
}finally{
 await stop();db?.close();
 fs.rmSync(dataDir,{recursive:true,force:true,maxRetries:5,retryDelay:200});
}
