// Staff dashboard › Apps › Android: publish the APK that the download page offers. The file is checked before anything is saved,
// and latest-android.json is written last, so the download page never names an APK that isn't there.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import {checkApk} from './apk-check.js';
import {ANDROID_APP} from './server/android-app.js';

const FEED='latest-android.json',APK=/^Mooted-Android-(\d+\.\d+\.\d+)\.apk$/,BASE='/api/staff/desktop-releases/android';

export function androidRelease(releaseDir){
  try{
    const release=JSON.parse(fs.readFileSync(path.join(releaseDir,FEED),'utf8'));
    return APK.test(release.file)&&fs.existsSync(path.join(releaseDir,release.file))?release:null;
  }catch{return null}
}

export function registerAndroidReleases({app,requireUser,requireStaff,releaseDir,fingerprints=ANDROID_APP.sha256_cert_fingerprints}){
  const files=()=>{try{return fs.readdirSync(releaseDir).filter(name=>APK.test(name)).sort().map(name=>{const info=fs.statSync(path.join(releaseDir,name));return {name,size:info.size,modified:info.mtime.toISOString()}})}catch{return []}};
  const state=()=>({current:androidRelease(releaseDir),files:files()});

  app.get(BASE,requireUser,requireStaff,(req,res)=>res.set('Cache-Control','no-store').json(state()));

  app.put(BASE,requireUser,requireStaff,express.raw({type:'application/octet-stream',limit:'64mb'}),(req,res)=>{
    if(!Buffer.isBuffer(req.body)||!req.body.length)return res.status(400).json({error:'Choose the APK file first.'});
    let details;
    try{details=checkApk(req.body,{packageName:ANDROID_APP.package_name,fingerprints})}catch(error){return res.status(400).json({error:error.message})}
    const {version,versionCode}=details,sha256=crypto.createHash('sha256').update(req.body).digest('hex'),previous=androidRelease(releaseDir);
    if(previous&&versionCode<previous.versionCode)return res.status(400).json({error:`Version ${version} is older than the live ${previous.version}. Phones would refuse it.`});
    if(previous&&previous.sha256!==sha256&&(versionCode===previous.versionCode||version===previous.version))return res.status(400).json({error:`Version ${previous.version} is already live. Raise both the version and the version code, then build again.`});
    const file=`Mooted-Android-${version}.apk`,save=(name,data)=>{const draft=path.join(releaseDir,`.${name}.part`);fs.writeFileSync(draft,data);fs.renameSync(draft,path.join(releaseDir,name))};
    try{
      fs.mkdirSync(releaseDir,{recursive:true});
      save(file,req.body);
      save(FEED,JSON.stringify({version,versionCode,file,size:req.body.length,sha256,releaseDate:new Date().toISOString()}));
    }catch(error){
      console.error('Android release publish failed:',error.code||error.name);
      return res.status(500).json({error:'Publishing failed. The live version was not changed.'});
    }
    // Keep the previous version too, for anyone part-way through downloading it.
    for(const {name} of files())if(name!==file&&name!==previous?.file)fs.rmSync(path.join(releaseDir,name),{force:true});
    res.json({...state(),published:version});
  });
}
