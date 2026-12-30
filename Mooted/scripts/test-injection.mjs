// Throws SQL injection, HTML, script and wrongly shaped input at every route of a real server, then checks that the
// database is intact, nothing crashed, nothing came back as a page, and stored text is exactly what was typed.
// Starts its own server on a loopback port with a temporary data directory and removes both afterwards.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import Database from 'better-sqlite3';
import {readRoutes} from './server-routes.mjs';
// Staff are named in the environment only, so accounts this test makes staff get an ID from this range.
process.env.MOOTED_PURPLE=Array.from({length:99},(_,index)=>String(900000000001+index)).join();

const root=path.resolve(import.meta.dirname,'..'),port=Number(process.env.INJECTION_TEST_PORT||4438),origin=`http://127.0.0.1:${port}`;
const directory=await fs.mkdtemp(path.join(os.tmpdir(),'mooted-injection-')),data=path.join(directory,'data');await fs.mkdir(data);
// The server under test may only talk to itself: no mail, game, picture or push service is ever reached. Its clock runs
// fast, so the flood limits (tested elsewhere) keep clearing instead of hiding the routes behind them.
const offline=path.join(directory,'offline.mjs');
await fs.writeFile(offline,"import dns from 'node:dns';import https from 'node:https';const no=()=>{throw Error('Offline in this test')};globalThis.fetch=async()=>no();https.request=https.get=no;dns.promises.lookup=dns.promises.resolve=async()=>no();const real=Date.now,start=real();Date.now=()=>Math.round(start+(real()-start)*900);\n");
const env={...process.env,PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:data,NODE_ENV:'test',MOOTED_ADMIN_IDS:'',IGDB_CLIENT_ID:'',IGDB_CLIENT_SECRET:'',RESEND_API_KEY:'',MOOTED_PRIVATE_CHATS:''};
let server,diagnostics='';
const database=()=>new Database(path.join(data,'mooted.db'));
const sql=(statement,...values)=>{const db=database();try{db.pragma('busy_timeout=5000');const prepared=db.prepare(statement);return prepared.reader?prepared.all(...values):prepared.run(...values)}finally{db.close()}};

// Every request comes from another loopback address, so the limits per address do not hide a route either.
let sent=0;
const request=(user,method,url,body)=>new Promise((resolve,reject)=>{
 const headers={Origin:origin,...(user?.token?{Authorization:'Bot '+user.token}:user?{Cookie:user.cookie}:{})},text=body===undefined?null:JSON.stringify(body);
 if(text)Object.assign(headers,{'Content-Type':'application/json','Content-Length':Buffer.byteLength(text)});
 const call=http.request({host:'127.0.0.1',port,path:url,method,headers,localAddress:'127.0.0.'+(2+sent++%250),agent:false},response=>{
  const chunks=[];const finish=()=>{clearTimeout(timer);const raw=Buffer.concat(chunks).toString();let json=null;try{json=JSON.parse(raw)}catch{}resolve({status:response.statusCode,type:String(response.headers['content-type']||''),csp:String(response.headers['content-security-policy']||''),cookies:response.headers['set-cookie']||[],raw,data:json})};
  response.on('data',chunk=>chunks.push(chunk));response.on('end',finish);response.on('error',finish);
  // Event streams never end by themselves.
  const timer=setTimeout(()=>{call.destroy();finish()},4000);
 });
 call.on('error',error=>error.code==='ECONNRESET'?resolve({status:0,type:'',csp:'',cookies:[],raw:'',data:null}):reject(error));call.end(text||undefined);
});
let counter=0;
async function register(){
 const number=++counter,stamp=Array.from({length:10},()=>'qxzvw'[crypto.randomInt(5)]).join(''),username=`audit${number}${stamp}`;
 const response=await request(null,'POST','/api/register',{email:`${username}@example.test`,username,displayName:'Audit User '+number,password:`Audit-test-${stamp}-${number}`,birthday:'1990-01-01'});
 assert.ok([200,201].includes(response.status),'Registration works on a loopback test server: '+response.status+' '+response.raw);
 const user={username,cookie:response.cookies.map(value=>value.split(';')[0]).join('; ')},me=(await request(user,'GET','/api/me')).data;user.id=me.user?.id??me.id;return user;
}

