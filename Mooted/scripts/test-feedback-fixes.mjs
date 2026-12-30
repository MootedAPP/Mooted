import {serverSource} from './source.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';import vm from 'node:vm';
import {copyImagePixels} from '../src/copy-image.js';
const original={navigator:globalThis.navigator,ClipboardItem:globalThis.ClipboardItem,fetch:globalThis.fetch,createImageBitmap:globalThis.createImageBitmap,document:globalThis.document};
let copied,canvasDrawn=false;
try{
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{clipboard:{write:async items=>{copied=await items[0].data['image/png']}}}});
 globalThis.ClipboardItem=class{constructor(data){this.data=data}};
 globalThis.fetch=async()=>({ok:true,blob:async()=>new Blob(['pixels'],{type:'image/png'})});await copyImagePixels('/image.png');assert.equal(copied.type,'image/png');
 globalThis.fetch=async()=>({ok:true,blob:async()=>new Blob(['pixels'],{type:'image/webp'})});globalThis.createImageBitmap=async()=>({width:40,height:20,close(){}});globalThis.document={createElement:()=>({getContext:()=>({drawImage(){canvasDrawn=true}}),toBlob:callback=>callback(new Blob(['png pixels'],{type:'image/png'}))})};await copyImagePixels('/image.webp');assert.ok(canvasDrawn);assert.equal(copied.type,'image/png');
 globalThis.navigator.clipboard.write=async()=>{throw Error('Clipboard denied')};await assert.rejects(copyImagePixels('/image.webp'),/Clipboard denied/);
}finally{for(const [key,value]of Object.entries(original))Object.defineProperty(globalThis,key,{configurable:true,writable:true,value})}
const source=serverSource();const start=source.indexOf('function hydrateMessageEmojis('),end=source.indexOf("app.post(['/api/dms/:id/messages'",start);const emoji={id:4,communityId:3,name:'party',imageUrl:'/emoji.png'};const context={db:{prepare:()=>({get:(community,name)=>community===3&&name==='party'?emoji:null})},communityMembership:(_community,user)=>user===1};vm.createContext(context);vm.runInContext(source.slice(start,end),context);
let payload;const res={statusCode:200,json(value){payload=value;return this},status(code){this.statusCode=code;return this}};context.hydrateMessageEmojis({user:{id:2}},res,()=>{});res.json({messages:[{id:1,content:':3_party:'}]});assert.equal(payload.messages[0].customEmojis[0].imageUrl,'/emoji.png');let next=false;context.validateSentEmojis({user:{id:2},body:{content:':3_party:'}},res,()=>next=true);assert.equal(res.statusCode,403);assert.equal(next,false);context.validateSentEmojis({user:{id:1},body:{content:':3_party:'}},res,()=>next=true);assert.equal(next,true);
console.log('PNG image copying, WebP conversion, clipboard errors, non-member emoji rendering and sender access checks passed.');
