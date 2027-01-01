// Publishing the Android app from the staff dashboard. The fixture is the real, publicly downloadable 1.0.0 APK.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import {checkApk} from '../src/apk-check.js';
import {androidRelease,registerAndroidReleases} from '../src/android-releases-api.js';
import {ANDROID_APP} from '../src/server/android-app.js';

const apk=fs.readFileSync(new URL('./fixtures/mooted-android.apk',import.meta.url)),trust={packageName:ANDROID_APP.package_name,fingerprints:ANDROID_APP.sha256_cert_fingerprints};
assert.deepEqual(checkApk(apk,trust),{packageName:'app.mooted.android',version:'1.0.0',versionCode:1});
const flip=at=>{const copy=Buffer.from(apk);copy[at]^=1;return copy};
const directory=apk.readUInt32LE(apk.length-6),block=directory-Number(apk.readBigUInt64LE(directory-24))-8;
// One changed bit anywhere is refused: in the app's files, its directory, its ending and every part of the signature.
for(const at of [100,block>>1,block-1,directory+5,apk.length-12])assert.throws(()=>checkApk(flip(at),trust),error=>error.apk===true);
for(let at=block+20;at<block+2600&&at<directory-24;at+=37){
 let result;try{result=checkApk(flip(at),trust)}catch(error){assert.equal(error.apk,true);continue}
 assert.equal(result.version,'1.0.0'); // only bits outside the signature itself (padding) may differ
}
assert.throws(()=>checkApk(apk,{...trust,fingerprints:['00'.repeat(32)]}),/different key/);
assert.throws(()=>checkApk(apk,{...trust,packageName:'app.other'}),/different app/);
const unsigned=Buffer.concat([apk.subarray(0,block),apk.subarray(directory)]);unsigned.writeUInt32LE(block,unsigned.length-6);
assert.throws(()=>checkApk(unsigned,trust),/not signed/);
for(const junk of [Buffer.alloc(0),Buffer.from('not an apk'),apk.subarray(0,5000)])assert.throws(()=>checkApk(junk,trust),/not an APK/);

const releaseDir=fs.mkdtempSync(path.join(os.tmpdir(),'mooted-android-')),app=express(),pass=(req,res,next)=>next();
registerAndroidReleases({app,requireUser:pass,requireStaff:(req,res,next)=>req.get('x-staff')?next():res.status(403).json({error:'Staff only.'}),releaseDir});
const server=app.listen(0,'127.0.0.1');await new Promise(done=>server.once('listening',done));
const url=`http://127.0.0.1:${server.address().port}/api/staff/desktop-releases/android`;
const call=async(body,staff='1')=>{const res=await fetch(url,{method:body?'PUT':'GET',headers:{...(staff?{'x-staff':staff}:{}),'content-type':'application/octet-stream'},body});return {status:res.status,data:await res.json()}};
const feed=path.join(releaseDir,'latest-android.json'),live=change=>fs.writeFileSync(feed,JSON.stringify({...JSON.parse(fs.readFileSync(feed,'utf8')),...change}));
try{
 assert.equal((await call(null,'')).status,403);assert.equal((await call(apk,'')).status,403);
 assert.deepEqual((await call()).data,{current:null,files:[]});
 assert.equal((await call(flip(100))).status,400);assert.deepEqual(fs.readdirSync(releaseDir),[],'a refused APK is never saved');
 let result=await call(apk);assert.equal(result.status,200,JSON.stringify(result.data));assert.equal(result.data.published,'1.0.0');
 assert.deepEqual(fs.readdirSync(releaseDir).sort(),['Mooted-Android-1.0.0.apk','latest-android.json']);assert.ok(fs.readFileSync(path.join(releaseDir,'Mooted-Android-1.0.0.apk')).equals(apk));
 assert.equal((await call(apk)).status,200,'the same file can be published again');
 live({sha256:'different'});assert.match((await call(apk)).data.error,/already live/);
 live({versionCode:2,version:'1.0.1'});assert.match((await call(apk)).data.error,/older/);
 // The live and previous versions stay; anything older goes, and desktop installers are left alone.
 for(const name of ['Mooted-Android-0.8.0.apk','Mooted-Android-0.9.0.apk','Mooted-Setup-1.0.0.exe'])fs.writeFileSync(path.join(releaseDir,name),'x');
 live({versionCode:0,version:'0.9.0',file:'Mooted-Android-0.9.0.apk'});assert.equal((await call(apk)).status,200);
 assert.deepEqual(fs.readdirSync(releaseDir).sort(),['Mooted-Android-0.9.0.apk','Mooted-Android-1.0.0.apk','Mooted-Setup-1.0.0.exe','latest-android.json']);
 live({file:'../secret.apk'});assert.equal(androidRelease(releaseDir),null);
 console.log('Android releases: signature, tampering, versions, clean-up and staff access passed.');
}finally{server.close();server.closeAllConnections();fs.rmSync(releaseDir,{recursive:true,force:true})}
