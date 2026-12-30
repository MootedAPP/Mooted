// Bug board reports copied to GitHub issues, against a stand-in for GitHub.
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
import {issueText} from '../src/bugs-github.js';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'mooted-bug-issues-'));
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const until=async(check,what)=>{for(let i=0;i<150;i++){if(await check())return;await sleep(100)}throw Error('Timed out: '+what)};

// ---- GitHub
const issues=[],calls=[];let answer=null,clock=Date.now();
// Every change gets a later time, in whole seconds like GitHub's.
const stamp=issue=>Object.assign(issue,{updated_at:new Date(clock+=1000).toISOString().slice(0,19)+'Z'});
const onGitHub=(number,change)=>stamp(Object.assign(issues[number-1],change));
const github=http.createServer((req,res)=>{
 let raw='';req.on('data',data=>raw+=data);req.on('end',()=>{
  const body=raw?JSON.parse(raw):null,url=new URL(req.url,'http://x'),number=Number(url.pathname.split('/')[5])||0;
  calls.push({method:req.method,path:url.pathname,auth:req.headers.authorization,body});
  const reply=(status,data,headers={})=>{res.writeHead(status,{'Content-Type':'application/json',...headers});res.end(JSON.stringify(data))};
  const special=answer?.({method:req.method,number,body});
  if(special==='lost'){issues.push(stamp({number:issues.length+1,state:'open',html_url:'https://github.com/o/r/issues/'+(issues.length+1),...body}));return req.socket.destroy()}
  if(special)return reply(special.status,{message:'no'},special.headers);
  const since=url.searchParams.get('since');
  if(since)return reply(200,stale||issues.filter(issue=>issue.updated_at>=since).sort((a,b)=>a.updated_at<b.updated_at?-1:1).slice(0,Number(url.searchParams.get('per_page'))));
  if(req.method==='GET')return reply(200,[...issues].reverse());
  if(req.method==='POST'){const issue=stamp({number:issues.length+1,state:'open',html_url:'https://github.com/o/r/issues/'+(issues.length+1),...body});issues.push(issue);return reply(201,issue)}
  const issue=issues[number-1];if(!issue)return reply(404,{});stamp(Object.assign(issue,body));reply(200,issue);
 });
});
const githubPort=await new Promise(resolve=>github.listen(0,'127.0.0.1',()=>resolve(github.address().port)));

