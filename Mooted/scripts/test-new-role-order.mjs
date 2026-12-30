// Where new roles go, and that new members can talk.
// Runs a real server from this checkout on a free loopback port with a throwaway data folder.
import {nameTag} from './name-tag.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import net from 'node:net';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import Database from 'better-sqlite3';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const dataDir=fs.mkdtempSync(path.join(os.tmpdir(),'mooted-roles-'));
const port=await new Promise(resolve=>{const probe=net.createServer().listen(0,'127.0.0.1',()=>{const {port}=probe.address();probe.close(()=>resolve(port))})});
const origin=`http://127.0.0.1:${port}`;
const server=spawn(process.execPath,['server.js'],{cwd:root,env:{...process.env,PORT:String(port),MOOTED_HOST:'127.0.0.1',MOOTED_DATA_DIR:dataDir,NODE_ENV:'',KLIPY_API_KEY:''},stdio:['ignore','pipe','pipe'],windowsHide:true});
let log='';server.stdout.on('data',chunk=>log+=chunk);server.stderr.on('data',chunk=>log+=chunk);
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const cleanup=()=>{try{server.kill()}catch{}};
process.on('exit',()=>{cleanup();try{fs.rmSync(dataDir,{recursive:true,force:true})}catch{}});

class Client{
  constructor(name){this.name=name;this.cookie=''}
  async req(method,url,body,{headers={}}={}){
    const h={Origin:origin,...headers};if(this.cookie)h.Cookie=this.cookie;
    let payload;if(body instanceof FormData)payload=body;else if(body!==undefined){h['Content-Type']='application/json';payload=JSON.stringify(body)}
    const response=await fetch(origin+url,{method,headers:h,body:payload,redirect:'manual'});
    for(const cookie of response.headers.getSetCookie?.()||[]){const pair=cookie.split(';')[0];if(pair.startsWith('mooted_session='))this.cookie=pair}
    const text=await response.text();let json;try{json=JSON.parse(text)}catch{json=text}
    return {status:response.status,json,headers:response.headers};
  }
  async register(){
    const tag=this.name+nameTag();
    this.username=tag;const response=await this.req('POST','/api/register',{email:`${tag}@example.test`,username:tag,displayName:this.name,password:'audit-pass-'+tag,birthday:'1990-01-01'});
    assert.ok(response.status<300,'register '+response.status+' '+JSON.stringify(response.json));
    this.id=(await this.req('GET','/api/me')).json.user.id;return this;
  }
}
const database=()=>new Database(path.join(dataDir,'mooted.db'),{fileMustExist:true});
const query=(sql,...args)=>{const db=database();try{return db.prepare(sql).all(...args)}finally{db.close()}};
const community=async(owner,name)=>{const form=new FormData();form.append('name',name);const response=await owner.req('POST','/api/communities',form);assert.equal(response.status,201,JSON.stringify(response.json));const id=response.json.community.id;return {id,invite:response.json.community.inviteCode,channel:query("SELECT id FROM community_channels WHERE community_id=? AND kind='text' ORDER BY position,id",id)[0].id}};
const join=async(client,code)=>assert.ok((await client.req('POST','/api/communities/join',{invite:code})).status<300);


try{
 for(let i=0;i<150;i++){try{if((await fetch(origin+'/api/health')).ok)break}catch{}await sleep(200)}
 const owner=await new Client('obOwner').register(),old=await new Client('obOld').register(),fresh=await new Client('obNew').register(),mod=await new Client('obMod').register();
 const info=await community(owner,'Roles');await join(old,info.invite);await join(mod,info.invite);
 const base='/api/communities/'+info.id,detail=async client=>(await client.req('GET',base)).json;
 const role=async name=>(await owner.req('POST',base+'/roles',{name})).json.id;

 // New roles start at the bottom, above @everyone, and the order of the others stays.
 const first=await role('First'),second=await role('Second'),third=await role('Third');
 assert.deepEqual((await detail(owner)).roles.map(item=>item.name),['First','Second','Third','@everyone']);
 assert.equal((await owner.req('PATCH','/api/roles/'+first,{permissions:{manageRoles:true,manageCommunity:true}})).status<300,true);
 assert.ok((await owner.req('PATCH',base+'/members/'+mod.id,{roleIds:[first]})).status<300);
 const byMod=(await mod.req('POST',base+'/roles',{name:'Fourth'})).json.id;
 assert.deepEqual((await detail(owner)).roles.map(item=>item.name),['First','Second','Third','Fourth','@everyone'],'someone who isn’t the owner too');
 assert.equal((await old.req('POST',base+'/roles',{name:'No'})).status,403);
 // Onboarding is gone: someone who just joined can talk straight away.
 await join(fresh,info.invite);assert.ok((await fresh.req('POST','/api/channels/'+info.channel+'/messages',{content:'Hello'})).status<300);
 console.log('New roles go to the bottom, and new members can talk straight away');
}catch(error){console.error(error);console.error(log.slice(-3000));process.exitCode=1}finally{cleanup()}
