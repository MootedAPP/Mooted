import {serverSource} from './source.mjs';
import {optimiseUploadedFile} from '../src/media-optimisation.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';
import express from 'express';
import multer from 'multer';
import sharp from 'sharp';
import {CHAT_MEDIA_TYPES,chatMediaType,mediaLimitMB,chatMediaError} from '../src/chat-media.js';
import {VOICE_MESSAGE_TYPES,isVoiceUpload,validVoiceHeader} from '../src/voice-message-format.js';
import {hasMp3Frame} from '../src/mp3-upload.js';
const MB=1024*1024;
assert.equal(chatMediaError({type:'video/mp4',size:5*MB},{}),'');
assert.ok(chatMediaError({type:'video/mp4',size:5*MB+1},{}));
assert.equal(chatMediaError({type:'image/png',size:20*MB},{entitlements:{active:true}}),'');
assert.ok(chatMediaError({type:'video/mp4',size:20*MB+1},{entitlements:{active:true}}));
assert.equal(chatMediaError({type:'application/pdf',size:10*MB},{entitlements:{active:true}}),'');
assert.ok(chatMediaError({type:'application/pdf',size:10*MB+1},{entitlements:{active:true}}));
const directory=fs.mkdtempSync(path.join(os.tmpdir(),'mooted-chat-media-'));
const source=serverSource();
const start=source.indexOf('const chatUploadHandler='),end=source.indexOf('const communityIconUpload=',start);
// Exercise the actual upload middleware in isolation from accounts and databases.
const upload=vm.runInNewContext(source.slice(start,end)+'\ncommunityMessageUpload',{optimiseUploadedFile,multer,fs,path,crypto,sharp,Buffer,CHAT_MEDIA_TYPES,chatMediaType,VOICE_MESSAGE_TYPES,isVoiceUpload,validVoiceHeader,hasMp3Frame,videoRetention:{record(){}},mediaLimitMB,hasMootedPlus:id=>id===2,noteUploadDir:directory,communityUploadDir:directory});
const app=express();app.post('/:plan',(req,res)=>{req.user={id:req.params.plan==='plus'?2:1};upload.single('image')(req,res,error=>{if(error||!req.file)return res.status(error?.code==='LIMIT_FILE_SIZE'?413:400).end();fs.rmSync(req.file.path);res.status(201).end()})});
const server=app.listen(0,'127.0.0.1');await new Promise(resolve=>server.once('listening',resolve));
async function send(plan,type,size,valid=true){const data=Buffer.alloc(size);if(valid){if(type==='application/pdf')data.write('%PDF-1.7\n');else{data.writeUInt32BE(24,0);data.write('ftypisom',4)}}const form=new FormData();form.append('image',new Blob([data],{type}),type==='application/pdf'?'Report.pdf':'clip.mp4');return (await fetch(`http://127.0.0.1:${server.address().port}/${plan}`,{method:'POST',body:form})).status;}
try{
  assert.equal(await send('free','video/mp4',5*MB),201);
  assert.equal(await send('free','video/mp4',5*MB+1),413);
  assert.equal(await send('plus','video/mp4',20*MB),201);
  assert.equal(await send('plus','video/mp4',20*MB+1),413);
  assert.equal(await send('plus','video/mp4',128,false),400);
  assert.equal(await send('free','text/html',128),400);
  for(const plan of ['free','plus']){
    assert.equal(await send(plan,'application/pdf',10*MB),201);
    assert.equal(await send(plan,'application/pdf',10*MB+1),413);
    assert.equal(await send(plan,'application/pdf',128,false),400);
  }
  const png=await sharp({create:{width:2,height:2,channels:3,background:'#625bea'}}).png().toBuffer();
  const form=new FormData();form.append('image',new Blob([png,Buffer.alloc(4*MB)],{type:'image/png'}),'image.png');
  assert.equal((await fetch(`http://127.0.0.1:${server.address().port}/free`,{method:'POST',body:form})).status,201);
  assert.deepEqual(fs.readdirSync(directory,{recursive:true,withFileTypes:true}).filter(entry=>entry.isFile()),[],'Rejected files must not remain on disk');
  console.log('Free/Plus upload boundaries, image/video acceptance, invalid media and cleanup passed.');
}finally{await new Promise(resolve=>server.close(resolve));fs.rmSync(directory,{recursive:true,force:true});}
