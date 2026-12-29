// Categories inside categories: one level deep, their permissions, order and what happens when the outer one goes.
// Starts its own server on a loopback port with a temporary data directory and removes both afterwards.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import Database from 'better-sqlite3';
import {categoryItems} from '../src/category-tree.js';

const root=path.resolve(import.meta.dirname,'..'),port=Number(process.env.SUB_CATEGORIES_TEST_PORT||4437),origin=`http://127.0.0.1:${port}`;
const directory=await fs.mkdtemp(path.join(os.tmpdir(),'mooted-sub-categories-'));
const env={...process.env,PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:directory,NODE_ENV:'test',MOOTED_ADMIN_IDS:''};
let server,diagnostics='';
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function start(){
  server=spawn(process.execPath,['server.js'],{cwd:root,env,windowsHide:true,stdio:['ignore','pipe','pipe']});
  server.stderr.on('data',data=>diagnostics+=data);
  await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Startup timeout: '+diagnostics)),30000);server.once('exit',code=>{clearTimeout(timer);reject(Error('Server exited '+code+': '+diagnostics))});server.stdout.on('data',data=>{diagnostics+=data;if(String(data).includes('server listening')){clearTimeout(timer);resolve()}})});
}
async function stop(){if(server&&server.exitCode===null){const exited=new Promise(resolve=>server.once('exit',resolve));server.kill();await exited}}
const database=()=>new Database(path.join(directory,'mooted.db'));
const sql=(statement,...values)=>{const db=database();try{const prepared=db.prepare(statement);return prepared.reader?prepared.all(...values):prepared.run(...values)}finally{db.close()}};

