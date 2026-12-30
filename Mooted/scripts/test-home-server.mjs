// Everyone starts in the server behind /invite/mooted: existing accounts are added once and never again, new accounts
// join when made, and bots, deleted accounts and people banned there are left out. Real server, throwaway data folder.
import {nameTag} from './name-tag.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import Database from 'better-sqlite3';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'mooted-home-'));
const port=await new Promise(resolve=>{const probe=net.createServer().listen(0,'127.0.0.1',()=>{const {port}=probe.address();probe.close(()=>resolve(port))})}),origin=`http://127.0.0.1:${port}`;
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let server,log='';
const start=async()=>{log='';server=spawn(process.execPath,['server.js'],{cwd:root,env:{...process.env,MOOTED_HOME_INVITE:'mooted',PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:dataDir,NODE_ENV:'',KLIPY_API_KEY:'',RESEND_API_KEY:''},stdio:['ignore','pipe','pipe'],windowsHide:true});for(const stream of [server.stdout,server.stderr])stream.on('data',chunk=>log+=chunk);for(let i=0;i<150;i++){try{if((await fetch(origin+'/api/health')).ok)return}catch{}await sleep(200)}throw new Error('No start: '+log)};
const stop=async()=>{if(!server)return;const gone=new Promise(resolve=>server.once('exit',resolve));server.kill();await Promise.race([gone,sleep(5000)]);server=null};
class Client{
 constructor(name){this.name=name;this.cookie=''}
 async req(method,url,body){const response=await fetch(origin+url,{method,headers:{Origin:origin,...(this.cookie?{Cookie:this.cookie}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body&&JSON.stringify(body)});const set=response.headers.getSetCookie().find(value=>value.startsWith('mooted_session='));if(set)this.cookie=set.split(';')[0];return {status:response.status,body:await response.json().catch(()=>null)}}
 async register(){this.username=this.name+nameTag();const made=await this.req('POST','/api/register',{email:this.username+'@example.test',username:this.username,displayName:this.name,password:crypto.randomUUID(),birthday:'1990-01-01'});assert.equal(made.status,201,JSON.stringify(made.body)+log);this.id=made.body.user.id;return this}
}
const person=name=>new Client(name).register();
let db;
try{
 await start();
 const owner=await person('Owner'),early=await person('Early'),inside=await person('Inside'),banned=await person('Banned'),deleted=await person('Deleted');
 const made=await owner.req('POST','/api/communities',{name:'Home'});assert.ok(made.status<300,JSON.stringify(made.body));const home=made.body.community.id;
 const other=await early.req('POST','/api/communities',{name:'Other'});assert.ok(other.status<300);
 db=new Database(path.join(dataDir,'mooted.db'));db.pragma('busy_timeout=5000');
 const inHome=who=>Boolean(db.prepare('SELECT 1 FROM community_members WHERE community_id=? AND user_id=?').get(home,who.id??who)),welcomes=who=>db.prepare('SELECT COUNT(*) AS n FROM community_messages WHERE user_id=? AND system_json LIKE \'%"join"%\'').get(who.id).n;
 assert.equal(inHome(early),false,'without the invite nothing happens');
 await stop();await start();assert.equal(db.prepare('SELECT COUNT(*) AS n FROM home_server').get().n,0,'waits until the invite exists');

 // Set the scene: the invite, a member, a ban, a deleted account, a bot, a webhook and an installed bot that hears about joins.
 db.prepare("UPDATE communities SET vanity_code='mooted' WHERE id=?").run(home);
 assert.ok((await inside.req('POST','/api/communities/join',{invite:origin+'/invite/mooted'})).status<300);assert.equal(welcomes(inside),1);
 db.prepare('INSERT INTO community_bans(community_id,user_id,moderator_id) VALUES(?,?,?)').run(home,banned.id,owner.id);db.prepare('UPDATE users SET deleted_at=CURRENT_TIMESTAMP,disabled=1 WHERE id=?').run(deleted.id);
 const app=(await owner.req('POST','/api/developer/applications',{name:'Greeter'})).body,appId=app?.application?.id||app?.id||db.prepare('SELECT id FROM developer_applications LIMIT 1').get()?.id,botUser=db.prepare('SELECT user_id AS id FROM developer_bots LIMIT 1').get();assert.ok(appId&&botUser,'made a bot');
 const columns=db.prepare('PRAGMA table_info(bot_installations)').all().filter(column=>column.notnull&&column.dflt_value===null||['application_id','community_id'].includes(column.name)),known={application_id:appId,community_id:home};
 db.prepare(`INSERT INTO bot_installations(${columns.map(column=>column.name)}) VALUES(${columns.map(()=>'?')})`).run(...columns.map(column=>known[column.name]??(column.type==='INTEGER'?owner.id:'{}')));
 db.prepare('UPDATE developer_bots SET members_intent=1').run();
 const joins=()=>db.prepare("SELECT COUNT(*) AS n FROM bot_events WHERE community_id=? AND type='MEMBER_ADD'").get(home).n,before=joins();

 // The one-time add.
 await stop();await start();assert.match(log,/Added 1 existing account/);
 assert.deepEqual([early,inside,owner,banned,deleted].map(inHome),[true,true,true,false,false]);
 const bots=db.prepare('SELECT id FROM users WHERE is_bot=1').all();assert.ok(bots.length>=2,'the test has bots');assert.ok(bots.every(bot=>!inHome(bot)),'no bots');
 assert.equal(welcomes(early),0,'no welcome message each');assert.equal(joins(),before,'bots are not flooded');
 const servers=(await early.req('GET','/api/communities')).body.communities;assert.ok(servers.some(server=>server.id===home)&&servers.length===2,'it shows in their server list');
 assert.ok(db.prepare("SELECT 1 FROM community_member_roles m JOIN community_roles r ON r.id=m.role_id WHERE m.user_id=? AND m.community_id=? AND r.name='@everyone'").get(early.id,home));

 // Leaving is final, also after restarts.
 assert.ok((await early.req('POST',`/api/communities/${home}/leave`)).status<300);assert.equal(inHome(early),false);
 await stop();await start();assert.equal(inHome(early),false,'not added again');assert.doesNotMatch(log,/existing account/);

 // New accounts.
 const fresh=await person('Fresh');assert.equal(inHome(fresh),true);assert.equal(welcomes(fresh),1);assert.equal(joins(),before+1);assert.ok((await fresh.req('GET','/api/communities')).body.communities.some(server=>server.id===home));
 assert.ok((await fresh.req('POST',`/api/communities/${home}/leave`)).status<300);await stop();await start();assert.equal(inHome(fresh),false);

 // Handing the link to another server does not redirect new accounts, and paused invites hold.
 db.prepare("UPDATE communities SET vanity_code='' WHERE id=?").run(home);db.prepare("UPDATE communities SET vanity_code='mooted' WHERE id=?").run(other.body.community.id);
 const later=await person('Later');assert.equal(inHome(later),true);assert.equal(db.prepare('SELECT COUNT(*) AS n FROM community_members WHERE user_id=?').get(later.id).n,1);
 const settings=JSON.parse(db.prepare('SELECT settings_json FROM communities WHERE id=?').get(home).settings_json||'{}');db.prepare('UPDATE communities SET settings_json=? WHERE id=?').run(JSON.stringify({...settings,invitesPaused:true}),home);
 assert.equal(inHome(await person('Raider')),false);
 db.prepare('DELETE FROM community_members WHERE community_id=?').run(home);db.prepare('UPDATE home_server SET community_id=999999').run();await person('Alone');
 console.log('Home server checks passed: added once, leaving is final, new accounts join, no bots.');
}finally{db?.close();await stop();fs.rmSync(dataDir,{recursive:true,force:true,maxRetries:10,retryDelay:200})}
