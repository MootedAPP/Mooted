// The Blog tab on profiles: who can read, like, edit, report and remove posts, and the order of a profile's tabs.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import Database from 'better-sqlite3';
import sharp from 'sharp';
import {normaliseProfileTabs} from '../src/profile-tabs.js';

assert.deepEqual(normaliseProfileTabs(['blog','blog','x']),['blog','overview','activity','friends','communities']);assert.deepEqual(normaliseProfileTabs(null)[0],'overview');

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'mooted-blog-'));
const port=await new Promise(resolve=>{const probe=net.createServer().listen(0,'127.0.0.1',()=>{const {port}=probe.address();probe.close(()=>resolve(port))})}),origin=`http://127.0.0.1:${port}`,sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let log='',server,db;
const start=async()=>{server=spawn(process.execPath,['server.js'],{cwd:root,env:{...process.env,PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:dataDir,NODE_ENV:'',KLIPY_API_KEY:'',RESEND_API_KEY:''},stdio:['ignore','pipe','pipe'],windowsHide:true});for(const stream of [server.stdout,server.stderr])stream.on('data',chunk=>log+=chunk);for(let i=0;i<150;i++){try{if((await fetch(origin+'/api/health')).ok)return}catch{}await sleep(200)}throw Error(log)};
const stop=async()=>{const gone=new Promise(resolve=>server.once('exit',resolve));server.kill();await Promise.race([gone,sleep(5000)])};
const person=async name=>{let cookie='';const req=async(method,url,body)=>{const response=await fetch(origin+url,{method,headers:{Origin:origin,...(cookie?{Cookie:cookie}:{}),...(body&&!(body instanceof FormData)?{'Content-Type':'application/json'}:{})},body:body instanceof FormData?body:body&&JSON.stringify(body)});const set=response.headers.getSetCookie().find(value=>value.startsWith('mooted_session='));if(set)cookie=set.split(';')[0];return {status:response.status,body:await response.json().catch(()=>null)}};const made=await req('POST','/api/register',{email:name+'@example.test',username:name,displayName:name,password:crypto.randomUUID(),birthday:'1990-01-01'});assert.equal(made.status,201,JSON.stringify(made.body)+log);return {id:made.body.user.id,req}};
try{
  await start();
  const me=await person('Writer'),friend=await person('Friend'),stranger=await person('Stranger');
  db=new Database(path.join(dataDir,'mooted.db'));db.pragma('busy_timeout=5000');
  db.prepare('INSERT INTO friendships(user_one_id,user_two_id) VALUES(?,?)').run(Math.min(me.id,friend.id),Math.max(me.id,friend.id));
  const post=content=>me.req('POST','/api/me/posts',{content}),read=async(who,query='')=>(await who.req('GET',`/api/users/${me.id}/posts${query}`)).body;
  for(const bad of ['','   \n ','x'.repeat(501)])assert.equal((await post(bad)).status,400);
  const first=(await post(' Hello\u202e\n\n\n\nworld ')).body.post;assert.equal(first.content,'Hello\n\nworld');
  assert.deepEqual((await read(friend)).posts.map(item=>item.content),['Hello\n\nworld']);assert.deepEqual(await read(stranger),{posts:[],more:false},'strangers see nothing');
  // Likes count once each, and only from people who can see the post.
  await friend.req('PUT',`/api/posts/${first.id}/like`);const liked=(await friend.req('PUT',`/api/posts/${first.id}/like`)).body.post;assert.deepEqual([liked.likes,liked.liked],[1,true]);assert.ok(!('userId' in liked));
  assert.equal((await stranger.req('PUT',`/api/posts/${first.id}/like`)).status,404);assert.deepEqual((await read(me)).posts.map(item=>[item.likes,item.liked]),[[1,false]]);
  assert.equal((await friend.req('DELETE',`/api/posts/${first.id}/like`)).body.post.likes,0);
  // Only the writer edits or deletes.
  assert.equal((await friend.req('PATCH',`/api/me/posts/${first.id}`,{content:'x'})).status,404);assert.equal((await friend.req('DELETE',`/api/me/posts/${first.id}`)).status,404);assert.equal((await friend.req('DELETE',`/api/staff/posts/${first.id}`)).status,403);
  assert.equal((await me.req('PATCH',`/api/me/posts/${first.id}`,{content:first.content})).body.post.editedAt,null);const edited=(await me.req('PATCH',`/api/me/posts/${first.id}`,{content:'Edited'})).body.post;assert.ok(edited.editedAt&&edited.content==='Edited');
  // Reports keep the words, and cannot be used to look at hidden posts.
  assert.equal((await stranger.req('POST','/api/reports',{profilePostId:first.id,reason:'Spam'})).status,404);assert.equal((await me.req('POST','/api/reports',{profilePostId:first.id,reason:'Spam'})).status,404);
  assert.equal((await friend.req('POST','/api/reports',{profilePostId:first.id,reason:'Spam'})).status,201);assert.equal((await friend.req('POST','/api/reports',{profilePostId:first.id,reason:'Spam'})).status,200,'the same report is not made twice');
  const report=db.prepare('SELECT reported_user_id AS id,details FROM reports').get();assert.equal(report.id,me.id);assert.equal(report.details,`Blog post #${first.id}: Edited`);
  // Pages, the hourly limit and restricted accounts.
  for(let i=0;i<29;i++)assert.equal((await post('Post '+i)).status,201);assert.equal((await post('one too many')).status,429);
  const page=await read(friend);assert.deepEqual([page.posts.length,page.more,page.posts[0].content,page.staff],[20,true,'Post 28',undefined]);const rest=await read(friend,'?before='+page.posts.at(-1).id);assert.deepEqual([rest.posts.length,rest.more],[10,false]);
  db.prepare("UPDATE profile_posts SET created_at=datetime('now','-2 hours')").run();db.prepare("INSERT INTO user_moderation(user_id,status,restrictions_json,moderator_id) VALUES(?,'active','{\"messaging\":true}',?)").run(me.id,me.id);
  assert.equal((await post('restricted')).status,403);assert.equal((await me.req('DELETE',`/api/me/posts/${first.id}`)).status,204);db.prepare('DELETE FROM user_moderation').run();
  db.prepare('INSERT INTO user_blocks(blocker_id,blocked_id) VALUES(?,?)').run(me.id,friend.id);assert.deepEqual((await read(friend)).posts,[],'blocked people see nothing');db.prepare('DELETE FROM user_blocks').run();
  // The order of the tabs is saved with the profile and shown to others.
  assert.equal((await me.req('PATCH','/api/me',{profileTabs:['blog','communities','bad']})).status,200);
  assert.deepEqual((await friend.req('GET',`/api/users/${me.id}/profile`)).body.user.settings.profileTabs,['blog','communities','overview','activity','friends']);
  await me.req('PATCH','/api/me',{displayName:'Writer two'});assert.equal((await me.req('GET','/api/me')).body.user.settings.profileTabs[0],'blog','other edits keep it');
  // One picture on the custom widget; its file goes whenever the picture, the widget or the account does.
  const folder=path.join(dataDir,'community-uploads'),files=()=>fs.existsSync(folder)?fs.readdirSync(folder).filter(name=>name.startsWith('banner-')):[];
  const photo=colour=>sharp({create:{width:40,height:30,channels:3,background:colour}}).png().toBuffer(),custom={id:'custom-widget',type:'custom',title:'Pic',image:'new'};
  const send=(who,widgets,data,type='image/png')=>{const body=new FormData();body.append('widgets',JSON.stringify(widgets));if(data)body.append('image',new Blob([data],{type}),'x.png');return who.req('PUT','/api/me/widgets',body)};
  const settle=async count=>{for(let i=0;i<30&&files().length!==count;i++)await sleep(50);assert.equal(files().length,count)};
  let shown=await send(me,[custom],await photo('red'));assert.equal(shown.status,200);const saved=shown.body.widgets[0];assert.match(saved.image,/^\/community-uploads\/banner-/);await settle(1);
  assert.equal((await friend.req('GET',`/api/users/${me.id}/widgets`)).body.widgets[0].image,saved.image);assert.equal((await fetch(origin+saved.image)).status,200);
  assert.equal((await me.req('PUT','/api/me/widgets',{widgets:[{...saved,title:'Renamed'}]})).body.widgets[0].image,saved.image,'editing the words keeps it');await settle(1);
  assert.equal((await friend.req('PUT','/api/me/widgets',{widgets:[saved]})).status,409,'nobody can use another person’s picture');
  assert.equal((await send(me,[custom],Buffer.from('not a picture'))).status,400);assert.equal((await send(me,[custom],Buffer.from('x'),'text/html')).status,400);assert.equal((await send(me,[{type:'custom'}],await photo('blue'))).status,400);assert.equal((await me.req('PUT','/api/me/widgets',{widgets:[custom]})).status,400);await settle(1);
  shown=await send(me,[custom],await photo('green'));assert.notEqual(shown.body.widgets[0].image,saved.image);await settle(1);assert.equal((await fetch(origin+saved.image)).status,404,'the replaced file is gone');
  assert.equal((await me.req('PUT','/api/me/widgets',{widgets:[{...custom,image:'',text:'words'}]})).status,200);await settle(0);
  await send(me,[custom],await photo('red'));await settle(1);await me.req('PUT','/api/me/widgets',{widgets:[]});await settle(0);
  assert.equal((await send(stranger,[custom],await photo('red'))).status,200);await settle(1);
  db.close();await stop();db=new Database(path.join(dataDir,'mooted.db'));db.pragma('foreign_keys=ON');
  db.pragma('foreign_keys=OFF');db.prepare('DELETE FROM profile_widgets WHERE user_id=?').run(stranger.id);db.close();db=null;await start();await settle(0);
  console.log('Profile blog passed.');
}finally{db?.close();await stop();fs.rmSync(dataDir,{recursive:true,force:true,maxRetries:10,retryDelay:200})}