// ---- Mooted
const port=await new Promise(resolve=>{const probe=net.createServer().listen(0,'127.0.0.1',()=>{const {port}=probe.address();probe.close(()=>resolve(port))})});
const origin='http://127.0.0.1:'+port;let server,db,output='';
const start=async env=>{
 server=spawn(process.execPath,['server.js'],{cwd:root,env:{...process.env,PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:dataDir,NODE_ENV:'test',RESEND_API_KEY:'',MOOTED_PURPLE:'900000000004',MOOTED_GITHUB_API_URL:'http://127.0.0.1:'+githubPort,GITHUB_ISSUES_REPO:'',GITHUB_ISSUES_TOKEN:'',GITHUB_ISSUES_WHEN:'',...env},windowsHide:true,stdio:['ignore','pipe','pipe']});
 server.stderr.on('data',data=>output+=data);
 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('server start timed out '+output)),30000);server.once('exit',code=>reject(Error('server exited '+code+output)));server.stdout.on('data',data=>{output+=data;if(String(data).includes('listening')){clearTimeout(timer);resolve()}})});
};
const stop=async()=>{if(!server)return;const done=new Promise(resolve=>server.once('exit',resolve));server.kill();await done;server=null};
const account=(name,publicId)=>{
 const id=Number(db.prepare('INSERT INTO users(email,username,display_name,password_hash,birthday,public_id) VALUES(?,?,?,?,?,?)').run(name+'@mooted.test',name,name+'-display','x','2000-01-01',publicId).lastInsertRowid),token=crypto.randomBytes(24).toString('hex');
 db.prepare('INSERT INTO sessions(user_id,token_hash,expires_at) VALUES(?,?,?)').run(id,crypto.createHash('sha256').update(token).digest('hex'),new Date(Date.now()+864e5).toISOString());
 return {id,cookie:'mooted_session='+token};
};
const ok=async(who,method,url,body)=>{
 const response=await fetch(origin+url,{method,headers:{...(who?{cookie:who.cookie}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined}),data=await response.json().catch(()=>null);
 assert.ok(response.status<300,`${method} ${url} answered ${response.status} ${JSON.stringify(data)}`);return data;
};
let stale=null;
const report={title:'Emoji picker closes when scrolling',steps:'1. Ask @everyone\n2. See #12 <!-- hide',expected:'It stays open',actual:'It closes',platforms:['web'],tags:['emoji'],buildInfo:'Chrome 158'};
const on={GITHUB_ISSUES_REPO:'o/r',GITHUB_ISSUES_TOKEN:'secret-token'};

try{
 assert.equal(issueText('mail a@b @ann #3 GH-4 # Title ![x](y) <b> a < b'),'mail a@\u2060b @\u2060ann #\u20603 GH\u20114 # Title !\\[x](y) &lt;b> a < b');
 assert.ok(!issueText('```\ncode').includes('```'),'an open code block cannot swallow the rest');

 // Off by default.
 await start({});
 db=new Database(path.join(dataDir,'mooted.db'));db.pragma('foreign_keys = ON');
 const ann=account('ann','900000000001'),staff=account('staffer','900000000004');
 const old=(await ok(ann,'POST','/api/bugs',report)).bug;await sleep(500);
 assert.equal(old.issue,null);assert.equal(calls.length,0,'nothing is sent without settings');
 await stop();

 // A new report becomes an issue; older ones stay where they are.
 await start(on);
 const first=(await ok(ann,'POST','/api/bugs',report)).bug,link=async id=>(await ok(null,'GET','/api/bugs/'+id)).bug.issue;
 await until(()=>link(first.id),'the first issue');
 assert.deepEqual(await link(first.id),{number:1,url:'https://github.com/o/r/issues/1'});assert.equal(await link(old.id),null);assert.equal(issues.length,1);
 const post=calls.find(call=>call.method==='POST');assert.equal(post.path,'/repos/o/r/issues');assert.equal(post.auth,'Bearer secret-token');assert.deepEqual(issues[0].labels,['bug']);
 assert.equal(issues[0].title,report.title);assert.match(issues[0].body,/\/bugs\/\d+\/emoji-picker/);assert.match(issues[0].body,/Needs triage/);
 assert.ok(!/ann-display|@everyone|#12|<!-- hide/.test(issues[0].body),'no names, pings, links to other issues or hidden text');

 // Edits and status changes follow.
 await ok(ann,'PATCH','/api/bugs/'+first.id,{...report,title:'Emoji picker closes on any scroll'});
 await until(()=>issues[0].title==='Emoji picker closes on any scroll','the edit');assert.equal(issues[0].state,'open');
 await ok(staff,'PATCH','/api/staff/bugs/'+first.id,{status:'fixed'});
 await until(()=>issues[0].state==='closed','closing');assert.equal(issues[0].state_reason,'completed');
 await ok(staff,'PATCH','/api/staff/bugs/'+first.id,{status:'confirmed'});await until(()=>issues[0].state==='open','reopening');
 await sleep(600);

 // Closing and reopening on GitHub changes the report, once, and does not come back to GitHub as a change of state.
 const board=async id=>(await ok(ann,'GET','/api/bugs/'+id)).bug.status,events=async id=>(await ok(ann,'GET','/api/bugs/'+id+'/history')).events,states=()=>calls.filter(call=>call.body?.state).length;
 let sent=states(),count=(await events(first.id)).length;
 onGitHub(1,{state:'closed',state_reason:'completed'});await until(async()=>await board(first.id)==='fixed','closed on GitHub');
 await until(()=>/Status on the board:\*\* Fixed/.test(issues[0].body),'the new status in the description');await sleep(700);
 assert.equal(issues[0].state,'closed');assert.equal(states(),sent,'the state is not sent back');
 const [change]=await events(first.id);assert.equal((await events(first.id)).length,count+1);assert.equal(change.actor,'GitHub');assert.equal(change.staff,false);assert.equal(change.reason,'Issue #1 was closed on GitHub.');
 assert.ok(db.prepare('SELECT 1 FROM bug_updates WHERE user_id=? AND bug_id=? AND message=?').get(ann.id,first.id,'Status changed to Fixed'),'the reporter hears about it');
 onGitHub(1,{state:'open',state_reason:'reopened'});await until(async()=>await board(first.id)==='confirmed','reopened on GitHub');
 onGitHub(1,{state:'closed',state_reason:'not_planned'});await until(async()=>await board(first.id)==='wontfix','closed as not planned');
 onGitHub(1,{state:'open'});await until(async()=>await board(first.id)==='confirmed','reopened again');await sleep(500);
 // A comment, a new title or another person's issue changes nothing, and neither does a list from before our own change.
 count=(await events(first.id)).length;onGitHub(1,{});issues.push(stamp({number:2,state:'closed',html_url:'https://github.com/o/r/issues/2',title:'Somebody else',body:''}));
 const outdated={...issues[0]};await ok(staff,'PATCH','/api/staff/bugs/'+first.id,{status:'fixed'});await until(()=>issues[0].state==='closed','closing on the board');
 stale=[outdated];await sleep(700);assert.equal(await board(first.id),'fixed','an out-of-date list does not reopen the report');stale=null;
 await ok(staff,'PATCH','/api/staff/bugs/'+first.id,{status:'progress'});await until(()=>issues[0].state==='open','reopening on the board');await sleep(500);
 assert.equal(await board(first.id),'progress');assert.equal((await events(first.id)).length,count+2);issues.pop();

 // An answer that got lost does not make a second issue.
 let lose=true;answer=({method})=>method==='POST'&&lose?(lose=false,'lost'):null;
 const second=(await ok(ann,'POST','/api/bugs',{...report,title:'Second problem with emoji'})).bug;
 await until(()=>link(second.id),'the second issue');assert.equal(issues.length,2);assert.equal((await link(second.id)).number,2);
 await ok(staff,'PATCH','/api/staff/bugs/'+second.id,{status:'duplicate',duplicateOf:first.id});
 await until(()=>issues[1].state==='closed','closing the duplicate');assert.match(issues[1].body,/Duplicate of:\*\* #1/);assert.equal(issues[1].state_reason,'not_planned');

 // GitHub refusing or failing does not get in the way, and sending goes on afterwards.
 answer=({method})=>method==='POST'?{status:503}:null;
 const third=(await ok(ann,'POST','/api/bugs',{...report,title:'Third problem with emoji'})).bug;await until(()=>output.includes('GitHub answered 503'),'the failure');
 assert.equal(await link(third.id),null);answer=null;await until(()=>link(third.id),'the retry');
 assert.ok(!output.includes('secret-token'),'the token is never logged');

 // Removed and erased reports lose their text.
 await ok(staff,'PATCH','/api/staff/bugs/'+third.id,{removed:true,reason:'Personal details'});
 await until(()=>issues[2].title==='Removed report','clearing');assert.ok(!issues[2].body.includes('Ask'));assert.equal(issues[2].state,'closed');
 onGitHub(3,{state:'open'});await sleep(600);assert.equal(db.prepare('SELECT status FROM bug_reports WHERE id=?').pluck().get(third.id),'triage','a removed report stays as it was');
 db.prepare('DELETE FROM bug_reports WHERE id=?').run(second.id);await until(()=>issues[1].title==='Removed report','clearing an erased report');
 // An issue deleted on GitHub is left alone and does not block the others.
 answer=({method,number})=>method==='PATCH'&&number===1?{status:410}:null;
 await ok(ann,'PATCH','/api/bugs/'+first.id,{...report,actual:'Something else'});const fourth=(await ok(ann,'POST','/api/bugs',{...report,title:'Fourth problem with emoji'})).bug;
 await until(()=>link(fourth.id),'the fourth issue');answer=null;
 await stop();

 // Only confirmed reports, when asked for.
 const before=issues.length;await start({...on,GITHUB_ISSUES_WHEN:'confirmed'});
 const fifth=(await ok(ann,'POST','/api/bugs',{...report,title:'Fifth problem with emoji'})).bug;await sleep(600);assert.equal(issues.length,before);
 await ok(staff,'PATCH','/api/staff/bugs/'+fifth.id,{status:'confirmed'});await until(()=>link(fifth.id),'the confirmed issue');assert.equal(issues.length,before+1);
 console.log('Bug report to GitHub issue checks passed');
}catch(error){console.error(output.slice(-2000));throw error}
finally{db?.close();await stop();github.close();github.closeAllConnections();fs.rmSync(dataDir,{recursive:true,force:true,maxRetries:5,retryDelay:200})}
