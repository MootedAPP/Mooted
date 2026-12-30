// Checks the staff dashboard's own tools on a real server with a throwaway data folder: access, trends, notes, history,
// shared report handling, server details and the readable action log.
import {nameTag} from './name-tag.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import Database from 'better-sqlite3';
// Staff are named in the environment only, so accounts this test makes staff get an ID from this range.
process.env.MOOTED_PURPLE=Array.from({length:99},(_,index)=>String(900000000001+index)).join();

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'mooted-staff-'));
const port=await new Promise(resolve=>{const probe=net.createServer().listen(0,'127.0.0.1',()=>{const {port}=probe.address();probe.close(()=>resolve(port))})}),origin=`http://127.0.0.1:${port}`;
const server=spawn(process.execPath,['server.js'],{cwd:root,env:{...process.env,PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:dataDir,NODE_ENV:'',KLIPY_API_KEY:''},stdio:['ignore','pipe','pipe'],windowsHide:true});
let log='';server.stdout.on('data',chunk=>log+=chunk);server.stderr.on('data',chunk=>log+=chunk);
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
class Client{
 constructor(name){this.name=name;this.cookie=''}
 async req(method,url,body){const headers={Origin:origin};if(this.cookie)headers.Cookie=this.cookie;let payload=body;if(body!==undefined&&!(body instanceof FormData)){headers['Content-Type']='application/json';payload=JSON.stringify(body)}const response=await fetch(origin+url,{method,headers,body:payload});for(const cookie of response.headers.getSetCookie())if(cookie.startsWith('mooted_session='))this.cookie=cookie.split(';')[0];const text=await response.text();let json;try{json=JSON.parse(text)}catch{json=text}return {status:response.status,json}}
 async register(){this.username=this.name+nameTag();const made=await this.req('POST','/api/register',{email:this.username+'@example.test',username:this.username,displayName:this.name,password:'audit-pass-'+this.username,birthday:'1990-01-01'});assert.ok(made.status<300,JSON.stringify(made.json));this.id=(await this.req('GET','/api/me')).json.user.id;return this}
}
let db;
try{
 for(let i=0;i<150;i++){try{if((await fetch(origin+'/api/health')).ok)break}catch{}await sleep(200)}
 const amy=await new Client('amy').register(),ben=await new Client('ben').register(),cat=await new Client('cat').register(),dan=await new Client('dan').register();
 db=new Database(path.join(dataDir,fs.readdirSync(dataDir).find(name=>/\.(db|sqlite3?)$/.test(name))));db.pragma('busy_timeout=5000');
 for(const person of [amy,ben])db.prepare("UPDATE users SET public_id=CAST(900000000000+id AS TEXT) WHERE id=?").run(person.id);
 const form=new FormData();form.append('name','Cat club');const community=(await cat.req('POST','/api/communities',form)).json.community.id;
 for(const [method,url] of [['GET','/api/staff/insights'],['GET',`/api/staff/users/${cat.id}/history`],['POST',`/api/staff/users/${cat.id}/notes`],['DELETE','/api/staff/notes/1'],['GET',`/api/staff/communities/${community}`],['PATCH','/api/staff/reports/1/work'],['POST','/api/staff/reports/status']])assert.equal((await dan.req(method,url,method==='GET'||method==='DELETE'?undefined:{text:'x',ids:[1],status:'open'})).status,403,`${method} ${url} needs staff access`);

 for(const reason of ['Spam','Impersonation'])assert.ok((await (reason==='Spam'?cat:dan).req('POST','/api/reports',{reportedUserId:reason==='Spam'?dan.id:cat.id,reason})).status<300);
 const [second,first]=(await amy.req('GET','/api/staff/reports')).json.reports;
 let insights=(await amy.req('GET','/api/staff/insights')).json;assert.equal(insights.days.length,14);assert.equal(insights.days.at(-1).accounts,4);assert.equal(insights.queue.reports,2);assert.equal(insights.queue.unassigned,2);

 assert.equal((await amy.req('PATCH',`/api/staff/reports/${first.id}/work`,{assigned:true,text:'Checked the messages'})).status,204);
 let report=(await ben.req('GET','/api/staff/reports')).json.reports.find(item=>item.id===first.id);assert.equal(report.work.assigneeName,'amy');assert.equal(report.work.note,'Checked the messages');assert.equal(report.targetReports,1);
 assert.equal((await ben.req('POST','/api/staff/reports/status',{ids:[],status:'resolved'})).status,400);assert.equal((await ben.req('POST','/api/staff/reports/status',{ids:[first.id],status:'gone'})).status,400);
 assert.equal((await ben.req('POST','/api/staff/reports/status',{ids:[first.id,second.id,first.id],status:'resolved'})).json.changed,2);
 report=(await amy.req('GET','/api/staff/reports')).json.reports.find(item=>item.id===first.id);assert.equal(report.status,'resolved');assert.equal(report.work.handledBy,'ben');

 const note=(await amy.req('POST',`/api/staff/users/${cat.id}/notes`,{text:'Private remark'})).json.id;assert.equal((await amy.req('POST',`/api/staff/users/${cat.id}/notes`,{text:' '})).status,400);
 assert.equal((await ben.req('DELETE',`/api/staff/notes/${note}`)).status,403,'only the author or an administrator can delete a note');
 await amy.req('POST',`/api/staff/users/${cat.id}/moderation`,{action:'restrictMessaging',reason:'Testing',durationSeconds:3600});
 const history=(await ben.req('GET',`/api/staff/users/${cat.id}/history`)).json;
 assert.equal(history.notes[0].content,'Private remark');assert.equal(history.violations[0].reason,'Testing');assert.equal(history.servers[0].name,'Cat club');assert.equal(history.reportsAbout.length,1);assert.equal(history.reportsMade,1);assert.equal(history.actions.length,2);
 const listed=(await amy.req('GET','/api/staff/users')).json.users;assert.equal(listed.find(user=>user.id===cat.id).standing,'restricted');assert.equal(listed.find(user=>user.id===ben.id).staff,true);
 assert.equal((await amy.req('GET',`/api/staff/communities/${community}`)).json.community.memberCount,1);assert.equal((await amy.req('GET','/api/staff/communities/99999')).status,404);

 // Statistics, unusual activity, the watch list, the team and pausing invites.
 for(const [method,url] of [['GET','/api/staff/statistics'],['GET','/api/staff/unusual'],['GET','/api/staff/team'],['PUT',`/api/staff/users/${cat.id}/watch`],['GET',`/api/staff/users/${cat.id}/activity`],['GET',`/api/staff/communities/${community}/activity`]])assert.equal((await dan.req(method,url,method==='GET'?undefined:{watching:true})).status,403,`${method} ${url} needs staff access`);
 const channel=db.prepare("SELECT id FROM community_channels WHERE community_id=? AND kind='text' LIMIT 1").get(community).id,ago=days=>new Date(Date.now()-days*864e5).toISOString().slice(0,19).replace('T',' '),say=db.prepare('INSERT INTO community_messages(channel_id,user_id,content,created_at,system_json) VALUES(?,?,?,?,?)');
 db.prepare('UPDATE users SET created_at=? WHERE id=?').run(ago(20),cat.id);
 say.run(channel,cat.id,'secret words',ago(10),'');say.run(channel,cat.id,'secret words',ago(9),'');say.run(channel,dan.id,'secret words',ago(9),'');say.run(channel,dan.id,'secret words',ago(45),'');say.run(channel,dan.id,'joined',ago(9),'{"type":"join"}');
 const stats=(await amy.req('GET','/api/staff/statistics?days=30')).json;
 assert.equal(stats.dates.length,30);assert.equal(stats.series.messages.total,3,'join messages are not counted');assert.equal(stats.series.messages.before,1);assert.equal(stats.series.people.total,2);assert.equal(stats.series.accounts.total,4);assert.equal(stats.series.messages.values.reduce((a,b)=>a+b),3);assert.equal(stats.week.flat().reduce((a,b)=>a+b),3);
 assert.deepEqual([stats.newcomers.joined,stats.newcomers.spoke,stats.newcomers.settled,stats.newcomers.stayed],[4,2,1,1]);assert.equal(stats.busiest[0].name,'Cat club');assert.equal(stats.help.reportsClosed,2);assert.ok(!JSON.stringify(stats).includes('secret words'));
 for(const [days,columns] of [[7,7],[91,13],[364,52]])assert.equal((await amy.req('GET','/api/staff/statistics?days='+days)).json.dates.length,columns);assert.equal((await amy.req('GET','/api/staff/statistics?days=5')).status,400);assert.equal((await amy.req('GET','/api/staff/statistics?days=constructor')).status<500,true);
 assert.equal((await amy.req('PUT',`/api/staff/users/${cat.id}/watch`,{watching:true,text:'Quiet remark'})).status,204);assert.equal((await ben.req('GET','/api/staff/unusual')).json.watched[0].reason,'Quiet remark');
 const activity=(await ben.req('GET',`/api/staff/users/${cat.id}/activity`)).json;assert.equal(activity.servers,2);assert.equal(activity.watch.addedBy,'amy');
 assert.equal((await ben.req('GET','/api/staff/team')).json.members.find(member=>member.id===ben.id).reports,2);
 assert.equal((await amy.req('PATCH',`/api/staff/communities/${community}`,{invitesPaused:true})).status,200);assert.equal((await amy.req('GET',`/api/staff/communities/${community}/activity`)).json.invitesPaused,true);
 await amy.req('PATCH',`/api/staff/communities/${community}`,{verified:true});assert.equal((await amy.req('GET',`/api/staff/communities/${community}/activity`)).json.invitesPaused,true,'another change leaves the pause alone');
 await amy.req('PATCH',`/api/staff/communities/${community}`,{invitesPaused:false});assert.equal((await amy.req('GET',`/api/staff/communities/${community}/activity`)).json.invitesPaused,false);
 assert.ok(!JSON.stringify((await amy.req('GET','/api/staff/audit?staff=true')).json).includes('Quiet remark'),'watch reasons stay out of the permanent log');

 const entries=(await amy.req('GET','/api/staff/audit?staff=true')).json.entries;assert.ok(entries.every(entry=>entry.route.startsWith('/api/staff/')&&entry.method!=='GET'));assert.equal(entries.find(entry=>entry.route.endsWith('/moderation')).targetName,'cat');
 assert.ok(!JSON.stringify(entries).includes('Private remark')&&!JSON.stringify(entries).includes('Checked the messages'),'note text stays out of the permanent log');
 assert.ok((await amy.req('GET','/api/staff/audit?staff=true&q=ben')).json.entries.every(entry=>entry.displayName==='ben'));assert.equal((await amy.req('GET','/api/staff/audit?q=%25')).json.entries.length,0,'search characters are not wildcards');
 assert.equal((await amy.req('DELETE',`/api/staff/users/${cat.id}/account`,{confirmUsername:cat.username})).status,204);assert.equal(db.prepare('SELECT COUNT(*) AS n FROM staff_account_notes').get().n,0,'notes go with the account');
 console.log('Staff tools: access, trends, notes, history, reports, server details and the action log passed');
}catch(error){console.error(error,log.slice(-1500));process.exitCode=1}
db?.close();server.kill();await sleep(300);try{fs.rmSync(dataDir,{recursive:true,force:true})}catch{}process.exit();