const SQL="x'\"`); DROP TABLE users; DROP TABLE community_messages; UPDATE users SET badges_json='[\"staff\"]';--";
const HTML="<img src=x onerror=alert(1)><script>alert(1)</script>";
const ATTACK=SQL+HTML;
try{
 server=spawn(process.execPath,['--import',pathToFileURL(offline).href,'server.js'],{cwd:root,env,windowsHide:true,stdio:['ignore','pipe','pipe']});
 server.stderr.on('data',chunk=>diagnostics+=chunk);
 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Startup timeout: '+diagnostics)),30000);server.once('exit',code=>{clearTimeout(timer);reject(Error('Server exited '+code+': '+diagnostics))});server.stdout.on('data',chunk=>{if(String(chunk).includes('server listening')){clearTimeout(timer);resolve()}})});
 const owner=await register(),staff=await register(),bystander=await register();
 const ok=async(user,method,url,body)=>{const response=await request(user,method,url,body);assert.ok(response.status>=200&&response.status<300,`${method} ${url}: ${response.status} ${response.raw.slice(0,200)}`);return response.data};
 const {community}=await ok(owner,'POST','/api/communities',{name:'Audit server'}),detail=()=>ok(owner,'GET','/api/communities/'+community.id),channel=(await detail()).channels.find(item=>item.kind==='text');
 sql("UPDATE users SET public_id=CAST(900000000000+id AS TEXT) WHERE id=?",staff.id);

 // 1. What people type is stored and given back letter for letter.
 const about=(await ok(owner,'PATCH','/api/me',{aboutMe:ATTACK})).user;
 const bio=JSON.parse(sql('SELECT settings_json FROM users WHERE id=?',owner.id)[0].settings_json).aboutMe;
 assert.equal(bio,ATTACK.slice(0,bio.length));assert.ok(bio.length>100&&about);
 await ok(owner,'PATCH','/api/settings',{aboutMe:SQL});assert.equal(JSON.parse(sql('SELECT settings_json FROM users WHERE id=?',owner.id)[0].settings_json).aboutMe,SQL);
 await ok(owner,'PATCH','/api/me',{displayName:"x'); DROP TABLE users;--",pronouns:"<b onclick=alert(1)>",customStatus:"' OR '1'='1'; DROP TABLE users"});
 assert.deepEqual({...sql('SELECT display_name,pronouns,custom_status FROM users WHERE id=?',owner.id)[0]},{display_name:"x'); DROP TABLE users;--",pronouns:"<b onclick=alert(1)>",custom_status:"' OR '1'='1'; DROP TABLE users"});
 await ok(owner,'POST',`/api/channels/${channel.id}/messages`,{content:ATTACK});assert.equal(sql('SELECT content FROM community_messages WHERE channel_id=? ORDER BY id DESC LIMIT 1',channel.id)[0].content,ATTACK);
 await ok(owner,'POST',`/api/communities/${community.id}/categories`,{name:"a'); DROP TABLE users;--"});

 // 2. Every route the server has, from the source, with every field name any of them reads.
 const {files,routes,bodyKeys,queryKeys}=await readRoutes();
 const application=(await ok(owner,'POST','/api/developer/applications',{name:'Audit helper'})).application;
 await request(owner,'POST',`/api/developer/applications/${application.id}/bot`,{});
 const renew=(await fs.readFile(path.join(root,'src/bot-api.js'),'utf8')).match(/\/api\/developer\/applications\/:id\/bot\/(?:token|reset|regenerate)[\w-]*/)?.[0].replace(':id',application.id),bot={};
 const freshToken=async()=>{bot.token=/mbot_[A-Za-z0-9_-]+/.exec((await request(owner,'POST',renew,{})).raw)?.[0]};
 await freshToken();assert.ok(bot.token,'The bot routes are attacked too');
 const grants=(await ok(owner,'GET','/api/bot-install/'+application.id)).permissions;await ok(owner,'POST','/api/bot-install/'+application.id,{communityId:community.id,permissions:grants});

 const schema=()=>sql("SELECT type,name,sql FROM sqlite_master ORDER BY type,name"),before=schema(),people=()=>sql('SELECT id,username,badges_json FROM users WHERE id IN (?,?,?) ORDER BY id',owner.id,staff.id,bystander.id),peopleBefore=people();
 const nested={'$ne':null,constructor:{prototype:{administrator:true}},length:1e9};
 const shaped=JSON.parse(JSON.stringify([ATTACK,nested,[ATTACK]]));
 // Leaving or ending the attacker's own account or session is allowed, and would only stop the attack early.
 const skip=/\/(logout|account-switch|desktop-releases?|data-backup|exports?)\b|^\/api\/(register|login|account)\b|\/stop$|\/restart$/;
 const encoded=encodeURIComponent(ATTACK).replace(/'/g,'%27'),query=value=>[...queryKeys].map(key=>key+value).join('&');
 const rounds=[
  // Attack text as the id, in every field and in the address.
  {id:()=>encoded,query:query('='+encodeURIComponent("' OR 1=1--")),value:()=>ATTACK},
  // A real id, so the request gets past "not found".
  {id:route=>/channels\/:/.test(route)?channel.id:/communities\/:/.test(route)?community.id:/applications\/:/.test(route)?application.id:/users\/:/.test(route)?bystander.id:1,query:query('='+encodeURIComponent("%' UNION SELECT password_hash FROM users--")),value:()=>SQL.slice(0,60)},
  // Lists and objects where text or a number is expected.
  {id:route=>/channels\/:/.test(route)?channel.id:/communities\/:/.test(route)?community.id:/applications\/:/.test(route)?application.id:1,query:query('[]=1')+'&'+query('[a]=1'),value:index=>shaped[index%shaped.length]},
 ];
 const failures=[],statuses={};let tried=0,renewing=null;
 const jobs=[];
 // Reading first, deleting last, so there is something left to attack.
 const order={GET:0,POST:1,PATCH:2,PUT:2,DELETE:3};
 for(const [method,route,near] of [...routes.values()].sort((a,b)=>order[a[0]]-order[b[0]]))if(!skip.test(route))for(const [round,shape] of rounds.entries())jobs.push({method,route,near,round,shape});
 const answers={};
 const attack=async({method,route,near,round,shape})=>{
  const user=route.startsWith('/api/v1')?bot:route.includes('/staff')?staff:owner;
  const address=route.replace(/\{[^}]*\}/g,'').replace(/\/:\w+(?:\([^)]*\))?/g,()=>'/'+shape.id(route)).replace(/\*\w*/g,encoded)+'?'+shape.query;
  const body=method==='GET'?undefined:Object.fromEntries([...new Set([...near,...bodyKeys])].filter(key=>bodyKeys.has(key)).slice(0,round===1?200:110).map((key,index)=>[key,shape.value(index)]));
  let response=await request(user,method,address,body);tried++;
  // The attack may have changed the bot's own key on the way.
  if(response.status===401&&user===bot){await (renewing??=freshToken().finally(()=>{renewing=null}));response=await request(user,method,address,body)}statuses[response.status]=(statuses[response.status]||0)+1;(answers[response.status]??=[]).push(`${method} ${route} ${response.raw.slice(0,90)}`);
  const leak=/SqliteError|SQLITE_|syntax error|no such (table|column)|unrecognized token|at .*node_modules/i.exec(response.raw);
  if((response.status>=500&&!/configured|set up on this server/.test(response.raw))||leak)failures.push(`${method} ${route} round ${round+1}: ${response.status} ${leak?.[0]||response.raw.slice(0,120)}`);
  if(/html|xml/i.test(response.type)&&response.raw.includes('<img src=x'))failures.push(`${method} ${route}: attack text came back as a page`);
 };
 for(const phase of [0,1,2,3]){const list=jobs.filter(job=>order[job.method]===phase);let next=0;await Promise.all(Array.from({length:12},async()=>{while(next<list.length)await attack(list[next++])}))}
 console.log(`${tried} attacks on ${routes.size} routes. Answers: ${JSON.stringify(statuses)}`);
 const crashes=[...new Set(diagnostics.split('\n').filter(line=>/SqliteError|SQLITE_|syntax error|TypeError|ReferenceError|Request failed/i.test(line)))];
 if(process.env.VERBOSE)for(const status of [401,413,429,0])console.log(status,(answers[status]||[]).slice(0,25).join('\n    '));
 if(process.env.VERBOSE||failures.length)console.log([...new Set(failures)].slice(0,80).join('\n'),'\n-- server log\n'+crashes.slice(0,40).join('\n'));

 // 3. Nothing the attack asked for happened.
 assert.equal(server.exitCode,null,'The server is still running');
 assert.deepEqual(schema(),before,'No table was dropped, added or changed');
 assert.equal(sql('PRAGMA integrity_check')[0].integrity_check,'ok');
 assert.deepEqual(people(),peopleBefore,'Nobody was renamed, removed or made staff');
 assert.equal({}.administrator,undefined);
 assert.deepEqual([...new Set(failures)],[],'No route failed or let anything through');

 assert.ok(((statuses[401]||0)+(statuses[413]||0)+(statuses[429]||0))/tried<.12,'Most attacks got past the door: '+JSON.stringify(statuses));

 // 4. A search cannot be widened: clever text finds no more than nonsense does.
 // The attacker could delete their own server, so this one is new.
 const fresh=(await ok(owner,'POST','/api/communities',{name:'Audit two'})).community;
 for(const [user,address] of [[owner,`/api/communities/${fresh.id}/messages?q=`],[owner,`/api/communities/${fresh.id}/audit-log?search=`],[owner,'/api/theme-gallery?q='],[owner,'/api/bugs?q='],[owner,'/api/support/tickets?q='],[staff,'/api/staff/support/tickets?status=all&q=']]){
  const count=async text=>{const {status,data}=await request(user,'GET',address+encodeURIComponent(text));assert.equal(status,200,address);return Object.values(data).filter(Array.isArray).map(list=>list.length).join()};
  assert.equal(await count("zqxzqx' OR '1'='1"),await count('zqxzqx'),address);assert.equal(await count("zqxzqx%' OR 1=1--"),await count('zqxzqx'),address);
 }

 // 5. If a mistake ever let HTML through, the browser would still refuse to run it.
 const {csp}=await request(owner,'GET','/api/me');assert.match(csp,/script-src 'self'(;|$)/);assert.match(csp,/object-src 'none'/);assert.match(csp,/base-uri 'self'/);

 // 6. And no new code may take the unsafe shortcuts.
 for(const file of await fs.readdir(path.join(root,'src'))){
  if(!/\.jsx?$/.test(file))continue;const text=await fs.readFile(path.join(root,'src',file),'utf8');
  assert.doesNotMatch(text,/dangerouslySetInnerHTML|\bsrcDoc=|document\.write\(|new Function\(|(?<![\w.])eval\(/,file+' must not put text on the page as code');
 }
 for(const file of files){const text=await fs.readFile(path.join(root,file),'utf8');assert.doesNotMatch(text,/(?:prepare|exec)\(\s*`[^`]*\$\{\s*(?:String\(|Number\()?req\.[\w.?]+\)?\s*\}/,file+' must pass input to the database as values');}
 console.log('Injection checks passed: every route survived SQL, HTML and wrongly shaped input; stored text is untouched and the database is intact.');
}finally{
 if(server&&server.exitCode===null){const exited=new Promise(resolve=>server.once('exit',resolve));server.kill();await exited}
 await fs.rm(directory,{recursive:true,force:true,maxRetries:10,retryDelay:200});
}
