import fs from 'node:fs/promises';import vm from 'node:vm';import assert from 'node:assert/strict';import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';import {transformSync} from 'rolldown/utils';
const {createServer}=await import('vite');
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},appType:'custom'});
let Markdown;try{Markdown=(await server.ssrLoadModule('/src/message-markdown.jsx')).default}finally{await server.close()}

const html=renderToStaticMarkup(React.createElement(Markdown,{text:'See <#123> and **<#123>**. Hi <@9>!',channels:[{id:1,publicId:'123',name:'general'}],members:[{id:9,displayName:'Alex',username:'alex'}]}));assert.equal(html.split('general</button>').length-1,2);assert.ok(html.includes('@Alex'));assert.ok(html.includes('message-channel-mention'));const hidden=renderToStaticMarkup(React.createElement(Markdown,{text:'<#999>',channels:[]}));assert.ok(hidden.includes('#unknown-channel'));assert.ok(!hidden.includes('button'));console.log('Channel references render by public ID, work inside Markdown and hide unavailable channel names.');

const voice=renderToStaticMarkup(React.createElement(Markdown,{text:'<#456>',channels:[{id:2,publicId:'456',name:'Meetings',kind:'voice'}]}));assert.ok(voice.includes('channel-ping-icon'));assert.ok(voice.includes('Join voice channel Meetings'));assert.ok(!voice.includes('#Meetings'));
