// Role icons (emoji or picture, kept, cleared, protected) and themes published to Explore, on a real server with a throwaway data folder.
import {nameTag} from './name-tag.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'mooted-themes-'));
const port=await new Promise(resolve=>{const probe=net.createServer().listen(0,'127.0.0.1',()=>{const {port}=probe.address();probe.close(()=>resolve(port))})}),origin=`http://127.0.0.1:${port}`;
const server=spawn(process.execPath,['server.js'],{cwd:root,env:{...process.env,PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:dataDir,NODE_ENV:'',KLIPY_API_KEY:''},stdio:['ignore','pipe','pipe'],windowsHide:true});
let log='';server.stdout.on('data',chunk=>log+=chunk);server.stderr.on('data',chunk=>log+=chunk);
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
class Client{
 constructor(name){this.name=name;this.cookie=''}
 async req(method,url,body){const headers={Origin:origin};if(this.cookie)headers.Cookie=this.cookie;let payload=body;if(body!==undefined&&!(body instanceof FormData)){headers['Content-Type']='application/json';payload=JSON.stringify(body)}const response=await fetch(origin+url,{method,headers,body:payload});for(const cookie of response.headers.getSetCookie())if(cookie.startsWith('mooted_session='))this.cookie=cookie.split(';')[0];const text=await response.text();let json;try{json=JSON.parse(text)}catch{json=text}return {status:response.status,json}}
 async register(){const username=this.name+nameTag(),made=await this.req('POST','/api/register',{email:username+'@example.test',username,displayName:this.name,password:'audit-pass-'+username,birthday:'1990-01-01'});assert.ok(made.status<300,JSON.stringify(made.json));this.id=(await this.req('GET','/api/me')).json.user.id;return this}
}
const {default:Database}=await import('better-sqlite3'),{default:sharp}=await import('sharp'),{memberIconRole}=await import('../src/role-icon.js');
const sql=work=>{const db=new Database(path.join(dataDir,'mooted.db'));try{return work(db)}finally{db.close()}};
try{
 const roles=[{id:1,name:'@everyone',position:0,icon:'🔥'},{id:2,name:'Low',position:1,icon:'🌱'},{id:3,name:'High',position:2,icon:'👑'},{id:4,name:'Top',position:3,icon:''}];
 assert.equal(memberIconRole(roles,{roleIds:[1,2,3,4]}).id,3,'the highest role that has an icon');assert.equal(memberIconRole(roles,{roleIds:[1,4]}),null);
 for(let i=0;i<150;i++){try{if((await fetch(origin+'/api/health')).ok)break}catch{}await sleep(200)}
 const owner=await new Client('owner').register(),amy=await new Client('amy').register(),ben=await new Client('ben').register();
 const ok=(result,status=204)=>assert.equal(result.status,status,JSON.stringify(result.json));

 // Role icons
 const form=new FormData();form.append('name','Test');const id=(await owner.req('POST','/api/communities',form)).json.community.id;
 const code=(await owner.req('POST',`/api/communities/${id}/invite`,{})).json.code;assert.ok((await amy.req('POST','/api/communities/join',{invite:code})).status<300);
 const role=(await owner.req('POST',`/api/communities/${id}/roles`,{name:'Mods'})).json.id,all=async()=>(await owner.req('GET',`/api/communities/${id}`)).json.roles,icon=async()=>(await all()).find(item=>item.id===role).icon,everyone=(await all()).find(item=>item.name==='@everyone').id;
 const picture=async(size=400)=>{const body=new FormData();body.append('icon',new Blob([await sharp({create:{width:size,height:size,channels:4,background:'#22c55e'}}).png().toBuffer()],{type:'image/png'}),'a.png');return body};
 assert.equal(await icon(),'');
 for(const emoji of ['👑','❤️','❤','👨‍👩‍👧','👍🏽','🇬🇧']){ok(await owner.req('PATCH',`/api/roles/${role}`,{icon:emoji}));assert.equal(await icon(),emoji)}
 ok(await owner.req('PATCH',`/api/roles/${role}`,{name:'Mods 2'}));assert.equal(await icon(),'🇬🇧','other edits keep the icon');
 for(const bad of ['ab','👑👑','/community-uploads/other.png','https://example.test/a.png',':1_party:',5,null&&1].filter(Boolean))ok(await owner.req('PATCH',`/api/roles/${role}`,{icon:bad}),400);
 ok(await amy.req('POST',`/api/roles/${role}/icon`,await picture()),403);ok(await owner.req('POST',`/api/roles/${everyone}/icon`,await picture()),403);
 const junk=new FormData();junk.append('icon',new Blob(['nope'],{type:'image/png'}),'a.png');ok(await owner.req('POST',`/api/roles/${role}/icon`,junk),400);
 const first=(await owner.req('POST',`/api/roles/${role}/icon`,await picture())).json.icon,read=async url=>{const response=await fetch(origin+url,{headers:{Cookie:owner.cookie}});return response.ok?Buffer.from(await response.arrayBuffer()):null};
 assert.equal((await sharp(await read(first)).metadata()).width,128,'large pictures are made smaller');assert.equal(await icon(),first);
 ok(await owner.req('PATCH',`/api/roles/${role}`,{icon:first,hoisted:true}));
 const second=(await owner.req('POST',`/api/roles/${role}/icon`,await picture(64))).json.icon;await sleep(150);assert.equal(await read(first),null,'a replaced picture is removed');assert.ok(await read(second));
 ok(await owner.req('PATCH',`/api/roles/${role}`,{icon:''}));await sleep(150);assert.equal(await read(second),null,'a cleared picture is removed');

 // Themes
 const theme=(name,colour,extra={})=>({id:'custom-'+name.toLowerCase().replace(/\W/g,''),name,colours:[colour,'#123456'],angle:90,intensity:60,appearance:'dark',...extra});
 const publish=(who,themeId)=>who.req('POST','/api/theme-gallery',{themeId}),gallery=async(who,query='')=>(await who.req('GET','/api/theme-gallery'+query)).json;
 ok(await publish(amy,'custom-dusk'),403);
 sql(db=>{for(const person of [amy,ben])db.prepare("INSERT INTO user_subscriptions(user_id,status,billing_period,started_at,ends_at) VALUES(?,'active','staff',datetime('now'),datetime('now','+30 days')) ON CONFLICT(user_id) DO UPDATE SET status='active',ends_at=excluded.ends_at").run(person.id)});
 const keep=async(who,themes)=>ok(await who.req('PATCH','/api/settings',{customColourThemes:themes}),200);
 const dusk=theme('Dusk','#aa3355'),day=theme('Day','#ffcc66',{appearance:'light'});await keep(amy,[dusk,day]);await keep(ben,[theme('Copy','#AA3355')]);
 ok(await publish(amy,'missing'),404);ok(await publish(amy,dusk.id),201);ok(await publish(amy,day.id),201);ok(await publish(ben,'custom-copy'),409);
 let list=await gallery(ben);assert.deepEqual(list.themes.map(item=>item.theme.name),['Day','Dusk']);assert.equal(list.staff,false);assert.equal(list.themes[0].author.username.startsWith('amy'),true);assert.equal(JSON.stringify(list).includes('@example.test'),false,'no email addresses');
 assert.deepEqual((await gallery(ben,'?show=light')).themes.map(item=>item.theme.name),['Day']);assert.equal((await gallery(ben,'?q=dus')).themes.length,1);assert.equal((await gallery(ben,'?q=%25')).themes.length,0);assert.equal((await gallery(ben,'?show=mine')).themes.length,0);
 const duskId=list.themes[1].id;
 ok(await ben.req('POST',`/api/theme-gallery/${duskId}/use`,{}));assert.equal((await gallery(ben)).themes.at(-1).uses,0,'only a theme that is really saved counts');
 await keep(ben,[{...dusk,id:'explore-'+duskId}]);for(let i=0;i<2;i++)ok(await ben.req('POST',`/api/theme-gallery/${duskId}/use`,{}));
 list=await gallery(ben);assert.deepEqual([list.themes[0].theme.name,list.themes[0].uses],['Dusk',1],'most used first, one use per person');ok(await publish(ben,'explore-'+duskId),400);
 await keep(amy,[{...dusk,name:'Dusk 2',colours:['#aa3355','#654321']},day]);assert.equal((await gallery(ben)).themes[0].theme.name,'Dusk','editing the saved theme changes nothing yet');ok(await publish(amy,dusk.id),200);assert.equal((await gallery(ben)).themes[0].theme.name,'Dusk 2');assert.equal((await gallery(ben)).themes.length,2);
 const report=await ben.req('POST','/api/reports',{themeId:duskId,reason:'Spam'});ok(report,201);assert.equal((await ben.req('POST','/api/reports',{themeId:duskId,reason:'Spam'})).json.id,report.json.id);assert.match(sql(db=>db.prepare('SELECT details FROM reports WHERE id=?').get(report.json.id).details),/Dusk 2/);
 ok(await ben.req('DELETE',`/api/theme-gallery/${duskId}`),404);ok(await ben.req('DELETE',`/api/staff/themes/${duskId}`),403);
 ok(await ben.req('POST',`/api/users/${amy.id}/block`,{}));assert.equal((await gallery(ben)).themes.length,0,'blocked people’s themes are hidden');ok(await ben.req('DELETE',`/api/users/${amy.id}/block`));
 ok(await amy.req('DELETE',`/api/theme-gallery/${duskId}`));assert.equal((await gallery(ben)).themes.length,1);
 await keep(amy,Array.from({length:11},(_,i)=>theme('T'+i,'#0000'+(16+i).toString(16))));for(let i=0;i<9;i++)ok(await publish(amy,'custom-t'+i),201);ok(await publish(amy,'custom-t9'),400);
 assert.equal((await fetch(origin+'/api/theme-gallery')).status,401);
 console.log('Role icons and published themes passed');
}catch(error){console.error(error,log.slice(-1500));process.exitCode=1}
server.kill();await sleep(300);try{fs.rmSync(dataDir,{recursive:true,force:true})}catch{}process.exit();