async function api(user,method,url,body){
  const headers={Origin:origin};if(user?.cookie)headers.Cookie=user.cookie;if(body!==undefined)headers['Content-Type']='application/json';
  const response=await fetch(origin+url,{method,headers,body:body===undefined?undefined:JSON.stringify(body)}),text=await response.text();
  let data=null;try{data=text?JSON.parse(text):null}catch{data=text}
  return {status:response.status,data};
}
let counter=0;
async function register(displayName){
  // Random hex or digits can spell a blocked word once the name filter reads digits as letters, so the suffix uses letters that cannot.
  const number=++counter,stamp=Array.from({length:10},()=>'qxzvw'[crypto.randomInt(5)]).join(''),username=`audit${number}${stamp}`;
  const response=await fetch(origin+'/api/register',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({email:`${username}@example.test`,username,displayName:displayName||`Audit User ${number}`,password:`Audit-test-${stamp}-${number}`,birthday:'1990-01-01'})});
  assert.ok([200,201].includes(response.status),'Registration works on a loopback test server: '+response.status+' '+await response.clone().text());
  const cookie=response.headers.getSetCookie().map(value=>value.split(';')[0]).filter(value=>value.startsWith('mooted_session=')).join('; '),user={cookie,username};
  const me=await api(user,'GET','/api/me');user.id=me.data.user?.id??me.data.id;
  return user;
}
const createCommunity=async(owner,name)=>(await api(owner,'POST','/api/communities',{name})).data.community;
const detail=async(user,id)=>(await api(user,'GET',`/api/communities/${id}`)).data;
const join=(user,code)=>api(user,'POST','/api/communities/join',{invite:code});
const invite=async(user,communityId,options={})=>(await api(user,'POST',`/api/communities/${communityId}/invite`,options)).data;
try{
 await start();
 const owner=await register('Owner'),member=await register('Member'),community=await createCommunity(owner,'Nested'),other=await createCommunity(owner,'Other'),base='/api/communities/'+community.id;
 assert.ok((await join(member,(await invite(owner,community.id)).code)).status<300);
 const make=async(name,extra={},status=201)=>{const r=await api(owner,'POST',base+'/categories',{name,...extra});assert.equal(r.status,status,JSON.stringify(r.data));return r.data};
 const seen=async user=>(await detail(user,community.id)).categories,find=async(id,user=owner)=>(await seen(user)).find(item=>item.id===id);
 const games=await make('Games'),chess=await make('Chess',{parentId:games.id}),staff=await make('Staff',{private:true});
 assert.equal(chess.parentId,games.id);assert.equal((await find(chess.id)).parentId,games.id);
 // Only one level, only here, never in circles.
 assert.match((await make('Deep',{parentId:chess.id},400)).error,/one level/);
 await make('Foreign',{parentId:(await detail(owner,other.id)).categories[0].id},400);
 const patch=(id,body)=>api(owner,'PATCH','/api/categories/'+id,body);
 assert.equal((await patch(games.id,{parentId:games.id})).status,400);
 assert.match((await patch(games.id,{parentId:staff.id})).data.error,/Move those out/);
 assert.equal((await api(member,'PATCH','/api/categories/'+chess.id,{parentId:null})).status,403);
 assert.equal((await patch(chess.id,{name:'Chess club'})).status,204);assert.equal((await find(chess.id)).parentId,games.id,'Renaming keeps it where it is');
 // Members see the outer heading when only the inner one has channels.
 assert.ok(!await find(games.id,member));const channel=(await api(owner,'POST',base+'/channels',{name:'openings',categoryId:chess.id})).data;
 assert.deepEqual((await seen(member)).filter(item=>[games.id,chess.id].includes(item.id)).length,2);
 // Private outside: the inner category and its synced channel follow. A category made inside starts private.
 const everyone=(await detail(owner,community.id)).roles.find(role=>role.name==='@everyone');
 assert.ok((await api(owner,'PUT',`/api/categories/${games.id}/overrides/${everyone.id}`,{allow:{},deny:{viewChannel:true}})).status<300);
 assert.ok(!await find(chess.id,member));assert.ok(!(await detail(member,community.id)).channels.some(item=>item.id===channel.id),'The channel two levels in is hidden too');
 const go=await make('Go',{parentId:games.id});await api(owner,'POST',base+'/channels',{name:'stones',categoryId:go.id});
 assert.ok(!(await detail(member,community.id)).channels.some(item=>item.name==='stones'));
 // One with its own permissions stays as it is.
 assert.ok((await api(owner,'PUT',`/api/categories/${go.id}/overrides/${everyone.id}`,{allow:{viewChannel:true},deny:{}})).status<300);
 assert.ok((await api(owner,'PUT',`/api/categories/${games.id}/overrides/${everyone.id}`,{allow:{},deny:{viewChannel:true,sendMessages:true}})).status<300);
 assert.ok((await detail(member,community.id)).channels.some(item=>item.name==='stones'));
 // Dragging: channels and inner categories share one order.
 const info=()=>detail(owner,community.id),shown=async()=>{const now=await info(),kids=now.categories.filter(item=>item.parentId===games.id);return categoryItems(now.channels.filter(item=>item.categoryId===games.id),kids).map(item=>item.channel?.name||item.category.name)};
 const add=async name=>(await api(owner,'POST',base+'/channels',{name,categoryId:games.id})).data.id,news=await add('news'),rules=await add('rules');
 assert.deepEqual(await shown(),['news','rules','Chess club','Go'],'New inner categories start below the channels');
 const order=(items,user=owner,id=games.id)=>api(user,'PUT','/api/categories/'+id+'/order',{items}),C=id=>'channel-'+id,K=id=>'category-'+id;
 assert.equal((await order([C(news),K(chess.id),C(rules),K(go.id)])).status,204);assert.deepEqual(await shown(),['news','Chess club','rules','Go']);
 assert.equal((await order([K(go.id),C(news)])).status,204);assert.deepEqual(await shown(),['Go','news','Chess club','rules'],'Left out items stay after the one they followed');
 assert.equal((await order([K(staff.id),K(go.id),C(news),K(chess.id),C(rules)])).status,204);assert.equal((await find(staff.id)).parentId,games.id,'One from outside can be dropped in');
 // Older apps and bots renumber channels; the inner categories stay between the same ones.
 const outside=(await info()).channels.find(item=>item.name==='general');
 assert.equal((await api(owner,'PUT',base+'/channels/reorder',{draggedId:outside.id,categoryId:games.id,orderedIds:[outside.id,news,rules]})).status,204);
 const now=await shown();assert.ok(now.indexOf('news')<now.indexOf('Chess club')&&now.indexOf('Chess club')<now.indexOf('rules'),now.join());
 for(const bad of [[],'x',['channel-999999'],[C(news),C(news)],['category-999999'],[K(games.id)],['role-1'],[C((await detail(owner,other.id)).channels[0].id)]])assert.equal((await order(bad)).status,400,JSON.stringify(bad));
 assert.equal((await order([C(news)],owner,chess.id)).status,400);assert.equal((await order([C(news)],member)).status,403);
 assert.equal((await patch(staff.id,{parentId:null})).status,204);assert.equal((await find(staff.id)).innerPosition,null);
 const ids=(await seen(owner)).map(item=>item.id);assert.equal((await api(owner,'PUT',base+'/categories/reorder',{orderedIds:[...ids].reverse()})).status,204);assert.deepEqual((await seen(owner)).map(item=>item.id),[...ids].reverse());
 // Deleting the outer one keeps what was inside.
 assert.equal((await api(owner,'DELETE','/api/categories/'+games.id)).status,204);
 assert.equal((await find(chess.id)).parentId,null);assert.equal((await detail(owner,community.id)).channels.find(item=>item.id===channel.id).categoryId,chess.id);
 console.log('Sub-category checks passed: one level only, permissions follow, hidden from outsiders, dragging, deleting.');
}finally{await stop();const resolved=path.resolve(directory);if(path.dirname(resolved)===path.resolve(os.tmpdir())&&path.basename(resolved).startsWith('mooted-sub-categories-'))await fs.rm(resolved,{recursive:true,force:true,maxRetries:5,retryDelay:200})}
