import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createServer} from 'vite';
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
const previous=globalThis.matchMedia;
try{
 const {MiniProfileMessage}=await server.ssrLoadModule('/src/mini-profile-message.jsx');
 const props={member:{id:2,username:'alex'},onClose(){}};
 globalThis.matchMedia=()=>({matches:true});
 const mobile=renderToStaticMarkup(React.createElement(MiniProfileMessage,props));
 assert.match(mobile,/mobile-profile-actions/);assert.match(mobile,/aria-label="Message"/);assert.match(mobile,/aria-label="Call"/);assert.doesNotMatch(mobile,/<input|<form/);
 globalThis.matchMedia=()=>({matches:false});
 const desktop=renderToStaticMarkup(React.createElement(MiniProfileMessage,props));
 assert.match(desktop,/<form/);assert.match(desktop,/Message @alex/);
 console.log('Mobile profiles render a Message button; desktop profiles retain the inline composer.');
}finally{globalThis.matchMedia=previous;await server.close()}
