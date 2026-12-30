// Photos, recordings and other files in private chats. They are locked on this device before upload, and opened on the
// other one after download. The server only ever holds scrambled data with no name and no type.
import {chatMediaType} from './chat-media.js';
import {privateFileType} from './private-chat-format.js';

const opened=new Map(),waiting=new Map(),listeners=new Set();// file address -> blob address, or {error:true}
export const onFileOpened=listener=>{listeners.add(listener);return()=>listeners.delete(listener)};
export const openedFile=file=>opened.get(file.url);
// The name after # tells the rest of the app what kind of file this is, like an ordinary attachment's address does.
const localAddress=(blob,name)=>URL.createObjectURL(blob)+'#/'+encodeURIComponent(name);

let running=0;const queue=[];
const next=()=>{while(running<3&&queue.length){running++;queue.shift()().finally(()=>{running--;next()})}};
export function openFile(engine,file){
 if(typeof opened.get(file.url)==='string'||waiting.has(file.url))return;
 waiting.set(file.url,true);
 queue.push(async()=>{
  try{
   const response=await fetch(file.url);if(!response.ok)throw Error('gone');
   const bytes=await engine.unlockFile(new Uint8Array(await response.arrayBuffer()),file.info);
   opened.set(file.url,localAddress(new Blob([bytes],{type:file.type}),file.name));
  }catch{opened.set(file.url,{error:true})}
  waiting.delete(file.url);listeners.forEach(listener=>listener());
 });
 next();
}

// Phone photos carry where they were taken. Drawing a JPEG again leaves that out.
async function plainPhoto(blob){
 if(!/^image\//.test(blob.type))return {blob};
 let picture;try{picture=await createImageBitmap(blob,{imageOrientation:'from-image'})}catch{throw Error('This picture could not be read. Try another one.')}
 const {width,height}=picture;
 try{
  if(blob.type!=='image/jpeg')return {blob,width,height};
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;canvas.getContext('2d').drawImage(picture,0,0);
  const drawn=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.92));
  if(!drawn)throw Error('This picture could not be prepared. Try another one.');
  return {blob:drawn,width,height};
 }finally{picture.close()}
}

// Locks and uploads one file. Answers with what goes inside the message.
export async function sendFile(engine,conversationId,source,name){
 const type=privateFileType(chatMediaType(source.type.split(';')[0],name));if(!type)throw Error('Choose an image, supported video, MP3 or PDF file.');
 const {blob,width,height}=await plainPhoto(source.type===type?source:new Blob([source],{type}));
 const {data,info}=await engine.lockFile(new Uint8Array(await blob.arrayBuffer()));
 const response=await fetch(`/api/private/files/${conversationId}`,{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:data}),answer=await response.json().catch(()=>({}));
 if(!response.ok)throw Error(answer.error||'This file could not be uploaded. Try again.');
 opened.set(answer.url,localAddress(blob,name));// Already here, so the sender does not download it again.
 return {url:answer.url,info,type,name,width,height};
}
