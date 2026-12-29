import assert from 'node:assert/strict';
import express from 'express';
import {createApiLimiter,clientKey,installApiIngressLimits,installApiSessionProtection,isPublicApiRequest} from '../src/api-protection.js';
import {hasStaffAccess} from '../src/admin-access.js';
let time=0,passed=0;
const limiter=createApiLimiter({limit:2,windowMs:1000,maxKeys:2,now:()=>time});
const response=()=>({code:200,headers:{},status(code){this.code=code;return this},set(key,value){this.headers[key]=value;return this},json(){return this}});
for(let i=0;i<3;i++){const res=response();limiter({ip:'one',path:'/different/'+i},res,()=>passed++);assert.equal(res.code,i===2?429:200);if(i===2)assert.equal(res.headers['Retry-After'],'1')}
// A full table evicts the oldest bucket instead of rejecting clients it has not seen.
assert.equal(passed,2);limiter({ip:'two'},response(),()=>{});const full=response();limiter({ip:'three'},full,()=>passed++);assert.equal(full.code,200,'A new client is admitted when the table is full');assert.equal(passed,3);
{const again=response();limiter({ip:'two'},again,()=>passed++);limiter({ip:'two'},again,()=>passed++);assert.equal(again.code,429,'Buckets that were not evicted keep counting');assert.equal(passed,4)}
time=1001;limiter({ip:'three'},response(),()=>passed++);assert.equal(passed,5);
// IPv6 clients share one bucket per /64; IPv4 and IPv4-mapped addresses are keyed by address.
assert.equal(clientKey('2001:db8:feed:1:aaaa:bbbb:cccc:1'),clientKey('2001:db8:feed:1::2'));
assert.equal(clientKey('2001:DB8:feed:1::2'),'2001:db8:feed:1::/64');
assert.notEqual(clientKey('2001:db8:feed:2::1'),clientKey('2001:db8:feed:1::1'));
assert.equal(clientKey('::1'),'0:0:0:0::/64');assert.equal(clientKey('fe80::1%eth0'),'fe80:0:0:0::/64');
assert.equal(clientKey('::ffff:203.0.113.9'),'203.0.113.9');assert.equal(clientKey('::ffff:cb00:7109'),'203.0.113.9');
assert.equal(clientKey('203.0.113.9'),'203.0.113.9');assert.equal(clientKey(undefined),'unknown');assert.equal(clientKey('test-ip'),'test-ip');
{const v6=createApiLimiter({limit:2,windowMs:1000,now:()=>0});let admitted=0;for(const ip of ['2001:db8:1:1::1','2001:db8:1:1::2','2001:db8:1:1:ffff::3']){const res=response();v6({ip},res,()=>admitted++)}assert.equal(admitted,2,'Addresses in one /64 share a bucket')}
for(const path of ['/me','/staff/dashboard/account','/users/1','/register/anything','/account/password'])assert.equal(isPublicApiRequest({path,method:'GET'}),false);
assert.equal(isPublicApiRequest({path:'/account/recovery/start',method:'POST'}),true);
assert.equal(isPublicApiRequest({path:'/invites/abc123/preview',method:'GET'}),true);
for(const path of ['/invites/abc123','/invites/abc123/preview/extra','/communities/join'])assert.equal(isPublicApiRequest({path,method:'GET'}),false);
assert.equal(isPublicApiRequest({path:'/communities/join',method:'POST'}),false);
const app=express();installApiIngressLimits(app);app.use(express.json());
const currentUser=req=>req.headers.cookie==='session=valid'?{id:1,public_id:'123456789012',username:'Morgan',badges_json:'[]'}:null;
installApiSessionProtection(app,{currentUser,hasStaffAccess});
app.get('/api/me',(req,res)=>res.json({id:req.user.id}));
app.post('/api/staff/action',(_req,res)=>res.json({forbidden:true}));
app.get('/api/new-private-route',(_req,res)=>res.json({secret:true}));
app.get('/api/health',(_req,res)=>res.json({ok:true}));
const server=app.listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));
try{
 const request=(path,options)=>fetch('http://127.0.0.1:'+server.address().port+path,options);
 for(const path of ['/api/me','/api/new-private-route'])assert.equal((await request(path)).status,401);
 assert.equal((await request('/api/me',{headers:{Cookie:'session=valid'}})).status,200);
 assert.equal((await request('/api/staff/action',{method:'POST',headers:{Cookie:'session=valid','Content-Type':'application/json'},body:JSON.stringify({isAdmin:true,isStaff:true,badges:['staff']})})).status,403);
 for(let i=0;i<900;i++){const res=await request('/api/health?rotating='+i);if(res.status===429){assert.ok(Number(res.headers.get('retry-after'))>0);break}if(i===899)assert.fail('Global rate limit did not apply')}
 console.log('Default session protection, server-side staff denial, API-wide rate limits, retry headers, expiry and bounded memory passed.');
}finally{await new Promise(resolve=>server.close(resolve));}
