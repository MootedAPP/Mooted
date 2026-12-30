import {clientSource} from './source.mjs';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {transformSync} from 'rolldown/utils';
import {Gift,X,Crown,Check,Clock,ShieldCheck,Link2Off} from 'lucide-react';
const main=clientSource();
const start=main.indexOf('if (message.type === "profile-updated")');
const statement=main.slice(start,main.indexOf('if (message.type === "forum-reply"',start)).match(/setFullProfile\(([^\n]+)\);/)[0];
for(const message of [{},{userId:1,badges:['plus']},{user:{id:1}}]){
 let result='unset';vm.runInNewContext(statement,{message,setFullProfile:updater=>{result=updater(null)}});assert.equal(result,null);
}
let result;vm.runInNewContext(statement,{message:{userId:1,badges:['plus']},setFullProfile:updater=>{result=updater({member:{id:1,badges:[]}})}});assert.deepEqual(Array.from(result.member.badges),['plus']);
const source=await fs.readFile('src/gift-embed.jsx','utf8');
const code=transformSync('gift.jsx',source.replace(/^import .*$/gm,'').replaceAll('export function','function'),{jsx:{runtime:'classic'}}).code;
for(const gift of [null,{period:'month',sender:'Morgan',redeemed:false},{period:'year',sender:'Morgan',redeemed:true}]){
 let index=0;const mock={...React,useState:value=>[index++===0?gift:value,()=>{}],useCallback:callback=>callback,useEffect:()=>{}};
 const Component=vm.runInNewContext(code+';GiftEmbed',{React:mock,Gift,X,Crown,Check,Clock,ShieldCheck,Link2Off,useLiveEffect:()=>{}});
 const html=renderToStaticMarkup(React.createElement(Component,{code:'a'.repeat(32)}));assert.ok(html.includes('Mooted Plus'));
 if(!gift)assert.ok(html.includes('Loading gift'));else if(gift.redeemed)assert.ok(html.includes('Gift claimed'));else assert.ok(html.includes('Claim gift'));
}
console.log('Gift profile updates safely handle no open profile; ready, claimed and loading embeds render.');

{
 let index=0;const mock={...React,useState:value=>[index++===1?'This gift is unavailable.':value,()=>{}],useCallback:callback=>callback,useEffect:()=>{}};
 const Component=vm.runInNewContext(code+';GiftEmbed',{React:mock,Gift,X,Link2Off,useLiveEffect:()=>{}});
 const html=renderToStaticMarkup(React.createElement(Component,{code:'a'.repeat(32)}));assert.ok(html.includes('gift-embed-unavailable'));assert.ok(!html.includes('<footer'));assert.ok(!html.includes('Claim gift'));
}
console.log('Unavailable gifts use a separate embed without a claim button.');
