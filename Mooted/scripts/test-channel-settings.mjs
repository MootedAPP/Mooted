// Checks what the channel settings, category settings and create category windows rely on, on a real server with a throwaway data folder.
import {nameTag} from './name-tag.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'mooted-channel-'));
const port=await new Promise(resolve=>{const probe=net.createServer().listen(0,'127.0.0.1',()=>{const {port}=probe.address();probe.close(()=>resolve(port))})}),origin=`http://127.0.0.1:${port}`;
const server=spawn(process.execPath,['server.js'],{cwd:root,env:{...process.env,PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:dataDir,NODE_ENV:'',KLIPY_API_KEY:''},stdio:['ignore','pipe','pipe'],windowsHide:true});
let log='';server.stdout.on('data',chunk=>log+=chunk);server.stderr.on('data',chunk=>log+=chunk);
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
class Client{
 constructor(name){this.name=name;this.cookie=''}
 async req(method,url,body){const headers={Origin:origin};if(this.cookie)headers.Cookie=this.cookie;let payload=body;if(body!==undefined&&!(body instanceof FormData)){headers['Content-Type']='application/json';payload=JSON.stringify(body)}const response=await fetch(origin+url,{method,headers,body:payload});for(const cookie of response.headers.getSetCookie())if(cookie.startsWith('mooted_session='))this.cookie=cookie.split(';')[0];const text=await response.text();let json;try{json=JSON.parse(text)}catch{json=text}return {status:response.status,json}}
 async register(){const username=this.name+nameTag(),made=await this.req('POST','/api/register',{email:username+'@example.test',username,displayName:this.name,password:'audit-pass-'+username,birthday:'1990-01-01'});assert.ok(made.status<300,JSON.stringify(made.json));this.id=(await this.req('GET','/api/me')).json.user.id;return this}
}
try{
 for(let i=0;i<150;i++){try{if((await fetch(origin+'/api/health')).ok)break}catch{}await sleep(200)}
 const owner=await new Client('owner').register(),mod=await new Client('mod').register(),amy=await new Client('amy').register(),out=await new Client('out').register();
 const form=new FormData();form.append('name','Test');const id=(await owner.req('POST','/api/communities',form)).json.community.id;
 const detail=async who=>(await who.req('GET',`/api/communities/${id}`)).json,ok=(result,status=204)=>assert.equal(result.status,status,JSON.stringify(result.json));
 const code=(await owner.req('POST',`/api/communities/${id}/invite`,{})).json.code;
 for(const person of [mod,amy])assert.ok((await person.req('POST','/api/communities/join',{invite:code})).status<300,'joined');
 const role=(await owner.req('POST',`/api/communities/${id}/roles`,{name:'Mods'})).json.id,everyone=(await detail(owner)).roles.find(item=>item.name==='@everyone').id;
 const saved=await owner.req('PATCH',`/api/roles/${role}`,{permissions:{manageChannels:true,manageRoles:true,createPolls:true}});assert.ok(saved.status<300,JSON.stringify(saved.json));
 assert.equal((await detail(owner)).roles.find(item=>item.id===role).permissions.createPolls,true,'a role keeps Create polls');
 const given=await owner.req('PATCH',`/api/communities/${id}/members/${mod.id}`,{roleIds:[role]});assert.ok(given.status<300,JSON.stringify(given.json));

 // Private categories
 ok(await owner.req('POST',`/api/communities/${id}/categories`,{name:'Bad',private:true,roleIds:[9999]}),400);
 ok(await mod.req('POST',`/api/communities/${id}/categories`,{name:'Bad',private:true,roleIds:[role]}),403);
 const category=(await owner.req('POST',`/api/communities/${id}/categories`,{name:'Staff',private:true,roleIds:[role]})).json.id;
 assert.ok(!(await detail(owner)).categories.some(item=>item.name==='Bad'),'a refused category is not left behind');
 const room=(await owner.req('POST',`/api/communities/${id}/channels`,{name:'staff-room',kind:'text',categoryId:category})).json.id;
 const sees=async who=>(await detail(who)).channels.some(item=>item.id===room);
 assert.deepEqual([await sees(mod),await sees(amy)],[true,false],'channels made in a private category are private');

 // One person's own permissions
 const url=`/api/channels/${room}/member-overrides`;
 ok(await out.req('GET',url),404);ok(await amy.req('PUT',`${url}/${amy.id}`,{allow:{viewChannel:true}}),403);
 ok(await owner.req('PUT',`${url}/${out.id}`,{allow:{viewChannel:true}}),400);
 ok(await mod.req('PUT',`${url}/${amy.id}`,{allow:{viewChannel:true,banMembers:true}}),403);
 ok(await mod.req('PUT',`${url}/${owner.id}`,{deny:{viewChannel:true}}),403);
 ok(await mod.req('PUT',`${url}/${amy.id}`,{allow:{viewChannel:true,made_up:true}}));assert.equal(await sees(amy),true);
 assert.deepEqual((await owner.req('GET',url)).json.overrides.find(item=>item.userId===amy.id),{userId:amy.id,allow:{viewChannel:true},deny:{}});
 assert.equal((await owner.req('GET',`/api/channels/${room}/permission-sync`)).json.synced,false);
 ok(await owner.req('PUT',`${url}/${amy.id}`,{}));assert.equal(await sees(amy),false);assert.ok(!(await owner.req('GET',url)).json.overrides.some(item=>item.userId===amy.id),'an empty entry is removed');
 assert.equal((await owner.req('GET',`/api/channels/${room}/permission-sync`)).json.synced,true);
 ok(await owner.req('PUT',`/api/categories/${category}/member-overrides/${amy.id}`,{allow:{viewChannel:true}}));ok(await owner.req('POST',`/api/channels/${room}/permission-sync`),200);assert.equal(await sees(amy),true,'syncing brings the person across');

 // A synced channel follows its category; one with its own permissions does not
 const synced=async()=>(await owner.req('GET',`/api/channels/${room}/permission-sync`)).json.synced,own=(await owner.req('POST',`/api/communities/${id}/channels`,{name:'own-rules',kind:'text',categoryId:category})).json.id;
 ok(await owner.req('PUT',`/api/channels/${own}/overrides/${everyone}`,{deny:{viewChannel:true,sendMessages:true}}));const rules=async channel=>(await owner.req('GET',`/api/channels/${channel}/overrides`)).json.overrides.find(item=>item.roleId===everyone),before=await rules(own);
 ok(await owner.req('PUT',`/api/categories/${category}/member-overrides/${amy.id}`,{}));assert.deepEqual([await synced(),await sees(amy)],[true,false],'removing a person from the category removes them from its synced channels');
 ok(await owner.req('PUT',`/api/categories/${category}/overrides/${everyone}`,{deny:{viewChannel:true,addReactions:true}}));
 assert.equal(await synced(),true);assert.deepEqual((await rules(room)).deny,{viewChannel:true,addReactions:true});assert.deepEqual(await rules(own),before,'a channel with its own permissions keeps them');
 ok(await owner.req('PUT',`/api/categories/${category}/member-overrides/${amy.id}`,{allow:{viewChannel:true}}));assert.deepEqual([await synced(),await sees(amy)],[true,true]);

 // Invites, link address, moving
 const general=(await detail(owner)).channels.find(item=>item.kind==='text'&&item.id!==room).id,invite=await amy.req('POST',`/api/communities/${id}/invite`,{channelId:general});ok(invite,200);
 assert.equal((await owner.req('GET',`/api/communities/${id}/invites`)).json.invites.find(item=>item.code===invite.json.code).channelId,general);
 ok(await owner.req('PUT',`/api/channels/${general}/overrides/${everyone}`,{deny:{createInvites:true}}));ok(await amy.req('POST',`/api/communities/${id}/invite`,{channelId:general}),403);
 const link=(await owner.req('POST',`/api/communities/${id}/channels`,{name:'site',kind:'link',linkUrl:'https://example.com'})).json.id;
 ok(await owner.req('PATCH',`/api/channels/${link}`,{linkUrl:'javascript:alert(1)'}),400);ok(await owner.req('PATCH',`/api/channels/${link}`,{linkUrl:'https://example.org',categoryId:category}));
 const site=(await detail(owner)).channels.find(item=>item.id===link);assert.deepEqual([site.linkUrl,site.categoryId,site.name],['https://example.org',category,'site']);
 console.log('Channel settings: private categories, personal permissions, invites, link address and Create polls passed');
}catch(error){console.error(error,log.slice(-1500));process.exitCode=1}
server.kill();await sleep(300);try{fs.rmSync(dataDir,{recursive:true,force:true})}catch{}process.exit();
