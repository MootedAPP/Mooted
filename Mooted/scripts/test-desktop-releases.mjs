// Publishing Windows and Linux desktop releases from the staff dashboard (src/desktop-releases-api.js).
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import {parseLatestYml,registerDesktopReleases} from '../src/desktop-releases-api.js';

const releaseDir=fs.mkdtempSync(path.join(os.tmpdir(),'mooted-releases-'));
const app=express(),pass=(req,res,next)=>next();
const staffOnly=(req,res,next)=>req.get('x-staff')?next():res.status(403).json({error:'Staff only.'});
registerDesktopReleases({app,requireUser:pass,requireStaff:staffOnly,releaseDir});
const server=app.listen(0,'127.0.0.1');await new Promise(done=>server.once('listening',done));
const base=`http://127.0.0.1:${server.address().port}/api/staff/desktop-releases`;
const call=async(url,options={},staff='1')=>{const res=await fetch(base+url,{...options,headers:{...(staff?{'x-staff':staff}:{}),...options.headers}});return {status:res.status,data:await res.json()}};
const put=(prefix,name,body,offset=0)=>call(`${prefix}/staging/${name}?offset=${offset}`,{method:'PUT',headers:{'Content-Type':'application/octet-stream'},body});
const hash=text=>crypto.createHash('sha512').update(text).digest('base64');
const feedOf=(version,files)=>`version: ${version}\nfiles:\n${files.map(([name,body])=>`  - url: ${name}\n    sha512: ${hash(body)}\n    size: ${body.length}\n    blockMapSize: 9\n`).join('')}path: ${files[0][0]}\nsha512: ${hash(files[0][1])}\nreleaseDate: '2026-12-23T10:00:00.000Z'\n`;
const linux=version=>[[`Mooted-Linux-${version}.AppImage`,'app image '+version],[`Mooted-Linux-${version}.deb`,'debian '+version]];
const publish=prefix=>call(prefix+'/publish',{method:'POST'}),files=()=>fs.readdirSync(releaseDir).filter(name=>!name.startsWith('.')).sort();
async function release(prefix,feedName,version,list,feed=feedOf(version,list)){for(const [name,body] of list)assert.equal((await put(prefix,name,body)).status,200);assert.equal((await put(prefix,feedName,feed)).status,200);return publish(prefix)}

try{
 for(const prefix of ['','/linux'])assert.equal((await call(prefix,{},'')).status,403,'only staff');
 // Windows, as before.
 const exe=['Mooted-Setup-1.0.6.exe','windows installer'];
 await put('',exe[0]+'.blockmap','map');
 assert.equal((await release('','latest.yml','1.0.6',[exe])).data.published,'1.0.6');
 // Linux.
 assert.equal((await put('/linux','Mooted-Setup-1.0.0.exe','x')).status,400);
 assert.equal((await put('','Mooted-Linux-1.0.0.deb','x')).status,400);
 assert.equal((await put('/linux','..%2Flatest.yml','x')).status,400);
 const [image,deb]=linux('1.0.0');
 await put('/linux','latest-linux.yml',feedOf('1.0.0',[image,deb]));await put('/linux',...image);
 let result=await publish('/linux');assert.equal(result.status,400);assert.match(result.data.error,/Mooted-Linux-1\.0\.0\.deb/);
 await put('/linux',deb[0],'damaged 1.0.0'.padEnd(deb[1].length).slice(0,deb[1].length));
 result=await publish('/linux');assert.equal(result.status,400);assert.match(result.data.error,/checksum/);
 assert.deepEqual(files(),['Mooted-Setup-1.0.6.exe','Mooted-Setup-1.0.6.exe.blockmap','latest.yml'],'nothing goes live from a refused release');
 // Chunks must arrive in order.
 await put('/linux',deb[0],deb[1].slice(0,4));assert.equal((await put('/linux',deb[0],deb[1].slice(5),5)).status,409);assert.equal((await put('/linux',deb[0],deb[1].slice(4),4)).status,200);
 result=await publish('/linux');assert.equal(result.status,200,JSON.stringify(result.data));assert.equal(result.data.current.version,'1.0.0');
 for(const version of ['1.0.1','1.0.2'])assert.equal((await release('/linux','latest-linux.yml',version,linux(version))).status,200);
 assert.deepEqual(files().filter(name=>name.includes('Linux')),['Mooted-Linux-1.0.1.AppImage','Mooted-Linux-1.0.1.deb','Mooted-Linux-1.0.2.AppImage','Mooted-Linux-1.0.2.deb'],'the live and previous versions stay');
 assert.match((await release('/linux','latest-linux.yml','1.0.0',linux('1.0.0'))).data.error,/older/);
 assert.equal((await call('')).data.current.version,'1.0.6','a Linux release leaves the Windows one alone');
 assert.ok(files().includes(exe[0]));
 assert.equal(parseLatestYml(feedOf('1.0.0',linux('1.0.1')),'linux'),null);assert.equal(parseLatestYml(feedOf('1.0.0',linux('1.0.0')),'windows'),null);
 console.log('Desktop releases: Windows and Linux publishing, checks, ordering, clean-up and staff access passed.');
}finally{server.close();server.closeAllConnections();fs.rmSync(releaseDir,{recursive:true,force:true})}
